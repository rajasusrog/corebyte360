# Corebyte360 — premium discovery release, 2 November 2026

This release implements the shopping-facing direction in the supplied Computer & IT / Titanium architecture. It preserves the existing React, TypeScript, Vite and Three.js stack and the original catalogue IDs.

## Delivered

- Ten homepage sections: categories, laptop purposes, PC studio, GPUs/CPUs, components, comparison, gaming/workstation briefs, business procurement, recent catalogue additions and a factual under-₹10,000 collection. No fabricated sales rankings, discounts, benchmark results or reviews.
- Complete navigation groups for computers, laptops, components, peripherals/IT, build/compare, business and support. Categories with no sourced listings, such as printers, open a sourcing brief rather than fabricated listings.
- 278 sourced listings in 16 categories: 15 laptops, one barebone computer, five routers, six webcams and the prior component catalogue, with one laptop-memory listing correctly classified as Memory. Each has a local photograph and source URL.
- Search overlay with suggestions, separated-token model matching and CPU/GPU/RAM/PSU synonyms, plus category, brand, budget and category-specific title-attribute filters. Mobile filters collapse behind a disclosure button. Results retain 24-item pagination.
- Product cards and detail pages display attributes explicitly present in listing titles. Comparison creates fields from the available source attributes and shows “Not listed” for absent information.
- Laptop finder filters actual listings by budget and brand and retains the requested use case in an enquiry. Use-case labels do not assert application suitability; performance, battery life and software compatibility require better structured catalogue data.
- PC studio now selects actual catalogue products instead of synthetic options. It sums sourced reference prices, checks explicit socket/RAM conflicts, excludes laptop SODIMM memory from the standard-tower selector, and preserves all missing BIOS, clearance, connector and power checks as specialist review items. Save/load builds in this browser and transfer the full parts list to an assembly RFQ. The 3D scene is explicitly illustrative, not a dimensionally accurate rendering of selected SKUs.
- Upgrade, gaming, workstation and sourcing brief pages; same-category product comparison shortlists; support/warranty/repair draft requests stored locally.
- Existing test cart, checkout, B2B quotations, inventory demonstrations and order history remain. Stored sample stock is merged with newly added catalogue entries so prior preview users can test new SKUs.

## Verification

11 automated tests pass, including catalogue identity/image integrity, commerce rules, SQL/RLS foundations, token search, conservative attribute extraction and explicit compatibility conflicts. TypeScript and the production build pass.

Browser walkthroughs covered model search → product detail, source-attribute comparison, category menu → student laptop finder, real-part selection → saved build → assembly RFQ, warranty draft creation, and mobile memory filters at 390px without horizontal overflow.

## Commercial integration boundary

This is still a private interactive preview. Orders, saved builds, quotations and support drafts are browser-local. No live payment, shipment, tax invoice, external support message, customer login, AI assistant or production business integration has been introduced.

Supabase discovery found only the unrelated SignalNest project. It was not modified. Corebyte360 needs its own selected project before the existing PostgreSQL foundation can be deployed and customer/staff Auth, storage, shared catalogue operations, builds, service tickets, backend search, payment verification and inventory transactions can be connected.

Prices are reference observations from retailer listings; they are not Corebyte360 selling-price commitments or proof of current stock. Warranty eligibility, catalogue attributes, image usage rights, business identity, tax rules and operating policies still need commercial verification before public trading.
