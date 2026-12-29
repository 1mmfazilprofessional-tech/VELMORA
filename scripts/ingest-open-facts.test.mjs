import { describe, expect, it } from 'vitest';
import { coverageReport, inferDepartment, normalizeSourceProduct, validateDataset } from './ingest-open-facts.mjs';

const fetchedAt = '2026-12-29T10:00:00.000Z';
const raw = {
  code: '3017624010701',
  product_name: 'Nutella',
  brands: 'Ferrero',
  categories: 'Spreads, Chocolate spreads',
  quantity: '350 g',
  last_modified_t: 1798452000,
  image_front_url: 'https://images.openfoodfacts.org/images/products/301/762/401/0701/front_en.400.jpg',\n  images: { front_en: { uploader: 'community-contributor' } },
};

describe('Open Facts ingestion normalization', () => {
  it('maps supported projects only to conservative departments', () => {
    expect(inferDepartment('food', raw)).toBe('Groceries');
    expect(inferDepartment('petfood', raw)).toBe('Pet Supplies');
    expect(inferDepartment('beauty', { categories: 'Face moisturizers' })).toBe('Skincare');
    expect(inferDepartment('beauty', { categories: 'Hair shampoos' })).toBe('Haircare');
    expect(inferDepartment('product', raw)).toBeUndefined();
  });

  it('requires explicit approved department mapping for general products', () => {
    expect(inferDepartment('product', raw, 'Headphones')).toBe('Headphones');
    expect(() => inferDepartment('product', raw, 'Made-up department')).toThrow('Unknown merchandise department');
  });

  it('preserves source identity, image rights and fetched timestamps without retail claims', () => {
    const product = normalizeSourceProduct(raw, 'food', fetchedAt);
    expect(product).toMatchObject({
      id: 'open-food-facts:3017624010701',
      title: 'Nutella',
      brand: 'Ferrero',
      department: 'Groceries',
      availability: 'unknown',
      source: { externalId: '3017624010701', fetchedAt },
    });
    expect(product.price).toBeUndefined();
    expect(product.rating).toBeUndefined();
    expect(product.images[0].license).toContain('CC BY-SA');\n    expect(product.images[0].attribution).toContain('community-contributor');
    expect(product.specifications[0]).toMatchObject({ key: 'quantity', value: '350 g' });
  });

  it('rejects products without genuine identity, image or supported project', () => {
    expect(normalizeSourceProduct({ ...raw, code: '' }, 'food', fetchedAt)).toBeNull();
    expect(normalizeSourceProduct({ ...raw, image_front_url: 'http://not-secure.example/image.jpg' }, 'food', fetchedAt)).toBeNull();
    expect(normalizeSourceProduct(raw, 'unknown', fetchedAt)).toBeNull();\n    expect(normalizeSourceProduct({ ...raw, images: {} }, 'food', fetchedAt)).toBeNull();\n    expect(normalizeSourceProduct({ ...raw, categories: '', categories_tags: [] }, 'food', fetchedAt)).toBeNull();
  });
});

describe('dataset integrity and coverage', () => {
  it('rejects duplicate identifiers and duplicate GTINs', () => {
    const first = normalizeSourceProduct(raw, 'food', fetchedAt);
    const second = { ...first, id: 'different-id' };
    const result = validateDataset([first, second]);
    expect(result.valid).toBe(false);
    expect(result.issues.map(issue => issue.code)).toContain('duplicate_gtin');
  });

  it('rejects missing provenance and unsupported price values', () => {
    const product = normalizeSourceProduct(raw, 'food', fetchedAt);
    const invalid = {
      ...product,
      source: { ...product.source, productUrl: '' },
      price: { amount: -1, currency: 'ZZZ', verifiedAt: '', sourceUrl: '' },
    };
    expect(validateDataset([invalid]).valid).toBe(false);
  });

  it('reports populated and empty departments without padding inventory', () => {
    const product = normalizeSourceProduct(raw, 'food', fetchedAt);
    const report = coverageReport([product]);
    expect(report.totalDepartments).toBe(45);
    expect(report.populatedDepartments).toBe(1);
    expect(report.emptyDepartments).toBe(44);
    expect(report.totalVerifiedProducts).toBe(1);
    expect(report.departments.find(item => item.department === 'Groceries').verifiedProducts).toBe(1);
    expect(report.departments.find(item => item.department === 'Headphones').completeness).toBe('empty');
  });
});
