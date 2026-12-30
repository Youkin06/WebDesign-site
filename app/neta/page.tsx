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
      <PageTitle title="記事一覧" />
      <Suspense fallback={<NetaList />}>
        <NetaListFromParams />
      </Suspense>
    </div>
  );
}
