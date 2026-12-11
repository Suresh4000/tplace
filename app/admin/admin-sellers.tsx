import Link from "next/link";
import { SubmitButton } from "./submit-button";
import type { privateDatabase } from "../../lib/supabase";
import {
  createSellerAccount, deleteSellerAccount, reviewSeller, reviewSellerProduct,
  setSellerAccess, updateSellerCredentials, updateSellerName,
} from "./marketplace-actions";

const sellerFeedback: Record<string, string> = {
  "seller-invalid": "Enter a shop name, a seller email, and a password of at least 12 characters.",
  "seller-exists": "An account already uses that email address.",
  "seller-error": "Could not create the seller account. Check Supabase Auth and try again.",
  "seller-update-error": "Could not update the seller. Reload the page and try again.",
  "seller-credentials-error": "Could not update login credentials. Check the email and password and try again.",
  "seller-delete-confirm": "Confirm that you want to delete the seller login.",
  "seller-delete-error": "Could not finish deleting the seller login. Reload and retry from Sellers.",
};

const sellerSuccess: Record<string, string> = {
  "seller-updated": "Shop name saved.",
  "seller-credentials-saved": "Login credentials saved. Share any changes privately with the seller.",
  "seller-access-saved": "Seller access updated.",
  "seller-deleted": "Seller login deleted. Listings and enquiries are retained.",
};

const sellerStatuses: Record<string, string> = {
  approved: "Active", suspended: "Suspended", pending: "Pending", declined: "Declined", removed: "Removal pending",
};

export async function AdminSellers({ client, feedback }: {
  client: NonNullable<ReturnType<typeof privateDatabase>>;
  feedback?: string;
}) {
  const [applications, listings, sellers] = await Promise.all([
    client.from("catalog_owners").select("id,name").eq("seller_status", "pending").order("name"),
    client.from("products").select("id,name,slug,summary,owner:catalog_owners(name)").eq("review_status", "pending").order("name"),
    client.from("catalog_owners").select("id,name,user_id,seller_status").not("user_id", "is", null).order("name"),
  ]);
  const accounts = await Promise.all((sellers.data ?? []).map(async seller => {
    const response = await client.auth.admin.getUserById(seller.user_id);
    return { ...seller, email: response.data.user?.email };
  }));

  return <div className="grid gap-4">
    {feedback === "seller-created" && <p role="status" className="admin-feedback">Seller created. Share the sign-in link and credentials privately with the seller.</p>}
    {feedback && Object.hasOwn(sellerSuccess, feedback) && <p role="status" className="admin-feedback">{sellerSuccess[feedback]}</p>}
    {feedback && Object.hasOwn(sellerFeedback, feedback) && <p role="alert" className="admin-feedback">{sellerFeedback[feedback]}</p>}
    {feedback === "saved" && <p role="status" className="admin-feedback">Review saved.</p>}
    {feedback === "error" && <p role="alert" className="admin-feedback">Could not save this review. The item may have already been reviewed.</p>}
    <section className="admin-panel grid gap-3">
      <h2 className="text-xl font-bold">Create seller account</h2>
      <form action={createSellerAccount} className="grid max-w-xl gap-3">
        <label>Shop name<input name="name" required minLength={2} maxLength={100} className="field" /></label>
        <label>Seller email<input name="email" type="email" required maxLength={254} autoComplete="off" className="field" /></label>
        <label>Initial password<input name="password" type="password" required minLength={12} maxLength={72} autoComplete="new-password" className="field" /></label>
        <SubmitButton pendingLabel="Creating…" className="action justify-self-start">Create seller</SubmitButton>
      </form>
      <Link href="/seller/login" className="admin-text-link justify-self-start">Seller sign-in</Link>
    </section>
    <section className="admin-panel grid gap-3">
      <h2 className="text-xl font-bold">Seller applications</h2>
      {applications.error ? <p role="alert">Could not load applications.</p> :
        applications.data.length === 0 ? <p>No pending seller applications.</p> : <ul className="grid gap-3">
          {applications.data.map(seller => <li key={seller.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-3">
            <strong>{seller.name}</strong>
            <form action={reviewSeller} className="flex flex-wrap gap-2">
              <input type="hidden" name="id" value={seller.id} />
              <SubmitButton className="action" name="decision" value="approved">Approve seller</SubmitButton>
              <SubmitButton className="market-outline" name="decision" value="declined">Decline</SubmitButton>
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
              <SubmitButton className="action" name="decision" value="approved">Approve and publish</SubmitButton>
              <SubmitButton className="market-outline" name="decision" value="changes_requested">Request changes</SubmitButton>
            </form>
          </li>)}
        </ul>}
    </section>
    <section className="admin-panel grid gap-3">
      <h2 className="text-xl font-bold">Manage seller accounts</h2>
      {sellers.error ? <p role="alert">Could not load seller accounts.</p> :
        accounts.length === 0 ? <p>No seller accounts yet.</p> : <ul className="grid gap-3">
          {accounts.map(seller => {
            const suspended = seller.seller_status === "suspended";
            return <li key={seller.id} className="rounded-xl border border-ink/10 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-bold wrap-anywhere">{seller.name}</h3>
                  {seller.email && <p className="text-sm text-ink/70 wrap-anywhere">{seller.email}</p>}
                </div>
                <span className="admin-pill">{sellerStatuses[seller.seller_status] ?? seller.seller_status}</span>
              </div>
              {seller.seller_status !== "removed" && <details className="mt-3">
                <summary className="cursor-pointer font-semibold">Edit account</summary>
                <div className="mt-3 grid gap-4 md:grid-cols-2">
                  <form action={updateSellerName} className="grid content-start gap-2">
                    <input type="hidden" name="id" value={seller.id} />
                    <label>Shop name<input className="field" name="name" required minLength={2} maxLength={100} defaultValue={seller.name} /></label>
                    <SubmitButton className="action justify-self-start">Save shop name</SubmitButton>
                  </form>
                  <form action={updateSellerCredentials} className="grid content-start gap-2">
                    <input type="hidden" name="id" value={seller.id} />
                    <label>Login email<input className="field" name="email" type="email" required maxLength={254} defaultValue={seller.email} /></label>
                    <label>New password (optional)<input className="field" name="password" type="password" minLength={12} maxLength={72} autoComplete="new-password" /></label>
                    <SubmitButton className="action justify-self-start">Save login credentials</SubmitButton>
                  </form>
                </div>
              </details>}
              {(suspended || seller.seller_status === "approved") && <form action={setSellerAccess} className="mt-3">
                <input type="hidden" name="id" value={seller.id} />
                <SubmitButton className="market-outline" name="access" value={suspended ? "approved" : "suspended"}>{suspended ? "Restore access" : "Suspend access"}</SubmitButton>
              </form>}
              <details className="mt-3">
                <summary className="cursor-pointer font-semibold text-red-800">Delete seller login</summary>
                <form action={deleteSellerAccount} className="mt-2 grid gap-2">
                  <input type="hidden" name="id" value={seller.id} />
                  <p className="text-sm">Permanently removes the seller’s sign-in. Their listings and enquiries will be kept.</p>
                  <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" name="confirm" value="yes" required /> Confirm deletion of this seller login</label>
                  <SubmitButton pendingLabel="Deleting…" className="action justify-self-start bg-red-800">Delete login</SubmitButton>
                </form>
              </details>
            </li>;
          })}
        </ul>}
    </section>
  </div>;
}
