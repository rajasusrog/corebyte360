import { createClient } from 'npm:@supabase/supabase-js@2.118.0';
import { createRazorpayOrder, verifyWebhook } from '../_shared/provider-contracts.mjs';

const testAmount = 100;
const origins = new Set(['https://corebyte360.unikorn360.com', 'http://127.0.0.1:4176', 'http://localhost:5173']);

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin');
  const headers = {
    ...(origin && origins.has(origin) ? {'Access-Control-Allow-Origin': origin} : {}),
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };
  const reply = (status: number, data: unknown) => Response.json(data, { status, headers });
  if (origin && !origins.has(origin)) return reply(403, { error: 'Origin not allowed.' });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return reply(405, { error: 'Method not allowed.' });

  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return reply(401, { error: 'Sign in before testing checkout.' });
  const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error } = await client.auth.getUser(token);
  if (error || !user) return reply(401, { error: 'Sign in before testing checkout.' });

  const keyId = Deno.env.get('RAZORPAY_KEY_ID') || '';
  const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET') || '';
  if (!keyId.startsWith('rzp_test_') || !keySecret) return reply(503, { error: 'Razorpay Test Mode is not configured.' });

  let input;
  try {
    const body = await request.text();
    if (body.length > 4096) return reply(413, { error: 'Request too large.' });
    input = JSON.parse(body);
  } catch {
    return reply(400, { error: 'Invalid request body.' });
  }

  try {
    if (input?.action === 'create-order') {
      const order = await createRazorpayOrder({
        orderId: crypto.randomUUID(), total: testAmount / 100, keyId, keySecret,
        notes: { corebyte_test_user: user.id },
      });
      return reply(200, { order_id: order.id, amount: testAmount, currency: 'INR', key_id: keyId });
    }

    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = input || {};
    if (input?.action !== 'verify-payment' || !/^order_[a-zA-Z0-9]+$/.test(orderId) ||
      !/^pay_[a-zA-Z0-9]+$/.test(paymentId) || typeof signature !== 'string') {
      return reply(400, { error: 'Missing or invalid payment fields.' });
    }
    if (!(await verifyWebhook(orderId + '|' + paymentId, signature, keySecret))) {
      return reply(400, { error: 'Payment signature did not match.' });
    }
    const gateway = async (path: string) => {
      const response = await fetch('https://api.razorpay.com/v1/' + path, {
        headers: { Authorization: 'Basic ' + btoa(keyId + ':' + keySecret) },
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error('Razorpay lookup failed.');
      return response.json();
    };
    const [order, payment] = await Promise.all([gateway('orders/' + orderId), gateway('payments/' + paymentId)]);
    if (order.id !== orderId || order.notes?.corebyte_test_user !== user.id ||
        order.amount !== testAmount || order.currency !== 'INR' || payment.id !== paymentId ||
        payment.order_id !== orderId || payment.amount !== order.amount || payment.currency !== order.currency) {
      return reply(400, { error: 'Payment did not match your test order.' });
    }
    return reply(200, { verified: true, captured: payment.status === 'captured' });
  } catch {
    return reply(500, { error: 'Razorpay could not complete the test request. Please try again.' });
  }
});
