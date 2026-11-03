import fs from 'node:fs/promises';
import {customerProduct} from '../src/product-content.mjs';
const products=JSON.parse(await fs.readFile(new URL('../src/catalogue.json',import.meta.url),'utf8'));
await fs.writeFile(new URL('../src/catalogue-public.json',import.meta.url),JSON.stringify(products.map(customerProduct)));
console.log(`Prepared ${products.length} customer products; supplier provenance excluded.`);
