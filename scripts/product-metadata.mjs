export const clean = value => String(value || '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/\s+/g,' ').trim();
export function structuredProducts(value){
 if(!value || typeof value !== 'object')return [];
 return [...([value['@type']].flat().includes('Product')?[value]:[]),...Object.entries(value).filter(([key])=>key!=='offers').flatMap(([,v])=>typeof v==='object'?(Array.isArray(v)?v.flatMap(structuredProducts):structuredProducts(v)):[])];
}
export function extractSpecifications(html){
 const facts={};
 const add=(label,value)=>{label=clean(label).replace(/[:：]$/,'').trim();value=clean(value);if(label.length<2||label.length>85||!value||value.length>650||/https?:|www\.|vedant|elitehubs|primeabgb|pcstudio|vishal|flipkart|reliance|source|retailer|shipping|return|price|stock|sku|note|disclaimer|customer|review|country|importer|warranty|manufacturer.*address/i.test(label+' '+value))return;if(!/^[\d\W]+$/.test(label))facts[label]=value;};
 for(const match of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
  const cells=[...match[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(m=>m[1]);
  if(cells.length!==2)continue;
  const blocks=[...cells[1].matchAll(/<(?:p|li)\b[^>]*>([\s\S]*?)<\/(?:p|li)>/gi)].map(m=>clean(m[1]));
  const pairs=blocks.map(line=>line.match(/^([^:]{2,85}):\s*(.+)$/)).filter(Boolean);
  if(pairs.length>1){for(const pair of pairs)add(pair[1],pair[2]);}else add(cells[0],cells[1]);
 }
 return Object.fromEntries(Object.entries(facts).slice(0,55));
}
export function classify(name){
 const n=name.toLowerCase();
 if(/laptop|notebook/.test(n)&&!/cooler|stand|bag|adapter|charger|battery|sleeve|memory|ram/.test(n))return 'Laptops';
 if(/zbox|barebone|mini pc|mini computer|desktop pc/.test(n))return 'Computers';
 if(/router|network switch|wi-fi adapter|wifi adapter/.test(n))return 'Networking';
 if(/webcam/.test(n))return 'Webcams';
 if(/motherboard/.test(n))return 'Motherboards';
 if(/cooler|thermal paste|thermal pad|case fan|cooling fan|fan kit/.test(n))return 'Cooling';
 if(/graphics card|graphic card|geforce|radeon rx/.test(n)&&!/holder|bracket|cable|riser|block/.test(n))return 'Graphics Cards';
 if(/processor/.test(n)&&!/bracket|frame|mount/.test(n))return 'Processors';
 if(/keyboard/.test(n))return 'Keyboards';
 if(/power supply/.test(n))return 'Power Supplies';
 if(/ddr[345]|\bram\b|computer memory/.test(n))return 'Memory';
 if(/ssd|nvme|solid state|hard drive|hard disk/.test(n)&&!/enclosure|adapter|cable/.test(n))return 'Storage';
 if(/cabinet|mid.tower|pc case|full.tower/.test(n))return 'PC Cases';
 if(/monitor/.test(n)&&!/arm|mount|stand|cable/.test(n))return 'Monitors';
 if(/headphone|headset/.test(n))return 'Headsets';
 if(/mouse|adapter|cable|riser|capture card|sound card/.test(n))return 'Accessories';
 return null;
}
