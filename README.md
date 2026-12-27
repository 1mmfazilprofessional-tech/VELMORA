# VELMORA — Discover Beyond the Ordinary

**VELMORA OMEGA INFINITY** is an AI-native, immersive commerce presentation concept. It is designed as a client-facing experience showcase—not a live store.

## Experience scope

- Premium editorial brand system: warm ivory, deep charcoal, burgundy, champagne and blue accents.
- Responsive homepage, category discovery and curated catalogue across fashion, footwear, electronics, accessories, beauty, home and kids.
- Structured demonstration product records with image galleries, sample specifications, variants, sizes and color finishes.
- Search across product names, brands, categories and product attributes.
- Combined category, price, brand, rating and color filtering; sorting and empty states.
- Product showroom with multi-image gallery, image inspection/zoom, variant selection and detailed sample specifications.
- Persistent browser wishlist, comparison selection and demonstration bag with quantity controls and sample totals.
- Clearly labelled local rule-based discovery guide; it is not represented as live generative AI.
- Interactive analytics showcase with synthetic, illustrative values only.
- Client inquiry form that prepares an email in the visitor's own mail application. It does not transmit messages itself.
- Keyboard focus states, responsive layouts and reduced-motion support.

## Honest integration boundaries

This is not a live commerce system. It intentionally excludes customer authentication, payment processing, order creation, shipping, seller payouts, live inventory and production customer data.

No verified 3D product models are included in the repository. Product pages therefore use image-based galleries and explicitly disclose the absence of supplied 3D assets. Genuine GLB/GLTF viewers should only be enabled when suitable, licensed product models are added; fabricated geometry is not presented as product-accurate 3D.

All prices, discounts, ratings, reviews, product specifications and analytics values are illustrative demonstration content, not verified commercial offers or customer evidence.

## Technology

- React 18
- TypeScript
- Vite
- Lucide icons
- CSS design system and responsive layouts
- Browser localStorage for demo cart, wishlist and comparison state

## Run locally

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

GitHub Actions runs dependency installation and the TypeScript/Vite production build for pushes and pull requests to `main`.

## Future production work (only after client approval)

1. Confirm brand, product catalogue, commercial content and licensed media.
2. Add suitable GLB/GLTF assets and optimized product image sets.
3. Connect a real AI service through a secure server-side integration if required.
4. Design and implement the chosen commerce backend, authentication, inventory, order, tax, shipping and payment providers.
5. Add privacy, security, legal, operational and accessibility reviews for the actual business.
6. Add automated browser interaction tests and production monitoring.

These integrations are deliberately outside the current presentation scope.

## Validation status

GitHub Actions production build and TypeScript check: see the latest `VELMORA quality gate` workflow run. Visual browser QA, assistive-technology testing, real-device testing and live 3D asset validation remain separate acceptance activities and must not be inferred from a successful compilation.
