'use strict';
const http = require('node:http');
const net = require('node:net');
const crypto = require('node:crypto');
const { stat } = require('node:fs/promises');
const maxmind = require('maxmind');

const dbPath = process.env.AXPENSE_GEO_DB_PATH || '/var/lib/axpense-geo/country.mmdb';
const upstream = new URL(process.env.AXPENSE_GEO_UPSTREAM || 'http://web:3000');
const token = process.env.AXPENSE_GEO_GATEWAY_TOKEN || '';
const secret = process.env.AXPENSE_GEO_SIGNING_KEY || '';
const maxAgeDays = Number(process.env.AXPENSE_GEO_MAX_AGE_DAYS || 45);
if (token.length < 32 || secret.length < 32 || token === secret || !Number.isFinite(maxAgeDays) || maxAgeDays <= 0 || upstream.protocol !== 'http:') throw new Error('Invalid GeoIP gateway configuration');
let current, modified = 0;
function equal(a,b) {
  const x=Buffer.from(a), y=Buffer.from(b);
  return x.length===y.length && crypto.timingSafeEqual(x,y);
}
async function countryForIp(ip) {
  if (!net.isIP(ip)) return 'ZZ';
  try {
    const file=await stat(dbPath);
    if (!current || file.mtimeMs !== modified) {
      const candidate=await maxmind.open(dbPath);
      current=candidate; modified=file.mtimeMs;
    }
    const built=current.metadata.buildEpoch.getTime();
    if (!Number.isFinite(built) || built > Date.now()+300000 || Date.now()-built>maxAgeDays*86400000) return 'ZZ';
    const code=current.get(ip)?.country?.iso_code;
    return typeof code==='string' && /^[A-Z]{2}$/.test(code) ? code : 'ZZ';
  } catch { return 'ZZ'; }
}
function sign(country, when) {
  return crypto.createHmac('sha256',secret).update(country+'.'+when).digest('hex');
}
const server=http.createServer(async (req,res)=>{
  const supplied=req.headers['x-axpense-gateway-token'];
  if (typeof supplied !== 'string' || !equal(supplied,token)) {res.writeHead(403); res.end(); return;}
  // Caddy is the direct public edge, strips inbound XFF by default, and must overwrite the token.
  const raw=req.headers['x-forwarded-for'];
  const ip=typeof raw==='string' && !raw.includes(',') ? raw.trim() : '';
  const country=await countryForIp(ip);
  const when=String(Math.floor(Date.now()/1000));
  const headers={...req.headers, 'x-axpense-geo':country+'.'+when+'.'+sign(country,when)};
  delete headers['x-axpense-gateway-token'];
  delete headers['cf-ipcountry']; delete headers['x-vercel-ip-country'];
  const proxy=http.request(upstream, {method:req.method,path:req.url,headers}, response=>{
    res.writeHead(response.statusCode || 502,response.headers); response.pipe(res);
  });
  proxy.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end()});
  req.pipe(proxy);
});
server.listen(Number(process.env.PORT || 8090),process.env.AXPENSE_GEO_BIND || '127.0.0.1');
