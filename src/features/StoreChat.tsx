import StoreChatHandoff from './StoreChatHandoff';
import {useEffect, useRef, useState, type FormEvent} from 'react';
import config from '../customer-config.json';
import './store-chat.css';

type Turn = { role: 'user' | 'model'; text: string };
const transcriptKey = 'corebyte360-store-chat-v1';

function readTranscript(): Turn[] {
  try {
    const rows: unknown = JSON.parse(localStorage.getItem(transcriptKey) || '[]');
    return Array.isArray(rows) ? rows.filter((row): row is Turn =>
      row && (row.role === 'user' || row.role === 'model') && typeof row.text === 'string'
    ).slice(-40) : [];
  } catch {
    return [];
  }
}

export default function StoreChat() {
  const [handoff, setHandoff] = useState(false);
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState(readTranscript);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [open, turns]);

  function save(next: Turn[]) {
    const recent = next.slice(-40);
    setTurns(recent);
    try {
      localStorage.setItem(transcriptKey, JSON.stringify(recent));
      return true;
    } catch {
      return false;
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = message.trim();
    if (!question || busy) return;
    setBusy(true);
    setStatus('');
    try {
      const response = await fetch(config.url + '/functions/v1/store-chat', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', apikey: config.publishableKey},
        body: JSON.stringify({message: question, history: turns.slice(-8)}),
        signal: AbortSignal.timeout(26000)
      });
      if (response.status === 429) {
        setStatus('Guest chat limit reached or messages were sent too quickly. Try again later.');
        return;
      }
      if (!response.ok) throw new Error('Chat response unavailable');
      const data = await response.json();
      if (typeof data?.reply !== 'string' || !data.reply.trim()) throw new Error('Chat response unavailable');
      const saved = save([...turns, {role: 'user', text: question}, {role: 'model', text: data.reply}]);
      setMessage('');
      if (!saved) setStatus('This browser could not save the conversation for your next visit.');
    } catch {
      setStatus('Chat is unavailable right now. Your question is still here so you can retry.');
    } finally {
      setBusy(false);
    }
  }

  return <aside className="store-chat" aria-label="Corebyte360 shopping chat">
    {open && <section id="store-chat-panel" className="store-chat-panel" aria-label="BuildGuide360">
      <header className="store-chat-heading">
        <strong>BuildGuide360</strong>
        <button type="button" disabled={busy || !turns.length} onClick={() => {
          if (!save([])) setStatus('Saved chat could not be cleared. Clear this site’s browser data to remove it.');
          else setStatus('');
        }}>Clear chat</button>
      </header>
      <div ref={log} className="store-chat-log" role="log">
        <p>Ask about Corebyte360 or its catalogue in English, தமிழ், or Tanglish.</p>
        {turns.map((turn, index) => <article key={index}>
          <strong>{turn.role === 'user' ? 'You' : 'BuildGuide360'}</strong>
          <p>{turn.text}</p>
        </article>)}
      </div>
      <form onSubmit={send}>
        <label htmlFor="store-chat-message">Your message</label>
        <textarea id="store-chat-message" rows={2} maxLength={1600} value={message} onChange={event => setMessage(event.target.value)} disabled={busy}/>
        <button type="submit" className="btn primary" disabled={busy || !message.trim()}>{busy ? 'Sending…' : 'Send'}</button>
      </form>
      <small>Chat history stays in this browser profile. Messages are sent to Gemini to generate answers. Keep personal and payment details out of chat.</small>
      <button type="button" className="btn outline" aria-expanded={handoff} onClick={()=>setHandoff(!handoff)}>Talk to our team</button>
      {handoff && <StoreChatHandoff requirements={turns.filter(turn=>turn.role==='user').slice(-1)[0]?.text||message} summary={turns.filter(turn=>turn.role==='user').slice(-3).map(turn=>turn.text.slice(0,280)).join('\n')}/>}
      {status && <p role="status">{status}</p>}
    </section>}
    <button type="button" className="btn primary" aria-expanded={open} aria-controls={open ? 'store-chat-panel' : undefined} onClick={() => setOpen(!open)}>
      {open ? 'Minimise chat' : 'Ask BuildGuide360'}
    </button>
  </aside>;
}
