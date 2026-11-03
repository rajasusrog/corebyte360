import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {clean,structuredProducts,extractSpecifications,classify} from './product-metadata.mjs';
const target=Number(process.argv[2]||1000);
if(!Number.isInteger(target)||target<1||target>5000)throw Error('Invalid catalogue target');
const products=JSON.parse(await fs.readFile('src/catalogue.json','utf8'));
const discovery=JSON.parse(await fs.readFile(process.argv[3]||'C:/Users/rajas/Downloads/PC Retail Catalogue/catalogue.json','utf8'));
const cache='C:/Users/rajas/Downloads/Corebyte360-catalogue-cache';await fs.mkdir(cache,{recursive:true});
const norm=u=>u.split('?')[0].replace(/\/$/,'');
const seen=new Set(products.map(p=>norm(p.sourceUrl))),names=new Set(products.map(p=>p.name.toLowerCase().replace(/\W/g,'')));
const groups=[/processor|ryzen|intel-core/,/graphics|geforce|radeon-rx/,/motherboard/,/ddr[345]|memory/,/ssd|nvme|hard-drive/,/power-supply/,/cabinet|pc-case/,/cpu-cooler|liquid-cooler|case-fan/,/monitor/,/keyboard/,/headphone|headset/,/mouse|adapter|cable/,/laptop|notebook/,/router|webcam|zbox/];
const rows=discovery.discovered_listings.filter(p=>p.retailer==='Vedant'&&!seen.has(norm(p.url)));
const queues=groups.map(re=>rows.filter(p=>re.test(p.url))),candidates=[],queued=new Set();
while(queues.some(q=>q.length))for(const q of queues){const r=q.shift();if(r&&!queued.has(norm(r.url))){queued.add(norm(r.url));candidates.push(r);}}
const jobs=[...products.map(p=>({url:p.sourceUrl,retailer:p.details['Source retailer'],existing:p})),...candidates];
const report={target,starting:products.length,added:0,enriched:0,duplicates:0,errors:[],startedAt:new Date().toISOString()};
let next=0,blocked=false,saving=Promise.resolve();
function checkpoint(){const data=JSON.stringify(products,null,2),summary=JSON.stringify({...report,actual:products.length,complete:products.length>=target},null,2);saving=saving.then(async()=>{await fs.writeFile('src/catalogue.json.tmp',data);await fs.rename('src/catalogue.json.tmp','src/catalogue.json');await fs.writeFile('docs/catalogue-1000-import.json',summary);});return saving;}
await Promise.all(Array.from({length:4},async()=>{while(next<jobs.length&&!blocked){const row=jobs[next++];if(!row.existing&&products.length>=target)break;
 try{
  await new Promise(r=>setTimeout(r,350));
  const key=createHash('sha256').update(norm(row.url)).digest('hex'),file=cache+'/'+key+'.json';let record;
  try{record=JSON.parse(await fs.readFile(file,'utf8'));}catch{
   const r=await fetch(row.url,{signal:AbortSignal.timeout(25000)});if([403,429].includes(r.status)){blocked=true;throw Error('Source access/rate limit '+r.status);}if(!r.ok)throw Error('Page HTTP '+r.status);
   const html=await r.text(),items=[...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].flatMap(m=>{try{return structuredProducts(JSON.parse(m[1]));}catch{return [];}});
   const product=items.find(p=>p.name&&p.image);if(!product)throw Error('Missing structured product identity/image');
   record={product,details:extractSpecifications(html),observedAt:new Date().toISOString()};await fs.writeFile(file,JSON.stringify(record));
  }
  const {product:p,details,observedAt}=record;const name=clean(p.name),nameKey=name.toLowerCase().replace(/\W/g,'');
  if(row.existing){row.existing.details={...row.existing.details,...details};row.existing.enrichedAt=observedAt;report.enriched++;}
  else{
   if(names.has(nameKey)||seen.has(norm(row.url))){report.duplicates++;continue;}
   const category=classify(name);if(!category)throw Error('Needs category review');
   const image=new URL([p.image].flat().map(v=>typeof v==='object'?v.url:v).find(Boolean),row.url).href;
   const ir=await fetch(image,{signal:AbortSignal.timeout(25000)});if(!ir.ok||!ir.headers.get('content-type')?.startsWith('image/'))throw Error('Image unavailable');const bytes=Buffer.from(await ir.arrayBuffer());if(bytes.length<100||bytes.length>8000000)throw Error('Image outside size limits');
   if(products.length>=target)break;
   const id='CB360-'+key.slice(0,12),ext=ir.headers.get('content-type').includes('png')?'png':ir.headers.get('content-type').includes('webp')?'webp':'jpg',local='/images/catalogue/'+id+'.'+ext;
   await fs.writeFile('public'+local,bytes);if(products.length>=target)break;
   const offer=[p.offers].flat().find(v=>v?.price),raw=Number(offer?.price||0),price=Number.isFinite(raw)&&raw>0?raw:0;
   let brand=clean(typeof p.brand==='object'?p.brand.name:p.brand)||name.split(' ')[0];if(/^corsair$/i.test(brand))brand='Corsair';if(/^g\.?skill$/i.test(brand))brand='G.Skill';
   names.add(nameKey);seen.add(norm(row.url));products.push({id,name,category,brand,price,stock:99,source:'reference',spec:brand+' · '+category,tag:brand.toUpperCase(),kind:'catalogue',image:local,warranty:'Warranty coverage and terms are confirmed with your final quotation.',details:{Brand:brand,...(p.mpn?{'Manufacturer part number':clean(p.mpn)}:{}),...details,'Source retailer':row.retailer,'Source availability':String(offer?.availability||'Not confirmed').split('/').pop(),'Price checked':observedAt.slice(0,10)},sourceUrl:row.url,imageSource:image,observedAt,enrichedAt:observedAt});report.added++;
  }
  if((report.added+report.enriched)%25===0){console.log(JSON.stringify({actual:products.length,added:report.added,enriched:report.enriched,errors:report.errors.length}));await checkpoint();}
 }catch(e){report.errors.push({url:row.url,error:e.message});}
}}));
report.finishedAt=new Date().toISOString();await checkpoint();console.log(JSON.stringify({...report,errors:report.errors.length,actual:products.length,blocked,complete:products.length>=target}));
