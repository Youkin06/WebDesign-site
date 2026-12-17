import type { Metadata, Viewport } from "next";
import { Dela_Gothic_One, Inter, RocknRoll_One, Yusei_Magic, Zen_Kaku_Gothic_New } from "next/font/google";
import { LoadingScreen } from "@/components/loading-screen";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

// フォントはどれも先読みしない。日本語フォントは細かく分かれていて、先読みすると最初に数百個を取りに行き、画面（読み込み画面も）が出るのが遅れる
const zenKaku = Zen_Kaku_Gothic_New({
  variable: "--font-zen-kaku",
  weight: ["500", "700", "900"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const delaGothic = Dela_Gothic_One({
  variable: "--font-dela-gothic",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const rocknroll = RocknRoll_One({
  variable: "--font-rocknroll",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const yuseiMagic = Yusei_Magic({
  variable: "--font-yusei-magic",
  weight: "400",
  subsets: ["latin"],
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
