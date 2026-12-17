"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { footerLinks, headerLinks } from "@/lib/nav";

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isTop = pathname === "/";

  // メニューを開いている間は後ろをスクロールさせない
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className={isTop ? "absolute inset-x-0 top-0 z-40" : "relative z-40 bg-navy"}>
      <div
        className={`mx-auto flex max-w-[1152px] items-center justify-between px-4 ${isTop ? "h-16 md:h-[90px]" : "h-16 md:h-[72px]"}`}
      >
        <div className="md:hidden">
          <Logo size="sm" />
        </div>
        <div className="hidden md:block">
          <Logo />
        </div>

        {isTop ? (
          <nav
            aria-label="メインメニュー"
            className="hidden -skew-x-6 items-center gap-7 bg-charcoal py-3 pr-3 pl-9 shadow-[0_6px_0_rgba(0,0,0,0.35)] md:flex"
          >
            {headerLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="skew-x-6 text-[14px] font-black text-white transition-colors hover:text-yellow"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/neta/"
              className="press inline-flex min-h-11 items-center bg-flame px-6 text-[17px] font-black text-white"
            >
              <span className="skew-x-6">ネタを見る！</span>
            </Link>
          </nav>
        ) : (
          <nav aria-label="メインメニュー" className="hidden items-center gap-[30px] md:flex">
            {headerLinks.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className="group flex flex-col gap-1 text-[17px] font-black text-white"
                >
                  {link.label}
                  <span
                    className={`h-[3px] origin-left bg-yellow transition-transform duration-300 ${active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`}
                  />
                </Link>
              );
            })}
            <span className="rounded-md bg-navy-deep px-3 py-[7px] text-xs font-black text-white">
              非公式・授業の実習
            </span>
          </nav>
        )}

        <button
          type="button"
          className="relative grid size-12 place-items-center md:hidden"
          aria-label={open ? "メニューを閉じる" : "メニューを開く"}
          aria-expanded={open}
          aria-controls="sp-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="relative block h-[22px] w-[30px]">
            <span
              className={`absolute left-0 top-0 h-1 w-full rounded-sm bg-white transition-transform duration-300 ${open ? "translate-y-[9px] rotate-45" : ""}`}
            />
            <span
              className={`absolute left-0 top-[9px] h-1 w-full rounded-sm bg-white transition-opacity duration-200 ${open ? "opacity-0" : ""}`}
            />
            <span
              className={`absolute left-0 top-[18px] h-1 w-full rounded-sm bg-white transition-transform duration-300 ${open ? "-translate-y-[9px] -rotate-45" : ""}`}
            />
          </span>
        </button>
      </div>

      {/* スマホのメニュー */}
      <div
        id="sp-menu"
        className={`fixed inset-x-0 top-16 bottom-0 z-30 overflow-y-auto bg-navy transition-[opacity,visibility] duration-300 md:hidden ${open ? "visible opacity-100" : "invisible opacity-0"}`}
      >
        <nav aria-label="スマホのメニュー" className="flex flex-col gap-1 px-4 pt-4 pb-10">
          {footerLinks.map((link, i) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                style={{ transitionDelay: open ? `${80 + i * 50}ms` : "0ms" }}
                className={`flex min-h-14 items-center justify-between border-b-2 border-white/15 text-xl font-black text-white transition-[opacity,transform] duration-300 ${open ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0"}`}
              >
                <span className={active ? "text-yellow" : ""}>{link.label}</span>
                <span aria-hidden className="text-yellow">
                  ›
                </span>
              </Link>
            );
          })}
          <span className="mt-6 self-start rounded-md bg-navy-deep px-3 py-[7px] text-xs font-black text-white">
            非公式・授業の実習
          </span>
        </nav>
      </div>
    </header>
  );
}
