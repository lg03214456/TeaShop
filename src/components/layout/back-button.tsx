"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

export function BackButton({
  children = "返回",
  fallbackHref = "/",
  className,
}: {
  children?: ReactNode;
  fallbackHref?: string;
  className?: string;
}) {
  const router = useRouter();

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }

    router.push(fallbackHref);
  };

  return (
    <button type="button" onClick={goBack} className={className}>
      {children}
    </button>
  );
}
