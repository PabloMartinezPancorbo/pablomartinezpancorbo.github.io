import gzip,math,collections,json,pickle
from pmtiles.reader import Reader,MmapSource,all_tiles
import mapbox_vector_tile as m
r=Reader(MmapSource(open('/home/claude/dl/raw/tr.pmtiles','rb')));h=r.header()
n=2**h['max_zoom'];st={};ln=collections.defaultdict(list);ex=None
def ll(tx,ty,x,y):return round(math.degrees(math.atan(math.sinh(math.pi*(1-2*(ty+y/4096)/n)))),6),round((tx+x/4096)/n*360-180,6)
for (z,tx,ty),d in all_tiles(r.get_bytes):
  if z!=h['max_zoom']:continue
  t=m.decode(gzip.decompress(d),default_options={'y_coord_down':True})
  for f in t.get('emt_stops',{'features':[]})['features']:
    if f['geometry']['type']!='Point':continue
    a,b=ll(tx,ty,*f['geometry']['coordinates'])
    if -3.7205<b<-3.680 and 40.4068<a<40.4288:st[f['properties'].get('stop_id')]=(a,b,f['properties'])
  for f in t.get('emt_lines',{'features':[]})['features']:
    g=f['geometry'];cs=g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']]
    for c in cs:
      p=[ll(tx,ty,*q) for q in c]
      if any(-3.7205<b<-3.680 and 40.4068<a<40.4288 for a,b in p):ln[json.dumps(f['properties'],ensure_ascii=False)].append(p)
print(len(st));[print(k,v) for k,v in list(st.items())[:4]]
print(len(ln));[print(k[:260],len(v)) for k,v in list(ln.items())[:12]]
print(sorted({json.loads(k).get('route_short_name') for k in ln}))
pickle.dump((st,dict(ln)),open('/home/claude/emt.pkl','wb'))
