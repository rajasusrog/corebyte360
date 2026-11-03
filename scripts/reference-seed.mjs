import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export function referenceSeedSql(products){
 const rows=products.map(p=>({id:p.id,name:p.name,category:p.category,brand:p.brand||'',reference_price:p.price||0,image:p.image||null,source_url:p.sourceUrl||null,observed_at:p.observedAt||null}));
 if(rows.some(r=>!r.id||r.id.length>120||!Number.isFinite(r.reference_price)||r.reference_price<0))throw Error('Invalid catalogue reference');
 const literal=JSON.stringify(rows).replace(/'/g,"''");
 return `insert into public.reference_catalogue(id,name,category,brand,reference_price,image,observed_at) select id,name,category,brand,reference_price,image,observed_at from jsonb_to_recordset('${literal}'::jsonb) as x(id text,name text,category text,brand text,reference_price numeric,image text,source_url text,observed_at date) on conflict(id) do update set name=excluded.name,category=excluded.category,brand=excluded.brand,reference_price=excluded.reference_price,image=excluded.image,observed_at=excluded.observed_at;
 insert into private.reference_catalogue_sources(product_id,source_url,observed_at) select id,source_url,observed_at from jsonb_to_recordset('${literal}'::jsonb) as x(id text,source_url text,observed_at date) where source_url is not null on conflict(product_id) do update set source_url=excluded.source_url,observed_at=excluded.observed_at;`;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const products=JSON.parse(await readFile(new URL('../src/catalogue.json',import.meta.url),'utf8'));
 if(process.argv.includes('--sql'))process.stdout.write(referenceSeedSql(products));
 else console.log(JSON.stringify({references:products.length,valid:!!referenceSeedSql(products)}));
}
