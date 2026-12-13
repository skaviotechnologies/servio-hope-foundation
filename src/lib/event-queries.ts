import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const eventsQuery = queryOptions({
  queryKey: ["events", "public"],
  queryFn: async () => {
    const { data, error } = await supabase.from("events").select("*").eq("published", true).eq("archived", false).order("event_date").order("start_time");
    if (error) throw error;
    return data;
  }, staleTime: 0,
});
export const eventDetailQuery = (slug: string) => queryOptions({
  queryKey: ["events", "detail", slug],
  queryFn: async () => {
    const { data, error } = await supabase.from("events").select("*").eq("slug", slug).eq("published", true).eq("archived", false).maybeSingle();
    if (error) throw error;
    return data;
  }, staleTime: 0,
});
export const partnershipQuery = queryOptions({
  queryKey: ["partners", "public"],
  queryFn: async () => {
    const [partners, sections] = await Promise.all([
      supabase.from("partners").select("*").eq("published", true).order("sort_order").order("title"),
      supabase.from("partnership_sections").select("*").eq("published", true).order("sort_order").order("title"),
    ]);
    if (partners.error) throw partners.error;
    if (sections.error) throw sections.error;
    return { partners: partners.data, sections: sections.data };
  }, staleTime: 0,
});
