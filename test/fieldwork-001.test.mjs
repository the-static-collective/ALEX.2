import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {capture,replay} from '../tools/fieldwork-001.mjs';
const hash=b=>createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
const fake=(body,status=200)=>({ok:status===200,status,redirected:false,json:async()=>structuredClone(body)});
const owner='the-static-collective';
function fixture({empty=false}={}){
 const calls=[];
 const transport=async(url,opts)=>{
  calls.push(url);assert.equal(opts.method,'GET');assert.equal(opts.headers.Authorization,undefined);
  const u=new URL(url);assert.equal(u.hostname,'api.github.com');
  if(u.pathname==='/orgs/'+owner+'/repos')return fake(null,404);
  if(u.pathname==='/users/'+owner+'/repos')return fake(empty?[]:['One','Two'].map(name=>({
   full_name:owner+'/'+name,owner:{login:owner},default_branch:'main',
   description:'software API source specification',topics:[],archived:false,private:false,visibility:'public'})));
  const m=u.pathname.match(/^\/repos\/the-static-collective\/(One|Two)\/(.+)$/);
  assert.ok(m);const [,name,route]=m;
  const bytes=Buffer.from(name+' API specification is not evidence of a live service.\nSource operation implementation is not established.\n');
  const sha=hash(bytes),commit=(name==='One'?'a':'b').repeat(40),tree=(name==='One'?'c':'d').repeat(40);
  if(route==='branches/main')return fake({commit:{sha:commit}});
  if(route==='git/commits/'+commit)return fake({tree:{sha:tree}});
  if(route==='git/trees/'+tree)return fake({truncated:false,tree:[{type:'blob',path:'README.md',size:bytes.length,sha}]});
  if(route==='git/blobs/'+sha)return fake({encoding:'base64',size:bytes.length,content:bytes.toString('base64')});
  throw Error('unrecognized fixture request');
 };
 return {transport,calls};
}
test('capture, exact offline replay, remove one actual blob, preserve other family',async()=>{
 const {transport,calls}=fixture();const tape=await capture(transport);const count=calls.length;
 const saved=JSON.parse(JSON.stringify(tape));
 const r=await replay(saved);
 assert.equal(calls.length,count);
 assert.equal(r.disposition,'LEAD_REPLAY_PROVED');assert.equal(r.replay,'EXACT_REPLAY');
 assert.equal(r.counterfactual_replay.consequence_class,'DEGRADES');
 assert.ok(r.counterfactual_replay.lost_outputs.length>0);
 assert.ok(r.counterfactual_replay.surviving_outputs.length>0);
 assert.equal(r.dependency_families.length,2);
 assert.equal(r.search_observation.coverage_status,'PARTIAL');
 assert.deepEqual(r.claims_admitted,[]);assert.equal(r.authority,'none');
 assert.equal(r.inherited_premises[0].authority_admitted.scope,'none');
});
test('tampered cassette rejected; empty scope is HOLD, not absence',async()=>{
 const t=await capture(fixture().transport);
 await assert.rejects(replay({...t,entries:[]}),/HOLD_TAPE_DIGEST/);
 const r=await replay(await capture(fixture({empty:true}).transport));
 assert.equal(r.disposition,'HOLD');assert.equal(r.counterfactual_replay.consequence_class,'INSUFFICIENT_TO_TEST');
 assert.equal(r.pressure.search_miss_is_absence,'REFUSE');
});
