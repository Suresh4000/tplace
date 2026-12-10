import Link from "next/link";
import type { privateDatabase } from "../../lib/supabase";
import { reviewSeller, reviewSellerProduct } from "./marketplace-actions";

export async function AdminSellers({ client, feedback }: {
  client: NonNullable<ReturnType<typeof privateDatabase>>;
  feedback?: string;
}) {
  const [applications, listings, sellers] = await Promise.all([
    client.from("catalog_owners").select("id,name").eq("seller_status", "pending").order("name"),
    client.from("products").select("id,name,slug,summary,owner:catalog_owners(name)").eq("review_status", "pending").order("name"),
    client.from("catalog_owners").select("id,name,seller_status").in("seller_status", ["approved", "declined"]).order("name"),
  ]);

  return <div className="grid gap-4">
    {feedback === "saved" && <p role="status" className="admin-feedback">Review saved.</p>}
    {feedback === "error" && <p role="alert" className="admin-feedback">Could not save this review. The item may have already been reviewed.</p>}
    <section className="admin-panel grid gap-3">
      <h2 className="text-xl font-bold">Seller applications</h2>
      {applications.error ? <p role="alert">Could not load applications.</p> :
        applications.data.length === 0 ? <p>No pending seller applications.</p> : <ul className="grid gap-3">
          {applications.data.map(seller => <li key={seller.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-3">
            <strong>{seller.name}</strong>
            <form action={reviewSeller} className="flex flex-wrap gap-2">
              <input type="hidden" name="id" value={seller.id} />
              <button className="action" name="decision" value="approved">Approve seller</button>
              <button className="market-outline" name="decision" value="declined">Decline</button>
            </form>
          </li>)}
        </ul>}
    </section>
    <section className="admin-panel grid gap-3">
      <h2 className="text-xl font-bold">Listings in review</h2>
      {listings.error ? <p role="alert">Could not load listings.</p> :
        listings.data.length === 0 ? <p>No listings awaiting review.</p> : <ul className="grid gap-3">
          {listings.data.map(item => <li key={item.id} className="grid gap-2 border-t border-ink/10 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold">{item.name}</h3>
              <Link className="admin-text-link" href={`/admin?view=products&productQuery=${encodeURIComponent(item.slug)}&mediaProduct=${item.id}#product-${item.id}`}>Inspect listing</Link>
            </div>
            <p className="text-sm text-ink/75">{(item.owner as unknown as { name: string } | null)?.name}</p>
            <p className="whitespace-pre-wrap wrap-anywhere">{item.summary}</p>
            <form action={reviewSellerProduct} className="flex flex-wrap gap-2">
              <input type="hidden" name="id" value={item.id} />
              <button className="action" name="decision" value="approved">Approve and publish</button>
              <button className="market-outline" name="decision" value="changes_requested">Request changes</button>
            </form>
          </li>)}
        </ul>}
    </section>
    <section className="admin-panel grid gap-3">
      <h2 className="text-xl font-bold">Reviewed sellers</h2>
      {sellers.error ? <p role="alert">Could not load reviewed sellers.</p> :
        sellers.data.length === 0 ? <p>No reviewed sellers yet.</p> : <ul className="grid gap-2">
          {sellers.data.map(seller => <li key={seller.id} className="flex justify-between gap-2 border-t border-ink/10 pt-2">
            <span>{seller.name}</span><span className="admin-pill">{seller.seller_status === "approved" ? "Approved" : "Declined"}</span>
          </li>)}
        </ul>}
    </section>
  </div>;
}
