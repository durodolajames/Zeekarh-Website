import Image from "next/image";
import Link from "next/link";
import { AnimBlock } from "@/components/motion/AnimBlock";
import { FloatingLeaves } from "@/components/motion/FloatingLeaves";

/** "Hi there! I'm Ngozi" — founder intro with drifting leaves behind it. */
export function MeetAesthetician() {
  return (
    <section className="meet-section">
      <div className="meet-leaf-layer" aria-hidden="true">
        <FloatingLeaves />
      </div>
      <div className="meet-inner">
        <AnimBlock>
          <div className="meet-photo">
            <Image
              src="/images/about_zeekarh.jpeg"
              alt="Ngozi — Founder & Lead Aesthetician at Zeekarh Cosmetics"
              fill
              sizes="(max-width: 900px) 320px, 40vw"
            />
          </div>
        </AnimBlock>
        <div className="meet-content">
          <AnimBlock>
            <p className="meet-eyebrow">Meet your aesthetician</p>
          </AnimBlock>
          <AnimBlock delay="d1">
            <h2 className="meet-h2">
              Hi there! I&rsquo;m Ngozi
              <br />
              (your skin&rsquo;s best friend).
            </h2>
          </AnimBlock>
          <AnimBlock delay="d2">
            <p className="meet-body">
              I&rsquo;m an Aesthetician based in Leeds, UK. I don&rsquo;t just treat skin, I help you understand it. I
              specialise in the management of inflammatory conditions like acne, rosacea, and pigmentation. Whether
              we&rsquo;re meeting for an in-person treatment or an online consultation, my goal is to cut through the
              noise of the retail market and build a tailored skincare routine and treatment plan that actually work
              for your unique concerns.
            </p>
          </AnimBlock>
          <AnimBlock delay="d3">
            <p className="meet-body">
              With over six years of experience in hands-on clinical treatments and product curation, I&rsquo;ll say
              you&rsquo;ve found the right person.
            </p>
          </AnimBlock>
          <AnimBlock delay="d4">
            <Link className="meet-btn" href="/about">
              <span className="meet-btn-ornament">✦</span>
              Learn more
              <span className="meet-btn-ornament">✦</span>
            </Link>
          </AnimBlock>
        </div>
      </div>
    </section>
  );
}
