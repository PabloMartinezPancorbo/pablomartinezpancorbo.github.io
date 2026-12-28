import numpy as np, subprocess, os, struct
D='./'
def cat(P,seg=5):
    P=np.array(P,float); n=len(P); out=[]
    for i in range(n-1):
        a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(n-1,i+2)]
        for s in range(seg):
            t=s/seg; out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    out.append(P[-1]); o=np.array(out); o[:,3:]=np.maximum(o[:,3:],.002); return o
def rot(rx=0,ry=0,rz=0):
    c,s=np.cos,np.sin; X=np.array([[1,0,0],[0,c(rx),-s(rx)],[0,s(rx),c(rx)]]); Y=np.array([[c(ry),0,s(ry)],[0,1,0],[-s(ry),0,c(ry)]]); Z=np.array([[c(rz),-s(rz),0],[s(rz),c(rz),0],[0,0,1]]); return X@Y@Z
class S:
    def __init__(s,bones): s.b=bones; s.p=[]; s.ix={n:i for i,n in enumerate(bones)}
    def e(s,bone,c,r,k=.05,R=None,sub=0,both=False):
        R=np.eye(3) if R is None else R
        if np.isscalar(r): r=(r,)*3
        s.p.append(f"0 {s.ix[bone]} {sub} {k} "+' '.join(f'{x:.5f}' for x in [*c,*r,*R.T.reshape(-1)]))
        if both: M=np.diag([-1,1,1]); s.e(both if isinstance(both,str) else bone,(-c[0],c[1],c[2]),r,k,M@R@M,sub)
    def c(s,bone,P,k=.05,sub=0,both=False,seg=5):
        Q=cat(P,seg); s.p.append(f"1 {s.ix[bone]} {sub} {k} {len(Q)} "+' '.join(f'{x:.5f}' for x in Q.reshape(-1)))
        if both: s.c(both if isinstance(both,str) else bone,[(-p[0],*p[1:]) for p in P],k,sub,seg=seg)
    def run(s,lo,hi,h,sig=.04,name='x'):
        open(D+name+'.txt','w').write(' '.join(map(str,[*lo,*hi,h,len(s.b),sig,len(s.p)]))+'\n'+'\n'.join(s.p)); subprocess.run([D+'sculpt',D+name+'.txt',D+name+'.raw'],check=True)
        r=open(D+name+'.raw','rb').read(); nv,nt,nb=struct.unpack('3i',r[:12]); A=np.frombuffer(r,'f4',nv*(7+nb),12).reshape(nv,-1); T=np.frombuffer(r,'i4',nt*3,12+nv*(7+nb)*4).reshape(-1,3)
        return dict(v=A[:,:3].copy(),n=A[:,3:6].copy(),ao=A[:,6].copy(),w=A[:,7:].copy(),t=T.copy())
def cut(m,keep):
    # keep triangles whose centre passes the test
    c=m['v'][m['t']].mean(1); t=m['t'][keep(c)]; u,i=np.unique(t,return_inverse=True); return dict(v=m['v'][u],n=m['n'][u],ao=m['ao'][u],w=m['w'][u],t=i.reshape(-1,3))
def join(*ms):
    o=0; T=[]
    for m in ms: T.append(m['t']+o); o+=len(m['v'])
    return {k:np.concatenate([m[k] for m in ms]) for k in ('v','n','ao','w')}|{'t':np.concatenate(T)}
def hexc(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def mixc(A,B,t): t=np.asarray(t)[...,None]; return A*(1-t)+B*t
def noise(p,f,seed=0):
    p=np.asarray(p)*f+seed*17.3; i=np.floor(p); f_=p-i; f_=f_*f_*(3-2*f_); r=0
    for dx in (0,1):
        for dy in (0,1):
            for dz in (0,1):
                q=i+[dx,dy,dz]; h=np.sin(q[:,0]*127.1+q[:,1]*311.7+q[:,2]*74.7+seed)*43758.5453; h=h-np.floor(h)
                r=r+h*(f_[:,0] if dx else 1-f_[:,0])*(f_[:,1] if dy else 1-f_[:,1])*(f_[:,2] if dz else 1-f_[:,2])
    return r
def fbm(p,f,seed=0,o=4): return sum(noise(p,f*2**i,seed+i)*.5**(i+1) for i in range(o))/(1-.5**o)
def save(path,m,col,fur,comb):
    # col: 0..1 sRGB; fur: length in world units; comb: which way the hair lies (rest space)
    v=m['v']; lo=v.min(0); hi=v.max(0); q=np.round((v-lo)/(hi-lo)*65535).astype('u2'); n=np.round(m['n']*127).astype('i1'); fm=float(fur.max()) or 1.
    c=np.round(np.clip(col*1.0,0,1)*255).astype('u1'); ao=np.round(m['ao']*255).astype('u1'); f=np.round(fur/fm*255).astype('u1'); cb=comb/np.maximum(1e-6,np.linalg.norm(comb,axis=1))[:,None]; cb=np.round(cb*127).astype('i1')
    ix=np.argsort(-m['w'],1)[:,:4]; w=np.take_along_axis(m['w'],ix,1); w/=w.sum(1)[:,None]; w=np.round(w*255).astype(int); w[:,0]+=255-w.sum(1); nb=m['w'].shape[1]
    if nb<4: pad=4-ix.shape[1]; ix=np.pad(ix,((0,0),(0,pad))); w=np.pad(w,((0,0),(0,pad)))
    t=m['t']; big=len(v)>65535
    with open(path,'wb') as o:
        o.write(struct.pack('<4s2I7f',b'TBC1',len(v),len(t)*3,*lo,*hi,fm)); o.write(q.tobytes())
        if len(v)%2: o.write(b'\0\0')
        for a in (np.c_[n,ao.astype('i1').reshape(-1,1)] if False else np.c_[n.view('u1').reshape(-1,3),ao], np.c_[c,f], np.c_[cb.view('u1').reshape(-1,3),np.zeros(len(v),'u1')], ix.astype('u1'), w.astype('u1')): o.write(np.ascontiguousarray(a,'u1').tobytes())
        o.write(t.astype('u4' if big else 'u2').tobytes())
    print(path,len(v),'v',len(t),'t',os.path.getsize(path)//1024,'KB')
