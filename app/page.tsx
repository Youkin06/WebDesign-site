import { SearchBar } from "@/components/search-bar";

// トップページの中身は #6 で Figma どおりに作る
export default function Home() {
  return (
    <>
      <div className="h-[300px] bg-ink" />
      <SearchBar />
      <p className="mx-auto max-w-[1152px] px-4 py-10 font-bold">本サイトは講義課題として制作したものです。</p>
    </>
  );
}
