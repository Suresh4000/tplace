import Link from "next/link";
import { publicMetadata, supportingPages } from "../../lib/site";
import { EnquiryForm } from "../enquiry-form";
import { InfoPage } from "../storefront-shell";

export const metadata = publicMetadata(supportingPages.contact);

export default function Contact() {
  return (
    <InfoPage title="Contact tplace" intro="Send us a general question about the catalog, licensing, or your data. We’ll reply to the email address you provide." active="contact">
      <p>For a question about a particular asset, <Link href="/explore">find the product</Link> and use its enquiry form so we know which listing you mean.</p>
      <EnquiryForm slug={null} />
    </InfoPage>
  );
}
