import type { CatalogueProvider, VerifiedCatalogProduct } from './product-contract';

export type OpenFactsProject = 'food' | 'beauty' | 'petfood' | 'product';

export interface OpenFactsProductPayload {
  code?: string;
  product_name?: string;
  brands?: string;
  categories?: string;
  categories_tags?: string[];
  quantity?: string;
  last_modified_t?: number;
  selected_images?: {
    front?: {
      display?: Record<string, string>;
      small?: Record<string, string>;
      thumb?: Record<string, string>;
    };
  };
  nutriments?: Record<string, number | string>;
  ingredients_text?: string;
  allergens?: string;
}

const projectHost: Record<OpenFactsProject, string> = {
  food: 'world.openfoodfacts.org',
  beauty: 'world.openbeautyfacts.org',
  petfood: 'world.openpetfoodfacts.org',
  product: 'world.openproductsfacts.org',
};

const projectProvider: Record<OpenFactsProject, CatalogueProvider> = {
  food: 'open-food-facts',
  beauty: 'open-beauty-facts',
  petfood: 'open-pet-food-facts',
  product: 'open-products-facts',
};

export function normalizeOpenFactsProduct(
  raw: OpenFactsProductPayload,
  project: OpenFactsProject,
  fetchedAt = new Date().toISOString(),
): VerifiedCatalogProduct | null {
  const code = raw.code?.trim();
  const title = raw.product_name?.trim();
  const host = projectHost[project];
  if (!code || !title) return null;

  const productUrl = `https://${host}/product/${encodeURIComponent(code)}`;
  const imageUrl = raw.selected_images?.front?.display?.en
    ?? raw.selected_images?.front?.display?.xx
    ?? raw.selected_images?.front?.small?.en
    ?? raw.selected_images?.front?.thumb?.en;
  if (!imageUrl || !/^https:\/\//.test(imageUrl)) return null;

  const provider = projectProvider[project];
  const sourceModified = raw.last_modified_t && raw.last_modified_t > 0
    ? new Date(raw.last_modified_t * 1000).toISOString()
    : fetchedAt;
  const department = project === 'food' ? 'Groceries'
    : project === 'beauty' ? 'Beauty'
      : project === 'petfood' ? 'Pet Supplies'
        : 'Everyday Essentials';
  const category = raw.categories?.split(',')[0]?.trim()
    || raw.categories_tags?.[0]?.replace(/^en:/, '') .replace(/-/g, ' ')
    || department;

  const specifications = raw.quantity?.trim()
    ? [{
        key: 'quantity',
        label: 'Pack quantity',
        value: raw.quantity.trim(),
        sourceUrl: productUrl,
        verifiedAt: sourceModified,
      }]
    : [];

  return {
    id: `${provider}:${code}`,
    title,
    brand: raw.brands?.split(',')[0]?.trim() || undefined,
    department,
    category,
    identifiers: { gtin: code },
    source: {
      provider,
      externalId: code,
      productUrl,
      fetchedAt,
      ...(raw.last_modified_t && raw.last_modified_t > 0 ? { sourceUpdatedAt: sourceModified } : {}),
      sourceLicense: 'Open Database License (ODbL); individual contents under Database Contents License (DbCL)',
      attribution: 'Open Facts contributors',
    },
    images: [{
      url: imageUrl,
      alt: `${title} product packaging`,
      license: 'Creative Commons Attribution-ShareAlike (CC BY-SA)',
      attribution: 'Open Facts contributors',
      sourceUrl: productUrl,
    }],
    availability: 'unknown',
    variants: [],
    specifications,
  };
}

export function openFactsProductEndpoint(project: OpenFactsProject, barcode: string): string {
  if (!/^\d{8,14}$/.test(barcode)) throw new Error('Barcode must contain 8–14 digits');
  return `https://${projectHost[project]}/api/v3/product/${barcode}?fields=code,product_name,brands,categories,categories_tags,quantity,last_modified_t,selected_images,product_type`;
}
