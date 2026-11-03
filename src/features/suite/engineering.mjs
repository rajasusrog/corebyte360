import {productFacts} from '../../discovery.mjs';
export const buildSlots=[['cpu','Processor','Processors'],['board','Motherboard','Motherboards'],['gpu','Graphics card','Graphics Cards'],['ram','Memory','Memory'],['storage','Storage','Storage'],['psu','Power supply','Power Supplies'],['chassis','Case','PC Cases'],['cooling','Cooling','Cooling']];
const text=p=>Object.entries(p?.details||{}).map(([k,v])=>k+': '+v).join('\n');
const number=(value,re)=>{const m=String(value||'').match(re);return m?Number(m[1]):null;};
export function engineeringFacts(p){
 if(!p)return {};const d=p.details||{},f=productFacts(p),lookup=re=>Object.entries(d).filter(([k])=>re.test(k)).map(([,v])=>v).join(' ');
 const value={...f};
 if(p.category==='Motherboards'){
  const model=p.name;
  if(/\b(?:A620|B650E?|X670E?|B840|B850|X870E?)\b/i.test(model)){
   value.Socket??='AM5';value['Memory type']??='DDR5';
  }else if(/\b(?:A320|B350|X370|B450|X470|A520|B550|X570)\b/i.test(model)){
   value.Socket??='AM4';value['Memory type']??='DDR4';
  }
 }
 const boardForm=lookup(/^(form factor|motherboard form factor)$/i)||p.name;
 const form=boardForm.match(/\b(mini[- ]?itx|micro[- ]?atx|m[- ]?atx|e[- ]?atx|atx)\b/i);
 if(form)value.Form=form[0].toUpperCase().replace(/[- ]/g,'').replace('MICROATX','MATX');
 value.GpuLength=number(lookup(/^(card length|length|gpu length)$/i),/(\d+(?:\.\d+)?)\s*(?:mm)?/i);
 value.GpuClearance=number(lookup(/(?:vga|gpu|graphics card).*(?:length|clearance|support)|(?:maximum|max).*graphics/i),/(\d+(?:\.\d+)?)\s*mm/i);
 value.CoolerHeight=number(lookup(/^(height|cooler height|heatsink height)$/i),/(\d+(?:\.\d+)?)\s*(?:mm)?/i);
 value.CoolerClearance=number(lookup(/cpu cooler.*(?:height|clearance)|max.*cooler.*height/i),/(\d+(?:\.\d+)?)\s*mm/i);
 value.RecommendedPsu=number(lookup(/recommended.*(?:psu|power)|system.*power.*supply|minimum.*psu/i),/(\d{3,4})\s*(?:W|watts)?/i);
 value.CapacityGb=number(lookup(/^(capacity|total capacity|memory size)$/i)||p.name,/(\d+(?:\.\d+)?)\s*GB/i);
 value.PsuWatts=number(f.Power||lookup(/^(wattage|total power|output power|power)$/i)||p.name,/(\d{3,4})\s*(?:W|watts)/i);
 return value;
}
export function inspectBuild(selection,catalogue){
 const p=Object.fromEntries(buildSlots.map(([key])=>[key,catalogue.find(p=>p.id===selection[key])]));const checks=[];
 const add=(name,status,detail)=>checks.push({name,status,detail});
 const cpu=engineeringFacts(p.cpu),board=engineeringFacts(p.board),ram=engineeringFacts(p.ram),gpu=engineeringFacts(p.gpu),psu=engineeringFacts(p.psu),chassis=engineeringFacts(p.chassis),cooler=engineeringFacts(p.cooling);
 const same=(name,a,b)=>{if(!a||!b)add(name,'unknown','Choose both components with a listed specification.');else add(name,String(a).toUpperCase().replace(/\s/g,'')===String(b).toUpperCase().replace(/\s/g,'')?'pass':'conflict',`${a} / ${b}`);};
 same('CPU socket',cpu.Socket,board.Socket);same('Memory generation',ram['Memory type'],board['Memory type']);
 if(p.ram&&/sodimm|laptop memory|laptop ram/i.test(p.ram.name))add('Memory form factor','conflict','Laptop SO-DIMM memory needs a matching board.');
 const support=text(p.chassis).match(/(?:motherboard|mainboard)\s*(?:support|compatibility|type)?\s*:\s*([^\n]+)/i)?.[1];
 if(board.Form&&support){const forms=[...support.matchAll(/\b(mini[- ]?itx|micro[- ]?atx|m[- ]?atx|e[- ]?atx|atx)\b/gi)].map(m=>m[0].toUpperCase().replace(/[- ]/g,'').replace('MICROATX','MATX'));add('Motherboard / case',forms.includes(board.Form)?'pass':'conflict',`${board.Form}; case lists ${support}`);}else add('Motherboard / case','unknown','Confirm the case supports the exact motherboard form factor.');
 if(p.gpu&&gpu.GpuLength&&chassis.GpuClearance)add('GPU clearance',gpu.GpuLength<=chassis.GpuClearance?'pass':'conflict',`${gpu.GpuLength}mm GPU / ${chassis.GpuClearance}mm case limit. Radiators may reduce clearance.`);else add('GPU clearance','unknown','Confirm GPU dimensions and clearance with installed fans/radiators.');
 if(p.cooling&&cooler.CoolerHeight&&chassis.CoolerClearance&&!/liquid|aio|water/i.test(p.cooling.name))add('Cooler clearance',cooler.CoolerHeight<=chassis.CoolerClearance?'pass':'conflict',`${cooler.CoolerHeight}mm cooler / ${chassis.CoolerClearance}mm case limit.`);else add('Cooler clearance','unknown','Confirm cooler height or radiator mounting, socket kit and RAM clearance.');
 if(gpu.RecommendedPsu&&psu.PsuWatts)add('GPU PSU recommendation',psu.PsuWatts>=gpu.RecommendedPsu?'pass':'conflict',`${psu.PsuWatts}W PSU / GPU lists ${gpu.RecommendedPsu}W recommendation. Total system demand still needs review.`);else add('Power supply capacity','unknown','Confirm full-system demand, transient loads and PSU headroom.');
 add('BIOS support','unknown','Check the motherboard CPU-support list and installed BIOS version.');
 add('Power connectors','unknown','Confirm the exact GPU connectors, cable count and PSU cable compatibility.');
 return {checks,conflicts:checks.filter(c=>c.status==='conflict'),unknown:checks.filter(c=>c.status==='unknown'),parts:p};
}
export function matchingBenchmarks(rows,filters){return rows.filter(r=>r.cpu_id===filters.cpu&&r.gpu_id===filters.gpu&&r.resolution===filters.resolution&&r.preset===filters.preset&&r.game===filters.game&&r.ram_gb===filters.ramGb&&(!filters.measuredOnly||r.evidence_kind==='measured'));}
export function bottleneckGuidance(result,target=60){
 if(!result)return {title:'No matching test yet',detail:'There is no verified test for this exact configuration and scenario. We do not invent FPS or a universal bottleneck percentage.',confidence:'No performance estimate'};
 const cpu=Number(result.cpu_frame_ms),gpu=Number(result.gpu_frame_ms);let title='Frame-time evidence is incomplete';
 if(cpu>0&&gpu>0)title=cpu>gpu*1.15?'More CPU-side frame time in this test':gpu>cpu*1.15?'More GPU-side frame time in this test':'Similar CPU and GPU frame times in this test';
 return {title,detail:`${result.average_fps} average FPS / ${result.low_fps} 1% low. ${Number(result.low_fps)>=target?'Both reported metrics meet':'At least one reported metric is below'} your ${target} FPS target. Frame caps, game version, drivers, settings and test conditions affect the result.`,confidence:result.evidence_kind==='measured'?'Measured configuration evidence':'Estimate — not a measured guarantee'};
}
export const workloadProfiles={gaming:{label:'Gaming',ram:16,description:'Plan around your games, display resolution and target frame rate. GPU and CPU requirements vary by title.'},creator:{label:'Video & creation',ram:32,description:'A starting memory budget for larger creative projects. Confirm codecs, footage, GPU acceleration and application requirements.'},workstation:{label:'CAD & workstation',ram:32,description:'Confirm application certification, project size, GPU requirements and memory needs with your software vendor.'},office:{label:'Business & development',ram:16,description:'Plan around your applications, virtual machines and displays. Integrated graphics must be confirmed if no GPU is selected.'}};
export function planBudget(catalogue,budget,workload='gaming'){
 if(!Number.isFinite(budget)||budget<10000||budget>10000000||!workloadProfiles[workload])throw Error('Choose a valid parts budget and workload.');
 const slots=buildSlots.filter(([key])=>key!=='gpu'||workload!=='office');
 const candidates=Object.fromEntries(slots.map(([key,,category])=>[key,catalogue
  .filter(p=>p.category===category&&p.price>0&&p.price<=budget&&!/open.box|sodimm|laptop memory|laptop ram/i.test(p.name))
  .filter(p=>key!=='psu'||(engineeringFacts(p).PsuWatts||0)>=(workload==='office'?400:650)&&!/cable|adapter|extension/i.test(p.name))
  .filter(p=>key!=='chassis'||/\b(?:case|cabinet|chassis|tower)\b/i.test(p.name)&&!/\b(?:fan|filter|bracket)\b/i.test(p.name))
  .filter(p=>key!=='storage'||/\b(?:[1-9]\d*\s?TB|(?:480|500|512|960)\s?GB)\b/i.test(p.name))
  .filter(p=>key!=='cooling'||/\b(?:cpu cooler|air cooler|liquid cooler|aio|heatsink)\b/i.test(p.name)&&!/\b(?:cabinet|tower case|pc case)\b/i.test(p.name))
  .sort((a,b)=>a.price-b.price||a.id.localeCompare(b.id))]));
 const facts=new Map(catalogue.map(p=>[p.id,engineeringFacts(p)]));
 const byId=new Map(catalogue.map(p=>[p.id,p]));
 const socket=id=>facts.get(id)?.Socket?.replace(/\s/g,'').toUpperCase();
 const memory=id=>facts.get(id)?.['Memory type']?.toUpperCase();
 const total=selection=>Object.values(selection).reduce((sum,id)=>sum+byId.get(id).price,0);
 const compatible=(key,part,selection)=>{
  if(key==='chassis'&&facts.get(selection.board)?.Form==='ATX'&&/mini tower|micro atx|mini itx/i.test(part.name))return false;
  if(key==='cooling'&&/low profile/i.test(part.name)&&workload!=='office')return false;
  if(key==='board'&&(!socket(selection.cpu)||socket(part.id)!==socket(selection.cpu)))return false;
  if(key==='ram'&&(!memory(selection.board)||memory(part.id)!==memory(selection.board)||(facts.get(part.id)?.CapacityGb||0)<workloadProfiles[workload].ram))return false;
  return !inspectBuild({...selection,[key]:part.id},catalogue).conflicts.length;
 };
 let selection={};
 for(const cpu of candidates.cpu){
  if(!socket(cpu.id))continue;
  const trial={cpu:cpu.id};
  for(const [key] of slots.slice(1)){
   const part=candidates[key].find(p=>p.price+total(trial)<=budget&&compatible(key,p,trial));
   if(!part)break;
   trial[key]=part.id;
  }
  if(Object.keys(trial).length===slots.length&&(!selection.cpu||total(trial)<total(selection)))selection=trial;
 }
 if(!selection.cpu)return {selection,total:0,warnings:['No complete build fits this budget using the available catalogue and compatibility data.'],inspection:inspectBuild(selection,catalogue)};
 const priority=workload==='gaming'?['gpu','cpu']:['cpu','gpu'];
 for(const key of priority){
  if(!selection[key])continue;
  const current=byId.get(selection[key]);
  const headroom=budget-total(selection);
  const allowance=headroom*(key===priority[0]&&selection[priority[1]]?0.7:1);
  const upgrade=candidates[key].findLast(p=>p.price>current.price&&p.price-current.price<=allowance&&
   (key!=='cpu'||socket(p.id)===socket(selection.board))&&compatible(key,p,selection));
  if(upgrade)selection[key]=upgrade.id;
 }
 return {selection,total:total(selection),warnings:[],inspection:inspectBuild(selection,catalogue)};
}

export function upgradeCandidates(catalogue,selection,slot,budget){const category=buildSlots.find(([key])=>key===slot)?.[2];return catalogue.filter(p=>p.category===category&&p.id!==selection[slot]&&p.price>0&&p.price<=budget).map(p=>({product:p,inspection:inspectBuild({...selection,[slot]:p.id},catalogue)})).filter(x=>!x.inspection.conflicts.length).sort((a,b)=>a.product.price-b.product.price).slice(0,12);}
export function safeSelection(value,catalogue){if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid configuration');const entries=Object.entries(value);if(entries.length>8)throw Error('Too many components');for(const [key,id] of entries){const slot=buildSlots.find(([k])=>k===key);if(!slot||typeof id!=='string'||!catalogue.some(p=>p.id===id&&p.category===slot[2]))throw Error('Unknown or mismatched component');}return Object.fromEntries(entries);}
