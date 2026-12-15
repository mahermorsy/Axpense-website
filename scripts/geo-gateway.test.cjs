'use strict';
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const http=require('node:http');
const crypto=require('node:crypto');
const root=process.cwd();
const db=process.env.AXPENSE_GEO_TEST_DB;
if(!db) throw Error('Set AXPENSE_GEO_TEST_DB to an isolated DB-IP MMDB');
const token='local-test-gateway-token-12345678901234567890';
const key='local-test-signing-key-12345678901234567890';
const upstream=http.createServer((req,res)=>res.end(req.headers['x-axpense-geo']||'none'));
function listen(server,port){return new Promise(resolve=>server.listen(port,'127.0.0.1',resolve))}
async function call(port,ip,auth=token){
 const r=await fetch('http://127.0.0.1:'+port+'/',{headers:{'x-axpense-gateway-token':auth,'x-forwarded-for':ip,'x-axpense-geo':'EG.fake'}});
 const text=await r.text();
 if(r.status===200){const [country,time,sig]=text.split('.'); assert.equal(sig,crypto.createHmac('sha256',key).update(country+'.'+time).digest('hex'));return country}
 return r.status;
}
async function wait(port){for(let i=0;i<80;i++){try{await fetch('http://127.0.0.1:'+port+'/');return}catch{await new Promise(r=>setTimeout(r,100))}}throw Error('Gateway did not start')}
async function run(port,path,days,tests){
 const env={...process.env,PORT:String(port),AXPENSE_GEO_UPSTREAM:'http://127.0.0.1:63520',AXPENSE_GEO_DB_PATH:path,AXPENSE_GEO_MAX_AGE_DAYS:String(days),AXPENSE_GEO_GATEWAY_TOKEN:token,AXPENSE_GEO_SIGNING_KEY:key};
 const child=spawn(process.execPath,['deploy/geo/gateway.cjs'],{cwd:root,env,stdio:'ignore'});
 try{await wait(port);await tests(port)}finally{child.kill()}
}
(async()=>{
 await listen(upstream,63520);
 try{
  await run(63521,db,45,async p=>{assert.equal(await call(p,'41.32.0.1'),'EG');assert.equal(await call(p,'8.8.8.8'),'US');assert.equal(await call(p,'203.0.113.1'),'ZZ');assert.equal(await call(p,'127.0.0.1'),'ZZ');assert.equal(await call(p,'41.32.0.1','wrong'),403)});
  await run(63522,db,1,async p=>assert.equal(await call(p,'41.32.0.1'),'ZZ'));
  await run(63523,db+'.missing',45,async p=>assert.equal(await call(p,'41.32.0.1'),'ZZ'));
  console.log('Gateway checks: Egypt, US, unknown, private, bad token, stale and missing database passed');
 }finally{upstream.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
