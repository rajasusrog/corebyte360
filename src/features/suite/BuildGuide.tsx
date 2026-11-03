import {useState} from 'react';
import {money,products} from '../../data';
import {useCustomer} from '../customer/CustomerProvider';
import {planBudget} from './engineering.mjs';

export default function BuildGuide({floating=false}:{floating?:boolean}){
 const [open,setOpen]=useState(false);
 const {client,user}=useCustomer();
 const [message,setMessage]=useState('');
 const [answer,setAnswer]=useState('');
 const [general,setGeneral]=useState(true);
 const historyKey=user?'corebyte360-chat:'+user.id:null;
 const [threads,setThreads]=useState<Record<string,{role:string;text:string}[]>>({});
 let history:{role:string;text:string}[]=[];
 if(historyKey){
  try{history=threads[historyKey]??JSON.parse(localStorage.getItem(historyKey)||'[]');}catch{}
 }
 function saveHistory(turns:{role:string;text:string}[]){
  if(!historyKey)return;
  setThreads(current=>({...current,[historyKey]:turns}));
  try{localStorage.setItem(historyKey,JSON.stringify(turns));}catch{}
 }
 const [plans,setPlans]=useState<ReturnType<typeof planBudget>[]>([]);
 const [busy,setBusy]=useState(false);
 const Container=floating?'aside':'main';
 return <>{floating&&<button className="btn primary guide-launcher" aria-expanded={open} aria-controls="guide-panel" onClick={()=>setOpen(!open)}>{open?'Close chat':'Chat with BuildGuide360'}</button>}<Container hidden={floating&&!open} id={floating?'guide-panel':undefined} aria-label="BuildGuide360 chat" className={floating?'guide-popup':'section suite-page'}><h1>BuildGuide360</h1>{!floating&&<div className="suite-actions"><button className="btn outline" aria-pressed={general} onClick={()=>{setGeneral(true);setAnswer('');setPlans([]);}} disabled={busy}>General chat</button><button className="btn outline" aria-pressed={!general} onClick={()=>{setGeneral(false);setAnswer('');}} disabled={busy}>Plan a build</button></div>}<p>Hi! I’m your Corebyte360 PC advisor. What will you use your PC for, and what’s your budget?</p>
 {!user?<a className="btn primary" href="#account">Sign in to ask BuildGuide360</a>:<form className="panel" onSubmit={async event=>{
  event.preventDefault();if(!client||busy||!message.trim())return;
  setBusy(true);setPlans([]);setAnswer('');
  const pending=[...history,{role:'user',text:message}];
  if(general){saveHistory(pending);setMessage('');}
  try{
   const {data,error}=await client.functions.invoke('buildguide360',{body:{message,mode:general?'chat':'build',history:general?history.slice(-8).filter((turn,index,turns)=>index>0||turn.role==='user'):[]}});
   if(error)throw Error();
   if(general){saveHistory([...pending,{role:'model',text:data.reply}]);}else setAnswer(data.reply);
   if(!general&&data.budget>=10000&&data.budget<=10000000){
    const workload=['gaming','creator','workstation','office'].includes(data.workload)?data.workload:'gaming';
    const catalogue=products.filter(p=>!p.stockConfirmed||(p.availableQuantity??0)>0);
    setPlans([planBudget(catalogue,data.budget,workload),planBudget(catalogue,Math.max(10000,Math.floor(data.budget*.8)),workload),planBudget(catalogue,Math.min(10000000,Math.ceil(data.budget*1.2)),workload)]);
   }
  }catch{setAnswer('BuildGuide360 is temporarily unavailable. Please try again.');}
  finally{setBusy(false);}
 }}><label>Ask BuildGuide360<textarea required maxLength={1600} value={message} onChange={e=>setMessage(e.target.value)}/></label>
 <button className="btn primary" disabled={busy}>{busy?'Thinking…':'Send'}</button></form>}
 {!floating&&<nav className="suite-actions" aria-label="Planning tools"><a href="#budget-planner">Build within a budget</a> · <a href="#upgrades">Upgrade my PC</a> · <a href="#build-compare">Compare builds</a></nav>}
 {general&&history.length>0&&<section className="panel" aria-label="Chat conversation">{history.map((turn,index)=><p key={index}><strong>{turn.role==='user'?'You':'BuildGuide360'}</strong><br/>{turn.text}</p>)}</section>}
 {answer&&<p role="status">{answer}</p>}
 {plans.map((plan,i)=><section className="panel" key={i}><h2>{['Budget build','Lower-cost option','Higher-budget option'][i]}</h2>
 {Object.values(plan.selection).map(id=>{const p=products.find(product=>product.id===id);return p&&<p key={p.id}>{p.name} · {money(p.price)}</p>;})}
 <strong>Listed total {money(plan.total)}</strong>
 {plan.warnings.map((warning:string)=><p key={warning}>{warning}</p>)}
 {plan.inspection.conflicts.map((issue:{name:string})=><p key={issue.name}>Compatibility conflict: {issue.name}</p>)}
 <p>Check remaining specifications in the builder. No benchmark is attached to this recommendation.</p>
 <a href="#builder">Open PC Builder</a></section>)}
 </Container></>;
}
