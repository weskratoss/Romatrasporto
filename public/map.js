const $=id=>document.getElementById(id);
if(!window.L){$('notice').textContent='Impossibile caricare la mappa. Verifica la connessione e ricarica.';$('count').textContent='Mappa non disponibile';$('refresh').onclick=()=>location.reload();}
else init();
function init(){
 const map=L.map('map',{preferCanvas:true}).setView([41.9028,12.4964],12);
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(map);
 const pins=L.layerGroup().addTo(map),dots=L.layerGroup().addTo(map);
 let vehicles=[], stops=[], show=true;
 const fmt=(t,details={dateStyle:'short',timeStyle:'medium'})=>new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',...details}).format(t*1000);
 const el=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
 const req=async p=>{const r=await fetch(p,{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);return r.json();};
 function popup(s){const box=el('div','');box.append(el('strong',s.name),el('div','Palina: '+s.code),el('div','Linee programmate: '+(s.lines.join(', ')||'non disponibili')));const button=el('button','Mostra arrivi');button.type='button';const out=el('div','');out.setAttribute('aria-live','polite');box.append(button,out);
  button.onclick=async()=>{button.disabled=true;out.textContent='Caricamento…';try{const d=await req('/api/arrivals/'+encodeURIComponent(s.id));out.textContent=(d.mode==='live'?'LIVE: previsioni aggiornate il ':'TEST: previsioni registrate il ')+fmt(d.feedTimestamp)+'.';if(!d.arrivals.length){out.append(el('div','Nessuna previsione disponibile nel campione.'));return;}const list=el('ul','');for(const a of d.arrivals)list.append(el('li',`${fmt(a.when,{hour:'2-digit',minute:'2-digit'})} · ${a.line}${a.headsign?' → '+a.headsign:''}`));out.append(list);}catch{out.textContent='Arrivi non disponibili.';}finally{button.disabled=false;}};return box;
 }
 function draw(){pins.clearLayers();dots.clearLayers();const q=$('filter').value.trim().toUpperCase(),zoom=map.getZoom(),bounds=map.getBounds();const vv=vehicles.filter(v=>!q||v.line.toUpperCase()===q);let n=0;
  for(const v of vv){if(!bounds.contains([v.lat,v.lon]))continue;
   const info=el('div','');info.append(el('strong','Linea '+v.line),el('div','Veicolo '+v.id),el('div',v.timestamp?'Posizione registrata: '+fmt(v.timestamp):'Orario non disponibile'));
   if(zoom<14&&!q)L.circleMarker([v.lat,v.lon],{radius:4,color:'#fff',weight:1,fillColor:'#0963ad',fillOpacity:.95}).bindPopup(info).addTo(pins);
   else {const label=el('div',v.line.slice(0,6));label.className='bus';L.marker([v.lat,v.lon],{title:'Linea '+v.line,icon:L.divIcon({className:'',html:label,iconSize:[28,28],iconAnchor:[14,14]})}).bindPopup(info).addTo(pins);}
  }
  if(show&&(zoom>=15||q))for(const s of stops){if(q&&!s.lines.some(l=>l.toUpperCase()===q))continue;if(!bounds.contains([s.lat,s.lon]))continue;L.circleMarker([s.lat,s.lon],{radius:5,color:'#633405',weight:1,fillColor:'#ffb449',fillOpacity:1}).bindPopup(()=>popup(s),{autoPan:false}).addTo(dots);n++;}
  $('count').textContent=`${vv.length} veicoli nel campione · ${show&&zoom<15&&!q?'Zoom + per vedere le fermate':n+' fermate in vista'}`;
 }
 async function load(){try{const [v,s]=await Promise.all([req('/api/vehicles'),req('/api/stops')]);vehicles=v.vehicles;stops=s.stops;$('mode').textContent=v.mode==='live'?'LIVE':'TEST';$('mode').style.background=v.mode==='live'?'#14685c':''; $('notice').textContent=(v.mode==='live'?'Feed aggiornato il ':'Posizioni TEST registrate il ')+fmt(v.feedTimestamp)+' (ora di Roma).'+(v.mode==='live'?'':' Non in tempo reale.'+(v.warning?' LIVE non disponibile: '+v.warning+'.':''));draw();}catch(e){vehicles=[];draw();$('mode').textContent='OFFLINE';$('notice').textContent='Dati non disponibili: '+e.message;}}
 $('filter').addEventListener('input',draw);$('stops').onclick=()=>{show=!show;$('stops').setAttribute('aria-pressed',String(show));draw();};$('refresh').onclick=load;map.on('moveend',draw);let busy=false;const refresh=async()=>{if(busy)return;busy=true;try{await load();}finally{busy=false;}};$('refresh').onclick=refresh;refresh();setInterval(refresh,60000);
}
