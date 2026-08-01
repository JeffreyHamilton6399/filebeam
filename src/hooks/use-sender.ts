"use client";

import * as React from "react";
import { SignalingClient, ICE_SERVERS } from "@/lib/filebeam/signaling";
import {
  CHUNK_SIZE,
  BUFFER_HIGH,
  BUFFER_LOW,
  generateCode,
} from "@/lib/filebeam/format";
import type {
  FileMeta,
  FileTransferItem,
  SenderState,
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

const initialStats = null;

function makeItems(files: File[]): FileTransferItem[] {
  return files.map((f, i) => ({
    meta: {
      id: `${i}-${f.name}-${f.size}-${Math.random().toString(36).slice(2, 8)}`,
      name: f.name,
      size: f.size,
      type: f.type || "application/octet-stream",
    },
    status: "pending",
    bytesTransferred: 0,
  }));
}

function totalBytesOf(items: FileTransferItem[]) {
  return items.reduce((sum, it) => sum + it.meta.size, 0);
}

export function useSender() {
  const [state, setState] = React.useState<SenderState>({
    phase: "select",
    code: null,
    files: [],
    stats: initialStats,
    error: null,
  });

  // Mutable refs (avoid stale closures inside async streaming loop).
  const filesRef = React.useRef<File[]>([]);
  const itemsRef = React.useRef<FileTransferItem[]>([]);
  const pcRef = React.useRef<RTCPeerConnection | null>(null);
  const dcRef = React.useRef<RTCDataChannel | null>(null);
  const signalingRef = React.useRef<SignalingClient | null>(null);
  const codeRef = React.useRef<string | null>(null);
  const cancelRef = React.useRef(false);
  const bytesTransferredRef = React.useRef(0);
  const speedRef = React.useRef(new SpeedTracker());
  const flushTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const phaseRef = React.useRef<SenderState["phase"]>("select");

  React.useEffect(() => {
    phaseRef.current = state.phase;
  }, [state.phase]);

  const patch = React.useCallback((p: Partial<SenderState>) => {
    setState((s) => ({ ...s, ...p }));
  }, []);

  const computeStats = React.useCallback(() => {
    const items = itemsRef.current;
    const total = totalBytesOf(items);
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

  const reset = React.useCallback(() => {
    cancelRef.current = true;
    teardownPeer();
    signalingRef.current?.disconnect();
    signalingRef.current = null;
    codeRef.current = null;
    filesRef.current = [];
    itemsRef.current = [];
    bytesTransferredRef.current = 0;
    speedRef.current.reset();
    setState({
      phase: "select",
      code: null,
      files: [],
      stats: null,
      error: null,
    });
  }, [teardownPeer]);

  const cancel = React.useCallback(() => {
    cancelRef.current = true;
    try {
      dcRef.current?.send(JSON.stringify({ type: "cancel" } satisfies ControlMessage));
    } catch {
      /* noop */
    }
    teardownPeer();
    signalingRef.current?.disconnect();
    signalingRef.current = null;
    codeRef.current = null;
    setState({
      phase: "select",
      code: null,
      files: [],
      stats: null,
      error: null,
    });
  }, [teardownPeer]);

  const sendMore = React.useCallback(() => {
    reset();
  }, [reset]);

  /** Wait for the data channel's send buffer to drain below the low mark. */
  const waitForDrain = React.useCallback((dc: RTCDataChannel) => {
    return new Promise<void>((resolve) => {
      if (dc.bufferedAmount <= BUFFER_HIGH) return resolve();
      dc.bufferedAmountLowThreshold = BUFFER_LOW;
      const onLow = () => {
        dc.removeEventListener("bufferedamountlow", onLow);
        resolve();
      };
      dc.addEventListener("bufferedamountlow", onLow);
    });
  }, []);

  /** Stream a single file in 16 KiB chunks over the data channel. */
  const streamFile = React.useCallback(
    async (dc: RTCDataChannel, file: File, item: FileTransferItem) => {
      dc.send(
        JSON.stringify({
          type: "file-start",
          id: item.meta.id,
        } satisfies ControlMessage),
      );

      const reader = file.stream().getReader();
      while (true) {
        if (cancelRef.current) throw new Error("cancelled");
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;

        // Slice the reader chunk into CHUNK_SIZE pieces.
        let offset = 0;
        while (offset < value.byteLength) {
          if (cancelRef.current) throw new Error("cancelled");
          const end = Math.min(offset + CHUNK_SIZE, value.byteLength);
          const piece = value.subarray(offset, end);

          // Backpressure: avoid filling the send buffer without bound.
          if (dc.bufferedAmount > BUFFER_HIGH) {
            await waitForDrain(dc);
          }
          // ordered channel guarantees delivery order; send raw bytes.
          dc.send(piece);

          const sent = piece.byteLength;
          offset += sent;
          bytesTransferredRef.current += sent;
          item.bytesTransferred += sent;
          speedRef.current.push(sent);
        }
      }

      item.status = "done";
      dc.send(
        JSON.stringify({ type: "file-end", id: item.meta.id } satisfies ControlMessage),
      );
    },
    [waitForDrain],
  );

  /** Called once the data channel is open. Sends meta, waits for accept, streams. */
  const runTransfer = React.useCallback(
    async (dc: RTCDataChannel) => {
      const items = itemsRef.current;
      const files = filesRef.current;

      // 1) Send file metadata (names/sizes) over the data channel — never via signaling.
      dc.send(
        JSON.stringify({
          type: "meta",
          files: items.map((it) => it.meta),
        } satisfies ControlMessage),
      );

      patch({ phase: "connected" });

      // 2) Wait for the receiver to accept (or decline) before streaming bytes.
      const decision = await new Promise<"accept" | "decline" | "cancel">((resolve) => {
        let settled = false;
        const finish = (v: "accept" | "decline" | "cancel") => {
          if (settled) return;
          settled = true;
          dc.removeEventListener("message", onMessage);
          dc.removeEventListener("close", onClose);
          resolve(v);
        };
        const onMessage = (ev: MessageEvent) => {
          if (typeof ev.data !== "string") return;
          try {
            const msg = JSON.parse(ev.data) as ControlMessage;
            if (msg.type === "accept") finish("accept");
            else if (msg.type === "decline") finish("decline");
            else if (msg.type === "cancel") finish("cancel");
          } catch {
            /* ignore non-JSON */
          }
        };
        const onClose = () => finish("cancel");
        dc.addEventListener("message", onMessage);
        dc.addEventListener("close", onClose);
      });

      if (decision !== "accept") {
        if (decision === "decline") {
          patch({ phase: "error", error: "Receiver declined the transfer." });
        } else {
          // cancelled / closed — handled elsewhere; ensure we stop.
        }
        return;
      }

      // 3) Stream files sequentially.
      patch({ phase: "transferring" });
      bytesTransferredRef.current = 0;
      speedRef.current.reset();
      startFlush();

      try {
        for (let i = 0; i < items.length; i++) {
          if (cancelRef.current) return;
          const item = items[i];
          item.status = "in-progress";
          await streamFile(dc, files[i], item);
        }
        // 4) Signal completion and give the receiver a moment to flush.
        dc.send(JSON.stringify({ type: "done" } satisfies ControlMessage));
        stopFlush();
        setState((s) => ({
          ...s,
          phase: "done",
          files: itemsRef.current.map((it) => ({ ...it, status: "done" })),
          stats: {
            bytesTransferred: bytesTransferredRef.current,
            totalBytes: totalBytesOf(itemsRef.current),
            fraction: 1,
            speedBps: 0,
            etaSeconds: 0,
          },
        }));
        // Close the data channel; the room is abandoned.
        try {
          setTimeout(() => {
            try {
              dc.close();
            } catch {
              /* noop */
            }
          }, 500);
        } catch {
          /* noop */
        }
      } catch (err) {
        stopFlush();
        if (cancelRef.current) return; // intentional cancel
        setState((s) => ({
          ...s,
          phase: "error",
          error: err instanceof Error ? err.message : "Transfer failed.",
          files: itemsRef.current.map((it) => ({ ...it })),
          stats: computeStats(),
        }));
      }
    },
    [computeStats, patch, startFlush, stopFlush, streamFile],
  );

  /** Set up the RTCPeerConnection + data channel and run the WebRTC handshake. */
  const startHandshake = React.useCallback(() => {
    const code = codeRef.current;
    if (!code) return;
    cancelRef.current = false;

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pcRef.current = pc;

    pc.onconnectionstatechange = () => {
      const cs = pc.connectionState;
      if (cs === "failed" || cs === "closed") {
        if (
          !cancelRef.current &&
          phaseRef.current !== "done" &&
          phaseRef.current !== "error"
        ) {
          stopFlush();
          setState((s) => ({
            ...s,
            phase: "error",
            error: "Connection lost. Please try again.",
            stats: computeStats(),
          }));
        }
      }
    };

    // Sender creates the data channel.
    const dc = pc.createDataChannel(DATA_CHANNEL_LABEL, { ordered: true });
    dcRef.current = dc;
    dc.binaryType = "arraybuffer";
    dc.bufferedAmountLowThreshold = BUFFER_LOW;

    dc.onopen = () => {
      void runTransfer(dc);
    };

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        signalingRef.current?.sendSignal({ candidate: ev.candidate.toJSON() });
      }
    };

    // Create offer -> set local desc -> send via signaling.
    (async () => {
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        signalingRef.current?.sendSignal({ sdp: pc.localDescription });
      } catch (err) {
        setState((s) => ({
          ...s,
          phase: "error",
          error: err instanceof Error ? err.message : "Failed to start transfer.",
        }));
      }
    })();
  }, [computeStats, runTransfer, stopFlush]);

  /** Begin: generate code, connect signaling, join room, wait for receiver. */
  const start = React.useCallback(
    async (files: File[]) => {
      if (!files.length) return;
      reset();
      cancelRef.current = false;
      filesRef.current = files;
      itemsRef.current = makeItems(files);
      const code = generateCode();
      codeRef.current = code;
      // Show a loading state first — don't reveal the code until the signaling
      // server is connected (Render's free tier sleeps; this waits for wake-up).
      setState({
        phase: "connecting",
        code: null,
        files: [],
        stats: null,
        error: null,
      });

      let revealed = false;
      const tryJoin = async (attempt = 0): Promise<void> => {
        const ok = await signaling.join(code, "sender");
        if (revealed || cancelRef.current) return;
        if (ok) {
          revealed = true;
          setState({
            phase: "waiting",
            code,
            files: itemsRef.current.map((it) => ({ ...it })),
            stats: null,
            error: null,
          });
          return;
        }
        // Retry once after a short delay (handles transient connect races).
        if (attempt < 1) {
          setTimeout(() => tryJoin(attempt + 1), 800);
          return;
        }
        setState((s) => ({
          ...s,
          phase: "error",
          error: "Could not reach the signaling server. Try again.",
        }));
      };

      const signaling = new SignalingClient({
        onConnect: () => {
          void tryJoin();
        },
        onPeerReady: () => {
          startHandshake();
        },
        onPeerLeft: () => {
          if (!cancelRef.current) {
            stopFlush();
            setState((s) => {
              if (s.phase === "done") return s;
              return {
                ...s,
                phase: "error",
                error: "Receiver disconnected.",
                stats: computeStats(),
              };
            });
          }
        },
        onSignal: (data) => {
          const pc = pcRef.current;
          if (!pc) return;
          const msg = data as { sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit };
          if (msg.sdp) {
            pc.setRemoteDescription(new RTCSessionDescription(msg.sdp)).catch(() => {
              /* noop */
            });
          } else if (msg.candidate) {
            pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {
              /* noop */
            });
          }
        },
      });
      signalingRef.current = signaling;
      signaling.connect();

      // Safety net: if onConnect never fires (network issue), surface an error.
      setTimeout(() => {
        if (!revealed && !cancelRef.current && phaseRef.current === "connecting") {
          setState((s) => ({
            ...s,
            phase: "error",
            error: "Could not reach the signaling server. Try again.",
          }));
        }
      }, 20000);
    },
    [computeStats, reset, startHandshake, stopFlush],
  );

  React.useEffect(() => {
    return () => {
      cancelRef.current = true;
      stopFlush();
      teardownPeer();
      signalingRef.current?.disconnect();
    };
  }, [stopFlush, teardownPeer]);

  return { state, start, cancel, reset, sendMore };
}
