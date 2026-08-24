import Experience from "@/components/canvas/Experience";
import SmoothScroll from "@/components/SmoothScroll";
import Loader from "@/components/ui/Loader";
import Hud from "@/components/ui/Hud";
import Sections from "@/components/ui/Sections";
import CaseStudy from "@/components/ui/CaseStudy";
import { EMAIL, SOCIALS } from "@/lib/data";

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Kael Voss",
  jobTitle: "Creative Developer",
  email: `mailto:${EMAIL}`,
  url: "https://kaelvoss.dev",
  sameAs: SOCIALS.filter((s) => s.href.startsWith("http")).map((s) => s.href),
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />
      <a className="skip" href="#contact">
        Skip to contact
      </a>

      {/* Scroll engine (Lenis + GSAP sync) */}
      <SmoothScroll />

      {/* The living 3D world */}
      <div className="canvas-root" aria-hidden>
        <Experience />
      </div>

      {/* Narrative + chrome */}
      <main>
        <Sections />
      </main>
      <Hud />
      <CaseStudy />
      <Loader />
    </>
  );
}
