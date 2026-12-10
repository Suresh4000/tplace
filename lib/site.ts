import type { Metadata } from "next";

export const siteOrigin = new URL(process.env.TPLACE_SITE_URL || "https://tplace-ten.vercel.app");

export const supportingPages = {
  about: { path: "/about", title: "About", description: "Learn what tplace offers and how the digital asset catalog works." },
  contact: { path: "/contact", title: "Contact", description: "Contact tplace about the catalog, product enquiries, licensing or privacy." },
  licensing: { path: "/licensing", title: "Licensing", description: "Find out how to check the license for a tplace product and confirm whether it covers your project." },
  privacy: { path: "/privacy-policy", title: "Privacy Policy", description: "Learn what information tplace collects when you enquire and how to contact us about your data." },
  terms: { path: "/terms", title: "Terms", description: "Read the terms for browsing tplace, submitting enquiries, and arranging purchases of digital products." },
} as const;

export function publicMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  const socialTitle = `${title} | tplace`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "tplace", title: socialTitle, description, url: path },
    twitter: { card: "summary", title: socialTitle, description },
  };
}
