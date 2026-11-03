import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const config=JSON.parse(await readFile(new URL('../src/customer-config.json',import.meta.url),'utf8'));
const headers={apikey:config.publishableKey};
const settings=await fetch(config.url+'/auth/v1/settings',{headers});assert.equal(settings.status,200);
const auth=await settings.json();assert.equal(auth.external.google,true,'Google provider must be enabled');
const catalogue=await fetch(config.url+'/rest/v1/reference_catalogue?select=id&limit=1',{headers:{...headers,Prefer:'count=exact'}});assert.ok([200,206].includes(catalogue.status));const expected=JSON.parse(await readFile(new URL('../src/catalogue.json',import.meta.url),'utf8')).length;assert.equal(Number(catalogue.headers.get('content-range').split('/')[1]),expected);
const publicRows=await fetch(config.url+'/rest/v1/reference_catalogue?select=source_url&source_url=not.is.null',{headers});assert.equal(publicRows.status,200);assert.deepEqual(await publicRows.json(),[], 'Supplier links must never be exposed');
const denied=[];
for(const table of ['customer_wishlist','customer_builds','customer_enquiries','orders','profiles']){
 const r=await fetch(config.url+'/rest/v1/'+table+'?select=*&limit=1',{headers});assert.ok([401,403].includes(r.status),table+' must deny anonymous access');denied.push({table,status:r.status});
}
const authorize=new URL(config.url+'/auth/v1/authorize');authorize.searchParams.set('provider','google');authorize.searchParams.set('redirect_to','https://corebyte-commerce-raj-1101.raj18012025.chatgpt.site/?auth=callback#account');authorize.searchParams.set('code_challenge','Qm94k1mUMx6dpl0H_gGL4-0_RgH7cyqn7_DnqT7vdIY');authorize.searchParams.set('code_challenge_method','s256');authorize.searchParams.set('scopes','openid email profile');
const response=await fetch(authorize,{headers,redirect:'manual'});assert.ok([302,303].includes(response.status),'Google authorization should redirect');const destination=new URL(response.headers.get('location'));assert.equal(destination.hostname,'accounts.google.com');assert.equal(destination.searchParams.get('redirect_uri'),config.url+'/auth/v1/callback');
console.log(JSON.stringify({googleEnabled:true,emailEnabled:auth.external.email,catalogueRange:catalogue.headers.get('content-range'),anonymousAccess:denied,googleAuthorizationRedirect:response.status,googleHost:destination.hostname},null,2));
