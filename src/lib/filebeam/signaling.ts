/**
 * FileBeam — signaling client (environment-aware).
 *
 * Same protocol in every environment:
 *   join(code, role) -> peer-ready / peer-left / signal(data)
 * Privacy is identical everywhere: the relay only ever sees the 6-digit code
 * + WebRTC SDP/ICE. File data travels only over the P2P data channel.
 *
 * Transport selection:
 *   - Production (Vercel)  -> PartyKit via PartySocket
 *       (set NEXT_PUBLIC_PARTYKIT_HOST, e.g. "filebeam.your-name.partykit.dev")
 *   - Dev (this sandbox)   -> socket.io in-process server on :3003
 *       (sandbox gateway requires ?XTransformPort; PartySocket can't use it)
 */

import { io, type Socket } from "socket.io-client";
import type { Role } from "./types";

const SIGNALING_PORT = 3003;

const PARTYKIT_HOST = process.env.NEXT_PUBLIC_PARTYKIT_HOST || "";
const IS_PRODUCTION =
  process.env.NODE_ENV === "production" && PARTYKIT_HOST.length > 0;

export interface SignalingHandlers {
  onPeerReady?: (peerRole: Role) => void;
  onPeerLeft?: () => void;
  onSignal?: (data: unknown) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
}

/**
 * Signaling client. In production it connects to PartyKit; in dev it uses the
 * in-process socket.io server. The public surface is identical.
 *
 * Note on flow: PartySocket needs the room (6-digit code) at construction, so
 * in production the connection is created lazily inside join() (connect() is a
 * no-op). In dev, connect() opens the socket.io socket and join() emits.
 */
export class SignalingClient {
  private handlers: SignalingHandlers;
  private code: string | null = null;
  private role: Role | null = null;

  // socket.io (dev)
  private socket: Socket | null = null;
  // PartySocket (production)
  private party: WebSocket | null = null;

  constructor(handlers: SignalingHandlers) {
    this.handlers = handlers;
  }

  connect() {
    // In production the PartySocket is created in join() (it needs the room).
    if (IS_PRODUCTION) return;
    this.connectSocketIo();
  }

  // ---- socket.io (dev) ----
  private connectSocketIo() {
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

    if (IS_PRODUCTION) {
      return this.joinPartyKit(code, role);
    }

    // socket.io path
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

  // ---- PartyKit (production) ----
  private async joinPartyKit(code: string, role: Role): Promise<boolean> {
    if (this.party) return false; // already connected
    const { default: PartySocket } = await import("partysocket");

    const socket = new PartySocket({
      host: PARTYKIT_HOST,
      room: code,
    } as ConstructorParameters<typeof PartySocket>[0]);
    this.party = socket;

    socket.addEventListener("open", () => this.handlers.onConnect?.());
    socket.addEventListener("close", () => this.handlers.onDisconnect?.());
    socket.addEventListener("message", (e: MessageEvent) => {
      if (typeof e.data !== "string") return;
      let msg: { type: string; role?: Role; data?: unknown };
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      switch (msg.type) {
        case "peer-ready":
          this.handlers.onPeerReady?.((msg.role as Role) ?? "sender");
          break;
        case "peer-left":
          this.handlers.onPeerLeft?.();
          break;
        case "signal":
          this.handlers.onSignal?.(msg.data);
          break;
        default:
          break;
      }
    });

    // Send join. PartySocket buffers until open.
    socket.send(JSON.stringify({ type: "join", code, role }));

    // Wait for the server's "joined" ack (or "room-full").
    return new Promise<boolean>((resolve) => {
      const onAck = (e: MessageEvent) => {
        if (typeof e.data !== "string") return;
        try {
          const msg = JSON.parse(e.data);
          if (msg.type === "joined") {
            socket.removeEventListener("message", onAck);
            resolve(true);
          } else if (msg.type === "room-full") {
            socket.removeEventListener("message", onAck);
            resolve(false);
          }
        } catch {
          /* ignore */
        }
      };
      socket.addEventListener("message", onAck);
      setTimeout(() => {
        socket.removeEventListener("message", onAck);
        resolve(false);
      }, 6000);
    });
  }

  sendSignal(data: unknown) {
    if (!this.code) return;
    if (this.party) {
      this.party.send(JSON.stringify({ type: "signal", data }));
      return;
    }
    if (this.socket) {
      this.socket.emit("signal", { code: this.code, data });
    }
  }

  get connected() {
    if (this.party) return this.party.readyState === WebSocket.OPEN;
    return !!this.socket?.connected;
  }

  disconnect() {
    this.code = null;
    this.role = null;
    if (this.party) {
      try {
        this.party.close();
      } catch {
        /* noop */
      }
      this.party = null;
    }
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
