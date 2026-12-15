import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INQUIRY_TYPES, inquirySchema } from "@/lib/partnerships";

export function PartnershipForm() {
  const [type, setType] = useState("collaboration");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = inquirySchema.safeParse({ organisation: fd.get("organisation"), contact_name: fd.get("contact_name"), email: fd.get("email"), phone: fd.get("phone"), website: fd.get("website"), message: fd.get("message"), partnership_type: type, consent });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check your details"); return; }
    setError(""); setBusy(true);
    const { error } = await supabase.from("partnership_inquiries").insert({ ...parsed.data, phone: parsed.data.phone ?? "", website: parsed.data.website ?? "" });
    setBusy(false);
    if (error) { setError("Your inquiry could not be sent. Please try again."); return; }
    setSent(true);
  }
  if (sent) return <div role="status" className="border-l-4 border-emerald bg-soft p-6"><h3 className="text-xl font-bold text-navy">Thank you for reaching out</h3><p className="mt-2">Your inquiry is with our team. We’ll contact you to discuss the opportunity.</p><Button variant="outline" className="mt-4" onClick={() => { setSent(false); setConsent(false); }}>Send another inquiry</Button></div>;
  return <form onSubmit={submit} noValidate className="grid gap-5">
    <div className="grid gap-5 sm:grid-cols-2">{[["organisation", "Organisation", 160], ["contact_name", "Contact name", 120], ["email", "Email", 255], ["phone", "Phone (optional)", 40], ["website", "Website (optional)", 255]].map(([name, label, limit]) => <div key={String(name)}><Label htmlFor={`partner-${name}`}>{label}</Label><Input id={`partner-${name}`} name={String(name)} type={name === "email" ? "email" : name === "phone" ? "tel" : "text"} maxLength={Number(limit)} className="mt-2" /></div>)}
    <div><Label htmlFor="partner-type">Partnership opportunity</Label><Select value={type} onValueChange={setType}><SelectTrigger id="partner-type" className="mt-2"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(INQUIRY_TYPES).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent></Select></div></div>
    <div><Label htmlFor="partner-message">Tell us about your proposal</Label><Textarea id="partner-message" name="message" rows={5} maxLength={3000} className="mt-2" /></div>
    <div className="flex items-start gap-3"><Checkbox id="partner-consent" checked={consent} onCheckedChange={v => setConsent(v === true)} /><Label htmlFor="partner-consent" className="text-sm font-normal leading-relaxed">I consent to Servio Hope Foundation using these details to review and respond to my inquiry. Inquiries remain private; submitting one does not establish a partnership.</Label></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Button type="submit" variant="emerald" disabled={busy} className="justify-self-start">{busy ? "Sending…" : "Send partnership inquiry"}</Button>
  </form>;
}
