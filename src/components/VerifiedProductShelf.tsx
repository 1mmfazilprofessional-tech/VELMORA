import { useMemo, useState } from 'react';
import productsData from '../data/verified-products.json';
import type { VerifiedCatalogProduct } from '../data/product-contract';
import { availabilityLabel, filterVerifiedProducts, formatSourcedPrice, type VerifiedProductSort } from '../data/product-contract';
import { ExternalLink, ShieldCheck, Search, RefreshCw } from 'lucide-react';
import { searchOpenFacts } from '../data/open-facts-client';
import type { OpenFactsProject } from '../data/open-facts-adapter';
const products = productsData as VerifiedCatalogProduct[];
export default function VerifiedProductShelf(){
 const [query,setQuery]=useState('');
 const [department,setDepartment]=useState('All departments');
 const [brand,setBrand]=useState('All brands');
 const [sort,setSort]=useState<VerifiedProductSort>('source-order');
 const [providerQuery,setProviderQuery]=useState('');
 const [provider,setProvider]=useState<OpenFactsProject>('food');
 const [liveProducts,setLiveProducts]=useState<VerifiedCatalogProduct[]>([]);
 const [loading,setLoading]=useState(false);
 const [providerError,setProviderError]=useState('');
 const [providerCount,setProviderCount]=useState<number|null>(null);
 const runProviderSearch=async()=>{setLoading(true);setProviderError('');try{const result=await searchOpenFacts(providerQuery,provider,24);setLiveProducts(result.products);setProviderCount(result.count);if(!result.products.length)setProviderError('No records with a usable image passed source validation.');}catch(error){setLiveProducts([]);setProviderCount(null);setProviderError(error instanceof Error?error.message:'Unable to reach Open Facts.');}finally{setLoading(false)}};
 const departments=useMemo(()=>[...new Set(products.map(product=>product.department))].sort(),[]);
 const brands=useMemo(()=>[...new Set(products.map(product=>product.brand).filter((value):value is string=>Boolean(value)))].sort(),[]);
 const allProducts=useMemo(()=>[...products,...liveProducts],[liveProducts]);
 const visible=useMemo(()=>filterVerifiedProducts(allProducts,query,department,brand,sort),[allProducts,query,department,brand,sort]);
 return <section className="verified-shelf section-pad" aria-labelledby="verified-shelf-title">
  <div className="verified-shelf-head"><div><span className="eyebrow"><ShieldCheck size={13}/> SOURCE-TRACEABLE PRODUCT DATA</span><h2 id="verified-shelf-title">Verified product <em>records.</em></h2><p>Only products with traceable identity, source and image-rights metadata appear here. Price, rating and availability are displayed only when the source supplies them.</p></div><span className="verified-count">{allProducts.length} VERIFIED RECORD{allProducts.length===1?'':'S'}</span></div>
  <div className="provider-search"><div><span className="eyebrow">LIVE OPEN DATA LOOKUP</span><p>Community-contributed product records. These are not retail offers.</p></div><div className="provider-search-controls"><select aria-label="Open Facts database" value={provider} onChange={event=>setProvider(event.target.value as OpenFactsProject)}><option value="food">Open Food Facts</option><option value="beauty">Open Beauty Facts</option><option value="petfood">Open Pet Food Facts</option><option value="product">Open Products Facts</option></select><input value={providerQuery} onChange={event=>setProviderQuery(event.target.value)} onKeyDown={event=>event.key==='Enter'&&runProviderSearch()} placeholder="Search real product records" aria-label="Search Open Facts"/><button type="button" onClick={runProviderSearch} disabled={loading||providerQuery.trim().length<2}><RefreshCw size={13}/>{loading?'Searching…':'Search source'}</button></div>{providerError&&<p className="provider-message" role="status">{providerError}</p>}{providerCount!==null&&<p className="provider-message" role="status">Provider reports {providerCount.toLocaleString('en-IN')} matches; {liveProducts.length} passed validation.</p>}</div>
  <div className="verified-controls"><label><Search size={14}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search verified products" aria-label="Search verified products"/></label><select aria-label="Filter by department" value={department} onChange={event=>setDepartment(event.target.value)}><option>All departments</option>{departments.map(value=><option key={value}>{value}</option>)}</select><select aria-label="Filter by brand" value={brand} onChange={event=>setBrand(event.target.value)}><option>All brands</option>{brands.map(value=><option key={value}>{value}</option>)}</select><select aria-label="Sort verified products" value={sort} onChange={event=>setSort(event.target.value as VerifiedProductSort)}><option value="source-order">Source order</option><option value="price-ascending">Price: low to high</option><option value="price-descending">Price: high to low</option><option value="title-ascending">Name A–Z</option></select></div>
  <div className="verified-result-count" role="status">Showing {visible.length} of {allProducts.length} verified product records</div>
  <div className="verified-shelf-grid">{visible.length===0?<p className="verified-empty">{allProducts.length===0?'No verified product records have been imported yet. Use the live Open Facts lookup to import records.':'No verified records match these filters. Change the search or filters to see other sourced products.'}</p>:visible.map(product=><article className="verified-product" key={product.id}>
   <div className="verified-product-image"><img src={product.images[0]?.url} alt={product.images[0]?.alt||product.title} loading="lazy"/><span>OPEN DATA RECORD</span></div>
   <div className="verified-product-copy"><span className="verified-brand">{product.brand||'Brand not supplied'} · {product.department}</span><h3>{product.title}</h3><p>{product.category}{product.specifications.find(spec=>spec.key==='quantity')?.value?' · '+product.specifications.find(spec=>spec.key==='quantity')?.value:''}</p>
    <div className="verified-facts"><span><b>Price</b> {product.price?formatSourcedPrice(product.price):'Not supplied'}</span><span><b>Rating</b> {product.rating?product.rating.value.toFixed(1)+' / 5 ('+product.rating.count+')':'Not supplied'}</span><span><b>Availability</b> {availabilityLabel(product.availability)}</span><span><b>Variants</b> {product.variants.length||'Not supplied'}</span></div>
    {product.sellerName&&<span className="verified-seller">Seller: {product.sellerName}</span>}
    <a href={product.source.productUrl} target="_blank" rel="noreferrer">View source record <ExternalLink size={12}/></a>
    <small>Data: {product.source.attribution||product.source.provider} · {product.source.sourceLicense||'Source licence not specified'} · Image: {product.images[0]?.license} · {product.images[0]?.attribution}</small>
   </div></article>)}</div>
  <p className="verified-shelf-note">A source record is not automatically a seller offer. No Indian retail price, stock status, delivery promise or purchase availability is implied unless the source provides it.</p>
 </section>
}
