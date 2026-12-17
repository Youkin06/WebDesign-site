import Image from "next/image";
import Link from "next/link";
import "./logo.css";

type Props = {
  size?: "sm" | "md";
  className?: string;
};

// 「SFC GAKUHI KAISHU」と「学費回収」のロゴ（Codex CLI で作ったロゴ画像）。大学のロゴは使わない
export function Logo({ size = "md", className = "" }: Props) {
  const small = size === "sm";
  return (
    <Link href="/" className={`group inline-flex flex-col leading-none ${className}`} aria-label="学費回収 トップへ">
      <span
        className={`font-inter font-bold text-white ${small ? "text-[9px] tracking-[0.9px]" : "text-[11px] tracking-[1.1px]"}`}
      >
        SFC GAKUHI KAISHU
      </span>
      <span className={`logo-stamp mt-1 block ${small ? "w-[104px]" : "w-[136px]"}`}>
        <span className="logo-body">
          <Image src="/images/logo.webp" alt="学費回収" width={720} height={243} priority className="block h-auto w-full" />
          <span aria-hidden className="logo-shine" />
        </span>
      </span>
    </Link>
  );
}
