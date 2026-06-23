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
- **socket.io** signaling (local dev) / **PartyKit** (production)

### Signaling transport

The spec specifies **PartyKit** for signaling. This repo includes a
production-ready [`partykit/server.ts`](partykit/server.ts).

For local development / sandbox preview, the app uses an equivalent **socket.io**
signaling server that speaks the **same protocol** (started in-process via
`src/instrumentation.ts` during `next dev`). **The privacy guarantee is
identical** — both relays carry only the 6-digit code + WebRTC SDP/ICE, never
file bytes.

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

FileBeam needs two pieces in production: the **frontend** (Vercel) and the
**signaling relay** (PartyKit). Files always travel peer-to-peer — the relay
only carries the 6-digit code + WebRTC handshake.

### 1. Signaling → PartyKit (do this first)

The PartyKit server lives in `partykit/server.ts`. Deploy it:

```bash
bun add -g partykit        # or: npx partykit
npx partykit deploy        # follow the login + deploy prompts
```

Note the host it prints, e.g. `filebeam.your-name.partykit.dev`.

### 2. Frontend → Vercel

1. Push this repo to GitHub.
2. In Vercel, **New Project → Import** the repo. Vercel auto-detects Next.js
   (build = `next build`, no extra config).
3. **Settings → Environment Variables** — add:
   - `NEXT_PUBLIC_PARTYKIT_HOST` = `filebeam.your-name.partykit.dev`
4. Deploy.

That's it. Open the Vercel URL on two devices to beam files.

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
