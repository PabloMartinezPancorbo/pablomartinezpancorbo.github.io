"""Cuts pavement, grass and water that lie on top of a carriageway out of the city tiles.
A few tiles were triangulated with a hole missing, which buried whole roads (the M-30 among them) under paving.
Usage: python3 tools/city/clip.py  (from madrid-libre/, needs numpy, shapely, mapbox_earcut)"""
import glob, gzip, struct, sys
import numpy as np, mapbox_earcut as ear
from shapely.geometry import Polygon
from shapely.strtree import STRtree
from shapely import make_valid
from shapely.ops import unary_union
NAMES = ['parts', 'road', 'roadI', 'pave', 'paveI', 'grass', 'grassI', 'water', 'waterI', 'curb', 'marks', 'trees', 'lamps', 'parked', 'lights']
M = lambda v: v.astype(np.float64) / 65535 * 1200 - 200

def read(f):
    b = gzip.open(f).read(); h = struct.unpack('<17I', b[:68]); o = 68; A = {}
    for i, k in enumerate(NAMES):
        d = np.uint32 if h[1] >> i & 1 else np.uint16; n = h[2 + i]; A[k] = np.frombuffer(b, d, n, o).copy(); o += n * d().nbytes; o += -o & 3
    return h[0], A

def write(f, v, A):
    bits = 0; body = b''
    for i, k in enumerate(NAMES):
        a = A[k]; bits |= (a.dtype == np.uint32) << i; body += a.tobytes(); body += b'\0' * (-len(body) & 3)
    open(f, 'wb').write(gzip.compress(struct.pack('<17I', v, bits, *[len(A[k]) for k in NAMES]) + body, 9, mtime=0))

def roads(C):  # even-odd: a ring inside another is a hole
    k = 0; R = []
    while k < len(C):
        m = int(C[k]); p = M(C[k + 1:k + 1 + 2 * m]).reshape(-1, 2); k += 1 + 2 * m
        if m > 3:
            q = make_valid(Polygon(p)); R.append(q)
    R.sort(key=lambda q: -q.area); g = Polygon()
    for q in R: g = g.symmetric_difference(q)
    return g.buffer(0)

def polys(g): return [p for p in getattr(g, 'geoms', [g]) for p in ([p] if p.geom_type == 'Polygon' else getattr(p, 'geoms', []))if p.geom_type == 'Polygon' and p.area > .02]

def main():
    for f in sorted(glob.glob('city/*_*.bin')):
        v, A = read(f)
        if not len(A['curb']): continue
        g = roads(A['curb']).buffer(-.12); parts = polys(g); tree = STRtree(parts) if parts else None; cut = 0
        if not tree: continue
        for k in ('pave', 'grass', 'water'):
            I = A[k + 'I'].reshape(-1, 3).astype(int)
            if not len(I): continue
            V = M(A[k]).reshape(-1, 2); T = [Polygon(V[t]) for t in I]; keep = np.ones(len(I), bool); add = []; hits = {}
            for a, b in zip(*tree.query(T, predicate='intersects')): hits.setdefault(int(a), []).append(parts[int(b)])
            for a, L in hits.items():
                t = T[a]; x = sum(t.intersection(q).area for q in L)
                if x < 1.5: continue
                keep[a] = False; cut += x; add += polys(t.difference(unary_union(L)))
            if keep.all(): continue
            vs, ix, n = [A[k].reshape(-1, 2).astype(np.float64)], [I[keep].ravel()], len(V)
            for p in add:
                rs = [np.array(r.coords)[:-1] for r in (p.exterior, *p.interiors)]; q = np.concatenate(rs); e = ear.triangulate_float64(q, np.cumsum([len(r) for r in rs]).astype(np.uint32))
                vs.append(np.clip(np.round((q + 200) / 1200 * 65535), 0, 65535)); w = e.astype(int).reshape(-1, 3)
                d = q[w]; s = (d[:, 1, 0] - d[:, 0, 0]) * (d[:, 2, 1] - d[:, 0, 1]) - (d[:, 1, 1] - d[:, 0, 1]) * (d[:, 2, 0] - d[:, 0, 0]); z = V[I[0]]; s0 = (z[1, 0] - z[0, 0]) * (z[2, 1] - z[0, 1]) - (z[1, 1] - z[0, 1]) * (z[2, 0] - z[0, 0]); bad = s * s0 < 0; w[bad] = w[bad][:, ::-1]
                ix.append(w.ravel() + n); n += len(q)
            A[k] = np.concatenate(vs).astype(np.uint16 if A[k].dtype == np.uint16 else np.uint32).ravel(); J = np.concatenate(ix); A[k + 'I'] = J.astype(np.uint32 if J.max() > 65535 else np.uint16)
        if cut > 25: print(f, round(cut), 'm2'); write(f, v, A)

if __name__ == '__main__': main()
