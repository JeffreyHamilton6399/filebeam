"use client";

import * as React from "react";
import { SignalingClient, ICE_SERVERS } from "@/lib/filebeam/signaling";
import { generateCode } from "@/lib/filebeam/format";
import type {
  FileMeta,
  FileTransferItem,
  ReceiverState,
  ControlMessage,
} from "@/lib/filebeam/types";

const DATA_CHANNEL_LABEL = "filebeam";

/** Sliding-window speed tracker (bytes per second over the last ~1s). */
class SpeedTracker {
  private samples: { t: number; bytes: number }[] = [];
  push(bytes: number) {
    const now = performance.now();
    this.samples.push({ t: now, bytes });
    const cutoff = now - 1000;
    while (this.samples.length > 2 && this.samples[0].t < cutoff) {
      this.samples.shift();
    }
  }
  bps(): number {
    if (this.samples.length < 2) return 0;
    const first = this.samples[0];
    const last = this.samples[this.samples.length - 1];
    const dt = (last.t - first.t) / 1000;
    if (dt <= 0) return 0;
    let total = 0;
    for (const s of this.samples) total += s.bytes;
    return total / dt;
  }
  reset() {
    this.samples = [];
  }
}

/** Sanitize a filename for the File System Access API (no path traversal). */
function sanitizeName(name: string): string {
  const base = name.replace(/[\/\\]/g, "_").replace(/^\.+/, "").trim();
  return base || "file";
}

export interface ReceivedFile {
  meta: FileMeta;
  url?: string; // object URL when kept in memory (Blob fallback)
  savedToDisk: boolean;
}

interface FileSink {
  meta: FileMeta;
  // Either a writer (FS Access API) or an in-memory chunk accumulator.
  writer?: WritableStreamDefaultWriter<Uint8Array>;
  chunks?: Uint8Array[];
  bytesReceived: number;
}

