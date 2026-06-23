/**
 * FileBeam — PartyKit signaling server (PRODUCTION TARGET).
 *
 * This is the production signaling transport for FileBeam. In the local dev
 * sandbox the app uses an equivalent socket.io mini-service
 * (mini-services/signaling) that speaks the identical protocol, because the
 * sandbox exposes a single port via a gateway and PartySocket cannot route
 * through it. The protocol — and the privacy guarantee — are identical.
 *
 * Privacy contract (same as the socket.io server):
 *   Relays ONLY the 6-digit room code + WebRTC signaling (SDP offer/answer
 *   + ICE candidates) between two peers. NEVER receives, stores, or inspects
 *   file data, file names, or file sizes — those travel only over the
 *   peer-to-peer WebRTC data channel.
 *
 * Deploy:
 *   npx partykit deploy
 */

import type * as Party from "partykit/server";

type Role = "sender" | "receiver";

interface JoinMessage {
  type: "join";
  code: string;
  role: Role;
}
interface SignalMessage {
  type: "signal";
  data: unknown;
}
type Incoming = JoinMessage | SignalMessage;

export default class SignalingServer implements Party.Server {
  // PartyKit scopes each instance to a room (room.id === the 6-digit code).
  private sender: Party.Connection | null = null;
  private receiver: Party.Connection | null = null;

  static options = { hibernate: false } as const;

  constructor(public room: Party.Room) {}

  onConnect(conn: Party.Connection) {
    conn.addEventListener("message", (event) => {
      let msg: Incoming;
      try {
        msg = JSON.parse(
          typeof event.data === "string" ? event.data : "",
        ) as Incoming;
      } catch {
        return;
      }

      if (msg.type === "join") {
        const code = (msg.code || "").trim();
        if (!/^\d{6}$/.test(code)) return; // room.id already equals the code
        if (msg.role === "sender") {
          if (this.sender && this.sender.id !== conn.id) {
            conn.send(JSON.stringify({ type: "room-full" }));
            return;
          }
          this.sender = conn;
        } else if (msg.role === "receiver") {
          if (this.receiver && this.receiver.id !== conn.id) {
            conn.send(JSON.stringify({ type: "room-full" }));
            return;
          }
          this.receiver = conn;
        }
        conn.send(JSON.stringify({ type: "joined", role: msg.role }));
        if (this.sender && this.receiver) {
          this.sender.send(
            JSON.stringify({ type: "peer-ready", role: "receiver" }),
          );
          this.receiver.send(
            JSON.stringify({ type: "peer-ready", role: "sender" }),
          );
        }
      } else if (msg.type === "signal") {
        // Relay opaque signaling payload to the other peer.
        const target =
          this.sender?.id === conn.id ? this.receiver : this.sender;
        target?.send(JSON.stringify({ type: "signal", data: msg.data }));
      }
    });

    conn.addEventListener("close", () => {
      let changed = false;
      if (this.sender?.id === conn.id) {
        this.sender = null;
        changed = true;
      }
      if (this.receiver?.id === conn.id) {
        this.receiver = null;
        changed = true;
      }
      if (changed) {
        const remaining = this.sender ?? this.receiver;
        remaining?.send(JSON.stringify({ type: "peer-left" }));
      }
    });
  }
}
