import { z } from "zod";

const currencies = new Set(Intl.supportedValuesOf("currency"));
const lines = z.string().max(4800)
  .transform(value => value.split(/\r?\n/).map(line => line.trim()).filter(Boolean))
  .pipe(z.array(z.string().max(160)).max(30));

export const optionalPreviewUrl = z.string().trim().max(2048).refine(value => {
  if (!value) return true;
  if (!value.startsWith("https://")) return false;
  try {
    const url = new URL(value);
    return Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}).transform(value => value || null);

export const productDetailsSchema = z.object({
  name: z.string().trim().min(1).max(120),
  summary: z.string().trim().min(1).max(1000),
  category_id: z.uuid(),
  subcategory_slug: z.union([z.literal(""), z.string().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)])
    .optional().transform(value => value === "" ? null : value),
  description: z.string().trim().max(8000),
  documentation: z.string().trim().max(12000).optional(),
  changelog: z.string().trim().max(12000).optional(),
  author: z.string().trim().min(1).max(120),
  version: z.string().trim().max(40),
  technologies: lines,
  included_files: lines,
  features: lines,
  supported_formats: lines,
  license_info: z.string().trim().max(4000),
  price_amount: z.string().trim().regex(/^(?:\d{1,10}(?:\.\d{1,2})?)?$/),
  price_currency: z.string().trim().toUpperCase(),
  featured: z.boolean(),
}).refine(
  product => !product.price_amount || currencies.has(product.price_currency),
  { path: ["price_currency"], message: "Use a valid three-letter currency code." },
).transform(product => ({
  ...product,
  price_amount: product.price_amount ? Number(product.price_amount) : null,
  price_currency: product.price_amount ? product.price_currency : null,
}));

export type ProductDetails = z.output<typeof productDetailsSchema>;

export function productPriceLabel(amount: number | null, currency: string | null) {
  if (amount === null || !currency || !currencies.has(currency)) return "Enquire for pricing";
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency, currencyDisplay: "code",
    maximumFractionDigits: 2, minimumFractionDigits: 0,
  }).format(amount);
}
