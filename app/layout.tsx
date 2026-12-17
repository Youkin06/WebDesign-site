import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import { LoadingScreen } from "@/components/loading-screen";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

// 日本語フォントは、サイトで使っている字だけに絞ったもの（tools/fonts/subset.py で作る）を自前で配る。
// Google Fonts のまま読むと、字が細かく分かれた数百の宣言が CSS に入り、画面（読み込み画面も）が出るのが遅れるため。
// 記事を足して新しい漢字が増えたら、tools/fonts/subset.py で作り直す
const zenKaku = localFont({
  variable: "--font-zen-kaku",
  src: [
    { path: "../public/fonts/zen-kaku-gothic-new-500.woff2", weight: "500" },
    { path: "../public/fonts/zen-kaku-gothic-new-700.woff2", weight: "700" },
    { path: "../public/fonts/zen-kaku-gothic-new-900.woff2", weight: "900" },
  ],
  display: "swap",
  preload: false,
});

const delaGothic = localFont({
  variable: "--font-dela-gothic",
  src: "../public/fonts/dela-gothic-one.woff2",
  weight: "400",
  display: "swap",
  preload: false,
});

const rocknroll = localFont({
  variable: "--font-rocknroll",
  src: "../public/fonts/rocknroll-one.woff2",
  weight: "400",
  display: "swap",
  preload: false,
});

const yuseiMagic = localFont({
  variable: "--font-yusei-magic",
  src: "../public/fonts/yusei-magic.woff2",
  weight: "400",
  display: "swap",
  preload: false,
});

const inter = Inter({
  variable: "--font-inter",
  weight: "700",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "【実習】SFC学費回収",
    template: "%s｜【実習】SFC学費回収",
  },
  description: "SFC生のための学費回収メディア（非公式・授業の実習）。大学の制度や設備で、学費の元をどこまで取り返せるか。",
};

export const viewport: Viewport = {
  themeColor: "#1e3a6b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ja"
      // ページを移るときは、なめらかスクロールを止めて一番上から表示する（Next.js 16 の仕様）
      data-scroll-behavior="smooth"
      className={`${zenKaku.variable} ${delaGothic.variable} ${rocknroll.variable} ${yuseiMagic.variable} ${inter.variable} antialiased`}
    >
      <body className="flex min-h-dvh flex-col">
        <LoadingScreen />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
