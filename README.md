# FileBeam

> Beam files between any two devices — peer-to-peer. No uploads, no sign-up, no size limits.

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black.svg)](https://nextjs.org/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-emerald.svg)](https://github.com/JeffreyHamilton6399/filebeam/pulls)

Open FileBeam on two devices. One picks files and gets a 6-digit code (plus a QR
code). The other enters the code (or scans the QR). Files stream **directly**
between the devices over WebRTC. Your files never touch a server.

- **100% peer-to-peer** — files go device-to-device via a WebRTC data channel.
- **Private by design** — the signaling server only relays the 6-digit code +
  WebRTC handshake. It never sees file data, names, or sizes.
- **No limits** — any file type, any size. Files stream in 16 KiB chunks using
  `file.stream()`, so memory stays flat even for huge files.
- **Cross-platform** — iPhone ↔ Android ↔ Windows ↔ Mac ↔ Linux, across
  networks (no shared Wi-Fi required).
- **Encrypted in transit** — WebRTC DTLS encryption is built into the protocol.

---

## How it works

```
Device A (Sender)  ◄──── WebRTC P2P data channel ────►  Device B (Receiver)
        │                                                │
        └──────── Signaling relay (6-digit code) ────────┘
                  (handshake ONLY — never sees files)
```

1. Sender picks files → gets a 6-digit code + QR.
2. Receiver enters the code (or scans QR) → WebRTC handshake via the signaling
   relay.
3. Sender sends file metadata over the data channel; receiver accepts.
4. Files stream in 16 KiB chunks directly device-to-device.
5. On completion the data channel closes; the signaling room is abandoned.

---

## Tech stack

- **Next.js 16** (App Router) + **TypeScript**
- **Tailwind CSS 4** + **shadcn/ui** (New York)
- **WebRTC** (`RTCPeerConnection` + data channel) for peer-to-peer transfer
- **socket.io** signaling (in-process during dev; a standalone server in production)

### Signaling transport

The signaling relay only carries the 6-digit code + WebRTC SDP/ICE between the
two peers — never file bytes. In dev it runs in-process (via
`src/instrumentation.ts`); in production you deploy the standalone server in
`mini-services/signaling/` (Render/Railway/Fly free tier) and point the client
at it via `NEXT_PUBLIC_SIGNALING_URL`.

---

## Develop

Requirements: [bun](https://bun.sh).

```bash
bun install
bun run dev
```

The signaling server starts automatically inside the Next.js dev process (via
`src/instrumentation.ts`). No separate process needed.

Open the app in two browser tabs (or two devices): send in one, receive in the
other with the code.

> For NAT traversal across networks the app uses public STUN servers. For
> restrictive networks (symmetric NAT), add a TURN server to `ICE_SERVERS` in
> `src/lib/filebeam/signaling.ts`.

---

## Deploy

FileBeam needs two pieces in production: the **frontend** (Vercel) and a tiny
**signaling relay** (Render/Railway/Fly free tier). Files always travel
peer-to-peer — the relay only carries the 6-digit code + WebRTC handshake
(a few KB, once), then its job is done.

### 1. Signaling server → Render (free, ~2 minutes)

The signaling server is a ~130-line socket.io app in `mini-services/signaling/`.

1. Go to **[render.com](https://render.com)** → New → **Web Service**.
2. Connect your GitHub account, but choose **"Public Git repository"** and paste:
   `https://github.com/JeffreyHamilton6399/filebeam`
3. Set:
   - **Root Directory**: `mini-services/signaling`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Render assigns a URL like `https://filebeam-signaling.onrender.com`.
   **Copy it.**

> The signaling server is stateless and free-tier-friendly. Render's free tier
> sleeps after 15 min idle (a 1-second cold start on first connect) — fine for
> signaling.

### 2. Frontend → Vercel

1. In Vercel, **New Project → Import** `JeffreyHamilton6399/filebeam`.
   Vercel auto-detects Next.js (build = `next build`).
2. **Settings → Environment Variables** — add:
   - `NEXT_PUBLIC_SIGNALING_URL` = `https://filebeam-signaling.onrender.com`
3. Deploy.

Open the Vercel URL on two devices and beam files.

> **Local dev** needs none of this — `bun run dev` starts an in-process
> signaling server automatically (via `src/instrumentation.ts`).

---

## Privacy

- Files transfer directly device-to-device via WebRTC.
- The signaling server only ever sees the 6-digit code and WebRTC SDP/ICE
  candidates — never file data, names, or sizes.
- Nothing is stored on any server, ever.
- No analytics, no tracking.
- `localStorage` is used only for theme preference (via `next-themes`).
- 6-digit code = 1,000,000 possibilities; rooms are ephemeral and
  auto-destroy on disconnect.
- WebRTC DTLS encryption protects files in transit.

> Email uploads your files. Google Drive stores them forever. FileBeam sends
> them directly.

---

## Contributing

PRs welcome. Fork the repo, create a branch, and open a pull request against
`main`. Run `bun run lint` before submitting.

## License

[MIT](LICENSE) © Jeffrey Hamilton
