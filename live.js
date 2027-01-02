const base='https://romamobilita.it/sites/default/files/rome_rtgtfs_';
const names={vehicles:'vehicle_positions',updates:'trip_updates'};
const str=b=>Buffer.isBuffer(b)?b.toString('utf8'):'';
function fields(b){
 if(!Buffer.isBuffer(b))throw Error('Formato Protobuf non valido');
 let i=0;
 function num(){let n=0n;for(let s=0n;s<70n;s+=7n){if(i>=b.length)throw Error('Protobuf incompleto');const c=b[i++];n|=BigInt(c&127)<<s;if(c<128)return Number(n);}throw Error('Varint non valido');}
 const out=[];
 while(i<b.length){const tag=num(),k=Math.floor(tag/8),w=tag%8;if(!k)throw Error('Campo non valido');if(w===0){out.push([k,num()]);continue;}
  const len=w===2?num():w===1?8:w===5?4:-1;if(len<0||i+len>b.length)throw Error('Protobuf incompleto o non valido');out.push([k,b.subarray(i,i+=len)]);
 }return out;
}
const obj=(b=Buffer.alloc(0))=>Object.fromEntries(fields(b));
export function decode(raw,kind,clock=Date.now()){
 const parts=fields(raw),h=obj(parts.find(([k])=>k===1)?.[1]);
 if(!['1.0','2.0'].includes(str(h[1]))||!Number.isSafeInteger(h[3])||h[2])throw Error('Intestazione GTFS-RT non valida o feed differenziale');
 const age=Math.floor(clock/1000)-h[3];
 if(age>180||age< -30)throw Error('Timestamp GTFS-RT fuori soglia ('+age+' s)');
 const entries=parts.filter(([k])=>k===2),vehicles=[],arrivals=Object.create(null);
 for(const [,b] of entries){const e=obj(b);if(e[2])continue;
  if(kind==='vehicles'&&e[4]){const v=obj(e[4]),p=obj(v[2]),t=obj(v[1]);if(!Buffer.isBuffer(p[1])||p[1].length!==4||!Buffer.isBuffer(p[2])||p[2].length!==4)continue;
   const lat=p[1].readFloatLE(),lon=p[2].readFloatLE();if(!(Math.abs(lat)<=90&&Math.abs(lon)<=180&&(lat||lon)))continue;
   if(v[5]&&(v[5]<clock/1000-180||v[5]>clock/1000+30))continue;
   vehicles.push({id:str(obj(v[8])[1])||str(e[1]),line:str(t[5])||'?',tripId:str(t[1]),lat,lon,timestamp:v[5]||null});
  }
  if(kind==='updates'&&e[3]){const u=fields(e[3]),t=obj(u.find(([k])=>k===1)?.[1]);if([3,7].includes(t[4]))continue;
   for(const [k,val] of u){if(k!==2)continue;const s=obj(val),id=str(s[4]),when=obj(s[2])[2]||obj(s[3])[2];if(!id||s[5]||!Number.isSafeInteger(when)||when<clock/1000)continue;
    (arrivals[id]??=[]).push({line:str(t[5])||'?',when});
   }
  }
 }
 if(kind==='vehicles'&&!vehicles.length)throw Error('Nessuna posizione recente valida');
 if(kind==='updates')for(const list of Object.values(arrivals))list.sort((a,b)=>a.when-b.when);
 return {mode:'live',feedTimestamp:h[3],partial:false,entities:entries.length,warning:null,...(kind==='vehicles'?{vehicles}:{arrivals})};
}
export function createReader(fixtures,fetcher=fetch,clock=Date.now,enabled=process.env.DATA_MODE!=='test'){
 const cache={},pending={};
 return async function load(kind){
  const fallback=warning=>({...fixtures[kind],warning});
  if(!enabled)return fallback(null);
  if(cache[kind]&&clock()-cache[kind].at<55000){const d=cache[kind].data;return d.mode==='live'&&clock()/1000-d.feedTimestamp>180?fallback('Ultimo feed oltre 180 s'):d;}
  if(pending[kind])return pending[kind];
  pending[kind]=(async()=>{let data,httpStatus=null;
   try{const r=await fetcher(base+names[kind]+'_feed.pb',{signal:AbortSignal.timeout(8000)});httpStatus=r.status;if(!r.ok)throw Error('HTTP '+r.status);
    if(/text\/html/i.test(r.headers.get('content-type')||''))throw Error('La sorgente ha restituito HTML');
    const parts=[];let bytes=0;for await(const chunk of r.body){bytes+=chunk.length;if(bytes>8*1024*1024)throw Error('Feed oltre 8 MB');parts.push(chunk);}
    data=decode(Buffer.concat(parts),kind,clock());
   }catch(e){data=fallback(e.message);}
   data={...data,httpStatus};cache[kind]={at:clock(),data};return data;
  })().finally(()=>{delete pending[kind];});return pending[kind];
 };
}
