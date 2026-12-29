import { describe, expect, it } from 'vitest';
import { searchOpenFacts } from './open-facts-client';
describe('Open Facts live search client',()=>{
 it('normalizes source results without inventing price, rating or stock',async()=>{
  const fetcher=async()=>new Response(JSON.stringify({count:1,products:[{code:'3017624010701',product_name:'Nutella',brands:'Ferrero',categories:'Chocolate spreads',quantity:'350 g',image_front_url:'https://images.openfoodfacts.org/images/products/301/762/401/0701/front_en.400.jpg'}]}),{status:200,headers:{'Content-Type':'application/json'}});
  const result=await searchOpenFacts('nutella','food',10,fetcher as typeof fetch);
  expect(result.count).toBe(1);expect(result.products).toHaveLength(1);expect(result.products[0]?.title).toBe('Nutella');
  expect(result.products[0]?.price).toBeUndefined();expect(result.products[0]?.rating).toBeUndefined();expect(result.products[0]?.availability).toBe('unknown');
 });
 it('rejects short queries before network access',async()=>{await expect(searchOpenFacts('a','food',10,(()=>{throw new Error('must not call')}) as typeof fetch)).rejects.toThrow('at least two characters')});
 it('surfaces provider HTTP failures',async()=>{await expect(searchOpenFacts('nutella','food',10,(async()=>new Response('',{status:503})) as typeof fetch)).rejects.toThrow('HTTP 503')});
 it('rejects malformed provider payloads',async()=>{await expect(searchOpenFacts('nutella','food',10,(async()=>new Response('{}',{status:200})) as typeof fetch)).rejects.toThrow('unexpected response')});
});
