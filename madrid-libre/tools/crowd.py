# Light versions of the game's people for the crowds: simplifies the bodies and the heads of the full models and keeps indices into the originals.
# Usage, inside madrid-libre: python3 tools/crowd.py          adds to crowd.json whatever people*.json has and crowd.json lacks (bodies under "b", heads under "h")
# v = indices of the kept vertices, t = triangles, f = triangles of the distant version (same vertices), c = colour of each vertex, n = vertices of the original
import json, base64, struct, heapq, io, numpy as np
from PIL import Image
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
def meshes(j):  # material name -> positions, triangles, colours, straight from the GLB
    b = base64.b64decode(j); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); B = b[28 + n:]; out = {}
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; dt = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or k * dt().nbytes
        return np.stack([np.frombuffer(B, dt, k, o + st * r) for r in range(a['count'])]) if st != k * dt().nbytes else np.frombuffer(B, dt, a['count'] * k, o).reshape(-1, k)
    for m in g['meshes']:
        for p in m['primitives']:
            M = g['materials'][p['material']]
            if M['name'] not in ('body', 'head') or M['name'] in out: continue
            v = g['bufferViews'][g['images'][g['textures'][M['pbrMetallicRoughness']['baseColorTexture']['index']].get('source', g['textures'][M['pbrMetallicRoughness']['baseColorTexture']['index']].get('extensions', {}).get('EXT_texture_webp', {}).get('source', 0))]['bufferView']]; o = v.get('byteOffset', 0)
            im = np.array(Image.open(io.BytesIO(B[o:o + v['byteLength']])).convert('RGB').resize((256, 256), Image.BOX)); uv = acc(p['attributes']['TEXCOORD_0']).astype(float) % 1; c = im[(uv[:, 1] * 255.9).astype(int), (uv[:, 0] * 255.9).astype(int)]
            out[M['name']] = acc(p['attributes']['POSITION']).astype(float), acc(p['indices']).reshape(-1, 3).astype(int), c.astype(float)
    return out
def shrink(P, F, goals):  # quadric edge collapse that only ever keeps original vertices; one triangle list per goal
    V = [set() for _ in P]; F = [list(f) for f in F]; live = [True] * len(F); Q = np.zeros((len(P), 4, 4)); edges = {}
    for i, f in enumerate(F):
        a, b, c = P[f]; n = np.cross(b - a, c - a); l = np.linalg.norm(n)
        if l < 1e-14: live[i] = False; continue
        n /= l; q = np.append(n, -n @ a); K = np.outer(q, q) * l
        for v in f: Q[v] += K; V[v].add(i)
        for u, v in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): edges.setdefault((min(u, v), max(u, v)), []).append((i, n))
    for (u, v), L in edges.items():  # open borders hold their shape
        if len(L) == 1:
            e = P[v] - P[u]; m = np.cross(e, L[0][1]); l = np.linalg.norm(m)
            if l > 1e-12: m /= l; q = np.append(m, -m @ P[u]); K = np.outer(q, q) * (e @ e) * 3; Q[u] += K; Q[v] += K
    H = lambda v: np.append(P[v], 1); ver = [0] * len(P); heap = []
    def push(u, v):
        K = Q[u] + Q[v]; a, b = H(v) @ K @ H(v), H(u) @ K @ H(u); d = 1e-9 * np.sum((P[u] - P[v]) ** 2)
        heapq.heappush(heap, (a + d, u, v, ver[u], ver[v]) if a <= b else (b + d, v, u, ver[v], ver[u]))
    for u, v in edges: push(u, v)
    count = sum(live); out = []
    for goal in goals:
        while count > goal and heap:
            _, u, v, a, b = heapq.heappop(heap)
            if ver[u] != a or ver[v] != b or u == v: continue
            T = [i for i in V[u] if live[i]]; bad = False
            for i in T:
                if v in F[i]: continue
                f = F[i]; g = [v if x == u else x for x in f]; n0 = np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]); n1 = np.cross(P[g[1]] - P[g[0]], P[g[2]] - P[g[0]])
                if n0 @ n1 < .15 * np.linalg.norm(n0) * np.linalg.norm(n1): bad = True; break
            if bad: continue
            for i in T:
                if v in F[i]: live[i] = False; count -= 1
                else: F[i] = [v if x == u else x for x in F[i]]; V[v].add(i)
            Q[v] += Q[u]; ver[u] += 1; ver[v] += 1; V[u] = set(); V[v] = {i for i in V[v] if live[i]}
            for w in {x for i in V[v] for x in F[i]} - {v}: push(v, w)
        out.append(np.array([f for f, k in zip(F, live) if k]))
    return out
def part(m, near, far):
    p, i, c = m; _, first, inv = np.unique((p * 2000).round().astype(int), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); w = p[first]; f = inv[i]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    a, z = shrink(w, f, [near, far]); keep = np.unique(a); new = -np.ones(len(w), int); new[keep] = range(len(keep)); d = ((w[keep][:, None] - w[None]) ** 2).sum(-1); col = c[first][np.argsort(d, 1)[:, :4]].mean(1)
    return {'n': len(p), 'v': b64(first[keep].astype('<u2')), 't': b64(new[a].ravel().astype('<u2')), 'f': b64(new[z].ravel().astype('<u2')), 'c': b64(col.clip(0, 255).astype('u1'))}
D = json.load(open('crowd.json'))
if 'b' not in D:  # the first format had one body and one head together
    u = lambda s, t: np.frombuffer(base64.b64decode(s), t); O = {'b': {}, 'h': {}}
    for k, d in D.items():
        v, c = u(d['v'], '<u2'), u(d['c'], 'u1').reshape(-1, 3); m = int((v < d['n']).sum()); assert (v[:m] < d['n']).all()
        for s, lo in (('b', 0), ('h', m)):
            L = {}
            for q in 'tf': t = u(d[q], '<u2').reshape(-1, 3).astype(int); L[q] = b64((t[(t < m).all(1) if s == 'b' else (t >= m).all(1)] - lo).astype('<u2'))
            O[s][k] = {'n': d['n'] if s == 'b' else 0, 'v': b64((v[:m] if s == 'b' else v[m:] - d['n']).astype('<u2')), 'c': b64(c[:m] if s == 'b' else c[m:]), **L}
    D = O
for f in ('people', 'people2', 'people3'):
    J = json.load(open(f + '.json'))
    for k in J:
        if k in ('anim', 'tone', 'cop', 'w2'): continue
        M = meshes(J[k])
        for s, name, a, z in (('b', 'body', 1050, 270), ('h', 'head', 560, 90)):
            if name in M and k not in D[s]: D[s][k] = part(M[name], a, z); print(s, k, len(D[s][k]['v']) * 3 // 8, 'vertices', len(D[s][k]['t']) // 8 * 1, flush=True)
json.dump(D, open('crowd.json', 'w'), separators=(',', ':'))
