import type { Metadata, Viewport } from "next";
import { Baloo_2, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const display = Baloo_2({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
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
    "Memphis Reborn — a bright, tactile toy-universe portfolio. One continuous daylight soundstage: a toybox lid, a gumball hub, four project playsets, a circuit train and a rocket launch pad. Built with Next.js, React Three Fiber and custom GLSL.",
  keywords: [
    "creative developer",
    "webgl portfolio",
    "three.js",
    "react three fiber",
    "GLSL",
    "creative coding",
  ],
  authors: [{ name: "Umesh" }],
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Umesh",
    title: "Umesh — MERN Architect",
    description: "A bright, tactile toy-universe scroll through a developer's work.",
    images: [{ url: "/og.jpg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Umesh — MERN Architect",
    description: "A bright, tactile toy-universe scroll through a developer's work.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#FFF7EC",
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
