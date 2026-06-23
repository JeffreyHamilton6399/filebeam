/**
 * FileBeam — signaling client.
 *
 * Thin wrapper around socket.io that speaks the FileBeam signaling protocol:
 *  - join(code, role)
 *  - "peer-ready"  -> both peers present in the room
 *  - "peer-left"   -> the other peer disconnected
 *  - signal(data)  -> relay WebRTC SDP/ICE (opaque to the server)
 *
 * Connects via the sandbox gateway using the documented XTransformPort pattern:
 *   io("/?XTransformPort=3003", ...)
 * In production, swap this adapter for a PartyKit-based one (see README).
 */

import { io, type Socket } from "socket.io-client";
import type { Role } from "./types";

const SIGNALING_PORT = 3003;

export interface SignalingHandlers {
  onPeerReady?: (peerRole: Role) => void;
  onPeerLeft?: () => void;
  onSignal?: (data: unknown) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
}

export class SignalingClient {
  private socket: Socket | null = null;
  private code: string | null = null;
  private role: Role | null = null;
  private handlers: SignalingHandlers;

  constructor(handlers: SignalingHandlers) {
    this.handlers = handlers;
  }

  connect() {
    if (this.socket) return;
    const socket = io(`/?XTransformPort=${SIGNALING_PORT}`, {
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
    socket.on("peer-ready", (payload: { role: Role }) => {
      this.handlers.onPeerReady?.(payload.role);
    });
    socket.on("peer-left", () => this.handlers.onPeerLeft?.());
    socket.on("signal", (payload: { data: unknown }) => {
      this.handlers.onSignal?.(payload.data);
    });
  }

  /** Join a room. Resolves true on success. */
  async join(code: string, role: Role): Promise<boolean> {
    if (!this.socket) return false;
    this.code = code;
    this.role = role;
    return new Promise<boolean>((resolve) => {
      if (!this.socket) return resolve(false);
      this.socket.emit("join", { code, role }, (res: { ok: boolean; error?: string }) => {
        resolve(res?.ok === true);
      });
      // Safety timeout: if no ack, treat as failure.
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
