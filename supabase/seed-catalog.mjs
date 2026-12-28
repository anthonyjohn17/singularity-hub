// Build deterministic, idempotent SQL imports from authorized JSON only.
// Run with node supabase/seed-catalog.mjs <output directory>, then apply in lexical order.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {z} from 'zod'

const out=process.argv[2]
if(!out)throw new Error('Specify an empty output directory.')
mkdirSync(out,{recursive:true})
const manifest={}
function dataset(name){
  const contents=readFileSync(new URL('../data/'+name+'.json',import.meta.url),'utf8')
  manifest[name]=createHash('sha256').update(contents).digest('hex')
  return JSON.parse(contents)
}
const people=dataset('knowledge-people')
const works=dataset('knowledge-records').items
const ideas=dataset('knowledge-ideas')
const forecasts=dataset('forecasts')
const unique=z.string().trim().min(1)
const http=z.url({protocol:/^https?$/})
const personIds=new Map(people.map(p=>[unique.parse(p.name),unique.parse(p.id)]))
const workIds=new Set(works.map(w=>unique.parse(w.id)))
if(personIds.size!==people.length||workIds.size!==works.length)throw new Error('Duplicate identities or works')
const affiliations=people.flatMap(person=>(person.career||[]).map(([organization,period,role,source,assessment],ordinal)=>({
  person_id:person.id,organization:unique.parse(organization),ordinal,role:unique.parse(role),
  period:period||null,assessment:assessment||null,source_url:source?http.parse(source):null
})))
const sources=new Set([...works.map(w=>w.source),...affiliations.map(a=>a.source_url),...forecasts.map(f=>f.source)].filter(Boolean).map(url=>http.parse(url)))
const organizations=new Set(affiliations.map(a=>a.organization))
const tables={
  hub_people:people.map(p=>({id:p.id,name:p.name,role:p.role||'',context:p.context||'',portrait:p.portrait||null,links:p.links||{},career_checked:p.careerChecked||null})),
  hub_sources:[...sources].map(url=>({url})),
  hub_organizations:[...organizations].map(name=>({name})),
  hub_affiliations:affiliations,
  hub_works:works.map(w=>({
    id:w.id,person_id:w.name?unique.parse(personIds.get(w.name)):null,kind:w.kind||w.category||w.type||'Source',
    title:unique.parse(w.topic),summary:w.body||'',publisher:w.type||null,date_label:unique.parse(w.date),
    source_url:w.source||null,href:w.href||'',tags:w.tags||[],format:w.format||null,video_id:w.video||null,at_seconds:w.seconds||null
  })),
  hub_ideas:ideas.map(i=>{
    if(!workIds.has(i.id))throw new Error('Idea without a work '+i.id)
    return {work_id:i.id,subject:i.subject||'',topic:i.topic||'',question:typeof i.question==='string'?i.question:null}
  })
}
let part=0
function emit(sql){
  if(Buffer.byteLength(sql)>63000)throw new Error('Oversized SQL batch')
  writeFileSync(join(out,String(++part).padStart(3,'0')+'.sql'),sql)
}
for(const [table,rows] of Object.entries(tables)){
  const columns=Object.keys(rows[0]).join(',')
  const flush=chunk=>emit('insert into public.'+table+' ('+columns+') select '+columns+' from jsonb_populate_recordset(null::public.'+table+', $hub$['+chunk.join(',')+']$hub$::jsonb) on conflict do nothing;')
  let length=0,chunk=[]
  for(const row of rows){
    const line=JSON.stringify(row).replaceAll('$','\\u0024')
    const bytes=Buffer.byteLength(line)+1
    if(length+bytes>59800){flush(chunk);chunk=[];length=0}
    chunk.push(line);length+=bytes
  }
  if(chunk.length)flush(chunk)
}
emit(`insert into public.hub_forecast_attribution(entry_id,person_id,source_url,stated_at)
select e.id,p.id,e.source_url,(e.metadata->>'stated_at')::date
from public.hub_entries e join public.hub_people p on e.author=p.name
where e.kind='forecast' and e.metadata->>'provenance'='forecast-bundle-v1' and e.version=2
on conflict do nothing;`)
const summary={sha256:manifest,counts:Object.fromEntries(Object.entries(tables).map(([k,v])=>[k,v.length])),batches:part}
writeFileSync(join(out,'catalog-manifest.json'),JSON.stringify(summary,null,2)+'\n')
console.log(summary)
