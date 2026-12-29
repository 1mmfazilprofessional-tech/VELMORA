#!/usr/bin/env node
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PROJECTS = {
  food: { host: 'world.openfoodfacts.org', provider: 'open-food-facts', defaultDepartment: 'Groceries' },
  beauty: { host: 'world.openbeautyfacts.org', provider: 'open-beauty-facts', defaultDepartment: 'Beauty' },
  petfood: { host: 'world.openpetfoodfacts.org', provider: 'open-pet-food-facts', defaultDepartment: 'Pet Supplies' },
  product: { host: 'world.openproductsfacts.org', provider: 'open-products-facts' },
};
const DEPARTMENTS = [
  "Men's Fashion","Women's Fashion","Kids' Fashion","Baby Products","Footwear","Watches","Jewellery","Handbags","Fashion Accessories",
  "Smartphones","Tablets","Laptops","Desktop Computers","Computer Accessories","Gaming","Headphones","Speakers","Cameras","Smart Home","Televisions",
  "Home Appliances","Kitchen Appliances","Furniture","Home Decor","Lighting","Kitchen and Dining","Beauty","Skincare","Haircare","Fragrances",
  "Fitness","Sports","Outdoor Equipment","Travel","Luggage","Automotive Accessories","Books","Stationery","Educational Products","Toys",
  "Pet Supplies","Groceries","Household Essentials","Cleaning Products","Office Supplies",
];
const IMAGE_LICENSE = 'Creative Commons Attribution-ShareAlike (CC BY-SA; source-declared; verify applicable version and third-party rights)';
const SOURCE_LICENSE = 'Open Database License (ODbL); individual database contents under Database Contents License (DbCL)';
const USER_AGENT = 'VELMORA-CatalogueIngestion/1.0 (https://github.com/1mmfazilprofessional-tech/VELMORA)';

export function inferDepartment(project, raw, override) {
  if (override) {
    if (!DEPARTMENTS.includes(override)) throw new Error('Unknown merchandise department: ' + override);
    return override;
  }
  if (project === 'product') return undefined;
  if (project === 'food') return 'Groceries';
  if (project === 'petfood') return 'Pet Supplies';
  const categories = [raw.categories ?? '', ...(raw.categories_tags ?? [])].join(' ').toLowerCase();
  if (/skin|face.?care|body.?care|moisturi[sz]er|serum|sunscreen|cleanser/.test(categories)) return 'Skincare';
  if (/hair|shampoo|conditioner|hair.?care/.test(categories)) return 'Haircare';
  if (/fragrance|perfume|eau-de/.test(categories)) return 'Fragrances';
  return 'Beauty';
}

export function normalizeSourceProduct(raw, project, fetchedAt, departmentOverride) {
  const config = PROJECTS[project];
  if (!config || typeof raw?.code !== 'string' || !raw.code.trim() ||
      typeof raw?.product_name !== 'string' || !raw.product_name.trim()) return null;
  const image = raw.image_front_url || raw.selected_images?.front?.display?.en || raw.image_url;
  const imageUploader = raw.images?.front_en?.uploader || raw.images?.front?.uploader;
  if (typeof image !== 'string' || !image.startsWith('https://') ||
      typeof imageUploader !== 'string' || !imageUploader.trim()) return null;
  const department = inferDepartment(project, raw, departmentOverride);
  if (!department) return null;
  const productUrl = 'https://' + config.host + '/product/' + encodeURIComponent(raw.code);
  const sourceUpdatedAt = Number.isFinite(raw.last_modified_t) && raw.last_modified_t > 0
    ? new Date(raw.last_modified_t * 1000).toISOString() : undefined;
  const category = String(raw.categories ?? raw.categories_tags?.[0]?.replace(/^en:/, '').replace(/-/g, ' ') ?? '')
    .split(',')[0].trim();
  if (!category) return null;
  const specifications = [];
  if (typeof raw.quantity === 'string' && raw.quantity.trim()) {
    specifications.push({ key: 'quantity', label: 'Pack quantity', value: raw.quantity.trim(), sourceUrl: productUrl, verifiedAt: fetchedAt });
  }
  return {
    id: config.provider + ':' + raw.code,
    title: raw.product_name.trim(),
    ...(typeof raw.brands === 'string' && raw.brands.trim() ? { brand: raw.brands.split(',')[0].trim() } : {}),
    department, category,
    identifiers: { gtin: raw.code },
    source: {
      provider: config.provider, externalId: raw.code, productUrl, fetchedAt,
      ...(sourceUpdatedAt ? { sourceUpdatedAt } : {}),
      sourceLicense: SOURCE_LICENSE,
      attribution: 'Open Facts community contributors',
    },
    images: [{
      url: image, alt: raw.product_name.trim() + ' product image',
      license: IMAGE_LICENSE, attribution: 'Photo contributor: ' + imageUploader, sourceUrl: productUrl,
    }],
    availability: 'unknown',
    variants: [],
    specifications,
  };
}

