import { Github } from "lucide-react";

const GITHUB_URL = "https://github.com/JeffreyHamilton6399/filebeam";

export function Footer() {
  return (
    <footer className="mt-auto flex h-8 shrink-0 items-center justify-center gap-2 border-t text-[11px] text-muted-foreground">
      <span>V1 · Jeffrey Hamilton</span>
      <span className="text-muted-foreground/30">·</span>
      <a
        href={GITHUB_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
        aria-label="GitHub"
      >
        <Github className="size-3" />
      </a>
    </footer>
  );
}
