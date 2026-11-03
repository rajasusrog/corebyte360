import {createClient} from 'npm:@supabase/supabase-js@2.118.0';
Deno.serve(async req=>{
 const headers={'Access-Control-Allow-Origin':'https://corebyte360.unikorn360.com','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
 const reply=(status:number,data:unknown)=>Response.json(data,{status,headers});
 if(req.method==='OPTIONS')return new Response(null,{headers,status:204});
 if(req.method!=='POST')return reply(405,{error:'POST required'});
 const token=req.headers.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1];
 if(!token)return reply(401,{error:'Sign in first'});
 const client=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_ANON_KEY')!);
 const {data}=await client.auth.getUser(token);
 if(!data.user)return reply(401,{error:'Sign in first'});
 const key=Deno.env.get('GEMINI_API_KEY');
 if(!key)return reply(503,{error:'Advisor not configured'});
 let fallback: {reply:string;budget:number;workload:string}|null=null;
 try{
  const {message,mode,history}=await req.json();
  const chat=mode==='chat';
  const turns=chat&&Array.isArray(history)?history.slice(-8).filter(turn=>['user','model'].includes(turn?.role)&&typeof turn.text==='string').map(turn=>({role:turn.role,parts:[{text:turn.text.slice(0,2000)}]})):[];
  if(typeof message!=='string'||!message.trim()||message.length>1600)return reply(400,{error:'Enter a request of up to 1600 characters'});
  const amount=message.match(/(?:₹|\b(?:rs\.?|inr)\s*)\s*([\d,]+(?:\.\d+)?)\s*(lakh|lac|k)?/i);
  if(!chat&&amount&&/\b(build|configure|recommend|suggest)\b/i.test(message)){
   const budget=Number(amount[1].replaceAll(',',''))*(amount[2]?amount[2].toLowerCase()==='k'?1000:100000:1);
   if(budget>=10000&&budget<=10000000)fallback={budget,workload:/blender|editing|render/i.test(message)?'creator':/cad|workstation/i.test(message)?'workstation':/office/i.test(message)?'office':'gaming',reply:'Gemini is temporarily unavailable. The catalogue planner used the budget in your message to generate these suggestions.'};
  }
  const api='https://generativelanguage.googleapis.com/v1beta/';
  const generate=(model:string)=>fetch(api+model+':generateContent',{
   method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},
   signal:AbortSignal.timeout(20000),
   body:JSON.stringify({systemInstruction:{parts:[{text:chat?'You are BuildGuide360, a helpful Corebyte360 assistant. Answer general questions clearly. Do not invent store prices, stock, order information, or benchmark results. Return JSON with reply as a string.':'You are BuildGuide360. Interpret PC shopping needs. Return JSON with budget (numeric INR or null), workload (gaming, creator, workstation, or office), and reply (brief clarification or general advice). Only supply a budget for a request for a new PC build. Never name store listings or claim prices, compatibility or benchmark results.'}]},contents:[...turns,{role:'user',parts:[{text:message}]}],generationConfig:{responseMimeType:'application/json',maxOutputTokens:600}})
  });
  let response=await generate('models/gemini-2.5-flash');
  if(response.status===404){
   const list=await fetch(api+'models?pageSize=100',{headers:{'x-goog-api-key':key},signal:AbortSignal.timeout(8000)});
   if(list.ok){
    const {models}=await list.json();
    const available=(models||[]).filter((model:{name:string;supportedGenerationMethods?:string[]})=>/^models\/gemini-[\w.-]+$/.test(model.name)&&/flash/i.test(model.name)&&!/image|audio|tts|live|robot/i.test(model.name)&&model.supportedGenerationMethods?.includes('generateContent'));
    const model=available.find((item:{name:string})=>!/preview|experimental/i.test(item.name))||available[0];
    if(model)response=await generate(model.name);
   }else console.warn('Gemini model list HTTP',list.status);
  }
  if(!response.ok){console.warn('Gemini upstream HTTP',response.status);return fallback?reply(200,fallback):reply(502,{error:'Gemini request failed'});}
  const result=await response.json();
  const answer=JSON.parse(result.candidates?.[0]?.content?.parts?.[0]?.text||'{}');
  return reply(200,{reply:typeof answer.reply==='string'?answer.reply.slice(0,2000):'',budget:Number.isFinite(answer.budget)?answer.budget:null,workload:answer.workload});
 }catch(error){console.warn('Advisor request failed',error instanceof Error?error.name:'unknown');return fallback?reply(200,fallback):reply(502,{error:'Advisor temporarily unavailable'});}
});
