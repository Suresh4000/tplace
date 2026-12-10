import Link from "next/link";
import { publicMetadata, supportingPages } from "../../lib/site";
import { InfoPage } from "../storefront-shell";

export const metadata = publicMetadata(supportingPages.about);

export default function About() {
  return (
    <InfoPage title="About tplace" intro="tplace is a catalog of digital assets for designers, developers, and teams building websites and apps.">
      <section>
        <h2>What you can find</h2>
        <p>Browse Figma design files, code templates, WordPress templates, and images and graphics. Product pages show the available screenshots, previews, and details about what is included.</p>
      </section>
      <section>
        <h2>How to enquire</h2>
        <p>Open the product and send an enquiry. Tell us what you want to build and include any questions about compatibility, pricing, or the license. The tplace team will follow up by email.</p>
      </section>
      <p><Link href="/explore" className="action inline-block">Explore assets</Link></p>
    </InfoPage>
  );
}
