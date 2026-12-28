from lib import *
B=['body','head','tail','tail2','tail3','earl','earr']; s=S(B)
# a very well fed cat asleep on its folded arms. It faces +z; the ground is y = 0
s.c('body',[(0,.80,-2.05,.55,.45),(0,.95,-1.75,.95,.80),(0,1.05,-1.2,1.22,1.0),(0,1.06,-.6,1.26,1.03),(0,1.0,0,1.13,.95),(0,.93,.5,.92,.82),(0,.88,.95,.70,.68),(0,.88,1.25,.52,.55)],.15)
s.e('body',(.95,.70,-1.25),(.48,.68,.82),.30,both=True); s.e('body',(.92,.28,-.62),(.36,.27,.55),.22,both=True)      # haunches
s.c('body',[(.98,.17,-.2,.20,.15),(1.0,.15,.18,.19,.14),(.98,.145,.36,.17,.13)],.10,both=True)                          # hind feet
for i in range(4): s.e('body',(.98+(i-1.5)*.085,.125,.46-abs(i-1.5)*.03),(.052,.075,.09),.035,both=True)
s.e('body',(.62,.80,.55),(.36,.55,.50),.25,both=True)                                                                   # shoulders
s.c('body',[(.72,.42,.45,.24,.30),(.74,.26,.85,.21,.23),(.64,.20,1.35,.185,.19),(.46,.18,1.85,.17,.165),(.36,.175,2.15,.185,.15)],.14,both=True)  # arms
for i in range(4): s.e('body',(.355+(i-1.5)*.088,.14,2.31-abs(i-1.5)*.035),(.056,.09,.10),.032,both=True)
s.e('body',(.0,.45,1.05),(.55,.38,.55),.25)                                                                             # chest fur on the ground
# head: broad skull, full cheeks, short muzzle
hy,hz=.93,1.62
E=lambda x,y,z,r,k=.05,sub=0,both=False,R=None: s.e('head',(x,hy+y,hz+z),r,k,R,sub,both)
E(0,.10,-.05,(.54,.47,.50),.1); E(0,.02,.12,(.50,.40,.42),.12); E(.29,-.12,.16,(.27,.27,.31),.14,both=True)
s.c('head',[(0,hy+.24,hz+.36,.13,.09),(0,hy+.12,hz+.50,.10,.085),(0,hy+.02,hz+.585,.075,.06)],.10)                    # bridge of the nose
E(.105,-.115,.50,(.145,.115,.135),.05,both=True); E(0,-.215,.45,(.115,.08,.115),.05)                                  # whisker pads, chin
E(0,-.02,.61,(.062,.042,.04),.03); E(.034,-.036,.645,(.013,.012,.02),.01,sub=1,both=True)                              # nose
s.c('head',[(0,hy-.06,hz+.66,.006,.03),(0,hy-.12,hz+.645,.006,.03)],.012,sub=1)
s.c('head',[(0,hy-.135,hz+.645,.014,.012),(.06,hy-.172,hz+.625,.014,.011),(.13,hy-.178,hz+.57,.013,.011),(.20,hy-.15,hz+.49,.010,.01)],.018,sub=1,both=True) # smile
# closed eyes: a full lid with one soft crease
E(.235,.125,.365,(.115,.092,.085),.05,both=True,R=rot(0,.45,.12)); E(.235,.23,.33,(.13,.04,.06),.06,both=True,R=rot(0,.45,.18))
s.c('head',[(.115,hy+.095,hz+.475,.012,.011),(.175,hy+.066,hz+.476,.017,.012),(.245,hy+.068,hz+.447,.017,.012),(.31,hy+.10,hz+.392,.013,.011),(.36,hy+.145,hz+.33,.007,.007)],.020,sub=1,both=True)
for n,q in (('earl',-1),('earr',1)):
    s.c(n,[(q*.30,hy+.37,hz-.06,.215,.12),(q*.345,hy+.55,hz-.05,.155,.085),(q*.385,hy+.72,hz-.03,.075,.045),(q*.405,hy+.82,hz-.01,.018,.014)],.07)
    s.c(n,[(q*.305,hy+.40,hz+.05,.125,.07),(q*.345,hy+.55,hz+.025,.10,.06),(q*.38,hy+.70,hz+.01,.045,.03)],.03,sub=1)
