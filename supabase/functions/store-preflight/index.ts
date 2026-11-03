import {createClient} from 'npm:@supabase/supabase-js@2.118.0';
import {deliveryEstimate} from '../_shared/delivery-rates.mjs';
import {normaliseCart} from '../_shared/provider-contracts.mjs';

const origins = new Set([
 'https://corebyte360.unikorn360.com',
 'https://corebyte-commerce-raj-1101.raj18012025.chatgpt.site',
 'http://127.0.0.1:4176',
]);

Deno.serve(async (req: Request) => {
 const origin = req.headers.get('Origin');
 const headers = {
  ...(origin && origins.has(origin) ? {'Access-Control-Allow-Origin': origin} : {}),
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
  Vary: 'Origin',
 };
 const reply = (status: number, value: unknown) => Response.json(value, {status, headers});
 if (origin && !origins.has(origin)) return reply(403, {error: 'Origin not allowed.'});
 if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers});
 if (req.method !== 'POST') return reply(405, {error: 'Method not allowed.'});

 const token = req.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
 if (!token) return reply(401, {error: 'Sign in first.'});
 const url = Deno.env.get('SUPABASE_URL'), anon = Deno.env.get('SUPABASE_ANON_KEY');
 if (!url || !anon) return reply(503, {error: 'Store service is unavailable.'});
 const client = createClient(url, anon, {
  global: {headers: {Authorization: 'Bearer ' + token}},
  auth: {persistSession: false, autoRefreshToken: false},
 });
 const {data, error} = await client.auth.getUser(token);
 if (error || !data.user) return reply(401, {error: 'Sign in first.'});

 let items, zone;
 try {
  const body = await req.text();
  if (body.length > 20000) return reply(413, {error: 'Request too large.'});
  const input = JSON.parse(body);
  items = normaliseCart(input.items);
  zone = input.zone;
  if (zone !== undefined && !['pickup','tamil_nadu','rest_of_india'].includes(zone)) return reply(400, {error: 'Choose a valid delivery option.'});
 } catch {
  return reply(400, {error: 'Use valid product IDs and whole-number quantities.'});
 }

 const result = await client.from('catalogue_overrides')
  .select('product_id,selling_price,quantity,price_confirmed,stock_confirmed')
  .eq('published', true).in('product_id', items.map(item => item.id));
 if (result.error) return reply(503, {error: 'The catalogue check is temporarily unavailable.'});
 const listed = new Map(result.data.map(row => [row.product_id, row]));
 const checks = items.map(({id, qty}) => {
  const row = listed.get(id);
  return {
   id, qty,
   priceConfirmed: !!row?.price_confirmed && Number(row.selling_price) > 0,
   quantityConfirmed: !!row?.stock_confirmed && Number(row.quantity) >= qty,
  };
 });
 let profiles = {};
 try { profiles = JSON.parse(Deno.env.get('STORE_PARCEL_PROFILES') || '{}') || {}; } catch { /* Missing profiles require a manual delivery quote. */ }
 const delivery = deliveryEstimate(items, zone, profiles);
 const confirmed = checks.filter(item => item.priceConfirmed && item.quantityConfirmed).length;
 return reply(200, {
  ready: false, mode: 'quotation_only', items: checks, delivery,
  message: confirmed + ' of ' + checks.length + ' cart lines have a published selling price and enough confirmed stock. Request a quote for the final price and delivery.',
 });
});
