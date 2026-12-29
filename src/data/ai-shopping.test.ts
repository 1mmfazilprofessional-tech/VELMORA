import { describe, expect, it, vi } from 'vitest';
import type { VerifiedCatalogProduct } from './product-contract';
import { buildGroundingContext, retrieveShoppingProducts, validateShoppingRequest } from './ai-shopping-core';
import { AIProviderError, createOpenAICompatibleProvider, parseGroundedAIMessage } from './ai-provider';

const now = '2026-12-29T10:00:00.000Z';
const url = 'https://catalogue.example/product/one';
const item: VerifiedCatalogProduct = {
  id: 'merchant:one', title: 'Aster Wireless Headphones', brand: 'Aster Audio',
  department: 'Headphones', category: 'Wireless over-ear', description: 'Noise cancelling audio',
  identifiers: { sku: 'AST-01' },
  source: { provider: 'merchant-feed', externalId: 'one', productUrl: url, fetchedAt: now },
  images: [{ url: 'https://images.example/one.jpg', alt: 'Headphones', license: 'Merchant supplied', attribution: 'Aster' }],
  price: { amount: 7999, currency: 'INR', verifiedAt: now, sourceUrl: url },
  rating: { value: 4.5, count: 42, provider: 'Aster', verifiedAt: now, sourceUrl: url },
  availability: 'in_stock', variants: [{ id: 'black', options: { colour: 'Black' }, availability: 'in_stock' }],
  specifications: [{ key: 'battery', label: 'Battery life', value: 30, unit: 'hours', sourceUrl: url, verifiedAt: now }],
};

describe('AI shopping request validation', () => {
  it('rejects malformed, oversized and invalid budget input', () => {
    expect(validateShoppingRequest(null).ok).toBe(false);
    expect(validateShoppingRequest({ query: ' ' }).ok).toBe(false);
    expect(validateShoppingRequest({ query: 'headphones', budgetMax: -1 }).ok).toBe(false);
    expect(validateShoppingRequest({ query: 'headphones', budgetMax: Number.NaN }).ok).toBe(false);
    expect(validateShoppingRequest({ query: 'x'.repeat(601) }).ok).toBe(false);
    expect(validateShoppingRequest({ query: 'headphones', preferences: 'black' }).ok).toBe(false);
  });

  it('normalizes optional fields and de-duplicates preference lists', () => {
    const result = validateShoppingRequest({ query: 'Headphones', currency: 'inr', preferences: ['black', 'black'] });
    expect(result.ok).toBe(true);
    expect(result.value?.currency).toBe('INR');
    expect(result.value?.preferences).toEqual(['black']);
  });
});

describe('catalogue-grounded retrieval', () => {
  it('retrieves actual records by terms, brand and department', () => {
    const request = validateShoppingRequest({ query: 'headphones battery', department: 'Headphones', brand: 'Aster Audio' }).value!;
    expect(retrieveShoppingProducts([item], request).map(product => product.id)).toEqual(['merchant:one']);
  });

  it('extracts a numeric budget from natural-language prompts', () => {
    expect(validateShoppingRequest({ query: 'Find headphones under ₹5,000' }).value?.budgetMax).toBe(5000);
    expect(validateShoppingRequest({ query: 'headphones below Rs. 7,500' }).value?.budgetMax).toBe(7500);
  });

  it('applies budget only to records with matching sourced currency and price', () => {
    const request = validateShoppingRequest({ query: 'headphones', budgetMax: 5000, currency: 'INR' }).value!;
    expect(retrieveShoppingProducts([item], request)).toEqual([]);
    const missingPrice = { ...item, price: undefined };
    expect(retrieveShoppingProducts([missingPrice], request)).toEqual([]);
  });

  it('returns no records rather than creating products when the catalogue is empty', () => {
    const request = validateShoppingRequest({ query: 'headphones' }).value!;
    expect(retrieveShoppingProducts([], request)).toEqual([]);
  });

  it('passes only sourced facts into grounding context', () => {
    const context = buildGroundingContext([item])[0];
    expect(context.price?.amount).toBe(7999);
    expect(context.price?.sourceUrl).toBe(url);
    expect(context.rating?.count).toBe(42);
    expect(context.specifications[0].sourceUrl).toBe(url);
  });
});

describe('AI provider boundary and response grounding', () => {
  it('rejects insecure or incomplete provider configuration', () => {
    expect(() => createOpenAICompatibleProvider({ baseUrl: 'http://provider.example/v1', apiKey: 'secret', model: 'model' })).toThrow(AIProviderError);
    expect(() => createOpenAICompatibleProvider({ baseUrl: 'https://provider.example/v1', apiKey: '', model: 'model' })).toThrow(AIProviderError);
  });

  it('sends credentials only to the server-side provider and parses structured output', async () => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer server-secret');
      return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({
        explanation: 'This is a catalogue match.', productIds: ['merchant:one'], caveats: [],
      }) } }] }), { status: 200 });
    });
    const provider = createOpenAICompatibleProvider({
      baseUrl: 'https://provider.example/v1', apiKey: 'server-secret', model: 'test-model',
    }, fetcher);
    const raw = await provider.complete('system', 'user');
    const parsed = parseGroundedAIMessage(raw, ['merchant:one']);
    expect(parsed.productIds).toEqual(['merchant:one']);
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it('removes hallucinated product ids from provider output', () => {
    const parsed = parseGroundedAIMessage(JSON.stringify({
      explanation: 'Possible matches.', productIds: ['merchant:one', 'invented:id'], caveats: [],
    }), ['merchant:one']);
    expect(parsed.productIds).toEqual(['merchant:one']);
    expect(parsed.caveats[0]).toContain('excluded');
  });

  it('rejects malformed provider output and surfaces upstream errors', async () => {
    expect(() => parseGroundedAIMessage('not json', ['merchant:one'])).toThrow(AIProviderError);
    const provider = createOpenAICompatibleProvider({
      baseUrl: 'https://provider.example/v1', apiKey: 'secret', model: 'model',
    }, async () => new Response('unavailable', { status: 503 }));
    await expect(provider.complete('system', 'user')).rejects.toMatchObject({ code: 'upstream' });
  });
});
