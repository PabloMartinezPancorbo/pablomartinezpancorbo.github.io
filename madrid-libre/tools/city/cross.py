import pickle,json,gzip,base64,numpy as np,shapely
from shapely.geometry import *
from shapely.ops import unary_union
exec(open('net.py').read().split("num={};P=[]")[0].replace("print(","(lambda *a:None)("))
dec=lambda s,t:np.frombuffer(gzip.decompress(base64.b64decode(J[s])),t)
def core(k):
  v=dec(k,'<u2').reshape(-1,2)/65535*np.array([J['sx'],J['sy']])+np.array([x0,y0]);i=dec(k+'I','<u4').reshape(-1,3);return unary_union(shapely.polygons(v[i]).tolist())
R=core('road');PV=core('pave').union(core('grass'));B=box(x0,y0,x1,y1)
g=unary_union([e['L'].buffer(e['w'],quad_segs=3) for e in new if e['L'].intersects(B)]).intersection(B)
p=g.difference(R.buffer(.05));q=[a for a in getattr(p,'geoms',[p]) if a.area>25];t=unary_union(q);print('inside',g.area,'missing',t.area,len(q),'on walkable ground',t.intersection(PV).area)
for a in sorted(q,key=lambda a:-a.area)[:12]:print(round(a.area),[round(v) for v in a.centroid.coords[0]])
pickle.dump(t.intersection(PV.buffer(.3)),open('cross.pkl','wb'))
