# whole-city files: street graph, terrain, far skyline, overview picture
import pickle,math,json,gzip,struct,collections,re,sys
import numpy as np
from scipy.spatial import cKDTree
sys.setrecursionlimit(10000)
OUT='/home/claude/pablomartinezpancorbo.github.io/madrid-libre/city/'
import os;os.makedirs(OUT,exist_ok=True)
D=pickle.load(open('g.pkl','rb'));E,nod=D['E'],D['nod'];x0,y0,x1,y1=D['ext']
J=json.load(open(OUT+'../city.json'));CN=np.array(J['nodes']);kc=cKDTree(CN)
ins=lambda p,m=0:x0-m<=p[0]<=x1+m and y0-m<=p[1]<=y1+m
idx={}
used={k for e in E for k in(e['a'],e['b'])}
for k in used:
  p=nod[k][0]
  if ins(p,300):
    d,i=kc.query(p)
    if d<.12:idx.setdefault(k,int(i))
print('shared nodes',len(idx),'of',len(CN))
CE={(a,b) for a,b,*_ in ((e[0],e[1]) for e in J['edges'])}
new=[]
for e in E:
  a,b=idx.get(e['a']),idx.get(e['b'])
  if a is not None and b is not None and (a,b) in CE:continue
  if ins(nod[e['a']][0]) and ins(nod[e['b']][0]) and e['core']:continue   # lanes the centre left out on purpose
  new.append(e)
print('outer edges',len(new))
# strongly connected component around the centre
fw=collections.defaultdict(list);bw=collections.defaultdict(list);nid=lambda k:idx.get(k,k)
for e in new:
  a,b=nid(e['a']),nid(e['b']);fw[a].append(b);bw[b].append(a)
  if not e['ow'] and False:pass
for e in J['edges']:fw[e[0]].append(e[1]);bw[e[1]].append(e[0])
def reach(s,A):
  S={s};q=[s]
  while q:
    n=q.pop()
    for m in A[n]:
      if m not in S:S.add(m);q.append(m)
  return S
ok=reach(0,fw)&reach(0,bw);print('connected',len(ok))
new=[e for e in new if nid(e['a']) in ok and nid(e['b']) in ok];print('kept',len(new))
num={};P=[]
for e in new:
  for k in(e['a'],e['b']):
    if k not in idx and k not in num:num[k]=len(CN)+len(P);P.append(nod[k][0])
names=list(J['names']);ni={n:i for i,n in enumerate(names)}
LIM=dict(motorway=90,motorway_link=60,trunk=70,trunk_link=50,primary=50,secondary=50,tertiary=30,residential=30,living_street=20,unclassified=40)
A=[];B=[];F=[];W=[];SP=[];LM=[];NM=[];TW=[];LEN=[];CNT=[];PT=[];seen={}
for i,e in enumerate(new):
  a=idx.get(e['a'],num.get(e['a']));b=idx.get(e['b'],num.get(e['b']));L=e['L'];key=round(L.length,1);t=-1
  if not e['ow']:t=seen.pop((b,a,key),-1);seen[(a,b,key)]=i if t<0 else seen.get((a,b,key),i)
  lim=e['ms'] or (LIM.get(e['hw'],30) if e['hw'] not in('primary','secondary') or e['lanes']>1+(not e['ow']) else 30);A.append(a);B.append(b);F.append(min(15,e['lanes'])|e['ow']<<4|(t>=0)<<5|(e['hw'] in('motorway','trunk','motorway_link','trunk_link'))<<6);W.append(round(e['w']*10));LM.append(lim);SP.append({'motorway':25,'trunk':21,'motorway_link':15,'trunk_link':14,'primary':14,'secondary':13,'tertiary':10}.get(e['hw'],7.5)*2);LEN.append(L.length)
  if e['n'] not in ni:ni[e['n']]=len(names);names.append(e['n'])
  NM.append(ni[e['n']]);TW.append(t)
  if t>=0:CNT.append(0);continue
  c=np.array(L.simplify(.35).coords);CNT.append(len(c));PT.append(np.diff(np.round(c*10),axis=0,prepend=0).astype(np.int32))
