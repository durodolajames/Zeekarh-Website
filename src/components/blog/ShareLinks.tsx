"use client";

import { useState } from "react";
import { SITE } from "@/data/site";

/**
 * WhatsApp / X / Facebook / copy-link row. URLs are built from the canonical
 * origin rather than window.location so server and client markup agree.
 */
export function ShareLinks({ title, path }: { title: string; path: string }) {
  const [copied, setCopied] = useState(false);
  const postUrl = `${SITE.url}${path}`;
  const encodedUrl = encodeURIComponent(postUrl);
  const encodedTitle = encodeURIComponent(title);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(postUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="blog-share-row">
      <a
        className="blog-share-btn"
        href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
        target="_blank"
        rel="noreferrer"
      >
        WhatsApp
      </a>
      <a
        className="blog-share-btn"
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noreferrer"
      >
        Share on X
      </a>
      <a
        className="blog-share-btn"
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noreferrer"
      >
        Facebook
      </a>
      <button type="button" className="blog-share-btn" onClick={handleCopyLink}>
        Copy link
      </button>
      {copied ? <span className="blog-copy-note">Copied</span> : null}
    </div>
  );
}
