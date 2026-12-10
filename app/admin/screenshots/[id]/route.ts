import { screenshotRedirect } from "../../../../lib/screenshot-response";
import { isAdmin, privateDatabase } from "../../../../lib/supabase";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return new Response(null, { status: 404 });
  return screenshotRedirect((await params).id, privateDatabase());
}
