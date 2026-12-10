import Link from "next/link";
import { publicMetadata, supportingPages } from "../../lib/site";
import { InfoPage } from "../storefront-shell";

export const metadata = publicMetadata(supportingPages.licensing);

export default function Licensing() {
  return (
    <InfoPage title="Licensing" intro="License terms depend on the product. Check the License information on the product page and confirm the terms before arranging a purchase.">
      <section>
        <h2>Check what your project needs</h2>
        <p>Ask whether the license covers your intended use, including client work, commercial use, modifications, multiple projects, or redistribution. If you need a particular right, include it in your product enquiry.</p>
      </section>
      <section>
        <h2>Third-party assets</h2>
        <p>Fonts, photos, plugins, and other third-party materials shown in a preview may have their own terms. Ask which items come with the product and which require separate permission or purchase.</p>
      </section>
      <section>
        <h2>Confirm before purchasing</h2>
        <p>The license agreed for the product governs what you can do with it. <Link href="/contact">Contact tplace</Link> if the listing leaves anything unclear.</p>
      </section>
    </InfoPage>
  );
}
