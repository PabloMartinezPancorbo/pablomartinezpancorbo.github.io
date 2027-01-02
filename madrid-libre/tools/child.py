# Sculpts the children of the game: a head with a face, two kinds of hair, and a dressed body standing and sitting on the floor. python3 tools/child.py child.json
import numpy as np, json, base64, sys, os
from skimage.measure import marching_cubes
N=np.linalg.norm; A=lambda *a:np.array(a,float)
def cap(p,a,b,ra,rb=None):
    a,b=A(*a),A(*b); rb=ra if rb is None else rb; ab=b-a; h=np.clip(((p-a)@ab)/(ab@ab),0,1); return N(p-a-h[...,None]*ab,axis=-1)-(ra+(rb-ra)*h)
def ell(p,c,r):
    q=p-A(*c); r=A(*r); k0=N(q/r,axis=-1); k1=N(q/(r*r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-6)
def sph(p,c,r): return N(p-A(*c),axis=-1)-r
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k): return -smin(-a,-b,k)
def ss(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def mir(p): q=p.copy(); q[...,0]=np.abs(q[...,0]); return q
EY=(28.5,0,41.5); ER=12.6
def almond(q): # the slit between the lids: >0 inside, seen from the front of an eye
    x=(q[...,0]-EY[0])/12.6; y=q[...,1]-EY[1]-.9*x; up=6.1*np.clip(1-np.abs(x)**2.3,0,1); lo=-4.3*np.clip(1-np.abs(x)**2.2,0,1); return np.minimum(up-y,y-lo)
def curve(p,pts,r):
    d=None
    for (a,ra),(b,rb) in zip(zip(pts,r),zip(pts[1:],r[1:])): c=cap(p,a,b,ra,rb); d=c if d is None else smin(d,c,2.5)
    return d
def head(p):
    q=mir(p); d=ell(p,(0,42,-24),(69,70,84)); d=smin(d,ell(p,(0,28,8),(57,52,48)),30); d=smin(d,ell(p,(0,-20,4),(50,46,50)),28); d=smin(d,ell(q,(26,-23,25),(22,21,21)),20); d=smin(d,ell(p,(0,-53,30),(17,12,14)),20); d=smin(d,ell(q,(38,-34,-8),(18,22,28)),18)
    d=smin(d,ell(q,(27,16,40),(20,6,10)),13) # brow
    d=smax(d,-ell(q,(29,2,66),(17,12,16)),13) # sockets
    lid=smax(sph(q,EY,ER+1.75),EY[2]-q[...,2]-2,3); d=smin(d,lid,5.5)
    f=(q[...,2]>EY[2]+1)&(np.abs(q[...,0]-EY[0])<13.2); al=almond(q); d=np.where(f,smax(d,np.minimum(al*.8,sph(q,EY,ER-1.2)+6),1.1),d)
    cr=np.abs(q[...,1]-(EY[1]+10.2-.055*(q[...,0]-EY[0])**2)); d=d+np.where(q[...,2]>EY[2],1.0*np.exp(-(cr/1.1)**2)*np.clip(1-np.abs(q[...,0]-EY[0])/13,0,1),0) # fold above the lid
    n=cap(p,(0,2,45),(0,-19,57),5.5,7); n=smin(n,sph(p,(0,-21.5,59),7.4),5); n=smin(n,ell(q,(7.4,-23.5,54),(5.4,4.9,6.2)),3.5); d=smin(d,n,9); d=smax(d,-ell(q,(4.3,-28.4,58),(1.9,1.4,1.7)),1.4)
    d=d+.7*np.exp(-(p[...,0]/2.4)**2)*ss(-38,-34,p[...,1])*ss(-27,-30,p[...,1])*(p[...,2]>40)
    d=smin(d,ell(p,(0,-41,39),(21,11,14)),10)
    U=curve(q,[(0,-39,54.6),(5,-38,54.4),(11,-39,51.4),(18.6,-37.6,45)],[1.8,2.2,1.8,1.2]); L=curve(q,[(0,-44.6,53.4),(7,-44.2,52.4),(13,-42,49),(18.6,-37.8,45)],[2.7,2.6,1.9,1.2]); d=smin(d,smin(U,L,.8),2.6)
    m=curve(q,[(0,-41.6,58),(6,-41.3,56.8),(11,-40.3,54),(16,-37.8,49)],[.45,.45,.35,.1]); d=smax(d,-m,1.2)
    e=(q-A(64,-3,-17))/.84; c,s=np.cos(.2),np.sin(.2); E=np.stack([e[...,0]*c-e[...,2]*-s,e[...,1],-e[...,0]*s*1+e[...,2]*c],-1); r=np.sqrt((E[...,1]/27)**2+((E[...,2]+2)/16.5)**2); ear=np.maximum(np.abs(E[...,0]-3-5.5*ss(.2,1,r))-2.5,(r-1)*15); rim=np.sqrt(((r-.93)*16)**2+(E[...,0]-8)**2)-2.7; ear=smin(ear,rim,3); ear=smin(ear,ell(E,(5,-22,4),(4.5,6.5,5.5)),4); d=smin(d,ear*.84,6)
    d=smin(d,cap(p,(0,-45,-20),(0,-112,-30),29,28),20); return d
def strands(p,f,a):
    an=np.arctan2(p[...,0],p[...,2]+20); return a*(np.sin(an*46+p[...,1]*f+3*np.sin(an*7+p[...,1]*.04))*.5+np.sin(an*83-p[...,1]*f*.7)*.3+np.sin(an*19+p[...,1]*.05)*.7)
def hair(kind):
    def f(p):
        q=mir(p); d=ell(p,(0,45,-26),(76,75,90)); line=46-.006*q[...,0]**2+ (1.1*np.sin(p[...,0]*.14+1)+.4*np.sin(p[...,0]*.3)); front=smax(d,(line-p[...,1])*.8,3)
        side=(-6 if kind=='short' else -200); back=ss(8,-24,p[...,2]); low=np.where(kind=='short',-34.,-92.); cut=line*(1-back)+(low+(6*np.sin(np.arctan2(p[...,0],p[...,2])*9) if kind=='long' else 0))*back
        d=smax(d,(cut-p[...,1])*.6,4)
        if kind=='long': # falls behind the ears to the shoulders, fuller at the ends
            c=smax(ell(p,(0,-18,-26),(83,96,68)),-ell(p,(0,-36,26),(60,140,58)),8); c=smax(c,(-94+5*np.sin(np.arctan2(p[...,0],p[...,2])*8)-p[...,1]),5); d=smin(d,c,14)
        # fringe
        fr=smax(ell(p,(0,36,-14),(70,60,82)),(27+1.4*np.sin(p[...,0]*.16)+.5*np.sin(p[...,0]*.34+2)+.010*(p[...,0]-9)**2-p[...,1])*.8,3); fr=np.where(p[...,2]>0,fr,50); d=smin(d,fr,7)
        d=smax(d,-(head(p)+2.0),1.5) if False else d
        edge=27+1.4*np.sin(p[...,0]*.16)+.5*np.sin(p[...,0]*.34+2)+.010*(p[...,0]-9)**2; calm=np.where(p[...,2]>0,ss(1,14,np.minimum(np.abs(p[...,1]-edge),np.abs(p[...,1]-line)+4)),1) # no ridges where the hair meets the face
        return d+strands(p,.05,1.05)*calm
    return f
def fold(p,y0,y1,a,f): w=ss(y0-60,y0,p[...,1])*(1-ss(y1,y1+60,p[...,1])); an=np.arctan2(p[...,0],p[...,2]); return a*w*(np.sin(p[...,1]*f+2*np.sin(an*2+1)+np.sin(an*3))*.6+np.sin(p[...,1]*f*.53+an*2)*.5)
# body: origin on the floor, 1.0 = one millimetre, shoulders at 830, neck joint at 880 (the head hangs from there)
def hand(p,w,d,n): # wrist, direction of the fingers, direction of the palm
    w,d,n=A(*w),A(*d)/N(d),A(*n)/N(n); s=np.cross(d,n); o=ell_dir(p,w+d*26,[(d,27),(s,22),(n,10)])
    for i,u in enumerate((-14.5,-5,4.8,13.8)): b=w+d*44+s*u; L=(26,31,30,23)[i]; m=b+d*L*.55+n*3; o=smin(o,smin(cap(p,b,m,5.6,5.2),cap(p,m,m+d*L*.5+n*7,5.2,4.5),2),4)
    t=w+d*14-s*17+n*3; return smin(o,smin(cap(p,t,t+d*17-s*9+n*5,7,6),cap(p,t+d*17-s*9+n*5,t+d*33-s*8+n*11,6,5),2),6)
def ell_dir(p,c,ax):
    q=p-c; u=np.stack([q@v for v,_ in ax],-1); r=A(*[r for _,r in ax]); k0=N(u/r,axis=-1); k1=N(u/(r*r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-6)
def ring(p,c,a,b,r): q=p-A(*c); l=np.sqrt((q[...,0]/a)**2+(q[...,2]/b)**2); return np.sqrt(((l-1)*(a+b)/2)**2+(q[...,1]+.16*q[...,2])**2)-r
def stand():
    def parts(p):
        q=mir(p); t=smin(ell(p,(0,735,-4),(94,118,64)),ell(p,(0,610,4),(92,112,70)),50); t=smin(t,cap(q,(44,814,-8),(94,798,-10),26,27),34); t=smax(t,520-p[...,1],8); t=t+fold(p,520,700,2.2,.055)
        arm=smin(cap(q,(100,794,-10),(134,668,-14),28,25),cap(q,(134,668,-14),(142,546,12),25,22),14)+fold(p,560,780,2.0,.075); arm=smax(arm,(548-p[...,1]),4); t=smin(t,arm,16); t=smax(t,-ell(p,(0,868,-10),(41,46,38)),3); t=smin(t,ring(p,(0,836,-9),39,36,4.4),2.5)
        l=smin(ell(p,(0,540,0),(98,70,72)),smin(cap(q,(48,520,0),(56,290,6),56,42),cap(q,(56,290,6),(58,70,-4),42,37),14),26)+fold(p,70,330,2.6,.06)+fold(p,430,520,1.5,.09); l=smax(l,52-p[...,1],5)
        s=smin(ell(q,(60,34,26),(33,30,66)),ell(q,(59,46,-12),(32,38,38)),14); s=smax(s,3-p[...,1],3); sole=smax(ell(q,(60,24,20),(38,60,80)),np.abs(p[...,1]-10)-9,2); s=smin(s,sole,1.5)
        h=hand(q,(142,550,14),(.02,-1,.16),(-1,0,.1)); return [t,l,s,h]
    return parts
def sit(): # cross-legged on the floor, hands busy in front
    def parts(p):
        q=mir(p); y=p[...,1]; t=smin(ell(p,(0,297,2),(94,120,66)),ell(p,(0,160,-6),(96,112,76)),50); t=smin(t,cap(q,(44,378,6),(94,362,4),26,27),34); t=smax(t,72-y,8)+fold(p,70,250,3.0,.06)
        arm=smin(cap(q,(100,358,4),(146,250,52),28,25),cap(q,(146,250,52),(76,178,140),25,22),14)+fold(p,180,340,1.8,.08); t=smin(t,arm,14); t=smax(t,-ell(p,(0,432,4),(41,46,38)),3); t=smin(t,ring(p,(0,400,5),39,36,4.4),2.5)
        l=smin(ell(p,(0,66,-4),(112,68,84)),smin(cap(q,(56,62,30),(212,66,150),54,42),cap(q,(212,66,150),(34,42,222),42,35),14),24)+fold(p,0,130,2.4,.08); l=smax(l,2-y,6)
        s=smin(ell_dir(q,A(-14,34,238),[(unit((-1,-.05,.25)),64),(A(0,1,0),30),(unit((.25,0,1)),33)]),sph(q,(18,38,228),34),14); s=smax(s,2-y,3)
        h=hand(q,(78,180,138),(-.62,-.45,.62),(-.3,-.8,-.5)); return [t,l,s,h]
    return parts
def unit(v): v=A(*v); return v/N(v)
def mesh(field,lo,hi,res,name,e=.5,ks=(6,16,34),aof=None):
    ax=[np.arange(l,h+res,res) for l,h in zip(lo,hi)]; P=np.stack(np.meshgrid(*ax,indexing='ij'),-1); vol=np.concatenate([field(P[i:i+12]) for i in range(0,P.shape[0],12)]); v,t,_,_=marching_cubes(vol,0,spacing=(res,)*3); v=v+A(*lo); g=np.stack([field(v+e*np.eye(3)[i])-field(v-e*np.eye(3)[i]) for i in range(3)],-1); g/=np.maximum(N(g,axis=-1,keepdims=True),1e-9); ao=np.ones(len(v)); af=aof or field
    for h,w in zip(ks,(.35,.35,.3)): ao-=w*np.clip((h-af(v+g*h))/h,0,1)
    print(name,len(v),len(t)); return v,g,t,np.clip(ao,0,1)
def pack(v,g,t,ao,a,b,sc):
    assert len(v)<65536; f=lambda x:base64.b64encode(x.tobytes()).decode(); return dict(s=sc,p=f(np.round(v/sc).astype('<i2')),n=f(np.round(g*127).astype('i1')),c=f(np.stack([np.round(ao*255),a,b],-1).astype('u1')),i=f(t.astype('<u2')))
if __name__=='__main__':
    o={}; v,g,t,ao=mesh(head,(-88,-104,-116),(88,118,74),2.8,'head',.4,(3,8,18)); q=mir(v); lip=np.minimum(curve(q,[(0,-39,54.6),(5,-38,54.4),(11,-39,51.4),(17,-38,45.6)],[1.8,2.2,1.7,.9]),curve(q,[(0,-44.6,53.4),(7,-44.2,52.4),(12.5,-42.2,49.4),(16,-39.4,47.6)],[3.9,3.8,2.6,1.2])); L=ss(1.3,-.3,lip)
    bl=np.exp(-(N((q-A(34,-20,44))/A(15,12,16),axis=-1))**2)*.9; bl=np.maximum(bl,np.exp(-(N((v-A(0,-24,66))/A(9,8,9),axis=-1))**2)*.5); bl=np.maximum(bl,np.exp(-(N((q-A(72,0,-18))/A(12,26,18),axis=-1))**2)*.6)
    o['head']=pack(v,g,t,ao,np.round(L*255),np.round(bl*255),.01)
    for k in ('short','long'):
        f=hair(k); v,g,t,ao=mesh(f,(-92,-104,-128),(92,132,82),2.9,k,.6,(5,12,24)); keep=(head(v)>-6)[t].any(1); t=t[keep]; u=np.unique(t); m=np.zeros(len(v),int); m[u]=np.arange(len(u)); v,g,ao,t=v[u],g[u],ao[u],m[t]; print(len(v)); o[k]=pack(v,g,t,ao,np.zeros(len(v)),np.zeros(len(v)),.01)
    for k,P,hi in (('stand',stand(),(215,900,110)),('sit',sit(),(275,470,300))):
        F=lambda p:np.min(P(p),axis=0); v,g,t,ao=mesh(F,(-hi[0],-6,-110),hi,7.4,k,.8,(10,28,60)); w=np.argmin(np.stack(P(v),-1),-1); Q=np.stack(P(v),-1); soft=lambda ins:np.round(255*np.clip(.5+(np.min(np.where(ins,1e9,Q),-1)-np.min(np.where(ins,Q,1e9),-1))/16,0,1)); o[k]=pack(v,g,t,ao,soft(A(0,1,1,0)>0),soft(A(0,0,1,1)>0),.05)
    json.dump(o,open(sys.argv[1],'w'),separators=(',',':')); print(os.path.getsize(sys.argv[1]))
