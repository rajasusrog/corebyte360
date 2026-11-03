import fs from'node:fs/promises';let s=await fs.readFile('scripts/import-retail.mjs','utf8');
s=s.replace('const rows=[...extra,...catalog.offers];',`const existing=JSON.parse(await fs.readFile(new URL('src/catalogue.json',root),'utf8'));const known=new Set(existing.map(p=>p.sourceUrl));const vedant=catalog.discovered_listings.filter(p=>p.retailer==='Vedant'&&!known.has(p.url));const rows=[...vedant.filter(p=>/laptop|notebook/.test(p.url)&&!/memory|cooler|stand|bag|adapter|charger|battery|sleeve/.test(p.url)).slice(0,16),...vedant.filter(p=>/zbox|barebone/.test(p.url)).slice(0,3),...vedant.filter(p=>/router/.test(p.url)).slice(0,5),...vedant.filter(p=>/webcam/.test(p.url)).slice(0,6)];`);
s=s.replace('const results=[],errors=[]','const results=[...existing],errors=[]');
s=s.replace("return /motherboard/.test(n)?", "return /laptop|notebook/.test(n)?'Laptops':/zbox|barebone|mini pc/.test(n)?'Computers':/router|network switch|wi-fi adapter/.test(n)?'Networking':/webcam/.test(n)?'Webcams':/motherboard/.test(n)?");
s=s.replace("'docs/catalogue-import.json'","'docs/discovery-category-import.json'");
s=s.replace("const order=['Processors'","const order=['Laptops','Computers','Networking','Webcams','Processors'");
await fs.writeFile('scripts/.discovery-import.mjs',s);await import('./.discovery-import.mjs');await fs.unlink('scripts/.discovery-import.mjs');
