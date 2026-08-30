/**
 * FileBeam - signaling client (socket.io).
 *
 * Same protocol in every environment:
 *   join(code, role) -> peer-ready / peer-left / signal(data)
 * Privacy is identical everywhere: the relay only ever sees the 6-digit code
 * + WebRTC SDP/ICE. File data travels only over the P2P data channel.
 *
 * Transport:
 *   - Production: NEXT_PUBLIC_SIGNALING_URL -> connects to a remote socket.io
 *     server (e.g. Render / Railway / Fly free tier).
 *   - Dev: an in-process socket.io server on :3003 (started by instrumentation.ts).
 */

import { io, type Socket } from "socket.io-client";
import type { Role } from "./types";

const DEV_SIGNALING_PORT = 3003;

const SIGNALING_URL = process.env.NEXT_PUBLIC_SIGNALING_URL || "";
const IS_PROD = process.env.NODE_ENV === "production";
const USE_REMOTE = IS_PROD && SIGNALING_URL.length > 0;

export interface SignalingHandlers {
  onPeerReady?: (peerRole: Role) => void;
  onPeerLeft?: () => void;
  onSignal?: (data: unknown) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
}

export class SignalingClient {
  private handlers: SignalingHandlers;
  private code: string | null = null;
  private role: Role | null = null;
  private socket: Socket | null = null;

  constructor(handlers: SignalingHandlers) {
    this.handlers = handlers;
  }

  connect() {
    if (this.socket) return;
    const url = USE_REMOTE ? SIGNALING_URL : `/?XTransformPort=${DEV_SIGNALING_PORT}`;
    const path = USE_REMOTE ? "/socket.io/" : "/";

    const socket = io(url, {
      path,
      transports: ["websocket", "polling"],
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 800,
      reconnectionDelayMax: 4000,
      timeout: 10000,
    });
    this.socket = socket;

    socket.on("connect", () => this.handlers.onConnect?.());
    socket.on("disconnect", () => this.handlers.onDisconnect?.());
    socket.on("peer-ready", (payload: { role: Role }) =>
      this.handlers.onPeerReady?.(payload.role),
    );
    socket.on("peer-left", () => this.handlers.onPeerLeft?.());
    socket.on("signal", (payload: { data: unknown }) =>
      this.handlers.onSignal?.(payload.data),
    );
  }

  /** Join a room. Resolves true on success. Waits for a solid connection first. */
  async join(code: string, role: Role): Promise<boolean> {
    this.code = code;
    this.role = role;
    if (!this.socket) return false;

    // Wait until the socket is actually connected (defensive - onConnect
    // should guarantee this, but there can be a brief window).
    const connected = await this.waitForConnection(4000);
    if (!connected) return false;

    return new Promise<boolean>((resolve) => {
      if (!this.socket) return resolve(false);
      let settled = false;
      const done = (v: boolean) => {
        if (settled) return;
        settled = true;
        resolve(v);
      };
      this.socket.emit(
        "join",
        { code, role },
        (res: { ok?: boolean; error?: string }) => {
          done(res?.ok === true);
        },
      );
      setTimeout(() => done(false), 5000);
    });
  }

  /** Resolve true once the socket is connected, or false after `timeoutMs`. */
  private waitForConnection(timeoutMs: number): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      if (this.socket?.connected) return resolve(true);
      let settled = false;
      const finish = (v: boolean) => {
        if (settled) return;
        settled = true;
        this.socket?.off("connect", onConn);
        this.socket?.off("disconnect", onDisc);
        resolve(v);
      };
      const onConn = () => finish(true);
      const onDisc = () => finish(false);
      this.socket?.on("connect", onConn);
      this.socket?.on("disconnect", onDisc);
      setTimeout(() => finish(this.socket?.connected ?? false), timeoutMs);
    });
  }

  sendSignal(data: unknown) {
    if (!this.socket || !this.code) return;
    this.socket.emit("signal", { code: this.code, data });
  }

  get connected() {
    return !!this.socket?.connected;
  }

  disconnect() {
    this.code = null;
    this.role = null;
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

/** STUN/TURN servers for NAT traversal. STUN is public/free; add TURN in prod. */
export const ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
];
