import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const serif = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-serif",
  display: "swap",
});

const sans = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://kaelvoss.dev"),
  title: {
    default: "Kael Voss — Creative Developer",
    template: "%s — Kael Voss",
  },
  description:
    "A cinematic, scroll-driven 3D portfolio. One continuous world in seven chapters — from cosmic noise to a glowing portal. Built with Next.js, React Three Fiber and custom GLSL.",
  keywords: [
    "creative developer",
    "webgl portfolio",
    "three.js",
    "react three fiber",
    "GLSL",
    "creative coding",
  ],
  authors: [{ name: "Kael Voss" }],
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Kael Voss",
    title: "Kael Voss — Creative Developer",
    description: "A cinematic, scroll-driven 3D portfolio in seven chapters.",
    images: [{ url: "/og.jpg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kael Voss — Creative Developer",
    description: "A cinematic, scroll-driven 3D portfolio in seven chapters.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#050508",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
