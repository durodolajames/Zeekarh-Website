"use client";

import { useRouter } from "next/navigation";

/** "Go back" for the 404 page: real history if there is one, home otherwise. */
export function GoBackButton({ label, className }: { label: string; className?: string }) {
  const router = useRouter();
  const goBack = () => {
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    router.push("/");
  };
  return (
    <button type="button" className={className} onClick={goBack}>
      {label}
    </button>
  );
}
