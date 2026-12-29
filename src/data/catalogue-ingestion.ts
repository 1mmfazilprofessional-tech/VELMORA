import {
  buildCategoryCoverage,
  validateCatalogProduct,
  type CategoryCoverage,
  type VerifiedCatalogProduct,
} from './product-contract';

export interface DatasetIssue {
  code: 'invalid_record' | 'duplicate_id' | 'duplicate_gtin' | 'unknown_department';
  productId?: string;
  message: string;
}
export interface DatasetValidation {
  valid: boolean;
  productCount: number;
  issues: DatasetIssue[];
}
export interface DepartmentCoverageReport {
  totalDepartments: number;
  populatedDepartments: number;
  emptyDepartments: number;
  totalVerifiedProducts: number;
  departments: CategoryCoverage[];
}

export function validateProductDataset(
  products: readonly VerifiedCatalogProduct[],
  departments: readonly string[],
): DatasetValidation {
  const issues: DatasetIssue[] = [];
  const ids = new Set<string>();
  const gtins = new Set<string>();
  const allowedDepartments = new Set(departments);
  for (const product of products) {
    const validation = validateCatalogProduct(product);
    if (validation.length) {
      issues.push({ code: 'invalid_record', productId: product?.id, message: validation.join('; ') });
    }
    if (product?.id) {
      if (ids.has(product.id)) issues.push({ code: 'duplicate_id', productId: product.id, message: 'Duplicate product id.' });
      ids.add(product.id);
    }
    const gtin = product?.identifiers?.gtin;
    if (gtin) {
      if (gtins.has(gtin)) issues.push({ code: 'duplicate_gtin', productId: product.id, message: 'Duplicate GTIN.' });
      gtins.add(gtin);
    }
    if (product?.department && !allowedDepartments.has(product.department)) {
      issues.push({ code: 'unknown_department', productId: product.id, message: 'Product department is not in the current merchandise taxonomy.' });
    }
  }
  return { valid: issues.length === 0, productCount: products.length, issues };
}

export function buildDepartmentCoverageReport(
  departments: readonly string[],
  products: readonly VerifiedCatalogProduct[],
): DepartmentCoverageReport {
  const coverage = buildCategoryCoverage([...departments], [...products]);
  const populatedDepartments = coverage.filter(item => item.verifiedProducts > 0).length;
  return {
    totalDepartments: departments.length,
    populatedDepartments,
    emptyDepartments: departments.length - populatedDepartments,
    totalVerifiedProducts: products.length,
    departments: coverage,
  };
}

/** Merge by stable source ID; never overwrite a sourced record with an invalid candidate. */
export function mergeIngestedProducts(
  existing: readonly VerifiedCatalogProduct[],
  incoming: readonly VerifiedCatalogProduct[],
  departments: readonly string[],
): VerifiedCatalogProduct[] {
  const validIncoming = incoming.filter(product =>
    validateCatalogProduct(product).length === 0 && departments.includes(product.department),
  );
  const merged = new Map(existing.map(product => [product.id, product]));
  for (const product of validIncoming) merged.set(product.id, product);
  return [...merged.values()].sort((a, b) =>
    a.department.localeCompare(b.department) || a.title.localeCompare(b.title) || a.id.localeCompare(b.id),
  );
}
