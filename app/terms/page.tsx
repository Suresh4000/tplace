import Link from "next/link";
import { publicMetadata, supportingPages } from "../../lib/site";
import { InfoPage } from "../storefront-shell";

export const metadata = publicMetadata(supportingPages.terms);

export default function Terms() {
  return (
    <InfoPage title="Terms" intro="These terms cover browsing the tplace catalog and enquiring about digital products.">
      <section>
        <h2>Enquiries and purchases</h2>
        <p>Submitting an enquiry asks tplace to contact you. It does not place an order or take payment. We arrange purchases directly and confirm the price, product files, license, and delivery terms before you agree to proceed.</p>
      </section>
      <section>
        <h2>Listings and previews</h2>
        <p>Review the product details, supported formats, and preview before deciding whether an asset suits your project. Ask us to confirm details that matter to your purchase, including availability, compatibility, and any support or refund terms.</p>
      </section>
      <section>
        <h2>Product use</h2>
        <p>Use purchased assets within the rights granted by the applicable product license. Browsing a listing or opening a preview does not grant a license to reuse its content. See <Link href="/licensing">Licensing</Link> for what to check before purchasing.</p>
      </section>
      <section>
        <h2>Using the site</h2>
        <p>Provide accurate contact details when submitting an enquiry. Do not use the site to send spam, impersonate another person, upload harmful content, or interfere with the service.</p>
        <p>These terms do not limit rights that applicable law gives you. <Link href="/contact">Contact tplace</Link> with questions about a listing, an enquiry, or a purchase.</p>
      </section>
    </InfoPage>
  );
}
