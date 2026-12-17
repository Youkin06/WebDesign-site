type Props = {
  defaultValue?: string;
};

// ネタを探す入力欄。記事一覧（/neta/?q=...）で絞り込む
export function SearchBar({ defaultValue }: Props) {
  return (
    <div className="border-b-2 border-ink bg-paper px-4 py-[15px]">
      <form action="/neta/" role="search" className="mx-auto max-w-[640px]">
        <label className="flex h-11 items-center gap-2.5 rounded-full border-2 border-ink bg-white px-[18px] transition-shadow focus-within:shadow-[0_0_0_4px_var(--color-yellow)] md:h-12">
          <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" fill="none" className="shrink-0">
            <circle cx="7.5" cy="7.5" r="5.25" stroke="#1a1a1a" strokeWidth="2.25" />
            <path d="M11.5 11.5 16 16" stroke="#1a1a1a" strokeWidth="2.25" strokeLinecap="round" />
          </svg>
          <span className="sr-only">ネタを探す</span>
          <input
            type="search"
            name="q"
            defaultValue={defaultValue}
            placeholder="ネタを探す（例：無料、ジム、#ソフト）"
            className="w-full min-w-0 bg-transparent text-[13px] font-bold outline-none placeholder:text-placeholder md:text-[15px]"
          />
        </label>
      </form>
    </div>
  );
}
