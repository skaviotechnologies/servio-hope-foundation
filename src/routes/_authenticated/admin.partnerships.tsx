import { createFileRoute } from "@tanstack/react-router";
import { ContentManager } from "@/components/admin/ContentManager";
import { PartnershipInquiries } from "@/components/admin/PartnershipInquiries";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PARTNER_CATEGORIES } from "@/lib/partnerships";
import { useRoles } from "@/lib/roles";
export const Route = createFileRoute("/_authenticated/admin/partnerships")({
  head: () => ({ meta: [{ title: "Manage partnerships — SHF Administration" }, { name: "description", content: "Review partner listings, partnership information and collaboration inquiries." }, { property: "og:title", content: "Manage partnerships — SHF Administration" }, { property: "og:description", content: "Partner approval and inquiry management." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }), component: PartnershipsAdmin,
});
function PartnershipsAdmin() {
  const roles = useRoles();
  return <Tabs defaultValue="partners"><TabsList className="mb-8 flex h-auto flex-wrap justify-start"><TabsTrigger value="partners">Partners</TabsTrigger><TabsTrigger value="sections">Page content</TabsTrigger><TabsTrigger value="inquiries">Inquiries</TabsTrigger></TabsList>
    <TabsContent value="partners">{roles.isLoading ? <p>Loading…</p> : !roles.data?.roles.includes("admin") ? <p>Only administrators can approve and manage partner listings.</p> : <ContentManager table="partners" title="Partners" singular="partner" nameLabel="Partner name" publicPath="/partnerships" approvalRequired defaults={{ category: "institutional", sort_order: 0 }} fields={[{ name: "image_url", label: "Partner logo", type: "image" }, { name: "body", label: "Description", type: "longtext" }, { name: "website", label: "Website (https://)", type: "text" }, { name: "category", label: "Partnership category", type: "select", options: Object.entries(PARTNER_CATEGORIES).map(([value, label]) => ({ value, label })) }, { name: "sort_order", label: "Display order", type: "number" }]} />}</TabsContent>
    <TabsContent value="sections"><ContentManager table="partnership_sections" title="Partnership page content" singular="section" publicPath="/partnerships" defaults={{ sort_order: 0 }} fields={[{ name: "body", label: "Text", type: "longtext" }, { name: "sort_order", label: "Display order", type: "number" }]} /></TabsContent>
    <TabsContent value="inquiries"><PartnershipInquiries /></TabsContent>
  </Tabs>;
}
