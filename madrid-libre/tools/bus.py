# real EMT lines -> ordered stop sequences on the game's directed street graph
import pickle,json,math,heapq,collections
D=json.load(open('/home/claude/pablomartinezpancorbo.github.io/madrid-libre/city.json'))
st,ln=pickle.load(open('/home/claude/emt.pkl','rb'));KX=111320*math.cos(math.radians(40.418));KY=111050
M=lambda a,b:((b+3.69308)*KX,(a-40.41932)*KY)
E=[]
for i,e in enumerate(D['edges']):
  p=[(e[7][k],e[7][k+1]) for k in range(0,len(e[7]),2)];E.append((e[0],e[1],p,sum(math.dist(p[k],p[k+1]) for k in range(len(p)-1)),e[4],e[5]))
out=collections.defaultdict(list)
for i,e in enumerate(E):out[e[0]].append(i)
def snap(x,y):
  best=(1e9,)
  for i,(a,b,p,L,w,sp) in enumerate(E):
    s=0
    for k in range(len(p)-1):
      (x1,y1),(x2,y2)=p[k],p[k+1];l=math.dist(p[k],p[k+1])
      if l<.01:continue
      t=max(0,min(1,((x-x1)*(x2-x1)+(y-y1)*(y2-y1))/l/l));dx=x-x1-(x2-x1)*t;dy=y-y1-(y2-y1)*t;d=math.hypot(dx,dy);side=(x2-x1)*dy-(y2-y1)*dx  # <0 = right of travel
      c=d+(0 if side<=0 else 14)+(0 if w>=2.4 else 8)
      if c<best[0]:best=(c,i,s+l*t,d)
      s+=l
  return best
S={}
for k,(a,b,p) in st.items():
  x,y=M(a,b);r=snap(x,y)
  if r[0]<20 and E[r[1]][3]>8:S[k]=dict(n=p['stop_name'],x=x,y=y,e=r[1],s=max(4,min(E[r[1]][3]-3,r[2])))
print('stops',len(S))
def dij(e0,s0):
  d={E[e0][1]:E[e0][3]-s0};h=[(d[E[e0][1]],E[e0][1])]
  while h:
    c,n=heapq.heappop(h)
    if c>d[n] or c>1600:continue
    for i in out[n]:
      v=c+E[i][3]
      if v<d.get(E[i][1],1e9):d[E[i][1]]=v;heapq.heappush(h,(v,E[i][1]))
  return d
cache={}
def dist(a,b):
  A,B=S[a],S[b]
  if A['e']==B['e'] and B['s']>A['s']+5:return B['s']-A['s']
  if a not in cache:cache[a]=dij(A['e'],A['s'])
  return cache[a].get(E[B['e']][0],1e9)+B['s']
want='1 2 3 9 14 20 27 51 52 74 146 147 150 001 002 C1 N16'.split();L=[]
for js,pcs in ln.items():
  p=json.loads(js);n=p['route_short_name']
  if n not in want:continue
  seg=[(M(*c[k]),M(*c[k+1])) for c in pcs for k in range(len(c)-1)]
  def dl(q):
    b=1e9
    for (x1,y1),(x2,y2) in seg:
      l=math.dist((x1,y1),(x2,y2)) or 1e-6;t=max(0,min(1,((q['x']-x1)*(x2-x1)+(q['y']-y1)*(y2-y1))/l/l));b=min(b,math.hypot(q['x']-x1-(x2-x1)*t,q['y']-y1-(y2-y1)*t))
    return b
  c=[k for k in S if dl(S[k])<16];left=set(c);dirs=[]
  for _ in range(2):
    best=[]
    for s in left:
      ch=[s];rem=left-{s};tot=0
      while rem:
        t=min(rem,key=lambda k:dist(ch[-1],k));d=dist(ch[-1],t)
        if d>850:break
        # avoid u-turns: the new stop must not be close to an older one
        if any(math.hypot(S[t]['x']-S[o]['x'],S[t]['y']-S[o]['y'])<70 for o in ch[:-1]):break
        ch.append(t);rem.discard(t);tot+=d
      if (len(ch),-tot)>(len(best),-1e9 if not best else 1e9) or len(ch)>len(best):best=ch
    if len(best)<4:break
    dirs.append(best);left-=set(best)
  print(n,p['route_long_name'],len(c),[[S[k]['n'] for k in d][:14] for d in dirs])
  for d in dirs:
    d=[k for i,k in enumerate(d) if not i or S[k]['n']!=S[d[i-1]]['n']]
    if len(d)>3:L.append([n,p['route_long_name'],d])
ids={k:i for i,k in enumerate(S)};res={'stops':[[v['n'],round(v['x'],1),round(-v['y'],1),v['e'],round(v['s'],1)] for v in S.values()],'lines':[[a,b,[ids[k] for k in d]] for a,b,d in L]}
json.dump(res,open('/home/claude/pablomartinezpancorbo.github.io/madrid-libre/bus.json','w'),ensure_ascii=False,separators=(',',':'));print(len(json.dumps(res)))
