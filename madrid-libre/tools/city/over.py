import numpy as np,gzip,glob,cv2,pickle,os
D=pickle.load(open('g.pkl','rb'));x0,y0,x1,y1=D['ext'];gx0,gy0,NX,NY=D['g'];S=8.;SS=2
W=int((NX-1)*32/S*SS);H=int((NY-1)*32/S*SS);im=np.full((H,W,3),(96,104,110),np.uint8)  # bgr urban ground
def rd(f):
  b=gzip.decompress(open(f,'rb').read());h=np.frombuffer(b,'<u4',17);o=68;r={}
  for i,k in enumerate(['parts','road','roadI','pave','paveI','grass','grassI','water','waterI','curb','marks','trees','lamps','parked','lights']):
    w=4 if h[1]>>i&1 else 2;r[k]=np.frombuffer(b,'<u4' if w==4 else '<u2',h[2+i],o);n=h[2+i]*w;o+=int(n+(-n)%4)
  return r
fs=[(f,rd(f)) for f in glob.glob('tiles/*.bin')];sh=4
def P(v,I,J):
  x=v[...,0]/65535*1200-200+x0+I*800;y=v[...,1]/65535*1200-200+y0+J*800
  return np.stack([(x-gx0)/S*SS,H-(y-gy0)/S*SS],-1)
q=lambda p:np.round(p*(1<<sh)).astype(np.int32)
for pas in('grass','water','road','parts','trees'):
  for f,r in fs:
    I,J=map(int,os.path.basename(f)[:-4].split('_'))
    if pas=='trees':
      t=r['trees'].reshape(-1,3)
      if len(t):
        p=P(t[:,:2].astype(float),I,J)
        for a in np.round(p).astype(int):
          if 0<=a[1]<H and 0<=a[0]<W:im[a[1],a[0]]=(im[a[1],a[0]]*.45+np.array((38,66,52))*.55).astype(np.uint8)
    elif pas=='parts':
      a=r['parts'];k=0
      while k<len(a):
        st=a[k+1]&15;nr=a[k+2];k+=3;R=[]
        for _ in range(nr):m=int(a[k]);k+=1;R.append(q(P(a[k:k+3*m].reshape(-1,3)[:,:2].astype(float),I,J)));k+=3*m
        cv2.fillPoly(im,R,[(119,131,139),(140,154,160),(112,122,143),(140,131,118),(130,140,151),(150,170,179)][st],cv2.LINE_8,sh)
    else:
      v=r[pas].reshape(-1,2).astype(float)
      if len(v):
        p=q(P(v,I,J));t=p[r[pas+'I'].reshape(-1,3).astype(int)];cv2.fillPoly(im,list(t),{'grass':(62,96,84),'water':(112,92,58),'road':(66,58,54)}[pas],cv2.LINE_8,sh)
im=cv2.resize(im,(W//SS,H//SS),interpolation=cv2.INTER_AREA);print(im.shape)
Hh=D['H'][::-1];dx=np.gradient(Hh,axis=1);dy=np.gradient(Hh,axis=0);sh_=np.clip(1+(dx+dy)*.035,.72,1.22);im=np.clip(im*cv2.resize(sh_,(im.shape[1],im.shape[0]),interpolation=cv2.INTER_CUBIC)[...,None],0,255).astype(np.uint8) # light from the north-west
cv2.imwrite('/home/claude/pablomartinezpancorbo.github.io/madrid-libre/city/map.webp',im,[cv2.IMWRITE_WEBP_QUALITY,72]);cv2.imwrite('/tmp/ov.jpg',cv2.resize(im,None,fx=.45,fy=.45,interpolation=cv2.INTER_AREA))
