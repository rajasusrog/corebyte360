/** Frontend configuration accepts only intentionally public keys. */
export function validCustomerConfig(config){
 if(!config.url||!config.publishableKey)return false;
 try{
  const url=new URL(config.url);
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)return false;
  const key=config.publishableKey;
  if(key.startsWith('sb_publishable_'))return true;
  if(key.startsWith('sb_secret_'))return false;
  const part=key.split('.')[1];if(!part)return false;
  const payload=JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/')));
  return payload.role==='anon';
 }catch{return false;}
}
export function customerCallback(origin){return new URL('/?auth=callback#account',origin).href;}
