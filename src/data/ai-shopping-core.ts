import type { VerifiedCatalogProduct } from './product-contract';

export interface ShoppingRequest {
  query: string;
  department?: string;
  category?: string;
  brand?: string;
  budgetMax?: number;
  currency?: string;
  preferences: string[];
  compareIds: string[];
  criteria: string[];
}

export interface ShoppingRequestResult {
  ok: boolean;
  value?: ShoppingRequest;
  errors: string[];
}

const text = (value: unknown, max: number) =>
  typeof value === 'string' && value.trim().length <= max ? value.trim() : '';

export function validateShoppingRequest(input: unknown): ShoppingRequestResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['Request body must be an object.'] };
  }
  const raw = input as Record<string, unknown>;
  const query = text(raw.query, 600);
  if (typeof raw.query !== 'string' || !query) {
    return { ok: false, errors: ['A non-empty query of at most 600 characters is required.'] };
  }
  if (raw.query.length > 600) return { ok: false, errors: ['Query is too long.'] };
  if (raw.budgetMax !== undefined &&
      (typeof raw.budgetMax !== 'number' || !Number.isFinite(raw.budgetMax) || raw.budgetMax < 0 || raw.budgetMax > 100000000)) {
    return { ok: false, errors: ['budgetMax must be a finite non-negative amount.'] };
  }
  const currency = raw.currency === undefined ? 'INR' : text(raw.currency, 3).toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) return { ok: false, errors: ['currency must be a three-letter code.'] };
  const list = (key: string, limit: number, maxItem: number): string[] | null => {
    const value = raw[key];
    if (value === undefined) return [];
    if (!Array.isArray(value) || value.length > limit ||
        value.some(item => typeof item !== 'string' || !item.trim() || item.length > maxItem)) return null;
    return [...new Set(value.map(item => (item as string).trim()))];
  };
  const preferences = list('preferences', 8, 120);
  const compareIds = list('compareIds', 4, 160);
  const criteria = list('criteria', 8, 80);
  if (!preferences || !compareIds || !criteria) {
    return { ok: false, errors: ['Preferences, compareIds or criteria have an invalid shape or length.'] };
  }
  const optional = (key: string, max: number) => raw[key] === undefined ? undefined : text(raw[key], max);
  for (const [key, max] of [['department', 100], ['category', 100], ['brand', 100]] as const) {
    if (raw[key] !== undefined && !optional(key, max)) return { ok: false, errors: [key + ' must be a non-empty string within the length limit.'] };
  }
  return {
    ok: true,
    errors: [],
    value: {
      query,
      department: optional('department', 100),
      category: optional('category', 100),
      brand: optional('brand', 100),
      budgetMax: raw.budgetMax as number | undefined ?? extractBudget(query),
      currency,
      preferences,
      compareIds,
      criteria,
    },
  };
}

function extractBudget(query: string): number | undefined {
  const match = query.match(/(?:under|below|within|up\s+to|less\s+than|budget(?:\s+of)?)\s*(?:₹|rs\.?\s*)?([\d,]+(?:\.\d+)?)/i)
    ?? query.match(/(?:₹|rs\.?\s*)([\d,]+(?:\.\d+)?)/i);
  if (!match) return undefined;
  const amount = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(amount) && amount >= 0 && amount <= 100000000 ? amount : undefined;
}

function extractBudget(query: string): number | undefined {
  const match = query.match(/(?:under|below|within|up\\s+to|less\\s+than|budget(?:\\s+of)?)\\s*(?:₹|rs\\.?\\s*)?([\\d,]+(?:\\.\\d+)?)/i)
    ?? query.match(/(?:₹|rs\\.?\\s*)([\\d,]+(?:\\.\\d+)?)/i);
  if (!match) return undefined;
  const amount = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(amount) && amount >= 0 && amount <= 100000000 ? amount : undefined;
}

