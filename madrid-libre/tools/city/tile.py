import pickle,math,random,collections,gzip,json,sys,os,time
import numpy as np,shapely
from shapely import STRtree
from shapely.geometry import *
from shapely.ops import unary_union,transform
from scipy.spatial import cKDTree
import mapbox_earcut as ec
D=pickle.load(open('g.pkl','rb'));G,E_,H_,BI,AP,A,C,H,E,uni,nod,AIR,WT=[D[k] for k in('G','E_','H_','BI','AP','A','C','H','E','uni','nod','AIR','WT')]
x0,y0,x1,y1=D['ext'];EXT=box(x0,y0,x1,y1);gx0,gy0,NX,NY=D['g'];TS=800;CS=32
def hz(x,y):
  a=min(max((x-gx0)/CS,0),NX-1.001);b=min(max((y-gy0)/CS,0),NY-1.001);i=int(a);j=int(b);u=a-i;v=b-j
  return (H[j,i]*(1-u)+H[j,i+1]*u)*(1-v)+(H[j+1,i]*(1-u)+H[j+1,i+1]*u)*v
def hzv(x,y):
  a=np.clip((x-gx0)/CS,0,NX-1.001);b=np.clip((y-gy0)/CS,0,NY-1.001);i=a.astype(int);j=b.astype(int);u=a-i;v=b-j
  return (H[j,i]*(1-u)+H[j,i+1]*u)*(1-v)+(H[j+1,i]*(1-u)+H[j+1,i+1]*u)*v
PT=STRtree(G);ET=STRtree([e['L'] for e in uni]);big={'motorway','trunk','motorway_link','trunk_link'}
deg=collections.Counter();inc=collections.defaultdict(set)
for i,e in enumerate(uni):deg[e['a']]+=1;deg[e['b']]+=1;inc[e['a']].add(i);inc[e['b']].add(i)
inC=(C[:,0]>=x0)&(C[:,0]<=x1)&(C[:,1]>=y0)&(C[:,1]<=y1)
def polys(g,m=0):return [q for q in (getattr(g,'geoms',[g]) if not g.is_empty else []) if q.geom_type=='Polygon' and q.area>m]
def tri(poly,X,Y,bx):
  V=[];I=[];n=0
  def rec(g,ax,ay,bx,by):
    nonlocal n
    if g.is_empty:return
    w=bx-ax;h=by-ay
    if w<=CS+.01 and h<=CS+.01:
      for q in polys(g,.05):
        q=q.simplify(.05);rs=[np.array(r.coords)[:-1] for r in [q.exterior]+list(q.interiors)];v=np.concatenate(rs)
        if len(v)<3:continue
        t=ec.triangulate_float64(v,np.cumsum([len(r) for r in rs]).astype(np.uint32));V.append(v);I.append(np.array(t)+n);n+=len(v)
      return
    if w>=h:m=ax+max(1,round(w/CS/2))*CS;rec(shapely.clip_by_rect(g,ax,ay,m,by),ax,ay,m,by);rec(shapely.clip_by_rect(g,m,ay,bx,by),m,ay,bx,by)
    else:m=ay+max(1,round(h/CS/2))*CS;rec(shapely.clip_by_rect(g,ax,ay,bx,m),ax,ay,bx,m);rec(shapely.clip_by_rect(g,ax,m,bx,by),ax,m,bx,by)
  for q in polys(poly.buffer(0)):rec(q,*bx)
  if not V:return np.zeros(0,'<u2'),np.zeros(0,'<u4')
  v=np.concatenate(V);return np.stack([X(v[:,0]),Y(v[:,1])],1).ravel().astype('<u2'),np.concatenate(I).astype('<u4')
def tang(L,d):
  a=L.interpolate(max(0,d-1.5));b=L.interpolate(min(L.length,d+1.5));l=math.hypot(b.x-a.x,b.y-a.y) or 1;return (b.x-a.x)/l,(b.y-a.y)/l
def quad(cx,cy,tx,ty,l,w):
  a,b=-ty,tx;return [(cx+tx*l/2*s+a*w/2*q,cy+ty*l/2*s+b*w/2*q) for s,q in((-1,-1),(1,-1),(1,1),(-1,1))]
