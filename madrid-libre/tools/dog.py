# Sculpts the dogs: standing, sitting, and a head with floppy or pricked ears. Millimetres, facing +z, feet on the ground. python3 tools/dog.py dog.json
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from child import A, N, cap, ell, sph, smin, smax, ss, mir, curve, mesh, pack
EYE, ER = (27, 13, 50), 11.5
STAND, SIT = (0, 622, 268), (0, 604, 150)  # where the head sits on each body

def paw(m, x, z):
    d = ell(m, (x, 17, z + 5), (25, 19, 30))
    for u in (-16, -5.5, 5.5, 16): d = smin(d, ell(m, (x + u, 12, z + (31 if abs(u) < 10 else 25)), (7.6, 11, 13)), 4)
    return smax(d, 1 - m[..., 1], 3)

def stand(p):
    m = mir(p)
    d = smin(ell(p, (0, 425, 92), (86, 118, 138)), ell(p, (0, 455, -48), (67, 84, 140)), 60)          # deep chest, tucked belly
    d = smin(d, ell(p, (0, 456, -158), (76, 90, 92)), 45)
    d = smin(d, cap(p, (0, 478, 150), (0, 600, 246), 70, 49), 42)                                     # neck
    d = smin(d, ell(m, (52, 445, 115), (38, 96, 62)), 22)                                             # shoulders
    f = smin(cap(m, (56, 380, 148), (52, 218, 134), 33, 20), cap(m, (52, 218, 134), (52, 52, 150), 18.5, 14.5), 10)
    f = smin(f, cap(m, (52, 52, 150), (52, 24, 160), 14.5, 17), 6); f = smin(f, paw(m, 52, 158), 7)
    b = smin(cap(m, (55, 450, -150), (68, 300, -96), 56, 31), cap(m, (68, 300, -96), (63, 160, -194), 28, 14.5), 16)
    b = smin(b, cap(m, (63, 160, -194), (60, 48, -182), 14, 13.5), 7); b = smin(b, paw(m, 60, -184), 7)
    d = smin(d, smin(f, b, 2), 17)
    d = smin(d, curve(p, [(0, 500, -226), (0, 530, -292), (0, 598, -334), (0, 668, -324), (0, 706, -282)], [25, 20, 16, 12, 6.5]), 16)
    return d

def sit(p):
    m = mir(p)
    d = smin(ell(p, (0, 190, -74), (92, 122, 124)), ell(p, (0, 345, 55), (82, 142, 100)), 70)         # haunches, then a chest held up
    d = smin(d, ell(p, (0, 400, 88), (80, 108, 88)), 40)
    d = smin(d, cap(p, (0, 440, 95), (0, 584, 138), 72, 49), 44)
    f = smin(cap(m, (55, 345, 108), (50, 200, 118), 33, 20), cap(m, (50, 200, 118), (50, 50, 132), 18.5, 14.5), 10)
    f = smin(f, cap(m, (50, 50, 132), (50, 24, 142), 14.5, 17), 6); f = smin(f, paw(m, 50, 140), 7)
    b = smin(cap(m, (66, 190, -95), (96, 112, 20), 66, 36), cap(m, (96, 112, 20), (92, 30, -56), 26, 17), 14)
    b = smin(b, cap(m, (92, 30, -56), (90, 20, 46), 17, 14), 8); b = smin(b, paw(m, 90, 48), 7)
    d = smin(d, smin(f, b, 2), 20)
    d = smin(d, curve(p, [(0, 100, -180), (40, 34, -226), (110, 24, -206), (168, 22, -132), (190, 20, -56)], [25, 20, 16, 12, 6.5]), 16)
    return smax(d, 1 - p[..., 1], 5)

def skull(p):
    m = mir(p)
    d = smin(ell(p, (0, 6, -4), (60, 54, 64)), ell(m, (28, -16, 12), (31, 30, 38)), 22)               # cranium and cheeks
    d = smin(d, ell(p, (0, 24, 26), (36, 26, 36)), 18)                                                # brow
    d = smin(d, cap(p, (0, -6, 42), (0, -15, 122), 34, 22), 17)                                       # muzzle
    d = smin(d, ell(m, (13, -27, 100), (17, 14, 30)), 9)                                              # lips
    d = smin(d, cap(p, (0, -40, 22), (0, -42, 104), 21, 12), 7)                                       # lower jaw
    d = smax(d, -curve(m, [(0, -33, 130), (15, -34, 112), (27, -34, 82), (36, -31, 55)], [2.6, 2.6, 2.4, 1.5]), 3)  # the line of the mouth
    d = smax(d, -sph(m, EYE, ER + 1.2), 4)                                                            # sockets
    brow = curve(m, [(13, 25, 56), (27, 30, 57), (43, 24, 47)], [6, 7.5, 5]); d = smin(d, brow, 7)
    nose = ell(p, (0, -10, 136), (19, 15, 13)); nose = smax(nose, -sph(m, (9.5, -11, 148), 4.6), 2)
    nose = smax(nose, -cap(p, (0, -18, 148), (0, -34, 142), 1.6), 1.5)
    return smin(d, nose, 3.5)

