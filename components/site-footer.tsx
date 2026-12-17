import Link from "next/link";
import { Logo } from "@/components/logo";
import { footerLinks } from "@/lib/nav";

export function SiteFooter() {
  return (
    <footer className="bg-ink pt-[30px] pb-8 md:pt-9">
      <div className="mx-auto max-w-[1152px] px-4">
        <Logo />
        <nav aria-label="フッターのメニュー" className="mt-1 flex flex-wrap gap-x-5 gap-y-2 md:gap-x-6">
          {footerLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="py-0.5 text-sm font-black text-white underline-offset-4 hover:text-yellow hover:underline"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <p className="mt-5 text-[11px] leading-[1.45] font-bold text-footer-text md:mt-4 md:text-xs">
          このサイトは非公式で、授業「Webデザインとマネジメント」の実習として制作しています。大学公式の情報ではありません。
        </p>
        <p className="mt-1 text-[11px] font-bold text-footer-text md:text-xs">© Webデザインとマネジメント A班</p>
      </div>
    </footer>
  );
}
