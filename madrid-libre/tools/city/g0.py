# global stage: buildings, terrain, street graph with widths, airport, water -> g.pkl
import pickle,math,re,json,collections,time,sys
import numpy as np,shapely
from shapely import STRtree
from shapely.geometry import *
from shapely.ops import unary_union
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
T0=time.time();log=lambda *a:print(f'[{time.time()-T0:5.0f}s]',*a,flush=True)
LA0,LO0=40.41932,-3.69308;KX=111320*math.cos(math.radians(40.418));KY=111050
M=lambda la,lo:((lo-LO0)*KX,(la-LA0)*KY)
J=json.load(open('/home/claude/pablomartinezpancorbo.github.io/madrid-libre/city.json'))
x0,y0=J['x0'],J['y0'];x1,y1=x0+J['sx']-J['cs'],y0+J['sy']-J['cs'];EXT=box(x0,y0,x1,y1);TS=800;CS=32
I0,I1,J0,J1=-8,21,-12,19  # tile range, aligned with the corner of the centre
gx0,gy0=x0+I0*TS,y0+J0*TS;NX=(I1-I0)*25+1;NY=(J1-J0)*25+1;log('grid',NX,NY,'x',gx0,gx0+(NX-1)*CS,'y',gy0,gy0+(NY-1)*CS)
G=[];E_=[];H_=[];BI=[];AG=[];AP=[]
for d in range(1,22):
  r=pickle.load(open(f'd{d:02d}.pkl','rb'))
  for g,p in r['building_age']:AG.append(g);AP.append((p.get('construction_start_year') or 0,p.get('use') or ''))
  for g,p in r['building_height']:
    if p['height_m']<2.2:continue
    for q in getattr(g,'geoms',[g]):
      if q.geom_type=='Polygon' and q.area>=6:G.append(q);E_.append(p['ground_elevation_m']);H_.append(p['height_m'])
G=np.array(G);E_=np.array(E_);H_=np.array(H_);AG=np.array(AG);log('parts',len(G),'buildings',len(AG))
C=shapely.get_coordinates(shapely.centroid(G));A=shapely.area(G)
rp=shapely.point_on_surface(G);at=STRtree(AG);q=at.query(rp,predicate='within');BI=np.full(len(G),-1);BI[q[0]]=q[1]
kd=cKDTree(C);ix=kd.query(C,9)[1];med=np.median(E_[ix],1);Z=np.where(abs(E_-med)>4,med,E_)
num=np.zeros((NY,NX));den=np.zeros((NY,NX));fx=(C[:,0]-gx0)/CS;fy=(C[:,1]-gy0)/CS;w=np.minimum(A,300)
for a,b in((0,0),(0,1),(1,0),(1,1)):
  i=(np.floor(fy).astype(int)+a);j=(np.floor(fx).astype(int)+b);k=(i>=0)&(i<NY)&(j>=0)&(j<NX);ww=(w*np.clip(1-abs(fy-i),0,1)*np.clip(1-abs(fx-j),0,1))[k];np.add.at(num,(i[k],j[k]),ww*Z[k]);np.add.at(den,(i[k],j[k]),ww)
H=None
for s in(70,30,12,5,2.2,1.1):
  n=gaussian_filter(num,s);d=gaussian_filter(den,s);v=n/np.maximum(d,1e-12);k=np.clip(d/(3 if s<70 else 1e-12),0,1);H=v if H is None else H*(1-k)+v*k
H=gaussian_filter(H,.8)
import gzip,base64
hc=np.frombuffer(gzip.decompress(base64.b64decode(J['H'])),'<u2').astype(float).reshape(J['ny'],J['nx'])/100-100
off=None
def hcore(x,y):
  a=np.clip((x-x0)/16,0,J['nx']-1.001);b=np.clip((y-y0)/16,0,J['ny']-1.001);i=a.astype(int);j=b.astype(int);u=a-i;v=b-j
  return (hc[j,i]*(1-u)+hc[j,i+1]*u)*(1-v)+(hc[j+1,i]*(1-u)+hc[j+1,i+1]*u)*v
gx,gy=np.meshgrid(gx0+np.arange(NX)*CS,gy0+np.arange(NY)*CS);ins=(gx>x0+100)&(gx<x1-100)&(gy>y0+100)&(gy<y1-100)
Z00=np.median(H[ins]-hcore(gx[ins],gy[ins]));log('zero level',Z00);H-=Z00
dist=np.maximum(np.maximum(x0-gx,gx-x1),np.maximum(y0-gy,gy-y1)).clip(0);px=np.clip(gx,x0,x1);py=np.clip(gy,y0,y1);dl=gaussian_filter(np.where(True,hcore(px,py)-H,0),0)
k=np.clip(dist/420,0,1);k=1-k*k*(3-2*k);H=H+(hcore(px,py)-H)*k*(dist>0)+np.where(dist==0,hcore(gx,gy)-H,0)
log('terrain',H.min(),H.max(),'slope',np.abs(np.diff(H,axis=1)).max()/CS)
# streets
s=open('/home/claude/dl/raw/m.graphml').read();keys=dict((a,b) for a,b in re.findall(r'<key id="(d\d+)" for="\w+" attr.name="(\w+)"',s));nod={}
for m in re.finditer(r'<node id="(\d+)">(.*?)</node>',s,re.S):
  d=dict((keys[a],b) for a,b in re.findall(r'<data key="(d\d+)">([^<]*)',m[2]));nod[m[1]]=(M(float(d['y']),float(d['x'])),d.get('highway',''))
