# tplace

## Marketplace accounts

- Keep `TPLACE_ADMIN_EMAIL` set to the existing confirmed super-admin account. It still signs in at `/admin/login`.
- Apply the Supabase migrations before deploying the account changes. The marketplace account migration preserves the existing tplace catalog and enquiries.
- In Supabase Auth, keep the email provider enabled and turn off **Allow new users to sign up**. The super admin creates confirmed seller accounts through the server-side Admin API.
- In **Admin → Sellers**, enter a shop name, email and initial password. Share the seller sign-in URL (`/seller/login`), email and password privately with the seller. Super admin reviews listing submissions under **Sellers**.
- Buyers submit enquiries directly from product pages as visitors.
