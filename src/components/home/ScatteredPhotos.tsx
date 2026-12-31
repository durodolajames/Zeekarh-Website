import Image from "next/image";
import Link from "next/link";
import { AnimBlock } from "@/components/motion/AnimBlock";
import { createClient } from "@/lib/supabase/server";

type Ratio = "" | "wide" | "tall";

const DEFAULT_LEFT: { src: string; ratio: Ratio; width: string; alignSelf?: string; delay: "d1" | "d3" }[] = [
  { src: "/images/skinana1.jpeg", ratio: "wide", width: "80%", alignSelf: "flex-end", delay: "d1" },
  { src: "/images/skinana2.jpeg", ratio: "", width: "90%", delay: "d3" },
];

const DEFAULT_RIGHT: { src: string; ratio: Ratio; width: string; alignSelf?: string; delay: "d2" | "d4" }[] = [
  { src: "/images/Glow.jpeg", ratio: "tall", width: "85%", delay: "d2" },
  { src: "/images/skinana.jpg", ratio: "wide", width: "75%", alignSelf: "flex-end", delay: "d4" },
];

const DEFAULT_MOBILE: { src: string; ratio: Ratio }[] = [
  { src: "/images/skinana1.jpeg", ratio: "wide" },
  { src: "/images/Glow.jpeg", ratio: "tall" },
  { src: "/images/skinana2.jpeg", ratio: "tall" },
  { src: "/images/skinana.jpg", ratio: "wide" },
];

const SLOT_WIDTHS = ["80%", "90%", "85%", "75%"];

function Photo({ src, ratio, width, alignSelf }: { src: string; ratio: Ratio; width: string; alignSelf?: string }) {
  return (
    <div className="scatter-photo" style={{ width, alignSelf }}>
      <div className={`scatter-photo-inner${ratio ? ` ${ratio}` : ""}`}>
        <Image
          src={src}
          alt=""
          fill
          aria-hidden="true"
          className="scatter-photo-bg"
          sizes="(max-width: 600px) 45vw, (max-width: 1024px) 30vw, 20vw"
        />
      </div>
    </div>
  );
}

/**
 * "Your skin deserves expert attention" — staggered photo collage.
 * Photos are database-driven (admin → Gallery): the first four ACTIVE
 * entries fill the collage slots; the built-in collage shows while
 * fewer than four are active.
 */
export async function ScatteredPhotos() {
  let active: { image_url: string; alt: string | null }[] = [];
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("gallery_items")
      .select("image_url, alt")
      .eq("is_active", true)
      .order("sort_order")
      .limit(4);
    active = (data as typeof active) ?? [];
  } catch {
    // fall back to the built-in collage
  }
  const dbDriven = active.length >= 4;

  const slots = dbDriven
    ? active.map((item, i) => ({
        src: item.image_url,
        ratio: (["wide", "tall", "tall", "wide"] as Ratio[])[i % 4],
        width: SLOT_WIDTHS[i] ?? "80%",
        alignSelf: i % 2 === 0 ? "flex-end" : undefined,
        delay: (`d${i + 1}` as "d1" | "d2" | "d3" | "d4"),
        alt: item.alt ?? "",
      }))
    : [...DEFAULT_LEFT, ...DEFAULT_RIGHT];

  const left = slots.filter((_, i) => i % 2 === 0).slice(0, 2);
  const right = slots.filter((_, i) => i % 2 === 1).slice(0, 2);
  const mobile = dbDriven ? slots.slice(0, 4) : DEFAULT_MOBILE;

  return (
    <section className="scatter-section">
      <div className="scatter-inner">
        {/* Left column — staggered photos */}
        <div className="scatter-col top">
          {left.map((photo) => (
            <AnimBlock key={photo.src} delay={photo.delay}>
              <Photo {...photo} />
            </AnimBlock>
          ))}
        </div>

        {/* Centre — headline */}
        <div className="scatter-center">
          <AnimBlock>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo.svg"
              alt="Zeekarh Cosmetics"
              className="scatter-ornament"
              style={{ width: 110, height: 110, opacity: 0.28 }}
            />
          </AnimBlock>
          <AnimBlock delay="d1">
            <h2 className="scatter-h2">
              Your skin deserves
              <br />
              expert attention
            </h2>
          </AnimBlock>
          <AnimBlock delay="d2">
            <p className="scatter-body">
              Just a consultation away. Results that last. A treatment that feels like luxury — and works like
              science.
            </p>
          </AnimBlock>
          <AnimBlock delay="d3">
            <Link className="btn-solid" href="/services">
              Explore treatments
            </Link>
          </AnimBlock>
          <div className="scatter-mobile-grid">
            {mobile.map((photo, index) => (
              <AnimBlock key={photo.src} delay={`d${(index % 4) + 1}` as "d1" | "d2" | "d3" | "d4"}>
                <Photo {...photo} width="100%" />
              </AnimBlock>
            ))}
          </div>
        </div>

        {/* Right column — staggered photos */}
        <div className="scatter-col bottom">
          {right.map((photo) => (
            <AnimBlock key={photo.src} delay={photo.delay}>
              <Photo {...photo} />
            </AnimBlock>
          ))}
        </div>
      </div>
    </section>
  );
}
