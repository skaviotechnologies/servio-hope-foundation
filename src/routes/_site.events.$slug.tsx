import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDays, MapPin, Mail, Phone, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EventRegistrationForm } from "@/components/site/EventRegistrationForm";
import { eventDetailQuery } from "@/lib/event-queries";
import { formatEventDate, formatTime, formatKampala, EVENT_STATUS_LABELS, type EventStatus } from "@/lib/events";
import communityImg from "@/assets/community.jpg";

export const Route = createFileRoute("/_site/events/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(eventDetailQuery(params.slug)),
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.title} | SHF Events` : "Event unavailable | Servio Hope Foundation";
    const description = loaderData?.description.slice(0, 160) || "Event details and registration with Servio Hope Foundation.";
    const image = loaderData?.image_url?.startsWith("https://") ? loaderData.image_url : null;
    return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []), ...(!loaderData ? [{ name: "robots", content: "noindex" }] : [])] };
  }, component: EventPage,
});
function EventPage() {
  const { slug } = Route.useParams();
  const { data: e } = useSuspenseQuery(eventDetailQuery(slug));
  if (!e) return <section className="container-site py-20"><h1 className="text-3xl font-bold text-navy">Event unavailable</h1><Button asChild className="mt-6"><Link to="/events">All events</Link></Button></section>;
  return <>
    <section className="relative isolate overflow-hidden bg-navy text-primary-foreground"><img src={e.image_url || communityImg} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-40" /><div className="absolute inset-0 -z-10 bg-hero-overlay" /><div className="container-site py-16"><Link to="/events" className="inline-flex items-center gap-2 text-sm"><ArrowLeft className="h-4 w-4" /> All events</Link><h1 className="mt-6 max-w-4xl break-words text-4xl font-extrabold md:text-5xl">{e.title}</h1><p className="mt-5 text-lg">{formatEventDate(e.event_date)} · {formatTime(e.start_time)}–{formatTime(e.end_time)} EAT</p></div></section>
    <section className="container-site grid gap-12 py-14 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
      <div className="min-w-0"><Badge variant="outline">{EVENT_STATUS_LABELS[e.status as EventStatus] ?? e.status}</Badge><h2 className="mt-5 text-2xl font-bold text-navy">About the event</h2><p className="mt-4 whitespace-pre-wrap break-words leading-relaxed">{e.description}</p><div className="mt-10 border-t pt-8"><EventRegistrationForm event={e} /></div></div>
      <aside className="space-y-6 border-t pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"><div><h2 className="text-xl font-bold text-navy">Event details</h2><p className="mt-4 flex gap-3"><CalendarDays className="h-5 w-5 shrink-0 text-emerald" /><span>{formatEventDate(e.event_date)}<br />{formatTime(e.start_time)}–{formatTime(e.end_time)}<br /><span className="text-sm text-muted-foreground">Africa/Kampala (EAT, UTC+3)</span></span></p><p className="mt-4 flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-emerald" /><span>{[e.venue, e.district, e.country].filter(Boolean).join(", ")}</span></p></div>
      {e.registration_deadline && <div><h3 className="font-bold text-navy">Registration deadline</h3><p className="mt-2 text-sm">{formatKampala(e.registration_deadline)}</p></div>}
      {e.capacity != null && <p className="text-sm">Registration capacity: {e.capacity}</p>}
      {(e.organizer_name || e.organizer_email || e.organizer_phone) && <div><h3 className="font-bold text-navy">Organiser contact</h3><p className="mt-2">{e.organizer_name}</p>{e.organizer_email && <a className="mt-3 flex items-center gap-2 break-all text-sm text-emerald" href={`mailto:${encodeURIComponent(e.organizer_email)}`}><Mail className="h-4 w-4 shrink-0" />{e.organizer_email}</a>}{e.organizer_phone && <a className="mt-3 flex items-center gap-2 text-sm text-emerald" href={`tel:${e.organizer_phone.replace(/[^+\d]/g, "")}`}><Phone className="h-4 w-4" />{e.organizer_phone}</a>}</div>}</aside>
    </section>
  </>;
}
