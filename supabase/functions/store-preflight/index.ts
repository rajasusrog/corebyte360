import {createClient} from 'npm:@supabase/supabase-js@2.118.0';
import {normaliseCart,launchReadiness} from '../_shared/provider-contracts.mjs';
const allowedOrigin='https://corebyte-commerce-raj-1101.raj18012025.chatgpt.site';
const cors={'Access-Control-Allow-Origin':allowedOrigin,'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin'};
const reply=(status:number,value:unknown)=>Response.json(value,{status,headers:cors});
Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});if(req.method!=='POST')return reply(405,{error:'Method not allowed'});
 const origin=req.headers.get('Origin');if(origin&&origin!==allowedOrigin)return reply(403,{error:'Origin not allowed'});
 const url=Deno.env.get('SUPABASE_URL'),anon=Deno.env.get('SUPABASE_ANON_KEY');if(!url||!anon)return reply(503,{error:'Store service is unavailable.'});
 const authorization=req.headers.get('Authorization')||'';if(!authorization.startsWith('Bearer '))return reply(401,{error:'Sign in first.'});
 const client=createClient(url,anon,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});const {data,error}=await client.auth.getUser();if(error||!data.user)return reply(401,{error:'Sign in first.'});
 try{const body=await req.text();if(body.length>20000)return reply(413,{error:'Request too large.'});const input=JSON.parse(body||'{}');const items=normaliseCart(input.items);const readiness=launchReadiness({business:null,verifiedVariants:false,paymentConfigured:false,shippingConfigured:false});
  // This deployed endpoint is intentionally read-only. Merchant activation requires
  // a separate reviewed release with signed webhooks, reservations and shipping.
  return reply(200,{...readiness,mode:'quotation_only',items:items.map(i=>({id:i.id,qty:i.qty})),message:'Online checkout is not active. Request a reviewed quotation; no charge, reservation or courier booking has been made.'});
 }catch{return reply(400,{error:'Use valid product IDs and whole-number quantities.'});}
});
