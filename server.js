import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url));
const stops=JSON.parse(read('./data/stops.json'));
const {vehicles,...vehicleStatus}=JSON.parse(read('./data/vehicles.json'));
const {arrivals,...updateStatus}=JSON.parse(read('./data/updates.json'));
const files=new Map([['/', ['index.html','text/html']],['/index.html',['index.html','text/html']],['/map.js',['map.js','text/javascript']]]);
const json=(res,obj,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj));};
createServer((req,res)=>{
 if(req.method!=='GET')return json(res,{error:'Metodo non supportato'},405);
 const p=(req.url||'/').split('?')[0];
 if(p==='/api/status')return json(res,{configuredMode:'test',vehicles:vehicleStatus,updates:updateStatus,stops:stops.length});
 if(p==='/api/vehicles')return json(res,{...vehicleStatus,vehicles,error:null});
 if(p==='/api/stops')return json(res,{stops,error:null});
 if(p==='/api/updates/status')return json(res,{...updateStatus,error:null});
 if(p.startsWith('/api/arrivals/')){
  let id;try{id=decodeURIComponent(p.slice(14));}catch{return json(res,{error:'Codice fermata non valido'},400);}
  return json(res,{mode:'test',feedTimestamp:updateStatus.feedTimestamp,arrivals:Object.hasOwn(arrivals,id)?arrivals[id].slice(0,12):[],error:null});
 }
 if(files.has(p)){const [f,t]=files.get(p);res.writeHead(200,{'Content-Type':t+'; charset=utf-8'});return res.end(read('./public/'+f));}
 json(res,{error:'Pagina non trovata'},404);
}).listen(Number(process.env.PORT||3000),'0.0.0.0');