a_=lambda v,t:np.array(v,dtype=t)
bufs=[('nodes',a_(P,'<f4').ravel()),('len',a_(LEN,'<f4')),('a',a_(A,'<u4')),('b',a_(B,'<u4')),('tw',a_(TW,'<i4')),('pt',np.concatenate(PT).astype('<i4').ravel()),('name',a_(NM,'<u2')),('cnt',a_(CNT,'<u2')),('f',a_(F,'u1')),('w',a_(np.clip(W,0,255),'u1')),('lim',a_(LM,'u1')),('sp',a_(SP,'u1'))]
H=D['H'];gx0,gy0,NX,NY=D['g'];HH=np.round((H+200)*100).astype('<u2');dh=np.diff(HH.astype(np.int32),axis=1,prepend=0).astype('<i2')
bufs.append(('H',dh.ravel()))
# far skyline: one block for each 50 m square, and every tower by itself
G,E_,Hh,A2,C=D['G'],D['E_'],D['H_'],D['A'],D['C'];BIv,AP=D['BI'],D['AP'];inC=(C[:,0]>=x0)&(C[:,0]<=x1)&(C[:,1]>=y0)&(C[:,1]<=y1)
FAR=[];cell=collections.defaultdict(list)
for i in range(len(A2)):
  x,y=C[i]
  if not(gx0<x<gx0+(NX-1)*32 and gy0<y<gy0+(NY-1)*32):continue
  if Hh[i]>42 and A2[i]>120:
    b=G[i].minimum_rotated_rectangle.exterior.coords;u=(b[1][0]-b[0][0],b[1][1]-b[0][1]);v=(b[2][0]-b[1][0],b[2][1]-b[1][1]);w,d=math.hypot(*u),math.hypot(*v);k=math.sqrt(A2[i]/max(1,w*d));FAR.append((x,y,w*k,d*k,E_[i]+Hh[i],Hh[i],math.atan2(u[1],u[0]),3))
  else:cell[(int((x-gx0)//50),int((y-gy0)//50))].append(i)
for (i,j),l in cell.items():
  l=np.array(l);a=A2[l].sum()
  if a<110:continue
  m=(C[l]*A2[l][:,None]).sum(0)/a;s=min(46,math.sqrt(a)*1.05);t=((E_[l]+Hh[l])*A2[l]).sum()/a;FAR.append((m[0],m[1],s,s,t,(Hh[l]*A2[l]).sum()/a,0,(i*7+j*13)%3))
FAR=np.array(FAR);print('far',len(FAR));q=np.stack([(FAR[:,0]-gx0)*2.5,(FAR[:,1]-gy0)*2.5,FAR[:,2]*10,FAR[:,3]*10,(FAR[:,4]+200)*20,np.minimum(FAR[:,5],300)*20,(FAR[:,6]%math.pi)*1000,FAR[:,7]],1);q=np.clip(np.round(q),0,65535).astype('<u2');q=q[np.lexsort((q[:,0]//2000,q[:,1]//2000))];bufs.append(('farData',q.ravel()))
import mapbox_earcut as ec,shapely
cr=pickle.load(open('cross.pkl','rb'));CV=[];CI=[];CR=[];n=0
def grid(g,ax,ay,bx,by):
  global n
  if g.is_empty:return
  if bx-ax<=16.01 and by-ay<=16.01:
    for q in getattr(g,'geoms',[g]):
      if q.geom_type!='Polygon' or q.area<.1:continue
      rs=[np.array(r.coords)[:-1] for r in [q.exterior]+list(q.interiors)];v=np.concatenate(rs);t=ec.triangulate_float64(v,np.cumsum([len(r) for r in rs]).astype(np.uint32));CV.append(v);CI.append(np.array(t)+n);n+=len(v)
  elif bx-ax>=by-ay:m=ax+max(1,round((bx-ax)/32))*16;grid(shapely.clip_by_rect(g,ax,ay,m,by),ax,ay,m,by);grid(shapely.clip_by_rect(g,m,ay,bx,by),m,ay,bx,by)
  else:m=ay+max(1,round((by-ay)/32))*16;grid(shapely.clip_by_rect(g,ax,ay,bx,m),ax,ay,bx,m);grid(shapely.clip_by_rect(g,ax,m,bx,by),ax,m,bx,by)
cr=cr.buffer(0).simplify(.2).buffer(0);grid(cr,x0,y0,x0+3616,y0+2576);bufs.append(('cross',np.concatenate(CV).astype('<f4').ravel()));bufs.append(('crossI',np.concatenate(CI).astype('<u4')))
head=dict(names=names[len(J['names']):],n0=len(CN),e0=len(J['edges']),x0=x0,y0=y0,x1=x1,y1=y1,gx0=gx0,gy0=gy0,NX=NX,NY=NY,cs=32,ts=800,rng=D['rng'],bufs=[]);o=0;body=[]
for n,v in bufs:
  b=v.tobytes();head['bufs'].append([n,v.dtype.str[1:],o,len(v)]);b+=b'\0'*(-len(b)%4);o+=len(b);body.append(b)
h=json.dumps(head,ensure_ascii=False).encode();h+=b' '*(-len(h)%4);z=gzip.compress(struct.pack('<I',len(h))+h+b''.join(body),9);open(OUT+'net.bin','wb').write(z);print('net.bin',len(z));print([(n,len(v)) for n,v in bufs]);print(collections.Counter(LM))
