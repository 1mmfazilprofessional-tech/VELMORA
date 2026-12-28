import { useMemo, useState } from 'react';
import productsData from '../data/verified-products.json';
import type { VerifiedCatalogProduct } from '../data/product-contract';
import { availabilityLabel, filterVerifiedProducts, formatSourcedPrice, type VerifiedProductSort } from '../data/product-contract';
import { ExternalLink, ShieldCheck, Search } from 'lucide-react';
const products = productsData as VerifiedCatalogProduct[];
export default function VerifiedProductShelf(){
 const [query,setQuery]=useState('');
 const [department,setDepartment]=useState('All departments');
 const [brand,setBrand]=useState('All brands');
 const [sort,setSort]=useState<VerifiedProductSort>('source-order');
 const departments=useMemo(()=>[...new Set(products.map(product=>product.department))].sort(),[]);
 const brands=useMemo(()=>[...new Set(products.map(product=>product.brand).filter((value):value is string=>Boolean(value)))].sort(),[]);
 const visible=useMemo(()=>filterVerifiedProducts(products,query,department,brand,sort),[query,department,brand,sort]);
 return <section className="verified-shelf section-pad" aria-labelledby="verified-shelf-title">
  <div className="verified-shelf-head"><div><span className="eyebrow"><ShieldCheck size={13}/> SOURCE-TRACEABLE PRODUCT DATA</span><h2 id="verified-shelf-title">Verified product <em>records.</em></h2><p>Only products with traceable identity, source and image-rights metadata appear here. Price, rating and availability are displayed only when the source supplies them.</p></div><span className="verified-count">{products.length} VERIFIED RECORD{products.length===1?'':'S'}</span></div>
  <div className="verified-controls"><label><Search size={14}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search verified products" aria-label="Search verified products"/></label><select aria-label="Filter by department" value={department} onChange={event=>setDepartment(event.target.value)}><option>All departments</option>{departments.map(value=><option key={value}>{value}</option>)}</select><select aria-label="Filter by brand" value={brand} onChange={event=>setBrand(event.target.value)}><option>All brands</option>{brands.map(value=><option key={value}>{value}</option>)}</select><select aria-label="Sort verified products" value={sort} onChange={event=>setSort(event.target.value as VerifiedProductSort)}><option value="source-order">Source order</option><option value="price-ascending">Price: low to high</option><option value="price-descending">Price: high to low</option><option value="title-ascending">Name A–Z</option></select></div>
  <div className="verified-result-count" role="status">Showing {visible.length} of {products.length} verified product records</div>
  <div className="verified-shelf-grid">{visible.length===0?<p className="verified-empty">{products.length===0?'No verified product records have been imported yet. This section stays empty until a product and its image rights pass validation.':'No verified records match these filters. Change the search or filters to see other sourced products.'}</p>:visible.map(product=><article className="verified-product" key={product.id}>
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
