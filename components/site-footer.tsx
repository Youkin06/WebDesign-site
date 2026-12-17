import Link from "next/link";
import { Logo } from "@/components/logo";

// フッターは情報を絞る：ロゴ、主なリンク3つ、非公式の一文だけ
const links = [
  { href: "/neta/", label: "記事一覧" },
  { href: "/plan/", label: "回収プラン" },
  { href: "/about/", label: "このサイトについて" },
];

export function SiteFooter() {
  return (
    <footer className="bg-ink py-7">
      <div className="mx-auto flex max-w-[1152px] flex-col gap-4 px-4 md:flex-row md:items-end md:justify-between">
        <Logo />
        <div className="flex flex-col gap-2 md:items-end">
          <nav aria-label="フッターのメニュー" className="flex flex-wrap gap-x-5 gap-y-1">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="py-1 text-sm font-black text-white underline-offset-4 hover:text-yellow hover:underline">
                {link.label}
              </Link>
            ))}
          </nav>
          <p className="text-[11px] font-bold text-footer-text md:text-xs">非公式・授業「Webデザインとマネジメント」の実習（A班）</p>
        </div>
      </div>
    </footer>
  );
}
