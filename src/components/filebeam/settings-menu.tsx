"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Settings, Moon, Github, Shield, FileText, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LegalDialog, type LegalKind } from "./legal-dialog";

const GITHUB_URL = "https://github.com/JeffreyHamilton6399/filebeam";

export function SettingsMenu() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [legal, setLegal] = React.useState<LegalKind>(null);
  React.useEffect(() => setMounted(true), []);

  const isDark = mounted && resolvedTheme === "dark";
  const toggleTheme = () => setTheme(isDark ? "light" : "dark");

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 rounded-full text-muted-foreground hover:text-foreground"
            aria-label="Settings"
          >
            <Settings className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {/* Single toggle: switches between light and dark. */}
          <DropdownMenuItem
            onClick={toggleTheme}
            className="cursor-pointer"
          >
            <Moon className="size-3.5" />
            <span>Dark mode</span>
            {isDark && (
              <Check className="ml-auto size-3.5 text-emerald-500" />
            )}
          </DropdownMenuItem>

          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            Legal
          </DropdownMenuLabel>
          <DropdownMenuItem
            onSelect={(e) => {
              e.preventDefault();
              setLegal("privacy");
            }}
            className="cursor-pointer"
          >
            <Shield className="size-3.5" />
            Privacy Policy
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={(e) => {
              e.preventDefault();
              setLegal("terms");
            }}
            className="cursor-pointer"
          >
            <FileText className="size-3.5" />
            Terms of Service
          </DropdownMenuItem>

          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="cursor-pointer"
            >
              <Github className="size-3.5" />
              GitHub
            </a>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <LegalDialog kind={legal} onClose={() => setLegal(null)} />
    </>
  );
}