export function useReceiver() {
  const [state, setState] = React.useState<ReceiverState>({
    phase: "enter",
    code: null,
    files: [],
    stats: null,
    error: null,
  });
  const [received, setReceived] = React.useState<ReceivedFile[]>([]);

  const pcRef = React.useRef<RTCPeerConnection | null>(null);
  const dcRef = React.useRef<RTCDataChannel | null>(null);
  const signalingRef = React.useRef<SignalingClient | null>(null);
  const codeRef = React.useRef<string | null>(null);
  const itemsRef = React.useRef<FileTransferItem[]>([]);
  const currentSinkRef = React.useRef<FileSink | null>(null);
  const dirHandleRef = React.useRef<FileSystemDirectoryHandle | null>(null);
  const bytesTransferredRef = React.useRef(0);
  const speedRef = React.useRef(new SpeedTracker());
  const flushTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const receivedRef = React.useRef<ReceivedFile[]>([]);
  const cancelRef = React.useRef(false);
  const fsAccessSupportedRef = React.useRef<boolean>(
    typeof window !== "undefined" && "showDirectoryPicker" in window,
  );

  const computeStats = React.useCallback(() => {
    const items = itemsRef.current;
    const total = items.reduce((s, it) => s + it.meta.size, 0);
    const transferred = bytesTransferredRef.current;
    const speed = speedRef.current.bps();
    return {
      bytesTransferred: transferred,
      totalBytes: total,
      fraction: total > 0 ? transferred / total : 0,
      speedBps: speed,
      etaSeconds: speed > 0 ? (total - transferred) / speed : Infinity,
    };
  }, []);

  const startFlush = React.useCallback(() => {
    if (flushTimerRef.current) return;
    flushTimerRef.current = setInterval(() => {
      setState((s) => ({
        ...s,
        files: itemsRef.current.map((it) => ({ ...it })),
        stats: computeStats(),
      }));
    }, 100); // 10 fps
  }, [computeStats]);

  const stopFlush = React.useCallback(() => {
    if (flushTimerRef.current) {
      clearInterval(flushTimerRef.current);
      flushTimerRef.current = null;
    }
  }, []);

  const teardownPeer = React.useCallback(() => {
    stopFlush();
    const dc = dcRef.current;
    if (dc) {
      try {
        dc.onmessage = null;
        dc.onclose = null;
        dc.onopen = null;
        dc.close();
      } catch {
        /* noop */
      }
      dcRef.current = null;
    }
    const pc = pcRef.current;
    if (pc) {
      try {
        pc.onconnectionstatechange = null;
        pc.onicecandidate = null;
        pc.ondatachannel = null;
        pc.close();
      } catch {
        /* noop */
      }
      pcRef.current = null;
    }
  }, [stopFlush]);

  const fullReset = React.useCallback(() => {
    cancelRef.current = true;
    teardownPeer();
    signalingRef.current?.disconnect();
    signalingRef.current = null;
    codeRef.current = null;
    itemsRef.current = [];
    currentSinkRef.current = null;
    dirHandleRef.current = null;
    bytesTransferredRef.current = 0;
    speedRef.current.reset();
    // Revoke old object URLs.
    for (const r of receivedRef.current) {
      if (r.url) URL.revokeObjectURL(r.url);
    }
    receivedRef.current = [];
    setReceived([]);
    setState({
      phase: "enter",
      code: null,
      files: [],
      stats: null,
      error: null,
    });
  }, [teardownPeer]);

  const reset = fullReset;
  const receiveMore = fullReset;

  /** Finalize the current file sink: flush writer or build a Blob to download. */
  const finalizeSink = React.useCallback(async (sink: FileSink) => {
    if (sink.writer) {
      try {
        await sink.writer.close();
      } catch {
        /* noop */
      }
      receivedRef.current.push({ meta: sink.meta, savedToDisk: true });
    } else if (sink.chunks) {
      const blob = new Blob(sink.chunks as BlobPart[], { type: sink.meta.type });
      const url = URL.createObjectURL(blob);
      receivedRef.current.push({ meta: sink.meta, url, savedToDisk: false });
      // Auto-download as a fallback (works in most browsers after user gesture).
      try {
        const a = document.createElement("a");
        a.href = url;
        a.download = sanitizeName(sink.meta.name);
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch {
        /* noop */
      }
    }
    setReceived([...receivedRef.current]);
  }, []);

  /** Prepare a sink for an incoming file (called on file-start). */
  const beginSink = React.useCallback(async (meta: FileMeta) => {
    let sink: FileSink;
    const dir = dirHandleRef.current;
    if (dir) {
      try {
        const fileHandle = await dir.getFileHandle(sanitizeName(meta.name), {
          create: true,
        });
        // createWritable is part of the File System Access API.
        const writable: any = await (fileHandle as any).createWritable();
        const writer = writable.getWriter ? writable.getWriter() : writable;
        sink = { meta, writer, bytesReceived: 0 };
      } catch {
        // Fallback to in-memory if file creation fails.
        sink = { meta, chunks: [], bytesReceived: 0 };
      }
    } else {
      sink = { meta, chunks: [], bytesReceived: 0 };
    }
    currentSinkRef.current = sink;
  }, []);

  /** Handle an incoming data-channel message (text control or binary chunk). */
  const handleMessage = React.useCallback(
    async (ev: MessageEvent) => {
      if (typeof ev.data === "string") {
        let msg: ControlMessage;
        try {
          msg = JSON.parse(ev.data) as ControlMessage;
        } catch {
          return;
        }
        switch (msg.type) {
          case "meta": {
            itemsRef.current = msg.files.map((m) => ({
              meta: m,
              status: "pending",
              bytesTransferred: 0,
            }));
            setState((s) => ({
              ...s,
              phase: "preview",
              files: itemsRef.current.map((it) => ({ ...it })),
              stats: null,
            }));
            break;
          }
          case "file-start": {
            const item = itemsRef.current.find((it) => it.meta.id === msg.id);
            if (item) item.status = "in-progress";
            const meta = item?.meta ?? {
              id: msg.id,
              name: "file",
              size: 0,
              type: "application/octet-stream",
            };
            await beginSink(meta);
            break;
          }
          case "file-end": {
            const sink = currentSinkRef.current;
            const item = itemsRef.current.find((it) => it.meta.id === msg.id);
            if (item) item.status = "done";
            currentSinkRef.current = null;
            if (sink) await finalizeSink(sink);
            break;
          }
          case "done": {
            stopFlush();
            // Flush any trailing sink.
            const sink = currentSinkRef.current;
            currentSinkRef.current = null;
            if (sink) await finalizeSink(sink);
            setState((s) => ({
              ...s,
              phase: "done",
              files: itemsRef.current.map((it) => ({
                ...it,
                status: "done",
                bytesTransferred: it.meta.size,
              })),
              stats: {
                bytesTransferred: itemsRef.current.reduce(
                  (sum, it) => sum + it.meta.size,
                  0,
                ),
                totalBytes: itemsRef.current.reduce(
                  (sum, it) => sum + it.meta.size,
                  0,
                ),
                fraction: 1,
                speedBps: 0,
                etaSeconds: 0,
              },
            }));
            break;
          }
          case "cancel": {
            stopFlush();
            setState((s) => ({
              ...s,
              phase: "error",
              error: "Sender cancelled the transfer.",
            }));
            break;
          }
          default:
            break;
        }
        return;
      }

      // Binary chunk (ArrayBuffer).
      const sink = currentSinkRef.current;
      if (!sink) return;
      const bytes = new Uint8Array(ev.data as ArrayBuffer);
      try {
        if (sink.writer) {
          await sink.writer.write(bytes);
        } else if (sink.chunks) {
          // Copy to avoid retaining the channel's transfer buffer.
          sink.chunks.push(new Uint8Array(bytes));
        }
      } catch {
        /* noop */
      }
      const n = bytes.byteLength;
      sink.bytesReceived += n;
      bytesTransferredRef.current += n;
      speedRef.current.push(n);
      const item = itemsRef.current.find((it) => it.meta.id === sink.meta.id);
      if (item) item.bytesTransferred += n;
    },
    [beginSink, finalizeSink, stopFlush],
  );

  /** Set up the receiver's RTCPeerConnection and wait for the sender's offer. */
  const startHandshake = React.useCallback(() => {
    cancelRef.current = false;
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pcRef.current = pc;

    pc.onconnectionstatechange = () => {
      const cs = pc.connectionState;
      if (cs === "failed" || cs === "closed") {
        if (!cancelRef.current) {
          stopFlush();
          setState((s) =>
            s.phase === "done" || s.phase === "error"
              ? s
              : {
                  ...s,
                  phase: "error",
                  error: "Connection lost. Please try again.",
                  stats: computeStats(),
                },
          );
        }
      }
    };

    pc.ondatachannel = (ev) => {
      const dc = ev.channel;
      if (dc.label !== DATA_CHANNEL_LABEL) return;
      dcRef.current = dc;
      dc.binaryType = "arraybuffer";
      dc.onmessage = (e) => {
        void handleMessage(e);
      };
      dc.onclose = () => {
        // If we haven't reached done and the channel closes, surface an error.
        setState((s) => {
          if (s.phase === "done" || s.phase === "error" || cancelRef.current) return s;
          return { ...s, phase: "error", error: "Connection closed by sender." };
        });
      };
    };

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        signalingRef.current?.sendSignal({ candidate: ev.candidate.toJSON() });
      }
    };

    // The receiver receives the offer via signaling, answers it.
    // (handled in onSignal below)
  }, [computeStats, handleMessage, stopFlush]);

  /** User entered a code - connect signaling and join the room as receiver. */
  const enterCode = React.useCallback(
    async (code: string) => {
      const clean = code.trim();
      if (!/^\d{6}$/.test(clean)) {
        setState((s) => ({ ...s, error: "Enter a valid 6-digit code." }));
        return;
      }
      reset();
      cancelRef.current = false;
      codeRef.current = clean;
      setState({
        phase: "connecting",
        code: clean,
        files: [],
        stats: null,
        error: null,
      });

      const signaling = new SignalingClient({
        onPeerReady: () => {
          startHandshake();
        },
        onPeerLeft: () => {
          if (!cancelRef.current) {
            stopFlush();
            setState((s) => {
              if (s.phase === "done" || s.phase === "error") return s;
              return {
                ...s,
                phase: "error",
                error: "Sender disconnected.",
                stats: computeStats(),
              };
            });
          }
        },
        onSignal: async (data) => {
          const pc = pcRef.current;
          if (!pc) return;
          const msg = data as {
            sdp?: RTCSessionDescriptionInit;
            candidate?: RTCIceCandidateInit;
          };
          try {
            if (msg.sdp) {
              await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
              if (msg.sdp.type === "offer") {
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                signalingRef.current?.sendSignal({ sdp: pc.localDescription });
              }
            } else if (msg.candidate) {
              await pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
            }
          } catch {
            /* noop */
          }
        },
      });
      signalingRef.current = signaling;
      signaling.connect();

      setTimeout(async () => {
        const ok = await signaling.join(clean, "receiver");
        if (!ok) {
          setState((s) => ({
            ...s,
            phase: "error",
            error: "No sender found for that code, or the room is full.",
          }));
        }
      }, 300);
    },
    [computeStats, reset, startHandshake, stopFlush],
  );

  /** Accept the incoming files. Tries to pick a save directory (FS Access API). */
  const accept = React.useCallback(async () => {
    // Try to choose a save location. Must run within the user gesture.
    if (fsAccessSupportedRef.current && !dirHandleRef.current) {
      try {
        dirHandleRef.current = await (window as any).showDirectoryPicker({
          mode: "readwrite",
        });
      } catch {
        // User cancelled or denied - fall back to in-memory Blob downloads.
        dirHandleRef.current = null;
      }
    }

    const dc = dcRef.current;
    try {
      dc?.send(JSON.stringify({ type: "accept" } satisfies ControlMessage));
    } catch {
      /* noop */
    }
    bytesTransferredRef.current = 0;
    speedRef.current.reset();
    setState((s) => ({ ...s, phase: "receiving" }));
    startFlush();
  }, [startFlush]);

  /** Decline the incoming files. */
  const decline = React.useCallback(() => {
    cancelRef.current = true;
    try {
      dcRef.current?.send(JSON.stringify({ type: "decline" } satisfies ControlMessage));
    } catch {
      /* noop */
    }
    fullReset();
  }, [fullReset]);

  const cancel = React.useCallback(() => {
    cancelRef.current = true;
    try {
      dcRef.current?.send(JSON.stringify({ type: "cancel" } satisfies ControlMessage));
    } catch {
      /* noop */
    }
    fullReset();
  }, [fullReset]);

  React.useEffect(() => {
    return () => {
      cancelRef.current = true;
      stopFlush();
      teardownPeer();
      signalingRef.current?.disconnect();
      for (const r of receivedRef.current) {
        if (r.url) URL.revokeObjectURL(r.url);
      }
    };
  }, [stopFlush, teardownPeer]);

  return { state, received, enterCode, accept, decline, cancel, reset, receiveMore };
}

// Re-export so callers can generate codes if needed.
export { generateCode };
