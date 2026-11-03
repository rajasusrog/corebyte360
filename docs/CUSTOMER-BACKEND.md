# Corebyte360 customer backend

## Connected resources

- Supabase: Corebyte360, project aekroytswfdyvvclnznr, organization Unikorn360, Mumbai region. Quoted project cost: $0/month on the selected free tier; usage remains subject to the plan's limits.
- Google Cloud: Corebyte360, project corebyte360. The owner approved Google's API Services User Data Policy and creation of the OAuth client. Its secret was entered only in the Corebyte360 Supabase Google-provider settings, never written to this repository.
- GitHub: clearfile360/corebyte360, private.
- Hosting: existing owner-private Corebyte360 Sites project appgprj_6ae73cd728648191863471fdd840daa7.

## Implemented

The browser client uses PKCE and a fixed same-origin callback. Google sign-in, session restoration and sign-out are connected to Supabase. Profiles are created on signup. Signed-in wishlists, PC configurations and quotation requests persist under customer ownership policies. RFQ retry keys prevent duplicate rows on a retried submission. Customer order history reads database-owned records; customers cannot write totals or stock.

Anonymous sample checkout, Operations and browser records remain separate. They are not uploaded automatically to an authenticated account. Operations is still a local demo, not a protected live staff application. Payments and commercial checkout remain unconnected.

Google Auth stays in Testing mode, with raj.asusrog@gmail.com and raj18012025@gmail.com as test users. Only OpenID, email and basic profile scopes are configured. No Gmail or Google Drive scope is requested. Further test users must be added in Google Cloud; production Google availability still requires app launch configuration.

Email-link code exists, but its UI is hidden until custom email delivery is configured and verified. No test emails were sent during setup.

## Configuration

src/customer-config.json contains the project URL and intentionally public publishable key. The config guard rejects service-role JWTs and secret-key prefixes. Keep all administrative and OAuth secrets out of the frontend and GitHub.

The Supabase Site URL is the storefront origin. Its sole redirect allow-list entry is:
https://corebyte-commerce-raj-1101.raj18012025.chatgpt.site/?auth=callback#account

Google's client registers that storefront origin and this callback:
https://aekroytswfdyvvclnznr.supabase.co/auth/v1/callback

## Verification

The build and 16 local tests cover the real model asset, commerce invariants, migrations, the actual 1,000 catalogue references, customer isolation, forged ownership and role attempts, input validation and RFQ uniqueness. Authenticated-user isolation is tested in local PostgreSQL, not by creating fake cloud users.

Live Supabase checks confirm 1,000 public reference rows, row-level security on every exposed table, no privileged functions in the exposed public schema, and no warning/error security-advisor findings. Anonymous REST requests for profiles, orders, wishlists, builds and enquiries return 401. Google authorization returns 302 to accounts.google.com with this project's exact callback. Six initial policy-evaluation performance warnings were fixed in a follow-up migration.

Run node scripts/verify-customer-backend.mjs to repeat read-only cloud probes. Full customer-session writes still require the owner's first Google consent/sign-in in the published app; that consent was not automated. The Google client may take time to propagate according to Google's console.

GitHub Actions runs install, tests and build. Its result must be checked on the pushed commit; local checks alone do not establish a GitHub Actions result. Publishing preserves the existing private Sites audience.

Supplier provenance is retained in `private.reference_catalogue_sources` with RLS and no customer privileges. Its no-policy advisor INFO is intentional: customers have no access. `public.reference_catalogue.source_url` must remain null, enforced by a check constraint. The seed generator updates public product identities and private provenance separately.
