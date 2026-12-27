import { describe, expect, it } from 'vitest'
import { DEPARTMENTS, GENERATED_PRODUCTS, TOTAL_DEMO_PRODUCTS } from '../data/catalogue'
describe('VELMORA demonstration catalogue', () => {
 it('contains at least 1,000 unique structured products', () => {
  expect(TOTAL_DEMO_PRODUCTS).toBeGreaterThanOrEqual(1000)
  expect(new Set(GENERATED_PRODUCTS.map(p=>p.id)).size).toBe(GENERATED_PRODUCTS.length)
  expect(new Set(GENERATED_PRODUCTS.map(p=>p.name)).size).toBe(GENERATED_PRODUCTS.length)
 })
 it('covers all 50 requested departments with 20 records each', () => {
  expect(DEPARTMENTS).toHaveLength(50)
  for (const department of DEPARTMENTS) expect(GENERATED_PRODUCTS.filter(p=>p.category===department.name)).toHaveLength(20)
 })
 it('keeps demo pricing and attributes internally coherent', () => {
  for (const product of GENERATED_PRODUCTS) {
   expect(product.old).toBeGreaterThan(product.price)
   expect(product.attributes.subcategory).toBe(product.subcategory)
   expect(product.specs.length).toBeGreaterThanOrEqual(4)
   expect(product.images.length).toBeGreaterThanOrEqual(2)
   expect(product.createdAt).toMatch(/^20\d\d-/)
  }
 })
})
