import {useEffect,useState} from 'react';
import {useCustomer} from '../customer/CustomerProvider';
import {useSuite} from './SuiteProvider';

const labels={new:'New',assigned:'Assigned',in_progress:'In progress',closed:'Closed'};
const actions={new:'Assign',assigned:'Start work',in_progress:'Close enquiry',closed:''};
type Status=keyof typeof labels;
type Enquiry={id:string;customer_name:string;email:string;phone:string;requirements:string;summary:string;status:Status;assigned_to:string|null};
type Staff={id:string;email:string};

export default function StoreChatInbox(){
  const {client,user}=useCustomer();
  const {staff,checkingStaff}=useSuite();
  const [rows,setRows]=useState<Enquiry[]>([]);
  const [people,setPeople]=useState<Staff[]>([]);
  const [assignments,setAssignments]=useState<Record<string,string>>({});
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('');
  const [revision,setRevision]=useState(0);
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');

  useEffect(()=>{
    if(!client||!staff||!user)return;
    let active=true;
    setLoading(true);
    Promise.all([
      client.from('store_chat_enquiries').select('id,customer_name,email,phone,requirements,summary,status,assigned_to').order('created_at',{ascending:false}).limit(100),
      client.rpc('store_chat_inbox_staff')
    ]).then(([enquiries,members])=>{
      if(!active)return;
      if(enquiries.error||members.error){setRows([]);setPeople([]);setError('The inbox could not load.');}
      else{setRows(enquiries.data||[]);setPeople(members.data||[]);}
      setLoading(false);
    }).catch(()=>{if(active){setError('The inbox could not load.');setLoading(false);}});
    return ()=>{active=false;};
  },[client,staff,user?.id,revision]);

  async function advance(row:Enquiry){
    if(!client||!staff||busy)return;
    setBusy(true);
    setError('');
    try{
      const result=await client.rpc('advance_store_chat_enquiry',{enquiry:row.id,expected:row.status,assignee:assignments[row.id]||null});
      if(result.error)setError('Could not update the enquiry. Review the refreshed status.');
    }catch{setError('Could not confirm the update.');}
    finally{setBusy(false);setRevision(value=>value+1);}
  }

  if(checkingStaff)return <main className="section">Checking staff access…</main>;
  if(!staff||!user)return <main className="section"><h1>Staff access required</h1></main>;
  const term=query.trim().toLowerCase();
  const visible=rows.filter(row=>(!filter||row.status===filter)&&[row.id,row.customer_name,row.email,row.phone,row.requirements,row.summary].some(value=>value.toLowerCase().includes(term)));
  return <main className="section suite-page">
    <h1>Chat enquiry inbox</h1><p>Search the latest 100 enquiries.</p>
    <div className="suite-controls">
      <label>Search enquiries<input type="search" value={query} onChange={event=>setQuery(event.target.value)}/></label>
      <label>Status<select value={filter} onChange={event=>setFilter(event.target.value)}><option value="">All statuses</option>{Object.entries(labels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
    </div>
    {error&&<p role="alert">{error}</p>}
    {loading?<p role="status">Loading enquiries…</p>:visible.length?visible.map(row=><article key={row.id} className="panel record">
      <h2>{row.customer_name}</h2><p>{labels[row.status]} · {row.id}</p><p>{row.email}{row.phone?' · '+row.phone:''}</p>
      <p className="preserve">{row.requirements}</p>
      {row.summary&&<details><summary>Customer-approved chat summary</summary><p className="preserve">{row.summary}</p></details>}
      {row.assigned_to&&<p>Assigned to {people.find(person=>person.id===row.assigned_to)?.email||row.assigned_to}</p>}
      {row.status==='new'&&<label>Assign to<select value={assignments[row.id]||''} onChange={event=>setAssignments(current=>({...current,[row.id]:event.target.value}))}>
        <option value="">Choose staff member</option>{people.map(person=><option key={person.id} value={person.id}>{person.email}</option>)}
      </select></label>}
      {actions[row.status]&&<button className="btn primary" type="button" onClick={()=>advance(row)} disabled={busy||(row.status==='new'&&!assignments[row.id])}>{actions[row.status]}</button>}
    </article>):<p>No matching enquiries.</p>}
  </main>;
}
