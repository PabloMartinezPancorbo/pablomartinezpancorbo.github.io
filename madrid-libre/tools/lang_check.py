# Checks that every file in ../lang lines up with en.json: same sections, same order, same {0} slots and prices
import json,re,glob,os
d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','lang');E=json.load(open(d+'/en.json'));p=lambda s:sorted(re.findall(r'\{\d\}|€\d+',s))
for f in sorted(glob.glob(d+'/*.json')):
  T=json.load(open(f));bad=[(a[0],i)for a,b in zip(E,T)for i,(x,y)in enumerate(zip(a,b))if p(x)!=p(y)];print(os.path.basename(f),'ok'if [len(a)for a in E]==[len(b)for b in T]and not bad else('BAD',bad[:5]))
