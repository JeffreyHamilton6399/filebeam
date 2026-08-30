/**
 * FileBeam - in-process signaling server (used in dev via instrumentation.ts).
 *
 * Same protocol and privacy contract as mini-services/signaling/server.mjs:
 * relays ONLY the 6-digit code + WebRTC SDP/ICE between two peers. Never sees
 * file data, names, or sizes.
 *
 * Runs inside the Next.js dev process so it stays alive for the lifetime of
 * the dev server. In production, deploy the standalone server in
 * mini-services/signaling/ (Render/Railway/Fly) and point the client at it
 * via NEXT_PUBLIC_SIGNALING_URL.
 */

import { createServer, type Server as HttpServer } from "http";
import { Server } from "socket.io";

const PORT = 3003;

type Role = "sender" | "receiver";

let started = false;
let httpServer: HttpServer | null = null;

function otherSocketId(
  room: { sender?: string; receiver?: string },
  me: string,
) {
  if (room.sender === me) return room.receiver;
  if (room.receiver === me) return room.sender;
  return undefined;
}

export function startSignalingServer() {
  if (started) return;
  started = true;

  httpServer = createServer((_req, res) => {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ service: "filebeam-signaling", ok: true }));
  });

  const io = new Server(httpServer, {
    path: "/",
    cors: { origin: "*", methods: ["GET", "POST"] },
    pingTimeout: 60000,
    pingInterval: 25000,
    maxHttpBufferSize: 1e6,
  });

  const rooms = new Map<string, { sender?: string; receiver?: string }>();

  io.on("connection", (socket) => {
    let joinedCode: string | null = null;
    let joinedRole: Role | null = null;

    socket.on(
      "join",
      (payload: { code?: string; role?: Role }, ack?: (r: { ok: boolean; error?: string }) => void) => {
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
        if (room.sender && room.receiver) {
          io.to(room.sender).emit("peer-ready", { role: "receiver" });
          io.to(room.receiver).emit("peer-ready", { role: "sender" });
        }
      },
    );

    socket.on("signal", (payload: { code?: string; data?: unknown }) => {
      const code = payload?.code;
      const data = payload?.data;
      if (!code || typeof code !== "string" || data === undefined) return;
      const room = rooms.get(code);
      if (!room) return;
      const target = otherSocketId(room, socket.id);
      if (!target) return;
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
      if (!remaining) rooms.delete(joinedCode);
      else io.to(remaining).emit("peer-left", {});
      joinedCode = null;
      joinedRole = null;
    };

    socket.on("leave", cleanup);
    socket.on("disconnect", cleanup);
  });

  httpServer.listen(PORT, () => {
    console.log(`FileBeam signaling server running on port ${PORT} (in-process)`);
  });

  // Don't keep the Next process alive solely for the signaling server.
  httpServer.unref();
}
