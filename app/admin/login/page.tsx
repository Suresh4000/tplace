import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "../../../lib/supabase";
import { login } from "../../actions";

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await isAdmin()) redirect("/admin");
  const { error } = await searchParams;
  return (
    <main className="mx-auto max-w-md px-5 py-12">
      <Link href="/" className="text-2xl font-bold">tplace</Link>
      <h1 className="mt-8 text-3xl font-bold">Admin sign-in</h1>
      <form action={login} className="mt-6 grid gap-4 rounded-2xl bg-white p-6">
        <label>Email<input required type="email" name="email" autoComplete="username" className="field" /></label>
        <label>Password<input required type="password" name="password" autoComplete="current-password" className="field" /></label>
        {error && <p role="alert">{error === "setup" ? "Admin sign-in is not configured." : "Could not sign in with those credentials."}</p>}
        <button className="action">Sign in</button>
      </form>
      <Link href="/seller/login" className="mt-4 inline-block underline">Seller sign-in</Link>
    </main>
  );
}
