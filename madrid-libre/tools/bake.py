import pickle,math,re,json,random,collections,gzip,base64,time
import numpy as np,shapely
from shapely import STRtree
from shapely.geometry import *
from shapely.ops import unary_union,polygonize,substring
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
import mapbox_earcut as ec
random.seed(7);T0=time.time()
def log(*a):print(f'[{time.time()-T0:5.0f}s]',*a,flush=True)
LA0,LO0=40.41932,-3.69308
KX=111320*math.cos(math.radians(40.418));KY=111050
def M(la,lo):return ((lo-LO0)*KX,(la-LA0)*KY)
res,(x0,y0,x1,y1)=pickle.load(open('city.pkl','rb'));EXT=box(x0,y0,x1,y1)
ages=[(g,p) for g,p in res['building_age']];at=STRtree([g for g,p in ages])
# ---------- parts
P=[]
for g,p in res['building_height']:
  if not EXT.contains(g.centroid):continue
  for q in getattr(g,'geoms',[g]):
    if q.geom_type!='Polygon' or q.area<5 or p['height_m']<2.2:continue
    P.append([q,p['ground_elevation_m'],p['height_m']])
log('parts',len(P))
# terrain
C=np.array([[q.centroid.x,q.centroid.y] for q,_,_ in P]);Z=np.array([e for _,e,_ in P]);kd=cKDTree(C)
_,ix=kd.query(C,9);med=np.median(Z[ix],1);Z=np.where(abs(Z-med)>4,med,Z)
CS=16;nx=int((x1-x0)//CS)+2;ny=int((y1-y0)//CS)+2
num=np.zeros((ny,nx));den=np.zeros((ny,nx))
gx=((C[:,0]-x0)/CS);gy=((C[:,1]-y0)/CS)
A=np.array([q.area for q,_,_ in P]);w=np.minimum(A,300)
for a,b in((0,0),(0,1),(1,0),(1,1)):
  i=(gy.astype(int)+a).clip(0,ny-1);j=(gx.astype(int)+b).clip(0,nx-1);ww=w*(1-abs(gy-i))*(1-abs(gx-j));np.add.at(num,(i,j),ww*Z);np.add.at(den,(i,j),ww)
H=None
for s in(12,6,3,1.6):
  n=gaussian_filter(num,s);d=gaussian_filter(den,s);v=n/np.maximum(d,1e-9);k=np.clip(d/ (3 if s<12 else 1e-9),0,1)
  H=v if H is None else H*(1-k)+v*k
H=gaussian_filter(H,1.0)
def hz(x,y):
  a=min(max((x-x0)/CS,0),nx-1.001);b=min(max((y-y0)/CS,0),ny-1.001);i=int(a);j=int(b);u=a-i;v=b-j
  return (H[j,i]*(1-u)+H[j,i+1]*u)*(1-v)+(H[j+1,i]*(1-u)+H[j+1,i+1]*u)*v
Z00=hz(0,0);H-=Z00;log('terrain',H.min(),H.max(),'slope max',np.abs(np.diff(H,axis=1)).max()/CS)
# simplify
gs=shapely.simplify(np.array([q for q,_,_ in P]),0.3)
B=[]
for g,(q,e,h) in zip(gs,P):
  if g.is_empty or g.geom_type!='Polygon':g=q
  g=g.buffer(0)
  if g.geom_type!='Polygon' or g.area<5:continue
  c=g.representative_point();cand=[i for i in at.query(c) if ages[i][0].contains(c)]
  bi=cand[0] if cand else -1;p=ages[bi][1] if cand else {}
  # top relative to smoothed terrain
  B.append(dict(g=g,bi=bi,top=(e-Z00)+h,h=h,y=p.get('construction_start_year') or 0,ye=p.get('construction_end_year') or 0,u=p.get('use') or '',c=c))
tree=STRtree([b['g'] for b in B]);U=unary_union([b['g'].buffer(.12,join_style=2) for b in B]).buffer(-.12,join_style=2)
free=EXT.difference(U);log('B',len(B))
voids=[g for g in getattr(free,'geoms',[free]) if g.geom_type=='Polygon'];street=[v for v in voids if v.area>4000];log('streetvoids',[round(v.area) for v in street])
SV=unary_union(street);shapely.prepare(SV)
aS=collections.defaultdict(float)
for b in B:aS[b['bi']]+=b['g'].area
def style(b):
  y=b['y'];u=b['u'];h=b['h'];big=aS[b['bi']]
  if b['bi']<0:return 5 if h<14 else 1
  if ('public' in u) and y<=1950 and big>1200:return 5
  if y>=1976 and ('office' in u or 'retail' in u or h>32):return 3
  if y>=1976:return 4
  if y>=1937:return 1 if (h>27 and y<1956) else (3 if ('office' in u and h>26) else 2)
  if h>26 or 'office' in u:return 1
  return 0
parts=[];nw=0
for bi,b in enumerate(B):
  g=shapely.geometry.polygon.orient(b['g']);st=style(b);seed=(b['bi']*7919+13)%251 if b['bi']>=0 else 100
  rings=[]
  for r in [g.exterior]+list(g.interiors):
    pts=list(r.coords)[:-1];R=[]
    for i,(ax,ay) in enumerate(pts):
      bx,by=pts[(i+1)%len(pts)];L=math.hypot(bx-ax,by-ay);typ=0;bot=None
      if L>.05:
        nxx,nyy=(by-ay)/L,-(bx-ax)/L
        bots=[];ts=[]
        for t in((.5,) if L<2 else (.15,.5,.85)):
          p=Point(ax+(bx-ax)*t+nxx*.45,ay+(by-ay)*t+nyy*.45);nb=[k for k in tree.query(p) if k!=bi and B[k]['g'].intersects(p)]
          if nb:k=max(nb,key=lambda k:B[k]['top']);bots.append(B[k]['top']);ts.append(3 if B[k]['bi']==b['bi'] else 0)
          else:bots.append(-999);ts.append(1 if SV.contains(p) else 2)
        k=int(np.argmin(bots));bot=bots[k];typ=ts[k]
        if bot==-999:bot=min(hz(ax,ay),hz(bx,by))-.6
        if bot>=b['top']-.15:typ=15;bot=0
        else:nw+=1
      else:typ=15;bot=0
      R.append((ax,ay,bot,typ))
    rings.append(R)
  hull=g.convex_hull.area;hip=1 if(b['bi']>=0 and st in(0,1,2) and not g.interiors and g.area/hull>.9 and g.area>70 and b['h']>8 and random.random()<.75) else 0
  parts.append((b['top'],st,seed,hip,rings))
log('walls',nw,'verts',sum(len(r) for p in parts for r in p[4]))
# ---------- roads
s=open('dl/raw/m.graphml').read()
keys=dict((a,b) for a,b in re.findall(r'<key id="(d\d+)" for="\w+" attr.name="(\w+)"',s))
nod={}
for m in re.finditer(r'<node id="(\d+)">(.*?)</node>',s,re.S):
  d=dict((keys[a],b) for a,b in re.findall(r'<data key="(d\d+)">([^<]*)',m[2]));nod[m[1]]=(M(float(d['y']),float(d['x'])),d.get('highway',''))
E=[];BX=EXT.buffer(-3)
for m in re.finditer(r'<edge source="(\d+)" target="(\d+)" id="\d+">(.*?)</edge>',s,re.S):
  a,b=m[1],m[2];pa,pb=nod[a][0],nod[b][0]
  if not(EXT.contains(Point(pa)) and EXT.contains(Point(pb))):continue
  d=dict((keys[k],v) for k,v in re.findall(r'<data key="(d\d+)">([^<]*)',m[3]))
  if d.get('tunnel') and d['tunnel']!='building_passage':continue
  ln=[M(float(q.split()[1]),float(q.split()[0])) for q in d['geometry'][12:-1].split(', ')] if 'geometry' in d else [pa,pb]
  L=LineString(ln)
  if not BX.contains(L):
    if not EXT.contains(L):continue
  la=re.findall(r'\d+',d.get('lanes',''));hw=re.findall(r'[a-z_]+',d.get('highway','residential'))[0];ow=d.get('oneway')=='True'
  nm=d.get('name','').replace('&apos;',"'").replace('&amp;','&')
  if nm.startswith('['):nm=re.findall(r"'([^']+)'",nm)[0]
  lanes=int(la[0]) if la else (2 if not ow else 1)
  E.append(dict(a=a,b=b,L=L,lanes=lanes,hw=hw,ow=ow,n=nm))
log('edges',len(E),collections.Counter(e['hw'] for e in E))
Uprep=U
seen={};uni=[]
for e in E:
  k=tuple(sorted((e['a'],e['b'])))+(round(e['L'].length),)
  if not e['ow'] and k in seen:e['w']=seen[k];continue
  L=e['L'];n=max(2,int(L.length/12));ds=[L.interpolate((i+.5)/n,normalized=True).distance(U) for i in range(n)]
  av=float(np.percentile(ds,30));base=e['lanes']*3.1/2+(2.1 if e['hw'] in('residential','living_street','tertiary') else .4)
  e['w']=max(1.9,min(base,av-1.7));e['av']=av;seen[k]=e['w'];uni.append(e)
RD=unary_union([e['L'].buffer(e['w'],quad_segs=5) for e in uni])
RD=RD.buffer(2.2,quad_segs=4).buffer(-2.2,quad_segs=4).difference(U.buffer(1.1,quad_segs=2)).simplify(.12)
RD=MultiPolygon([Polygon(g.exterior,[h for h in g.interiors if Polygon(h).area>14]) for g in getattr(RD,'geoms',[RD]) if g.area>40])
log('road area',RD.area,len(RD.geoms))
# ---------- parks
fc=list(polygonize(unary_union([e['L'] for e in uni])))
def face(la,lo):
  p=Point(M(la,lo));f=[g for g in fc if g.contains(p)];return f[0] if f else None
def rc(la1,lo1,la2,lo2):a=M(la1,lo1);b=M(la2,lo2);return box(min(a[0],b[0]),min(a[1],b[1]),max(a[0],b[0]),max(a[1],b[1]))
NR=[g for g in EXT.difference(RD.buffer(.1)).geoms]
def comp(la,lo):
  p=Point(M(la,lo));f=[g for g in NR if g.contains(p)];return f[0] if f else Point(0,0).buffer(.1)
PK=[comp(40.4150,-3.6865).intersection(rc(40.4096,-3.6890,40.4208,-3.6786)),comp(40.4112,-3.6908).intersection(rc(40.4096,-3.6935,40.4126,-3.6896)),rc(40.4193,-3.7156,40.4207,-3.7131),rc(40.4177,-3.7127,40.4191,-3.7113),rc(40.4226,-3.7134,40.4241,-3.7112),rc(40.4155,-3.7213,40.4205,-3.7156),comp(40.4240,-3.7170).intersection(rc(40.4210,-3.7195,40.4262,-3.7146))]
print([round(p.area) for p in PK])
PARK=unary_union(PK).intersection(EXT)
lake=rc(40.4159,-3.6846,40.41805,-3.68285).buffer(0)
paths=[]
def pt(w,*q):paths.append(LineString([M(*z) for z in q]).buffer(w))
pt(6,(40.4196,-3.6876),(40.4173,-3.6857));pt(5,(40.4192,-3.6845),(40.4130,-3.6852),(40.4096,-3.6858));pt(9,(40.4204,-3.6808),(40.4150,-3.6812),(40.4108,-3.6817),(40.4082,-3.6838))
pt(5,(40.4150,-3.6888),(40.4153,-3.6850),(40.4152,-3.6810));pt(4,(40.4115,-3.6884),(40.4120,-3.6850),(40.4135,-3.6822),(40.4150,-3.6812));pt(4,(40.4098,-3.6880),(40.4106,-3.6850),(40.4108,-3.6817));pt(4,(40.4173,-3.6885),(40.4173,-3.6852));pt(3.5,(40.4110,-3.6930),(40.4110,-3.6895))
paths.append(lake.buffer(9))
PATH=unary_union(paths)
GR=PARK.buffer(-3).difference(PATH).difference(RD.buffer(3.5)).difference(U.buffer(1.5)).difference(lake).simplify(.2)
lake=lake.difference(U)
PV=SV.buffer(.5).intersection(EXT).difference(RD).difference(GR).difference(lake).difference(U.buffer(-.4,join_style=2))
def tri(poly,col,maxc=CS):
  out=[]
  def rec(g,ax,ay,bx,by):
    if g.is_empty:return
    w=bx-ax;h=by-ay
    if w<=maxc and h<=maxc:
      for q in getattr(g,'geoms',[g]):
        if q.geom_type!='Polygon' or q.area<.02:continue
        q=q.simplify(.03);rs=[np.array(r.coords)[:-1] for r in [q.exterior]+list(q.interiors)]
        v=np.concatenate(rs);en=np.cumsum([len(r) for r in rs]).astype(np.uint32)
        if len(v)<3:continue
        t=ec.triangulate_float64(v,en);out.append((v,np.array(t)))
      return
    if w>=h:n=max(1,round(w/maxc/2))*maxc;rec(shapely.clip_by_rect(g,ax,ay,ax+n,by),ax,ay,ax+n,by);rec(shapely.clip_by_rect(g,ax+n,ay,bx,by),ax+n,ay,bx,by)
    else:n=max(1,round(h/maxc/2))*maxc;rec(shapely.clip_by_rect(g,ax,ay,bx,ay+n),ax,ay,bx,ay+n);rec(shapely.clip_by_rect(g,ax,ay+n,bx,by),ax,ay+n,bx,by)
  rec(poly.buffer(0),x0,y0,x0+nx*maxc,y0+ny*maxc)
  return out
G={k:tri(v,k) for k,v in dict(road=RD,pave=PV,grass=GR,water=lake).items()}
for k,v in G.items():log(k,sum(len(a) for a,_ in v),sum(len(t)//3 for _,t in v))
# ---------- crossings, lights, markings
o=open('dl/raw/m.osm').read();cr=[];tl=[]
for m in re.finditer(r'<node id="\d+" lat="([^"]+)" lon="([^"]+)">(.*?)</node>',o,re.S):
  p=M(float(m[1]),float(m[2]))
  if not EXT.contains(Point(p)):continue
  t=m[3]
  if '"highway" v="crossing"' in t or 'k="crossing"' in t and 'traffic_signals' in t:
    if 'v="unmarked"' not in t:cr.append(p)
  if '"highway" v="traffic_signals"' in t:tl.append(p)
rt=STRtree([e['L'] for e in uni]);RDp=RD;shapely.prepare(RD)
marks=[];zeb=[];lights=[]
def tang(L,d):
  a=L.interpolate(max(0,d-1.5));b=L.interpolate(min(L.length,d+1.5));l=math.hypot(b.x-a.x,b.y-a.y) or 1;return (b.x-a.x)/l,(b.y-a.y)/l
def quad(cx,cy,tx,ty,l,w):  # l along t
  nx_,ny_=-ty,tx;return [(cx+tx*l/2*s+nx_*w/2*q,cy+ty*l/2*s+ny_*w/2*q) for s,q in((-1,-1),(1,-1),(1,1),(-1,1))]
for p in cr:
  P_=Point(p);i=rt.nearest(P_);e=uni[i]
  if e['L'].distance(P_)>1.2 or any(math.hypot(p[0]-z[0],p[1]-z[1])<4.5 for z in zeb):continue
  d=e['L'].project(P_);t=tang(e['L'],d);n=(-t[1],t[0]);w=e['w'];zeb.append((p[0],p[1],t[0],t[1],w))
  k=-w+.5
  while k<w-.1:
    q=quad(p[0]+n[0]*k,p[1]+n[1]*k,t[0],t[1],3.4,.5)
    if RD.contains(Point(p[0]+n[0]*k,p[1]+n[1]*k)):marks.append(q)
    k+=1.0
zt=cKDTree(np.array([(z[0],z[1]) for z in zeb]))
nd=collections.Counter()
for e in uni:nd[e['a']]+=1;nd[e['b']]+=1
J=cKDTree(np.array([nod[k][0] for k,c in nd.items() if c>2]))
for e in uni:
  L=e['L'];n=e['lanes']
  if e['w']<2.8 or n<2:continue
  lw=3.1;tot=n*lw
  for j in range(1,n):
    off=-tot/2+j*lw
    if abs(off)>e['w']-.8:continue
    mid=(not e['ow'] and j==n//2);d=3
    while d<L.length-3:
      c=L.interpolate(d);t=tang(L,d);x=c.x-t[1]*off;y=c.y+t[0]*off
      if zt.query((x,y))[0]>5 and J.query((x,y))[0]>8.5:marks.append(quad(x,y,t[0],t[1],2.6 if not mid else 4.05,.13))
      d+=4 if mid else 6.5
  # stop line handled at lights
for p in tl:
  P_=Point(p);i=rt.nearest(P_);e=uni[i];L=e['L']
  if L.distance(P_)>1.5:continue
  t=tang(L,L.project(P_));w=e['w'];rr=(p[0]+t[1]*(w+.7),p[1]-t[0]*(w+.7))
  lights.append((rr[0],rr[1],t[0],t[1],p[0],p[1]))
  q=(p[0]-t[0]*3.2,p[1]-t[1]*3.2)
  if RD.contains(Point(q)):marks.append(quad(q[0],q[1],-t[1],t[0],2*w-.6,.4))
log('zebras',len(zeb),'lights',len(lights),'marks',len(marks))
# ---------- trees lamps parked
trees=[];lamps=[];parked=[];occ={}
def okk(x,y,r):
  i,j=int(x//4),int(y//4)
  for a in(-1,0,1):
    for b in(-1,0,1):
      for q in occ.get((i+a,j+b),()):
        if math.hypot(q[0]-x,q[1]-y)<r:return False
  return True
def put(x,y):occ.setdefault((int(x//4),int(y//4)),[]).append((x,y))
NB=[(M(40.41932,-3.69308),30),(M(40.41999,-3.68874),30),(M(40.4169,-3.7035),45),(M(40.4153,-3.6941),25),(M(40.4250,-3.6900),20)]
for e in uni:
  L=e['L'];d=6;k=0
  while d<L.length-5:
    c=L.interpolate(d);t=tang(L,d)
    for sd in(-1,1):
      x=c.x-t[1]*sd*(e['w']+1.0);y=c.y+t[0]*sd*(e['w']+1.0);p=Point(x,y)
      if RD.contains(p) or not EXT.contains(p) or any(math.hypot(x-a[0],y-a[1])<r for a,r in NB):continue
      du=p.distance(U)
      if du<1:continue
      if k%4==(1 if sd>0 else 3):
        if okk(x,y,14 if du>3 else 16) and zt.query((x,y))[0]>4:lamps.append((x,y,-t[1]*-sd,t[0]*-sd,1 if du>4 else 0));put(x,y)
      elif du>3.1 and okk(x,y,6.2) and zt.query((x,y))[0]>6:trees.append((x,y,random.random()));put(x,y)
    k+=1;d+=6
  if e['hw'] in('residential','living_street','tertiary') and e['w']>=(1.55*e['lanes']+1.5):
    d=9
    while d<L.length-9:
      if random.random()<.72:
        c=L.interpolate(d);t=tang(L,d);sd=1 if not e['ow'] else random.choice((1,-1));sd=-1 if random.random()<.75 else 1
        x=c.x-t[1]*sd*(e['w']-1.05);y=c.y+t[0]*sd*(e['w']-1.05)
        if zt.query((x,y))[0]>7 and J.query((x,y))[0]>11 and RD.contains(Point(x,y)):
          s_=1 if sd<0 or e['ow'] else -1;parked.append((x,y,t[0]*s_,t[1]*s_))
      d+=5.6
# medians & parks
gp=GR;shapely.prepare(gp);bx=GR.bounds
for _ in range(60000):
  x=random.uniform(bx[0],bx[2]);y=random.uniform(bx[1],bx[3])
  if okk(x,y,8.5) and gp.contains(Point(x,y)):trees.append((x,y,random.random()));put(x,y)
med=[Polygon(h) for g in RD.geoms for h in g.interiors if 200<Polygon(h).area<26000]
med=[m for m in med if m.intersection(U).area<40];mt=0
for m_ in med:
  q=m_.buffer(-2.2)
  if q.is_empty:continue
  a,b,c,d=q.bounds;y=b
  while y<d:
    x=a
    while x<c:
      xx=x+random.uniform(-1,1);yy=y+random.uniform(-1,1)
      if q.contains(Point(xx,yy)) and okk(xx,yy,6.5) and U.distance(Point(xx,yy))>3 and not any(math.hypot(xx-k[0],yy-k[1])<r for k,r in NB):trees.append((xx,yy,random.random()));put(xx,yy);mt+=1
      x+=7
    y+=7
lg={}
for a in lamps:lg.setdefault((int(a[0]//20),int(a[1]//20)),[]).append(a)
PZ=PV.difference(RD.buffer(6)).difference(U.buffer(1.3));shapely.prepare(PZ);n0=len(lamps)
for _ in range(260000):
  x=random.uniform(x0+5,x1-5);y=random.uniform(y0+5,y1-5);p=Point(x,y)
  if not PZ.contains(p):continue
  du=p.distance(U)
  if 2.3<du<11 or (du>=11 and random.random()<.5):continue
  i,j=int(x//20),int(y//20)
  if any(math.hypot(q[0]-x,q[1]-y)<19 for a in(-1,0,1) for b in(-1,0,1) for q in lg.get((i+a,j+b),())) or any(math.hypot(x-a[0],y-a[1])<r*.7 for a,r in NB) or not okk(x,y,2.5):continue
  q=(x,y,1,0,0);lamps.append(q);lg.setdefault((i,j),[]).append(q)
log('plaza lamps',len(lamps)-n0)
log('trees',len(trees),'median',mt,'lamps',len(lamps),'parked',len(parked))
# ---------- graph: largest SCC
import sys;sys.setrecursionlimit(99999)
adj=collections.defaultdict(list);rad=collections.defaultdict(list)
for i,e in enumerate(E):adj[e['a']].append(e['b']);rad[e['b']].append(e['a'])
def reach(a,g):
  S={a};q=[a]
  while q:
    n=q.pop()
    for m in g[n]:
      if m not in S:S.add(m);q.append(m)
  return S
best=max((reach(a,adj)&reach(a,rad) for a in random.sample(list(adj),25)),key=len);log('scc',len(best),'of',len(nod))
ids={k:i for i,k in enumerate(sorted(best))};names=[];ni={}
def nid(n):
  if n not in ni:ni[n]=len(names);names.append(n)
  return ni[n]
GE=[]
for e in E:
  if e['a'] in ids and e['b'] in ids:
    c=list(e['L'].simplify(.25).coords);sp={'primary':14,'secondary':13,'tertiary':11,'trunk':15}.get(e['hw'],8)
    GE.append([ids[e['a']],ids[e['b']],e['lanes'],int(e['ow']),round(e['w'],1),sp,nid(e['n']),[round(v,1) for q in c for v in q]])
# ---------- write
X=lambda x:int(min(65535,max(0,round((x-x0)/(x1-x0+CS)*65535))));Y=lambda y:int(min(65535,max(0,round((y-y0)/(y1-y0+CS)*65535))));ZZ=lambda z:int(round((z+100)*20))
def b64(a,dt='<u2'):return base64.b64encode(gzip.compress(np.asarray(a,dtype=dt).tobytes(),9)).decode()
pk=[]
for top,st,seed,hip,rings in parts:
  pk+=[ZZ(top),st|hip<<4|seed<<8,len(rings)]
  for R in rings:
    pk.append(len(R))
    for a,b,bot,ty in R:pk+=[X(a),Y(b),(ZZ(bot)&0xfff)|(ty<<12) if ZZ(bot)<4096 else 4095|(ty<<12)]
D=dict(x0=x0,y0=y0,sx=(x1-x0+CS),sy=(y1-y0+CS),nx=nx,ny=ny,cs=CS,H=b64((H+100)*100),parts=b64(pk),nparts=len(parts))
for k,v in G.items():
  V=[];I=[];n=0
  for a,t in v:
    V+= [w for q in a for w in (X(q[0]),Y(q[1]))];I+=[int(z)+n for z in t];n+=len(a)
  D[k]=b64(V);D[k+'I']=b64(I,'<u4')
rr=[]
for g in RD.geoms:
  for r in [g.exterior]+list(g.interiors):
    c=[r.interpolate(d) for d in []] or list(shapely.segmentize(r,CS/2).coords)
    if not r.is_ccw==(r is g.exterior):c=c[::-1]
    rr+=[len(c)]+[w for q in c for w in(X(q[0]),Y(q[1]))]
D['curb']=b64(rr);D['marks']=b64([w for q in marks for p in q for w in(X(p[0]),Y(p[1]))])
def q8(v):return int(round(v*100+100))
D['trees']=b64([w for t in trees for w in(X(t[0]),Y(t[1]),int(t[2]*999))])
D['lamps']=b64([w for t in lamps for w in(X(t[0]),Y(t[1]),q8(t[2]),q8(t[3]),t[4])])
D['parked']=b64([w for t in parked for w in(X(t[0]),Y(t[1]),q8(t[2]),q8(t[3]))])
D['lights']=[[round(v,2) for v in t] for t in lights];D['zebras']=[[round(v,2) for v in z] for z in zeb]
D['names']=names;D['edges']=GE;D['nodes']=[[round(v,1) for v in nod[k][0]] for k in sorted(best)]
js=json.dumps(D,separators=(',',':'),ensure_ascii=False);open('game/city.json','w').write(js);log('bytes',len(js),{k:len(v) for k,v in D.items() if isinstance(v,str)})
pickle.dump(dict(U=U,RD=RD,GR=GR,lake=lake,trees=trees),open('dbg.pkl','wb'))
from PIL import Image,ImageDraw
W=1800;S=W/(x1-x0);im=Image.new('RGB',(W,int((y1-y0)*S)),(205,200,190));d=ImageDraw.Draw(im)
def dp(g,c):
  for q in getattr(g,'geoms',[g]):
    d.polygon([((x-x0)*S,(y1-y)*S) for x,y in q.exterior.coords],fill=c)
    for h in q.interiors:d.polygon([((x-x0)*S,(y1-y)*S) for x,y in h.coords],fill=(205,200,190))
dp(RD,(60,60,66));dp(GR,(110,150,80));dp(lake,(70,130,180))
cs=[(214,160,90),(190,180,160),(180,90,70),(90,120,150),(200,120,100),(230,220,190)]
for (top,st,*_),b in zip(parts,B):dp(b['g'],cs[st])
for t in trees:d.point(((t[0]-x0)*S,(y1-t[1])*S),fill=(20,90,20))
im.save('/tmp/map.png')
