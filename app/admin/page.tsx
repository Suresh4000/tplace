import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin, privateDatabase } from "../../lib/supabase";
import { logout } from "../actions";
import type { InboxParams } from "../../lib/enquiry-inbox";
import { CatalogTaxonomy } from "./catalog-taxonomy";
import { EnquiryInbox } from "./enquiry-inbox";
import { AdminProducts } from "./admin-products";
import { AdminOverview } from "./admin-overview";
import { AdminLegacyLink } from "./admin-legacy-link";
import { AdminSellers } from "./admin-sellers";
import "./admin.css";

export const dynamic = "force-dynamic";

const sections = [
  { key: "overview", label: "Overview", icon: "▦", href: "/admin" },
  { key: "products", label: "Products", icon: "▤", href: "/admin?view=products" },
  { key: "categories", label: "Categories", icon: "◫", href: "/admin?view=categories" },
  { key: "enquiries", label: "Enquiries", icon: "✉", href: "/admin?view=enquiries" },
  { key: "sellers", label: "Sellers", icon: "◇", href: "/admin?view=sellers" },
] as const;

function activeSection(params: InboxParams) {
  const requested = sections.find(item => item.key === params.view);
  if (requested) return requested;
  if (params.q || params.status || params.enquiryPage || params.enquiryFeedback || params.enquiry) return sections[3];
  const feedback = String(params.error ?? params.saved ?? "");
  if (feedback.startsWith("category") || feedback.startsWith("subcategory")) return sections[2];
  if (params.screenshotProduct || ["product", "status", "details", "preview"].includes(feedback)) return sections[1];
  return sections[0];
}

async function AdminCategories({ client, params }: { client: NonNullable<ReturnType<typeof privateDatabase>>; params: InboxParams }) {
  const [categories, subcategories] = await Promise.all([
    client.from("categories").select("id,slug,name").order("name"),
    client.from("subcategories").select("category_id,slug,name").order("name"),
  ]);
  if (categories.error || subcategories.error) return <p role="alert" className="admin-feedback">Could not load categories and subcategories.</p>;
  return <CatalogTaxonomy categories={categories.data} subcategories={subcategories.data}
    saved={typeof params.saved === "string" ? params.saved : undefined}
    error={typeof params.error === "string" ? params.error : undefined} />;
}

export default async function Admin({ searchParams }: { searchParams: Promise<InboxParams> }) {
  if (!(await isAdmin())) redirect("/admin/login");
  const client = privateDatabase();
  if (!client) return <main className="p-8">Admin database access is not configured.</main>;

  const params = await searchParams;
  const active = activeSection(params);
  const productQuery = typeof params.productQuery === "string" ? params.productQuery.trim().slice(0, 120) : "";

  return (
    <div className="admin-shell">
      {active.key === "overview" && <AdminLegacyLink />}
      <aside className="admin-sidebar">
        <Link href="/admin" className="admin-brand" aria-label="tplace admin overview">
          <span aria-hidden="true">✦</span><strong>tplace</strong><small>Super admin</small>
        </Link>
        <nav aria-label="Admin sections">
          {sections.map(section => <Link key={section.key} href={section.href}
            aria-current={section.key === active.key ? "page" : undefined}>
            <span aria-hidden="true">{section.icon}</span>{section.label}
          </Link>)}
        </nav>
        <div className="admin-sidebar-footer">
          <Link href="/">View storefront <span aria-hidden="true">↗</span></Link>
          <form action={logout}><button type="submit">Sign out</button></form>
        </div>
      </aside>
      <main className="admin-main" id="admin-content">
        <header className="admin-topbar">
          <h1>{active.key === "overview" ? "Dashboard" : active.label}</h1>
          <form role="search" action="/admin" className="admin-search">
            <input type="hidden" name="view" value="products" />
            <label htmlFor="admin-search" className="sr-only">Search products</label>
            <input id="admin-search" name="productQuery" type="search" defaultValue={productQuery} maxLength={120} placeholder="Search products…" />
            <button type="submit">Search</button>
          </form>
          {active.key === "overview" && <Link className="action admin-add" href="/admin?view=products&new=1#new-product">Add product</Link>}
        </header>
        {active.key === "overview" && <AdminOverview client={client} />}
        {active.key === "products" && <AdminProducts client={client} params={params} query={productQuery} />}
        {active.key === "categories" && <AdminCategories client={client} params={params} />}
        {active.key === "enquiries" && <EnquiryInbox client={client} params={params} />}
        {active.key === "sellers" && <AdminSellers client={client} feedback={typeof params.review === "string" ? params.review : undefined} />}
      </main>
    </div>
  );
}
