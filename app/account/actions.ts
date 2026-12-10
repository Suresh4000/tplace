"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { authDatabase } from "../../lib/supabase";
import { siteOrigin } from "../../lib/site";

const emailField = z.string().trim().toLowerCase().max(254).pipe(z.email());

export async function registerAccount(form: FormData) {
  const email = emailField.safeParse(form.get("email"));
  const password = z.string().min(12).max(72).refine(value => new TextEncoder().encode(value).length <= 72)
    .safeParse(form.get("password"));
  if (!email.success || !password.success || password.data !== form.get("confirmPassword")) {
    redirect("/account/login?mode=register&error=invalid");
  }
  const auth = await authDatabase(true);
  if (!auth) redirect("/account/login?mode=register&error=unavailable");
  if (email.data === process.env.TPLACE_ADMIN_EMAIL?.trim().toLowerCase()) {
    redirect("/account/login?notice=check-email");
  }
  const { data, error } = await auth.auth.signUp({
    email: email.data,
    password: password.data,
    options: { emailRedirectTo: new URL("/account/confirm", siteOrigin).href },
  });
  if (error && error.code !== "user_already_exists") redirect("/account/login?mode=register&error=unavailable");
  if (data.session && data.user?.email_confirmed_at) redirect("/account");
  redirect("/account/login?notice=check-email");
}

export async function signInAccount(form: FormData) {
  const email = emailField.safeParse(form.get("email"));
  const password = z.string().min(1).max(1024).safeParse(form.get("password"));
  const auth = await authDatabase(true);
  if (!auth || !email.success || !password.success) redirect("/account/login?error=credentials");
  const { data, error } = await auth.auth.signInWithPassword({ email: email.data, password: password.data });
  if (error || !data.user?.email_confirmed_at) redirect("/account/login?error=credentials");
  redirect("/account");
}

export async function signOutAccount() {
  const auth = await authDatabase(true);
  if (auth) await auth.auth.signOut({ scope: "local" });
  redirect("/account/login");
}
