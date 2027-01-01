import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import Gtfs from 'gtfs-realtime-bindings';
const root=path.dirname(fileURLToPath(import.meta.url));
const app=express();const pb=Gtfs.transit_realtime.FeedMessage;
const files={vehicles:'rome_rtgtfs_vehicle_positions_feed.pb',updates:'rome_rtgtfs_trip_updates_feed.pb'};
const sources={vehicles:'https://romamobilita.it/sites/default/files/rome_rtgtfs_vehicle_positions_feed.pb',updates:'https://romamobilita.it/sites/default/files/rome_rtgtfs_trip_updates_feed.pb'};
const cache={};const mode=(process.env.DATA_MODE||'test').toLowerCase();
// GTFS-RT is a protobuf stream. If a TEST download ends halfway through its final entity,
// keep only complete top-level fields and decode those, reporting partial=true.
function readVarint(buf,offset){let n=0,shift=0,i=offset;while(i<buf.length&&shift<=49){const c=buf[i++];n+=(c&127)*2**shift;if(!(c&128))return [n,i];shift+=7;}throw Error('Truncated varint');}
function completePrefix(buf){let i=0,last=0;while(i<buf.length){try{const [tag,a]=readVarint(buf,i);i=a;const wire=tag&7;if(wire===2){const [len,b]=readVarint(buf,i);i=b+len;}else if(wire===0){[,i]=readVarint(buf,i);}else if(wire===1)i+=8;else if(wire===5)i+=4;else throw Error('Unsupported wire');if(i>buf.length)break;last=i;}catch{break;}}return {buffer:buf.subarray(0,last),partial:last!==buf.length};}
async function getFeed(kind){const now=Date.now();if(cache[kind]&&now-cache[kind].at<45000)return cache[kind].value;
 let raw,origin='test';let warning=null;
 if(mode==='live'){try{const r=await fetch(sources[kind],{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('HTTP '+r.status);raw=Buffer.from(await r.arrayBuffer());origin='live';}catch(e){warning='Feed LIVE non disponibile: '+e.message+'; uso dati TEST';}}
 if(!raw)raw=fs.readFileSync(path.join(root,'data',files[kind]));
 const clean=completePrefix(raw);const decoded=pb.decode(clean.buffer);
 if(!decoded.header)throw Error('GTFS-RT header mancante');
 const value={decoded,origin,partial:clean.partial,warning,feedTimestamp:decoded.header.timestamp?Number(decoded.header.timestamp.toString()):null};cache[kind]={at:now,value};return value;
}
function vehicleList(feed){return feed.decoded.entity.filter(e=>e.vehicle?.position).map(e=>{const v=e.vehicle,p=v.position;return {id:v.vehicle?.id||e.id,line:v.trip?.routeId||'?',routeId:v.trip?.routeId||'',tripId:v.trip?.tripId||'',lat:p.latitude,lon:p.longitude,timestamp:v.timestamp?Number(v.timestamp.toString()):null};}).filter(v=>Number.isFinite(v.lat)&&Number.isFinite(v.lon));}
app.get('/api/vehicles',async(req,res)=>{try{const f=await getFeed('vehicles');res.json({vehicles:vehicleList(f),mode:f.origin,partial:f.partial,warning:f.warning,feedTimestamp:f.feedTimestamp,error:null});}catch(e){res.status(503).json({vehicles:[],error:e.message,mode});}});
app.get('/api/arrivals/:stopId',async(req,res)=>{try{const f=await getFeed('updates');const arrivals=[];for(const e of f.decoded.entity){const t=e.tripUpdate;if(!t)continue;for(const u of t.stopTimeUpdate||[]){if(u.stopId!==req.params.stopId)continue;const time=u.arrival?.time||u.departure?.time;if(time)arrivals.push({line:t.trip?.routeId||'?',when:Number(time.toString())});}}arrivals.sort((a,b)=>a.when-b.when);res.json({arrivals:arrivals.slice(0,30),mode:f.origin,feedTimestamp:f.feedTimestamp,error:null});}catch(e){res.status(503).json({arrivals:[],error:e.message});}});
app.get('/api/updates/status',async(req,res)=>{try{const f=await getFeed('updates');res.json({mode:f.origin,entities:f.decoded.entity.length,feedTimestamp:f.feedTimestamp,partial:f.partial,warning:f.warning,error:null});}catch(e){res.status(503).json({error:e.message});}});
app.get('/api/stops',(req,res)=>res.json({stops:[],error:'GTFS statico non ancora disponibile: fermate non caricate'}));
app.get('/api/status',async(req,res)=>{try{const v=await getFeed('vehicles'),u=await getFeed('updates');res.json({configuredMode:mode,vehicles:{mode:v.origin,entities:v.decoded.entity.length,partial:v.partial,feedTimestamp:v.feedTimestamp,warning:v.warning},updates:{mode:u.origin,entities:u.decoded.entity.length,partial:u.partial,feedTimestamp:u.feedTimestamp,warning:u.warning},stops:'non disponibili'});}catch(e){res.status(503).json({error:e.message});}});
app.use(express.static(path.join(root,'public')));
app.listen(process.env.PORT||3000,()=>console.log('Roma Bus Radar running on '+(process.env.PORT||3000)+' mode='+mode));
