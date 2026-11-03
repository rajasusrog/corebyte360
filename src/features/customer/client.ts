import type {SupabaseClient} from '@supabase/supabase-js';
import config from '../../customer-config.json';
import {validCustomerConfig} from './config.mjs';
export const customerConfigured=validCustomerConfig(config);
export const googleEnabled=customerConfigured&&config.googleEnabled;
export const emailSignInEnabled=false; // Enable after configuring and testing production email delivery.
let promise:Promise<SupabaseClient|null>|undefined;
export function customerClient(){
 if(!promise)promise=customerConfigured?import('@supabase/supabase-js').then(({createClient})=>createClient(config.url,config.publishableKey,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true,storageKey:'corebyte360-customer-auth'}})):Promise.resolve(null);
 return promise;
}
