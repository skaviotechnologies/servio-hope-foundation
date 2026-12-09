import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Facebook, Link2, Linkedin, MessageCircle, Twitter } from "lucide-react";
import { toast } from "sonner";
import { articleDetailQuery } from "@/lib/articles";
import { collectionItems } from "@/lib/programmes";
import { ArticleContent } from "@/components/site/ArticleContent";
import { ContentCard, EmptyState, ErrorState } from "@/components/site/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import heroImg from "@/assets/hero.jpg";

export const Route = createFileRoute("/_site/news/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(articleDetailQuery(params.slug)),
  head: ({ loaderData, params }) => {
    const a = loaderData?.article;
    const title = a ? `${a.seo_title || a.title} — Servio Hope Foundation` : "Article unavailable — Servio Hope Foundation";
    const description = a ? (a.seo_description || a.excerpt || "A story from Servio Hope Foundation.") : "This article is not available.";
    const url = `https://servio-hope.lovable.app/news/${encodeURIComponent(params.slug)}`;
    return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "article" }, { property: "og:url", content: url }, { name: "twitter:card", content: "summary_large_image" },
      ...(a?.cover_url?.startsWith("https://") ? [{ property: "og:image", content: a.cover_url }, { name: "twitter:image", content: a.cover_url }] : []),
      ...(a?.published_at ? [{ property: "article:published_time", content: a.published_at }] : []),
      ...(!a ? [{ name: "robots", content: "noindex" }] : [])],
      links: [{ rel: "canonical", href: url }],
      scripts: a ? [{ type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "Article", headline: a.title, description, datePublished: a.published_at, author: a.author ? { "@type": "Person", name: a.author } : undefined, image: a.cover_url?.startsWith("https://") ? a.cover_url : undefined, mainEntityOfPage: url }) }] : [] };
  },
  errorComponent: () => <div className="container-site py-16"><ErrorState /></div>,
  component: ArticlePage,
});

function ArticlePage() {
  const { slug } = Route.useParams();
  const q = useQuery(articleDetailQuery(slug));
  if (q.isLoading) return <div className="container-site space-y-6 py-16" aria-busy="true"><Skeleton className="h-10 w-2/3" /><Skeleton className="aspect-[21/9] w-full" /><Skeleton className="h-4 w-full" /></div>;
  if (q.isError) return <div className="container-site py-16"><ErrorState /></div>;
  if (!q.data) return <div className="container-site py-16"><EmptyState title="Article unavailable" text="This article may have moved or is not published yet." /><p className="mt-6 text-center"><Link to="/news" className="font-semibold text-emerald">← All news</Link></p></div>;
  const { article: a, related } = q.data;
  const url = `https://servio-hope.lovable.app/news/${encodeURIComponent(a.slug)}`;
  const text = encodeURIComponent(a.title);
  const shares = [
    { label: "Share on Facebook", icon: Facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { label: "Share on X", icon: Twitter, href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${text}` },
    { label: "Share on LinkedIn", icon: Linkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}` },
    { label: "Share on WhatsApp", icon: MessageCircle, href: `https://wa.me/?text=${text}%20${encodeURIComponent(url)}` },
  ];
  const gallery = collectionItems(a.gallery).filter(g => g["url"]?.startsWith("https://"));
  return <article className="pb-20">
    <header className="container-site max-w-4xl pt-10">
      <Link to="/news" className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald hover:underline"><ArrowLeft className="size-4" /> All news</Link>
      <p className="eyebrow mt-8">{a.category}</p>
      <h1 className="mt-3 text-4xl font-extrabold text-navy md:text-5xl">{a.title}</h1>
      {a.excerpt && <p className="mt-5 text-xl text-muted-foreground">{a.excerpt}</p>}
      <p className="mt-5 text-sm text-muted-foreground">{a.author && <>By {a.author} · </>}{a.published_at && <time dateTime={a.published_at}>{new Date(a.published_at).toLocaleDateString(undefined, { dateStyle: "long" })}</time>}</p>
    </header>
    {a.cover_url && <div className="container-site mt-10"><img src={a.cover_url} alt="" className="aspect-[21/9] w-full rounded-3xl object-cover shadow-lift" /></div>}
    <div className="container-site mt-12 max-w-4xl">
      <ArticleContent content={a.content} body={a.body} />
      {gallery.length > 0 && <section className="mt-14" aria-labelledby="gallery-title"><h2 id="gallery-title" className="text-2xl font-bold text-navy">Gallery</h2><div className="mt-6 grid gap-4 sm:grid-cols-2">{gallery.map((g, i) => <figure key={i}><img src={g["url"]} alt={g["alt"] ?? ""} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />{g["caption"] && <figcaption className="mt-2 text-sm text-muted-foreground">{g["caption"]}</figcaption>}</figure>)}</div></section>}
      {a.tags.length > 0 && <ul className="mt-10 flex flex-wrap gap-2" aria-label="Tags">{a.tags.map(t => <li key={t} className="rounded-full bg-soft px-3 py-1 text-sm text-navy">#{t}</li>)}</ul>}
      <div className="mt-10 flex flex-wrap items-center gap-2 border-t pt-6"><span className="mr-2 text-sm font-semibold text-navy">Share this story</span>{shares.map(s => <Button key={s.label} asChild variant="outline" size="icon"><a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} title={s.label}><s.icon /></a></Button>)}<Button variant="outline" size="icon" aria-label="Copy link" title="Copy link" onClick={async () => { try { await navigator.clipboard.writeText(url); toast.success("Link copied"); } catch { toast.error("Could not copy link"); } }}><Link2 /></Button></div>
    </div>
    {related.length > 0 && <section className="container-site mt-20" aria-labelledby="related-title"><h2 id="related-title" className="mb-8 text-3xl font-extrabold text-navy">Related articles</h2><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{related.map(p => <ContentCard key={p.id} to="/news/$slug" params={{ slug: p.slug }} title={p.title} summary={p.excerpt} image={p.cover_url} fallback={heroImg} meta={p.category} />)}</div></section>}
  </article>;
}