function terms(value: string): string[] {
  const withoutBudget = value.replace(/(?:under|below|within|up\s+to|less\s+than|budget(?:\s+of)?)\s*(?:₹|rs\.?\s*)?[\d,]+(?:\.\d+)?/gi, ' ')
    .replace(/(?:₹|rs\.?\s*)[\d,]+(?:\.\d+)?/gi, ' ');
  return withoutBudget.toLocaleLowerCase().split(/[^\p{L}\p{N}]+/u).filter(word => word.length > 1);
}

/** Retrieves only supplied verified records. It never creates or enriches product facts. */
export function retrieveShoppingProducts(
  products: readonly VerifiedCatalogProduct[],
  request: ShoppingRequest,
  limit = 8,
): VerifiedCatalogProduct[] {
  const queryTerms = terms([
    request.query, ...request.preferences, ...request.criteria,
    request.department ?? '', request.category ?? '', request.brand ?? '',
  ].join(' '));
  const ranked = products.flatMap(product => {
    if (request.department && product.department.toLocaleLowerCase() !== request.department.toLocaleLowerCase()) return [];
    if (request.category && product.category.toLocaleLowerCase() !== request.category.toLocaleLowerCase()) return [];
    if (request.brand && product.brand?.toLocaleLowerCase() !== request.brand.toLocaleLowerCase()) return [];
    if (request.compareIds.length && !request.compareIds.includes(product.id) &&
        request.query.toLocaleLowerCase().includes('compare')) return [];
    if (request.budgetMax !== undefined &&
        (!product.price || product.price.currency !== request.currency || product.price.amount > request.budgetMax)) return [];

    const haystack = terms([
      product.title, product.brand ?? '', product.department, product.category,
      product.description ?? '', ...product.specifications.flatMap(spec => [spec.label, String(spec.value), spec.unit ?? '']),
      ...product.variants.flatMap(variant => Object.values(variant.options)),
    ].join(' '));
    const matches = queryTerms.filter(term => haystack.includes(term));
    const score = matches.length +
      (request.brand && product.brand?.toLocaleLowerCase() === request.brand.toLocaleLowerCase() ? 5 : 0) +
      (request.department && product.department.toLocaleLowerCase() === request.department.toLocaleLowerCase() ? 4 : 0) +
      (request.category && product.category.toLocaleLowerCase() === request.category.toLocaleLowerCase() ? 4 : 0) +
      (request.compareIds.includes(product.id) ? 10 : 0);
    if (queryTerms.length && score === 0) return [];
    return [{ product, score }];
  });
  return ranked.sort((a, b) => b.score - a.score || a.product.title.localeCompare(b.product.title))
    .slice(0, Math.max(1, Math.min(12, limit))).map(item => item.product);
}

export function buildGroundingContext(products: readonly VerifiedCatalogProduct[]) {
  return products.map(product => ({
    id: product.id,
    title: product.title,
    brand: product.brand ?? null,
    department: product.department,
    category: product.category,
    description: product.description ?? null,
    price: product.price ? {
      amount: product.price.amount, currency: product.price.currency,
      verifiedAt: product.price.verifiedAt, sourceUrl: product.price.sourceUrl,
    } : null,
    rating: product.rating ? {
      value: product.rating.value, count: product.rating.count,
      provider: product.rating.provider, verifiedAt: product.rating.verifiedAt,
      sourceUrl: product.rating.sourceUrl,
    } : null,
    availability: product.availability,
    specifications: product.specifications.map(spec => ({
      label: spec.label, value: spec.value, unit: spec.unit ?? null,
      sourceUrl: spec.sourceUrl, verifiedAt: spec.verifiedAt,
    })),
    variants: product.variants.map(variant => ({
      id: variant.id, options: variant.options, availability: variant.availability,
    })),
    productUrl: product.source.productUrl,
    sourceProvider: product.source.provider,
    sourceFetchedAt: product.source.fetchedAt,
  }));
}
