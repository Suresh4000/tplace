import type { Metadata } from "next";
import type { ReactNode } from "react";
import { siteOrigin } from "../lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: siteOrigin,
  title: { default: "tplace", template: "%s | tplace" },
  description: "Explore design files, templates and graphics for your next project.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-paper text-ink antialiased">{children}</body>
    </html>
  );
}
