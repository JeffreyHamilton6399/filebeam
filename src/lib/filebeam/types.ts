/**
 * FileBeam - shared types for the WebRTC transfer protocol.
 *
 * The signaling server only ever sees the 6-digit code + WebRTC SDP/ICE.
 * Everything below (file metadata, chunks, control messages) travels ONLY
 * over the peer-to-peer WebRTC data channel.
 */

export type Role = "sender" | "receiver";

/** Metadata for a file, sent over the data channel before its bytes. */
export interface FileMeta {
  id: string;
  name: string;
  size: number;
  type: string;
}

/** Status of a single file within a transfer. */
export type FileTransferStatus = "pending" | "in-progress" | "done" | "error";

export interface FileTransferItem {
  meta: FileMeta;
  status: FileTransferStatus;
  bytesTransferred: number;
}

/** Control / metadata messages sent as text over the data channel. */
export type ControlMessage =
  | { type: "meta"; files: FileMeta[] }
  | { type: "accept" }
  | { type: "decline" }
  | { type: "file-start"; id: string }
  | { type: "file-end"; id: string }
  | { type: "done" }
  | { type: "cancel" };

/** High-level phase of the sender state machine. */
export type SenderPhase =
  | "select" // choosing files
  | "connecting" // waiting for the signaling server to wake
  | "waiting" // code generated, waiting for receiver
  | "connected" // receiver connected, awaiting accept (brief)
  | "transferring"
  | "done"
  | "error";

/** High-level phase of the receiver state machine. */
export type ReceiverPhase =
  | "enter" // entering code
  | "connecting" // establishing WebRTC
  | "preview" // showing incoming file list, awaiting accept/decline
  | "receiving"
  | "done"
  | "error";

export interface TransferStats {
  /** Bytes transferred across all files so far. */
  bytesTransferred: number;
  /** Total bytes across all files. */
  totalBytes: number;
  /** Fraction completed, 0..1. */
  fraction: number;
  /** Bytes per second (smoothed). */
  speedBps: number;
  /** Estimated seconds remaining (Infinity if unknown). */
  etaSeconds: number;
}

export interface SenderState {
  phase: SenderPhase;
  code: string | null;
  files: FileTransferItem[];
  stats: TransferStats | null;
  error: string | null;
}

export interface ReceiverState {
  phase: ReceiverPhase;
  code: string | null;
  files: FileTransferItem[];
  stats: TransferStats | null;
  error: string | null;
}
