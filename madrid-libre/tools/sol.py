# Sculpts the three statues of Puerta del Sol as smooth distance fields and packs them into sol.json. Usage: python3 sol.py out.json
import sys, json, base64, numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs
A = np.array
def grid(lo, hi, h):
    ax = [np.arange(a, b + h, h) for a, b in zip(lo, hi)]; return np.stack(np.meshgrid(*ax, indexing='ij'), -1)
def cap(p, a, b, ra, rb=None):  # tapered limb
    a, b = A(a, float), A(b, float); rb = ra if rb is None else rb; d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
def ell(p, c, r, rot=None):
    q = p - A(c, float)
    if rot is not None: q = q @ rot
    r = A(r, float); k = np.linalg.norm(q / r, axis=-1); g = np.linalg.norm(q / r ** 2, axis=-1); return k * (k - 1) / np.maximum(g, 1e-6)
def box(p, c, r, e, rot=None):
    q = p - A(c, float)
    if rot is not None: q = q @ rot
    q = np.abs(q) - (A(r, float) - e); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - e
def U(k, *d):  # smooth union
    r = d[0]
    for x in d[1:]: h = np.clip(.5 + .5 * (x - r) / k, 0, 1); r = x + (r - x) * h - k * h * (1 - h)
    return r
def S(k, a, b): return -U(k, -a, b)  # smooth subtraction of b
def rx(t): c, s = np.cos(t), np.sin(t); return A([[1, 0, 0], [0, c, -s], [0, s, c]])
def rz(t): c, s = np.cos(t), np.sin(t); return A([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def mesh(f, lo, hi, h, n):
    v, i, _, _ = marching_cubes(f(grid(lo, hi, h)), 0, spacing=(h, h, h)); v = v + A(lo); i = i[:, ::-1]
    v, i = fs.simplify(v.astype(np.float32), i.astype(np.int32), target_count=n)
    a, b, c = v[i[:, 0]], v[i[:, 1]], v[i[:, 2]]
    if (np.einsum('ij,ij->i', a, np.cross(b, c)).sum()) < 0: i = i[:, ::-1]
    k = 1 / 8000 if np.abs(v).max() < 4 else 1 / 4000; assert len(v) < 65535
    return {'p': base64.b64encode((v / k).round().astype('<i2').tobytes()).decode(), 'i': base64.b64encode(i.astype('<u2').tobytes()).decode(), 'k': k}, v, i
fur = lambda p, a: a * (np.sin(p[..., 1] * 21 + np.sin(p[..., 0] * 13) * 2 + np.sin(p[..., 2] * 17)) * np.sin(p[..., 2] * 34 + p[..., 0] * 29) + .6 * np.sin(p[..., 0] * 47 + p[..., 1] * 12) * np.sin(p[..., 2] * 51))
def bear(p):  # upright, leaning on the trunk; the tree stands towards +x
    b = U(.16, ell(p, (-.05, 1.0, 0), (.52, .56, .53)), ell(p, (0, 1.55, 0), (.47, .6, .47)), ell(p, (.1, 2.08, 0), (.38, .5, .43)), ell(p, (.15, 2.5, 0), (.27, .36, .31)))
    for s in (-1, 1):
        b = U(.1, b, cap(p, (-.06, .95, .27 * s), (.1, .5, .34 * s), .3, .22), cap(p, (.1, .5, .34 * s), (-.06, .16, .35 * s), .2, .15), ell(p, (.08, .09, .36 * s), (.29, .11, .17)))
        b = U(.09, b, cap(p, (.17, 2.28, .3 * s), (.5, 1.98, .4 * s), .175, .14), cap(p, (.5, 1.98, .4 * s), (.84, 2.2, .24 * s), .13, .1), ell(p, (.9, 2.27, .2 * s), (.12, .15, .1)))
    b = U(.08, b, ell(p, (.2, 2.83, 0), (.25, .24, .235)), cap(p, (.32, 2.88, 0), (.56, 3.08, 0), .145, .095))
    for s in (-1, 1): b = U(.03, b, ell(p, (.08, 3.02, .2 * s), (.05, .095, .085))); b = S(.03, b, ell(p, (.13, 3.03, .205 * s), (.04, .05, .045)))
    return U(.05, b, ell(p, (-.55, .93, 0), (.12, .1, .1))) + fur(p, .011)
R = np.random.default_rng(4); N = 120; UU = R.normal(size=(N, 3)); UU /= np.linalg.norm(UU, axis=1)[:, None]; CL = [((.72 + u[0] * .98, 3.45 + u[1] * .46, u[2] * .88), s) for u, s in zip(UU, R.uniform(.1, .21, N))]  # clumps of leaves over a flattened crown
def tree(p):
    t = cap(p, (1.02, -.05, 0), (.98, 1.4, .03), .2, .155); t = U(.08, t, cap(p, (.98, 1.4, .03), (.88, 2.7, -.02), .155, .14), cap(p, (.9, 2.5, 0), (.3, 3.3, .35), .09, .06), cap(p, (.9, 2.5, 0), (1.3, 3.3, -.4), .09, .06), cap(p, (1.05, .02, 0), (1.3, -.03, .15), .13, .05), cap(p, (1, .02, 0), (.9, -.03, -.3), .13, .05)) + .014 * np.sin(np.arctan2(p[..., 2], p[..., 0] - .97) * 7 + p[..., 1] * 2)
    c = ell(p, (.72, 3.45, 0), (1.0, .47, .9))
    for q, r in CL: c = U(.07, c, np.linalg.norm(p - A(q), axis=-1) - r * (1 + .0 * p[..., 0]))
    c = c + .03 * np.sin(p[..., 0] * 22 + np.sin(p[..., 1] * 15)) * np.sin(p[..., 1] * 24 + 1) * np.sin(p[..., 2] * 23)
    return U(.06, t, c)
def king(p):  # seated, facing +z; the origin is the horse's back
    y, z = p[..., 1], p[..., 2]; X = A([1., 1, 1])
    b = U(.06, ell(p, (0, .06, -.02), (.2, .14, .2)), ell(p, (0, .3, -.01), (.205, .27, .17)), ell(p, (0, .5, -.01), (.245, .17, .16)), ell(p, (0, .02, -.02), (.29, .15, .3)), cap(p, (0, .6, 0), (0, .72, .015), .065))
    for s in (-1, 1): b = U(.045, b, cap(p, (.12 * s, .02, .05), (.31 * s, -.12, .33), .115, .085), cap(p, (.31 * s, -.12, .33), (.35 * s, -.52, .2), .082, .06), cap(p, (.35 * s, -.55, .18), (.36 * s, -.6, .34), .05, .036), ell(p, (.25 * s, .57, -.01), (.09, .075, .085)))
    b = U(.035, b, cap(p, (-.26, .55, 0), (-.36, .32, .1), .066, .055), cap(p, (-.36, .32, .1), (-.3, .28, .4), .052, .04), ell(p, (-.3, .28, .43), (.045, .045, .05)), cap(p, (.26, .55, 0), (.34, .31, .06), .066, .055), cap(p, (.34, .31, .06), (.12, .22, .3), .052, .04), ell(p, (.1, .22, .32), (.05, .045, .05)))
    for s in (-1, 1): b = U(.03, b, ell(p, (.335 * s, -.2, .3), (.1, .11, .11)), cap(p, (.2 * s, .06, .1), (.33 * s, -.16, .1), .13, .07))  # boots and coat skirts
    b = U(.03, b, ell(p, (0, -.3, -.04), (.352, .4, .4)) + .006 * np.sin(z * 60), cap(p, (-.2, .48, .1), (.17, .16, .13), .05))  # saddle cloth and sash
    b = np.minimum(b, cap(p, (-.31, .17, .37), (-.29, .56, .56), .016))
    h = U(.03, ell(p, (0, .85, .03), (.082, .11, .1)), ell(p, (0, .81, .06), (.06, .07, .07)), cap(p, (0, .835, .12), (0, .81, .143), .016, .02), ell(p, (0, .875, -.03), (.105, .105, .1)))
    for s in (-1, 1): h = U(.018, h, *[ell(p, (.1 * s, .845 - .05 * i, -.01), (.034, .03, .05)) for i in range(2)])
    b = U(.03, b, h, cap(p, (0, .8, -.12), (0, .58, -.17), .04, .028))
    w = .17 + np.clip(.56 - y, 0, 1) * .34; zz = -.13 - np.clip(.58 - y, 0, 1) ** 1.4 * .62 - np.abs(p[..., 0]) * .05  # the cloak falls over the horse's rump
    zz = zz + np.abs(p[..., 0]) ** 2 * .8 + .016 * np.sin(p[..., 0] * 38 + y * 4); c = np.maximum.reduce([np.abs(z - zz) * .8 - .022, np.abs(p[..., 0]) - w, y - .6, -.2 - y])
    return U(.04, b, c, cap(p, (-.18, .6, .03), (.18, .6, .03), .055))
def tail(p):  # hair falling behind the horse, in the horse's own frame
    P = [((0, 1.38, -.92), .07), ((0, 1.39, -1.1), .085), ((.01, 1.16, -1.28), .115), ((.03, .8, -1.34), .12), ((.02, .5, -1.27), .085), ((0, .26, -1.17), .02)]; t = P[0]; d = None
    for q in P[1:]: c = cap(p, t[0], q[0], t[1], q[1]); d = c if d is None else U(.06, d, c); t = q
    return d + .012 * np.sin(p[..., 0] * 95 + np.sin(p[..., 1] * 9) * 1.6) + .006 * np.sin(p[..., 2] * 80 + p[..., 1] * 14)
def venus(p):  # the Mariblanca: draped figure with a child at her side, 1.75 m
    y = p[..., 1]; a = np.arctan2(p[..., 2], p[..., 0]); hip = .06 * np.sin(y * 3.1)
    q = p - np.stack([hip * .5, 0 * y, 0 * y], -1); rad = np.interp(y, [0, .1, .5, .85, .98, 1.1], [.25, .23, .185, .19, .15, .12]); robe = np.maximum(np.maximum((np.hypot(q[..., 0], q[..., 2] * 1.2) - rad - .013 * np.sin(a * 11 + y * 5) * np.clip(1.05 - y, 0, 1)) * .8, y - 1.06), -y)
    b = U(.05, robe, ell(p, (.01, 1.0, 0), (.15, .15, .115)), ell(p, (0, 1.2, 0), (.125, .17, .095)), ell(p, (0, 1.36, 0), (.165, .075, .085)), cap(p, (0, 1.4, 0), (.005, 1.5, .01), .045))
    for s in (-1, 1): b = U(.03, b, ell(p, (.06 * s, 1.27, .075), (.052, .055, .045)))
    b = U(.028, b, cap(p, (-.17, 1.37, 0), (-.24, 1.14, .02), .045, .037), cap(p, (-.24, 1.14, .02), (-.1, 1.02, .15), .034, .026), ell(p, (-.07, 1.02, .165), (.04, .025, .03)), cap(p, (.17, 1.37, 0), (.25, 1.13, -.02), .045, .037), cap(p, (.25, 1.13, -.02), (.29, .92, .08), .034, .026))
    b = U(.02, b, ell(p, (.005, 1.61, .02), (.07, .095, .08)), ell(p, (.005, 1.63, -.015), (.085, .085, .09)), ell(p, (.005, 1.64, -.11), (.045, .045, .04)), ell(p, (.005, 1.575, .085), (.02, .014, .022)))
    ch = U(.03, ell(p, (.32, .52, .06), (.085, .13, .075)), ell(p, (.32, .74, .07), (.066, .078, .07)), cap(p, (.29, .42, .06), (.28, .06, .09), .055, .035), cap(p, (.36, .42, .06), (.37, .06, .05), .055, .035), cap(p, (.36, .6, .07), (.32, .86, .08), .032, .026))
    return U(.03, b, ch)
if __name__ == '__main__':
    out = {}; view = {}
    for n, a in dict(bear=(bear, (-.8, -.02, -.7), (1.2, 3.4, .7), .028, 5200), tree=(tree, (-.7, -.1, -1.4), (2.1, 4.4, 1.4), .03, 7000), king=(king, (-.6, -.75, -.95), (.6, 1.1, .8), .0115, 5600), tail=(tail, (-.25, .1, -1.6), (.25, 1.6, -.75), .013, 1800), venus=(venus, (-.4, -.02, -.35), (.5, 1.8, .35), .0115, 4600)).items(): out[n], *view[n] = mesh(*a); print(n, len(view[n][0]), len(view[n][1]))
    json.dump(out, open(sys.argv[1], 'w'), separators=(',', ':'))
