# Corebyte360

Premium computer and IT retail storefront for India, with 1,000 catalogue products, product discovery, comparison, a PC builder, and the scroll-controlled PROJECT ATOM Blender assembly.

- Storefront: https://corebyte-commerce-raj-1101.raj18012025.chatgpt.site/
- Source: https://github.com/clearfile360/corebyte360 (private)
- Stack: React 19, TypeScript, Vite, Three.js, GSAP, Supabase Auth and PostgreSQL.

## Customer accounts

Google sign-in connects to the dedicated Corebyte360 Supabase project. Signed-in customers have their own profile, wishlist, saved configurations and quotation requests. Database row policies isolate customers and keep commercial order values read-only. Google Auth is in Testing mode for the owner's two configured Google accounts; wider availability requires the Google app launch configuration.

The browser uses only a publishable Supabase key. Google client secrets, service-role keys and personal access tokens must never enter source or frontend configuration. Email-link code is prepared but its UI stays hidden until production email delivery is configured and tested.

## Shopping boundaries

Product photos and retailer references are real. Prices are retailer references, not verified Corebyte360 selling prices or stock. Checkout and Operations remain explicitly browser-local demonstrations. Payments, tax invoices and shipping are not connected. Signing in does not automatically upload old browser sample orders or anonymous saved data.

The 3D PC is an original illustrative concept, not an exact retail SKU or an engineering compatibility model. See docs/PROJECT-ATOM.md.

## Development

Run npm ci, then npm run dev. Run npm test for the 16 tests and npm run build for the production build. GitHub Actions performs the same checks.

Public account settings are in src/customer-config.json. Schema migrations are in supabase/migrations; the reference import generator is scripts/reference-seed.mjs. Customer-backend setup and verification limits are documented in docs/CUSTOMER-BACKEND.md. Older release documents are historical snapshots.

## Catalogue and customer details

The 1,000-product release enriches model-specific specification tables and serves only `src/catalogue-public.json` to browsers. `src/catalogue.json` and the private repository retain import provenance. The public build excludes supplier links, external image URLs, retailer names and observation metadata. Public Supabase reference rows have no source links; provenance is held in `private.reference_catalogue_sources`, with no customer grants.

Run `node scripts/grow-catalogue.mjs 1000` to resume the manual importer from the supplied discovery file. It preserves existing product IDs and images, skips duplicate names/URLs and missing product identities, and stops on access/rate-limit responses. Run `node scripts/prepare-customer-catalogue.mjs` after imports; build/dev invoke it automatically. No scheduled imports or invented stock are enabled.