def ear(m, kind):
    if kind == 'flop':  # hangs from the side of the crown, thin, folding forwards
        d = curve(m, [(38, 45, -12), (62, 36, -6), (74, 4, 4), (74, -36, 12), (68, -60, 18)], [15, 19, 22, 17, 8])
        plate = np.abs(m[..., 0] - (52 + 24 * np.clip((40 - m[..., 1]) / 50, 0, 1))) - 7.5
        return smax(d, plate, 5)
    e = m - A(36, 36, -14)
    c, s = np.cos(.34), np.sin(.34); x, y = e[..., 0] * c - e[..., 1] * s, e[..., 0] * s + e[..., 1] * c
    h = np.clip(y / 82, 0, 1); w = 29 * (1 - h ** 1.25) + 2.5
    cone = np.maximum((np.sqrt(x ** 2 + (e[..., 2] * 1.7) ** 2 + 1e-3) - w) * .75, np.maximum(y - 80, -y - 14))
    dish = (np.sqrt((x * 1.25) ** 2 + ((e[..., 2] - 15) * 1.6) ** 2) - w * .82) * .7
    return smax(cone, -dish, 2.5)

def head(kind):
    return lambda p: smin(skull(p), ear(mir(p), kind), 7 if kind == 'prick' else 4)

def white(v, off):  # the chest, the blaze and muzzle, the paws, the tip of the tail
    q = v + A(*off); a = np.abs(q[:, 0]); y, z = q[:, 1], q[:, 2]
    return np.zeros(len(v)), a, y, z

def body_marks(v, sitting):
    a = np.abs(v[:, 0]); y, z = v[:, 1], v[:, 2]
    bib = (1 - ss(36, 70, a)) * ss(60 if sitting else 150, 125 if sitting else 196, z) * ss(240, 300, y)
    belly = (1 - ss(345, 395, y)) * (1 - ss(40, 70, a)) * ss(200, 260, y) * (0 if sitting else 1)
    paws = 1 - ss(52, 92, y)
    tip = (ss(620, 670, y) * (z < -230)) if not sitting else ss(140, 168, v[:, 0]) * (y < 60) * (z < -40)
    return np.clip(np.maximum.reduce([bib, belly, paws, tip]), 0, 1), np.clip(1 - ss(4, 10, y), 0, 1) * .0

def head_marks(v):
    a = np.abs(v[:, 0]); x, y, z = v[:, 0], v[:, 1], v[:, 2]
    blaze = (1 - ss(6 + np.maximum(0, y - 20) * .04, 15, a)) * ss(20, 44, z) * (y > -12)
    muzzle = ss(72, 98, z) * (1 - ss(-6, 8, y))
    jaw = (1 - ss(-34, -24, y)) * ss(10, 40, z)
    white = np.clip(np.maximum.reduce([blaze, muzzle, jaw]), 0, 1)
    nose = (((v - A(0, -10, 137)) / A(20, 16.5, 14.5)) ** 2).sum(1); black = 1 - ss(.9, 1.15, nose)
    mouth = np.abs(y + 33.5 - np.clip((z - 60) / 60, -1, 1) * 1.5); black = np.maximum(black, (1 - ss(2.5, 5, mouth)) * ss(50, 66, z))
    q = mir(v); rim = N(q - A(*EYE), axis=-1); black = np.maximum(black, (1 - ss(ER + 2.5, ER + 6, rim)) * .85)
    return white, np.clip(black, 0, 1)

if __name__ == '__main__':
    O = {}
    for n, f, lo, hi in (('stand', stand, (-128, -4, -372), (128, 690 + 40, 310)), ('sit', sit, (-140, -4, -262), (214, 660, 220))):
        v, g, t, ao = mesh(f, lo, hi, 7.4, n, ks=(8, 22, 48)); w, b = body_marks(v, n == 'sit')
        pads = (1 - ss(5, 11, v[:, 1])); O[n] = pack(v, g, t, ao, np.round(w * 255), np.round(pads * 255), 1 / 40)
    for kind in ('flop', 'prick'):
        v, g, t, ao = mesh(head(kind), (-104, -76, -84), (104, 130, 156), 3.6, kind, .4, (3, 9, 20)); w, b = head_marks(v)
        O[kind] = pack(v, g, t, ao, np.round(w * 255), np.round(b * 255), 1 / 40)
    json.dump(O, open(sys.argv[1], 'w'), separators=(',', ':')); print(os.path.getsize(sys.argv[1]))
