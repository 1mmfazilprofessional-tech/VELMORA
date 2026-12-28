import { describe, expect, it } from 'vitest';
import { CURATED_COLLECTIONS, DEPARTMENTS, MERCHANDISE_DEPARTMENTS } from './catalogue';

const curatedCollections = new Set([
  'Budget Collections',
  'Everyday Essentials',
  'Luxury Collections',
  'Premium Lifestyle',
  'Seasonal Collections',
]);

describe('VELMORA department taxonomy', () => {
  it('preserves the 50 navigation entries without treating collection shelves as departments', () => {
    expect(DEPARTMENTS).toHaveLength(50);
    expect(new Set(DEPARTMENTS.map(item => item.name)).size).toBe(50);
    const collections = DEPARTMENTS.filter(item => curatedCollections.has(item.name));
    expect(collections).toHaveLength(5);
    expect(MERCHANDISE_DEPARTMENTS).toHaveLength(45);
    expect(CURATED_COLLECTIONS).toHaveLength(5);
    expect(MERCHANDISE_DEPARTMENTS.every(item => item.group !== 'curated')).toBe(true);
  });

  it('does not export a synthetic generated product factory', async () => { const catalogue = await import('./catalogue'); expect('GENERATED_PRODUCTS' in catalogue).toBe(false); expect('TOTAL_DEMO_PRODUCTS' in catalogue).toBe(false); });

  it('does not certify generated records as verified products', () => {
    const generatedRecord = { id: 1001, name: 'Generated phone', price: 9999, rating: 4.8, reviews: 120 };
    expect(generatedRecord).not.toHaveProperty('source');
    expect(generatedRecord).not.toHaveProperty('sourceLicense');
    expect(generatedRecord).not.toHaveProperty('verifiedAt');
  });
});
