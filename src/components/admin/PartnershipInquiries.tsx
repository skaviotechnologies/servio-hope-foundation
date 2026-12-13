import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Mail, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INQUIRY_STATUSES, INQUIRY_TYPES, type InquiryStatus, type InquiryType } from "@/lib/partnerships";
import { useRoles } from "@/lib/roles";
type Inquiry = Tables<"partnership_inquiries">;
export function PartnershipInquiries() {
  const qc = useQueryClient();
  const roles = useRoles();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const query = useQuery({ queryKey: ["admin", "partnership-inquiries"], queryFn: async () => { const { data, error } = await supabase.from("partnership_inquiries").select("*").order("created_at", { ascending: false }); if (error) throw error; return data; } });
  const items = (query.data ?? []).filter(i => (filter === "all" || i.status === filter) && `${i.organisation} ${i.contact_name} ${i.email}`.toLowerCase().includes(search.toLowerCase()));
  return <div><h1 className="text-3xl font-extrabold text-navy">Partnership inquiries</h1><div className="mt-6 flex flex-wrap gap-3"><Input className="max-w-sm" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search inquiries" placeholder="Search inquiries…" /><Select value={filter} onValueChange={setFilter}><SelectTrigger className="w-48" aria-label="Filter inquiries"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All statuses</SelectItem>{Object.entries(INQUIRY_STATUSES).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent></Select></div>
    <div className="mt-6 divide-y">{query.isPending ? <p>Loading…</p> : query.isError ? <p className="text-destructive" role="alert">Could not load inquiries.</p> : !items.length ? <p className="py-8 text-muted-foreground">No inquiries match.</p> : items.map(i => <InquiryRow key={i.id} inquiry={i} admin={roles.data?.roles.includes("admin") ?? false} onSaved={() => qc.invalidateQueries({ queryKey: ["admin", "partnership-inquiries"] })} />)}</div>
  </div>;
}
function InquiryRow({ inquiry: i, admin, onSaved }: { inquiry: Inquiry; admin: boolean; onSaved: () => void }) {
  const [status, setStatus] = useState(i.status);
  const [notes, setNotes] = useState(i.internal_notes);
  const [busy, setBusy] = useState(false);
  async function save(remove = false) {
    if (remove && !confirm("Delete this inquiry?")) return;
    setBusy(true);
    const result = remove ? await supabase.from("partnership_inquiries").delete().eq("id", i.id).select("id").single() : await supabase.from("partnership_inquiries").update({ status, internal_notes: notes }).eq("id", i.id).select("id").single();
    setBusy(false);
    if (result.error) { toast.error("Inquiry could not be saved"); return; } onSaved(); toast.success(remove ? "Inquiry deleted" : "Inquiry saved");
  }
  return <article className="py-6"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="text-xl font-bold text-navy">{i.organisation}</h2><p className="mt-1 text-sm text-muted-foreground">{i.contact_name} · {INQUIRY_TYPES[i.partnership_type as InquiryType]} · {INQUIRY_STATUSES[i.status as InquiryStatus]}</p><p className="mt-1 break-all text-sm">{i.email}{i.phone ? ` · ${i.phone}` : ""}</p></div><Button variant="outline" asChild><a href={`mailto:${encodeURIComponent(i.email)}?subject=${encodeURIComponent("Your partnership inquiry — Servio Hope Foundation")}`}><Mail /> Contact</a></Button></div><p className="mt-4 whitespace-pre-wrap break-words">{i.message}</p>{i.website && <p className="mt-2 break-all text-sm text-muted-foreground">Website: {i.website}</p>}<div className="mt-5 grid gap-4 md:grid-cols-[180px_1fr]"><div><Label htmlFor={`inquiry-status-${i.id}`}>Status</Label><Select value={status} onValueChange={setStatus}><SelectTrigger id={`inquiry-status-${i.id}`} className="mt-2"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(INQUIRY_STATUSES).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent></Select></div><div><Label htmlFor={`inquiry-notes-${i.id}`}>Internal notes</Label><Textarea id={`inquiry-notes-${i.id}`} value={notes} onChange={e => setNotes(e.target.value)} maxLength={5000} className="mt-2" /></div></div><div className="mt-4 flex gap-2"><Button disabled={busy} onClick={() => save()}>Save inquiry</Button>{admin && <Button variant="ghost" disabled={busy} onClick={() => save(true)}><Trash2 /> Delete inquiry</Button>}</div></article>;
}
