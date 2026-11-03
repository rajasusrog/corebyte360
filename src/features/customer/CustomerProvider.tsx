import {createContext,useContext,useEffect,useRef,useState} from 'react';
import type {SupabaseClient,User} from '@supabase/supabase-js';
import {customerClient,customerConfigured,googleEnabled,emailSignInEnabled} from './client';
import {customerCallback} from './config.mjs';
export type SavedBuild={id:string;name:string;when:string;selection:Record<string,string>};
type Enquiry={company:string;gstin:string;notes:string;items:{name:string;qty:number}[]};
type Customer={ready:boolean;configured:boolean;googleEnabled:boolean;emailEnabled:boolean;user:User|null;error:string;wishlist:string[];builds:SavedBuild[];dataReady:boolean;refreshData:()=>void;toggleWishlist:(id:string)=>Promise<void>;saveBuild:(name:string,selection:Record<string,string>)=>Promise<void>;deleteBuild:(id:string)=>Promise<void>;submitEnquiry:(enquiry:Enquiry)=>Promise<string>;signInGoogle:()=>Promise<void>;signInEmail:(email:string)=>Promise<void>;signOut:()=>Promise<void>;client:SupabaseClient|null};
const CustomerContext=createContext<Customer|null>(null);
export function useCustomer(){const context=useContext(CustomerContext);if(!context)throw Error('Customer context unavailable');return context;}
export function CustomerProvider({children}:{children:React.ReactNode}){
 const [client,setClient]=useState<SupabaseClient|null>(null),[ready,setReady]=useState(false),[user,setUser]=useState<User|null>(null),[error,setError]=useState(''),[wishlist,setWishlist]=useState<string[]>([]),[builds,setBuilds]=useState<SavedBuild[]>([]),[dataReady,setDataReady]=useState(false);
 const userRef=useRef<User|null>(null),pending=useRef(new Set<string>()),enquiryAttempt=useRef<{payload:string;key:string}|null>(null);const [refresh,setRefresh]=useState(0);
 userRef.current=user;
 useEffect(()=>{
  let active=true,unsubscribe:(()=>void)|undefined;
  customerClient().then(async c=>{
   if(!active)return;setClient(c);if(!c){setReady(true);return;}
   const {data}=c.auth.onAuthStateChange((_event,session)=>{if(active){setUser(session?.user||null);setReady(true);}});unsubscribe=()=>data.subscription.unsubscribe();
   const {data:session,error:e}=await c.auth.getSession();if(!active)return;
   if(e)setError('We could not restore your sign-in. Please sign in again.');setUser(session.session?.user||null);setReady(true);
  }).catch(()=>{if(active){setReady(true);setError('Account services are temporarily unavailable. Please try again.');}});
  return()=>{active=false;unsubscribe?.();};
 },[]);
 useEffect(()=>{
  let active=true;setWishlist([]);setBuilds([]);setDataReady(false);setError('');pending.current.clear();enquiryAttempt.current=null;
  if(!client||!user){setDataReady(true);return;}
  Promise.all([client.from('customer_wishlist').select('product_id').eq('user_id',user.id),client.from('customer_builds').select('id,name,created_at,selection').eq('user_id',user.id).order('created_at',{ascending:false}).limit(50)]).then(([w,b])=>{
   if(!active)return;if(w.error||b.error){setError('We could not load your saved items. Please refresh your account.');return;}
   setWishlist((w.data||[]).map(x=>x.product_id));setBuilds((b.data||[]).map(x=>({id:x.id,name:x.name,when:x.created_at,selection:x.selection})));setDataReady(true);
  }).catch(()=>{if(active)setError('Your saved items could not be loaded. Please refresh your account.');});return()=>{active=false;};
 },[client,user?.id,refresh]);
 function identity(){if(!client||!user)throw Error('Sign in to save this to your account.');return{client,user};}
 async function toggleWishlist(id:string){const {client:c,user:u}=identity();if(!dataReady)throw Error('Your saved items are still loading. Please try again.');if(pending.current.has(id))return;pending.current.add(id);try{const removing=wishlist.includes(id);const result=removing?await c.from('customer_wishlist').delete().eq('user_id',u.id).eq('product_id',id):await c.from('customer_wishlist').insert({user_id:u.id,product_id:id});if(result.error)throw Error('Could not update your saved products. Please try again.');if(userRef.current?.id===u.id)setWishlist(current=>removing?current.filter(x=>x!==id):[...current,id]);}finally{pending.current.delete(id);}}
 async function saveBuild(name:string,selection:Record<string,string>){const {client:c,user:u}=identity();if(!dataReady)throw Error('Your saved builds are still loading. Please try again.');const selected=Object.fromEntries(Object.entries(selection).filter(([,id])=>id));const {data,error:e}=await c.from('customer_builds').insert({user_id:u.id,name:name.trim()||'My next PC',selection:selected}).select('id,name,created_at,selection').single();if(e)throw Error('Could not save this build. Please try again.');if(userRef.current?.id===u.id)setBuilds(current=>[{id:data.id,name:data.name,when:data.created_at,selection:data.selection},...current]);}
 async function deleteBuild(id:string){const {client:c,user:u}=identity();const {error:e}=await c.from('customer_builds').delete().eq('user_id',u.id).eq('id',id);if(e)throw Error('Could not remove this build. Please try again.');if(userRef.current?.id===u.id)setBuilds(current=>current.filter(b=>b.id!==id));}
 async function submitEnquiry(enquiry:Enquiry){const {client:c,user:u}=identity();const payload=JSON.stringify([u.id,enquiry]);if(enquiryAttempt.current?.payload!==payload)enquiryAttempt.current={payload,key:crypto.randomUUID()};const key=enquiryAttempt.current.key;const {data,error:e}=await c.from('customer_enquiries').insert({user_id:u.id,request_key:key,...enquiry}).select('id').single();if(e?.code==='23505'){const existing=await c.from('customer_enquiries').select('id').eq('user_id',u.id).eq('request_key',key).single();if(existing.error)throw Error('Could not confirm your request. Please refresh your account.');enquiryAttempt.current=null;return existing.data.id as string;}if(e)throw Error('Your request was not confirmed. Retry without changing it to avoid a duplicate.');enquiryAttempt.current=null;return data.id as string;}
 async function signInGoogle(){if(!googleEnabled)throw Error('Google sign-in setup is still in progress.');const c=await customerClient();if(!c)throw Error('Sign-in is not ready yet.');const {error:e}=await c.auth.signInWithOAuth({provider:'google',options:{redirectTo:customerCallback(location.origin),scopes:'openid email profile'}});if(e)throw Error('Could not start Google sign-in. Please try again.');}
 async function signInEmail(email:string){const c=await customerClient();if(!c)throw Error('Sign-in is not ready yet.');const {error:e}=await c.auth.signInWithOtp({email,options:{emailRedirectTo:customerCallback(location.origin)}});if(e)throw Error('Could not send a sign-in link. Please try again later.');}
 async function signOut(){const c=await customerClient();if(!c)return;const {error:e}=await c.auth.signOut({scope:'local'});if(e)throw Error('Could not sign out. Please try again.');setUser(null);setWishlist([]);setBuilds([]);setError('');}
 return <CustomerContext.Provider value={{ready,configured:customerConfigured,googleEnabled,emailEnabled:emailSignInEnabled,user,error,wishlist,builds,dataReady,refreshData:()=>setRefresh(n=>n+1),toggleWishlist,saveBuild,deleteBuild,submitEnquiry,signInGoogle,signInEmail,signOut,client}}>{children}</CustomerContext.Provider>;
}
