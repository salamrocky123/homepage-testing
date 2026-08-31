import type { Metadata, Viewport } from "next";
import { Anton, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const display = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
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
    default: "Umesh — MERN Architect",
    template: "%s — Umesh",
  },
  description:
    "Hot Metal — a kinetic-type letterpress portfolio. One continuous pressroom: a glyph storm that sets the name, a working press, project posters printed live, type cases of skills and a final print run. Built with Next.js, React Three Fiber and custom GLSL.",
  keywords: [
    "creative developer",
    "webgl portfolio",
    "three.js",
    "react three fiber",
    "GLSL",
    "creative coding",
    "kinetic typography",
  ],
  authors: [{ name: "Umesh" }],
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Umesh",
    title: "Umesh — MERN Architect",
    description: "A letterpress shop made of living type. Ink on paper, in one electric red.",
    images: [{ url: "/og.jpg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Umesh — MERN Architect",
    description: "A letterpress shop made of living type. Ink on paper, in one electric red.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#FAF7F0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${sans.variable} ${mono.variable}`}
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}

