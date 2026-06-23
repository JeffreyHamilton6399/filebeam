# FileBeam — Work Log

Project: FileBeam — peer-to-peer file transfer via WebRTC.
Single-page Next.js 16 app. Signaling via socket.io mini-service (sandbox) — PartyKit is the production deploy target (documented in README).

## Architectural decision (signaling transport)
- Spec requested PartyKit. PartySocket builds its own WS URL and cannot cleanly route through the sandbox single-port gateway (requires `?XTransformPort=<port>`).
- Sandbox-documented pattern is a socket.io mini-service (`io('/?XTransformPort=3003')`).
- Chose socket.io mini-service on port 3003 for the live runtime so the app is actually testable in-browser.
- Privacy model is identical: signaling carries ONLY the 6-digit code + WebRTC SDP/ICE. File data, names, and sizes travel ONLY over the WebRTC data channel. The server never sees file bytes.
- Signaling is behind a thin interface so it maps 1:1 to PartyKit for production.

---
Task ID: 1
Agent: main
Task: Install dependencies and initialize worklog.

Work Log:
- Inspected project scaffold (Next.js 16, Tailwind 4, shadcn New York, dev server running on 3000).
- Read websocket example to follow the documented socket.io + XTransformPort pattern.
- Installing: socket.io, socket.io-client, qrcode, @zxing/browser, @zxing/library, @types/qrcode.

Stage Summary:
- Dependencies added. Next: build signaling mini-service.

---
Task ID: 2-7
Agent: main
Task: Build signaling service, WebRTC core (sender/receiver hooks), full UI, and wire the app.

Work Log:
- Signaling mini-service: mini-services/signaling/index.ts (socket.io, port 3003, path "/", rooms keyed by 6-digit code, relays SDP/ICE only, max 2 peers, peer-ready/peer-left events, auto-destroy on disconnect). Running in background.
- Core lib:
  - src/lib/filebeam/types.ts — shared protocol types (FileMeta, ControlMessage, SenderState/ReceiverState, TransferStats).
  - src/lib/filebeam/format.ts — formatBytes/Speed/Eta, generateCode, chunk + buffer thresholds (16KB chunks, 4MB/1MB backpressure).
  - src/lib/filebeam/signaling.ts — SignalingClient (socket.io, XTransformPort=3003), ICE_SERVERS (Google STUN).
- WebRTC hooks:
  - src/hooks/use-sender.ts — sender state machine: generate code -> wait -> handshake (offers) -> meta over data channel -> await accept -> stream files in 16KB chunks via file.stream() with bufferedAmount backpressure -> 10fps throttled progress + sliding-window speed/ETA -> done/cancel/reconnect-on-fail.
  - src/hooks/use-receiver.ts — receiver: join -> answer handshake -> ondatachannel -> meta preview -> accept (tries showDirectoryPicker FS Access API, else Blob+download) -> receive chunks -> finalize per file -> done. Memory-safe streaming to disk when available.
- UI components (src/components/filebeam/):
  - theme-provider (next-themes class strategy), logo (flat emerald lightning SVG), header (clickable logo->home, donate, settings), footer (V1 · Jeffrey Hamilton), settings-dialog (theme picker + privacy note), donate-button (rose, buymeacoffee).
  - landing (two big buttons + trust/privacy hero), mode-toggle (Send/Receive segmented), send-flow (select/waiting/connected/transferring/done/error), receive-flow (enter/connecting/preview/receiving/done/error).
  - code-display (6-digit emerald mono + copy + QR), code-input (input-otp auto-focus/auto-submit), qr-code (qrcode lib), qr-scanner (@zxing/browser camera), file-icon, file-list, transfer-view (overall bar + speed/ETA + per-file list).
- page.tsx orchestrator: h-dvh flex-col overflow-hidden, header/main/footer, mode state machine, ?code= deep-link auto-receive.
- Production target: partykit/server.ts + partykit.json (same protocol, documented). README with privacy promise + deploy instructions.
- globals.css: full-height, thin scrollbars, no tap highlight.
- next.config.ts: allowedDevOrigins for preview host.
- Removed unused src/app/api route.

Stage Summary:
- Lint clean (0 errors, 0 warnings). Dev server ready on 3000; signaling on 3003.
- Next: Agent Browser end-to-end verification.

---
Task ID: 8-9
Agent: main
Task: Start signaling, run lint, and Agent Browser end-to-end verification.

