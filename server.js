import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {createReader} from './live.js';
const read=p=>readFileSync(new URL(p,import.meta.url));
const stops=JSON.parse(read('./data/stops.json'));
const load=createReader({vehicles:JSON.parse(read('./data/vehicles.json')),updates:JSON.parse(read('./data/updates.json'))});
const files=new Map([['/', ['index.html','text/html']],['/index.html',['index.html','text/html']],['/map.js',['map.js','text/javascript']]]);
const json=(res,obj,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj));};
const meta=({vehicles,arrivals,...data})=>data;
createServer(async(req,res)=>{try{
 if(req.method!=='GET')return json(res,{error:'Metodo non supportato'},405);
 const p=(req.url||'/').split('?')[0];
 if(p==='/api/status'){const [v,u]=await Promise.all([load('vehicles'),load('updates')]);return json(res,{configuredMode:process.env.DATA_MODE==='test'?'test':'live',vehicles:meta(v),updates:meta(u),stops:stops.length});}
 if(p==='/api/vehicles')return json(res,{...await load('vehicles'),error:null});
 if(p==='/api/stops')return json(res,{stops,error:null});
 if(p==='/api/updates/status')return json(res,{...meta(await load('updates')),error:null});
 if(p.startsWith('/api/arrivals/')){
  let id;try{id=decodeURIComponent(p.slice(14));}catch{return json(res,{error:'Codice fermata non valido'},400);}
  const d=await load('updates'),a=Object.hasOwn(d.arrivals,id)?d.arrivals[id]:[];
  return json(res,{...meta(d),arrivals:(d.mode==='live'?a.filter(x=>x.when>=Date.now()/1000):a).slice(0,12),error:null});
 }
 if(files.has(p)){const [f,t]=files.get(p);res.writeHead(200,{'Content-Type':t+'; charset=utf-8','Cache-Control':'no-cache'});return res.end(read('./public/'+f));}
 json(res,{error:'Pagina non trovata'},404);
}catch(e){console.error(e.message);if(!res.headersSent)json(res,{error:'Errore interno'},500);else res.end();}}).listen(Number(process.env.PORT||3000),'0.0.0.0');
