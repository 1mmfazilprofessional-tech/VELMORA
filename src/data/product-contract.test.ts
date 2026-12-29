import { describe, expect, it } from 'vitest';
import { availabilityLabel, buildCategoryCoverage, filterVerifiedProducts, formatSourcedPrice, isVerifiedCatalogProduct, validateCatalogProduct, type VerifiedCatalogProduct } from './product-contract';

const validProduct: VerifiedCatalogProduct = {
  id: 'open-food-facts:8900000000001',
  title: 'Example packaged food',
  brand: 'Example Foods',
  department: 'Groceries',
  category: 'Packaged foods',
  identifiers: { gtin: '8900000000001' },
  source: {
    provider: 'open-food-facts',
    externalId: '8900000000001',
    productUrl: 'https://world.openfoodfacts.org/product/8900000000001',
    fetchedAt: '2026-12-28T10:00:00.000Z',
    sourceLicense: 'ODbL-1.0',
  },
  images: [{
    url: 'https://images.example.org/product-front.jpg',
    alt: 'Front of packaged food',
    license: 'CC BY-SA 4.0',
    attribution: 'Open Food Facts contributors',
  }],
  availability: 'unknown',
  variants: [{ id: 'default', options: {}, availability: 'unknown' }],
  specifications: [],
};

describe('verified product data contract', () => {
  it('accepts a product with traceable identity, source and image rights', () => {
    expect(validateCatalogProduct(validProduct)).toEqual([]);
    expect(isVerifiedCatalogProduct(validProduct)).toBe(true);
  });

  it('does not require invented prices or ratings', () => {
    expect(isVerifiedCatalogProduct(validProduct)).toBe(true);
    expect(validProduct.price).toBeUndefined();
    expect(validProduct.rating).toBeUndefined();
  });

  it('rejects generated demo records with no provider provenance', () => {
    const fake = { id: 1001, name: 'Generated phone', price: 9999, rating: 4.8, reviews: 120 };
    expect(isVerifiedCatalogProduct(fake)).toBe(false);
    expect(validateCatalogProduct(fake)).toContain('Missing stable product id');
    expect(validateCatalogProduct(fake).length).toBeGreaterThan(0);
  });

  it('rejects fabricated discounts and ratings without provenance', () => {
    const invalid = {
      ...validProduct,
      price: { amount: 500, currency: 'INR', verifiedAt: '2026-12-28T10:00:00.000Z', sourceUrl: validProduct.source.productUrl, compareAtAmount: 450 },
      rating: { value: 4.8, count: 90, provider: '', verifiedAt: '2026-12-28T10:00:00.000Z', sourceUrl: validProduct.source.productUrl },
    };
    expect(validateCatalogProduct(invalid)).toContain('Price comparison price must be greater than the current price');
    expect(validateCatalogProduct(invalid)).toContain('Rating is missing provider provenance');
  });

  it('rejects unsupported currency codes and accepts INR', () => {
    const invalid = { ...validProduct, price: { amount: 100, currency: 'ZZZ', verifiedAt: '2026-12-28T10:00:00.000Z', sourceUrl: validProduct.source.productUrl } };
    expect(validateCatalogProduct(invalid)).toContain('Price must use a supported ISO 4217 currency code');
    const valid = { ...validProduct, price: { ...invalid.price, currency: 'INR' } };
    expect(validateCatalogProduct(valid)).toEqual([]);
  });

  it('keeps the live catalogue empty until source and image rights are verified', () => { expect(buildCategoryCoverage(['Groceries'], []).map(item => item.verifiedProducts)).toEqual([0]); });

  it('filters verified records by text, department and brand and sorts sourced prices', () => {
    const second = { ...validProduct, id: 'open-food-facts:8900000000002', title: 'Zest cereal', brand: 'Zest', price: { amount: 125, currency: 'INR', verifiedAt: '2026-12-28T10:00:00.000Z', sourceUrl: validProduct.source.productUrl } };
    const first = { ...validProduct, price: { amount: 90, currency: 'INR', verifiedAt: '2026-12-28T10:00:00.000Z', sourceUrl: validProduct.source.productUrl } };
    expect(filterVerifiedProducts([first, second], 'cereal', 'Groceries', 'Zest', 'price-ascending')).toEqual([second]);
    expect(filterVerifiedProducts([second, first], '', 'Groceries', 'All brands', 'price-ascending').map(p => p.price?.amount)).toEqual([90,125]);
    expect(filterVerifiedProducts([second, first], '', 'Groceries', 'All brands', 'title-ascending').map(p => p.title)).toEqual(['Example packaged food','Zest cereal']);
  });

  it('formats only sourced prices and labels unknown availability honestly', () => {
    expect(formatSourcedPrice({ amount: 1299, currency: 'INR', verifiedAt: '2026-12-28T10:00:00.000Z', sourceUrl: validProduct.source.productUrl })).toContain('1,299');
    expect(availabilityLabel('unknown')).toBe('Availability not supplied');
  });

  it('reports empty categories honestly rather than padding them', () => {
    const report = buildCategoryCoverage(['Groceries', 'Smartphones'], [validProduct]);
    expect(report[0].verifiedProducts).toBe(1);
    expect(report[0].distinctBrands).toBe(1);
    expect(report[0].minimumPrice).toBeUndefined();
    expect(report[1].verifiedProducts).toBe(0);
    expect(report[1].completeness).toBe('empty');
  });
});
