import { AnimBlock } from "@/components/motion/AnimBlock";
import { TESTIMONIALS } from "@/data/home";

export function Testimonials() {
  return (
    <section className="testi-strip">
      <div className="testi-inner">
        <div className="testi-header">
          <AnimBlock>
            <p className="section-eyebrow">Client love</p>
          </AnimBlock>
          <AnimBlock delay="d1">
            <h2 className="section-h2">Stories of transformation.</h2>
          </AnimBlock>
        </div>
        <div className="testi-grid">
          {TESTIMONIALS.map((t, i) => (
            <AnimBlock key={t.name} delay={`d${i + 1}` as "d1" | "d2" | "d3"}>
              <figure className="testi-card">
                <div className="testi-stars" aria-label="5 out of 5 stars">
                  {[...Array(5)].map((_, j) => (
                    <div key={j} className="star" />
                  ))}
                </div>
                <blockquote className="testi-quote">&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption className="testi-author">
                  <p className="testi-name">{t.name}</p>
                  <p className="testi-city">{t.city}</p>
                </figcaption>
              </figure>
            </AnimBlock>
          ))}
        </div>
      </div>
    </section>
  );
}
