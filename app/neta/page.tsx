import type { Metadata } from "next";
import { Suspense } from "react";
import { NetaList, NetaListFromParams } from "@/components/neta/neta-list";
import { PageTitle } from "@/components/page-title";
import { SearchBar } from "@/components/search-bar";
import "@/components/top/top.css";

export const metadata: Metadata = { title: "記事一覧" };

export default function NetaPage() {
  return (
    <div className="pattern-bg">
      <SearchBar />
      <PageTitle title="記事一覧" lead="学費は1日あたり約4,300円。大学の設備と制度で、どこまで取り返せるか。" />
      <Suspense fallback={<NetaList />}>
        <NetaListFromParams />
      </Suspense>
    </div>
  );
}
