import Link from "next/link";
import { publicMetadata, supportingPages } from "../../lib/site";
import { InfoPage } from "../storefront-shell";

export const metadata = publicMetadata(supportingPages.privacy);

export default function PrivacyPolicy() {
  return (
    <InfoPage title="Privacy Policy" intro="This policy explains how tplace handles information when you browse the site or send us an enquiry.">
      <section>
        <h2>Information you provide</h2>
        <p>When you submit a message, we collect your name, email address, optional company name, and the message you enter. A product enquiry also records the product you chose. We keep the submission time and its follow-up status in our enquiry inbox.</p>
      </section>
      <section>
        <h2>How we use it</h2>
        <p>We use enquiry information to understand your request, reply by email, and track follow-up. The site also uses submission limits to reduce spam and abuse.</p>
      </section>
      <section>
        <h2>Service providers and sign-in</h2>
        <p>Vercel hosts the site. Supabase stores enquiry records and provides admin authentication. Gmail is used for enquiry notifications and email communication. Hosting and security services may process technical request information, and admin sign-in uses session cookies.</p>
        <p>Public live previews may open a separate website. That website handles visits under its own privacy practices.</p>
      </section>
      <section>
        <h2>Questions and requests</h2>
        <p>Use the <Link href="/contact">Contact form</Link> to ask how long we retain your enquiry, request access, correction or deletion, or raise a privacy concern. Include the email address you used to contact us so we can identify the enquiry.</p>
      </section>
    </InfoPage>
  );
}
