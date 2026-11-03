import AddressBook, {type SavedAddress} from '../customer/AddressBook';
import {useState} from 'react';
import {money, products, type CartLine} from '../../data';
import {useCustomer} from '../customer/CustomerProvider';
import RazorpayTest from './RazorpayTest';

export default function CheckoutReadiness({items, onQuote}:{items:CartLine[];onQuote:(notes:string)=>void}){
 const customer=useCustomer();
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 const [zone,setZone]=useState('');
 const [address,setAddress]=useState<SavedAddress|null>(null);
 const [estimate,setEstimate]=useState<{key:string;fee:number|null}|null>(null);
 const lines=items.flatMap(line=>{
  const product=products.find(item=>item.id===line.id);
  return product?[{...line,product}]:[];
 });
 const subtotal=lines.reduce((total,line)=>total+line.qty*line.product.price,0);
 const key=JSON.stringify([zone,address?.id,items]);
 const fee=zone==='pickup'?0:estimate?.key===key?estimate.fee:null;
 const shippingLabel=zone==='pickup'?'Pickup in Vaniyambadi':zone==='tamil_nadu'?'Tamil Nadu delivery':'Rest of India delivery';
 async function check(){
  if(!customer.client||!customer.user||busy||((!zone||(zone!=='pickup'&&!address))))return;
  setBusy(true);
  try{
   const {data,error}=await customer.client.functions.invoke('store-preflight',{body:{zone,items:lines.map(({id,qty})=>({id,qty}))}});
   if(!error)setEstimate({key,fee:data.delivery?.fee ?? null});
   setMessage(error?'We could not check your cart. Please try again.':data.message);
  }catch{
   setMessage('We could not check your cart. Please try again.');
  }finally{setBusy(false);}
 }
 return <main className="section suite-page">
  <div className="eyebrow">COREBYTE360 / CHECKOUT</div>
  <h1>Checkout</h1>
  {!lines.length?<section className="panel"><h2>Your cart is empty</h2><a className="btn primary" href="#shop">Continue shopping</a></section>:<>
   <section className="panel">
    <h2>Order summary</h2>
    {lines.map(({id,qty,product})=><div key={id} className="cart-line">
     <div><b>{product.name}</b><small>Quantity {qty}</small></div>
     <strong>{product.price?money(product.price*qty):'Price on request'}</strong>
    </div>)}
    <div className="cart-summary"><span className="total">Estimated subtotal <strong>{subtotal?money(subtotal):'On request'}</strong></span></div>
    <label className="facet-filter">Pickup or delivery
     <select value={zone} disabled={busy} onChange={event=>{setZone(event.target.value);setMessage('');}}>
      <option value="">Choose pickup or delivery</option>
      <option value="pickup">Free pickup in Vaniyambadi</option>
      <option value="tamil_nadu">Deliver within Tamil Nadu</option>
      <option value="rest_of_india">Deliver elsewhere in India</option>
     </select>
    </label>
    <div className="cart-summary">
     <span>Delivery <strong>{fee===null?'To confirm':money(fee)}</strong></span>
     {fee!==null&&lines.every(line=>line.product.price>0)&&<span className="total">Estimated total <strong>{money(subtotal+fee)}</strong></span>}
    </div>
    <p>Delivery estimates use packed weight and dimensions. Final prices and availability are confirmed before payment.</p>
    {customer.user?<button className="btn outline" disabled={busy||(zone!=='pickup'&&!address)} onClick={check}>{busy?'Checking…':'Check price, availability and delivery'}</button>:<a className="btn outline" href="#account">Sign in to check availability</a>}
    {message&&<p className="suite-notice" role="status">{message}</p>}
   </section>
   {zone!=='pickup'&&<AddressBook key={customer.user?.id||'guest'} onSelect={value=>{setAddress(value);setMessage('');if(value)setZone(/^tamil\s*nadu$/i.test(value.state.trim())?'tamil_nadu':'rest_of_india');}}/>}
   <section className="panel">
    <h2>Payment</h2>
    <p>Online payment is currently unavailable. You can request confirmation of your order total and delivery.</p>
    <button className="btn primary" disabled={zone!=='pickup'&&!address} onClick={()=>onQuote(shippingLabel+(fee===null?' · Delivery charge to confirm':' · Estimated delivery '+money(fee))+(zone!=='pickup'&&address?'\nDeliver to '+[address.recipient,address.phone,address.street,address.city,address.state,address.pin].join(', '):''))}>Request order confirmation</button>
   </section>
  </>}
  <RazorpayTest/>
 </main>;
}
