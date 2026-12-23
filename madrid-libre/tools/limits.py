# Real speed limits for every street in city.json, read from OpenStreetMap maxspeed tags -> limits.json
# usage: python3 limits.py m.osm ../city.json ../limits.json
import sys,json,re,math,collections
import xml.etree.ElementTree as ET
LO0,LA0=-3.69308,40.41932;KX=111320*math.cos(math.radians(40.418));KY=111050
osm,city,out=sys.argv[1:4];nod={};ways=[]
for _,e in ET.iterparse(osm):
  if e.tag=='node':nod[e.get('id')]=((float(e.get('lon'))-LO0)*KX,(float(e.get('lat'))-LA0)*KY)if e.get('lat')else None
  elif e.tag=='way':
    t={x.get('k'):x.get('v')for x in e.findall('tag')}
    if 'highway' in t and re.fullmatch(r'\d+',t.get('maxspeed','')):ways.append((int(t['maxspeed']),t.get('name',''),[n.get('ref')for n in e.findall('nd')]))
seg=collections.defaultdict(list)
for v,name,r in ways:
  p=[nod[i]for i in r if nod.get(i)]
  for a,b in zip(p,p[1:]):
    n=max(1,int(math.dist(a,b)//4))
    for k in range(n+1):
      x=a[0]+(b[0]-a[0])*k/n;y=a[1]+(b[1]-a[1])*k/n;h=math.atan2(b[1]-a[1],b[0]-a[0]);seg[int(x//10),int(y//10)].append((x,y,h,v,name))
D=json.load(open(city));L=[];how=collections.Counter()
for e in D['edges']:
  c=e[7];p=list(zip(c[::2],c[1::2]));vote=collections.Counter()
  for a,b in zip(p,p[1:]):
    h=math.atan2(b[1]-a[1],b[0]-a[0]);n=max(1,int(math.dist(a,b)//6))
    for k in range(n+1):
      x=a[0]+(b[0]-a[0])*k/n;y=a[1]+(b[1]-a[1])*k/n;best=None
      for i in(-1,0,1):
        for j in(-1,0,1):
          for q in seg.get((int(x//10)+i,int(y//10)+j),()):
            d=math.hypot(q[0]-x,q[1]-y)
            if d<5 and abs(math.sin(q[2]-h))<.35 and(best is None or d<best[0]):best=(d,q[3])
      if best:vote[best[1]]+=1
  if vote:L.append(vote.most_common(1)[0][0]);how['sign']+=1
  else:L.append(30 if(e[2]if e[3]else e[2]/2)<=1 else 50);how['law']+=1 # Spanish rule: 30 with one lane each way, otherwise 50
json.dump(L,open(out,'w'),separators=(',',':'));print(how,collections.Counter(L))
for n in('Gran Vía','Calle de Alcalá','Paseo del Prado','Calle Mayor'):
  i=D['names'].index(n);print(n,collections.Counter(l for l,e in zip(L,D['edges'])if e[6]==i))
