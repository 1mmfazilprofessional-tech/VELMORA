import { normalizeOpenFactsProduct, type OpenFactsProject, type OpenFactsProductPayload } from './open-facts-adapter';
import { isVerifiedCatalogProduct } from './product-contract';
type SearchResponse = { count?: number; products?: Array<OpenFactsProductPayload & { image_front_url?: string }> };
export type OpenFactsSearchResult = { products: NonNullable<ReturnType<typeof normalizeOpenFactsProduct>>[]; count: number; fetchedAt: string };
const host: Record<OpenFactsProject,string> = {food:'world.openfoodfacts.org',beauty:'world.openbeautyfacts.org',petfood:'world.openpetfoodfacts.org',product:'world.openproductsfacts.org'};
export async function searchOpenFacts(query:string,project:OpenFactsProject='food',limit=24,fetcher:typeof fetch=fetch):Promise<OpenFactsSearchResult>{
 const term=query.trim();if(term.length<2)throw new Error('Enter at least two characters to search.');
 const params=new URLSearchParams({action:'process',json:'1',search_terms:term,page_size:String(Math.min(Math.max(limit,1),48)),page:'1',fields:'code,product_name,brands,categories,categories_tags,quantity,last_modified_t,image_front_url'});
 const response=await fetcher('https://'+host[project]+'/cgi/search.pl?'+params.toString(),{headers:{Accept:'application/json'}});
 if(!response.ok)throw new Error('Open Facts returned HTTP '+response.status+'. Try again later.');
 const payload=await response.json() as SearchResponse;if(!Array.isArray(payload.products))throw new Error('Open Facts returned an unexpected response.');
 const fetchedAt=new Date().toISOString();
 const normalized=payload.products.flatMap(raw=>{
  const selected=raw.selected_images??(raw.image_front_url?{front:{display:{en:raw.image_front_url}}}:undefined);
  if(!selected)return [];
  const product=normalizeOpenFactsProduct({...raw,selected_images:selected},project,fetchedAt);
  return product&&isVerifiedCatalogProduct(product)?[product]:[];
 });
 return {products:normalized,count:typeof payload.count==='number'?payload.count:normalized.length,fetchedAt};
}
