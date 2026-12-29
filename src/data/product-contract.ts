export type CatalogueProvider =
  | 'open-food-facts'
  | 'open-beauty-facts'
  | 'open-pet-food-facts'
  | 'open-products-facts'
  | 'amazon-creators'
  | 'shopify'
  | 'ondc'
  | 'merchant-feed'
  | 'authorized-manual';

export type CurrencyCode = string;
export type Availability = 'in_stock' | 'out_of_stock' | 'preorder' | 'unknown';

export interface ProductSource {
  provider: CatalogueProvider;
  externalId: string;
  productUrl: string;
  fetchedAt: string;
  sourceUpdatedAt?: string;
  sourceLicense?: string;
  attribution?: string;
}

export interface ProductImageSource {
  url: string;
  alt: string;
  license: string;
  attribution: string;
  sourceUrl?: string;
}

export interface SourcedPrice {
  amount: number;
  currency: CurrencyCode;
  verifiedAt: string;
  sourceUrl: string;
  compareAtAmount?: number;
}

export interface SourcedRating {
  value: number;
  count: number;
  provider: string;
  verifiedAt: string;
  sourceUrl: string;
}

export interface ProductVariantRecord {
  id: string;
  sku?: string;
  gtin?: string;
  options: Record<string, string>;
  availability: Availability;
  price?: SourcedPrice;
}

export interface ProductSpecification {
  key: string;
  label: string;
  value: string | number | boolean;
  unit?: string;
  sourceUrl: string;
  verifiedAt: string;
}

export interface VerifiedCatalogProduct {
  id: string;
  title: string;
  brand?: string;
  department: string;
  category: string;
  description?: string;
  identifiers: { gtin?: string; sku?: string; mpn?: string; asin?: string };
  source: ProductSource;
  images: ProductImageSource[];
  price?: SourcedPrice;
  rating?: SourcedRating;
  availability: Availability;
  variants: ProductVariantRecord[];
  specifications: ProductSpecification[];
  sellerName?: string;
  sellerUrl?: string;
  warranty?: string;
  deliveryInformation?: string;
}

const isHttpUrl = (value: string) => {
  try { const url = new URL(value); return url.protocol === 'https:' || url.protocol === 'http:'; }
  catch { return false; }
};

const isIsoDate = (value: string) => Number.isFinite(Date.parse(value)) && /^\d{4}-\d{2}-\d{2}T/.test(value);

const currencyValues = (Intl as typeof Intl & { supportedValuesOf?: (key: 'currency') => string[] }).supportedValuesOf;
const supportedCurrencies = new Set(currencyValues ? currencyValues('currency') : [
  'AED','AUD','BDT','CAD','CHF','CNY','EUR','GBP','HKD','IDR','INR','JPY','KRW','LKR','MYR','NPR','NZD','PHP','PKR','SAR','SGD','THB','USD','VND','ZAR',
]);
const isSupportedCurrency = (value: string) =>
  /^[A-Z]{3}$/.test(value) && supportedCurrencies.has(value);


export function validateCatalogProduct(value: unknown): string[] {
  if (!value || typeof value !== 'object') return ['Product record must be an object'];
  const product = value as Partial<VerifiedCatalogProduct>;
  const errors: string[] = [];
  if (typeof product.id !== 'string' || !product.id.trim()) errors.push('Missing stable product id');
  if (typeof product.title !== 'string' || !product.title.trim()) errors.push('Missing product title');
  if (typeof product.department !== 'string' || !product.department.trim()) errors.push('Missing department');
  if (typeof product.category !== 'string' || !product.category.trim()) errors.push('Missing product category');
  if (!product.source?.provider || typeof product.source.externalId !== 'string' || !product.source.externalId.trim()) errors.push('Missing source provider or external product id');
  if (typeof product.source?.productUrl !== 'string' || !isHttpUrl(product.source.productUrl)) errors.push('Missing valid original product URL');
  if (typeof product.source?.fetchedAt !== 'string' || !isIsoDate(product.source.fetchedAt)) errors.push('Missing ISO source fetch timestamp');
  if (product.source?.sourceUpdatedAt !== undefined && !isIsoDate(product.source.sourceUpdatedAt)) errors.push('Source update timestamp must be ISO formatted');

  if (!Array.isArray(product.images) || product.images.length === 0) errors.push('At least one sourced product image is required');
  else product.images.forEach((image, index) => {
    if (!isHttpUrl(image.url)) errors.push(`Image ${index + 1} has an invalid URL`);
    if (typeof image.license !== 'string' || !image.license.trim()) errors.push(`Image ${index + 1} is missing its licence`);
    if (typeof image.attribution !== 'string' || !image.attribution.trim()) errors.push(`Image ${index + 1} is missing attribution`);
  });

  const validatePrice = (price: SourcedPrice | undefined, label: string) => {
    if (!price) return;
    if (!Number.isFinite(price.amount) || price.amount < 0) errors.push(`${label} has an invalid amount`);
    if (!isSupportedCurrency(price.currency)) errors.push(`${label} must use a supported ISO 4217 currency code`);
    if (!isIsoDate(price.verifiedAt)) errors.push(`${label} is missing a valid verification timestamp`);
    if (!isHttpUrl(price.sourceUrl)) errors.push(`${label} is missing its source URL`);
    if (price.compareAtAmount !== undefined && (!Number.isFinite(price.compareAtAmount) || price.compareAtAmount <= price.amount)) errors.push(`${label} comparison price must be greater than the current price`);
  };
  validatePrice(product.price, 'Price');

  if (product.rating) {
    if (!Number.isFinite(product.rating.value) || product.rating.value < 0 || product.rating.value > 5) errors.push('Rating must be between 0 and 5');
    if (!Number.isInteger(product.rating.count) || product.rating.count < 0) errors.push('Rating count must be a non-negative integer');
    if (typeof product.rating.provider !== 'string' || !product.rating.provider.trim() || !isHttpUrl(product.rating.sourceUrl) || !isIsoDate(product.rating.verifiedAt)) errors.push('Rating is missing provider provenance');
  }
  if (!product.availability || !['in_stock', 'out_of_stock', 'preorder', 'unknown'].includes(product.availability)) errors.push('Availability must be explicit, including unknown');
  if (!Array.isArray(product.variants)) errors.push('Variants must be an array');
  else {
    const ids = product.variants.map(variant => variant.id);
    if (new Set(ids).size !== ids.length) errors.push('Variant ids must be unique');
    product.variants.forEach((variant, index) => {
      if (!variant.id?.trim()) errors.push(`Variant ${index + 1} is missing an id`);
      if (!variant.availability || !['in_stock', 'out_of_stock', 'preorder', 'unknown'].includes(variant.availability)) errors.push(`Variant ${index + 1} has invalid availability`);
      validatePrice(variant.price, `Variant ${index + 1} price`);
    });
  }
  if (!Array.isArray(product.specifications)) errors.push('Specifications must be an array');
  else product.specifications.forEach((spec, index) => {
    if (!spec.key?.trim() || !spec.label?.trim() || spec.value === undefined || spec.value === null || !isHttpUrl(spec.sourceUrl) || !isIsoDate(spec.verifiedAt)) errors.push(`Specification ${index + 1} is missing value provenance`);
  });
  return errors;
}

