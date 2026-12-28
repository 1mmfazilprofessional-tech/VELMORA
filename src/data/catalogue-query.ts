import type { Availability, VerifiedCatalogProduct } from './product-contract';

export type CatalogSort =
  | 'relevance'
  | 'price-ascending'
  | 'price-descending'
  | 'rating-descending'
  | 'title-ascending';

export interface CatalogQuery {
  query?: string;
  departments?: string[];
  categories?: string[];
  brands?: string[];
  availability?: Availability[];
  minPrice?: number;
  maxPrice?: number;
  currency?: string;
  minRating?: number;
  sort?: CatalogSort;
}

export interface CatalogFacet<T extends string = string> {
  value: T;
  count: number;
}

export interface CatalogFacets {
  departments: CatalogFacet[];
  categories: CatalogFacet[];
  brands: CatalogFacet[];
  currencies: CatalogFacet[];
  availability: CatalogFacet<Availability>[];
}

const normalized = (value: string) => value.trim().toLocaleLowerCase();

function searchableText(product: VerifiedCatalogProduct): string {
  return [
    product.title,
    product.brand ?? '',
    product.department,
    product.category,
    product.description ?? '',
    product.identifiers.gtin ?? '',
    product.identifiers.sku ?? '',
    product.identifiers.mpn ?? '',
    ...product.specifications.map(spec => `${spec.label} ${spec.value} ${spec.unit ?? ''}`),
    ...product.variants.flatMap(variant => Object.values(variant.options)),
  ].join(' ').toLocaleLowerCase();
}

function facet<T extends string>(values: T[]): CatalogFacet<T>[] {
  const counts = new Map<T, number>();
  values.forEach(value => counts.set(value, (counts.get(value) ?? 0) + 1));
  return [...counts].map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value.localeCompare(b.value));
}

/** Build filter options from actual verified records, never from concept-brand labels. */
export function buildCatalogFacets(products: VerifiedCatalogProduct[]): CatalogFacets {
  return {
    departments: facet(products.map(p => p.department)),
    categories: facet(products.map(p => p.category)),
    brands: facet(products.flatMap(p => p.brand ? [p.brand] : [])),
    currencies: facet(products.flatMap(p => p.price ? [p.price.currency] : [])),
    availability: facet(products.map(p => p.availability)),
  };
}

/** Filter verified products without mutating the caller's source array. */
export function queryVerifiedCatalog(
  products: readonly VerifiedCatalogProduct[],
  options: CatalogQuery = {},
): VerifiedCatalogProduct[] {
  const term = normalized(options.query ?? '');
  const departments = new Set(options.departments ?? []);
  const categories = new Set(options.categories ?? []);
  const brands = new Set(options.brands ?? []);
  const availability = new Set(options.availability ?? []);
  const minPrice = options.minPrice;
  const maxPrice = options.maxPrice;
  const currency = options.currency;
  const minRating = options.minRating;

  const matches = products.filter(product => {
    if (term && !searchableText(product).includes(term)) return false;
    if (departments.size && !departments.has(product.department)) return false;
    if (categories.size && !categories.has(product.category)) return false;
    if (brands.size && (!product.brand || !brands.has(product.brand))) return false;
    if (availability.size && !availability.has(product.availability)) return false;
    if (currency && product.price?.currency !== currency) return false;
    if (minPrice !== undefined && (product.price === undefined || product.price.amount < minPrice)) return false;
    if (maxPrice !== undefined && (product.price === undefined || product.price.amount > maxPrice)) return false;
    if (minRating !== undefined && (!product.rating || product.rating.value < minRating)) return false;
    return true;
  });

  const sort = options.sort ?? 'relevance';
  if (sort === 'price-ascending') {
    matches.sort((a, b) => (a.price?.currency ?? 'ZZZ').localeCompare(b.price?.currency ?? 'ZZZ')
      || (a.price?.amount ?? Number.POSITIVE_INFINITY) - (b.price?.amount ?? Number.POSITIVE_INFINITY));
  } else if (sort === 'price-descending') {
    matches.sort((a, b) => (a.price?.currency ?? 'ZZZ').localeCompare(b.price?.currency ?? 'ZZZ')
      || (b.price?.amount ?? Number.NEGATIVE_INFINITY) - (a.price?.amount ?? Number.NEGATIVE_INFINITY));
  } else if (sort === 'rating-descending') {
    matches.sort((a, b) => (b.rating?.value ?? -1) - (a.rating?.value ?? -1));
  } else if (sort === 'title-ascending') {
    matches.sort((a, b) => a.title.localeCompare(b.title));
  }
  return matches;
}

export interface ProductComparisonColumn {
  productId: string;
  title: string;
  brand: string;
  value: string;
  sourceUrl?: string;
  verifiedAt?: string;
}

/** Produce traceable comparison columns; unavailable fields remain explicitly unavailable. */
export function buildProductComparison(
  products: readonly VerifiedCatalogProduct[],
): Array<{ key: string; label: string; values: ProductComparisonColumn[] }> {
  const keys = new Set<string>(['brand', 'price', 'rating', 'availability', 'variant-count']);
  products.forEach(product => product.specifications.forEach(spec => keys.add(`spec:${spec.key}`)));
  const labels = new Map<string, string>([
    ['brand', 'Brand'], ['price', 'Sourced price'], ['rating', 'Sourced rating'],
    ['availability', 'Availability'], ['variant-count', 'Variants'],
  ]);
  products.forEach(product => product.specifications.forEach(spec => labels.set(`spec:${spec.key}`, spec.label)));

  return [...keys].map(key => ({
    key,
    label: labels.get(key) ?? key.slice(5),
    values: products.map(product => {
      const spec = key.startsWith('spec:')
        ? product.specifications.find(item => item.key === key.slice(5))
        : undefined;
      if (key === 'brand') return { productId: product.id, title: product.title, brand: product.brand ?? 'Not supplied', value: product.brand ?? 'Not supplied' };
      if (key === 'price') return { productId: product.id, title: product.title, brand: product.brand ?? 'Not supplied', value: product.price ? `${product.price.amount} ${product.price.currency}` : 'Price not supplied', sourceUrl: product.price?.sourceUrl, verifiedAt: product.price?.verifiedAt };
      if (key === 'rating') return { productId: product.id, title: product.title, brand: product.brand ?? 'Not supplied', value: product.rating ? `${product.rating.value}/5 (${product.rating.count})` : 'Rating not supplied', sourceUrl: product.rating?.sourceUrl, verifiedAt: product.rating?.verifiedAt };
      if (key === 'availability') return { productId: product.id, title: product.title, brand: product.brand ?? 'Not supplied', value: product.availability.replaceAll('_', ' ') };
      if (key === 'variant-count') return { productId: product.id, title: product.title, brand: product.brand ?? 'Not supplied', value: String(product.variants.length) };
      return { productId: product.id, title: product.title, brand: product.brand ?? 'Not supplied', value: spec ? `${spec.value}${spec.unit ? ` ${spec.unit}` : ''}` : 'Not supplied', sourceUrl: spec?.sourceUrl, verifiedAt: spec?.verifiedAt };
    }),
  }));
}
