# Validation — 1 November 2026

## Automated

- TypeScript typecheck and Vite production build.
- Cart totals, duplicate-line overselling, supplier-source exclusion, missing-stock failure, invalid quantities.
- Processor/socket, memory-generation and power-headroom compatibility rules.
- Actual PostgreSQL migration execution through PGlite: server price calculation, successful reservation, idempotent retry, insufficient-stock rollback, invalid-quantity rejection, immutable movement history, customer-to-customer isolation, anonymous order denial, staff-role escalation denial and denial of browser access to the trusted reservation primitive.

PGlite tests validate SQL execution and access rules but do not establish multi-connection PostgreSQL concurrency behavior or integration with a real Supabase project.

## Browser walkthrough

- Retail: add Apex One, open cart, complete sample checkout, confirm order, cancel it.
- Business: request 20 Corebook laptops and 20 Viewpoint monitors in one RFQ, prepare a ₹17,00,000 sample quote in Operations, accept it in the customer workspace, verify conversion to a distinct B2B order.
- Builder: select incompatible LGA1700 processor with AM5 motherboard and verify request action is disabled; select matching motherboard, verify enabled action and transfer of all eight parts into RFQ notes.
- Desktop visual inspection of the showcase and 3D builder; no console errors during the builder check.
- Mobile inspection at 390px: homepage and catalogue, navigation collapse, two-column product grid, no horizontal overflow.

## Not yet validated or integrated

Real payment, authentication, shared database persistence, shipping, GST documents, real product compatibility, multi-user stock concurrency, backups, automated supplier feeds, live accessibility audit, and production security review. See README for the launch milestones.
