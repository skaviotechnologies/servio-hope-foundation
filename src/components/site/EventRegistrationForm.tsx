import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { registrationSchema, registrationState, type Event } from "@/lib/events";

export function EventRegistrationForm({ event }: { event: Event }) {
  const qc = useQueryClient();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const count = useQuery({ queryKey: ["events", "count", event.id], queryFn: async () => {
    const { data, error } = await supabase.rpc("event_registration_count", { _event_id: event.id });
    if (error) throw error;
    return data;
  }, refetchInterval: 30_000 });
  const state = registrationState(event, count.data ?? 0);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = registrationSchema.safeParse({ full_name: fd.get("full_name"), email: fd.get("email"), phone: fd.get("phone"), organisation: fd.get("organisation"), notes: fd.get("notes"), consent });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check your details"); return; }
    setError(""); setBusy(true);
    const { error } = await supabase.from("event_registrations").insert({ ...parsed.data, phone: parsed.data.phone ?? "", organisation: parsed.data.organisation ?? "", notes: parsed.data.notes ?? "", event_id: event.id, email: parsed.data.email.toLowerCase() });
    setBusy(false);
    if (error) {
      setError(error.code === "23505" ? "This email is already registered for this event." : error.code === "P0001" ? error.message : "Registration could not be saved. Please try again.");
      qc.invalidateQueries({ queryKey: ["events", "count", event.id] }); return;
    }
    setSent(true); qc.invalidateQueries({ queryKey: ["events", "count", event.id] }); toast.success("Registration received");
  }
  if (sent) return <div role="status" className="border-l-4 border-emerald bg-soft p-6"><h2 className="text-xl font-bold text-navy">You’re registered</h2><p className="mt-2">We’ve received your registration. Contact the organiser if your plans change.</p></div>;
  return <section>
    <h2 className="text-2xl font-bold text-navy">Register for this event</h2>
    {count.isPending ? <p className="mt-4">Checking availability…</p> : count.isError ? <p role="alert" className="mt-4 text-destructive">Could not check availability. <Button variant="outline" onClick={() => count.refetch()}>Retry</Button></p> : !state.open ? <p className="mt-4 border-l-4 border-gold bg-soft p-5">{state.reason}</p> : <>
      {event.capacity != null && <p className="mt-2 text-sm text-muted-foreground">{Math.max(0, event.capacity - (count.data ?? 0))} places available</p>}
      <form onSubmit={submit} className="mt-5 grid gap-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">{[["full_name", "Full name", "text"], ["email", "Email", "email"], ["phone", "Phone (optional)", "tel"], ["organisation", "Organisation (optional)", "text"]].map(([name, label, type]) => <div key={name}><Label htmlFor={`reg-${name}`}>{label}</Label><Input id={`reg-${name}`} name={name} type={type} maxLength={name === "phone" ? 40 : name === "email" ? 255 : 120} className="mt-2" /></div>)}</div>
        <div><Label htmlFor="reg-notes">Anything the organiser should know? (optional)</Label><Textarea id="reg-notes" name="notes" maxLength={1000} className="mt-2" /></div>
        <div className="flex items-start gap-3"><Checkbox id="reg-consent" checked={consent} onCheckedChange={v => setConsent(v === true)} /><Label htmlFor="reg-consent" className="text-sm font-normal leading-relaxed">I consent to Servio Hope Foundation using my details to manage my registration and contact me about this event. Attendee details are private and available only to authorised staff.</Label></div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" variant="emerald" disabled={busy} className="justify-self-start">{busy ? "Registering…" : "Register"}</Button>
      </form>
    </>}
  </section>;
}
