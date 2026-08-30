import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Space_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/filebeam/theme-provider";

const sans = Space_Grotesk({
  variable: "--font-app-sans",
  subsets: ["latin"],
});

const mono = Space_Mono({
  variable: "--font-app-mono",
  weight: ["400", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FileBeam: send a file straight to another device",
  description:
    "Opens a direct connection between two browsers and moves the file across it. No size cap, no account, and the file never sits on a server.",
  authors: [{ name: "Jeffrey Hamilton" }],
  icons: {
    icon: "/beam.svg",
    apple: "/beam.svg",
  },
  openGraph: {
    title: "FileBeam",
    description:
      "Send a file straight from one device to another. It never touches a server.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "FileBeam",
    description:
      "Send a file straight from one device to another.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#8b5cf6",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${sans.variable} ${mono.variable} antialiased bg-background text-foreground`}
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