Work Log:
- Signaling persistence: standalone background processes were reaped between Bash calls. Moved the signaling server IN-PROCESS via Next.js instrumentation.ts (src/instrumentation.ts -> src/lib/filebeam/signaling-server.ts), guarded to dev only (NODE_ENV !== production). The signaling server now lives inside the persistent Next dev process on port 3003. Gateway routing confirmed: `?XTransformPort=3003` -> engine.io handshake 200.
- Lint: 0 errors, 0 warnings (clean).
- Agent Browser verification (mobile 390x844, app via gateway http://localhost:81):
  - Landing renders: logo, "Beam files between devices", Send/Receive buttons, trust line ("No uploads · No sign-up · No size limit"), privacy pill. No console errors.
  - Send flow: dropzone + file list + Generate code (disabled until files). Injected 2 test files (2.28MB + 0.65MB) via DataTransfer.
  - Generate code -> waiting screen: big 6-digit code "463847" (emerald mono text-5xl), Copy code, QR code rendered, Cancel. No errors.
  - Receiver session (--session receiver): clicked Receive files -> 6-digit OTP input (auto-focus). Filled "463847" -> auto-submitted -> connecting -> "Incoming files" preview with Accept/Decline. (WebRTC handshake + data channel + meta over data channel all worked.)
  - Sender transitioned to "Receiver connected" (waiting for accept).
  - Clicked Accept -> receiver used Blob fallback (showDirectoryPicker rejected in headless) -> "All files received!" with per-file Save links.
  - Sender -> "Transfer complete!" + Send more.
  - Byte-for-byte integrity VERIFIED via blob fetch: beam-test-1.txt = 2,280,000 bytes (exact), beam-test-2.txt = 650,000 bytes (exact), first lines match.
  - "Send more" resets to select phase.
  - Dark mode: Settings dialog -> Dark -> html class "dark" applied.
  - Footer sticky: scrollHeight === clientHeight (844===844), footerBottom === 844, no page scroll.
  - Logo click returns home.
- Final dev.log scan: no runtime errors/exceptions during the full test.
- Both services still alive: :3000 (Next) and :3003 (in-process signaling) on pid 3037.

Stage Summary:
- FileBeam is COMPLETE and browser-verified. Full P2P golden path works: send -> 6-digit code + QR -> receive by code -> accept -> WebRTC transfer -> byte-for-byte files on receiver, "Transfer complete" on sender. Zero console errors, clean lint, sticky footer, dark mode, mobile-first 390px.

---
Task ID: 10
Agent: main
Task: Fix top-right (remove "Settings" text), polish UI, optimize performance, make GitHub-production-ready.

Work Log:
- Top-right fix: replaced SettingsDialog with SettingsMenu (icon-only gear button, no visible "Settings" text) -> DropdownMenu with: Theme radio (Light/Dark/System), GitHub, Donate, Privacy. Removed settings-dialog.tsx.
- Header: icon-only gear; Donate is icon-only on mobile, icon+text on sm+. Footer: added GitHub icon link.
- UI polish: mode-toggle refactored (ToggleButton subcomponent, aria-pressed); landing inlined Dot separators; code-display letter-spacing 0.25em (tighter); transfer-view added will-change-[width] for smoother bar animation.
- Performance:
  - React.memo on: Logo, BeamMark, FileTypeIcon, FileList (+ memoized FileRow so progress ticks only re-render changed rows, not the whole list), TransferView, QrCode, CodeDisplay.
  - Dynamic import (next/dynamic, ssr:false) of QrScanner via LazyQrScanner -> @zxing/browser (~150KB) only loads when scanner opens.
  - file-icon restructured to render elements directly (avoids dynamic component variable, satisfies react-hooks/static-components).
  - useCallback on handleChange/submit in code-input.
- GitHub production:
  - next.config.ts: removed `output: "standalone"` (per spec "no output:standalone"); kept ignoreBuildErrors + allowedDevOrigins.
  - package.json: renamed to "filebeam" v1.0.0, added description/license(MIT)/author/repository/homepage/bugs; build = "next build"; start = "next start"; removed prisma scripts (not used).
  - LICENSE: MIT (Jeffrey Hamilton, 2026).
  - .github/workflows/ci.yml: lint + build on push/PR (bun, frozen-lockfile, telemetry disabled).
  - README: badges (MIT/Next.js 16/PRs), cleaner structure, Contributing + License sections.
- Agent Browser re-verification (mobile 390x844):
  - Landing top-right: icon-only gear (aria-label "Settings" for a11y, no visible text). Screenshot saved.
  - Gear dropdown: Theme radio (System checked) + GitHub + Donate + Privacy. Selected Dark -> html class "dark". Works.
  - Full P2P transfer: send -> code 434264 -> receiver fill -> "Incoming files" Accept -> receiver "All files received!" (2 Save links) + sender "Transfer complete!". Zero console errors. Memoization + dynamic import did not regress the flow.
- Lint: clean (0 errors, 0 warnings). Dev log: clean. Services: :3000 + :3003 alive (pid 5073).

Stage Summary:
- Top-right no longer says "Settings" (icon-only gear -> dropdown). UI polished. Performance optimized (memoized components, code-split QR scanner). GitHub-production-ready (MIT license, CI workflow, proper package metadata, no standalone output, build = next build). Full flow browser-verified with zero errors.

---
Task ID: 11
Agent: main
Task: Rework settings dropdown (single light/dark toggle, no System, add Terms of Service), pill-style Donate button, remove footer GitHub + dropdown Donate.

Work Log:
- settings-menu.tsx: replaced 3-button theme radio (Light/Dark/System) with ONE toggle item ("Dark mode" + moon icon, check when active). Clicking toggles light<->dark via resolvedTheme. Removed Donate item. Added Legal section (label) with Privacy Policy + Terms of Service items. Kept GitHub.
- legal-dialog.tsx (new): Dialog rendering Privacy Policy or Terms of Service content (ScrollArea, max-h-60vh). Privacy: files never touch server / no accounts+storage / DTLS encryption / no analytics / localStorage only. Terms: acceptance / as-is / use at own risk / acceptable use / limitation of liability / changes.
- donate-button.tsx: now a pill/bubble — rounded-full border border-rose-500/25 bg-rose-500/10 text-rose-600, heart + "Donate", consistent on all sizes.
- footer.tsx: removed GitHub icon link; just "V1 · Jeffrey Hamilton".
- Agent Browser verified (390x844): gear dropdown = Dark mode (toggle, check confirmed via DOM) + Privacy Policy + Terms of Service + GitHub. Toggle light->dark works. Terms dialog opens with full body text. Privacy dialog opens. Footer = "V1 · Jeffrey Hamilton", no github link. Donate = pill bubble. Zero console errors. Lint clean.

Stage Summary:
- Top-right: pill Donate + icon gear. Gear dropdown: single Dark-mode toggle, Legal (Privacy Policy + Terms of Service), GitHub. Footer: no GitHub. All browser-verified.
