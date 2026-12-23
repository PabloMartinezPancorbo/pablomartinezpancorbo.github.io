import subprocess,struct,json,io,glob,os
from PIL import Image
F='node_modules/fbx2gltf/bin/Linux/FBX2glTF';R='../rb/Assets/Avatars/'
S=dict(m4='Adults/Male_Adult_06',m5='Adults/Male_Adult_02',m6='Adults/Male_Adult_17',f4='Adults/Female_Adult_01',f5='Adults/Female_Adult_15',f6='Adults/Female_Adult_07',courier='Professions/Delivery_Male_01',suit='Professions/Business_Male_03')
def load(p):
  b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];return json.loads(b[20:20+n]),b[28+n:]
def save(p,j,bn):
  s=json.dumps(j,separators=(',',':')).encode();s+=b' '*(-len(s)%4);bn+=b'\0'*(-len(bn)%4)
  open(p,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(s)+len(bn))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(bn),b'BIN\0')+bn)
os.makedirs('ppl',exist_ok=True)
for k,s in S.items():
  n=s.split('/')[1];subprocess.run([F,'-b','-i',f'{R}{s}/Export/{n}.fbx','-o','ppl/raw_'+k],capture_output=True)
  j,b=load(f'ppl/raw_{k}.glb')
  tx=sorted(glob.glob(f'{R}{s}/Textures/*.tga'));print(k,[m['name'] for m in j['materials']],[os.path.basename(t) for t in tx])
  used=[];j['images']=[];j['textures']=[]
  # drop old image views: rebuild buffer
  nb=b'';nv=[];mp={}
  for i,v in enumerate(j['bufferViews']):
    if any(a.get('bufferView')==i for a in j['accessors']):
      nb+=b'\0'*(-len(nb)%4);w=dict(v);o=v.get('byteOffset',0);w['byteOffset']=len(nb);nb+=b[o:o+v['byteLength']];mp[i]=len(nv);nv.append(w)
  for a in j['accessors']:a['bufferView']=mp[a['bufferView']]
  hero=k in('hero','cop')
  for m in j['materials']:
    nm=m['name'].lower();part='equipment' if 'equip' in nm else 'pistol' if 'pistol' in nm else 'head' if 'head' in nm else 'opacity' if 'opac' in nm else 'body'
    def add(kind,sz,q):
      global nb
      c=[t for t in tx if f'_{part}_{kind}' in t.lower()]
      if not c:return None
      im=Image.open(c[0]);im=im.convert('RGBA' if part=='opacity' else 'RGB').resize((sz,sz),Image.LANCZOS)
      o=io.BytesIO();im.save(o,'WEBP',quality=q);d=o.getvalue()
      return d
    def push(d):
      global nb
      nb+=b'\0'*(-len(nb)%4);nv.append({'buffer':0,'byteOffset':len(nb),'byteLength':len(d)});nb+=d
      j['images'].append({'bufferView':len(nv)-1,'mimeType':'image/webp'});j['textures'].append({'source':len(j['images'])-1});return len(j['textures'])-1
    big=768 if part=='body' else 384
    if part in('opacity','equipment','pistol'):big=256
    m.clear();m['name']=part;m['pbrMetallicRoughness']={'metallicFactor':0,'roughnessFactor':.82 if part=='body' else .6}
    d=add('color',big,82)
    if d:m['pbrMetallicRoughness']['baseColorTexture']={'index':push(d)}
    d=add('normal',384,76) if part in('head','body') else None
    if d:m['normalTexture']={'index':push(d)}
    if part=='opacity':m['alphaMode']='MASK';m['alphaCutoff']=.4;m['doubleSided']=True
  j['bufferViews']=nv;j['buffers']=[{'byteLength':len(nb)+(-len(nb)%4)}];j.pop('samplers',None);j.pop('animations',None)
  save(f'ppl/{k}.glb',j,nb);print('  ',os.path.getsize(f'ppl/{k}.glb'))
# anims
import numpy as np
A='../rb/Assets/Animations/all_animations_max_motextr_'
out={}
for k,f in dict(wdrunk='xy/m_walk_drunk',idrunk='static/m_drunk_gestic_01',talk='static/m_gestic_talk_neutral_01',angry='xyz/m_gestic_talk_angry_01',phone='static/m_cell_phone_talk_01',dance='static/m_dancing_cool',photo='static/m_take_picture',laugh='static/m_gestic_laugh_loud',listen='static/m_gestic_listen_neutral_01').items():
  subprocess.run([F,'-b','-i',A+f+'.max.fbx','-o','ppl/an_'+k],capture_output=True);j,b=load(f'ppl/an_{k}.glb')
  def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0)
    return np.frombuffer(b[o:o+4*c*a['count']],'<f4').reshape(-1,c)
  an=j['animations'][0];tr={};T=0
  for c in an['channels']:
    nm=j['nodes'][c['target']['node']].get('name','');p=c['target']['path']
    if p=='scale' or 'Nub' in nm or 'Footst' in nm or not nm.startswith('Bip01'):continue
    if p=='translation' and nm!='Bip01':continue
    s=an['samplers'][c['sampler']];t=acc(s['input'])[:,0];v=acc(s['output'])
    if any(z in nm for z in('Lip','Eye','Cheek','Mouth','Brow','brow','Nose','Jaw','Tongue','Masse','Canin')):continue
    if k!='wdrunk':
      N=min(len(v),150);v=v[:N:3];t=t[:N:3]
    T=max(T,float(t[-1]))
    tr[nm+('|q' if p=='rotation' else '|p')]=[round(float(x),4) for x in v.ravel()]
    if p=='translation':print(k,'root',v[0],v[-1])
    n=len(v)
  out[k]={'T':T,'n':n,'tr':tr};print(k,T,n,len(tr))
json.dump(out,open('ppl/anim2.json','w'),separators=(',',':'));print(os.path.getsize('ppl/anim2.json'))

import base64
o={'anim':out}
for k in S:o[k]=base64.b64encode(open(f'ppl/{k}.glb','rb').read()).decode()
json.dump(o,open('/home/claude/pablomartinezpancorbo.github.io/madrid-libre/people2.json','w'),separators=(',',':'));print(os.path.getsize('/home/claude/pablomartinezpancorbo.github.io/madrid-libre/people2.json'))
