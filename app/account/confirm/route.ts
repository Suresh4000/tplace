import { NextResponse } from "next/server";
import { authDatabase } from "../../../lib/supabase";
import { siteOrigin } from "../../../lib/site";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const auth = await authDatabase(true);
  if (auth) {
    const result = code ? await auth.auth.exchangeCodeForSession(code)
      : tokenHash ? await auth.auth.verifyOtp({ token_hash: tokenHash, type: "email" }) : null;
    if (!result?.error && result?.data.user?.email_confirmed_at) {
      return NextResponse.redirect(new URL("/account", siteOrigin));
    }
  }
  return NextResponse.redirect(new URL("/account/login?error=confirmation", siteOrigin));
}
