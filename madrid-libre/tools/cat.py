# Sculpts the cats: sitting and walking. python3 tools/cat.py cat.json
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from child import A, cap, ell, sph, smin, smax, ss, mir, curve, mesh, pack
EYE = (18.8, 3, 25.4); ER = 11
def turned(m): # the space of one eye: x outwards along the slit, which rises towards the ear
    x, y = m[..., 0] - EYE[0], m[..., 1] - EYE[1]; c, s = np.cos(.34), np.sin(.34); return x * c + y * s, -x * s + y * c
def slit(m): # >0 between the lids
    x, y = turned(m); u = x / 8.6; up = 4.7 * np.clip(1 - np.abs(u + .08) ** 2.1, 0, 1); lo = -4.1 * np.clip(1 - np.abs(u - .12) ** 2.2, 0, 1); return np.minimum(up - y, y - lo)
def skull(q):
    m = mir(q); d = ell(q, (0, 3, -8), (39, 35, 45)); d = smin(d, ell(m, (24, -13, 6), (21, 20, 24)), 14); d = smin(d, ell(q, (0, 20, 6), (27, 18, 27)), 14) # cranium, cheeks, forehead
    d = smin(d, cap(q, (0, 7, 27), (0, -5, 44), 11, 7), 10); d = smin(d, ell(m, (8.6, -15.5, 38), (11, 8.2, 11.5)), 7); d = smin(d, ell(q, (0, -24, 29), (12, 7.5, 13)), 8) # bridge, whisker pads, chin
    d = smax(d, -ell(m, (20, 3.5, 38), (10.5, 7.5, 11)), 7) # sockets
    lid = smax(sph(m, EYE, ER + 2.1), EYE[2] - m[..., 2] - 1, 3); d = smin(d, lid, 6); f = (m[..., 2] > EYE[2]) & (np.abs(turned(m)[0]) < 10.6); d = np.where(f, smax(d, np.minimum(slit(m) * .85, sph(m, EYE, ER - 1) + 6), .9), d)
    d = smin(d, smin(ell(q, (0, -6.2, 50), (5.4, 3.1, 3.4)), ell(m, (3.4, -7.6, 49.2), (2.7, 2.4, 3)), 1.5), 1.8); d = smax(d, -cap(m, (4.2, -8.3, 52), (6.4, -7.2, 49), 1.0, .6), 1) # nose leather, nostrils
    d = smax(d, -(np.maximum(np.abs(q[..., 0]) - .35, np.abs(q[..., 1] + 13.2) - 4.2) + np.where(q[..., 2] > 40, 0, 60)), 1.3); d = smax(d, -curve(m, [(0, -17.5, 50.5), (5.5, -20, 48), (12.5, -18.2, 42), (17, -15.5, 35)], [.55, .6, .45, .1]), 1.4)
    # an ear: a cone cut open towards the front, wide at the foot
    e = m - A(25.5, 25, -9); c, s = np.cos(.27), np.sin(.27); x, y = e[..., 0] * c - e[..., 1] * s, e[..., 0] * s + e[..., 1] * c; c, s = np.cos(.42), np.sin(.42); x, z = x * c - e[..., 2] * s, x * s + e[..., 2] * c
    h = np.clip((y + 6) / 53, 0, 1); w = 17.5 * (1 - h ** 1.35) + 1.1; cone = np.maximum((np.sqrt(x ** 2 + (z * 1.55) ** 2 + 1e-3) - w) * .8, np.maximum(y - 47, -y - 8)); dish = (np.sqrt(x ** 2 + ((z - 9.5) * 1.25) ** 2 + 1e-3) - (w - 3.2)) * .75; return smin(d, smax(cone, -np.maximum(dish, 4 - y), 1.6), 5.5)
def head(p, c, tilt=0., s=1.):
    q = (p - A(*c)) / s; cs, sn = np.cos(tilt), np.sin(tilt); return skull(np.stack([q[..., 0], q[..., 1] * cs - q[..., 2] * sn, q[..., 1] * sn + q[..., 2] * cs], -1)) * s
def fur(p, a=.8): return a * (np.sin(p[..., 1] * .10 + np.sin(p[..., 0] * .06) * 2) * np.sin(p[..., 2] * .11 + p[..., 0] * .05) * 1.2)
def paw(m, x, z, r=1.): # a round foot with four toes
    d = ell(m, (x, 11 * r, z + 4), (14 * r, 11 * r, 17 * r)); 
    for i, u in enumerate((-9.5, -3.4, 3.4, 9.5)): d = smin(d, ell(m, (x + u * r, 7.5 * r, z + (17 if i in (1, 2) else 13) * r), (4.6 * r, 6.8 * r, 7.5 * r)), 2.6)
    return smax(d, .8 - m[..., 1], 1.5)
