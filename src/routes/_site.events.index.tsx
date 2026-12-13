import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarDays, MapPin, ArrowRight } from "lucide-react";
import { PageHero } from "@/components/site/ui";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { eventsQuery } from "@/lib/event-queries";
import { eventStart, formatEventDate, formatTime, EVENT_STATUS_LABELS, type EventStatus } from "@/lib/events";
import communityImg from "@/assets/community.jpg";

export const Route = createFileRoute("/_site/events/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(eventsQuery),
  head: () => ({ meta: [{ title: "Events | Servio Hope Foundation" }, { name: "description", content: "Explore foundation events in Uganda and register to take part in education, healthcare and community activities." }, { property: "og:title", content: "Events — Servio Hope Foundation" }, { property: "og:description", content: "Join our upcoming community events in Uganda." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Events,
});
function Events() {
  const { data } = useSuspenseQuery(eventsQuery);
  const [past, setPast] = useState(false);
  const items = data.filter(e => (e.status === "completed" || eventStart(e) < new Date()) === past);
  return <>
    <PageHero eyebrow="Together in action" title="Events" intro="Meet, learn and take part in community life with Servio Hope Foundation." image={communityImg} />
    <section className="container-site py-14">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4"><h2 className="text-2xl font-bold text-navy">{past ? "Past events" : "Upcoming events"}</h2><div className="flex gap-2"><Button variant={past ? "outline" : "default"} onClick={() => setPast(false)}>Upcoming</Button><Button variant={past ? "default" : "outline"} onClick={() => setPast(true)}>Past events</Button></div></div>
      {items.length === 0 ? <p className="border-t py-10 text-muted-foreground">{past ? "No past events published yet." : "New events will appear here once announced."}</p> : <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{items.map(e => <article key={e.id} className="overflow-hidden rounded-lg border bg-card">
        <Link to="/events/$slug" params={{ slug: e.slug }}><img src={e.image_url || communityImg} alt={e.title} className="aspect-[16/9] w-full object-cover" /></Link>
        <div className="space-y-4 p-6"><Badge variant="outline">{EVENT_STATUS_LABELS[e.status as EventStatus] ?? e.status}</Badge><h3 className="text-xl font-bold text-navy"><Link to="/events/$slug" params={{ slug: e.slug }}>{e.title}</Link></h3><p className="flex gap-2 text-sm"><CalendarDays className="h-4 w-4 shrink-0 text-emerald" /><span>{formatEventDate(e.event_date)}<br />{formatTime(e.start_time)}–{formatTime(e.end_time)} EAT</span></p><p className="flex gap-2 text-sm"><MapPin className="h-4 w-4 shrink-0 text-emerald" /><span>{[e.venue, e.district, e.country].filter(Boolean).join(", ")}</span></p><p className="line-clamp-3 text-sm text-muted-foreground">{e.description}</p><Button variant="outline" asChild><Link to="/events/$slug" params={{ slug: e.slug }}>View event <ArrowRight /></Link></Button></div>
      </article>)}</div>}
    </section>
  </>;
}
