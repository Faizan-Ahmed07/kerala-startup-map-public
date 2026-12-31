import {SAMPLE_JOBS} from "./sample-data";
export async function getJobs(){
  const u=process.env.SUPABASE_URL,k=process.env.SUPABASE_SERVICE_KEY;
  if(!u||!k)return SAMPLE_JOBS;
  try{
    const rows=[];
    for(let from=0;from<50000;from+=1000){
      const r=await fetch(`${u}/rest/v1/jobs?status=eq.approved&select=*&order=posted_at.desc.nullslast,id.desc&limit=1000&offset=${from}`,{headers:{apikey:k,Authorization:`Bearer ${k}`},next:{revalidate:300,tags:["jobs"]}});
      if(!r.ok)throw new Error(r.status);
      const page=await r.json();rows.push(...page);if(page.length<1000)break;
    }
    return rows.map(x=>({id:x.id,listingId:x.listing_id,company:x.company,title:x.title,location:x.location,url:x.url,kind:x.kind,postedAt:x.posted_at}));
  }catch{return[]}
}