export function isVerifiedCatalogProduct(value: unknown): value is VerifiedCatalogProduct {
  return validateCatalogProduct(value).length === 0;
}

export type CategoryCoverage = {
  department: string;
  verifiedProducts: number;
  distinctBrands: number;
  variants: number;
  minimumPrice?: number;
  maximumPrice?: number;
  pricedProducts: number;
  licensedImages: number;
  ratedProducts: number;
  sourceProviders: string[];
  completeness: 'empty' | 'partial' | 'review-required';
};

export function buildCategoryCoverage(
  departments: string[],
  products: VerifiedCatalogProduct[],
): CategoryCoverage[] {
  return departments.map(department => {
    const records = products.filter(product => product.department === department);
    const prices = records.flatMap(product => product.price ? [product.price.amount] : []);
    const rated = records.filter(product => Boolean(product.rating));
    const brands = new Set(records.map(product => product.brand).filter((brand): brand is string => Boolean(brand)));
    const providers = [...new Set(records.map(product => product.source.provider))].sort();
    return {
      department,
      verifiedProducts: records.length,
      distinctBrands: brands.size,
      variants: records.reduce((sum, product) => sum + product.variants.length, 0),
      minimumPrice: prices.length ? Math.min(...prices) : undefined,
      maximumPrice: prices.length ? Math.max(...prices) : undefined,
      pricedProducts: prices.length,
      licensedImages: records.reduce((sum, product) => sum + product.images.length, 0),
      ratedProducts: rated.length,
      sourceProviders: providers,
      completeness: records.length === 0 ? 'empty' : 'partial',
    };
  });
}

export type VerifiedProductSort = 'source-order' | 'price-ascending' | 'price-descending' | 'title-ascending';

export function filterVerifiedProducts(
  products: VerifiedCatalogProduct[],
  query: string,
  department: string,
  brand: string,
  sort: VerifiedProductSort,
): VerifiedCatalogProduct[] {
  const term = query.trim().toLocaleLowerCase();
  const matches = products.filter(product => {
    const searchable = [
      product.title, product.brand ?? '', product.department, product.category,
      product.description ?? '', product.identifiers.gtin ?? '', product.identifiers.sku ?? '',
      ...product.specifications.map(spec => `${spec.label} ${spec.value}`),
      ...product.variants.flatMap(variant => Object.values(variant.options)),
    ].join(' ').toLocaleLowerCase();
    return (!term || searchable.includes(term))
      && (department === 'All departments' || product.department === department)
      && (brand === 'All brands' || product.brand === brand);
  });
  if (sort === 'price-ascending') matches.sort((a,b) => (a.price?.amount ?? Number.POSITIVE_INFINITY) - (b.price?.amount ?? Number.POSITIVE_INFINITY));
  if (sort === 'price-descending') matches.sort((a,b) => (b.price?.amount ?? Number.NEGATIVE_INFINITY) - (a.price?.amount ?? Number.NEGATIVE_INFINITY));
  if (sort === 'title-ascending') matches.sort((a,b) => a.title.localeCompare(b.title));
  return matches;
}

export function availabilityLabel(value: Availability): string {
  return value === 'in_stock' ? 'In stock'
    : value === 'out_of_stock' ? 'Out of stock'
      : value === 'preorder' ? 'Pre-order'
        : 'Availability not supplied';
}

export function formatSourcedPrice(price: SourcedPrice): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: price.currency, maximumFractionDigits: 2 }).format(price.amount);
}
