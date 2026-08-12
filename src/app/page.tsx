"use client";

import * as React from "react";
import { Header } from "@/components/filebeam/header";
import { SiteFooter } from "@/components/site-footer";
import { Landing } from "@/components/filebeam/landing";
import { SendFlow } from "@/components/filebeam/send-flow";
import { ReceiveFlow } from "@/components/filebeam/receive-flow";
import { ModeToggle, type Mode } from "@/components/filebeam/mode-toggle";

export default function Home() {
  const [mode, setMode] = React.useState<Mode | null>(null);
  const [initialReceiveCode, setInitialReceiveCode] =
    React.useState<string | undefined>(undefined);

  // Arriving via a scanned QR (?code=123456) jumps straight into Receive.
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    if (code && /^\d{6}$/.test(code)) {
      setInitialReceiveCode(code);
      setMode("receive");
      // Clean the URL so re-entering Receive later doesn't auto-resubmit.
      const url = new URL(window.location.href);
      url.searchParams.delete("code");
      window.history.replaceState({}, "", url.toString());
    }
  }, []);

  const goHome = React.useCallback(() => {
    setMode(null);
    setInitialReceiveCode(undefined);
  }, []);

  const selectMode = React.useCallback((m: Mode) => {
    setInitialReceiveCode(undefined);
    setMode(m);
  }, []);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <Header onHome={goHome} />
      <main className="flex flex-1 flex-col overflow-hidden">
        {mode && <ModeToggle mode={mode} onChange={selectMode} />}
        <div className="relative flex-1 overflow-hidden">
          {mode === null && (
            <Landing onSend={() => selectMode("send")} onReceive={() => selectMode("receive")} />
          )}
          {mode === "send" && <SendFlow key="send" />}
          {mode === "receive" && (
            <ReceiveFlow key="receive" initialCode={initialReceiveCode} />
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
