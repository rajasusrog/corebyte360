import {useState} from 'react';
import {money, products, type CartLine} from '../../data';
import {useCustomer} from '../customer/CustomerProvider';
import RazorpayTest from './RazorpayTest';

export default function CheckoutReadiness({items, onQuote}:{items:CartLine[];onQuote:()=>void}){
 const customer=useCustomer();
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 const lines=items.flatMap(line=>{
  const product=products.find(item=>item.id===line.id);
  return product?[{...line,product}]:[];
 });
 const subtotal=lines.reduce((total,line)=>total+line.qty*line.product.price,0);
 async function check(){
  if(!customer.client||!customer.user||busy)return;
  setBusy(true);
  try{
   const {data,error}=await customer.client.functions.invoke('store-preflight',{body:{items:lines.map(({id,qty})=>({id,qty}))}});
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
    <p>Final prices, stock, and delivery need confirmation before payment.</p>
    {customer.user?<button className="btn outline" disabled={busy} onClick={check}>{busy?'Checking…':'Check price and availability'}</button>:<a className="btn outline" href="#account">Sign in to check availability</a>}
    {message&&<p className="suite-notice" role="status">{message}</p>}
   </section>
   <section className="panel">
    <h2>Payment</h2>
    <p>Online payment is currently unavailable. You can request confirmation of your order total and delivery.</p>
    <button className="btn primary" onClick={onQuote}>Request order confirmation</button>
   </section>
  </>}
  <RazorpayTest/>
 </main>;
}
