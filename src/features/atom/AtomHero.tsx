import {useEffect,useRef,useState} from 'react';
import {ArrowDown,ArrowUpRight,Search} from 'lucide-react';
import {products} from '../../data';
import './atom.css';

const chapters=[
 ['THE MACHINE AWAKENS','Engineer your\nnext machine.','Every great machine begins with the right components.'],
 ['EVERY PART HAS A PURPOSE','Performance.\nTaken apart.','From the enclosure to the smallest connection. Explore what goes inside.'],
 ['THE FOUNDATION','Everything\nconnects here.','The motherboard brings your processor, memory and expansion together.'],
 ['THE PERFORMANCE CORE','Process. Render.\nAccelerate.','Find the graphics and processing hardware for the way you work and play.'],
 ['THE COMPLETE ARCHITECTURE','Your next build.\nPiece by piece.','Explore each category. Compare the listed details. Choose your own components.'],
 ['YOUR MACHINE. YOUR RULES.','Bring it\nall together.','Start with the right parts. Turn your shortlist into your next PC.'],
];
export const atomCategories=['Processors','Graphics Cards','Motherboards','Memory','Storage','Power Supplies','Cooling','PC Cases'];
type Props={browse:(category:string,q?:string)=>void;go:(page:string)=>void;query:string;setQuery:(query:string)=>void};
export default function AtomHero({browse,go,query,setQuery}:Props){
 const section=useRef<HTMLElement>(null),host=useRef<HTMLDivElement>(null),range=useRef<HTMLInputElement>(null),hotspot=useRef<HTMLButtonElement>(null);
 const controller=useRef<{seek:(progress:number)=>void;dispose:()=>void}|null>(null);
 const [state,setState]=useState<'poster'|'loading'|'ready'|'fallback'>('poster'),[chapter,setChapter]=useState(0);
 const browseRef=useRef(browse);browseRef.current=browse;
 useEffect(()=>{
  let cancelled=false,started=false,revision=0;const media=matchMedia('(min-width:1000px) and (prefers-reduced-motion:no-preference)');
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))start();},{rootMargin:'250px'});
  async function start(){
   if(started||!media.matches||cancelled||!host.current||!section.current)return;started=true;const currentRevision=revision;setState('loading');
   try{
    const {mountAtom}=await import('./atomScene');if(cancelled||currentRevision!==revision)return;
    const result=await mountAtom({host:host.current!,section:section.current!,hotspot:hotspot.current!,onChapter:setChapter,onProgress:p=>{if(range.current)range.current.value=String(Math.round(p*100));},onReady:()=>{if(!cancelled&&currentRevision===revision)setState('ready');},onError:()=>{if(!cancelled&&currentRevision===revision)setState('fallback');},browse:c=>browseRef.current(c)});
    if(cancelled||currentRevision!==revision)result.dispose();else controller.current=result;
   }catch{if(!cancelled&&currentRevision===revision)setState('fallback');}
  }
  function change(){revision++;controller.current?.dispose();controller.current=null;started=false;setState('poster');setChapter(0);start();}
  media.addEventListener('change',change);observer.observe(section.current!);
  return()=>{cancelled=true;observer.disconnect();media.removeEventListener('change',change);controller.current?.dispose();controller.current=null;};
 },[]);
 const skip=()=>{const target=document.getElementById('atom-shop-start');target?.scrollIntoView({behavior:'auto',block:'start'});target?.focus({preventScroll:true});};
 return <><section ref={section} className={'atom-story '+(state==='ready'?'atom-interactive':'')} data-scene-state={state} aria-label="Project ATOM — the anatomy of performance">
  <div className="atom-sticky">
   <div className="atom-lab-grid" aria-hidden="true"/>
   <div className="atom-visual"><img className={'atom-poster '+(state==='ready'?'atom-poster-hidden':'')} src="/models/atom/poster.jpg" alt="Original Corebyte360 concept PC with a glass side panel and cyan-lit cooling fans" fetchPriority="high"/><div ref={host} className="atom-canvas" aria-hidden="true"/><button ref={hotspot} className="atom-hotspot" tabIndex={-1} style={{display:'none'}} onClick={()=>browse(hotspot.current?.dataset.category||'All products')}/></div>
   <div className="atom-topline"><span>PROJECT ATOM <i/> THE ANATOMY OF PERFORMANCE</span><button onClick={skip}>Skip to shopping <ArrowDown size={13}/></button></div>
   <div className="atom-copy"><div className="atom-chapter-label"><span>{String(chapter+1).padStart(2,'0')}</span> / {chapters[chapter][0]}</div><h1>{chapters[chapter][1]}</h1><p>{chapters[chapter][2]}</p><div className="atom-actions"><button className="btn primary" onClick={()=>browse('All products')}>Explore components <ArrowUpRight size={17}/></button><button className="btn outline" onClick={()=>go('builder')}>Build your PC <ArrowUpRight size={16}/></button></div><form className="atom-search" onSubmit={e=>{e.preventDefault();browse('All products',query);}}><Search size={16}/><input aria-label="Search the store" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search models, components, laptops…"/><button type="submit" aria-label="Search catalogue"><ArrowUpRight size={18}/></button></form></div>
   <div className="atom-bottom"><div><span className="atom-live-dot"/> {state==='ready'?'SCROLL TO EXPLORE THE ARCHITECTURE':state==='loading'?'PREPARING THE 3D EXPERIENCE':'TECHNOLOGY FOR WORK, GAMING & CREATION'}<small>Original concept model · explore real products below</small></div>{state==='ready'&&<div className="atom-controls"><label htmlFor="atom-progress">ASSEMBLY EXPLORER</label><input ref={range} id="atom-progress" type="range" min="0" max="100" defaultValue="0" aria-label="Explore PC assembly" onChange={e=>controller.current?.seek(Number(e.target.value)/100)}/></div>}</div>
  </div>
 </section><div id="atom-shop-start" className="atom-category-dock" tabIndex={-1}><div><span>EXPLORE THE COMPONENTS</span><small>{products.length} products across the store</small></div><div>{atomCategories.map(c=><button key={c} onClick={()=>browse(c)}>{c}<ArrowUpRight size={12}/></button>)}</div></div></>;
}
