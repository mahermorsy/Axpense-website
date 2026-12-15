'use strict';
const { createGunzip }=require('node:zlib');
const { pipeline }=require('node:stream/promises');
const { Readable }=require('node:stream');
const { createWriteStream }=require('node:fs');
const { mkdir,rename,unlink }=require('node:fs/promises');
const { dirname }=require('node:path');
const { randomUUID }=require('node:crypto');
const maxmind=require('maxmind');
async function main(){
  const now=new Date();
  const date=now.getUTCFullYear()+'-'+String(now.getUTCMonth()+1).padStart(2,'0');
  const url='https://download.db-ip.com/free/dbip-country-lite-'+date+'.mmdb.gz';
  const target=process.env.AXPENSE_GEO_DB_PATH || '/var/lib/axpense-geo/country.mmdb';
  const temp=target+'.'+randomUUID()+'.tmp';
  await mkdir(dirname(target),{recursive:true});
  try {
    try {
      const existing=await maxmind.open(target);
      const built=existing.metadata.buildEpoch;
      if(built.getUTCFullYear()===now.getUTCFullYear() && built.getUTCMonth()===now.getUTCMonth() && built.getTime()<=Date.now()) {
        console.log('DB-IP country database already current'); return;
      }
    } catch { /* no usable existing database */ }
    const response=await fetch(url,{signal:AbortSignal.timeout(120000)});
    if(!response.ok || !response.body)throw new Error('Database download failed: HTTP '+response.status);
    await pipeline(Readable.fromWeb(response.body),createGunzip(),createWriteStream(temp,{flags:'wx',mode:0o644}));
    const candidate=await maxmind.open(temp);
    const built=candidate.metadata.buildEpoch.getTime();
    if(!Number.isFinite(built) || built>Date.now()+300000 || Date.now()-built>45*86400000)throw new Error('Invalid or outdated database');
    await rename(temp,target);
    console.log('DB-IP country database updated, build date '+candidate.metadata.buildEpoch.toISOString());
  } finally { await unlink(temp).catch(()=>{}); }
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
