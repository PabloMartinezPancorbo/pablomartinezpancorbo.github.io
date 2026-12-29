# The light version of the sculpted child's head (child.json) for the crowds: python3 tools/kidhead.py writes kidhead.json with a short-haired and a long-haired head.
# p = positions in tenths of a millimetre, k = 1 skin or 2 hair, c = light and shade, t and f = triangles near and far
import json, base64, numpy as np
src = open('tools/crowd.py').read(); a = src.index('def shrink'); b = src.index('def part'); ns = {'np': np}; exec('import heapq\n' + src[a:b], ns); shrink = ns['shrink']
D = json.load(open('child.json')); u = lambda s, t: np.frombuffer(base64.b64decode(s), t); b64 = lambda a: base64.b64encode(a.tobytes()).decode(); out = {}
def lite(k, near, far):
    d = D[k]; P = u(d['p'], '<i2').reshape(-1, 3) * d['s']; I = u(d['i'], '<u2').reshape(-1, 3).astype(int); C = u(d['c'], 'u1').reshape(-1, 3)[:, 0].astype(float)
    _, first, inv = np.unique((P * 2).round().astype(int), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); w = P[first]; f = inv[I]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    # the face keeps more of its triangles than the back of the head
    s = w.copy(); front = np.clip((w[:, 2] - 0) / 40, 0, 1); a, z = shrink(s, f, [near, far]); keep = np.unique(a); new = -np.ones(len(w), int); new[keep] = range(len(keep)); return w[keep], C[first][keep], new[a], new[z]
H = lite('head', 900, 150)
for k, n, z in (('short', 420, 90), ('long', 560, 110)):
    A = lite(k, n, z); m = len(H[0]); out[k] = {'p': b64((np.vstack([H[0], A[0]]) * 10).round().astype('<i2')), 'k': b64(np.r_[np.ones(m), np.full(len(A[0]), 2)].astype('u1')), 'c': b64(np.r_[H[1], A[1]].clip(0, 255).astype('u1')), 't': b64(np.vstack([H[2], A[2] + m]).ravel().astype('<u2')), 'f': b64(np.vstack([H[3], A[3] + m]).ravel().astype('<u2'))}; print(k, m + len(A[0]), 'vertices', len(H[2]) + len(A[2]), 'triangles', flush=True)
json.dump(out, open('kidhead.json', 'w'))
