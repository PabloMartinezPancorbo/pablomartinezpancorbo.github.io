import sys,io,json,struct,os,subprocess,base64
from mask import *
from PIL import Image
C='/home/claude/dl/conv/';F=C+'node_modules/fbx2gltf/bin/Linux/FBX2glTF';W='/home/claude/pablomartinezpancorbo.github.io/madrid-libre/'
def load(b):
  n=struct.unpack('<I',b[12:16])[0];return json.loads(b[20:20+n]),b[28+n:]
def dump(j,bn):
  s=json.dumps(j,separators=(',',':')).encode();s+=b' '*(-len(s)%4);bn+=b'\0'*(-len(bn)%4)
  return struct.pack('<4sII',b'glTF',2,28+len(s)+len(bn))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(bn),b'BIN\0')+bn
lin=lambda c:np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
tone={}
def image(k,part,sz):
  im=np.array(Image.open(tx(k,part)).convert('RGB').resize((sz,sz),Image.LANCZOS))
  r=head(k) if part=='head' else body(k);sk=cv2.GaussianBlur(r[1],(0,0),1.6);hr=cv2.GaussianBlur(r[2],(0,0),1.6) if part=='head' else sk*0
  L=lin(cv2.cvtColor(r[0],cv2.COLOR_BGR2RGB)/255.)
  t=tone.setdefault(k,{});
  if part=='head':t['h']=[round(float(x),4) for x in np.median(L[el(.5,.36,.13,.15)&(r[1]>.5)],0)]
  else:t['b']=[round(float(x),4) for x in np.median(L[(r[1]>.5)&(r[0].max(2)>60)],0)]
  if part=='head' and (r[2]>.5).sum()>2000 and k not in('courier',):t['r']=[round(float(x),4) for x in np.mean(L[r[2]>.5],0)]
  a=np.clip(.75+.25*sk-.25*hr,.5,1);a=cv2.resize(a,(sz,sz),interpolation=cv2.INTER_AREA)
  o=io.BytesIO();Image.fromarray(np.dstack([im,(a*255+.5).astype(np.uint8)])).save(o,'WEBP',quality=82,exact=True,alpha_quality=90);return o.getvalue()
def rebuild(j,b,swap): # swap: image index -> new bytes ; drops unused views
  use={}
  nb=bytearray();nv=[]
  def put(d,extra):
    nb.extend(b'\0'*(-len(nb)%4));nv.append({**extra,'buffer':0,'byteOffset':len(nb),'byteLength':len(d)});nb.extend(d);return len(nv)-1
  for a in j['accessors']:
    v=a['bufferView']
    if v not in use:
      w=j['bufferViews'][v];o=w.get('byteOffset',0);use[v]=put(b[o:o+w['byteLength']],{x:w[x] for x in w if x in('target','byteStride')})
    a['bufferView']=use[v]
  for i,im in enumerate(j['images']):
    if i in swap:d=swap[i]
    else:w=j['bufferViews'][im['bufferView']];o=w.get('byteOffset',0);d=b[o:o+w['byteLength']]
    im['bufferView']=put(d,{})
  j['bufferViews']=nv;j['buffers']=[{'byteLength':len(nb)+(-len(nb)%4)}];return dump(j,bytes(nb))
def mask(k,raw):
  j,b=load(raw);sw={}
  for m in j['materials']:
    if m['name'] in('head','body'):
      i=j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source'];sw[i]=image(k,m['name'],(1024 if k in('hero','cop') else 768) if m['name']=='body' else 512)
  return rebuild(j,b,sw)
