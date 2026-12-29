# VELMORA AI shopping integration

## Architecture

- `src/data/ai-shopping-core.ts` validates shopper input, extracts explicit budget limits, retrieves and ranks only `VerifiedCatalogProduct` records, and builds a provenance-preserving context.
- `src/data/ai-provider.ts` provides an OpenAI-compatible provider adapter. It requires HTTPS, accepts credentials only as server-side arguments, applies a timeout, and validates structured output.
- `api/ai-shopping.ts` is a serverless POST handler. Provider secrets are read from server environment variables and are never imported by browser code.
- `src/components/AIShoppingAssistant.tsx` calls the server endpoint and distinguishes genuine inference, unconfigured inference, no catalogue matches and provider failure.

## Server environment

Configure these only in the serverless host's encrypted environment settings:

- `VELMORA_AI_API_KEY` — provider API key
- `VELMORA_AI_BASE_URL` — HTTPS OpenAI-compatible API base URL
- `VELMORA_AI_MODEL` — provider model identifier
- `VELMORA_ALLOWED_ORIGIN` — optional exact browser origin allowed to call the endpoint

Do not add these values to Vite-prefixed variables, source files, or client build-time configuration.

## Current integration blockers

1. `src/data/verified-products.json` currently contains an empty array. The endpoint therefore returns `no_verified_matches` and deliberately does not call an AI model. Real inference cannot recommend a product until verified product records are added.
2. The current Render website is a static Vite deployment. The `api/ai-shopping.ts` handler requires a serverless runtime (for example, a Vercel Functions deployment) or an equivalent separately hosted backend and a same-origin/reverse-proxy route. No hosting change or deployment was performed.
3. No authorized provider credentials or provider/model selection were supplied in this repository context. AI inference remains unconfigured.
4. The handler has request validation, origin restriction, no-store headers and upstream timeout handling. Production rate limiting, abuse monitoring and provider budget limits still need a shared backend control (not an in-memory serverless counter).

## Grounding rules

The model receives only retrieved catalogue facts. Its returned product IDs are filtered against retrieved IDs; the response product details are reconstructed from the original records. Missing values remain missing. Natural-language budgets are parsed into hard filters; products without a matching sourced price/currency are excluded from budget-limited results.

## Verification

Run `npm run check` and `npm audit --audit-level=moderate`. The check includes API TypeScript validation, Vitest, and the production Vite build. The CI workflow runs the same checks and dependency audit.
