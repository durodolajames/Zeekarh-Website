/** Renders one JSON-LD object. Must be called from a Server Component. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // Safe: `data` is built in lib/schema.ts from our own typed data, never
      // from user input. "<" is escaped so a hostile string can't close the tag.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