def convert(k,parts):
  s=H[k];n=s.split('/')[1];os.makedirs('raw',exist_ok=True)
  if not os.path.exists(f'raw/{k}.glb'):subprocess.run([F,'-b','-i',f'{R}{s}/Export/{n}.fbx','-o',f'raw/{k}'],capture_output=True)
  j,b=load(open(f'raw/{k}.glb','rb').read());j['images']=[];j['textures']=[];b=bytearray(b);sw={}
  pn=lambda nm:next((p for p in('equip','pistol','hat','head','opac') if p in nm.lower()),'body').replace('opac','opacity')
  names=[pn(m['name']) for m in j['materials']];print(k,[m['name'] for m in j['materials']],names)
  for me in j['meshes']:me['primitives']=[p for p in me['primitives'] if names[p['material']] in parts]
  # prune empty meshes and unused accessors
  keep=[i for i,me in enumerate(j['meshes']) if me['primitives']];mp={o:n for n,o in enumerate(keep)}
  for n_ in j['nodes']:
    if 'mesh' in n_:
      if n_['mesh'] in mp:n_['mesh']=mp[n_['mesh']]
      else:n_.pop('mesh');n_.pop('skin',None)
  j['meshes']=[j['meshes'][i] for i in keep];used=[]
  def ac(i):
    if i not in used:used.append(i)
    return used.index(i)
  for me in j['meshes']:
    for p in me['primitives']:p['indices']=ac(p['indices']);p['attributes']={a:ac(i) for a,i in p['attributes'].items()};p.pop('targets',None)
  for sk in j['skins']:sk['inverseBindMatrices']=ac(sk['inverseBindMatrices'])
  j['accessors']=[j['accessors'][i] for i in used];j.pop('samplers',None);j.pop('animations',None)
  um=sorted({p['material'] for me in j['meshes'] for p in me['primitives']});mats=[]
  for me in j['meshes']:
    for p in me['primitives']:p['material']=um.index(p['material'])
  def tex(d):j['images'].append({'bufferView':0,'mimeType':'image/webp'});sw[len(j['images'])-1]=d;j['textures'].append({'source':len(j['images'])-1});return {'index':len(j['textures'])-1}
  for i in um:
    p=names[i];m={'name':p,'pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.82 if p=='body' else .6}}
    if p in('head','body'):
      m['pbrMetallicRoughness']['baseColorTexture']=tex(image(k,p,768 if p=='body' else 512));o=io.BytesIO();Image.open(tx(k,p,'normal')).convert('RGB').resize((384,384),Image.LANCZOS).save(o,'WEBP',quality=76);m['normalTexture']=tex(o.getvalue())
    else:o=io.BytesIO();Image.open(tx(k,p)).convert('RGBA').resize((768,768),Image.LANCZOS).save(o,"WEBP",quality=82);m['pbrMetallicRoughness']['baseColorTexture']=tex(o.getvalue());m.update(alphaMode='MASK',alphaCutoff=.4,doubleSided=True)
    mats.append(m)
  j['materials']=mats;return rebuild(j,bytes(b),sw)
b64=lambda d:base64.b64encode(d).decode()
g=lambda f:json.loads(subprocess.run(['git','-C',W,'show','origin/main:madrid-libre/'+f],capture_output=True).stdout)
for f in('people.json','people2.json'):
  J=g(f)
  for k in list(J):
    if k in H:J[k]=b64(mask(k,base64.b64decode(J[k])))
  J['tone']={k:tone[k] for k in J if k in tone};open(W+f,'w').write(json.dumps(J,separators=(',',':')));print(f,os.path.getsize(W+f),{k:len(J[k])//1024 for k in J if k in H})
J={}
hb=('head','opacity');al=('head','opacity','body')
for k,p in dict(m7=hb,m8=hb,m9=hb,f7=hb,f8=hb,f9=al,f10=hb,w1=al,w2=('body',)).items():J[k]=b64(convert(k,p))
J['tone']={k:tone[k] for k in J if k in tone};open(W+'people3.json','w').write(json.dumps(J,separators=(',',':')));print('3',os.path.getsize(W+'people3.json'),{k:len(J[k])//1024 for k in J if k in H});print(tone)
