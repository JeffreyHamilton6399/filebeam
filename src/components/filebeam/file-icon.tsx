"use client";

import {
  File as FileIcon,
  FileImage,
  FileVideo,
  FileAudio,
  FileArchive,
  FileCode,
  FileText,
  FileType,
} from "lucide-react";
import { cn } from "@/lib/utils";

const IMAGE = ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "heic", "avif"];
const VIDEO = ["mp4", "mov", "avi", "mkv", "webm", "m4v", "flv"];
const AUDIO = ["mp3", "wav", "flac", "aac", "ogg", "m4a", "opus"];
const ARCHIVE = ["zip", "rar", "7z", "tar", "gz", "bz2", "xz"];
const CODE = ["js", "ts", "tsx", "jsx", "json", "html", "css", "py", "go", "rs", "java", "c", "cpp", "sh", "yml", "yaml", "xml", "md"];
const TEXT = ["txt", "log", "csv", "rtf"];
const DOC = ["pdf", "doc", "docx", "ppt", "pptx", "xls", "xlsx"];

function ext(name: string): string {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i + 1).toLowerCase() : "";
}

export function FileTypeIcon({
  name,
  type,
  className,
}: {
  name: string;
  type?: string;
  className?: string;
}) {
  const e = ext(name);
  let Icon = FileIcon;
  if (IMAGE.includes(e) || type?.startsWith("image/")) Icon = FileImage;
  else if (VIDEO.includes(e) || type?.startsWith("video/")) Icon = FileVideo;
  else if (AUDIO.includes(e) || type?.startsWith("audio/")) Icon = FileAudio;
  else if (ARCHIVE.includes(e)) Icon = FileArchive;
  else if (CODE.includes(e)) Icon = FileCode;
  else if (TEXT.includes(e)) Icon = FileText;
  else if (DOC.includes(e)) Icon = FileType;
  return <Icon className={cn("size-4 shrink-0 text-muted-foreground", className)} />;
}
