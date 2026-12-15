import { describe, expect, it } from "vitest";
import { kampalaLocalToIso, isoToKampalaLocal, registrationState, eventSchema } from "@/lib/events";
import { inquirySchema } from "@/lib/partnerships";

const base = { registration_enabled: true, registration_deadline: null, capacity: null, status: "scheduled", event_date: "2030-05-10", start_time: "09:00:00" };

describe("events in Africa/Kampala", () => {
  it("treats entered times as Kampala (UTC+3)", () => {
    expect(kampalaLocalToIso("2030-05-10T09:00")).toBe("2030-05-10T06:00:00.000Z");
    expect(isoToKampalaLocal("2030-05-10T06:00:00.000Z")).toBe("2030-05-10T09:00");
  });
  it("closes registration after the deadline", () => {
    const s = registrationState({ ...base, registration_deadline: "2030-05-01T00:00:00Z" }, 0, new Date("2030-05-02T00:00:00Z"));
    expect(s.open).toBe(false);
  });
  it("closes registration at capacity", () => {
    expect(registrationState({ ...base, capacity: 2 }, 2, new Date("2030-01-01")).open).toBe(false);
    expect(registrationState({ ...base, capacity: 2 }, 1, new Date("2030-01-01")).open).toBe(true);
  });
  it("closes registration for cancelled events", () => {
    expect(registrationState({ ...base, status: "cancelled" }, 0, new Date("2030-01-01")).open).toBe(false);
  });
  it("closes registration after the Kampala start time", () => {
    expect(registrationState(base, 0, new Date("2030-05-10T06:01:00Z")).open).toBe(false);
  });
  it("requires end time after start time", () => {
    expect(eventSchema.safeParse({ title: "x", event_date: "2030-05-10", start_time: "10:00", end_time: "09:00", capacity: null, organizer_email: "" }).success).toBe(false);
  });
});

describe("partnership inquiries", () => {
  it("requires consent", () => {
    expect(inquirySchema.safeParse({ organisation: "A", contact_name: "B", email: "a@b.co", partnership_type: "corporate", message: "Hello there team" }).success).toBe(false);
  });
});
