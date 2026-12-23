# Light versions of the game's people for the crowds: samples the full models in the running game, simplifies them and keeps indices into the originals.
# Usage: python3 crowd.py dump.json out.json   (dump.json: per person [body, head] with p, i, c = positions, triangles, colour per vertex)
import sys, json, base64, numpy as np, fast_simplification as fs
D = json.load(open(sys.argv[1])); out = {}; b64 = lambda a: base64.b64encode(a.tobytes()).decode()
def part(m, n):
    p, i, c = np.array(m['p'], np.float32).reshape(-1, 3), np.array(m['i']).reshape(-1, 3), np.array(m['c'], np.float32).reshape(-1, 3)
    key, first, inv = np.unique((p * 2000).round().astype(int), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); w = p[first]; f = inv[i]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    v, t = fs.simplify(w.astype(np.float32), f.astype(np.int32), target_count=n); d = ((v[:, None] - w[None]) ** 2).sum(-1); near = d.argmin(1)
    k = np.argsort(d, 1)[:, :3]; col = c[first][k].mean(1); return first[near], t, col
for k, (b, h) in D.items():
    ib, tb, cb = part(b, 1050); ih, th, ch = part(h, 520); n = len(b['p']) // 3
    ig, tg, _ = part(b, 270); jh, uh, _ = part(h, 90); V = {int(v): i for i, v in reversed(list(enumerate(np.r_[ib, ih + n])))}; src = np.r_[ib, ih + n]
    P3 = np.r_[np.array(b['p']).reshape(-1, 3), np.array(h['p']).reshape(-1, 3)]; far = np.r_[ig[tg], jh[uh] + n].ravel(); low = far < n; own = np.array([np.where(src < n, 0, 9)]).ravel(); near = [int((((P3[src] - P3[q]) ** 2).sum(1) + (own if q < n else 9 - own)).argmin()) for q in far]; F = np.array(near).reshape(-1, 3); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]  # the distant version reuses the same points
    out[k] = {'n': n, 'f': b64(F.astype('<u2')), 'v': b64(np.r_[ib, ih + n].astype('<u2')), 't': b64(np.r_[tb, th + len(ib)].astype('<u2')), 'c': b64(np.r_[cb, ch].clip(0, 255).astype('u1'))}; print(k, len(ib) + len(ih), len(tb) + len(th))
json.dump(out, open(sys.argv[2], 'w'), separators=(',', ':'))
