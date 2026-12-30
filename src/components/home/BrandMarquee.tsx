"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";

const IMAGES = ["/images/m1.svg", "/images/m2.svg", "/images/m3.webp", "/images/m4.png"];

function MarqueeImage({ src }: { src: string }) {
  if (src.endsWith(".svg")) {
    // next/image does not optimise SVG; plain <img> is the right tool here.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" aria-hidden="true" />;
  }
  return <Image src={src} alt="" fill sizes="(max-width: 600px) 120px, 190px" aria-hidden="true" />;
}

/** Brand/product logo strip; infinite GSAP loop (static without JS). */
export function BrandMarquee() {
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let tween: gsap.core.Tween | undefined;

    const initMarquee = () => {
      if (tween) tween.kill();
      const distance = track.scrollWidth / 2;
      gsap.set(track, { x: 0, force3D: true });
      tween = gsap.to(track, {
        x: -distance,
        duration: 34,
        ease: "none",
        repeat: -1,
      });
    };

    initMarquee();
    window.addEventListener("resize", initMarquee);

    return () => {
      window.removeEventListener("resize", initMarquee);
      if (tween) tween.kill();
    };
  }, []);

  return (
    <div className="marquee-wrap" aria-hidden="true">
      <div ref={trackRef} className="marquee-track">
        {[...IMAGES, ...IMAGES].map((src, i) => (
          <div key={i} className="marquee-item">
            <MarqueeImage src={src} />
          </div>
        ))}
      </div>
    </div>
  );
}