def style(y,u,h,area,none):
  if area>3500 and 'residential' not in u.lower() and (y>=1955 or none):return 3
  if 'industrial' in u.lower() and h<16:return 3 if y>=1990 else 5
  if none:return 5 if h<14 else 1
  if 'public' in u and y<=1950 and area>1200:return 5
  if y>=1976 and ('office' in u or 'retail' in u or h>38):return 3
  if y>=1976:return 4
  if y>=1937:return 1 if (h>27 and y<1950) else (3 if ('office' in u and h>26) else 2)
  if h>26 or 'office' in u:return 1
  return 0
def bake(ij):
  I_,J_=ij;t0=time.time();tx0,ty0=x0+I_*TS,y0+J_*TS;T=box(tx0,ty0,tx0+TS,ty0+TS);TT=T.difference(EXT)
  if TT.area<1:return None
  rnd=random.Random(I_*1000+J_);bx=(tx0,ty0,tx0+TS,ty0+TS);wide=T.buffer(70,join_style=2)
  q0=lambda v,o:np.clip(np.round((v-o+200)/1200*65535),0,65535);X=lambda v:q0(np.asarray(v,float),tx0);Y=lambda v:q0(np.asarray(v,float),ty0)
  near=PT.query(wide);own=[i for i in near if tx0<=C[i,0]<tx0+TS and ty0<=C[i,1]<ty0+TS and not inC[i]]
  # one volume per building and storey band
  grp=collections.defaultdict(list)
  for i in own:grp[(BI[i],round(H_[i]/2.6)) if BI[i]>=0 else (-1,i)].append(i)
  P=[]
  for (b,_),l in grp.items():
    g=unary_union([G[i].buffer(.08,join_style=2) for i in l]).buffer(-.08,join_style=2) if len(l)>1 else G[l[0]];aa=A[l].sum();top=float((E_[l]+H_[l])@A[l]/aa);h=float(H_[l]@A[l]/aa)
    for q in polys(g,14):
      s=q.simplify(.45);s=s.buffer(0);s=max(polys(s),key=lambda z:z.area,default=None) if not s.is_empty else None
      if s is None or s.area<14:continue
      s=Polygon(s.exterior,[r for r in s.interiors if Polygon(r).area>16]);P.append([shapely.geometry.polygon.orient(s),b,top,h])
  aS=collections.defaultdict(float)
  for g,b,_,_ in P:aS[b]+=g.area
  ext=[i for i in near if not(tx0<=C[i,0]<tx0+TS and ty0<=C[i,1]<ty0+TS) or inC[i]]
  AG=np.array([p[0] for p in P]+[G[i] for i in ext],dtype=object);atop=np.array([p[2] for p in P]+[E_[i]+H_[i] for i in ext]);abi=np.array([p[1] for p in P]+[BI[i] for i in ext])
  U=unary_union([g.buffer(.15,join_style=2) for g in AG]).buffer(-.15,join_style=2) if len(AG) else Polygon()
  # streets
  ei=[i for i in ET.query(wide) if uni[i]['L'].intersects(wide)];loc=[uni[i] for i in ei]
  def road(es):
    r=unary_union([e['L'].buffer(e['w'],quad_segs=4) for e in es]) if es else Polygon();return r.buffer(2.2,quad_segs=3).buffer(-2.2,quad_segs=3)
  air=AIR.intersection(wide);RD=road(loc).union(air).difference(U.buffer(1.1,quad_segs=2)).simplify(.18);RD=unary_union([Polygon(g.exterior,[h for h in g.interiors if Polygon(h).area>16]) for g in polys(RD,40)]) if not RD.is_empty else RD
  Ru=road([e for e in loc if e['hw'] not in big]);wt=WT.intersection(wide).difference(U.buffer(1)).difference(RD.buffer(2))
  RT=RD.intersection(TT);free=wide.difference(U)
  sv=[g for g in polys(free) if g.area>3000 or g.intersects(RD) or g.exterior.intersects(wide.exterior)];SV=unary_union(sv) if sv else Polygon()
  town=unary_union([Ru.buffer(6.5,quad_segs=2),U.buffer(8,quad_segs=2)]);op=TT.difference(town).difference(RD.buffer(1.2)).difference(wt.buffer(3));op=op.buffer(-3,quad_segs=2).buffer(3,quad_segs=2).intersection(TT);GR=unary_union([g for g in polys(op,260)]).simplify(.4) if not op.is_empty else op
  WA=wt.intersection(TT);PV=TT.difference(RT).difference(GR).difference(WA).difference(U.buffer(-.5,join_style=2))
  courts=unary_union([g for g in polys(free) if g not in sv]) if len(sv)<len(polys(free)) else Polygon()
  out={};
  for k,g in(('road',RT),('pave',PV),('grass',GR),('water',WA)):out[k],out[k+'I']=tri(g,X,Y,bx)
  # walls: what each one faces, asked in bulk
  pk=[];QX=[];QY=[];meta=[]
  for n,(g,b,top,h) in enumerate(P):
    for ri,r in enumerate([g.exterior]+list(g.interiors)):
      p=list(r.coords)[:-1]
      for i,(ax,ay) in enumerate(p):
        cx,cy=p[(i+1)%len(p)];L=math.hypot(cx-ax,cy-ay)
        if L>.05:
          nx,ny=(cy-ay)/L,-(cx-ax)/L
          for t in((.5,) if L<2.5 else(.18,.5,.82)):QX.append(ax+(cx-ax)*t+nx*.5);QY.append(ay+(cy-ay)*t+ny*.5);meta.append((n,ri,i))
  res=collections.defaultdict(list)
  if P:
    pt=shapely.points(QX,QY);tr=STRtree(AG);qi=tr.query(pt,predicate='within');hit=collections.defaultdict(lambda:(-999,None))
    for a,b in zip(*qi):
      if b!=meta[a][0] and atop[b]>hit[a][0]:hit[a]=(atop[b],b)
    shapely.prepare(SV);ins=shapely.contains(SV,pt)
    for a,m in enumerate(meta):
      t,b=hit[a] if a in hit else (-999,None);res[m].append((t,(3 if abi[b]==P[m[0]][1] and P[m[0]][1]>=0 else 0) if b is not None else (1 if ins[a] else 2)))
  ZZ=lambda z:int(round((z+100)*20));nw=0
  for n,(g,b,top,h) in enumerate(P):
    y,u=AP[b] if b>=0 else(0,'');st=style(y,u,h,aS[b],b<0);seed=int(b*7919+13)%251 if b>=0 else 100;hull=g.convex_hull.area
    hip=1 if(b>=0 and st in(0,1,2,4) and not g.interiors and g.area/hull>.9 and 60<g.area<900 and h>5 and rnd.random()<(.75 if st<3 else .35)) else 0
    rs=[g.exterior]+list(g.interiors);pk+=[max(0,ZZ(top)),st|hip<<4|seed<<8,len(rs)]
    for ri,r in enumerate(rs):
      p=list(r.coords)[:-1];pk.append(len(p));xs=X([v[0] for v in p]);ys=Y([v[1] for v in p])
      for i,(ax,ay) in enumerate(p):
        v=res.get((n,ri,i));cx,cy=p[(i+1)%len(p)]
        if not v:bot,ty=0,15
        else:
          k=min(range(len(v)),key=lambda k:v[k][0]);bot,ty=v[k]
          if bot==-999:bot=min(hz(ax,ay),hz(cx,cy))-.6
          if bot>=top-.15:bot,ty=0,15
          else:nw+=1
        z=max(0,ZZ(bot)) if ty!=15 else 0;pk+=[int(xs[i]),int(ys[i]),min(z,4095)|ty<<12]
  out['parts']=np.array(pk,dtype='<u2')
  # kerbs (the cut along the tile border carries no kerb) and the road mask
  rr=[];edge=[]
  for g in polys(RT):
    for ri,r in enumerate([g.exterior]+list(g.interiors)):
      c=np.array(shapely.segmentize(r,CS/2).coords)
      if r.is_ccw!=(ri==0):c=c[::-1]
      rr+=[len(c)]+np.stack([X(c[:,0]),Y(c[:,1])],1).ravel().astype(int).tolist()
  out['curb']=np.array(rr,dtype='<u2')
  # paint, lights, trees, lamps, parked cars
  shapely.prepare(RD);marks=[];zeb=[];lights=[];jn=[nod[k][0] for i in ei for k in(uni[i]['a'],uni[i]['b']) if deg[k]>2];Jt=cKDTree(np.array(jn)) if jn else None
  inT=lambda x,y:tx0<=x<tx0+TS and ty0<=y<ty0+TS and not(x0<=x<=x1 and y0<=y<=y1);onR=lambda x,y:RD.contains(Point(x,y))
  jd=lambda x,y:Jt.query((x,y))[0] if Jt else 99
  for e in loc:
    if e['hw'] in big:continue
    L=e['L'];w=e['w']
    for end in(0,1):
      k=e['a'] if end==0 else e['b'];sg=nod[k][1]=='traffic_signals' or nod[e['b'] if end==0 else e['a']][1]=='' and False
      if deg[k]<3 or L.length<26:continue
      o=max([uni[i]['w'] for i in inc[k] if uni[i] is not e] or [3]);d=o+3.6
      if d>L.length*.45 or not(sg or e['hw'] in('primary','secondary','tertiary') or rnd.random()<.45):continue
      dd=d if end==0 else L.length-d;c=L.interpolate(dd);t=tang(L,dd)
      if not inT(c.x,c.y) or any(math.hypot(c.x-z[0],c.y-z[1])<5 for z in zeb):continue
      zeb.append((c.x,c.y));q=-w+.5
      while q<w-.1:
        px,py=c.x-t[1]*q,c.y+t[0]*q
        if onR(px,py):marks.append(quad(px,py,t[0],t[1],3.4,.5))
        q+=1.
      if sg and w>2.4:
        for s_ in((1,-1) if not e['ow'] else (1,)):  # those driving towards the junction
          fwd=1 if end==1 else -1
          if e['ow'] and fwd<0:continue
          if s_*fwd<0 and not e['ow']:continue
          tt=(t[0]*fwd,t[1]*fwd);sx,sy=c.x-tt[0]*3.4,c.y-tt[1]*3.4;lights.append((sx+tt[1]*(w+.7),sy-tt[0]*(w+.7),tt[0],tt[1],sx,sy))
          off=0 if e['ow'] else w/2
          marks.append(quad(sx+tt[1]*off-tt[0]*.4,sy-tt[0]*off-tt[1]*.4,-tt[1],tt[0],(2*w-.6) if e['ow'] else w-.5,.4))
  zt=cKDTree(np.array(zeb)) if zeb else None;zd=lambda x,y:zt.query((x,y))[0] if zt else 99
  for e in loc:
    L=e['L'];n=e['lanes']
    if e['w']<2.8 or n<2:continue
    lw=3.5 if e['hw'] in big else 3.1;tot=n*lw
    for j in range(1,n):
      off=-tot/2+j*lw
      if abs(off)>e['w']-.8:continue
      mid=not e['ow'] and j==n//2;d=3
      while d<L.length-3:
        c=L.interpolate(d)
        if inT(c.x,c.y):
          t=tang(L,d);x=c.x-t[1]*off;y=c.y+t[0]*off
          if zd(x,y)>5 and jd(x,y)>8.5:marks.append(quad(x,y,t[0],t[1],2.6 if not mid else 4.05,.13))
        d+=4 if mid else (6.5 if e['hw'] not in big else 11)
  for a,b in D['RW']:
    a=((a[1]+3.69308)*111320*math.cos(math.radians(40.418)),(a[0]-40.41932)*111050);b=((b[1]+3.69308)*111320*math.cos(math.radians(40.418)),(b[0]-40.41932)*111050);L=LineString([a,b]);t=tang(L,L.length/2);d=60
    while d<L.length-60:
      c=L.interpolate(d)
      if inT(c.x,c.y):marks.append(quad(c.x,c.y,t[0],t[1],30,.9))
      d+=50
    for d in(12,L.length-12):
      for k in range(-12,13):
        c=L.interpolate(d);px,py=c.x-t[1]*k*2.2,c.y+t[0]*k*2.2
        if inT(px,py):marks.append(quad(px,py,t[0],t[1],20,1.2))
  trees=[];lamps=[];parked=[];occ={}
  def okk(x,y,r):
    i,j=int(x//4),int(y//4);R=int(r//4)+1
    return not any(math.hypot(q[0]-x,q[1]-y)<r for a in range(-R,R+1) for b in range(-R,R+1) for q in occ.get((i+a,j+b),()))
  def put(x,y):occ.setdefault((int(x//4),int(y//4)),[]).append((x,y))
  shapely.prepare(U)
  for e in loc:
    L=e['L'];B=e['hw'] in big;d=6;k=rnd.randrange(4);old=0
    while d<L.length-5:
      c=L.interpolate(d);t=tang(L,d)
      for sd in(-1,1):
        x=c.x-t[1]*sd*(e['w']+1.0);y=c.y+t[0]*sd*(e['w']+1.0)
        if not inT(x,y) or onR(x,y) or WA.contains(Point(x,y)):continue
        du=Point(x,y).distance(U) if not U.is_empty else 99
        if du<1:continue
        if k%4==(1 if sd>0 else 3):
          if okk(x,y,(30 if B else 15)) and zd(x,y)>4:lamps.append((x,y,-t[1]*-sd,t[0]*-sd,1 if du>4 else 0));put(x,y)
        elif not B and du>3.1 and okk(x,y,6.4) and zd(x,y)>6 and rnd.random()<.8:trees.append((x,y,rnd.random()));put(x,y)
      k+=1;d+=6
    if e['hw'] in('residential','living_street','tertiary','unclassified') and e['w']>=1.55*e['lanes']+1.5:
      d=9
      while d<L.length-9:
        if rnd.random()<.6:
          c=L.interpolate(d);t=tang(L,d);sd=-1 if rnd.random()<.75 else 1;x=c.x-t[1]*sd*(e['w']-1.05);y=c.y+t[0]*sd*(e['w']-1.05)
          if inT(x,y) and zd(x,y)>7 and jd(x,y)>11 and onR(x,y):s_=1 if sd<0 or e['ow'] else -1;parked.append((x,y,t[0]*s_,t[1]*s_))
        d+=5.6
  far=AIR.buffer(60) if AIR.distance(T)<80 else None
  if not GR.is_empty:
    shapely.prepare(GR);n=min(1500,int(GR.area/95))
    for _ in range(n*2):
      x=rnd.uniform(tx0,tx0+TS);y=rnd.uniform(ty0,ty0+TS)
      if len(trees)>1700:break
      if (math.sin(x*.011+3)*math.cos(y*.013)+rnd.random()*1.1)<.35:continue
      p=Point(x,y)
      if GR.contains(p) and okk(x,y,8) and not(far and far.contains(p)):trees.append((x,y,rnd.random()));put(x,y)
  q8=lambda v:int(round(v*100+100));L1=lambda a,f:np.array([w for t in a for w in f(t)],dtype='<u2')
  xx=lambda v:int(X(v));yy=lambda v:int(Y(v))
  out['marks']=L1([p for q in marks for p in q],lambda p:(xx(p[0]),yy(p[1])));out['trees']=L1(trees,lambda t:(xx(t[0]),yy(t[1]),int(t[2]*999)));out['lamps']=L1(lamps,lambda t:(xx(t[0]),yy(t[1]),q8(t[2]),q8(t[3]),t[4]));out['parked']=L1(parked,lambda t:(xx(t[0]),yy(t[1]),q8(t[2]),q8(t[3])));out['lights']=L1(lights,lambda t:(xx(t[0]),yy(t[1]),q8(t[2]),q8(t[3]),xx(t[4]),yy(t[5])))
  ks=['parts','road','roadI','pave','paveI','grass','grassI','water','waterI','curb','marks','trees','lamps','parked','lights'];big32=[]
  bufs=[]
  for k in ks:
    a=out[k]
    if k.endswith('I'):
      if len(a) and a.max()>65535:big32.append(k)
      else:a=a.astype('<u2')
    b=a.tobytes();bufs.append(b+b'\0'*(-len(b)%4))
  head=np.array([len(ks),sum(1<<ks.index(k) for k in big32)]+[len(out[k]) for k in ks],dtype='<u4').tobytes()
  z=gzip.compress(head+b''.join(bufs),9);open(f'tiles/{I_}_{J_}.bin','wb').write(z)
  lum=dict(green=GR.area/TT.area,road=RT.area/TT.area,built=sum(p[0].area for p in P)/TT.area)
  return I_,J_,len(z),len(P),nw,len(trees),len(parked),len(lights),len(out['paveI'])//3,round(time.time()-t0,1),lum
if __name__=='__main__':
  os.makedirs('tiles',exist_ok=True);I0,I1,J0,J1=D['rng']
  L=[tuple(map(int,a.split(','))) for a in sys.argv[1:]] or [(i,j) for i in range(I0,I1) for j in range(J0,J1)]
  from multiprocessing import Pool
  S=[]
  with Pool(2) as p:
    for r in p.imap_unordered(bake,L,chunksize=2):
      if r:
        S.append(r)
        if len(L)<20 or len(S)%40==0:print(len(S),r,round(sum(s[2] for s in S)/1e6,1),'MB',flush=True)
  if len(L)>50:pickle.dump(S,open('stat.pkl','wb'));print('ALL',len(S),sum(s[2] for s in S))
