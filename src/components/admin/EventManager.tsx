import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Eye, EyeOff, Archive, ArchiveRestore, Users, Download, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ImageUpload } from "./ImageUpload";
import { KampalaDatePicker } from "./KampalaDatePicker";
import { slugify } from "@/lib/site";
import { downloadCsv } from "@/lib/volunteers";
import { attendeesCsv, eventSchema, formatEventDate, EVENT_STATUSES, EVENT_STATUS_LABELS, kampalaLocalToIso, isoToKampalaLocal, validateDeadline, type Event, type EventStatus, type EventRegistration } from "@/lib/events";

type Draft = Omit<Event, "id" | "created_at" | "updated_at"> & { id?: string };
const empty: Draft = { title: "", slug: "", description: "", event_date: "", start_time: "09:00", end_time: "17:00", venue: "", district: "", country: "Uganda", image_url: null, registration_enabled: true, registration_deadline: null, capacity: null, organizer_name: "", organizer_email: "", organizer_phone: "", status: "scheduled", published: false, archived: false };

export function EventManager() {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [attendees, setAttendees] = useState<Event | null>(null);
  const [search, setSearch] = useState("");
  const [archived, setArchived] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const list = useQuery({ queryKey: ["admin", "events"], queryFn: async () => { const { data, error } = await supabase.from("events").select("*").order("event_date", { ascending: false }); if (error) throw error; return data; } });
  function invalidate() { qc.invalidateQueries({ queryKey: ["admin", "events"] }); qc.invalidateQueries({ queryKey: ["events"] }); }
  async function patch(e: Event, values: Partial<Event>) {
    setBusy(true);
    const { data, error } = await supabase.from("events").update(values).eq("id", e.id).select("id").single();
    setBusy(false);
    if (error || !data) { toast.error(error?.message ?? "Event could not be updated"); return; }
    invalidate(); toast.success("Event saved");
  }
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!draft) return;
    const parsed = eventSchema.safeParse(draft);
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check event details"); return; }
    const invalidDeadline = validateDeadline(draft.registration_deadline, draft);
    if (invalidDeadline) { setError(invalidDeadline); return; }
    if (!draft.description.trim() || !draft.venue.trim()) { setError("Description and venue are required"); return; }
    const slug = slugify(draft.slug || draft.title);
    if (!slug) { setError("Please enter a URL slug"); return; }
    const { id, ...values } = draft;
    const payload = { ...values, ...parsed.data, slug, published: draft.archived ? false : draft.published };
    setBusy(true); setError("");
    const result = id ? await supabase.from("events").update(payload).eq("id", id).select("id").single() : await supabase.from("events").insert(payload).select("id").single();
    setBusy(false);
    if (result.error) { setError(result.error.code === "23505" ? "That slug is already in use" : result.error.message); return; }
    setDraft(null); invalidate(); toast.success("Event saved");
  }
  function set<K extends keyof Draft>(key: K, value: Draft[K]) { setDraft(d => d ? { ...d, [key]: value } : d); }
  const items = (list.data ?? []).filter(e => e.archived === archived && `${e.title} ${e.venue} ${e.district}`.toLowerCase().includes(search.toLowerCase()));
  const text = (key: "title" | "slug" | "venue" | "district" | "country" | "organizer_name" | "organizer_email" | "organizer_phone", label: string, limit: number) => <div><Label htmlFor={`event-${key}`}>{label}</Label><Input id={`event-${key}`} value={draft?.[key] ?? ""} onChange={e => set(key, e.target.value)} maxLength={limit} className="mt-2" /></div>;
  return <div>
    <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl font-extrabold text-navy">Events</h1><Button onClick={() => { setDraft({ ...empty }); setError(""); }}><Plus /> New event</Button></div>
    <div className="mt-6 flex flex-wrap gap-3"><Input value={search} onChange={e => setSearch(e.target.value)} aria-label="Search events" placeholder="Search events…" className="max-w-sm" /><Button variant={!archived ? "default" : "outline"} onClick={() => setArchived(false)}>Current</Button><Button variant={archived ? "default" : "outline"} onClick={() => setArchived(true)}>Archived</Button></div>
    <div className="mt-6 divide-y rounded-lg border bg-card">{list.isPending ? <p className="p-6">Loading…</p> : list.isError ? <p role="alert" className="p-6 text-destructive">Could not load events.</p> : !items.length ? <p className="p-8 text-muted-foreground">No events match.</p> : items.map(e => <article key={e.id} className="flex flex-wrap items-center gap-3 p-5">
      {e.image_url && <img src={e.image_url} alt="" className="h-16 w-24 rounded object-cover" />}<div className="min-w-0 flex-1 basis-48"><h2 className="break-words font-bold text-navy">{e.title}</h2><p className="mt-1 text-sm text-muted-foreground">{formatEventDate(e.event_date)} · {e.start_time.slice(0, 5)} EAT</p><div className="mt-2 flex flex-wrap gap-2"><Badge variant="outline">{EVENT_STATUS_LABELS[e.status as EventStatus]}</Badge><Badge variant={e.published ? "default" : "secondary"}>{e.archived ? "Archived" : e.published ? "Published" : "Draft"}</Badge></div></div>
      <div className="flex flex-wrap gap-1"><Button variant="outline" size="sm" onClick={() => setAttendees(e)}><Users /> Registrations</Button><Button variant="ghost" size="icon" title="Edit event" aria-label="Edit event" onClick={() => { const { created_at, updated_at, ...values } = e; setDraft(values); setError(""); }}><Pencil /></Button><Button variant="ghost" size="icon" title={e.published ? "Unpublish event" : "Publish event"} aria-label={e.published ? "Unpublish event" : "Publish event"} disabled={busy || e.archived} onClick={() => patch(e, { published: !e.published })}>{e.published ? <EyeOff /> : <Eye />}</Button><Button variant="ghost" size="icon" title={e.archived ? "Restore event" : "Archive event"} aria-label={e.archived ? "Restore event" : "Archive event"} disabled={busy} onClick={() => patch(e, { archived: !e.archived, published: false })}>{e.archived ? <ArchiveRestore /> : <Archive />}</Button></div>
    </article>)}</div>
    <Dialog open={!!draft} onOpenChange={open => { if (!open && !busy) setDraft(null); }}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>{draft?.id ? "Edit event" : "New event"}</DialogTitle></DialogHeader>{draft && <form onSubmit={save} className="grid gap-5" noValidate>
      {text("title", "Event title", 200)}{text("slug", "URL slug (optional)", 80)}<div><Label htmlFor="event-description">Description</Label><Textarea id="event-description" rows={5} value={draft.description} onChange={e => set("description", e.target.value)} maxLength={20000} className="mt-2" /></div>
      <p className="text-sm font-medium text-emerald">All event times: Africa/Kampala (EAT, UTC+3)</p>
      <div><Label htmlFor="event-date">Event date</Label><KampalaDatePicker id="event-date" value={draft.event_date} onChange={v => set("event_date", v)} /></div><div className="grid grid-cols-2 gap-4"><div><Label htmlFor="event-start">Start time</Label><Input id="event-start" type="time" value={draft.start_time} onChange={e => set("start_time", e.target.value)} className="mt-2" /></div><div><Label htmlFor="event-end">End time</Label><Input id="event-end" type="time" value={draft.end_time} onChange={e => set("end_time", e.target.value)} className="mt-2" /></div></div>
      {text("venue", "Venue", 300)}<div className="grid gap-4 sm:grid-cols-2">{text("district", "District", 120)}{text("country", "Country", 120)}</div><ImageUpload value={draft.image_url} onChange={v => set("image_url", v)} label="Event image" />
      <div className="flex items-center gap-3"><Switch id="event-registration" checked={draft.registration_enabled} onCheckedChange={v => set("registration_enabled", v)} /><Label htmlFor="event-registration">Accept registrations</Label></div>
      <div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="event-deadline">Registration deadline (EAT, optional)</Label><Input id="event-deadline" type="datetime-local" value={isoToKampalaLocal(draft.registration_deadline)} onChange={e => set("registration_deadline", kampalaLocalToIso(e.target.value))} className="mt-2" /></div><div><Label htmlFor="event-capacity">Capacity (blank for unlimited)</Label><Input id="event-capacity" type="number" min={1} step={1} value={draft.capacity ?? ""} onChange={e => set("capacity", e.target.value ? Number(e.target.value) : null)} className="mt-2" /></div></div>
      {text("organizer_name", "Organiser name", 160)}<div className="grid gap-4 sm:grid-cols-2">{text("organizer_email", "Organiser email", 255)}{text("organizer_phone", "Organiser phone", 40)}</div>
      <div><Label htmlFor="event-status">Event status</Label><Select value={draft.status} onValueChange={v => set("status", v)}><SelectTrigger id="event-status" className="mt-2"><SelectValue /></SelectTrigger><SelectContent>{EVENT_STATUSES.map(s => <SelectItem key={s} value={s}>{EVENT_STATUS_LABELS[s]}</SelectItem>)}</SelectContent></Select></div>
      <div className="flex items-center gap-3"><Switch id="event-published" disabled={draft.archived} checked={draft.published} onCheckedChange={v => set("published", v)} /><Label htmlFor="event-published">Published on website</Label></div>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<div className="flex justify-end gap-3"><Button variant="outline" type="button" onClick={() => setDraft(null)} disabled={busy}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save event"}</Button></div>
    </form>}</DialogContent></Dialog>
    <Dialog open={!!attendees} onOpenChange={open => { if (!open) setAttendees(null); }}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl"><DialogHeader><DialogTitle>Registrations — {attendees?.title}</DialogTitle></DialogHeader>{attendees && <Attendees key={attendees.id} event={attendees} />}</DialogContent></Dialog>
  </div>;
}
function Attendees({ event }: { event: Event }) {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const query = useQuery({ queryKey: ["admin", "event-registrations", event.id], queryFn: async () => { const { data, error } = await supabase.from("event_registrations").select("*").eq("event_id", event.id).order("created_at"); if (error) throw error; return data; } });
  async function update(r: EventRegistration, remove = false) {
    if (remove && !confirm(`Remove ${r.full_name}'s registration?`)) return;
    setBusy(true);
    const result = remove ? await supabase.from("event_registrations").delete().eq("id", r.id).select("id").single() : await supabase.from("event_registrations").update({ attended: !r.attended }).eq("id", r.id).select("id").single();
    setBusy(false);
    if (result.error) { toast.error("Registration could not be updated"); return; }
    qc.invalidateQueries({ queryKey: ["admin", "event-registrations", event.id] }); qc.invalidateQueries({ queryKey: ["events", "count", event.id] });
    toast.success(remove ? "Registration removed" : "Attendance saved");
  }
  const rows = (query.data ?? []).filter(r => `${r.full_name} ${r.email} ${r.organisation}`.toLowerCase().includes(search.toLowerCase()));
  return <div><div className="flex flex-wrap items-center gap-3"><p className="mr-auto text-sm">{query.data?.length ?? 0} registrations · {query.data?.filter(r => r.attended).length ?? 0} attended</p><Button variant="outline" disabled={!rows.length} onClick={() => downloadCsv(`attendees-${event.slug}.csv`, attendeesCsv(event, rows))}><Download /> Export attendees</Button></div><Input className="mt-4" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search attendees" placeholder="Search attendees…" />
    <div className="mt-4 divide-y">{query.isPending ? <p>Loading…</p> : query.isError ? <p role="alert" className="text-destructive">Could not load registrations.</p> : !rows.length ? <p className="py-8 text-muted-foreground">No registrations match.</p> : rows.map(r => <article key={r.id} className="flex items-start gap-4 py-4"><div className="min-w-0 flex-1"><h3 className="break-words font-bold text-navy">{r.full_name}</h3><a href={`mailto:${encodeURIComponent(r.email)}`} className="break-all text-sm text-emerald">{r.email}</a>{r.phone && <p className="text-sm">{r.phone}</p>}{r.organisation && <p className="text-sm">{r.organisation}</p>}{r.notes && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">{r.notes}</p>}</div><div className="flex items-center gap-2"><Checkbox id={`attended-${r.id}`} checked={r.attended} disabled={busy} onCheckedChange={() => update(r)} /><Label htmlFor={`attended-${r.id}`}>Attended</Label></div><Button variant="ghost" size="icon" title="Remove registration" aria-label={`Remove ${r.full_name}`} disabled={busy} onClick={() => update(r, true)}><Trash2 className="text-destructive" /></Button></article>)}</div>
  </div>;
}
