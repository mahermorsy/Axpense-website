'use strict';
// Isolated integration check: real Caddy, real GeoIP gateway, isolated Next app.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {readFile,writeFile,unlink}=require('node:fs/promises');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {createHmac,randomUUID}=require('node:crypto');
const caddy=process.env.AXPENSE_CADDY_TEST_BIN, db=process.env.AXPENSE_GEO_TEST_DB;
const web=new URL(process.env.AXPENSE_TEST_WEB_URL||'http://127.0.0.1:63406');
if(!caddy||!db||web.hostname!=='127.0.0.1'||web.protocol!=='http:')throw Error('Set test Caddy, database and isolated loopback web');
const token='local-test-gateway-token-12345678901234567890';
const key='local-geo-signing-key-12345678901234567890';
const base='http://127.0.0.1:63540';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const config=join(tmpdir(),'axpense-caddy-test-'+randomUUID()+'.conf');
let caddyProc,geoProc;
function startGeo(){
 const env={...process.env,PORT:'63541',AXPENSE_GEO_BIND:'127.0.0.1',AXPENSE_GEO_UPSTREAM:web.origin,AXPENSE_GEO_DB_PATH:db,AXPENSE_GEO_GATEWAY_TOKEN:token,AXPENSE_GEO_SIGNING_KEY:key};
 return spawn(process.execPath,['deploy/geo/gateway.cjs'],{cwd:process.cwd(),env,stdio:'ignore'});
}
async function stop(child){if(!child||child.exitCode!==null)return;await new Promise(resolve=>{child.once('exit',resolve);child.kill()})}
async function json(path,headers={}){
 const r=await fetch(base+path,{headers,signal:AbortSignal.timeout(10000)});
 return {status:r.status,body:await r.json()};
}
async function ready(){
 for(let i=0;i<80;i++){try{await fetch(base+'/api/market',{signal:AbortSignal.timeout(1000)});return}catch{await wait(100)}}
 throw Error('Caddy failed to start');
}
(async()=>{
 let f=await readFile('deploy/geo/Caddyfile.example','utf8');
 f=f.replace('geo-gateway:8090','127.0.0.1:63541').replace('axpense-website-web-1:3000',web.host);
 // Only the isolated harness supplies a synthetic client IP; production Caddy must determine its real peer.
 f=f.replace('header_up -X-Axpense-Geo','header_up X-Forwarded-For 41.32.0.1\n    header_up -X-Axpense-Geo');
 await writeFile(config,'http://127.0.0.1:63540 {\n'+f+'\n}\n');
 try{
  geoProc=startGeo(); await wait(400);
  caddyProc=spawn(caddy,['run','--config',config,'--adapter','caddyfile'],{env:{...process.env,AXPENSE_GEO_GATEWAY_TOKEN:token},stdio:'ignore'});
  await ready();
  let r=await json('/api/market');assert.equal(r.status,200);assert.equal(r.body.market,'egypt');
  r=await json('/api/price-quote?currency=EGP&vehicles=10');assert.equal(r.status,200);assert.equal(r.body.annualTotal,7000);
  await stop(geoProc);geoProc=undefined;await wait(200);
  const when=String(Math.floor(Date.now()/1000)),payload='EG.'+when;
  const sig=createHmac('sha256',key).update(payload).digest('hex');
  const spoof={'x-axpense-geo':payload+'.'+sig,'cf-ipcountry':'EG','x-vercel-ip-country':'EG'};
  r=await json('/api/market',spoof);assert.equal(r.status,200);assert.equal(r.body.market,'unknown');
  r=await json('/api/price-quote?currency=EGP&vehicles=10',spoof);assert.equal(r.status,403);
  r=await json('/api/price-quote?currency=USD&vehicles=10',spoof);assert.equal(r.status,200);assert.equal(r.body.annualTotal,550);
  const post=await fetch(base+'/api/market',{method:'POST',headers:spoof});assert.equal(post.status,405);
  const id=randomUUID();
  const lead={submissionId:id,name:'QA Geo Fallback',company:'Isolated test',phone:'01001234567',phoneRegion:'EG',fleetSize:'1-10',email:'',lang:'en',page:'/'};
  const submit=()=>fetch(base+'/api/leads',{method:'POST',headers:{...spoof,'content-type':'application/json'},body:JSON.stringify(lead)});
  const first=await submit();assert.equal(first.status,200);assert.equal((await first.json()).ok,true);
  const retry=await submit();assert.equal(retry.status,200);assert.equal((await retry.json()).duplicate,true);
  console.log('Isolated submission identifier: '+id);
  geoProc=startGeo();
  let recovered=false;
  for(let i=0;i<60;i++){await wait(150);r=await json('/api/market');if(r.body.market==='egypt'){recovered=true;break}}
  assert.ok(recovered,'gateway did not recover');
  console.log('PASS real Caddy: gateway up → Egypt; down → 200 unknown/USD and EGP 403; spoofed headers stripped; contact saved and retry deduplicated; gateway recovers');
 }finally{await stop(caddyProc);await stop(geoProc);await unlink(config).catch(()=>{})}
})().catch(e=>{console.error(e);process.exitCode=1});
