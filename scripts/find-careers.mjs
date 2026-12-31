// Finds each company's careers page from the links on its own public homepage, and saves it.
// Run: set SUPABASE_URL and SUPABASE_SERVICE_KEY, then:  node scripts/find-careers.mjs
import {fileURLToPath} from "node:url";
const UA="kerala-startup-map/0.1 (careers link finder)";
const KEY=/(careers?|jobs?|join[- ]?us|work[- ]?with[- ]?us|openings|hiring|vacanc)/i;
const ATS=/(greenhouse\.io|lever\.co|ashbyhq\.com|workable\.com|zohorecruit\.|zoho\.com\/recruit|keka\.com|bamboohr\.com|smartrecruiters\.com|recruitee\.com|personio\.|freshteam\.com|breezy\.hr|jobs\.|careers\.)/i;
const root=h=>h.split(".").slice(-2).join(".");

async function get(url,ms=8000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);
  try{return await fetch(url,{headers:{"User-Agent":UA},signal:c.signal,redirect:"follow"})}finally{clearTimeout(t)}}

async function allowed(origin,path){
  try{const r=await get(origin+"/robots.txt",5000);if(!r.ok)return true;
    let on=false;const dis=[];
    for(const line of(await r.text()).split(/\r?\n/)){const m=line.match(/^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/);if(!m)continue;
      if(/^user-agent$/i.test(m[1]))on=m[2]==="*";else if(on&&/^disallow$/i.test(m[1])&&m[2])dis.push(m[2])}
    return !dis.some(d=>path.startsWith(d));
  }catch{return true}
}

// Pick the best careers-looking link from homepage HTML.
export function pickCareers(html,base){
  let best=null,score=0;const host=new URL(base).hostname;
  for(const m of html.matchAll(/<a\s[^>]*?href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)){
    const text=m[2].replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
    let u;try{u=new URL(m[1],base)}catch{continue}
    if(!/^https?:$/.test(u.protocol))continue;
    if(root(u.hostname)!==root(host)&&!ATS.test(u.hostname+u.pathname))continue;
    let s=0;if(text.length<40&&KEY.test(text))s+=3;if(KEY.test(u.pathname))s+=2;if(ATS.test(u.hostname))s+=1;
    if(s>score){score=s;best=u.href}
  }
  return score>=3?best:null;
}

async function findFor(site){
  let u;try{u=new URL(/^https?:\/\//i.test(site)?site:"https://"+site)}catch{return null}
  if(!(await allowed(u.origin,"/")))return null;
  try{const r=await get(u.href);if(r.ok&&/html/i.test(r.headers.get("content-type")||"")){const hit=pickCareers((await r.text()).slice(0,800000),r.url);if(hit)return hit}}catch{}
  for(const p of["/careers","/career","/jobs","/join-us"]){
    try{if(!(await allowed(u.origin,p)))continue;const r=await get(u.origin+p,6000);
      if(r.ok&&KEY.test(new URL(r.url).pathname))return r.url}catch{}
  }
  return null;
}

async function main(){
  const {SUPABASE_URL:url,SUPABASE_SERVICE_KEY:key}=process.env;
  if(!url||!key){console.log("Set SUPABASE_URL and SUPABASE_SERVICE_KEY first.");process.exit(1)}
  const H={apikey:key,Authorization:`Bearer ${key}`,"Content-Type":"application/json"};
  const rows=[];
  for(let o=0;;o+=1000){
    const r=await fetch(`${url}/rest/v1/listings?select=id,name,website&status=eq.approved&website=not.is.null&or=(careers.is.null,careers.eq.)&order=id&limit=1000&offset=${o}`,{headers:H});
    const p=await r.json();if(!Array.isArray(p)){console.log("Could not read listings:",p);process.exit(1)}
    rows.push(...p);if(p.length<1000)break;
  }
  const todo=rows.filter(x=>x.website&&x.website.trim());
  console.log("Companies to check:",todo.length);
  let found=0,done=0;const q=[...todo];
  async function worker(){
    while(q.length){const x=q.shift();
      const hit=await findFor(x.website);done++;
      if(hit){found++;await fetch(`${url}/rest/v1/listings?id=eq.${x.id}`,{method:"PATCH",headers:H,body:JSON.stringify({careers:hit})})}
      if(done%25===0)console.log(`checked ${done}/${todo.length}, found ${found}`);
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  console.log(`Done. Careers pages found for ${found} of ${todo.length} companies.`);
}
if(process.argv[1]===fileURLToPath(import.meta.url))main();