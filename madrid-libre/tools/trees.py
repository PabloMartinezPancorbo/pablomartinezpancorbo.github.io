# Composes the branch cards of the conifers from the photographed pine twig of ez-tree, and shrinks its bark (MIT).
# usage: python3 tools/trees.py FOLDER, where FOLDER holds the pictures of @dgreenheck/ez-tree 1.1.0 (the images inside build/ez-tree.es.js, in order: t0.jpeg … t19.png)
import numpy as np, cv2, sys, os, tempfile
SRC=sys.argv[1]+'/';TMP=tempfile.mkdtemp()+'/'
src=cv2.cvtColor(np.array(__import__('PIL.Image',fromlist=['x']).open(SRC+'t19.png').convert('RGBA')),cv2.COLOR_RGBA2BGRA)
ys,xs=np.where(src[...,3]>40);tw=src[ys.min():ys.max()+1,xs.min():xs.max()+1];rng=np.random.default_rng(5)
sub=[tw]                                   # the whole twig, and pieces of it
h,w=tw.shape[:2];print(w,h)
S=1024
def blank(): return np.zeros((S,S,4),np.float32)
def paste(dst,im,x,y,ang,size,shade=1,tint=(1,1,1),flip=False):
    im=im[:,::-1] if flip else im;H,W=im.shape[:2];k=size/H
    # foot of the twig at x,y; ang: 0 = up, clockwise
    M=np.array([[k,0,-W*.5*k],[0,k,-H*k],[0,0,1]]);c,s=np.cos(ang),np.sin(ang);R=np.array([[c,-s,x],[s,c,y],[0,0,1]]);A=(R@M)[:2]
    p=im.astype(np.float32).copy();p[...,:3]*=p[...,3:]/255
    q=cv2.warpAffine(p,A,(S,S),flags=cv2.INTER_AREA if k<.6 else cv2.INTER_LINEAR);a=q[...,3:]/255;q[...,:3]*=np.array(tint,np.float32)*shade;dst[...,:3]=dst[...,:3]*(1-a)+q[...,:3];dst[...,3:]=dst[...,3:]*(1-a)+q[...,3:]
def finish(d,name,sz=512):
    a=d[...,3:]/255;rgb=np.where(a>.02,d[...,:3]/np.maximum(a,.02),0);out=np.dstack([rgb,d[...,3]]).clip(0,255).astype(np.uint8);out=cv2.resize(out,(sz,sz),interpolation=cv2.INTER_AREA)
    # bleed the colour outwards, so that no dark edge shows
    m=out[...,3]>90;c=out[...,:3].astype(np.float32)*m[...,None];n=m.astype(np.float32);acc=c.copy();cnt=n.copy()
    for r in (3,9,27,81):
        b=cv2.blur(c,(r,r));k=cv2.blur(n,(r,r));f=(cnt<.5)&(k>.001);acc[f]=b[f]/k[f][:,None];cnt[f]=1
    acc[cnt<.5]=c[m].mean(0);out[...,:3]=acc.clip(0,255);cv2.imwrite(TMP+f'{name}.png',out);return out
# 1. stone pine: a rounded cushion of short shoots that all look up
d=blank()
for layer in range(3):
    n=[34,40,34][layer]
    for i in range(n):
        u=rng.uniform(-1,1);x=S/2+u*S*.27;top=.30+.16*abs(u)**2;y=S*(.93-.16*layer-rng.uniform(0,.12));ang=u*1.05+rng.normal(0,.3);paste(d,tw,x,y,ang,S*rng.uniform(.26,.36),[.42,.68,1.0][layer]*rng.uniform(.88,1.1),(.62,.92,.86),rng.random()<.5)
finish(d,'stone')
# 2. Aleppo pine: open, lighter, tufts at the ends of thin twigs
d=blank()
for i in range(46):
    a=rng.normal(0,.85);r=rng.uniform(.05,.42)*S;x=S/2+np.sin(a)*r;y=S*.97-np.cos(a)*r*1.15;paste(d,tw,x,y,a*1.1+rng.normal(0,.3),S*rng.uniform(.2,.34),rng.uniform(.62,.8)+.35*(1-y/S),(.62,1.0,.98),rng.random()<.5)
