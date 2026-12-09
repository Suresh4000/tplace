import type { Metadata } from "next";
import type { CatalogParams } from "../../lib/catalog";
import { CatalogView } from "../catalog-view";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Explore assets" };

export default async function Explore({ searchParams }: { searchParams: Promise<CatalogParams> }) {
  return <CatalogView params={await searchParams} />;
}
