from lib import *; import json
J=json.load(open(D+'oni.json')); B=[b for b in J['bones'] if b!='club']; s=S(B)
R4=np.array
for q in J['prims']:
    b=q['b']; fine=b in('head','jaw','al3','ar3','ll3','lr3')
    if q['t']=='c':
        P=q['P']; r=min(max(x[3],x[4]) for x in P[1:-1] or P); mx=max(max(x[3],x[4]) for x in P)
        # the cross-section lies across the bone's own x: keep that when the limb is turned
        k=float(np.clip(mx*.42,.010,.075)); k=min(k,.022 if fine else .075); 
        if b=='jaw': k=.012
        s.c(b,P,k,seg=4)
    else:
        M=np.array(q['m']).reshape(3,3); r=min(q['r']); k=float(np.clip(r*.55,.012,.07)); k=min(k,.03) if fine else k
        s.p.append(f"0 {s.ix[b]} 0 {k} "+' '.join(f'{x:.5f}' for x in [*q['c'],*q['r'],*M.T.reshape(-1)]))
def at(b,v): m=np.array(J['at'][b]).reshape(4,4).T; return (m@np.array([*v,1]))[:3]
# extra anatomy: collarbones, spine, ribs, neck cords, veins of the arms, brow furrow
for q in(-1,1):
    c=lambda b,P,k,sub=0: s.c(b,[(*at(b,p[:3]),*p[3:]) for p in P],k,sub)
    c('torso',[(q*.05,.93,.235,.022,.022),(q*.22,.965,.20,.024,.022),(q*.42,.93,.06,.02,.02)],.04)
    c('torso',[(q*.07,.98,.12,.035,.035),(q*.12,1.12,.02,.03,.03),(q*.15,1.24,-.02,.025,.025)],.05)
    c('torso',[(q*.02,.60,.345,.012,.05),(q*.05,.45,.33,.010,.05)],.04,1)
    for i in range(3): c('torso',[(q*.24,.42-i*.085,.24-i*.01,.016,.016),(q*.34,.46-i*.08,.13,.018,.018),(q*.37,.52-i*.08,-.02,.012,.012)],.035)
    L='l' if q<0 else 'r'
    c('a'+L,[(q*.02,-.05,.13,.010,.010),(q*-.01,-.2,.165,.009,.009),(q*.02,-.4,.10,.007,.007)],.012); c('a'+L+'2',[(q*.03,-.02,.10,.009,.009),(q*-.02,-.16,.13,.009,.009),(q*.03,-.30,.09,.007,.007)],.012)
    c('l'+L,[(q*.07,-.1,.17,.03,.03),(q*.05,-.35,.17,.028,.028),(q*.01,-.52,.11,.02,.02)],.05); c('l'+L+'2',[(q*.02,-.06,.09,.016,.016),(0,-.3,.075,.014,.014),(0,-.5,.07,.012,.012)],.03)
    c('head',[(q*.02,.36,.285,.012,.012),(q*.035,.44,.25,.012,.012),(q*.04,.50,.20,.008,.008)],.02)
    c('head',[(q*.075,.165,.30,.010,.010),(q*.13,.12,.27,.012,.012),(q*.15,.06,.23,.008,.008)],.015,1)
s.c('torso',[(*at('torso',(0,y,-.27+.02*abs(y-.5))),.012,.03) for y in(.05,.3,.6,.9)],.05,1)
hd=at('head',(0,0,0)); Y=hd[1]
hand=[at('al3',(0,-.12,0)),at('ar3',(0,-.12,0))]; foot=[at('ll3',(0,-.06,.12)),at('lr3',(0,-.06,.12))]
def near(c,l,r): return np.min([np.linalg.norm(c-q,axis=1) for q in l],0)<r
top=lambda c:(c[:,1]>Y-.02)&(abs(c[:,0])<.5)
fine=lambda c: near(c,hand,.27)|near(c,foot,.36)
m0=s.run((-1.75,-.05,-.75),(1.75,Y+.75,.95),.040,.045,'oni0'); m1=s.run((-.5,Y-.12,-.4),(.5,Y+.62,.62),.0185,.03,'oni1'); m2=s.run((-1.75,-.05,-.5),(1.75,2.35,.75),.0225,.03,'oni2')
m=join(cut(m0,lambda c:~top(c-[0,.03,0])&~near(c,hand,.235)&~near(c,foot,.325)),cut(m1,top),cut(m2,fine)); p=m['v']; nn=m['n']; one=np.ones((len(p),1)); x,y,z=p.T
n1=fbm(p,3,1); n2=fbm(p,13,2); mot=fbm(p,6,8)
# painted grey: the colour of each demon is laid over it later. r: light, g: how raw (knuckles, nose, ears), b: how dark
L=.62+.16*(n1-.5)+.14*(n2-.5); L*=.80+.20*ss(-.5,.6,nn[:,1]); raw=np.zeros(len(p))
for b,o,r in(('al3',(0,-.15,.05),.16),('ar3',(0,-.15,.05),.16),('al2',(0,0,-.08),.14),('ar2',(0,0,-.08),.14),('ll2',(0,0,.1),.15),('lr2',(0,0,.1),.15),('ll3',(0,-.1,.3),.2),('lr3',(0,-.1,.3),.2),('head',(0,.2,.34),.12),('head',(.34,.32,-.03),.14),('head',(-.34,.32,-.03),.14),('torso',(.25,.65,.32),.05),('torso',(-.25,.65,.32),.05)): raw=np.maximum(raw,1-ss(.3,1,np.linalg.norm(p-at(b,o),axis=1)/r))
ey=1-ss(.055,.095,np.minimum(np.linalg.norm(p-at('head',(.105,.272,.27)),axis=1),np.linalg.norm(p-at('head',(-.105,.272,.27)),axis=1)))
dark=np.clip(ey*.9+.35*(1-m['ao']),0,1); c=np.c_[L,np.clip(raw*.8+.25*ss(.55,.8,mot),0,1),dark]
save('../../jlpt/pelt/oni.bin',m,c,np.zeros(len(p))+1e-6,np.tile([0,1.,0],(len(p),1)))