# tail round the side
T=[(.25,.50,-2.1,.24,.24),(.85,.34,-2.45,.225,.225),(1.55,.25,-2.15,.215,.215),(1.98,.225,-1.45,.21,.205),(2.08,.22,-.65,.205,.20),(1.92,.215,.10,.20,.195),(1.55,.21,.72,.185,.18),(1.22,.19,1.05,.13,.13)]
Q=cat(T,4); n=len(Q); s.c('tail',[tuple(q) for q in Q[:11]],.10,seg=1); s.c('tail2',[tuple(q) for q in Q[10:21]],.05,seg=1); s.c('tail3',[tuple(q) for q in Q[20:]],.05,seg=1)
s.e('body',(0,-1.0,0),(6,1.012,6),.05,sub=1)
def head(p): return (p[:,2]>1.28)&(p[:,1]>.45)&(abs(p[:,0])<.95)
m1=s.run((-1.6,-.05,-2.8),(2.45,2.25,2.6),.088,.10,'cat1'); m2=s.run((-.95,.3,1.05),(.95,1.95,2.4),.034,.08,'cat2')
b=cut(m1,lambda c: ~(head(c)&(c[:,2]>1.36)&(c[:,1]>.55))); h=cut(m2,lambda c:(c[:,2]>1.26)&(c[:,1]>.42)); m=join(b,h)
p=m['v']; x,y,z=p.T; nn=m['n']; hp=p-[0,hy,hz]; hx,h_y,h_z=hp.T; ax=abs(hx); inh=(z>1.2)&(y>.45)&(ax<.95)&((h_z>-.35)|(y>1.35)); one=np.ones((len(p),1))
# calico over white: brown tabby and ginger, with stripes
W=hexc('#f3ece1'); O=hexc('#c9742c'); O2=hexc('#8f4615'); TB=hexc('#7a6550'); TK=hexc('#2b211c')
warp=fbm(p,.9,3)[:,None]*1.0; pp=p+warp
f1=fbm(pp,.62,11); f2=fbm(pp,.7,23)
stripe=np.sin((z*5.2+np.sin(y*3+x)*.7+fbm(p,2.2,5)*3.2)*1.0)
tab=mixc(TB*one,TK*one,ss(.05,.6,stripe)); gin=mixc(O*one,O2*one,ss(.15,.75,stripe)*.75)
top=ss(.62,1.1,y+.25*fbm(p,2,8)-.12)
c=W*one; c=mixc(c,tab,top*ss(.585,.61,f1)); c=mixc(c,gin,top*ss(.565,.59,f2))
# head: dark cap to the brows, a ginger cheek, white muzzle and chest
hs=np.sin(ax*30+np.sin(h_y*9)*.6); htab=mixc(TB*one,TK*one,ss(-.1,.6,hs)*ss(.12,.3,h_y)); hgin=mixc(O*one,O2*one,ss(0,.7,hs)*.6)
nz=.05*(fbm(p,9,4)-.5); blaze=ss(.035,.085,ax+nz-.35*np.clip(.16-h_y,0,1)-.02); cap=ss(.24,.30,h_y+nz+ax*.25-.02)*ss(.10,.15,ax+nz)
hc=W*one; hc=mixc(hc,np.where((hx>0)[:,None],htab,hgin),np.clip(cap,0,1)); 
c=np.where(inh[:,None],hc,c)
arms=(y<.5)&(z>.6)&~inh; c=np.where(arms[:,None],mixc(c,W*one,ss(.9,1.3,z)),c)
tl=m['w'][:,2:5].sum(1); ang=np.sin((np.arctan2(z+.7,x-.6))*17+fbm(p,3,2)*2); c=mixc(c,mixc(TB*one,TK*one,ss(-.1,.45,ang)),ss(.4,.7,tl)); c=mixc(c,TK*one,ss(.4,.7,tl)*ss(.35,.75,z))
# nose, lips, lids, inside of the ears, toe gaps
PK=hexc('#d98f86'); nose=np.sqrt((ax/.066)**2+((h_y+.018)/.046)**2+((h_z-.625)/.05)**2); c=mixc(c,PK*one,(1-ss(.85,1.15,nose))*inh)
cr=np.array([(.115,.095),(.175,.066),(.245,.068),(.31,.10),(.36,.145)]); d=np.min([np.hypot(ax-(a[0]+(b[0]-a[0])*t),h_y-(a[1]+(b[1]-a[1])*t)) for a,b in zip(cr[:-1],cr[1:]) for t in np.linspace(0,1,6)],0); lid=(1-ss(.012,.03,d))*inh*(h_z>.2); c=mixc(c,hexc('#1c1412')*one,lid)
mo=np.array([(0,-.135),(.06,-.172),(.13,-.178),(.20,-.15)]); dm=np.min([np.hypot(ax-(a[0]+(b[0]-a[0])*t),h_y-(a[1]+(b[1]-a[1])*t)) for a,b in zip(mo[:-1],mo[1:]) for t in np.linspace(0,1,6)],0); dm=np.minimum(dm,np.where((h_y<-.05)&(h_y>-.14),ax,9)); mth=(1-ss(.006,.02,dm))*inh*(h_z>.42); c=mixc(c,hexc('#6a3a34')*one,mth*.85)
ear=m['w'][:,5]+m['w'][:,6]; ins=ss(.5,.9,ear)*ss(.15,.5,nn[:,2])*ss(.45,.52,h_y); c=mixc(c,hexc('#e0a398')*one,ins*(1-ss(.10,.16,abs(ax-(.30+(h_y-.40)*.24)))) )
fur=np.full(len(p),.16)+.05*fbm(p,2,6); fur+=.10*ss(.6,1.2,z)*(1-ss(.5,1.1,y))*(~inh); hl=.055+.075*ss(.34,.52,ax)-.03*ss(.42,.56,h_z); fur=np.where(inh,hl,fur); fur=np.where(ear>.5,.055,fur); fur*=1-.9*ins; fur*=np.clip(ss(.8,1.7,nose)+(~inh),0,1); fur*=np.where(inh,ss(.010,.05,np.minimum(d,dm+.004)),1); fur=np.where(arms,.09,fur); fur*=np.where((y<.33)&(z>2.05),.6,1); fur*=ss(-.02,.08,y); fur=np.where(tl>.5,.17,fur)
comb=np.zeros_like(p); comb[:]=[0,-.35,-1]; H=np.c_[hx*1.2,h_y*.9+.15,h_z*.3-.45]; comb[inh]=H[inh]; low=(z>.4)&~inh&(y<.9); comb[low]=[0,-1,.5]; comb[arms]=[0,-.2,1]
g=np.arctan2(z+.7,x-.6); td=np.c_[-np.sin(g),np.zeros(len(p)),np.cos(g)]; comb=np.where((tl>.5)[:,None],td,comb); comb-=nn*(comb*nn).sum(1)[:,None]; comb[:,1]-=.12
save('../../jlpt/pelt/neko.bin',m,c,fur,comb)
