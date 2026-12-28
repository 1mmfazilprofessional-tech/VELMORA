# Verified multibrand catalogue architecture

## Non-negotiable data rules

VELMORA must not count generated sample records as marketplace products. A record is eligible for the verified catalogue only when it passes `validateCatalogProduct` in `src/data/product-contract.ts`.

Every product must have:
- a stable internal ID and provider/external ID;
- a source product URL and source fetch timestamp;
- a department and category;
- at least one product image with an explicit licence and attribution;
- explicit availability (including `unknown`);
- variant records with unique IDs and their own availability;
- field-level provenance for prices, ratings and specifications whenever those fields are present.

Price and rating are optional. Missing values stay missing. A price comparison amount is accepted only when greater than the current price and sourced from the same price record. No rating is fabricated when a provider does not supply one.

## Source adapters and permissions

Supported provider identifiers are reserved in the contract for:
- Open Food Facts
- Open Beauty Facts
- Open Pet Food Facts
- Open Products Facts
- Amazon Creators API
- Shopify Storefront API
- ONDC
- authorised merchant feeds
- authorised manual imports

These identifiers do not mean credentials or a live integration are already configured. Each provider must be onboarded under its own current terms and API rules. Never scrape protected retail sites or bypass provider access controls.

Open Facts datasets are community-contributed and do not guarantee completeness or accuracy. Their image licences and attribution requirements must be preserved. Open Products Facts and related non-food datasets may change behaviour and have narrower capabilities. Do not infer a retail price, seller stock, customer rating or delivery promise from a product record that does not contain it.

Amazon Creators API requires Associates onboarding and its published qualifying-sales threshold. Shopify Storefront API requires authorised access to a specific shop. ONDC requires buyer network participant onboarding or a technology-provider partnership. These are external prerequisites, not code-only tasks.

## Category taxonomy

The existing 50 department entries are preserved for navigation. Five entries are collection concepts rather than product departments:
- Budget Collections
- Everyday Essentials
- Luxury Collections
- Premium Lifestyle
- Seasonal Collections

The remaining 45 entries are merchandise departments. Coverage reporting must distinguish the two; curated collections are not counted as product categories or as brand depth.

## Category coverage report

`buildCategoryCoverage` produces department-level counts from verified records only:
- verified products and distinct brands;
- variants;
- minimum and maximum sourced prices;
- count with sourced prices;
- licensed product images;
- count with sourced ratings;
- source providers;
- completeness state.

A department with no verified products is reported as empty. A non-empty department is partial until its acceptance thresholds are defined and met. The report must not use generated demo products.

## Integration rollout

1. Configure a server-side provider proxy or ingestion worker so API credentials and required custom User-Agent headers are not exposed in the browser.
2. Register VELMORA with Open Facts and complete its API usage form before production traffic; respect search limits and cache results.
3. Add provider-specific normalizers and field-level provenance mapping.
4. Add database persistence, scheduled refresh, stale-data policy, deduplication by GTIN/MPN/provider IDs and search indexing.
5. Add authorised seller feeds / Shopify merchant connections / ONDC buyer-app partnership for categories not covered by open datasets.
6. Run category coverage and data-rights audits before claiming catalogue completeness.

## Current honest status

This branch renders a separate source-traceable product shelf using one Open Food Facts product record (Ferrero Nutella, barcode 3017624010701). It has no retail price, rating or availability because those fields are not supplied. Twelve curated products remain in a clearly labelled concept showcase. The generated 1,000-record catalogue is no longer included in the storefront dataset. This is not full category coverage or a live Indian retailer marketplace.
