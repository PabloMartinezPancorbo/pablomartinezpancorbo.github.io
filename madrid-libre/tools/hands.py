import numpy as np, json, base64, sys
from skimage.measure import marching_cubes
N=np.linalg.norm; A=lambda *a:np.array(a,float)
def cap(p,a,b,ra,rb):
    ab=b-a; h=np.clip(((p-a)@ab)/(ab@ab),0,1); return N(p-a-h[...,None]*ab,axis=-1)-(ra+(rb-ra)*h)
def ell(p,c,r,R=None):
    q=p-c
    if R is not None:q=q@R
    k0=N(q/r,axis=-1);k1=N(q/(r*r),axis=-1);return k0*(k0-1)/np.maximum(k1,1e-6)
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def unit(v): return v/N(v)
class Finger:
    def __init__(s,J,R,nail): s.J=[A(*j) for j in J]; s.R=R; s.nail=unit(A(*nail)) # joints, radii, direction the back of the last joint looks
    def d(s,p,full=True):
        J,R=s.J,s.R; d=cap(p,J[0],J[1],R[0],R[1])
        for i in range(1,len(J)-1): d=smin(d,cap(p,J[i],J[i+1],R[i]*.985,R[i+1]),4.5)
        # knuckles slightly thicker, pad of the fingertip fuller, flattened a little under the nail
        for i in range(1,len(J)-1): d=smin(d,N(p-J[i],axis=-1)-R[i]*1.005,5)
        a,b=J[-2],J[-1]; t=unit(b-a); n=unit(s.nail-t*(s.nail@t)); s.t,s.n=t,n; L=N(b-a)
        d=smin(d,N(p-(a+t*L*.72-n*R[-1]*.18),axis=-1)-R[-1]*1.0,4)
        if full:
            q=p-b; u=q@t; w=np.cross(t,n); v=q@w; h=q@n; r=R[-1]
            # nail: a plate set in a shallow groove
            U=(u+r*.08)/(r*.98); V=v/(r*.80); e=np.maximum(np.abs(U)**2.6+np.abs(V)**2.6,1e-9)**(1/2.6); on=(h>r*.1)
            d=d+np.where(on,.55*np.exp(-((e-1.03)/.10)**2),0)-np.where(on&(e<1),.18,0)
            for i in range(2 if R[0]>12.9 else 1,len(J)-1): # creases over the joints, on the back
                c=J[i]; t2=unit(J[i+1]-J[i-1]); nb=unit((J[i]-(J[i-1]+J[i+1])/2)+1e-6); q2=p-c; uu=q2@t2; hh=q2@nb
                for k,(o,am) in enumerate([(-2.6,.16),(-.9,.26),(.9,.24),(2.7,.15)]): d=d+np.where(hh>0,am*np.exp(-((uu-o+.5*np.sin((q2@np.cross(t2,nb))*.7+k))/.38)**2)*np.clip(hh/R[i],0,1),0)
                for o in (-1.0,1.2): d=d+np.where(hh<0,.35*np.exp(-((uu-o)/.5)**2),0)
        return d
    def nailmask(s,p):
        b=s.J[-1];q=p-b;r=s.R[-1];u=q@s.t;v=q@np.cross(s.t,s.n);h=q@s.n; e=(np.abs((u+r*.08)/(r*.98))**2.6+np.abs(v/(r*.80))**2.6)**(1/2.6); return np.where(h>r*.05,e,3.), u/r
def build(F,palm,lo,hi,res,hide,sleeve,name):
    ax=[np.arange(l,h+res,res) for l,h in zip(lo,hi)]; P=np.stack(np.meshgrid(*ax,indexing='ij'),-1)
    def field(p,full=True):
        d=palm(p)
        for f in F: d=smin(d,f.d(p,full),4.2)
        return d
    vol=np.concatenate([field(P[i:i+20]) for i in range(0,P.shape[0],20)]); v,t,_,_=marching_cubes(vol,0,spacing=(res,)*3); v=v+A(*lo)
    keep=~hide(v); m=keep[t].any(1); t=t[m]; u=np.unique(t); mp=-np.ones(len(v),int); mp[u]=np.arange(len(u)); v=v[u]; t=mp[t]
    e=.25; g=np.stack([field(v+e*np.eye(3)[i])-field(v-e*np.eye(3)[i]) for i in range(3)],-1); g/=N(g,axis=-1,keepdims=True)
    ao=np.ones(len(v))
    for k,(h,w) in enumerate([(2,.35),(5,.35),(11,.3)]): ao-=w*np.clip((h-field(v+g*h,False))/h,0,1)
    kind=np.full(len(v),3.); tip=np.full(len(v),-1.); red=np.zeros(len(v))
    for f in F:
        nm,uu=f.nailmask(v); on=nm<kind; kind[on]=nm[on]; tip[on]=uu[on]
        red=np.maximum(red,np.exp(-(N(v-f.J[-1],axis=-1)/ (f.R[-1]*1.5))**2)); 
        for j in f.J[1:-1]: red=np.maximum(red,.7*np.exp(-(N(v-j,axis=-1)/(f.R[1]*1.1))**2))
    print(name,len(v),len(t)); return v,g,t,np.clip(ao,0,1),kind,red,tip
