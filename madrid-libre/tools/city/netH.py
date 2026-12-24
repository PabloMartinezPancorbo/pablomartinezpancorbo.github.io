# put the new heights into net.bin without touching the street graph
import gzip,struct,json,numpy as np,pickle
P='/home/claude/pablomartinezpancorbo.github.io/madrid-libre/city/net.bin';b=bytearray(gzip.decompress(open(P,'rb').read()));n=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+n]);H=pickle.load(open('g.pkl','rb'))['H'];HH=np.round((H+200)*100).astype('<u2');dh=np.diff(HH.astype(np.int32),axis=1,prepend=0).astype('<i2').ravel()
k,t,o,l=[q for q in h['bufs'] if q[0]=='H'][0];assert l==len(dh);b[4+n+o:4+n+o+l*2]=dh.tobytes();open(P,'wb').write(gzip.compress(bytes(b),9));print(k,l,len(open(P,'rb').read()))