function validRecord(product) {
  const isoDate = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) && /^\d{4}-\d{2}-\d{2}T/.test(value);
  const httpUrl = value => { try { return ['https:','http:'].includes(new URL(value).protocol); } catch { return false; } };
  const currency = value => {
    if (typeof value !== 'string' || !/^[A-Z]{3}$/.test(value)) return false;
    try { new Intl.NumberFormat('en', { style: 'currency', currency: value }); return true; } catch { return false; }
  };
  if (!product || typeof product.id !== 'string' || !product.id.trim() ||
      typeof product.title !== 'string' || !product.title.trim() ||
      !DEPARTMENTS.includes(product.department) || !product.category) return false;
  if (!product.source?.provider || !product.source.externalId ||
      !httpUrl(product.source.productUrl) || !isoDate(product.source.fetchedAt) ||
      (product.source.sourceUpdatedAt && !isoDate(product.source.sourceUpdatedAt))) return false;
  if (!Array.isArray(product.images) || product.images.length === 0 ||
      product.images.some(image => !httpUrl(image.url) || !image.alt || !image.license || !image.attribution)) return false;
  if (!['in_stock','out_of_stock','preorder','unknown'].includes(product.availability) ||
      !Array.isArray(product.variants) || !Array.isArray(product.specifications)) return false;
  const priceValid = price => !price || (
    Number.isFinite(price.amount) && price.amount >= 0 && currency(price.currency) &&
    isoDate(price.verifiedAt) && httpUrl(price.sourceUrl) &&
    (price.compareAtAmount === undefined || (Number.isFinite(price.compareAtAmount) && price.compareAtAmount > price.amount))
  );
  if (!priceValid(product.price)) return false;
  if (product.rating && (!Number.isFinite(product.rating.value) || product.rating.value < 0 ||
      product.rating.value > 5 || !Number.isInteger(product.rating.count) || product.rating.count < 0 ||
      !product.rating.provider || !isoDate(product.rating.verifiedAt) || !httpUrl(product.rating.sourceUrl))) return false;
  const variantIds = new Set();
  for (const variant of product.variants) {
    if (!variant.id || variantIds.has(variant.id) ||
        !['in_stock','out_of_stock','preorder','unknown'].includes(variant.availability) ||
        !priceValid(variant.price)) return false;
    variantIds.add(variant.id);
  }
  for (const spec of product.specifications) {
    if (!spec.key || !spec.label || spec.value === undefined || spec.value === null ||
        !httpUrl(spec.sourceUrl) || !isoDate(spec.verifiedAt)) return false;
  }
  return true;
}
export function validateDataset(products) {
  const ids = new Set(), gtins = new Set(), issues = [];
  for (const product of products) {
    if (!validRecord(product)) issues.push({ id: product?.id ?? null, code: 'invalid_record' });
    if (product?.id && ids.has(product.id)) issues.push({ id: product.id, code: 'duplicate_id' });
    if (product?.id) ids.add(product.id);
    const gtin = product?.identifiers?.gtin;
    if (gtin && gtins.has(gtin)) issues.push({ id: product.id, code: 'duplicate_gtin' });
    if (gtin) gtins.add(gtin);
  }
  return { valid: issues.length === 0, issues, productCount: products.length };
}

export function coverageReport(products) {
  const departments = DEPARTMENTS.map(department => {
    const items = products.filter(product => product.department === department);
    return {
      department, verifiedProducts: items.length,
      distinctBrands: new Set(items.map(item => item.brand).filter(Boolean)).size,
      pricedProducts: items.filter(item => item.price).length,
      ratedProducts: items.filter(item => item.rating).length,
      unknownAvailability: items.filter(item => item.availability === 'unknown').length,
      sourceProviders: [...new Set(items.map(item => item.source.provider))].sort(),
      completeness: items.length ? 'partial' : 'empty',
    };
  });
  return {
    generatedAt: new Date().toISOString(),
    totalDepartments: departments.length,
    populatedDepartments: departments.filter(item => item.verifiedProducts > 0).length,
    emptyDepartments: departments.filter(item => item.verifiedProducts === 0).length,
    totalVerifiedProducts: products.length,
    departments,
  };
}

