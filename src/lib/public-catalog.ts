import { cache } from "react";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { CATEGORY_IMAGES, SERVICES, type Service, type ServiceCategory } from "@/data/services";

/**
 * The public catalogue, read from the services table the owner edits in the
 * admin, merged with the static file's display-only metadata (per-service
 * images, "From" price prefixes, copy fallbacks). Falls back to the static
 * list when the DB is unreachable or empty, so the site never renders
 * without a menu.
 *
 * `cache()` makes this one DB read per request even when a page calls it in
 * both generateMetadata and the component. Pages using it export
 * `revalidate = 0` so admin price edits show immediately.
 */
export const getPublicServices = cache(async (): Promise<Service[]> => {
  try {
    const supabase = createServiceRoleClient();
    const [svcQ, catQ] = await Promise.all([
      supabase
        .from("services")
        .select("slug, name, description, duration_minutes, price_pence, image_url, is_active, sort_order, category_id")
        .eq("is_active", true)
        .order("sort_order"),
      supabase.from("service_categories").select("id, name, sort_order").order("sort_order"),
    ]);
    if (!svcQ.data || svcQ.data.length === 0) return SERVICES;

    const cats = new Map((catQ.data ?? []).map((c) => [c.id, c]));
    const catNames = (catQ.data ?? []).map((c) => c.name);
    const staticBySlug = new Map(SERVICES.map((s) => [s.slug, s]));
    const knownCategory = (name: string): ServiceCategory | null =>
      name in CATEGORY_IMAGES ? (name as ServiceCategory) : null;

    const services: Service[] = svcQ.data.map((row) => {
      const dbCat = cats.get(row.category_id);
      const stat = staticBySlug.get(row.slug);
      // Display category: the owner's DB name when it is one the image map
      // knows (so serviceImage keeps working); the static one otherwise.
      const category = (dbCat && knownCategory(dbCat.name)) || stat?.category || "Facials";
      const from = stat ? /^From /.test(stat.price) : false;
      return {
        slug: row.slug,
        category,
        title: row.name,
        description: row.description ?? stat?.description ?? "",
        durationMinutes: row.duration_minutes,
        duration: fmtDuration(row.duration_minutes),
        price: (from ? "From £" : "£") + fmtPrice(row.price_pence),
        // Photo: the owner's per-service upload, else the static one.
        // Menus render the leaf placeholder when neither exists.
        image: row.image_url ?? stat?.image ?? undefined,
        tag: stat?.tag,
      };
    });

    // Group by DB category order (drives the /services filter pills), stable
    // within a category so each service keeps its own sort_order.
    return services.sort((a, b) => {
      const ca = catNames.indexOf(a.category);
      const cb = catNames.indexOf(b.category);
      return (ca === -1 ? 99 : ca) - (cb === -1 ? 99 : cb);
    });
  } catch {
    return SERVICES;
  }
});

function fmtDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return h === 1 ? "1 h" : `${h} h`;
  return `${h} h ${m} min`;
}

function fmtPrice(pence: number): string {
  const pounds = pence / 100;
  return pounds % 1 === 0 ? String(pounds) : pounds.toFixed(2);
}