finish(d,'aleppo')
# 3. cedar: one bough seen from the side, going right, with curtains of twigs that hang
d=blank();rib=lambda u:S*(.20+.02*u+.20*u*u)
for layer in range(3):
    for i in range(46):
        u=rng.uniform(.0,1)**.85;x=S*(.09+.78*u);y=rib(u)+rng.uniform(-.03,.02)*S;L=S*(.15+.27*np.sin(min(1,u*1.12)*np.pi)**.8)*rng.uniform(.6,1.15);paste(d,tw,x,y,np.pi-.5*rng.uniform(-.3,1)*(1-u*.2)+rng.normal(0,.2),L,[.45,.72,1.0][layer]*rng.uniform(.86,1.1),(.70,1.02,1.03),rng.random()<.5)
for i in range(26):
    u=rng.uniform(.05,1);paste(d,tw,S*(.06+.78*u),rib(u)+6,1.35+rng.normal(0,.4),S*rng.uniform(.1,.17),1.05,(.72,1.08,1.1),rng.random()<.5)
for i in range(60):
    u=i/60;cv2.line(d,(int(S*(.0+.86*u)),int(rib(u))),(int(S*(.86*(u+1/60))),int(rib(u+1/60))),(34,46,60,255),int(9*(1-u)+3),cv2.LINE_AA)
finish(d,'cedar')
A=np.zeros((1024,1024,4),np.uint8)
for i,n in enumerate(['stone','aleppo','cedar']):
    A[i//2*512:i//2*512+512,i%2*512:i%2*512+512]=cv2.imread(TMP+f'{n}.png',-1)
t=blank();paste(t,tw,S/2,S*.98,0,S*.93,.95,(.75,.95,.9));A[512:,512:]=finish(t,'twig')
import PIL.Image as I
# olive and dusty rather than Christmas green; and each quarter keeps clear of its neighbours
hsv=cv2.cvtColor(A[...,:3],cv2.COLOR_BGR2HSV).astype(np.float32);hsv[...,1]*=.72;hsv[...,2]*=1.08;A[...,:3]=cv2.cvtColor(hsv.clip(0,255).astype(np.uint8),cv2.COLOR_HSV2BGR)
for i in (0,512): A[:, i:i+6,3]=0;A[:,i+506:i+512,3]=0;A[i:i+6,:,3]=0;A[i+508:i+512,:,3]=0
A[1000:1016,1000:1016]=(58,78,98,255)   # a patch of plain bark for the trees far away
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../trees/');os.makedirs(O,exist_ok=True)
I.fromarray(cv2.cvtColor(A,cv2.COLOR_BGRA2RGBA)).save(O+'needles.webp',quality=82,alpha_quality=80,exact=True)
for n,k in (('bark',9),('barkn',10)): I.open(SRC+f't{k}.jpeg').convert('RGB').resize((512,512),I.LANCZOS).save(O+n+'.webp',quality=80)
for n,k in (('bark2',13),('bark2n',14)): I.open(SRC+f't{k}.jpeg').convert('RGB').resize((512,512),I.LANCZOS).save(O+n+'.webp',quality=78)
# the broad-leaved trees of the streets: a round bunch from the photographed oak and ash twigs
L=[]
for k in (18,16):
    s_=cv2.cvtColor(np.array(I.open(SRC+f't{k}.png').convert('RGBA')),cv2.COLOR_RGBA2BGRA);ys,xs=np.where(s_[...,3]>40);L.append(s_[ys.min():int(ys.min()+(ys.max()-ys.min())*.86),xs.min():xs.max()+1])
d=blank()
for layer in range(3):
    for i in range([38,38,38][layer]):
        a=rng.uniform(0,6.28);r=np.sqrt(rng.random())*S*[.27,.22,.15][layer];x=S/2+np.cos(a)*r;y=S/2+np.sin(a)*r;paste(d,L[int(rng.random()<.35)],x,y,a+np.pi/2+rng.normal(0,.5),S*rng.uniform(.19,.27),[.62,.8,.98][layer]*rng.uniform(.85,1.12),(.8,.9,.92),rng.random()<.5)
o=finish(d,'broad');h_=cv2.cvtColor(o[...,:3],cv2.COLOR_BGR2HSV).astype(np.float32);h_[...,1]*=.78;o[...,:3]=cv2.cvtColor(h_.clip(0,255).astype(np.uint8),cv2.COLOR_HSV2BGR);print('edge',o[:4,:,3].max(),o[-4:,:,3].max(),o[:,:4,3].max(),o[:,-4:,3].max())
I.fromarray(cv2.cvtColor(o,cv2.COLOR_BGRA2RGBA)).save(O+'leaves.webp',quality=82,alpha_quality=80,exact=True)
