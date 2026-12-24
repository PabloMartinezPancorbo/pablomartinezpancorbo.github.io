import rasterio,glob,numpy as np,math,pickle
from rasterio.warp import transform
from scipy.ndimage import map_coordinates
D=pickle.load(open('/home/claude/full/g.pkl','rb'));gx0,gy0,NX,NY=D['g'];H=D['H']
fs=[rasterio.open(f) for f in glob.glob('*.tif')];x0=min(f.bounds.left for f in fs);y1=max(f.bounds.top for f in fs);x1=max(f.bounds.right for f in fs);y0=min(f.bounds.bottom for f in fs)
W=int((x1-x0)/30)+2;Hh=int((y1-y0)/30)+2;M=np.full((Hh,W),np.nan)
for f in fs:
  a=f.read(1).astype(float);a[a<=0]=np.nan;t=f.transform;X=t.c+(np.arange(a.shape[1])+.5)*30;Y=t.f-(np.arange(a.shape[0])+.5)*30
  j=np.round((X-x0)/30-.5).astype(int);i=np.round((y1-Y)/30-.5).astype(int);b=M[np.ix_(i,j)];M[np.ix_(i,j)]=np.where(np.isnan(a),b,a)
print('mosaic',M.shape,np.isnan(M).mean())
def samp(gx,gy,A=M):
  lo=gx/(111320*math.cos(math.radians(40.418)))-3.69308;la=gy/111050+40.41932;X,Y=transform('EPSG:4326','EPSG:32630',lo.ravel(),la.ravel());return map_coordinates(A,[(y1-np.array(Y))/30-.5,(np.array(X)-x0)/30-.5],order=1,mode='nearest').reshape(gx.shape)
gx,gy=np.meshgrid(gx0+np.arange(NX)*32,gy0+np.arange(NY)*32);S=samp(gx,gy)
pickle.dump(dict(M=M,x0=x0,y1=y1,S=S,gx=gx,gy=gy),open('dem.pkl','wb'))
if __name__=='__main__':
  from scipy.spatial import cKDTree
  C=D['C'];d=cKDTree(C).query(np.c_[gx.ravel(),gy.ravel()])[0].reshape(gx.shape);df=S-H
  for a,b in((0,15),(15,30),(30,60),(60,120),(120,300),(300,600),(600,1500),(1500,9999)):
    k=(d>=a)&(d<b);q=df[k];print(a,b,k.sum(),'med',np.nanmedian(q).round(2),'p5-95',np.nanpercentile(q,[5,25,75,95]).round(1))
  k=d<200;print('H',H.min(),H.max(),np.nanmin(S),np.nanmax(S))
  import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as p
  o=np.nanmedian(df[(d>25)&(d<70)]);f,a=p.subplots(1,3,figsize=(24,9))
  for q,v,c,lim in((a[0],H,'terrain',(-90,110)),(a[1],S-o,'terrain',(-90,110)),(a[2],S-o-H,'RdBu',(-40,40))):i=q.imshow(v,origin='lower',cmap=c,vmin=lim[0],vmax=lim[1],extent=(gx0,gx0+NX*32,gy0,gy0+NY*32));p.colorbar(i,ax=q)
  p.tight_layout();p.savefig('/tmp/dem.png',dpi=60);print('offset',o)