async function searchProject(project, query, limit) {
  const config = PROJECTS[project];
  const url = new URL('https://' + config.host + '/cgi/search.pl');
  url.search = new URLSearchParams({
    action: 'process', json: '1', search_terms: query, page_size: String(limit),
    fields: 'code,product_name,brands,categories,categories_tags,quantity,last_modified_t,image_front_url,selected_images,images',
  }).toString();
  const response = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(project + ' source returned HTTP ' + response.status);
  const payload = await response.json();
  if (!Array.isArray(payload.products)) throw new Error(project + ' returned an invalid product response');
  return payload.products;
}

async function main() {
  const args = process.argv.slice(2);
  const value = key => { const index = args.indexOf(key); return index >= 0 ? args[index + 1] : undefined; };
  const project = value('--project') ?? 'food';
  const query = value('--query');
  const override = value('--department');
  const limit = Math.min(100, Math.max(1, Number(value('--limit') ?? 30)));
  if (!PROJECTS[project] || !query || query.trim().length < 2) {
    throw new Error('Usage: node scripts/ingest-open-facts.mjs --project food|beauty|petfood|product --query "search terms" [--department "Exact department"] [--limit 30]');
  }
  if (project === 'product' && !override) throw new Error('Open Products Facts requires an explicit --department mapping. Review category and department before ingestion.');
  const fetchedAt = new Date().toISOString();
  const raw = await searchProject(project, query.trim(), limit);
  const rejectionReasons = {};
  const incoming = [];
  for (const item of raw) {
    const product = normalizeSourceProduct(item, project, fetchedAt, override);
    const reasons = [];
    if (!product) {
      if (!item?.code || !/^\\d{8,14}$/.test(String(item.code))) reasons.push('invalid_or_missing_gtin');
      if (!item?.product_name?.trim()) reasons.push('missing_product_name');
      if (!item?.categories?.trim() && !item?.categories_tags?.length) reasons.push('missing_category');
      if (!item?.images?.front_en?.uploader && !item?.images?.front?.uploader) reasons.push('missing_image_contributor');
      if (!(item?.image_front_url || item?.selected_images?.front?.display?.en || item?.image_url)?.startsWith?.('https://')) reasons.push('missing_or_unsafe_image_url');
      if (!reasons.length) reasons.push('unsupported_or_incomplete_source_record');
    } else if (!validRecord(product)) reasons.push('normalized_record_failed_validation');
    if (reasons.length) {
      for (const reason of reasons) rejectionReasons[reason] = (rejectionReasons[reason] ?? 0) + 1;
    } else incoming.push(product);
  }
  const dataPath = resolve(ROOT, 'src/data/verified-products.json');
  const previous = JSON.parse(await readFile(dataPath, 'utf8'));
  const byId = new Map(previous.map(product => [product.id, product]));
  let updated = 0, inserted = 0;
  for (const product of incoming) {
    if (byId.has(product.id)) updated++;
    else inserted++;
    byId.set(product.id, product);
  }
  const merged = [...byId.values()].sort((a,b) => a.department.localeCompare(b.department) || a.title.localeCompare(b.title));
  const validation = validateDataset(merged);
  if (!validation.valid) throw new Error('Dataset validation failed: ' + JSON.stringify(validation.issues));
  await writeFile(dataPath, JSON.stringify(merged, null, 2) + '\\n');
  const report = coverageReport(merged);
  report.ingestion = {
    source: configSummary(project), query, fetched: raw.length, accepted: incoming.length,
    rejected: raw.length - incoming.length, inserted, updated, rejectionReasons,
    missingPriceRecords: merged.filter(product => !product.price).length,
    unknownAvailabilityRecords: merged.filter(product => product.availability === 'unknown').length,
    missingBrandRecords: merged.filter(product => !product.brand).length,
    missingSourceUpdateTimestampRecords: merged.filter(product => !product.source.sourceUpdatedAt).length,
  };
  await mkdir(resolve(ROOT, 'reports'), { recursive: true });
  await writeFile(resolve(ROOT, 'reports/department-coverage.json'), JSON.stringify(report, null, 2) + '\\n');
  console.log(JSON.stringify({ ...report.ingestion, total: merged.length, populatedDepartments: report.populatedDepartments, emptyDepartments: report.emptyDepartments, report: 'reports/department-coverage.json' }, null, 2));
}
function configSummary(project) { return { provider: PROJECTS[project].provider, license: SOURCE_LICENSE, images: IMAGE_LICENSE }; }
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error('Catalogue ingestion failed:', error.message); process.exitCode = 1; });
}
