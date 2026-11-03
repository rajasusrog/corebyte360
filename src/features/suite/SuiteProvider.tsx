import {createContext,useContext,useEffect,useState} from 'react';
import {useCustomer} from '../customer/CustomerProvider';
import {applyCatalogueOverrides} from '../../data';
export const overlayColumns='product_id,name,description,specifications,image,selling_price,quantity,price_confirmed,stock_confirmed,published,warranty,updated_at';
type Suite={staff:boolean;checkingStaff:boolean;revision:number;refreshCatalogue:()=>void;catalogueError:string};
const Context=createContext<Suite>({staff:false,checkingStaff:true,revision:0,refreshCatalogue:()=>{},catalogueError:''});
export const useSuite=()=>useContext(Context);
export function SuiteProvider({children}:{children:React.ReactNode}){
 const customer=useCustomer();const[staff,setStaff]=useState(false),[checkingStaff,setChecking]=useState(true),[revision,setRevision]=useState(0),[request,setRequest]=useState(0),[catalogueError,setError]=useState('');
 useEffect(()=>{let active=true;setStaff(false);setChecking(!customer.ready);if(!customer.ready)return;if(!customer.client||!customer.user){setChecking(false);return;}setChecking(true);const id=customer.user.id;
  (async()=>{await customer.client!.rpc('claim_store_invitation');const {data,error}=await customer.client!.from('staff_roles').select('role').eq('user_id',id);if(active){setStaff(!error&&!!data?.some(r=>r.role==='admin'));setChecking(false);}})().catch(()=>{if(active)setChecking(false);});return()=>{active=false;};
 },[customer.ready,customer.client,customer.user?.id]);
 useEffect(()=>{
  const client=customer.client;
  if(!client)return;
  let active=true;
  setError('');
  async function loadCatalogue(){
   const rows=[];
   const pageSize=500;
   try{
    if(!client)return;
    for(let offset=0;active;offset+=pageSize){
     const {data,error}=await client.from('catalogue_overrides').select(overlayColumns)
      .eq('published',true).order('product_id').range(offset,offset+pageSize-1);
     if(error)throw error;
     rows.push(...(data||[]));
     if(!data||data.length<pageSize)break;
    }
    if(active){applyCatalogueOverrides(rows);setRevision(n=>n+1);}
   }catch{
    if(active)setError('Live catalogue updates could not load. Indicative catalogue information is shown.');
   }
  }
  void loadCatalogue();
  return()=>{active=false;};
 },[customer.client,request]);
 return <Context.Provider value={{staff,checkingStaff,revision,refreshCatalogue:()=>setRequest(n=>n+1),catalogueError}}>{children}</Context.Provider>;
}
