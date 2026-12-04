import {useState, type FormEvent} from 'react';
import {useCustomer} from './customer/CustomerProvider';

export default function StoreChatHandoff({requirements, summary}: {requirements:string; summary:string}) {
  const {client,user,signInGoogle} = useCustomer();
  const [busy,setBusy] = useState(false);
  const [result,setResult] = useState('');
  const [error,setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !user || busy || result) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const storageKey = 'corebyte360-handoff-attempt:' + user.id;
      const attempt = localStorage.getItem(storageKey) || crypto.randomUUID();
      localStorage.setItem(storageKey, attempt);
      const {data,error:failure} = await client.rpc('submit_store_chat_enquiry', {
        attempt, customer_name:String(fields.get('name')), email:String(fields.get('email')),
        phone:String(fields.get('phone')), requirements:String(fields.get('requirements')), summary:String(fields.get('summary'))
      });
      if (failure || typeof data !== 'string') throw new Error('Enquiry not confirmed');
      setResult(data);
      localStorage.removeItem(storageKey);
    } catch {
      setError('We could not confirm your enquiry. Retry to check the same submission.');
    } finally {
      setBusy(false);
    }
  }

  if (result) return <p role="status">Enquiry received. Your reference is <strong>{result}</strong>.</p>;
  return <div className="store-chat-handoff">
    <h3>Talk to our team</h3>
    {!user ? <><p>Sign in to send an enquiry to our team.</p>
      <button type="button" className="btn outline" onClick={()=>signInGoogle().catch(()=>setError('Could not start sign-in. Try again.'))}>Sign in with Google</button>
    </> : <form onSubmit={submit}>
      <p>Review what will be shared with the Corebyte360 team.</p>
      <fieldset disabled={busy}>
        <label>Name<input name="name" required maxLength={120} autoComplete="name" defaultValue={user.user_metadata?.full_name || ''}/></label>
        <label>Email<input name="email" type="email" required maxLength={254} autoComplete="email" defaultValue={user.email || ''}/></label>
        <label>Phone (optional)<input name="phone" type="tel" maxLength={30} autoComplete="tel"/></label>
        <label>What do you need?<textarea name="requirements" required maxLength={2000} rows={3} defaultValue={requirements}/></label>
        <label>Chat summary (optional)<textarea name="summary" maxLength={900} rows={3} defaultValue={summary}/></label>
      </fieldset>
      <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Submitting…' : 'Confirm and send enquiry'}</button>
    </form>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
