# tplace

## Marketplace accounts

- Keep `TPLACE_ADMIN_EMAIL` set to the existing confirmed super-admin account. It still signs in at `/admin/login`.
- Apply the Supabase migrations before deploying the account changes. The marketplace account migration preserves the existing tplace catalog and enquiries.
- In Supabase Auth, enable email/password sign-up with email confirmation. Set the Site URL to the production storefront and allow the exact `/account/confirm` redirect URL. Set `TPLACE_SITE_URL` to the corresponding origin for each environment.
- For public registration, configure Supabase Auth email delivery for external recipients. This is separate from enquiry notification email.
- Buyers sign in at `/account/login`. To sell, apply from the seller dashboard. Super admin reviews applications and listing submissions under **Sellers**.
