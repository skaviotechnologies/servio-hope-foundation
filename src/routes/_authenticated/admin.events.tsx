import { createFileRoute } from "@tanstack/react-router";
import { EventManager } from "@/components/admin/EventManager";
export const Route = createFileRoute("/_authenticated/admin/events")({
  head: () => ({ meta: [{ title: "Manage events — SHF Administration" }, { name: "description", content: "Publish events, manage registrations and record attendance." }, { property: "og:title", content: "Manage events — SHF Administration" }, { property: "og:description", content: "Event and attendee management." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }), component: EventManager,
});
