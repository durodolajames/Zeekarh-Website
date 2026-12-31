import { AnimBlock } from "@/components/motion/AnimBlock";
import { createClient } from "@/lib/supabase/server";

type Testimonial = {
  client_name: string;
  city: string | null;
  quote: string;
  source: string | null;
};

/**
 * "Client love" section — reads PUBLISHED testimonials from the database
 * (owner manages them in /admin/testimonials). Hidden entirely while there
 * are no published reviews: no fake quotes go live (DMCC).
 */
export async function Testimonials() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("testimonials")
    .select("client_name, city, quote, source")
    .eq("is_published", true)
    .order("sort_order");
  const list = (data as Testimonial[] | null) ?? [];
  if (list.length === 0) return null;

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
          {list.map((t, i) => (
            <AnimBlock key={t.client_name + i} delay={`d${(i % 3) + 1}` as "d1" | "d2" | "d3"}>
              <figure className="testi-card">
                <div className="testi-stars" aria-label="5 out of 5 stars">
                  {[...Array(5)].map((_, j) => (
                    <div key={j} className="star" />
                  ))}
                </div>
                <blockquote className="testi-quote">&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption className="testi-author">
                  <p className="testi-name">{t.client_name}</p>
                  <p className="testi-city">
                    {t.city ?? ""}
                    {t.source ? ` · ${t.source}` : ""}
                  </p>
                </figcaption>
              </figure>
            </AnimBlock>
          ))}
        </div>
      </div>
    </section>
  );
}
