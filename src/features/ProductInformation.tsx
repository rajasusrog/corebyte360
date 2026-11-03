import {productFacts} from '../discovery.mjs';
import {customerDetails,productOverview} from '../product-content.mjs';
import type {Product} from '../data';
export default function ProductInformation({product}:{product:Product}){
 const facts=productFacts(product),details={Brand:product.brand,...facts,...customerDetails(product)};
 const highlights=Object.entries(facts);
 for(const [key,value] of Object.entries(details))if(highlights.length<6&&!highlights.some(([label,v])=>label===key||v===value)&&/^(cpu|processor|memory|graphics|display|storage|interface|capacity|model|form factor|brand)$/i.test(key))highlights.push([key,value]);
 return <div className="product-information"><p className="product-overview">{product.description||productOverview(product)}</p><section aria-label="Product highlights"><h3>At a glance</h3><div className="product-highlights">{highlights.slice(0,6).map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div></section><section aria-label="Technical specifications"><h3>Technical specifications</h3><p className="fine">Model-specific details to help you compare and plan your setup.</p><dl>{Object.entries(details).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{String(value)}</dd></div>)}</dl></section><div className="product-purchase-notes"><div><b>Product code</b><span>{product.id}</span></div><div><b>Warranty & support</b><span>{product.warranty}</span></div><div><b>Before you order</b><span>We confirm the exact variant, compatibility, final price and delivery estimate with your quotation.</span></div></div></div>;
}
