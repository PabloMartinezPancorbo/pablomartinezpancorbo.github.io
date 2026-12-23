# extract + stitch tiles into local metres (origin Cibeles), pickle
import gzip,math,pickle,collections
from pmtiles.reader import Reader,MmapSource,all_tiles
import mapbox_vector_tile as mvt
from shapely.geometry import shape,box,Polygon
from shapely.ops import unary_union,transform
from shapely.validation import make_valid
LA0,LO0=40.41932,-3.69308
KX=111320*math.cos(math.radians(40.418));KY=111050
W,E,S,N=-3.7215,-3.6790,40.4062,40.4292
def m(lo,la):return ((lo-LO0)*KX,(la-LA0)*KY)
x0,y0=m(W,S);x1,y1=m(E,N);print('extent',x0,y0,x1,y1)
ext=box(x0,y0,x1,y1)
out={'building_age':collections.defaultdict(list),'building_height':collections.defaultdict(list)};pr={}
for d in ['01','02','03','04','07','09']:
  r=Reader(MmapSource(open(f'/home/claude/dl/raw/b{d}.pmtiles','rb')))
  for (z,tx,ty),dat in all_tiles(r.get_bytes):
    if z!=16:continue
    n=2**16
    def f(x,y,z=None):
      lo=(tx+x/4096)/n*360-180;la=math.degrees(math.atan(math.sinh(math.pi*(1-2*(ty+y/4096)/n))));return m(lo,la)
    a,b=f(0,0);c,e=f(4096,4096)
    if c<x0 or a>x1 or b<y0 or e>y1:continue
    t=mvt.decode(gzip.decompress(dat),default_options={'y_coord_down':True})
    clip=box(-8,-8,4104,4104)
    for k,l in t.items():
      for ft in l['features']:
        g=shape(ft['geometry'])
        if not g.is_valid:g=make_valid(g)
        g=g.intersection(clip)
        if g.is_empty or g.area==0:continue
        g=Polygon if False else g
        import shapely
        c2=shapely.get_coordinates(g)
        import numpy as np
        lo=(tx+c2[:,0]/4096)/n*360-180;la=np.degrees(np.arctan(np.sinh(np.pi*(1-2*(ty+c2[:,1]/4096)/n))))
        g=shapely.set_coordinates(g,np.stack([(lo-LO0)*KX,(la-LA0)*KY],1))
        p=ft['properties'];i=p.get('building_id') or (p['height_id'],round(p['height_m'],1))
        out[k][i].append(g);pr[(k,i)]=p
res={}
for k in out:
  L=[]
  for i,gs in out[k].items():
    g=unary_union([q.buffer(0.03,join_style=2) for q in gs]).buffer(-0.03,join_style=2)
    if not g.intersects(ext):continue
    L.append((g,pr[(k,i)]))
  res[k]=L;print(k,len(L))
pickle.dump((res,(x0,y0,x1,y1)),open('/home/claude/city.pkl','wb'))
import numpy as np
h=np.array([p['height_m'] for g,p in res['building_height']]);e=np.array([p['ground_elevation_m'] for g,p in res['building_height']])
print(np.percentile(h,[0,5,25,50,75,95,99,100]),np.percentile(e,[0,1,50,99,100]))
print('area<6',sum(g.area<6 for g,p in res['building_height']),'verts',sum(len(shapely.get_coordinates(g)) for g,p in res['building_height']))
for g,p in sorted(res['building_height'],key=lambda t:-t[1]['height_m'])[:12]:print(round(p['height_m']),g.centroid,round(g.area))