ALL=box(gx0+20,gy0+20,gx0+(NX-1)*CS-20,gy0+(NY-1)*CS-20);E=[];BXc=EXT
for m in re.finditer(r'<edge source="(\d+)" target="(\d+)" id="\d+">(.*?)</edge>',s,re.S):
  a,b=m[1],m[2];pa,pb=nod[a][0],nod[b][0]
  if a==b or not(ALL.contains(Point(pa)) and ALL.contains(Point(pb))):continue
  d=dict((keys[k],v) for k,v in re.findall(r'<data key="(d\d+)">([^<]*)',m[3]))
  if d.get('tunnel') and d['tunnel']!='building_passage':continue
  ln=[M(float(q.split()[1]),float(q.split()[0])) for q in d['geometry'][12:-1].split(', ')] if 'geometry' in d else [pa,pb]
  la=re.findall(r'\d+',d.get('lanes',''));hw=re.findall(r'[a-z_]+',d.get('highway','residential'))[0];ow=d.get('oneway')=='True'
  nm=d.get('name','').replace('&apos;',"'").replace('&amp;','&').replace('&#39;',"'")
  if nm.startswith('['):nm=(re.findall(r"'([^']+)'",nm) or [''])[0]
  ms=re.findall(r'\d+',d.get('maxspeed',''));L=LineString(ln)
  E.append(dict(a=a,b=b,L=L,lanes=int(la[0]) if la else (2 if not ow else 1),hw=hw,ow=ow,n=nm,ms=int(ms[0]) if ms else 0,br=bool(d.get('bridge')),core=EXT.contains(L)))
log('edges',len(E),'core',sum(e['core'] for e in E),'bridges',sum(e['br'] for e in E))
UT=STRtree(G);seen={};uni=[]
pts=[];own=[]
for e in E:
  k=tuple(sorted((e['a'],e['b'])))+(round(e['L'].length),)
  if not e['ow'] and k in seen:e['tw']=seen[k];continue
  seen[k]=e;uni.append(e);n=max(2,int(e['L'].length/14));p=shapely.line_interpolate_point(e['L'],(np.arange(n)+.5)/n,normalized=True);pts.append(p);own+= [len(uni)-1]*n
pts=np.concatenate(pts);own=np.array(own);nr=UT.query_nearest(pts,return_distance=True,all_matches=False);dd=np.full(len(pts),99.);dd[nr[0][0]]=nr[1];log('distances')
o=np.argsort(own,kind='stable');sp=np.searchsorted(own,np.arange(len(uni)+1))
big={'motorway','trunk','motorway_link','trunk_link'}
for i,e in enumerate(uni):
  av=float(np.percentile(dd[sp[i]:sp[i+1]],30));base=e['lanes']*(3.5 if e['hw'] in big else 3.1)/2+(2.1 if e['hw'] in('residential','living_street','tertiary') else .9 if e['hw'] in big else .4);e['w']=max(1.9,min(base,av-1.7));e['av']=av
for e in E:
  if 'tw' in e:e['w']=e['tw']['w'];del e['tw']
# airport and water, longitudes and latitudes from published runway ends and the river's course
def strip(a,b,w):return LineString([M(*a),M(*b)]).buffer(w/2,cap_style=2)
RW=[((40.5318,-3.5749),(40.4926,-3.5746)),((40.4849,-3.5760),(40.4557,-3.5464)),((40.4949,-3.5579),(40.4700,-3.5326)),((40.5326,-3.5594),(40.5011,-3.5592))]
rw=[strip(a,b,60) for a,b in RW];tx=[]
for (a,b),s_ in zip(RW,(-1,-1,-1,-1)):
  l=LineString([M(*a),M(*b)]).offset_curve(200*s_);tx.append(l.buffer(13,cap_style=2))
  for t in(.03,.35,.66,.97):p=l.interpolate(t,normalized=True);q=LineString([M(*a),M(*b)]).interpolate(LineString([M(*a),M(*b)]).project(p));tx.append(LineString([p,q]).buffer(13,cap_style=2))
big_=[g for g,a in zip(G,A) if a>11000 and g.centroid.x>7800 and g.centroid.y>4300]
apron=unary_union([g.buffer(110,quad_segs=2) for g in big_ if g.centroid.x<10800 or g.centroid.y<6000 and g.centroid.x<11500]).simplify(4)
AIR=unary_union(rw+tx+[apron]);log('airport',round(AIR.area))
riv=[(40.4900,-3.7560),(40.4760,-3.7520),(40.4610,-3.7480),(40.4480,-3.7455),(40.4400,-3.7400),(40.4336,-3.7327),(40.4265,-3.7265),(40.4197,-3.7228),(40.4137,-3.7222),(40.4075,-3.7215),(40.4020,-3.7180),(40.3990,-3.7110),(40.3950,-3.7035),(40.3895,-3.6975),(40.3830,-3.6890),(40.3745,-3.6830),(40.3640,-3.6760),(40.3520,-3.6660),(40.3400,-3.6560),(40.3270,-3.6450)]
R0=LineString([M(*p) for p in riv]).buffer(17);lk=[(40.4180,-3.7335,115,70),(40.4600,-3.6085,140,45),(40.4005,-3.6370,60,40)]
WT=unary_union([R0]+[shapely.affinity.scale(Point(M(a,b)).buffer(1,32),c,d) for a,b,c,d in lk])
pickle.dump(dict(G=G,E_=E_-Z00,H_=H_,BI=BI,AP=AP,A=A,C=C,H=H,E=E,uni=uni,nod=nod,AIR=AIR,WT=WT,RW=RW,ext=(x0,y0,x1,y1),g=(gx0,gy0,NX,NY),rng=(I0,I1,J0,J1)),open('g.pkl','wb'));log('saved')
