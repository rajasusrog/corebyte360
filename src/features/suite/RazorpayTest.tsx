/// <reference types="vite/client" />
import { useState } from 'react';
import { useCustomer } from '../customer/CustomerProvider';

type Payment = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type Razorpay = new (options: {
  key: string; order_id: string; amount: number; currency: string; name: string; description: string;
  handler: (payment: Payment) => void; modal: { ondismiss: () => void };
}) => { open(): void; on(event: string, callback: () => void): void };

async function loadCheckout() {
  const browser = window as Window & { Razorpay?: Razorpay };
  if (!browser.Razorpay) await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => { script.remove(); reject(new Error('Checkout did not load.')); };
    document.head.append(script);
  });
  if (!browser.Razorpay) throw new Error('Checkout did not load.');
  return browser.Razorpay;
}

export default function RazorpayTest() {
  const { client, user } = useCustomer();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const testMode = import.meta.env.VITE_RAZORPAY_TEST_CHECKOUT;
  if (testMode !== 'true' && (testMode === 'false' || location.hostname !== 'corebyte360.unikorn360.com')) return null;

  async function pay() {
    if (!client || !user || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const Razorpay = await loadCheckout();
      const { data: order, error } = await client.functions.invoke('razorpay-test', { body: { action: 'create-order' } });
      if (error || !order?.order_id || !order.key_id?.startsWith('rzp_test_')) throw new Error('Could not start test checkout.');
      let verifying = false;
      const checkout = new Razorpay({
        key: order.key_id, order_id: order.order_id, amount: order.amount, currency: order.currency,
        name: 'Corebyte360', description: 'Test payment only',
        modal: { ondismiss: () => {
          if (verifying) return;
          setBusy(false);
          setMessage('Test checkout closed.');
        } },
        handler: async payment => {
          verifying = true;
          try {
            const { data, error: verificationError } = await client.functions.invoke('razorpay-test', {
              body: { ...payment, action: 'verify-payment' },
            });
            if (verificationError || !data?.verified) throw new Error('Test payment verification failed.');
            setMessage(data.captured ? 'Test payment captured and verified.' : 'Test signature verified. Capture is pending.');
          } catch {
            setMessage('The test payment could not be verified.');
          } finally {
            setBusy(false);
          }
        },
      });
      checkout.on('payment.failed', () => setMessage('Test payment failed. Try again in the Razorpay window.'));
      checkout.open();
    } catch {
      setBusy(false);
      setMessage('Test checkout is unavailable. Check the gateway configuration and try again.');
    }
  }

  return <section className="panel">
    <h2>Razorpay Test Mode</h2>
    <p>Simulate a ₹1 payment. This test does not create a store order.</p>
    {user
      ? <button className="btn primary" disabled={busy} onClick={pay}>{busy ? 'Test checkout in progress…' : 'Pay ₹1 in Test Mode'}</button>
      : <a className="btn outline" href="#account">Sign in to test checkout</a>}
    {message && <p role="status">{message}</p>}
  </section>;
}
