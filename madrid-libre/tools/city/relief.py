# Real relief: Copernicus DEM (30 m, surface model) for open land, survey ground heights of the buildings for the built city -> new heights in g.pkl and city.json
import sys,pickle,math,json,gzip,base64,numpy as np,shapely
sys.path.insert(0,'/tmp/dem')
from shapely import STRtree
from scipy.ndimage import gaussian_filter,grey_opening,map_coordinates,median_filter
from rasterio.warp import transform
D=pickle.load(open('g_old.pkl','rb'));Q=pickle.load(open('/tmp/dem/dem.pkl','rb'));M=Q['M'];gx0,gy0,NX,NY=D['g'];H=D['H'];x0,y0,x1,y1=D['ext']
def samp(gx,gy,A):
  lo=gx/(111320*math.cos(math.radians(40.418)))-3.69308;la=gy/111050+40.41932;X,Y=transform('EPSG:4326','EPSG:32630',lo.ravel(),la.ravel())
  return map_coordinates(A,[(Q['y1']-np.array(Y))/30-.5,(np.array(X)-Q['x0'])/30-.5],order=1,mode='nearest').reshape(gx.shape)
Mf=np.where(np.isnan(M),np.nanmedian(M),M);op=grey_opening(Mf,(4,4));G0=np.minimum(Mf,op+2.0);G0=gaussian_filter(median_filter(G0,3),.75) # trees, roofs and lone poles come off, hills stay
T=STRtree(D['G']);AIR=D['AIR'];WT=D['WT'];sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
def fuse(H,ox,oy,cs):
  ny,nx=H.shape;gx,gy=np.meshgrid(ox+np.arange(nx)*cs,oy+np.arange(ny)*cs);P=shapely.points(gx.ravel(),gy.ravel());d=T.query_nearest(P,return_distance=True,all_matches=False);dd=np.zeros(P.size);dd[d[0][0]]=d[1];dd=dd.reshape(gx.shape)
  S=samp(gx,gy,G0)-OFF;air=shapely.contains(AIR,P).reshape(gx.shape)
  a=gaussian_filter(air.astype(float),2.5*32/cs);S=np.where(air,gaussian_filter(np.where(air,S,0),2.5*32/cs)/np.maximum(a,1e-6),S)
  k=sm((dd-22)/110);k=np.maximum(k,air*.9);w=(1-k);r=H-S;num=0;den=0
  for s,q in((90,1.),(220,.15)):num=num+q*gaussian_filter(w*r,s/cs);den=den+q*gaussian_filter(w,s/cs)
  c=num/(den+.02);F=H*(1-k)+(S+c)*k
  F=F*(1-.6*k)+gaussian_filter(F,28/cs)*.6*k
  for g in getattr(WT,'geoms',[WT]): # lakes are level
    if g.area>60000:continue
    m=shapely.contains(g.buffer(cs*.9),P).reshape(F.shape)
    if m.any():F[m]=np.percentile(F[m],25)
  return F,k
near=T.query_nearest(shapely.points(Q['gx'].ravel(),Q['gy'].ravel()),return_distance=True,all_matches=False);d=near[1].reshape(H.shape);S=samp(Q['gx'],Q['gy'],G0);OFF=np.median((S-H)[(d>15)&(d<60)]);print('offset',OFF)
J=json.load(open('/home/claude/pablomartinezpancorbo.github.io/madrid-libre/city.json'));hc=np.frombuffer(gzip.decompress(base64.b64decode(J['H'])),'<u2').astype(float).reshape(J['ny'],J['nx'])/100-100
Fc,kc=fuse(hc,J['x0'],J['y0'],16);F,k=fuse(H,gx0,gy0,32)
print('core change',np.percentile(Fc-hc,[0,5,50,95,100]).round(1),'share',(kc>.5).mean());print('city change',np.percentile(F-H,[0,1,5,50,95,99,100]).round(1),'share',(k>.5).mean())
def hcore(x,y):
  a=np.clip((x-J['x0'])/16,0,J['nx']-1.001);b=np.clip((y-J['y0'])/16,0,J['ny']-1.001);i=a.astype(int);j=b.astype(int);u=a-i;v=b-j
  return (Fc[j,i]*(1-u)+Fc[j,i+1]*u)*(1-v)+(Fc[j+1,i]*(1-u)+Fc[j+1,i+1]*u)*v
gx,gy=Q['gx'],Q['gy'];dist=np.maximum(np.maximum(x0-gx,gx-x1),np.maximum(y0-gy,gy-y1)).clip(0);px=np.clip(gx,x0,x1);py=np.clip(gy,y0,y1)
def bil(A,x,y):
  a=np.clip((x-gx0)/32,0,NX-1.001);b=np.clip((y-gy0)/32,0,NY-1.001);i=a.astype(int);j=b.astype(int);u=a-i;v=b-j;return (A[j,i]*(1-u)+A[j,i+1]*u)*(1-v)+(A[j+1,i]*(1-u)+A[j+1,i+1]*u)*v
t=1-sm(dist/300);F=np.where(dist==0,hcore(gx,gy),F+(hcore(px,py)-bil(F,px,py))*t)
for n,A in(('old',H),('new',F)):
  sl=np.hypot(*np.gradient(A,32));print(n,'min',A.min().round(1),'max',A.max().round(1),'slope% p50 p90 p99 max',(np.percentile(sl,[50,90,99,100])*100).round(1))
E_=D['E_'];C=D['C'];o=(C[:,0]<x0)|(C[:,0]>x1)|(C[:,1]<y0)|(C[:,1]>y1);print('buildings vs ground now',np.percentile(E_[o]-bil(F,C[o,0],C[o,1]),[1,5,25,50,75,95,99]).round(1))
def h(la,lo):
  x=np.array([(lo+3.69308)*111320*math.cos(math.radians(40.418))]);y=np.array([(la-40.41932)*111050]);return round((bil(H,x,y)[0]+642.97),1),round((bil(F,x,y)[0]+642.97),1)
for n,la,lo in [('Debod',40.4240,-3.7178),('Campo del Moro',40.4185,-3.7185),('Garabitas',40.4260,-3.7570),('Lago CC',40.4180,-3.7335),('Tio Pio',40.3932,-3.6585),('Almodovar',40.3760,-3.5970),('Pardo',40.5100,-3.7600),('Barajas 14R',40.5326,-3.5594),('Jarama',40.4700,-3.5000)]:print(n,*h(la,lo))
D['H']=F;pickle.dump(D,open('g.pkl','wb'));pickle.dump((Fc,F,H),open('relief.pkl','wb'))
import re
P='/home/claude/pablomartinezpancorbo.github.io/madrid-libre/city.json';s=open(P).read();old=J['H'];new=base64.b64encode(gzip.compress(np.round((Fc+100)*100).clip(0,65535).astype('<u2').tobytes(),9)).decode();assert s.count(old)==1;open(P,'w').write(s.replace(old,new))
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as p
f,a=p.subplots(1,2,figsize=(22,11))
from matplotlib.colors import LightSource
for q,A in zip(a,(H,F)):q.imshow(LightSource(315,40).shade(A,p.cm.terrain,vmin=-90,vmax=110,vert_exag=5,dx=32,dy=32,blend_mode='soft')[::-1]);q.axis('off')
p.tight_layout();p.savefig('/tmp/rel.png',dpi=60)
