const privateField=/source|retailer|price checked|availability|observed|enriched|supplier|image.?url|url/i;
const external=/https?:|www\.|vedant|elitehubs|primeabgb|pcstudio|vishal peripherals|flipkart|reliance digital/i;
export function customerDetails(product){return Object.fromEntries(Object.entries(product.details||{}).filter(([key,value])=>!privateField.test(key)&&!external.test(String(value))));}
export function customerProduct(product){
 const {id,name,category,brand,price,stock,source,spec,tag,kind,image,warranty}=product;
 return {id,name,category,brand,price,stock,source,spec,tag,kind,image,warranty,details:customerDetails(product)};
}
export function productOverview(product){
 const names={'Processors':'processor','Graphics Cards':'graphics card','Motherboards':'motherboard','Memory':'memory kit','Storage':'storage drive','Power Supplies':'power supply','PC Cases':'PC case','Cooling':'cooling solution','Monitors':'monitor','Keyboards':'keyboard','Headsets':'headset','Laptops':'laptop','Computers':'computer','Networking':'networking device','Webcams':'webcam','Accessories':'accessory'};
 return `${product.brand} ${names[product.category]||'product'} for your next setup. Review the specifications below to match the exact model to your system and requirements.`;
}