def pack(M):
    v,g,t,ao,kind,red,tip=M; q=np.round(v*100).astype('<i2'); n=np.round(g*127).astype('i1'); c=np.stack([np.round(ao*255),np.round(np.clip(kind/3,0,1)*255),np.round(red*255),np.round(np.clip(tip/4+.5,0,1)*255)],-1).astype('u1'); assert len(v)<65536
    return dict(p=base64.b64encode(q.tobytes()).decode(),n=base64.b64encode(n.tobytes()).decode(),c=base64.b64encode(c.tobytes()).decode(),i=base64.b64encode(t.astype('<u2').tobytes()).decode())
def hold():
    fs=[]
    for y,(b,mx,tip),r in [(44,(-6,36,0),7.6),(21,(-13,14,0),7.9),(-3,(-17,-8,0),7.5),(-25,(-19,-28,0),6.6)]:
        k=r/7.6; fs.append(Finger([(b,mx,-22),(-45.5-k*1.5,y-1,-15),(-46.8-k*1.2,y+1.2,3.2),(-39.6,y+3.2,11.3)],[9.6*k,8.7*k,7.9*k,6.9*k],(-1,.05,1.25)))
    th=Finger([(24,-96,-27),(44,-55,-15),(47.5,-17,4),(39.8,10,12.6)],[17,11.8,9.7,8.3],(1,.15,1.6)); fs.append(th)
    def palm(p):
        d=cap(p,A(8,-30,-28),A(18,-92,-34),20,20); d=smin(d,cap(p,A(-8,20,-25),A(-14,-28,-26),11,12),14); d=smin(d,cap(p,A(-12,-30,-27),A(4,-92,-36),13,15),12)
        d=smin(d,ell(p,A(30,-72,-24),A(20,34,16)),16); d=smin(d,cap(p,A(14,-95,-37),A(40,-190,-58),20,23),22); d=smin(d,cap(p,A(2,30,-24),A(40,-52,-20),10,11),20); return d
    return build(fs,palm,(-60,-190,-85),(75,66,26),1.62,lambda v:(np.abs(v[:,0])<33)&(v[:,1]>-72)&(v[:,1]<73)&(v[:,2]<2)|(v[:,1]<-186),None,'hold')
def point(): # left hand, seen from its back: the index stretched towards the glass at the origin, the others folded
    f=lambda J,r,n:Finger(J,[1.24*r,1.13*r,1.05*r,.92*r],n)
    I=f([(-52,-78,52),(-30,-42,40),(-14,-19,24),(-1.2,-1.6,7.2)],7.7,(-.2,.35,1))
    M=f([(-67,-86,40),(-47,-55,40),(-41,-52,18),(-53,-66,11)],7.9,(1,1,-.6)); R=f([(-80,-96,30),(-64,-66,29),(-57,-65,8),(-69,-79,3)],7.5,(1,1,-.6)); P=f([(-91,-108,20),(-79,-81,17),(-73,-80,0),(-83,-92,-3)],6.6,(1,1,-.6))
    T=Finger([(-62,-142,18),(-38,-112,14),(-26,-82,16),(-31,-60,18)],[13,10.4,9.5,8.2],(1,.1,.6))
    def palm(p):
        d=cap(p,A(-54,-82,48),A(-78,-140,38),12.5,16); d=smin(d,cap(p,A(-68,-90,38),A(-86,-145,32),12.5,16),13); d=smin(d,cap(p,A(-81,-99,29),A(-94,-148,27),12,15),13); d=smin(d,cap(p,A(-91,-110,19),A(-101,-150,22),11,14),13); d=smin(d,ell(p,A(-66,-122,22),A(18,30,16)),12); d=smin(d,cap(p,A(-90,-150,28),A(-130,-235,34),20,23),20); return d
    return build([I,M,R,P,T],palm,(-160,-235,-16),(10,12,72),2.0,lambda v:(v[:,1]<-231),None,'point')
if __name__=='__main__':
    o={'hold':pack(hold()),'point':pack(point())}; json.dump(o,open(sys.argv[1],'w'),separators=(',',':')); import os; print(os.path.getsize(sys.argv[1]))
