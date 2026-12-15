import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";

export type Event = Tables<"events">;
export type EventRegistration = Tables<"event_registrations">;

export const EVENT_TZ = "Africa/Kampala";
/** Kampala is UTC+3 all year (no daylight saving). */
export const KAMPALA_OFFSET = "+03:00";

export const EVENT_STATUSES = ["scheduled", "postponed", "cancelled", "completed"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];
export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  scheduled: "Scheduled",
  postponed: "Postponed",
  cancelled: "Cancelled",
  completed: "Completed",
};

/** Convert a datetime-local value entered in Kampala time to an ISO instant. */
export function kampalaLocalToIso(local: string): string | null {
  if (!local) return null;
  const v = local.length === 16 ? `${local}:00` : local;
  const d = new Date(`${v}${KAMPALA_OFFSET}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Convert an ISO instant to a datetime-local value in Kampala time. */
export function isoToKampalaLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 3 * 3600_000);
  return d.toISOString().slice(0, 16);
}

/** Event start as an absolute instant (date + time are Kampala local). */
export function eventStart(e: Pick<Event, "event_date" | "start_time">): Date {
  return new Date(`${e.event_date}T${e.start_time.slice(0, 5)}:00${KAMPALA_OFFSET}`);
}

export function formatEventDate(date: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: EVENT_TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" })
    .format(new Date(`${date}T12:00:00${KAMPALA_OFFSET}`));
}

export function formatTime(t: string): string {
  return t.slice(0, 5);
}

export function formatKampala(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: EVENT_TZ, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) + " EAT";
}

export type RegistrationState = { open: boolean; reason: string };

export function registrationState(e: Pick<Event, "registration_enabled" | "registration_deadline" | "capacity" | "status" | "event_date" | "start_time">, taken: number, now = new Date()): RegistrationState {
  if (!e.registration_enabled) return { open: false, reason: "Registration is not required for this event." };
  if (e.status !== "scheduled") return { open: false, reason: `This event is ${EVENT_STATUS_LABELS[e.status as EventStatus]?.toLowerCase() ?? e.status}.` };
  if (e.registration_deadline && now > new Date(e.registration_deadline)) return { open: false, reason: "The registration deadline has passed." };
  if (now > eventStart(e)) return { open: false, reason: "This event has already started." };
  if (e.capacity != null && taken >= e.capacity) return { open: false, reason: "This event is fully booked." };
  return { open: true, reason: "" };
}

export const registrationSchema = z.object({
  full_name: z.string().trim().min(1, "Please enter your full name").max(120),
  email: z.string().trim().email("Please enter a valid email").max(255),
  phone: z.string().trim().max(40).optional(),
  organisation: z.string().trim().max(160).optional(),
  notes: z.string().trim().max(1000).optional(),
  consent: z.literal(true, { message: "Please consent so we can process your registration" }),
});

export const eventSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date is required"),
  start_time: z.string().regex(/^\d{2}:\d{2}/, "Start time is required"),
  end_time: z.string().regex(/^\d{2}:\d{2}/, "End time is required"),
  capacity: z.number().int().positive("Capacity must be at least 1").nullable(),
  organizer_email: z.string().trim().email("Organiser email is invalid").or(z.literal("")),
}).refine((v) => v.end_time.slice(0, 5) > v.start_time.slice(0, 5), { message: "End time must be after start time", path: ["end_time"] });

export function validateDeadline(deadlineIso: string | null, e: Pick<Event, "event_date" | "end_time">): string | null {
  if (!deadlineIso) return null;
  const end = new Date(`${e.event_date}T${e.end_time.slice(0, 5)}:00${KAMPALA_OFFSET}`);
  return new Date(deadlineIso) > end ? "Registration deadline must be before the event ends" : null;
}

function csvCell(value: string | number | boolean | null | undefined): string {
  const raw = value == null ? "" : String(value);
  const s = /^[=+@\-\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function attendeesCsv(event: Pick<Event, "title">, rows: EventRegistration[]): string {
  const header = ["Event", "Full name", "Email", "Phone", "Organisation", "Notes", "Attended", "Registered (EAT)"];
  const body = rows.map((r) => [event.title, r.full_name, r.email, r.phone, r.organisation, r.notes, r.attended ? "Yes" : "No", formatKampala(r.created_at)]);
  return [header, ...body].map((r) => r.map(csvCell).join(",")).join("\n");
}
