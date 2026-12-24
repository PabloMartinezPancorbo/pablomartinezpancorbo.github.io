# more bus lines: blue city lines that meet at Plaza de Castilla, and green intercity ones as far as the edge of the map
import json,gzip,struct,math,heapq,collections,re,numpy as np
from pmtiles.reader import Reader,MmapSource,all_tiles
import mapbox_vector_tile as mv
R='/home/claude/pablomartinezpancorbo.github.io/madrid-libre/'
J=json.load(open(R+'city.json'));b=gzip.decompress(open(R+'city/net.bin','rb').read());n=struct.unpack('<I',b[:4])[0];H=json.loads(b[4:4+n]);A={k:np.frombuffer(b,'<'+t if t!='u1' else 'u1',l,4+n+o) for k,t,o,l in H['bufs']}
KX=111320*math.cos(math.radians(40.418));KY=111050;M=lambda a,b:((b+3.69308)*KX,(a-40.41932)*KY)
E=[(e[0],e[1],[(e[7][k],e[7][k+1]) for k in range(0,len(e[7]),2)],e[4]) for e in J['edges']];o=0;P=[]
for k in range(len(A['a'])):
  c=int(A['cnt'][k])
  if A['tw'][k]>=0:p=P[A['tw'][k]][::-1]
  else:p=[tuple(v/10) for v in np.cumsum(A['pt'][o:o+2*c].reshape(-1,2),0)];o+=2*c
  P.append(p);E.append((int(A['a'][k]),int(A['b'][k]),p,A['w'][k]/10))
