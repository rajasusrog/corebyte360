# Gradual catalogue growth

Targets: 250 → 500 → 2,000 products. Publish each completed, reviewed batch separately.

Run from this checkout:

```
node scripts/expand-catalogue.mjs 250
node scripts/expand-catalogue.mjs 500
node scripts/expand-catalogue.mjs 2000
```

The optional second argument is an absolute path to the collected catalogue.json discovery file. The default is the user-supplied PC Retail Catalogue in Downloads. These are manual, one-time commands; no scheduled crawling or automatic publication is enabled.

The importer preserves existing products, skips existing source URLs and identical full names, rotates through component categories, requires structured Product identity and a downloadable image, retains the source URL and observation timestamp, and saves progress every ten additions. It stops fetching the source after an access or rate-limit response. Errors and review exclusions are recorded in catalogue-expansion.json. A later run resumes from the saved catalogue.

Duplicate identity checks are conservative. Similar names are not proof of interchangeable variants; different capacities, colours, boxed/OEM/open-box conditions and manufacturer part numbers must remain separate. A curated review is still needed before any commercial product is activated.

Reference prices remain sourced retailer observations. A missing price is zero internally and renders as “Price on request”; the product cannot enter the test cart at zero. Corebyte360 selling prices, inventory, warranty, shipping and tax treatment require separate commercial configuration.

At 250: check local image existence, IDs, source links, category counts, product search, pagination and test-cart behavior. At 500: review duplicate model identities and catalogue attributes, and optimise oversized images. Before 2,000 commercial listings: use shared catalogue administration, database-backed filtering/search, import approval queues and pagination, image delivery/caching, stock updates and price revalidation.

The storefront currently renders 24 results per page. Search and category/brand/price filters operate across the full imported catalogue, and changing a filter returns to page one.
