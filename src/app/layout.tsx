import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/filebeam/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FileBeam — Beam files between devices",
  description:
    "Transfer files directly between any two devices, peer-to-peer. No uploads, no sign-up, no size limits. Your files never touch a server.",
  keywords: [
    "FileBeam",
    "file transfer",
    "peer-to-peer",
    "WebRTC",
    "send files",
    "P2P",
  ],
  authors: [{ name: "Jeffrey Hamilton" }],
  icons: {
    icon: "/beam.svg",
    apple: "/beam.svg",
  },
  openGraph: {
    title: "FileBeam — Beam files between devices",
    description:
      "Transfer files directly between any two devices, peer-to-peer. No uploads, no sign-up, no size limits.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "FileBeam",
    description:
      "Beam files between devices, peer-to-peer. Your files never touch a server.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#10b981",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
