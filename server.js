import express from 'express';
import AdmZip from 'adm-zip';
import {parse} from 'csv-parse/sync';
import GtfsRealtimeBindings from 'gtfs-realtime-bindings';

const app=express();
const PORT=process.env.PORT||3000;
const STATIC='https://romamobilita.it/sites/default/files/rome_static_gtfs.zip';
const LIVE='https://dati.comune.roma.it/catalog/dataset/a7dadb4a-66ae-4eff-8ded-a102064702ba/resource/d2b123d6-8d2d-4dee-9792-f535df3dc166/download/rome_vehicle_positions.pb';
const TRIPS='https://romamobilita.it/sites/default/files/rome_rtgtfs_trip_updates_feed.pb';
let staticData={stops:[],routes:{},tripRoutes:{},loadedAt:null,error:null};
let vehiclesCache={data:[],fetchedAt:0,feedTimestamp:null,error:null};
let updatesCache={byStop:{},fetchedAt:0,error:null};
let staticPending=null, livePending=null, updatesPending=null;
const getBuf=async(url)=>{
 const response=await fetch(url,{signal:AbortSignal.timeout(25000),headers:{'User-Agent':'RomaBusRadar/1.0 (+GTFS public data)','Accept':'application/octet-stream,*/*'}});
 if(!response.ok)throw Error('Sorgente HTTP '+response.status);
 return Buffer.from(await response.arrayBuffer());
};
function rows(zip,name){const file=zip.getEntry(name);return file?parse(zip.readAsText(file),{columns:true,skip_empty_lines:true,bom:true,relax_quotes:true}):[];}
async function loadStatic(){
 if(staticPending)return staticPending;
 staticPending=(async()=>{try{
 const zip=new AdmZip(await getBuf(STATIC));
 const routes=Object.fromEntries(rows(zip,'routes.txt').map(r=>[r.route_id,{shortName:r.route_short_name||r.route_long_name||r.route_id,longName:r.route_long_name||''}]));
 const tripRoutes=Object.fromEntries(rows(zip,'trips.txt').map(t=>[t.trip_id,t.route_id]));
 const stops=rows(zip,'stops.txt').map(s=>({id:s.stop_id,name:s.stop_name,lat:Number(s.stop_lat),lon:Number(s.stop_lon),code:s.stop_code||''})).filter(s=>Number.isFinite(s.lat)&&Number.isFinite(s.lon));
 staticData={stops,routes,tripRoutes,loadedAt:Date.now(),error:null};
 }catch(e){staticData.error=e.message;}finally{staticPending=null;}})();
 return staticPending;
}
async function loadVehicles(){
 if(livePending)return livePending;
 livePending=(async()=>{try{
 const msg=GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(await getBuf(LIVE));
 const data=(msg.entity||[]).filter(e=>e.vehicle?.position).map(e=>{
 const v=e.vehicle,p=v.position,t=v.trip||{};
 const lat=Number(p.latitude),lon=Number(p.longitude);
 if(!Number.isFinite(lat)||!Number.isFinite(lon))return null;
 const routeId=t.routeId||staticData.tripRoutes[t.tripId]||'';
 return {id:v.vehicle?.id||e.id,lat,lon,bearing:p.bearing??null,routeId,line:staticData.routes[routeId]?.shortName||routeId||'?',tripId:t.tripId||'',timestamp:v.timestamp?Number(v.timestamp.toString()):null};
 }).filter(Boolean);
 vehiclesCache={data,fetchedAt:Date.now(),feedTimestamp:msg.header?.timestamp?Number(msg.header.timestamp.toString()):null,error:null};
 }catch(e){vehiclesCache.error=e.message;}finally{livePending=null;}})();return livePending;
}
async function loadUpdates(){
 if(updatesPending)return updatesPending;
 updatesPending=(async()=>{try{
 const msg=GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(await getBuf(TRIPS));
 const byStop={};
 for(const e of msg.entity||[]){const t=e.tripUpdate;if(!t)continue;
 const routeId=t.trip?.routeId||staticData.tripRoutes[t.trip?.tripId]||'';
 for(const u of t.stopTimeUpdate||[]){const stopId=u.stopId;if(!stopId)continue;
 const tm=u.arrival?.time||u.departure?.time;if(!tm)continue;
 const when=Number(tm.toString());if(!Number.isFinite(when))continue;
 (byStop[stopId]??=[]).push({line:staticData.routes[routeId]?.shortName||routeId||'?',when});
 }}
 for(const k of Object.keys(byStop))byStop[k].sort((a,b)=>a.when-b.when);
 updatesCache={byStop,fetchedAt:Date.now(),error:null};
 }catch(e){updatesCache.error=e.message;}finally{updatesPending=null;}})();return updatesPending;
}
app.use(express.static('.'));
app.get('/api/vehicles',async(req,res)=>{if(Date.now()-vehiclesCache.fetchedAt>45000)await loadVehicles();res.json({vehicles:vehiclesCache.data,updatedAt:vehiclesCache.fetchedAt||null,feedTimestamp:vehiclesCache.feedTimestamp,error:vehiclesCache.error,staticError:staticData.error});});
app.get('/api/stops',async(req,res)=>{if(!staticData.loadedAt)await loadStatic();res.json({stops:staticData.stops,routes:staticData.routes,updatedAt:staticData.loadedAt,error:staticData.error});});
app.get('/api/arrivals/:stopId',async(req,res)=>{if(Date.now()-updatesCache.fetchedAt>45000)await loadUpdates();res.json({arrivals:(updatesCache.byStop[req.params.stopId]||[]).filter(x=>x.when>Date.now()/1000-60).slice(0,15),updatedAt:updatesCache.fetchedAt,error:updatesCache.error});});
app.get('/api/status',(req,res)=>res.json({staticLoaded:!!staticData.loadedAt,staticError:staticData.error,vehiclesUpdatedAt:vehiclesCache.fetchedAt,vehiclesError:vehiclesCache.error}));
app.listen(PORT,()=>{console.log('Roma Bus Radar listening on '+PORT);loadStatic();});
