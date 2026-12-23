from heads import *
import numpy as np,cv2
N=512
def rd(k,p):
  from PIL import Image
  return cv2.cvtColor(np.array(Image.open(tx(k,p)).convert('RGB').resize((N,N),Image.LANCZOS)),cv2.COLOR_RGB2BGR)
Y,X=np.mgrid[0:N,0:N]/N
def el(cx,cy,rx,ry):return ((X-cx)/rx)**2+((Y-cy)/ry)**2<1
def head(k):
  I=rd(k,'head');v=I.max(2)>9
  eye=(X<.355)&(Y>.6)&~((Y<.72)&(X>.17+(Y-.6)*1.2)) if k not in('m6','f3','f5','f10') else (((X<.165)&(Y>.6)&((k!='f10')|(X<.1)|(Y>.8)))|el(.26,.93,.1,.085)) if k!='m6' else ((X<.2)&(Y>.6))|el(.2,.72,.09,.09)
  if k in('cop','biz'):h=np.zeros((N,N));s=(~eye&(Y<.78)&~((k=='cop')&(Y>.69)&(X>.5))).astype(float);return I,s*v,h
  if k=='f10':
    s=el(.5,.42,.29,.33)&(Y>.1);lab=cv2.cvtColor(I,cv2.COLOR_BGR2LAB).astype(float);sk=(lab[...,1]>133)|(I.max(2)<120);s&=sk;s=cv2.morphologyEx(s.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((25,25)));h=(~eye)&(s==0);return I,s.astype(float)*~eye,h.astype(float)
  G=np.full((N,N),cv2.GC_PR_BGD,np.uint8);G[(Y>.44)&(Y<.8)]=cv2.GC_PR_FGD
  G[el(.5,.36,.13,.15)]=cv2.GC_FGD
  nk=(Y>.53)&(Y<.6)&(abs(X-.5)<.16);G[nk]=cv2.GC_FGD
  G[(Y<.17)&(abs(X-.5)>.28)]=cv2.GC_BGD;G[(Y<.3)&(abs(X-.5)>.42)]=cv2.GC_BGD
  low=(Y>.66)&(X>.36)&(~el(.5,.6,.16,.36));G[eye|low|~v]=cv2.GC_BGD
  b,f=np.zeros((1,65)),np.zeros((1,65));cv2.grabCut(cv2.GaussianBlur(I,(5,5),0),G,None,b,f,6,cv2.GC_INIT_WITH_MASK)
  s=((G==1)|(G==3)).astype(np.uint8)
  # face hole fill and keep only blobs of size
  s=cv2.morphologyEx(s,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(13,13)));s=cv2.morphologyEx(s,cv2.MORPH_OPEN,cv2.getStructuringElement(2,(7,7)))
  s[el(.5,.37,.14,.17)]=1
  n,L,st,_=cv2.connectedComponentsWithStats(s);s=np.isin(L,[i for i in range(1,n) if st[i,4]>900])
  lb=cv2.cvtColor(I,cv2.COLOR_BGR2LAB).astype(float);m=np.median(lb[nk],0);near=(np.abs(lb-m)<[38,11,14]).all(2)&(Y>.55)&(Y<.8)&(Y<.62+.9*np.clip(.5-abs(X-.5)-.02,0,1))
  if k in('f5','f3'):near&=(X>.3)&(X<.72)|(Y<.62)
  near&=(Y<.62)|(abs(X-.5)<.175)
  near=cv2.morphologyEx(near.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5)))>0
  if k=='f7':s&=~((Y<.27)&(lb[...,0]<m[0]*.62))
  s=(s&~eye)|near;h=~s&~eye
  if k in EX:h&=~EX[k]
  return I,s.astype(float),h.astype(float)
EX={'w1':(X<.3)&(Y>.62),'f7':el(.36,.83,.09,.09)|((Y>.5)&(Y<.8)&(X<.6)),'f8':(Y>.5)&(X<.6),'m4':Y>.5,'courier':(Y<.4)|(Y>.5),'m8':Y>.55}
def body(k):
  I=rd(k,'body');lab=cv2.cvtColor(cv2.GaussianBlur(I,(3,3),0),cv2.COLOR_BGR2LAB).astype(float);side=abs(X-.5)
  A=np.zeros((N,N),bool);f=k[0]=='f' or k=='w1'
  if f:A|=(Y<.28)&(side>.24)
  else:A|=(Y>.82)&(side>.2)
  if k in('f2','f3','f9'):A|=(Y>.27)&(Y<.54)&(side>.2)
  if k=='f4':A|=(Y>.28)&(Y<.54)&(side>.27)&(side<.49)
  if k in('m2','m3','cop'):A|=(Y>.55)&(side>.18)
  if k=='m9':A|=(Y>.7)&(side>.18)
  if k=='m4':A|=(Y>.72)&(side>.18)
  if k=='m8':A|=((Y>.6)|((Y>.22)&(Y<.46)))&(side>.19)
  if k in('f5','f7'):A|=(Y>.7)&(side>.17)
  if k in('f2','f4','f5','f6','f7','f9'):A|=el(.5,.49 if k!='f2' else .51,.075,.075)
  H=(Y>.86 if not f else Y<.16)&(side>.4)
  if f:A&=~((side<.33)&(Y>.1)&(Y<.27)) if k in('w1','f3','f2') else True
  p=lab[H&(I.max(2)>90)];c=np.median(p,0)
  ch=np.hypot((lab[...,1]-c[1]),(lab[...,2]-c[2])*.8);ok=(ch<(20 if k in('hero','w1') else 15))&(lab[...,1]>131)&(lab[...,2]>133)&(lab[...,0]>c[0]*(.35 if k!='hero' else .3))
  s=(A&ok).astype(np.uint8);s=cv2.morphologyEx(s,cv2.MORPH_CLOSE,np.ones((9,9)));s=cv2.morphologyEx(s,cv2.MORPH_OPEN,np.ones((4,4)))
  return I,s.astype(float)
if __name__=='__main__':
  for nm,fn in(('head',head),('body',body)):
    S=np.zeros((3*216,9*216,3),np.uint8)
    for i,k in enumerate(H):
      r=fn(k);I=r[0].astype(float);o=I*.55
      o[...,1]+=r[1]*110
      if len(r)>2:o[...,2]+=r[2]*130
      S[i//9*216:i//9*216+214,i%9*216:i%9*216+214]=cv2.resize(np.clip(o,0,255).astype(np.uint8),(214,214),interpolation=3)
      cv2.putText(S,k,(i%9*216+3,i//9*216+12),0,.45,(255,255,255))
    cv2.imwrite(f'/tmp/m_{nm}.png',S)
