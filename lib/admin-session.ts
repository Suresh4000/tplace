import type { CookieOptions } from "@supabase/ssr";

export const adminCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};
