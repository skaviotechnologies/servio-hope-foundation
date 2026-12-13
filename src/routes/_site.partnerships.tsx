import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { PageHero } from "@/components/site/ui";
import { PartnershipForm } from "@/components/site/PartnershipForm";
import { partnershipQuery } from "@/lib/event-queries";
import { PARTNER_CATEGORIES, safeWebsite } from "@/lib/partnerships";
import communityImg from "@/assets/community.jpg";

export const Route = createFileRoute("/_site/partnerships")({
  loader: ({ context }) => context.queryClient.ensureQueryData(partnershipQuery),
  head: () => ({ meta: [{ title: "Partnerships | Servio Hope Foundation" }, { name: "description", content: "Explore corporate social responsibility, institutional partnerships, sponsorships and collaboration with Servio Hope Foundation in Uganda." }, { property: "og:title", content: "Partnerships — Servio Hope Foundation" }, { property: "og:description", content: "Work with us in education, healthcare, youth and community development." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: Partnerships,
});
function Partnerships() {
  const { data } = useSuspenseQuery(partnershipQuery);
  return <>
    <PageHero eyebrow="Stronger together" title="Partnerships" intro="Bring your organisation’s expertise, resources and commitment to the communities we serve." image={communityImg} />
    <section className="container-site py-14"><div className="grid gap-x-12 gap-y-8 md:grid-cols-2">{data.sections.map(s => <div key={s.id} className="border-t pt-6"><h2 className="text-2xl font-bold text-navy">{s.title}</h2><p className="mt-4 whitespace-pre-wrap break-words leading-relaxed text-muted-foreground">{s.body}</p></div>)}</div></section>
    {data.partners.length > 0 && <section className="bg-soft py-14"><div className="container-site"><h2 className="text-3xl font-bold text-navy">Our partners</h2><div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.partners.map(p => <article key={p.id} className="rounded-lg border bg-card p-6">{p.image_url && <img src={p.image_url} alt={`${p.title} logo`} className="mb-5 h-20 w-full object-contain" />}<p className="text-xs font-semibold uppercase text-emerald">{PARTNER_CATEGORIES[p.category as keyof typeof PARTNER_CATEGORIES] ?? p.category}</p><h3 className="mt-2 text-xl font-bold text-navy">{p.title}</h3><p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{p.body}</p>{safeWebsite(p.website) && <a href={safeWebsite(p.website) ?? ""} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald">Visit website <ExternalLink className="h-4 w-4" /></a>}</article>)}</div></div></section>}
    <section className="container-site max-w-3xl py-14"><h2 className="text-3xl font-bold text-navy">Start a conversation</h2><p className="mb-8 mt-3 text-muted-foreground">Tell us how you would like to work with the foundation.</p><PartnershipForm /></section>
  </>;
}
