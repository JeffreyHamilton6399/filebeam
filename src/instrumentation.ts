/**
 * Next.js instrumentation hook — starts the in-process signaling server once
 * the dev server boots. Guarded to development so production builds (Vercel)
 * don't bind a port (production uses the standalone service or PartyKit).
 */
export async function register() {
  if (process.env.NODE_ENV === "production") return;
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startSignalingServer } = await import(
    "./lib/filebeam/signaling-server"
  );
  startSignalingServer();
}
