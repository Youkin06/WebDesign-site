"use client";

import { useSyncExternalStore } from "react";

// いいねは仕組みが決まるまで、この端末のブラウザにだけ保存する
const KEY = "gakuhi-likes";
const listeners = new Set<() => void>();

function read(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function useLikes(slug: string) {
  return useSyncExternalStore(
    subscribe,
    () => read()[slug] ?? 0,
    () => 0,
  );
}

function addLike(slug: string) {
  const all = read();
  all[slug] = (all[slug] ?? 0) + 1;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {}
  listeners.forEach((fn) => fn());
}

function Heart({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={className}>
      <path d="M8 14s-5.5-3.4-5.5-7.2A3 3 0 0 1 8 4.6a3 3 0 0 1 5.5 2.2C13.5 10.6 8 14 8 14Z" fill="currentColor" />
    </svg>
  );
}

export function LikeCount({ slug }: { slug: string }) {
  const n = useLikes(slug);
  return (
    <span className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-line bg-white px-2 py-0.5 text-[11px] font-black text-subtle">
      <Heart className="size-3 text-subtle" />
      {n}
    </span>
  );
}

export function LikeButton({ slug }: { slug: string }) {
  const n = useLikes(slug);
  return (
    <button
      type="button"
      onClick={(e) => {
        addLike(slug);
        const el = e.currentTarget.querySelector("svg");
        el?.animate([{ transform: "scale(1)" }, { transform: "scale(1.6)" }, { transform: "scale(1)" }], { duration: 400 });
      }}
      className="press inline-flex min-h-[46px] items-center gap-2 border-[3px] border-ink bg-white px-4 text-sm font-black"
    >
      <Heart className="size-4 text-pink" />
      いいね {n}
    </button>
  );
}
