import {useEffect,useState} from 'react';
import {useCustomer} from './CustomerProvider';

export type SavedAddress={id:string;label:string;recipient:string;phone:string;street:string;city:string;state:string;pin:string};
const fields=[['label','Address label'],['recipient','Recipient'],['phone','Delivery phone'],['street','House number, street and locality'],['city','City'],['state','State'],['pin','PIN code']] as const;
const empty={id:'',label:'',recipient:'',phone:'',street:'',city:'',state:'',pin:''};
export default function AddressBook({onSelect}:{onSelect?:(address:SavedAddress|null)=>void}){
 const {client,user}=useCustomer();
 const id=user?.id;
 const [rows,setRows]=useState<SavedAddress[]>([]);
 const [draft,setDraft]=useState(empty);
 const [selected,setSelected]=useState('');
 const [status,setStatus]=useState('');
 const [ready,setReady]=useState(false);
 const [busy,setBusy]=useState(false);
 useEffect(()=>{
  let active=true;
  if(!client||!id)return;
  void client.from('customer_addresses').select('id,label,recipient,phone,street,city,state,pin').eq('user_id',id).order('created_at').then(({data,error})=>{
   if(!active)return;
   if(error){setStatus('Could not load saved addresses.');return;}
   setRows(data||[]);setReady(true);
  });
  return()=>{active=false;};
 },[client,id]);
 if(!id)return <p><a href="#account">Sign in to use a saved delivery address</a></p>;
 async function save(event:React.FormEvent){
  event.preventDefault();
  if(!client||!id||busy||!ready)return;
  const values=Object.fromEntries(fields.map(([key])=>[key,draft[key].trim()]));
  if(Object.values(values).some(value=>!value)||!/^[1-9][0-9]{5}$/.test(values.pin)){setStatus('Fill in every field and enter a valid six-digit PIN code.');return;}
  setBusy(true);
  try{
   const query=draft.id?client.from('customer_addresses').update(values).eq('id',draft.id).eq('user_id',id):client.from('customer_addresses').insert({...values,user_id:id});
   const {data,error}=await query.select('id,label,recipient,phone,street,city,state,pin').single();
   if(error||!data)throw Error();
   setRows(current=>draft.id?current.map(row=>row.id===data.id?data:row):[...current,data]);
   if(onSelect){setSelected(data.id);onSelect(data);}
   setDraft(empty);setStatus('Address saved.');
  }catch{setStatus('Could not save the address. Please try again.');}
  finally{setBusy(false);}
 }
 return <section className="panel">
  <h2>Saved delivery addresses</h2>
  {onSelect?<label>Choose a delivery address<select value={selected} onChange={event=>{
   const value=event.target.value;setSelected(value);onSelect(rows.find(row=>row.id===value)||null);
  }}><option value="">Select an address</option>{rows.map(row=><option key={row.id} value={row.id}>{row.label} · {row.city} {row.pin}</option>)}</select></label>:
   rows.map(row=><div key={row.id} className="cart-line"><div><b>{row.label}</b><p>{row.recipient} · {row.phone}<br/>{row.street}, {row.city}, {row.state} {row.pin}</p></div><button className="btn outline" onClick={()=>setDraft(row)}>Edit</button><button className="btn outline" disabled={busy} onClick={async()=>{
    if(!client)return;
    setBusy(true);
    try{const {error}=await client.from('customer_addresses').delete().eq('id',row.id).eq('user_id',id);if(error)throw Error();
     setRows(current=>current.filter(item=>item.id!==row.id));if(draft.id===row.id)setDraft(empty);setStatus('Address removed.');
    }catch{setStatus('Could not remove the address.');}finally{setBusy(false);}
   }}>Remove</button></div>)}
  <details open={draft.id?true:undefined}><summary>{draft.id?'Edit address':'Add an address'}</summary>
   <form onSubmit={save}><div className="form-grid">{fields.map(([key,label])=><label key={key}>{label}<input required type={key==='phone'?'tel':'text'} maxLength={key==='pin'?6:250} value={draft[key]} disabled={!ready||busy} onChange={event=>setDraft({...draft,[key]:event.target.value})}/></label>)}</div>
   <button className="btn primary" disabled={!ready||busy}>Save address</button>
   {draft.id&&<button type="button" className="btn outline" onClick={()=>setDraft(empty)}>Cancel edit</button>}</form>
  </details>
  {status&&<p role="status">{status}</p>}
 </section>;
}
