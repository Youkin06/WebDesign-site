import Link from "next/link";

type Props = {
  size?: "sm" | "md";
  className?: string;
};

// 「SFC GAKUHI KAISHU」と「学費回収」のロゴ。大学のロゴは使わない
export function Logo({ size = "md", className = "" }: Props) {
  const small = size === "sm";
  return (
    <Link href="/" className={`group inline-flex flex-col leading-none ${className}`} aria-label="学費回収 トップへ">
      <span
        className={`font-inter font-bold text-white ${small ? "text-[9px] tracking-[0.9px]" : "text-[11px] tracking-[1.1px]"}`}
      >
        SFC GAKUHI KAISHU
      </span>
      <span
        className={`logo-mark font-dela inline-block transition-transform duration-200 group-hover:-rotate-2 group-hover:scale-105 ${small ? "mt-0.5 text-2xl" : "mt-0.5 text-[32px]"}`}
      >
        学費回収
      </span>
    </Link>
  );
}
