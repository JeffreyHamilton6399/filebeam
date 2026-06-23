/**
 * FileBeam — Signaling relay (socket.io)
 *
 * Privacy contract:
 *   This server relays ONLY the 6-digit room code + WebRTC signaling
 *   (SDP offer/answer + ICE candidates) between two peers.
 *   It NEVER receives, stores, or inspects file data, file names, or file sizes.
 *   File bytes travel exclusively over the peer-to-peer WebRTC data channel.
 *
 * Rooms are keyed by a 6-digit code. Each room admits at most 2 sockets
 * (one sender, one receiver). The room is abandoned when either peer leaves.
 */

import { createServer } from "http";
import { Server } from "socket.io";

const PORT = 3003;

const httpServer = createServer((_req, res) => {
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ service: "filebeam-signaling", ok: true }));
});

const io = new Server(httpServer, {
  // DO NOT change the path — Caddy uses it to forward to the correct port.
  path: "/",
  cors: { origin: "*", methods: ["GET", "POST"] },
  pingTimeout: 60000,
  pingInterval: 25000,
  maxHttpBufferSize: 1e6, // signaling payloads are tiny; cap to protect relay
});

type Role = "sender" | "receiver";

// code -> { sender?: socketId, receiver?: socketId }
const rooms = new Map<string, { sender?: string; receiver?: string }>();

function otherSocketId(room: { sender?: string; receiver?: string }, me: string) {
  if (room.sender === me) return room.receiver;
  if (room.receiver === me) return room.sender;
  return undefined;
}

io.on("connection", (socket) => {
  let joinedCode: string | null = null;
  let joinedRole: Role | null = null;

  socket.on("join", (payload: { code?: string; role?: Role }, ack?: (r: { ok: boolean; error?: string }) => void) => {
    const code = typeof payload?.code === "string" ? payload.code.trim() : "";
    const role = payload?.role;
    if (!/^\d{6}$/.test(code) || (role !== "sender" && role !== "receiver")) {
      ack?.({ ok: false, error: "invalid-code-or-role" });
      return;
    }

    let room = rooms.get(code);
    if (!room) {
      room = {};
      rooms.set(code, room);
    }

    // Enforce at most one sender and one receiver per room.
    if (role === "sender") {
      if (room.sender && room.sender !== socket.id) {
        ack?.({ ok: false, error: "room-full" });
        return;
      }
      room.sender = socket.id;
    } else {
      if (room.receiver && room.receiver !== socket.id) {
        ack?.({ ok: false, error: "room-full" });
        return;
      }
      room.receiver = socket.id;
    }

    joinedCode = code;
    joinedRole = role;
    socket.join(code);

    ack?.({ ok: true });

    // If both peers are present, notify both so the sender can initiate WebRTC.
    if (room.sender && room.receiver) {
      io.to(room.sender).emit("peer-ready", { role: "receiver" });
      io.to(room.receiver).emit("peer-ready", { role: "sender" });
    }
  });

  // Relay a WebRTC signaling message (SDP / ICE) to the other peer in the room.
  socket.on("signal", (payload: { code?: string; data?: unknown }) => {
    const code = payload?.code;
    const data = payload?.data;
    if (!code || typeof code !== "string" || data === undefined) return;
    const room = rooms.get(code);
    if (!room) return;
    const target = otherSocketId(room, socket.id);
    if (!target) return;
    // data is opaque to this server.
    io.to(target).emit("signal", { data });
  });

  const cleanup = () => {
    if (!joinedCode || !joinedRole) return;
    const room = rooms.get(joinedCode);
    if (!room) {
      joinedCode = null;
      joinedRole = null;
      return;
    }
    if (joinedRole === "sender" && room.sender === socket.id) room.sender = undefined;
    if (joinedRole === "receiver" && room.receiver === socket.id) room.receiver = undefined;

    const remaining = room.sender ?? room.receiver;
    if (!remaining) {
      rooms.delete(joinedCode);
    } else {
      // Notify the remaining peer so it can reset / wait for a new peer.
      io.to(remaining).emit("peer-left", {});
    }
    joinedCode = null;
    joinedRole = null;
  };

  socket.on("leave", cleanup);
  socket.on("disconnect", cleanup);
});

httpServer.listen(PORT, () => {
  console.log(`FileBeam signaling server running on port ${PORT}`);
});

process.on("SIGTERM", () => httpServer.close(() => process.exit(0)));
process.on("SIGINT", () => httpServer.close(() => process.exit(0)));
