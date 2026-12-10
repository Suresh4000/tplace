import { screenshotRedirect } from "../../../lib/screenshot-response";
import { publicDatabase } from "../../../lib/supabase";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return screenshotRedirect((await params).id, publicDatabase());
}
