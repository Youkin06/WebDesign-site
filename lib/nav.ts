// ヘッダーとフッターのリンク
export const headerLinks = [
  { href: "/", label: "トップ" },
  { href: "/neta/", label: "記事一覧" },
  { href: "/gacha/", label: "ガチャ" },
  { href: "/map/", label: "マップ" },
] as const;

export const footerLinks = [
  { href: "/", label: "トップ" },
  { href: "/neta/", label: "記事一覧" },
  { href: "/gacha/", label: "学費回収ガチャ" },
  { href: "/map/", label: "キャンパスマップ" },
  { href: "/plan/", label: "回収プラン" },
  { href: "/about/", label: "このサイトについて" },
] as const;
