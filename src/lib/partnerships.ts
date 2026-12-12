import { z } from "zod";

export const PARTNER_CATEGORIES = {
  corporate: "Corporate partner",
  institutional: "Institutional partner",
  sponsor: "Sponsor",
  community: "Community partner",
  government: "Government",
  ngo: "NGO partner",
} as const;

export const INQUIRY_TYPES = {
  corporate: "Corporate social responsibility",
  institutional: "Institutional partnership",
  sponsorship: "Sponsorship",
  collaboration: "Collaboration",
  other: "Other",
} as const;
export type InquiryType = keyof typeof INQUIRY_TYPES;

export const INQUIRY_STATUSES = { new: "New", in_discussion: "In discussion", approved: "Approved", declined: "Declined", closed: "Closed" } as const;
export type InquiryStatus = keyof typeof INQUIRY_STATUSES;

export const inquirySchema = z.object({
  organisation: z.string().trim().min(1, "Please enter your organisation").max(160),
  contact_name: z.string().trim().min(1, "Please enter a contact name").max(120),
  email: z.string().trim().email("Please enter a valid email").max(255),
  phone: z.string().trim().max(40).optional(),
  website: z.string().trim().max(255).regex(/^https?:\/\/\S+$/i, "Website must start with http:// or https://").or(z.literal("")).optional(),
  partnership_type: z.enum(Object.keys(INQUIRY_TYPES) as [InquiryType, ...InquiryType[]], { message: "Please choose a partnership type" }),
  message: z.string().trim().min(10, "Please tell us a little more (at least 10 characters)").max(3000),
  consent: z.literal(true, { message: "Please consent so we can respond to your inquiry" }),
});

export function safeWebsite(url: string | null | undefined): string | null {
  if (!url) return null;
  return /^https?:\/\//i.test(url) ? url : null;
}
