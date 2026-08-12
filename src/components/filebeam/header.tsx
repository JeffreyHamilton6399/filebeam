"use client";

import { Button } from "@/components/ui/button";
import { FeedbackButton } from "@/components/feedback-button";
import { Logo } from "./logo";
import { DonateButton } from "./donate-button";
import { SiteSettingsMenu } from "@/components/site-settings-menu";

export function Header({ onHome }: { onHome?: () => void }) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b px-3 sm:px-4">
      <Button
        variant="ghost"
        onClick={onHome}
        className="h-8 gap-2 px-2 hover:bg-transparent"
      >
        <Logo />
      </Button>
      <div className="flex items-center gap-1.5">
        <FeedbackButton />
        <DonateButton />
        <SiteSettingsMenu />
      </div>
    </header>
  );
}
