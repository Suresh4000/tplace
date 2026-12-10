import Link from "next/link";
import { redirect } from "next/navigation";
import { confirmedUser } from "../../../lib/supabase";
import { MarketHeader, StorefrontFooter } from "../../storefront-shell";
import { registerAccount, signInAccount } from "../actions";

const errors: Record<string, string> = {
  invalid: "Enter a valid email and matching passwords of at least 12 characters.",
  credentials: "Could not sign in. Check your credentials and confirm your email.",
  confirmation: "Could not confirm this link. Sign in if your email is already confirmed or try registering again.",
  unavailable: "Account registration is unavailable right now. Try again later.",
};

export default async function AccountLogin({ searchParams }: {
  searchParams: Promise<{ mode?: string; error?: string; notice?: string }>;
}) {
  if (await confirmedUser()) redirect("/account");
  const { mode, error, notice } = await searchParams;
  const register = mode === "register";

  return <div className="market">
    <MarketHeader />
    <main className="market-width py-10">
      <section className="market-panel mx-auto grid max-w-md gap-4">
        <h1 className="text-3xl font-bold">{register ? "Create an account" : "Sign in to tplace"}</h1>
        {notice === "check-email" && <p role="status">Check your inbox for a confirmation link. If you already have an account, sign in.</p>}
        {error && Object.hasOwn(errors, error) && <p role="alert">{errors[error]}</p>}
        <form action={register ? registerAccount : signInAccount} className="grid gap-4">
          <label>Email<input name="email" type="email" autoComplete="username" maxLength={254} required className="field" /></label>
          <label>Password<input name="password" type="password" autoComplete={register ? "new-password" : "current-password"}
            minLength={register ? 12 : undefined} maxLength={register ? 72 : 1024} required className="field" /></label>
          {register && <label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} required className="field" /></label>}
          <button className="market-button">{register ? "Create account" : "Sign in"}</button>
        </form>
        <Link href={register ? "/account/login" : "/account/login?mode=register"} className="underline underline-offset-4">
          {register ? "Already registered? Sign in" : "Create an account"}
        </Link>
      </section>
    </main>
    <StorefrontFooter />
  </div>;
}
