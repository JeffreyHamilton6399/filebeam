/** Formatting helpers for file sizes, transfer speed and ETA. */

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  const i = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024)),
  );
  const value = bytes / Math.pow(1024, i);
  // Whole bytes for B, otherwise one decimal.
  const str = i === 0 ? value.toFixed(0) : value.toFixed(decimals);
  return `${str} ${units[i]}`;
}

export function formatSpeed(bps: number): string {
  if (!Number.isFinite(bps) || bps <= 0) return "—";
  return `${formatBytes(bps)}/s`;
}

export function formatEta(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "—";
  if (seconds < 1) return "< 1 second";
  if (seconds < 60) {
    const s = Math.round(seconds);
    return `~${s} ${s === 1 ? "second" : "seconds"}`;
  }
  const minutes = Math.floor(seconds / 60);
  const rem = Math.round(seconds % 60);
  if (minutes < 60) {
    return rem === 0 ? `~${minutes} min` : `~${minutes} min ${rem}s`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `~${hours}h ${mins}m`;
}

/** Generate a random 6-digit code. */
export function generateCode(): string {
  // 1,000,000 possibilities. Cryptographically random.
  const n = Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000);
  return n.toString().padStart(6, "0");
}

/** Chunk size for the data channel - 16 KiB is the WebRTC sweet spot. */
export const CHUNK_SIZE = 16 * 1024;

/** Threshold (bytes) above which the sender pauses to let the channel drain. */
export const BUFFER_HIGH = 4 * 1024 * 1024; // 4 MiB
export const BUFFER_LOW = 1 * 1024 * 1024; // 1 MiB
