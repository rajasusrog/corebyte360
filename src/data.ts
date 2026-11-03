import catalogue from './catalogue-public.json';
import {customerDetails} from './product-content.mjs';
export type Product={id:string;name:string;category:string;brand:string;price:number;stock:number;source:'warehouse'|'supplier'|'reference';image?:string;sourceUrl?:string;observedAt?:string;spec:string;tag:string;kind:string;warranty:string;details:Record<string,string>;description?:string;priceConfirmed?:boolean;stockConfirmed?:boolean;availableQuantity?:number};
export let products:Product[]=catalogue as unknown as Product[];
export function applyCatalogueOverrides(rows:any[]){const byId=new Map(rows.map(r=>[r.product_id,r]));products=(catalogue as unknown as Product[]).map(p=>{const r=byId.get(p.id);if(!r)return p;return {...p,name:r.name||p.name,description:r.description||'',details:{...p.details,...customerDetails({details:r.specifications})},image:r.image||p.image,warranty:r.warranty||p.warranty,price:r.price_confirmed&&r.selling_price?Number(r.selling_price):p.price,priceConfirmed:r.price_confirmed,stockConfirmed:r.stock_confirmed,availableQuantity:r.quantity};});}
export const categories=['All products','Computers','Laptops','Networking','Webcams','Processors','Graphics Cards','Motherboards','Memory','Storage','Power Supplies','PC Cases','Cooling','Monitors','Keyboards','Headsets','Accessories'];
export type CartLine={id:string;qty:number};
export type Order={id:string;date:string;name:string;email:string;address:string;pin:string;items:{id:string;name:string;price:number;qty:number}[];total:number;status:string;kind:string};
export type Rfq={id:string;date:string;company:string;email:string;gstin:string;notes:string;items:{name:string;qty:number}[];status:string;amount?:number;validUntil?:string;orderId?:string};
export type Movement={id:string;date:string;sku:string;delta:number;reason:string};
export type State={version:1;cart:CartLine[];wishlist:string[];stock:Record<string,number>;orders:Order[];rfqs:Rfq[];movements:Movement[]};
export const initialState:State={version:1,cart:[],wishlist:[],stock:Object.fromEntries(products.map(p=>[p.id,p.stock])),orders:[],rfqs:[],movements:[]};
export const money=(n:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
export const stamp=()=>new Date().toISOString();
export const uid=(prefix:string)=>prefix+'-'+crypto.randomUUID().slice(0,8).toUpperCase();
export const date=(s:string)=>new Date(s).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
