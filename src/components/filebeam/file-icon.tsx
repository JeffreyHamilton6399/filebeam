"use client";

import * as React from "react";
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

function renderIcon(name: string, type: string | undefined, cls: string) {
  const e = ext(name);
  if (IMAGE.includes(e) || type?.startsWith("image/"))
    return <FileImage className={cls} />;
  if (VIDEO.includes(e) || type?.startsWith("video/"))
    return <FileVideo className={cls} />;
  if (AUDIO.includes(e) || type?.startsWith("audio/"))
    return <FileAudio className={cls} />;
  if (ARCHIVE.includes(e)) return <FileArchive className={cls} />;
  if (CODE.includes(e)) return <FileCode className={cls} />;
  if (TEXT.includes(e)) return <FileText className={cls} />;
  if (DOC.includes(e)) return <FileType className={cls} />;
  return <FileIcon className={cls} />;
}

export const FileTypeIcon = React.memo(function FileTypeIcon({
  name,
  type,
  className,
}: {
  name: string;
  type?: string;
  className?: string;
}) {
  return (
    <>
      {renderIcon(
        name,
        type,
        cn("size-4 shrink-0 text-muted-foreground", className),
      )}
    </>
  );
});
