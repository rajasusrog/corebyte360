import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
function read(relative){const absolute=path.resolve(root,relative);if(!absolute.startsWith(root)||fs.lstatSync(absolute).isSymbolicLink())throw Error('Source path is outside the project');return fs.readFileSync(absolute);}
if(process.argv.includes('--manifest')){
 const files=execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard'],{cwd:root}).toString().split('\0').filter(Boolean).filter(relative=>fs.existsSync(path.resolve(root,relative)));
 const rows=files.map(relative=>{const data=read(relative);if(!/\.(png|jpe?g|webp|glb|ico)$/i.test(relative)){
  const text=data.toString('utf8');if(/GOCSPX-[A-Za-z0-9_-]{20,}|sb_secret_[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text))throw Error('Potential credential in '+relative);
  for(const match of text.matchAll(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g)){try{if(JSON.parse(Buffer.from(match[0].split('.')[1],'base64url')).role==='service_role')throw Error('Service credential in '+relative);}catch(e){if(e.message.startsWith('Service credential'))throw e;}}
 }return {path:relative,bytes:data.length,sha:createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')};});
 console.log(JSON.stringify(rows));
}else{
 const get=flag=>process.argv[process.argv.indexOf(flag)+1];const data=read(get('--file'));
 const offset=Number(get('--offset')||0),length=Number(get('--length')||data.length);
 process.stdout.write(data.subarray(offset,offset+length).toString('base64'));
}
