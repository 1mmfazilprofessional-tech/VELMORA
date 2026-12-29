import { describe, expect, it } from 'vitest';
import type { VerifiedCatalogProduct } from './product-contract';
import { buildCatalogFacets, buildProductComparison, queryVerifiedCatalog } from './catalogue-query';

const sourceUrl = 'https://merchant.example/products/item';
const verifiedAt = '2026-12-28T10:00:00.000Z';
const product = (overrides: Partial<VerifiedCatalogProduct> = {}): VerifiedCatalogProduct => ({
  id: 'merchant:item-a',
  title: 'Aster Wireless Headphones',
  brand: 'Aster Audio',
  department: 'Headphones',
  category: 'Wireless over-ear',
  description: 'Wireless audio with noise cancellation',
  identifiers: { sku: 'AST-100' },
  source: { provider: 'merchant-feed', externalId: 'item-a', productUrl: sourceUrl, fetchedAt: verifiedAt },
  images: [{ url: 'https://images.example/item-a.jpg', alt: 'Headphones', license: 'Merchant supplied', attribution: 'Aster Audio' }],
  price: { amount: 7999, currency: 'INR', verifiedAt, sourceUrl },
  rating: { value: 4.4, count: 82, provider: 'Aster Audio', verifiedAt, sourceUrl },
  availability: 'in_stock',
  variants: [{ id: 'black', options: { colour: 'Black', connectivity: 'Bluetooth' }, availability: 'in_stock' }],
  specifications: [{ key: 'battery', label: 'Battery life', value: 30, unit: 'hours', sourceUrl, verifiedAt }],
  ...overrides,
});

describe('verified catalogue query and comparison', () => {
  const headphones = product();
  const phone = product({
    id: 'merchant:item-b', title: 'Beryl Smartphone', brand: 'Beryl Mobile',
    department: 'Smartphones', category: 'Flagship phones',
    price: { amount: 24999, currency: 'INR', verifiedAt, sourceUrl },
    rating: undefined, availability: 'preorder',
    variants: [
      { id: 'blue-128', options: { colour: 'Blue', storage: '128 GB' }, availability: 'preorder' },
      { id: 'black-256', options: { colour: 'Black', storage: '256 GB' }, availability: 'in_stock' },
    ],
    specifications: [{ key: 'display', label: 'Display', value: 'AMOLED', sourceUrl, verifiedAt }],
  });
  const unpriced = product({ id: 'merchant:item-c', title: 'Coda Studio Headphones', brand: 'Coda Sound', price: undefined, rating: undefined, availability: 'unknown' });

  it('applies multiple category, brand and availability facets together', () => {
    expect(queryVerifiedCatalog([headphones, phone, unpriced], {
      departments: ['Headphones'], brands: ['Aster Audio', 'Coda Sound'], availability: ['in_stock'],
    }).map(item => item.id)).toEqual(['merchant:item-a']);
  });

  it('searches product identifiers, specifications and variant options', () => {
    expect(queryVerifiedCatalog([headphones], { query: 'bluetooth' })).toHaveLength(1);
    expect(queryVerifiedCatalog([headphones], { query: '30 hours' })).toHaveLength(1);
    expect(queryVerifiedCatalog([headphones], { query: 'AST-100' })).toHaveLength(1);
  });

  it('excludes unpriced and unrated products from sourced numeric filters', () => {
    expect(queryVerifiedCatalog([headphones, unpriced], { minPrice: 1 })).toEqual([headphones]);
    expect(queryVerifiedCatalog([headphones, unpriced], { minRating: 4 })).toEqual([headphones]);
  });

  it('sorts by sourced price, rating and title without mutating source order', () => {
    const input = [phone, headphones, unpriced];
    expect(queryVerifiedCatalog(input, { sort: 'price-ascending' }).map(item => item.id)).toEqual([headphones.id, phone.id, unpriced.id]);
    expect(queryVerifiedCatalog(input, { sort: 'rating-descending' }).map(item => item.id)).toEqual([headphones.id, phone.id, unpriced.id]);
    expect(queryVerifiedCatalog(input, { sort: 'title-ascending' }).map(item => item.title)).toEqual(['Aster Wireless Headphones', 'Beryl Smartphone', 'Coda Studio Headphones']);
    expect(input.map(item => item.id)).toEqual([phone.id, headphones.id, unpriced.id]);
  });

  it('builds brand and category facets from actual product records only', () => {
    expect(buildCatalogFacets([headphones, phone, unpriced])).toMatchObject({
      departments: [{ value: 'Headphones', count: 2 }, { value: 'Smartphones', count: 1 }],
      brands: [{ value: 'Aster Audio', count: 1 }, { value: 'Beryl Mobile', count: 1 }, { value: 'Coda Sound', count: 1 }],
      currencies: [{ value: 'INR', count: 2 }],
    });
  });

  it('compares sourced details and labels missing fields rather than inventing values', () => {
    const comparison = buildProductComparison([headphones, phone, unpriced]);
    const price = comparison.find(row => row.key === 'price');
    const rating = comparison.find(row => row.key === 'rating');
    const battery = comparison.find(row => row.key === 'spec:battery');
    expect(price?.values[2].value).toBe('Price not supplied');
    expect(price?.values[0].sourceUrl).toBe(sourceUrl);
    expect(rating?.values[1].value).toBe('Rating not supplied');
    expect(battery?.values[1].value).toBe('Not supplied');
    expect(comparison.find(row => row.key === 'variant-count')?.values[1].value).toBe('2');
  });
});
