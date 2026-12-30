import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Markdown → HTML for a post body. The old build split the raw text on blank
 * lines and only recognised `## ` headings and standalone images; this renders
 * lists, links, emphasis and tables properly, and keeps the original classes
 * so the article looks the way the expanded cards did.
 */
export function PostBody({ content }: { content: string }) {
  return (
    <div className="blog-article-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children }) => <h2 className="blog-subheading">{children}</h2>,
          h3: ({ children }) => <h3 className="blog-subheading">{children}</h3>,
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
          img: ({ src, alt }) => (
            // Markdown images carry no dimensions for next/image; these are
            // occasional, small editorial photos — a plain <img> is fine here.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="blog-content-image"
              src={typeof src === "string" ? src : ""}
              alt={alt ?? ""}
              loading="lazy"
              decoding="async"
            />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
