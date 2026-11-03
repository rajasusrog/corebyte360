export function productFacts(p){const text=p.name;const f={};const pick=(label,re)=>{const m=text.match(re);if(m)f[label]=m[1]||m[0];};pick('Socket',/\b(AM[45]|LGA\s?\d{4}|TRX\d+)\b/i);pick('Memory type',/\b(DDR[345])\b/i);pick('Graphics memory',/\b(GDDR[567](?:X)?)\b/i);pick('Cores',/\b(\d+ Cores?)\b/i);pick('Threads',/\b(\d+ Threads?)\b/i);pick('Capacity',/\b(\d+(?:\.\d+)?\s?(?:GB|TB))\b/i);pick('Speed',/\b(\d{3,5}\s?(?:MHz|MT\/s))\b/i);pick('Refresh rate',/\b(\d{2,3}\s?Hz)\b/i);pick('Display size',/\b(\d{2}(?:\.\d+)?\s?(?:inch|inches))\b/i);pick('Power',/\b(\d{3,4}\s?(?:Watt|Watts|W))\b/i);pick('Resolution',/\b(4K|2K|QHD|FHD|1080P|720P)\b/i);pick('Interface',/\b(NVMe|SATA|PCIe\s?Gen\s?\d|USB-C|USB 3\.\d)\b/i);if(/\bOEM\b/i.test(text))f.Condition='OEM';if(/open box/i.test(text))f.Condition='Open box';if(/barebone/i.test(text))f.Configuration='Barebone';
 if(p.category==='Graphics Cards')pick('GPU model',/\b((?:RTX|GTX|RX|Arc)\s?\d{3,4}(?:\s?(?:XT|Ti|SUPER))?)\b/i);
 if(p.category==='Power Supplies'){pick('ATX standard',/\bATX\s+3\.[01]\b/i);pick('Cabling',/\b(?:Fully Modular|Semi-Modular|Non-Modular)\b/i);}
 if(p.category==='Cooling'){pick('Size',/\b\d{2,3}\s?mm\b/i);pick('Cooler type',/\b(?:Liquid Cooler|Air Cooler|Case Fan|Thermal Paste)\b/i);}
 if(p.category==='Monitors'){pick('Resolution',/\bHD\b/i);pick('Panel type',/\b(?:IPS|VA|TN|QD-OLED|OLED)\b/i);}
 if(p.category==='Keyboards'){pick('Layout',/\b(?:Tenkeyless|Full Size|\d{2}%)/i);pick('Switch type',/\b(?:Mechanical|Membrane|Optical)\b/i);pick('Switch variant',/\b(?:Blue Switch|Red Switch|Brown Switch|Outemu Switches)\b/i);}
 if(p.category==='Keyboards'||p.category==='Headsets')pick('Connection',/\b(?:Wired|Wireless|Bluetooth|USB|3\.5\s?mm)\b/i);
 if(p.category==='Headsets'){pick('Audio',/\b7\.1 Surround\b/i);pick('Connector',/\b(?:USB|3\.5\s?mm)\b/i);pick('Headset series',/\b(?:Cloud Revolver|Arctis\s\d+)\b/i);}
 if(p.category==='Accessories'||/headset stand/i.test(text)){pick('Accessory type',/\b(?:Mousepad|Headset Stand)\b/i);pick('Size',/\b(?:Extra Large|Medium)\b/i);pick('Colour',/\b(?:Black|White)\b/i);pick('Lighting',/\bRGB\b/i);}
 const entries=Object.entries(p.details||{});
 const detail=(field,key,value)=>{if(f[field])return;const entry=entries.find(([k,v])=>key.test(k)&&(!value||value.test(v)));if(entry)f[field]=value?(entry[1].match(value)?.[0]||entry[1]):entry[1];};
 detail('Socket',/^(cpu )?socket$/i,/\b(?:AM[45]|LGA\s?\d{4}|TRX\d+)\b/i);
 detail('Memory type',/^(memory type|memory support|system memory type|ram type)$/i,/\bDDR[345]\b/i);
 detail('Graphics memory',/^(memory type|graphics memory|vram type)$/i,/\bGDDR[567]X?\b/i);
 detail('Cores',/^(# of cpu cores|cores|total cores|number of cores)$/i);
 detail('Threads',/^(# of threads|threads|total threads|number of threads)$/i);
 detail('Capacity',/^(capacity|memory size|storage capacity|total capacity)$/i,/\d+(?:\.\d+)?\s?(?:GB|TB)\b/i);
 detail('Speed',/^(speed|memory clock|memory speed|tested speed)$/i,/\d{3,5}\s?(?:MHz|MT\/s)/i);
 detail('Refresh rate',/refresh rate/i,/\d{2,3}\s?Hz/i);
 detail('Display size',/^(screen size|display size|panel size)$/i);
 detail('Power',/^(power|wattage|output power|total power)$/i,/\d{3,4}\s?W(?:atts?)?/i);
 detail('Resolution',/^(resolution|native resolution|display resolution)$/i);
 detail('Interface',/^(interface|connection type|host interface)$/i);
 return f;}
const synonyms={cpu:'processors',gpu:'graphics cards',ram:'memory',psu:'power supplies',case:'pc cases',ssd:'storage ssd',hdd:'storage hard disk',audio:'headsets',mice:'mouse'};
export function matchesSearch(p,query){const text=`${p.name} ${p.brand} ${p.category} ${p.id} ${Object.values(p.details||{}).join(' ')}`.toLowerCase();return query.trim().toLowerCase().split(/\s+/).filter(Boolean).every(t=>text.includes(t)||(synonyms[t]&&synonyms[t].split(' ').every(w=>text.includes(w))));}
export function catalogueFacets(products,category){const fields=category==='Processors'?['Socket','Cores']:category==='Graphics Cards'?['Capacity','Graphics memory']:category==='Memory'?['Memory type','Capacity','Speed']:category==='Storage'?['Capacity','Interface']:category==='Power Supplies'?['Power']:category==='Motherboards'?['Socket','Memory type']:category==='Monitors'?['Resolution','Refresh rate','Display size']:[];return fields.map(field=>({field,values:[...new Set(products.filter(p=>p.category===category).map(p=>productFacts(p)[field]).filter(Boolean))].sort()})).filter(f=>f.values.length>0);}
export function assessBuild(parts){const issues=[],review=['BIOS support','Case and cooler clearances','GPU dimensions and power connectors','PSU headroom and cooling capacity'];const cpu=parts.find(p=>p.category==='Processors'),board=parts.find(p=>p.category==='Motherboards'),ram=parts.find(p=>p.category==='Memory');if(cpu&&board){const a=productFacts(cpu).Socket,b=productFacts(board).Socket;if(a&&b){if(a.toUpperCase().replace(/\s/g,'')!==b.toUpperCase().replace(/\s/g,''))issues.push('CPU and motherboard sockets conflict.');}else review.push('CPU / motherboard socket — missing source attributes');}if(ram&&board){const a=productFacts(ram)['Memory type'],b=productFacts(board)['Memory type'];if(a&&b){if(a.toUpperCase()!==b.toUpperCase())issues.push('RAM generation does not match the motherboard.');}else review.push('Memory generation — missing source attributes');}if(ram&&/sodimm/i.test(ram.name))issues.push('Laptop SODIMM memory needs a matching board; choose desktop memory for a standard tower.');return{issues,review};}
