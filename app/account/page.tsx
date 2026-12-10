import Link from "next/link";
import { redirect } from "next/navigation";
import { enquiryStatuses } from "../../lib/enquiry-inbox";
import { confirmedUser, privateDatabase } from "../../lib/supabase";
import { MarketHeader, StorefrontFooter } from "../storefront-shell";
import { signOutAccount } from "./actions";

const date = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

export default async function BuyerAccount() {
  const user = await confirmedUser();
  if (!user) redirect("/account/login");
  const client = privateDatabase();
  const enquiries = await client?.from("enquiries").select("id,message,status,created_at,product:products(name,slug,status)")
    .eq("buyer_user_id", user.id).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(50);

  return <div className="market">
    <MarketHeader />
    <main className="market-width market-browse">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0"><h1>Buyer dashboard</h1><p className="market-muted mt-2">{user.email}</p></div>
        <div className="flex flex-wrap gap-2">
          <Link href="/seller" className="market-outline">Seller dashboard</Link>
          <form action={signOutAccount}><button className="market-outline">Sign out</button></form>
        </div>
      </header>
      <section className="market-panel mt-6 grid gap-4">
        <h2 className="text-xl font-bold">Your enquiries</h2>
        {!enquiries || enquiries.error ? <p role="alert">Could not load your enquiries.</p>
          : enquiries.data.length === 0 ? <p>Enquiries you send while signed in with your account email will appear here.</p>
          : <ul className="grid gap-4">
            {enquiries.data.map(enquiry => {
              const product = enquiry.product as unknown as { name: string; slug: string; status: string } | null;
              return <li key={enquiry.id} className="grid gap-2 border-t border-ink/10 pt-3">
                <div className="flex flex-wrap justify-between gap-2">
                  <h3 className="font-semibold">{product?.status === "published" ? <Link href={`/products/${product.slug}`} className="underline">{product.name}</Link> : product?.name ?? "General enquiry"}</h3>
                  <span className="market-label">{enquiryStatuses[enquiry.status as keyof typeof enquiryStatuses]}</span>
                </div>
                <time dateTime={enquiry.created_at} className="market-muted">{date.format(new Date(enquiry.created_at))}</time>
                <p className="whitespace-pre-wrap wrap-anywhere">{enquiry.message}</p>
              </li>;
            })}
          </ul>}
      </section>
    </main>
    <StorefrontFooter />
  </div>;
}
