import type { CatalogParams } from "../../lib/catalog";
import { publicMetadata } from "../../lib/site";
import { CatalogView } from "../catalog-view";

export const dynamic = "force-dynamic";
export const metadata = publicMetadata({
  title: "Explore assets",
  description: "Search and filter tplace design files, code templates, WordPress templates, images, and graphics.",
  path: "/explore",
});

export default async function Explore({ searchParams }: { searchParams: Promise<CatalogParams> }) {
  return <CatalogView params={await searchParams} />;
}
