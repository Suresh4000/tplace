import { redirect } from "next/navigation";
import { findApprovedSeller } from "../../../lib/marketplace-accounts";
import { confirmedUser, privateDatabase } from "../../../lib/supabase";
import { MarketHeader, StorefrontFooter } from "../../storefront-shell";
import { signInSeller } from "../actions";

export const metadata = { title: "Seller sign-in", robots: { index: false, follow: false } };

export default async function SellerLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await confirmedUser();
  const client = privateDatabase();
  if (user && client && await findApprovedSeller(client, user.id)) redirect("/seller");
  const { error } = await searchParams;

  return <div className="market">
    <MarketHeader />
    <main className="market-width market-browse">
      <section className="market-panel mx-auto grid max-w-md gap-4">
        <h1>Seller sign-in</h1>
        <p className="market-muted">Use the email and password your tplace super admin shared with you.</p>
        {error === "credentials" && <p role="alert">Could not sign in. Check your seller credentials or contact the super admin.</p>}
        <form action={signInSeller} className="grid gap-3">
          <label>Email<input name="email" type="email" autoComplete="username" maxLength={254} required className="field" /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required className="field" /></label>
          <button className="market-button justify-self-start">Sign in</button>
        </form>
      </section>
    </main>
    <StorefrontFooter />
  </div>;
}
