"use client";

import { useEffect, useState } from "react";

type Comment = { name: string; text: string; at: number };

// コメントは仕組みが決まるまで、この端末のブラウザにだけ保存する（仮）
export function Comments({ slug }: { slug: string }) {
  const key = `gakuhi-comments-${slug}`;
  const [list, setList] = useState<Comment[]>([]);
  const [name, setName] = useState("");
  const [text, setText] = useState("");

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setList(JSON.parse(localStorage.getItem(key) || "[]"));
    } catch {}
  }, [key]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const next = [{ name: name.trim() || "匿名", text: text.trim(), at: Date.now() }, ...list];
    setList(next);
    setText("");
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  };

  return (
    <section className="border-t-[3px] border-dashed border-line pt-6">
      <h2 className="font-rock text-[22px]">コメント</h2>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-2.5">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="ニックネーム（空欄なら匿名）" className="h-[46px] border-2 border-ink bg-white px-3.5 font-bold outline-none placeholder:text-placeholder focus:shadow-[0_0_0_3px_var(--color-yellow)]" />
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="このネタ、使ったことある？" rows={3} className="border-2 border-ink bg-white px-3.5 py-2.5 font-bold outline-none placeholder:text-placeholder focus:shadow-[0_0_0_3px_var(--color-yellow)]" />
        <button type="submit" className="press h-12 self-start border-[3px] border-ink bg-yellow px-5 text-[15px] font-black shadow-drop">
          コメントする
        </button>
      </form>
      {list.length === 0 ? (
        <p className="mt-3 text-xs font-bold text-subtle">まだコメントはありません。最初のひとことをどうぞ。</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {list.map((c) => (
            <li key={c.at} className="animate-fade-up border-2 border-ink bg-white px-4 py-3">
              <p className="text-xs font-black text-muted">{c.name}</p>
              <p className="mt-1 font-bold whitespace-pre-wrap">{c.text}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-[11px] font-bold text-subtle">※ いまはこの端末にだけ保存されます（コメント機能は準備中）。</p>
    </section>
  );
}
