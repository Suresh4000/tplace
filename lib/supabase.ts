import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { adminCookieOptions } from "./admin-session";

export function publicDatabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  return url && key ? createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  }) : null;
}

export function privateDatabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  return url && key ? createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  }) : null;
}

export async function authDatabase(canWriteCookies = false) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  const jar = await cookies();
  return createServerClient(url, key, {
    cookieOptions: adminCookieOptions,
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (items) => {
        if (!canWriteCookies) return;
        for (const { name, value, options } of items) jar.set(name, value, options);
      },
    },
  });
}

export async function isAdmin(canWriteCookies = false) {
  const email = process.env.TPLACE_ADMIN_EMAIL?.trim().toLowerCase();
  const user = await confirmedUser(canWriteCookies);
  return Boolean(email && user?.email?.toLowerCase() === email);
}

export async function confirmedUser(canWriteCookies = false) {
  const client = await authDatabase(canWriteCookies);
  if (!client) return null;
  const { data, error } = await client.auth.getUser();
  return !error && data.user?.email_confirmed_at && data.user.email ? data.user : null;
}
