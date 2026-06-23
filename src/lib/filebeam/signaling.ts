/**
 * FileBeam — signaling client (socket.io).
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

  /** Join a room. Resolves true on success. */
  async join(code: string, role: Role): Promise<boolean> {
    this.code = code;
    this.role = role;
    if (!this.socket) return false;
    return new Promise<boolean>((resolve) => {
      if (!this.socket) return resolve(false);
      this.socket.emit(
        "join",
        { code, role },
        (res: { ok: boolean; error?: string }) => resolve(res?.ok === true),
      );
      setTimeout(() => resolve(false), 5000);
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