E=[(a,b,p,sum(math.dist(p[k],p[k+1]) for k in range(len(p)-1)),w) for a,b,p,w in E];out=collections.defaultdict(list);grid=collections.defaultdict(set)
for i,e in enumerate(E):
  out[e[0]].append(i);p=e[2]
  for k in range(len(p)-1):
    m=int(math.dist(p[k],p[k+1])/20)+1
    for q in range(m+1):grid[(int((p[k][0]+(p[k+1][0]-p[k][0])*q/m)//40),int((p[k][1]+(p[k+1][1]-p[k][1])*q/m)//40))].add(i)
def snap(x,y,mx=30):
  best=(1e9,);gx,gy=int(x//40),int(y//40)
  for i in set().union(*(grid[(gx+a,gy+b)] for a in(-1,0,1) for b in(-1,0,1))):
    a,b,p,L,w=E[i];s=0
    for k in range(len(p)-1):
      (x1,y1),(x2,y2)=p[k],p[k+1];l=math.dist(p[k],p[k+1])
      if l<.01:continue
      t=max(0,min(1,((x-x1)*(x2-x1)+(y-y1)*(y2-y1))/l/l));dx=x-x1-(x2-x1)*t;dy=y-y1-(y2-y1)*t;d=math.hypot(dx,dy);side=(x2-x1)*dy-(y2-y1)*dx;c=d+(0 if side<=0 else 14)+(0 if w>=2.4 else 8)
      if c<best[0]:best=(c,i,s+l*t,d)
      s+=l
  return best if best[0]<mx else None
def dij(i,s0,lim):
  d={E[i][1]:E[i][3]-s0};h=[(d[E[i][1]],E[i][1])]
  while h:
    c,n=heapq.heappop(h)
    if c>d[n] or c>lim:continue
    for j in out[n]:
      v=c+E[j][3]
      if v<d.get(E[j][1],1e9):d[E[j][1]]=v;heapq.heappush(h,(v,E[j][1]))
  return d
S={};cache={}
def dist(a,b):
  p,q=S[a],S[b]
  if p[1]==q[1] and q[2]>p[2]+5:return q[2]-p[2]
  if a not in cache:cache[a]=dij(p[1],p[2],2600)
  return cache[a].get(E[q[1]][0],1e9)+q[2]
# route shapes and stops, whole city
r=Reader(MmapSource(open('/home/claude/dl/raw/tr.pmtiles','rb')));h=r.header();N=2**h['max_zoom'];st={};ln=collections.defaultdict(list)
def ll(tx,ty,x,y):return M(math.degrees(math.atan(math.sinh(math.pi*(1-2*(ty+y/4096)/N)))),(tx+x/4096)/N*360-180)
for (z,tx,ty),d in all_tiles(r.get_bytes):
  if z!=h['max_zoom']:continue
  t=mv.decode(gzip.decompress(d),default_options={'y_coord_down':True})
  for f in t.get('emt_stops',{'features':[]})['features']:
    if f['geometry']['type']=='Point':st[f['properties'].get('stop_id')]=(ll(tx,ty,*f['geometry']['coordinates']),f['properties']['stop_name'])
  for f in t.get('emt_lines',{'features':[]})['features']:
    g=f['geometry']
    for c in(g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']]):ln[(f['properties']['route_short_name'],f['properties']['route_long_name'])].append([ll(tx,ty,*q) for q in c])
print(len(st),len(ln));fix=lambda s:re.sub(r'\bDe (La|Los|Las|El)\b',lambda m:'de '+m[1].lower(),s).replace(' De ',' de ').replace(' Del ',' del ').replace(' Y ',' y ')
for k,((x,y),nm) in st.items():
  q=snap(x,y)
  if q and E[q[1]][3]>8:S[k]=(nm,q[1],max(4,min(E[q[1]][3]-3,q[2])),x,y)
want='42 49 66 67 70 107 124 129 134 135 173 174 175 176 177 178'.split();L=[]
for (n_,name),segs in sorted(ln.items()):
  if n_ not in want:continue
  sg=[(c[k],c[k+1]) for c in segs for k in range(len(c)-1)];a=np.array(sg);
  def dl(x,y):
    p=a[:,0];v=a[:,1]-p;w=np.array([x,y])-p;t=np.clip((w*v).sum(1)/np.maximum((v*v).sum(1),1e-9),0,1);return np.hypot(*(w-v*t[:,None]).T).min()
  c=[k for k in S if dl(*S[k][3:5])<14];left=set(c);dirs=[]
  for _ in(0,1):
    best=[]
    starts=[s for s in left if 'castilla' in S[s][0].lower()][:5]+sorted(left,key=lambda s:-math.hypot(S[s][3]-350,S[s][4]-5350))[:4]
    for s in starts:
      ch=[s];rem=left-{s};
      while rem:
        t=min(rem,key=lambda k:dist(ch[-1],k));d=dist(ch[-1],t)
        if d>1500:break
        if any(math.hypot(S[t][3]-S[o][3],S[t][4]-S[o][4])<60 for o in ch[:-1]):rem.discard(t);continue
        ch.append(t);rem.discard(t)
      if len(ch)>len(best):best=ch
    if len(best)<5:break
    dirs.append(best);left-=set(best)
  for d in dirs:
    d=[k for i,k in enumerate(d) if not i or S[k][0]!=S[d[i-1]][0]];L.append([n_,name,d,0]);print(n_,name,len(c),len(d),S[d[0]][0],'>',S[d[-1]][0],[round(dist(d[i],d[i+1])) for i in range(len(d)-1)][:40])
# green ones: way points in the map, then the road out of it
W={'dars':(40.46790,-3.68905),'dars2':(40.46820,-3.68790),'paz':(40.48090,-3.68870),'fue':(40.49600,-3.69150),'tab':(40.50650,-3.67250),'a1':(40.53300,-3.64700),'a1b':(40.50400,-3.65700),'m607':(40.52200,-3.70800),'sinesio':(40.47600,-3.67100)}
G=[('151','Plaza de Castilla - Alcobendas','a1'),('171','Plaza de Castilla - Tres Cantos','m607'),('191','Plaza de Castilla - Buitrago del Lozoya','a1'),('197','Plaza de Castilla - Torrelaguna','a1'),('721','Plaza de Castilla - Colmenar Viejo','m607')]
def near(la,lo,mx=400,fast=None):
  x,y=M(la,lo);best=None
  for i in range(len(E)):
    a,b_,p,Le,w=E[i]
    if Le<12:continue
    d=min(math.hypot(q[0]-x,q[1]-y) for q in p)
    if best is None or d<best[0]:best=(d,i)
  return best
for k,v in W.items():
  d,i=near(*v);print(k,round(d),i,E[i][3],'w',E[i][4],[round(c) for c in E[i][2][0]],H['names'][A['name'][i-len(J['edges'])]-len(J['names'])] if i>=len(J['edges']) and A['name'][i-len(J['edges'])]>=len(J['names']) else '')
import pickle;pickle.dump((S,L,E),open('bus2.pkl','wb'))