H1, H2 = (0, 292, 52), (0, 270, 206)
def sit(p):
    m = mir(p); d = smin(ell(p, (0, 96, -46), (69, 96, 82)), ell(p, (0, 178, 2), (47, 86, 52)), 52); d = smin(d, ell(p, (0, 176, 30), (38, 58, 34)), 26); d = smin(d, cap(p, (0, 222, 14), (0, 276, 34), 40, 35), 30) # belly, back, bib, neck
    d = smin(d, ell(m, (50, 62, -28), (32, 56, 62)), 20); d = smin(d, cap(m, (62, 22, -34), (58, 14, 30), 17, 12), 12); d = smin(d, paw(m, 57, 32, .96), 7) # haunches and hind feet
    d = smin(d, ell(m, (27, 176, 26), (22, 46, 28)), 18); l = smin(cap(m, (25, 152, 36), (20.5, 78, 48), 20, 14), cap(m, (20.5, 78, 48), (19, 20, 50), 13.2, 11), 9); l = smin(l, paw(m, 19, 52), 7); d = smin(d, l, 9)
    d = smin(d, curve(p, [(0, 36, -112), (54, 17, -122), (104, 15, -74), (112, 14, -6), (92, 13, 56), (58, 13, 86)], [21, 16.5, 15, 14, 12.5, 7]), 13); return smax(smin(d + fur(p), ell(p, (0, 286, 38), (34, 30, 34)), 16), .4 - p[..., 1], 2)
def walk(p):
    m = mir(p); d = smin(ell(p, (0, 200, 0), (47, 50, 138)), ell(p, (0, 206, 92), (42, 54, 54)), 40); d = smin(d, ell(p, (0, 202, -104), (47, 52, 56)), 36); d = smin(d, cap(p, (0, 224, 120), (0, 260, 178), 39, 33), 30)
    f = smin(cap(m, (28, 190, 96), (24, 100, 86), 26, 14.5), cap(m, (24, 100, 86), (22, 22, 94), 13, 10.5), 9); f = smin(f, paw(m, 22, 96, .95), 7)
    b = smin(cap(m, (30, 192, -106), (31, 122, -82), 38, 21), cap(m, (31, 122, -82), (27, 78, -134), 20, 11.5), 11); b = smin(b, cap(m, (27, 78, -134), (26, 20, -122), 11, 10), 7); b = smin(b, paw(m, 26, -120, .95), 7); d = smin(d, smin(f, b, 1), 16)
    d = smin(d, curve(p, [(0, 228, -150), (0, 262, -206), (0, 330, -240), (0, 396, -232), (0, 428, -202)], [18, 15, 14, 12.5, 7]), 14); return smax(smin(d + fur(p), ell(p, (0, 266, 190), (34, 30, 34)), 16), .4 - p[..., 1], 2)
def white(v, h): # which parts turn white first: muzzle and one foot, then the bib, then every foot, then the belly
    q = v - A(*h); a = np.abs(q[:, 0]); mz = (1 - ss(-12, -5, q[:, 1] + .55 * np.maximum(0, a - 6))) * ss(20, 30, q[:, 2]); bl = (1 - ss(4 - .05 * q[:, 1], 9 - .1 * q[:, 1], a)) * ss(26, 34, q[:, 2]) * (1 - ss(24, 34, q[:, 1])) * .62; y = v[:, 1]
    sitting = h is H1; front = v[:, 2] - (30 if sitting else 128); bib = ss(-26, 6, front + (y - h[1] + 60) * .12) * (1 - ss(28, 42, np.abs(v[:, 0]) + 5 * np.sin(y * .09))) * (y > 70) * (1 - ss(-26, -14, q[:, 1])) * .74; ft = (1 - ss(40, 58, y + 5 * np.sin(v[:, 0] * .3 + v[:, 2] * .2))); one = ft * (v[:, 0] > 2) * (v[:, 0] < 40) * (v[:, 2] > 36 if sitting else v[:, 2] > 60) * .92
    tail = (v[:, 0] > 78) if sitting else (y > 300); ft = np.where(tail, 0, ft); leg = (1 - ss(100, 150, y)) * (v[:, 2] > (30 if sitting else 40)) * .40; o = np.maximum.reduce([mz * .98, bl, bib, one, ft * .56, leg]); return o
def pink(v, h): q = np.abs(v - A(*h)) * A(1, 0, 0) + (v - A(*h)) * A(0, 1, 1); n = (((q - A(0, -6.5, 51)) / A(6, 3.9, 5)) ** 2).sum(1); e = (((q - A(35, 45, -4)) / A(10, 20, 9)) ** 2).sum(1); return np.maximum(1 - ss(.7, 1.15, n), .7 * (1 - ss(.45, 1.1, e)))
if __name__ == '__main__':
    O = {}
    for n, f, lo, hi, h in (('sit', sit, (-125, -4, -148), (142, 366, 116), H1), ('walk', walk, (-70, -4, -262), (70, 446, 270), H2)):
        v, g, t, ao = mesh(f, lo, hi, 5.2, n, ks=(5, 14, 30)); O[n] = pack(v, g, t, ao, np.round(white(v, h) * 255), np.round(pink(v, h) * 255), 1 / 40)
    v, g, t, ao = mesh(skull, (-62, -52, -62), (62, 84, 62), 2.3, 'head', .35, (2.5, 7, 16)); O['head'] = pack(v, g, t, ao, np.round(white(v + A(*H1), H1) * 255), np.round(pink(v, (0, 0, 0)) * 255), 1 / 300)
    json.dump(O, open(sys.argv[1], 'w'), separators=(',', ':')); print(os.path.getsize(sys.argv[1]))
