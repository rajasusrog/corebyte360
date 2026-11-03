import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {extractSpecifications,classify} from '../scripts/product-metadata.mjs';
import {customerDetails,customerProduct} from '../src/product-content.mjs';
import {productFacts} from '../src/discovery.mjs';
test('customer products omit supplier URLs and operational metadata',async()=>{
 const catalogue=JSON.parse(await fs.readFile(new URL('../src/catalogue.json',import.meta.url),'utf8'));
 const publicCatalogue=catalogue.map(customerProduct),serialized=JSON.stringify(publicCatalogue);
 assert.equal(publicCatalogue.length,catalogue.length);
 assert.ok(!/sourceUrl|imageSource|Source retailer|Source availability|Price checked|https?:|www\.vedantcomputers/i.test(serialized));
 for(const p of publicCatalogue){assert.ok(p.image.startsWith('/images/catalogue/'));assert.ok(p.id&&p.name);}
});
test('customer specifications omit empty values, placeholders and competitor references',()=>{
 const product={details:{Socket:'AM5',Cores:'8',Weight:'',Height:'To be verified',Width:'N/A',Vendor:'PC Studio','Supplier URL':'https://supplier.example'}};
 assert.deepEqual(customerDetails(product),{Socket:'AM5',Cores:'8'});
});
test('specification importer extracts table facts without sales, contact or source links',()=>{
 const html='<table><tr><td>CPU Socket</td><td>AM5</td></tr><tr><td>Details</td><td><p>Cores: 6</p><p>Threads: 12</p></td></tr><tr><td>Buy now</td><td>https://supplier.example</td></tr><tr><td>Price</td><td>999</td></tr></table>';
 assert.deepEqual(extractSpecifications(html),{'CPU Socket':'AM5',Cores:'6',Threads:'12'});
 const p={name:'AMD Ryzen processor',details:extractSpecifications(html)};
 assert.equal(productFacts(p).Socket,'AM5');assert.equal(productFacts(p).Cores,'6');
 assert.equal(classify('RGB CPU cooler'),'Cooling');assert.equal(classify('32GB DDR5 laptop memory'),'Memory');
});
