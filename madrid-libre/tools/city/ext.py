# whole city: decode one district file at zoom 16, stitch features cut by tile borders, local metres, pickle per district
import gzip,math,pickle,collections,sys
import numpy as np,shapely
from pmtiles.reader import Reader,MmapSource,all_tiles
import mapbox_vector_tile as mvt
from shapely.geometry import shape,box
from shapely.ops import unary_union
from shapely.validation import make_valid
LA0,LO0=40.41932,-3.69308
KX=111320*math.cos(math.radians(40.418));KY=111050
def run(d):
  out={'building_age':collections.defaultdict(list),'building_height':collections.defaultdict(list)};pr={}
  r=Reader(MmapSource(open(f'/home/claude/dl/raw/b{d}.pmtiles','rb')));clip=box(-8,-8,4104,4104)
  for (z,tx,ty),dat in all_tiles(r.get_bytes):
    if z!=16:continue
    n=2**16;t=mvt.decode(gzip.decompress(dat),default_options={'y_coord_down':True})
    for k,l in t.items():
      if k not in out:continue
      for ft in l['features']:
        g=shape(ft['geometry'])
        if not g.is_valid:g=make_valid(g)
        g=g.intersection(clip)
        if g.is_empty or g.area==0:continue
        c2=shapely.get_coordinates(g);lo=(tx+c2[:,0]/4096)/n*360-180;la=np.degrees(np.arctan(np.sinh(np.pi*(1-2*(ty+c2[:,1]/4096)/n))))
        g=shapely.set_coordinates(g,np.stack([(lo-LO0)*KX,(la-LA0)*KY],1));p=ft['properties'];i=p.get('building_id') or (p['height_id'],round(p['height_m'],1));out[k][i].append(g);pr[(k,i)]=p
  res={}
  for k in out:
    L=[]
    for i,gs in out[k].items():
      g=gs[0] if len(gs)==1 else unary_union([q.buffer(0.03,join_style=2) for q in gs]).buffer(-0.03,join_style=2)
      if not g.is_empty:L.append((g,pr[(k,i)]))
    res[k]=L
  pickle.dump(res,open(f'd{d}.pkl','wb'));print(d,{k:len(v) for k,v in res.items()},flush=True)
if __name__=='__main__':
  from multiprocessing import Pool
  with Pool(2) as p:p.map(run,[f'{i:02d}' for i in range(1,22)],chunksize=1)
