import {useEffect,useState} from 'react';
import {useCustomer} from './CustomerProvider';

const fields=[
 ['phone','Mobile number','tel'],['recipient','Delivery recipient','text'],
 ['deliveryPhone','Delivery phone','tel'],['address','House number, street and locality','text'],
 ['city','City','text'],['state','State','text'],['pin','PIN code','text'],
 ['business','Legal business name','text'],['gstin','GSTIN','text'],
 ['billingAddress','Registered billing address','text'],['billingContact','Billing contact name','text'],
 ['billingPhone','Billing phone','tel'],['billingEmail','Billing email','email'],
];

export default function CustomerDetails(){
 const {client,user}=useCustomer();
 const id=user?.id;
 const [details,setDetails]=useState<Record<string,string>>({});
 const [ready,setReady]=useState(false);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 useEffect(()=>{
  let active=true;
  if(!client||!id)return;
  void client.from('customer_checkout_details').select('details').eq('user_id',id).maybeSingle().then(({data,error})=>{
   if(!active)return;
   if(error){setMessage('Could not load your details. Reload to try again.');return;}
   setDetails(data?.details??{});setReady(true);
  });
  return()=>{active=false;};
 },[client,id]);
 return <form className="panel" onSubmit={async event=>{
  event.preventDefault();
  if(!client||!id||!ready||busy)return;
  setBusy(true);
  try{
   const values=Object.fromEntries(fields.map(([key])=>[key,(details[key]||'').trim()]));
   values.gstin=values.gstin.toUpperCase();
   if(values.gstin&&(!values.business||!values.billingAddress||!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(values.gstin))){
    setMessage('Enter a valid GSTIN, legal business name and registered billing address.');return;
   }
   if(values.pin&&!/^[1-9][0-9]{5}$/.test(values.pin)){setMessage('Enter a valid six-digit PIN code.');return;}
   const {error}=await client.from('customer_checkout_details').upsert({user_id:id,details:values});
   setMessage(error?'Could not save your details. Try again.':'Contact, delivery and billing details saved.');
  }catch{setMessage('Could not save your details. Try again.');}
  finally{setBusy(false);}
 }}>
  <h2>Contact, delivery and billing</h2>
  <p>Save your contact details and an address. Business billing fields are optional.</p>
  <div className="form-grid">{fields.map(([key,label,type])=><label key={key}>{label}
   <input type={type} value={details[key]||''} maxLength={key==='gstin'?15:key==='pin'?6:250} disabled={!ready||busy}
    onChange={event=>setDetails({...details,[key]:event.target.value})}/>
  </label>)}</div>
  <button className="btn primary" disabled={!ready||busy}>{busy?'Saving…':'Save details'}</button>
  {message&&<p role="status">{message}</p>}
 </form>;
}
