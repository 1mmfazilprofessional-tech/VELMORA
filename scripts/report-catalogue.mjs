import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { coverageReport, validateDataset } from './ingest-open-facts.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export async function generateCatalogueReport() {
  const products = JSON.parse(await readFile(resolve(root, 'src/data/verified-products.json'), 'utf8'));
  if (!Array.isArray(products)) throw new Error('verified-products.json must contain an array');
  const validation = validateDataset(products);
  if (!validation.valid) throw new Error('Catalogue integrity failed: ' + JSON.stringify(validation.issues));
  const report = coverageReport(products);
  await mkdir(resolve(root, 'reports'), { recursive: true });
  await writeFile(resolve(root, 'reports/department-coverage.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({
    integrity: 'passed',
    totalVerifiedProducts: report.totalVerifiedProducts,
    totalDepartments: report.totalDepartments,
    populatedDepartments: report.populatedDepartments,
    emptyDepartments: report.emptyDepartments,
  }, null, 2));
  return report;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  generateCatalogueReport().catch(error => { console.error('Catalogue report failed:', error.message); process.exitCode = 1; });
}
