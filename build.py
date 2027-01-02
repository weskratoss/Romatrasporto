import csv,json,struct,collections,sys,math
from pathlib import Path
src=Path(sys.argv[1]); out=Path(__file__).parent/'data'
def rows(n):
 with (src/(n+'.txt')).open(encoding='utf-8-sig',newline='') as f:
  yield from csv.DictReader(f)
def save(n,obj):
 (out/(n+'.json')).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'),allow_nan=False),encoding='utf-8')
routes={x['route_id']:x['route_short_name'] or x['route_id'] for x in rows('routes')}
trips={x['trip_id']:(x['route_id'],x['trip_headsign']) for x in rows('trips')}
stops={}
for x in rows('stops'):
 try:
  a,b=float(x['stop_lat']),float(x['stop_lon']); assert -90<=a<=90 and -180<=b<=180
 except (ValueError,AssertionError,TypeError): continue
 k=x['stop_id']; stops[k]={'id':k,'name':x['stop_name'],'code':x['stop_code'] or k,'lat':a,'lon':b}
links=collections.defaultdict(set)
with (src/'stop_times.txt').open(encoding='utf-8-sig',newline='') as f:
 reader=csv.reader(f); h=next(reader); ti,si=h.index('trip_id'),h.index('stop_id')
 for r in reader:
  if len(r)<=max(ti,si):continue
  tr=trips.get(r[ti]); sid=r[si]
  if tr and sid in stops:links[sid].add(routes.get(tr[0],tr[0]))
for k,s in stops.items():s['lines']=sorted(links[k],key=lambda x:(not x.isdigit(),int(x) if x.isdigit() else x.casefold(),x))
save('stops',list(stops.values()))
def fields(b):
 i=0
 def read():
  nonlocal i
  n=0
  for j in range(0,70,7):
   if i>=len(b):raise EOFError
   c=b[i];i+=1;n|=(c&127)<<j
   if c<128:return n
  raise ValueError('varint')
 while i<len(b):
  tag=read(); k,w=divmod(tag,8)
  if w==0:v=read()
  else:
   n=read() if w==2 else {1:8,5:4}[w]
   if i+n>len(b):raise EOFError
   v=b[i:i+n];i+=n
  yield k,v
D=lambda b:dict(fields(b))
T=lambda b:b.decode('utf-8') if b else ''
def feed(kind):
 h=None; es=[];partial=False
 try:
  for k,v in fields((src/f'rome_rtgtfs_{kind}_feed.pb').read_bytes()):
   if k==1:h=D(v)
   if k==2:es.append(D(v))
 except EOFError:partial=True
 assert h and h.get(3) and es
 return {'mode':'test','entities':len(es),'partial':partial,'feedTimestamp':h[3]},es

def trip(t):
 tid=T(t.get(1)); info=trips.get(tid,('','')); rid=T(t.get(5)) or info[0]
 return tid,routes.get(rid,rid) or '?',info[1] if rid==info[0] else ''
vm, vs=feed('vehicle_positions'); us, ue=feed('trip_updates'); arr=collections.defaultdict(list); vehicles=[]
for e in vs:
 if 4 not in e or e.get(2):continue
 v=D(e[4]); p=D(v.get(2,b''));
 if 1 not in p or 2 not in p:continue
 a,b=[struct.unpack('<f',p[i])[0] for i in (1,2)]
 if not (-90<=a<=90 and -180<=b<=180 and (a or b)):continue
 tid,line,_=trip(D(v.get(1,b''))); vehicles.append(dict(id=T(D(v.get(8,b'')).get(1)) or T(e.get(1)),lat=a,lon=b,line=line,timestamp=v.get(5),tripId=tid))
for e in ue:
 if 3 not in e or e.get(2):continue
 u=list(fields(e[3]));t=D(dict(u).get(1,b''));tid,line,headsign=trip(t)
 if t.get(4) in (3,7):continue
 for key,val in u:
  if key!=2:continue
  s=D(val); sid=T(s.get(4));when=D(s.get(2,b'')).get(2) or D(s.get(3,b'')).get(2)
  if sid in stops and when and when>=us['feedTimestamp'] and s.get(5,0)==0:arr[sid].append(dict(line=line,when=when,headsign=headsign))
for a in arr.values():a.sort(key=lambda x:x['when'])
save('vehicles',dict(vm,vehicles=vehicles));save('updates',dict(us,arrivals=arr));print('stops',len(stops),'linked',len(links),'line64',sum('64' in s['lines'] for s in stops.values()),'vehicles',len(vehicles),'updates',us,'arrivals stops',len(arr),'example',next(iter(arr)))
