import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NetaCard } from "@/components/neta-card";
import { ArticleBody } from "@/components/neta/article-body";
import { Comments } from "@/components/neta/comments";
import { ShareButtons } from "@/components/neta/share";
import { Reveal } from "@/components/reveal";
import { ScrollToTop } from "@/components/scroll-to-top";
import { SearchBar } from "@/components/search-bar";
import { allNeta, categories, getNeta, netaHref, nextNeta, noLabel, thumb } from "@/lib/neta";

export function generateStaticParams() {
  return allNeta.map((n) => ({ slug: n.slug }));
}

export async function generateMetadata({ params }: PageProps<"/neta/[slug]">): Promise<Metadata> {
  const n = getNeta((await params).slug);
  return n ? { title: n.title, description: n.lead } : {};
}

export default async function NetaDetail({ params }: PageProps<"/neta/[slug]">) {
  const n = getNeta((await params).slug);
  if (!n) notFound();
  const cat = categories[n.category];
  const next = nextNeta(n);
  const related = allNeta.filter((x) => x.category === n.category && x.slug !== n.slug).slice(0, 4);
  const others = related.length ? related : allNeta.filter((x) => x.slug !== n.slug).slice(0, 4);

  return (
    <>
      <ScrollToTop />
      <SearchBar />
      <div className="mx-auto max-w-[1152px] px-4 pt-6 pb-16">
        <nav aria-label="パンくず" className="text-xs font-bold text-muted">
          <Link href="/" className="hover:underline">トップ</Link> › <Link href="/neta/" className="hover:underline">ネタ一覧</Link> ›{" "}
          <Link href={`/neta/?cat=${n.category}`} className="hover:underline">{cat.label}</Link>
        </nav>
        <div className="mt-3 flex flex-col gap-11 md:flex-row md:items-start">
          <article className="min-w-0 flex-1 animate-fade-up border-[3px] border-ink bg-white">
            <Image src={thumb(n.slug)} alt={n.title} width={760} height={428} priority className="aspect-[760/428] w-full object-cover" />
            <div className="flex flex-col gap-4 px-4 pt-5 pb-8 md:px-7">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-[3px] text-xs font-black text-white" style={{ background: cat.color }}>{cat.label}</span>
                <span className="text-[13px] font-black text-subtle">{noLabel(n.no)}</span>
              </div>
              <h1 className="font-rock text-2xl leading-snug md:text-[32px]">{n.title}</h1>
              <div className="flex items-center gap-[7px]">
                <span className="grid size-6 place-items-center rounded-full bg-navy font-rock text-[11px] text-white">A</span>
                <span className="text-[13px] font-bold text-muted">{n.author}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {n.tags.map((t) => (
                  <span key={t.label} className="rounded-full border-[1.5px] bg-white px-2.5 py-0.5 text-xs font-black" style={{ borderColor: t.color, color: t.color }}>
                    #{t.label}
                  </span>
                ))}
              </div>
              <ArticleBody blocks={n.body} />
              <ShareButtons slug={n.slug} title={n.title} />
              <Link href={netaHref(next.slug)} className="group flex items-center gap-4 border-[3px] border-ink bg-paper p-3 transition-transform hover:-translate-y-1">
                <Image src={thumb(next.slug)} alt="" width={264} height={148} className="w-[132px] shrink-0" />
                <span>
                  <span className="block text-xs font-black text-red">次のネタへ ▸</span>
                  <span className="block text-sm font-black group-hover:underline">{next.title}</span>
                </span>
              </Link>
              <Comments slug={n.slug} />
            </div>
          </article>
          <aside className="md:w-[300px] md:shrink-0">
            <h2 className="font-rock text-xl">同じカテゴリのネタ</h2>
            <div className="mt-4 flex flex-col gap-5">
              {others.map((r, i) => (
                <Reveal key={r.slug} delay={i * 80}>
                  <NetaCard neta={r} />
                </Reveal>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
