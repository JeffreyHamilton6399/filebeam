"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

export type LegalKind = "privacy" | "terms" | null;

export function LegalDialog({
  kind,
  onClose,
}: {
  kind: LegalKind;
  onClose: () => void;
}) {
  const open = kind !== null;
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {kind === "privacy" ? "Privacy Policy" : "Terms of Service"}
          </DialogTitle>
          <DialogDescription>
            {kind === "privacy"
              ? "How FileBeam handles your data (spoiler: it doesn't)."
              : "The rules of the road for using FileBeam."}
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-4">
          <div className="space-y-3 text-sm text-muted-foreground">
            {kind === "privacy" ? <PrivacyBody /> : <TermsBody />}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

function PrivacyBody() {
  return (
    <>
      <Section title="Files go direct — device to device">
        FileBeam transfers files directly between your devices over WebRTC. The
        actual file bytes, names, and sizes never touch any server — they travel
        only over the encrypted peer-to-peer data channel.
      </Section>
      <Section title="What the signaling server sees">
        A small signaling server relays the 6-digit code and the WebRTC handshake
        (connection info) so the two devices can find each other. It sees only
        that matchmaking data — never file data, names, or sizes. Rooms are
        ephemeral and destroyed when the transfer ends or a device disconnects.
      </Section>
      <Section title="No accounts, no file storage">
        There are no accounts and no file storage on any server.
      </Section>
      <Section title="Encrypted in transit">
        Files are protected by WebRTC DTLS encryption, which is built into the
        protocol and enabled automatically.
      </Section>
      <Section title="No analytics or tracking">
        FileBeam does not use analytics, advertising, or third-party tracking.
      </Section>
      <Section title="Local storage">
        Your theme preference is saved in your browser&apos;s localStorage. No
        other data is stored.
      </Section>
    </>
  );
}

function TermsBody() {
  return (
    <>
      <Section title="Acceptance">
        By using FileBeam, you agree to these terms. If you do not agree, do not
        use the service.
      </Section>
      <Section title="As-is service">
        FileBeam is provided &quot;as is&quot; and &quot;as available&quot;,
        without warranties of any kind. We do not guarantee uninterrupted or
        error-free transfers.
      </Section>
      <Section title="Use at your own risk">
        You are responsible for the files you send and receive. Always verify
        the source of a transfer and scan received files for malware before
        opening them.
      </Section>
      <Section title="Acceptable use">
        You agree not to use FileBeam to transfer content that is illegal, or to
        infringe on the rights of others.
      </Section>
      <Section title="Limitation of liability">
        To the maximum extent permitted by law, FileBeam and its author shall
        not be liable for any data loss, damages, or claims arising from the use
        of the service.
      </Section>
      <Section title="Changes">
        These terms may be updated. Continued use after changes constitutes
        acceptance.
      </Section>
    </>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <p className="font-medium text-foreground">{title}</p>
      <p className="leading-relaxed">{children}</p>
    </div>
  );
}
