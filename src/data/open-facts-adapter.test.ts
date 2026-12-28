import { describe, expect, it } from 'vitest';
import { normalizeOpenFactsProduct, openFactsProductEndpoint } from './open-facts-adapter';

const payload = {
  code: '3017624010701',
  product_name: 'Nutella',
  brands: 'Ferrero',
  categories: 'Sweet spreads, Chocolate spreads',
  categories_tags: ['en:sweet-spreads'],
  quantity: '350 g',
  last_modified_t: 1798452000,
  imageLicense: 'CC BY-SA 4.0',
  imageAttribution: 'Open Food Facts contributors',
  selected_images: { front: { display: { en: 'https://images.openfoodfacts.org/images/products/301/762/401/0701/front_en.123.jpg' } } },
};

describe('Open Facts provider adapter', () => {
  it('normalizes sourced product identity and image while leaving retail data unknown', () => {
    const product = normalizeOpenFactsProduct(payload, 'food', '2026-12-28T10:00:00.000Z');
    expect(product).not.toBeNull();
    expect(product?.title).toBe('Nutella');
    expect(product?.brand).toBe('Ferrero');
    expect(product?.department).toBe('Groceries');
    expect(product?.source.externalId).toBe('3017624010701');
    expect(product?.availability).toBe('unknown');
    expect(product?.price).toBeUndefined();
    expect(product?.rating).toBeUndefined();
    expect(product?.images[0].license).toContain('Creative Commons');
  });

  it('rejects records without an actual image rather than inventing a product photo', () => {
    expect(normalizeOpenFactsProduct({ code: '3017624010701', product_name: 'Nutella' }, 'food')).toBeNull();
  });

  it('uses the correct product family endpoint and validates barcodes', () => {
    expect(openFactsProductEndpoint('beauty', '3560070791460')).toContain('world.openbeautyfacts.org/api/v3/product/');
    expect(() => openFactsProductEndpoint('food', 'not-a-barcode')).toThrow('Barcode must contain 8–14 digits');
  });
});
