"use client";

import { useEffect } from "react";

// 記事を開いたら、必ずページの一番上から見せる
export function ScrollToTop() {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return null;
}
