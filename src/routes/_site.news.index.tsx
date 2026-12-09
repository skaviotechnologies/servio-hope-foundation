import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search } from "lucide-react";
import { postsQuery } from "@/lib/site";
import { ARTICLE_CATEGORIES } from "@/lib/articles";
import { ContentCard, PageHero, CardGridSkeleton, EmptyState, ErrorState } from "@/components/site/ui";
import { Input } from "@/components/ui/input";
import heroImg from "@/assets/hero.jpg";

export const Route = createFileRoute("/_site/news/")({
  head: () => ({ meta: [
    { title: "News, Stories & Updates — Servio Hope Foundation" },
    { name: "description", content: "Foundation news, humanitarian stories, events and announcements from Servio Hope Foundation." },
    { property: "og:title", content: "News & Stories — Servio Hope Foundation" },
    { property: "og:description", content: "Foundation news, humanitarian stories, events and announcements." },
    { property: "og:type", content: "website" }, { property: "og:url", content: "https://servio-hope.lovable.app/news" },
    { name: "twitter:card", content: "summary_large_image" },
  ], links: [{ rel: "canonical", href: "https://servio-hope.lovable.app/news" }] }),
  component: NewsPage,
});

function NewsPage() {
  const q = useQuery(postsQuery);
  const [category, setCategory] = useState("All");
  const [term, setTerm] = useState("");
  const all = q.data ?? [];
  const featured = all.find(p => p.featured);
  const items = all.filter(p => (category === "All" || p.category === category) && `${p.title} ${p.excerpt} ${p.tags.join(" ")}`.toLowerCase().includes(term.toLowerCase()));
  const date = (v: string | null) => v ? new Date(v).toLocaleDateString(undefined, { dateStyle: "medium" }) : null;
  return <>
    <PageHero eyebrow="News, blog & stories" title="Stories of service and hope" intro="Updates, events and stories from Servio Hope Foundation." image={heroImg} />
    <section className="container-site py-16">
      {featured && category === "All" && !term && <Link to="/news/$slug" params={{ slug: featured.slug }} className="group mb-14 grid overflow-hidden rounded-2xl border bg-card shadow-soft md:grid-cols-2"><img src={featured.cover_url || heroImg} alt="" className="aspect-[4/3] h-full w-full object-cover" /><div className="flex flex-col justify-center p-8"><p className="eyebrow">Featured · {featured.category}</p><h2 className="mt-3 text-3xl font-extrabold text-navy group-hover:underline">{featured.title}</h2><p className="mt-4 text-muted-foreground">{featured.excerpt}</p><p className="mt-5 text-sm text-muted-foreground">{date(featured.published_at)}</p></div></Link>}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">{["All", ...ARTICLE_CATEGORIES].map(c => <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${category === c ? "border-navy bg-navy text-primary-foreground" : "bg-card text-navy hover:bg-soft"}`}>{c}</button>)}</div>
        <div className="relative lg:w-72"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" aria-hidden /><Input aria-label="Search articles" placeholder="Search stories or tags" className="pl-9" value={term} onChange={e => setTerm(e.target.value)} /></div>
      </div>
      {q.isLoading ? <CardGridSkeleton n={6} /> : q.isError ? <ErrorState /> : !items.length ? <EmptyState title="No articles found" text="Try another category or search term." /> : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map(p => <ContentCard key={p.id} to="/news/$slug" params={{ slug: p.slug }} title={p.title} summary={p.excerpt} image={p.cover_url} fallback={heroImg} meta={[p.category, date(p.published_at)].filter(Boolean).join(" · ")} />)}</div>}
    </section>
  </>;
}