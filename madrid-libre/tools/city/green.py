src=open('bus2.py').read();exec(src[:src.index("S={};cache={}")])
import pickle
S,L,_=pickle.load(open('bus2.pkl','rb'));n0=len(J['edges']);names=J['names']+H['names'];nm=lambda i:names[J['edges'][i][6]] if i<n0 else names[A['name'][i-n0]];sp=lambda i:J['edges'][i][5] if i<n0 else A['sp'][i-n0]/2
def path(i,goal=None):
  d={E[i][1]:0};pr={};h=[(0,E[i][1])];done=set()
  while h:
    c,u=heapq.heappop(h)
    if u in done:continue
    done.add(u)
    if u==goal:break
    for j in out[u]:
      v=c+E[j][3]/sp(j)+(8 if E[j][4]<2.6 else 0)
      if v<d.get(E[j][1],1e9):d[E[j][1]]=v;pr[E[j][1]]=j;heapq.heappush(h,(v,E[j][1]))
  return d,pr
s0=snap(404,5400,60);print('start',s0,nm(s0[1]),E[s0[1]][2][0],E[s0[1]][2][-1])
d,pr=path(s0[1])
def back(u):
  r=[]
  while u!=E[s0[1]][1]:r.append(pr[u]);u=E[pr[u]][0]
  return r[::-1]
cand=[(p[-1][1],i) for i,(a,b,p,Le,w) in enumerate(E) if b in d and Le>40 and w>4 and i>=n0 and A['f'][i-n0]>>6&1]
north=lambda f:max((c for c in cand if f(E[c[1]][2][-1])),default=None)
res={}
for k,f in(('a1',lambda p:p[0]>1500),('m607',lambda p:p[0]<1200)):
  y,i=north(f);r=back(E[i][0])+[i];tot=0;seq=[]
  for j in r:
    tot+=E[j][3]
    if not seq or seq[-1][0]!=nm(j):seq.append([nm(j),round(tot),j,round(E[j][3]),E[j][4]])
  print(k,round(y),round(E[i][2][-1][0]),len(r),round(tot),seq);res[k]=(i,r)
pickle.dump((s0,res),open('green.pkl','wb'))
nn=collections.Counter(nm(i) for i in range(n0,len(E)) if A['f'][i-n0]>>6&1 and E[i][2][0][1]>7000 and E[i][2][0][0]>1500);print(nn.most_common(12))
an=[(E[i][2][-1][1],i) for i in range(n0,len(E)) if re.search('Norte|A-1|Irún|Burgos',nm(i)) and E[i][1] in d and E[i][2][-1][1]>E[i][2][0][1] and E[i][4]>4]
an.sort();print([(round(y),nm(i),round(E[i][2][-1][0]),round(E[i][3])) for y,i in an[-4:]])
ends={'alc':res['a1'][0],'m607':res['m607'][0],'a1':[i for y,i in an if nm(i)=='Autovía del Norte'][-1]}
fix=lambda s:re.sub(r'\bDe (La|Los|Las|El)\b',lambda m:'de '+m[1].lower(),s).replace(' De ',' de ').replace(' Del ',' del ').replace(' Y ',' y ')
stops=[];key={}
def add(n,e,s):
  k=(n,int(e))
  if k not in key:key[k]=len(stops);p=E[e][2];stops.append([n,round(p[0][0],1),round(p[0][1],1),int(e),round(float(s),1)])
  return key[k]
lines=[]
pick={'107':[0,1],'124':[0,1],'129':[0],'134':[0,1],'135':[0],'174':[0],'175':[0,1],'176':[0,1],'177':[0],'178':[0,1],'42':[0],'49':[0],'66':[0],'67':[0,1],'70':[0,1],'173':[0,1]}
c=collections.Counter()
for n_,name,ks,_ in L:
  i=c[n_];c[n_]+=1
  if i not in pick[n_]:continue
  name=re.sub(r'\bVaguada\b','Vaguada',name.replace('|vaguada','')).replace(' las ',' Las ')
  lines.append([n_,name,[add(fix(S[k][0]).replace('Plaza Castilla','Plaza de Castilla'),S[k][1],S[k][2]) for k in ks]])
def mid(r,at):
  t=0
  for j in r:
    t+=E[j][3]
    if t>at and E[j][3]>30 and sp(j)<16:return j
for n_,name,e in(('151','Plaza de Castilla - Alcobendas','alc'),('191','Plaza de Castilla - Buitrago del Lozoya','a1'),('197','Plaza de Castilla - Torrelaguna','a1'),('712','Plaza de Castilla - Tres Cantos','m607'),('721','Plaza de Castilla - Colmenar Viejo','m607')):
  i=ends[e];r=back(E[i][0])+[i];tot=sum(E[j][3] for j in r);m=mid(r,1150);town=name.split(' - ')[1];sr=r[0];lines.append([n_,name,[add('Intercambiador de Plaza de Castilla',sr,E[sr][3]*.5),add('Paseo de la Castellana - La Paz',m,E[m][3]*.6),add('Dirección '+town,i,E[i][3]-6)],1]);print(n_,round(tot),nm(m),[round(v) for v in E[m][2][0]],nm(i),[round(v) for v in E[i][2][-1]])
json.dump(dict(stops=stops,lines=lines),open(R+'bus2.json','w'),ensure_ascii=False,separators=(',',':'));print(len(stops),len(lines))
