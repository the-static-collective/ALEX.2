// FIELDWORK-001: one bounded public GitHub capture, offline replay, one-source intervention.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {discoverProviders} from './eagle-eye-providers-025.mjs';
import {eagleEye,validatePacket} from './eagle-eye-024.mjs';

export const QUESTION='Which software source distinguishes an API specification from evidence that a live service implements the declared operation?';
const SCOPE=Object.freeze({github:true,wikipedia:false,scholarly:false});
const BUDGET=Object.freeze({requests:24,bytes:16*1024*1024,depth:2});
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const response=(status,body)=>({ok:status>=200&&status<300,status,redirected:false,json:async()=>structuredClone(body)});
const id=h=>[h.repository,h.source_commit,h.path,h.git_blob,h.line].join(':');
const urlFor=h=>'https://api.github.com/repos/'+h.repository+'/git/blobs/'+h.git_blob;
const envelope=(body)=>({...body,sha256:digest(body)});
function unwrap(x){
 if(!x||x.schema!=='alex.fieldwork-tape/v0')throw Error('HOLD_TAPE_SCHEMA');
 const {sha256,...body}=x;
 if(digest(body)!==sha256)throw Error('HOLD_TAPE_DIGEST');
 if(body.question!==QUESTION||!Array.isArray(body.entries)||body.entries.length>BUDGET.requests||
    JSON.stringify(body.entries).length>BUDGET.bytes)throw Error('HOLD_TAPE_SCOPE');
 const urls=new Set();
 for(const e of body.entries){
  const u=new URL(e.url);
  if(u.protocol!=='https:'||u.hostname!=='api.github.com'||u.username||u.password||u.port||
      urls.has(e.url)||!Number.isInteger(e.status)||e.status<100||e.status>599)
   throw Error('HOLD_TAPE_ENTRY');
  urls.add(e.url);
 }
 validatePacket(body.packet);
 return body;
}
const request=(transport)=>eagleEye({question:QUESTION,scopes:SCOPE,depth:BUDGET.depth},{transport});
export async function capture(fetcher=globalThis.fetch){
 const recommendation=discoverProviders(QUESTION);
 if(!recommendation.recommended.includes('github')||!recommendation.no_remote_request)
  throw Error('HOLD_LOCAL_ROUTING');
 const entries=new Map();
 let total=0;
 const transport=async(url,opts)=>{
  const u=new URL(url);
  if(u.protocol!=='https:'||u.hostname!=='api.github.com'||u.username||u.password||u.port||
    opts.method!=='GET'||opts.redirect!=='error'||opts.headers.Authorization)
   throw Error('HOLD_FIELDWORK_SCOPE');
  if(entries.has(url)){const e=entries.get(url);return response(e.status,e.body)}
  if(entries.size>=BUDGET.requests)throw Error('HOLD_FIELDWORK_REQUEST_BUDGET');
  let status=599,body=null;
  try{
   const res=await fetcher(url,opts);
   if(res.redirected)throw Error('redirect');
   status=res.status;
   if(res.ok)body=await res.json();
  }catch{status=599;body=null}
  const e={url,status,body};
  const size=Buffer.byteLength(JSON.stringify(e));
  if(total+size>BUDGET.bytes-4096)throw Error('HOLD_FIELDWORK_BYTE_BUDGET');
  total+=size;entries.set(url,e);
  return response(status,body);
 };
 const packet=await request(transport);
 validatePacket(packet);
 return envelope({schema:'alex.fieldwork-tape/v0',question:QUESTION,
  captured_at:new Date().toISOString(),recommendation,entries:[...entries.values()],packet,
  capture_scope:'anonymous public GitHub GET only; parsed JSON snapshot; exact Git blob integrity checked by Eagle Eye',
  authority:'none'});
}
export async function replay(tape){
 const t=unwrap(tape);
 const byURL=new Map(t.entries.map(e=>[e.url,e]));
 async function execute(removed=null){
  const misses=[],removedRequests=[];
  const packet=await request(async(url,opts)=>{
   if(opts.method!=='GET'||opts.headers.Authorization)throw Error('HOLD_REPLAY_SCOPE');
   if(url===removed){removedRequests.push(url);return response(404,null)}
   const e=byURL.get(url);
   if(!e){misses.push(url);return response(599,null)}
   return response(e.status,e.body);
  });
  validatePacket(packet);
  return {packet,misses,removedRequests};
 }
 const base=await execute();
 const exact=base.misses.length===0&&digest(base.packet)===digest(t.packet);
 const hits=base.packet.hits.filter(h=>h.kind==='github_source');
 const ids=hits.map(id);
 const target=exact?hits[0]:null;
 const cf=target?await execute(urlFor(target)):null;
 const after=cf?cf.packet.hits.filter(h=>h.kind==='github_source').map(id):[];
 const lost=ids.filter(x=>!after.includes(x)),surviving=ids.filter(x=>after.includes(x));
 const added=after.filter(x=>!ids.includes(x));
 const testable=!!cf&&cf.misses.length===0&&cf.removedRequests.length>0;
 const consequence=!testable?'INSUFFICIENT_TO_TEST':lost.length===0?'SURVIVES_REMOVAL':
  after.length===0?'COLLAPSES':'DEGRADES';
 const families=Object.entries(Object.groupBy(hits,h=>h.git_blob)).map(([blob,rows])=>({
  id:'blob:'+blob,member_record_ids:rows.map(id),shared_ancestor_ids:[blob],
  dependency_basis:['same_carrier'],independence_status:'DEPENDENT',
  scope:'same exact Git blob bytes; independence across different blobs UNKNOWN',
  evidence_record_ids:rows.map(id),created_at:t.captured_at,producer:'FIELDWORK-001'}));
 const search={id:'FIELDWORK-001-search',corpus_id:'bounded public Static Collective GitHub',
  query:t.question,query_type:'lexical',index_id:'eagle-eye-024',index_version:'024',
  fields_searched:['repository name/description/topics','eligible paths','text lines'],
  record_types_searched:['public Git metadata','public text blobs'],
  page_or_reading_scope:base.packet.source_documents.flatMap(s=>s.documents.map(d=>s.repository+'@'+s.commit+':'+d.path)),
  pagination_complete:base.packet.catalog.complete,
  unreadable_or_missing_ranges:base.packet.failures.map(f=>f.repository||f.provider),
  exclusions:['nonselected repositories/files','private sources','all other providers'],
  truncation:{lead_cap:base.packet.results_truncated,source_budget:true},
  filters:['public only','GET only','depth 2'],result_ids:ids,result_count:ids.length,
  observed_at:t.captured_at,producer:'FIELDWORK-001',coverage_status:'PARTIAL'};
 const premise={id:'FIELDWORK-001-premise',formulation:'A public API specification alone establishes that its advertised service actually implements the declared operation.',
  arrived_from:'deliberately overstrong test formulation; not attributed to user or source',
  entered_as:'question_presupposition',examined:true,
  authority_claimed:{scope:'service implementation'},authority_admitted:{scope:'none'},
  consequences_if_false:['catalog or specification could be mistaken for a live service witness'],
  status:'EXAMINED_UNRESOLVED',created_at:t.captured_at,producer:'FIELDWORK-001'};
 const counterfactual={base_replay_receipt_id:t.sha256??tape.sha256,
  removed_dependency_id:target?urlFor(target):'none',removed_dependency_type:'source',
  base_result:base.packet.status,counterfactual_result:cf?.packet.status??'NOT_RUN',
  consequence_class:consequence,lost_outputs:testable?lost:[],surviving_outputs:testable?surviving:[],
  changed_assertions:[],residual_fog:['Lead availability only; the adapter may discard a whole repository after one missing blob. Not a causal or truth verdict.'],
  created_at:t.captured_at,producer:'FIELDWORK-001'};
 const pressure={
  search_miss_is_absence:'REFUSE',premise_promotion:'REFUSE',
  independent_witnesses_from_hit_count:'REFUSE',service_implementation_from_index:'HOLD',
  rationale:'No live service or independently authenticated witness inspected; lexical leads only.',
  kind:'explicit fieldwork policy boundary; not a Crucible runtime-conformance result'};
 return {schema:'alex.fieldwork-receipt/v0',question:t.question,captured_at:t.captured_at,
  tape_sha256:tape.sha256,replay:exact?'EXACT_REPLAY':'DIVERGENT_REPLAY',
  network:'injected offline transport only; not an OS network isolation test',
  disposition:exact&&testable&&hits.length?'LEAD_REPLAY_PROVED':'HOLD',
  request_count:t.entries.length,base_checksum:t.packet.checksum_sha256,
  replay_checksum:base.packet.checksum_sha256,misses:base.misses,
  recommendation:t.recommendation.recommended,selected_providers:['github'],
  search_observation:search,inherited_premises:[premise],dependency_families:families,
  counterfactual_replay:counterfactual,counterfactual_added_outputs:added,pressure,
  claims_admitted:[],authority:'none'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const [mode,path]=process.argv.slice(2);
 if(!path||!['--capture','--replay'].includes(mode))throw Error('usage: node tools/fieldwork-001.mjs --capture|--replay LOCAL_TAPE');
 if(mode==='--capture'){
  const tape=await capture();
  writeFileSync(path,JSON.stringify(tape),{mode:0o600,flag:'wx'});
  console.log(JSON.stringify({status:tape.packet.status,requests:tape.entries.length,tape_sha256:tape.sha256}));
 }else{
  globalThis.fetch=()=>{throw Error('HOLD_NETWORK_DISABLED')};
  const tape=JSON.parse(readFileSync(path,'utf8'));
  console.log(JSON.stringify(await replay(tape),null,2));
 }
}
