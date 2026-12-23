# Makes ../earth/*: the planet of the opening film, in four maps that get closer and closer.
# Sources: NASA Blue Marble (bmng.jpg, from the basemap-data package), Natural Earth GRAY_HR_SR relief (public domain),
# GSHHG coastlines and WDBII rivers (basemap-data-hires, LGPL), NASA Black Marble and the cloud map of three-globe / webgl-earth.
# Coast, relief and colour are data. Fields, small hills and the size of the towns near Madrid are drawn from noise.
# usage: earth.py <basemap_data dir> <gray_hr.tif> <three-globe example dir> <out dir>
import sys, numpy as np, cv2
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
D, GRAY, TG, OUT = sys.argv[1:5]; rnd = np.random.default_rng(7)
bm = cv2.cvtColor(np.array(Image.open(D + '/bmng.jpg').convert('RGB')), cv2.COLOR_RGB2BGR); gray = np.array(Image.open(GRAY))
def shapes(name):
    raw = np.memmap(f'{D}/{name}.dat', '<f4', 'r')
    for l in open(f'{D}/{name[:-1]}meta_{name[-1]}.dat' if 0 else f"{D}/{name.split('_')[0]}meta_{name.split('_')[1]}.dat"):
        a = l.split(); yield int(a[0]), int(a[2]), float(a[3]), float(a[4]), int(a[5]) // 4, raw
def polys(name, box, w, h, level=None):
    x0, x1, y0, y1 = box; out = {}
    for lv, n, s, e, at, raw in shapes(name):
        if e < y0 or s > y1 or (level and lv not in level): continue
        p = np.array(raw[at:at + n * 2]).reshape(-1, 2)
        for sh in (-360, 0, 360):
            q = p[:, 0] + sh
            if q.max() < x0 or q.min() > x1: continue
            out.setdefault(lv, []).append(np.stack([(q - x0) / (x1 - x0) * w, (y1 - p[:, 1]) / (y1 - y0) * h], 1))
    return out
def water(box, w, h, res):
    m = np.zeros((h, w), np.uint8); P = polys('gshhs_' + res, box, w, h, (1, 2, 3))
    for lv, v in ((1, 255), (2, 0), (3, 255)):
        for q in P.get(lv, []): cv2.fillPoly(m, [np.round(np.clip(q, -30000, 60000) * 16).astype(np.int32)], v, cv2.LINE_AA, 4)
    if box[2] < -60: m[int((box[3] + 78) / (box[3] - box[2]) * h):] = 255
    return m # land
def grab(img, box, w, h, inter=cv2.INTER_CUBIC, pad=6):
    H, W = img.shape[:2]; k = W / 360; x0, x1, y0, y1 = box; M = np.float32([[(x1 - x0) * k / w, 0, (x0 + 180) * k - .5], [0, (y1 - y0) * k / h, (90 - y1) * k - .5]])
    return cv2.warpAffine(img, M, (w, h), flags=inter | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
def noise(w, h, cell, octs=5, gain=.5):
    o = np.zeros((h, w), np.float32); a = 1; t = 0
    for _ in range(octs):
        gw, gh = max(2, int(w / cell) + 3), max(2, int(h / cell) + 3); o += a * cv2.resize(rnd.random((gh, gw)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC); t += a; a *= gain; cell /= 2
        if cell < 1.5: break
    return o / t
def compose(box, w, h, res, hp, extra=None, rk=9, sat=1.12):
    land = water(box, w, h, res).astype(np.float32) / 255; s = 5400 / 360 * (box[1] - box[0]) / w # source pixels per output pixel
    lm = (cv2.resize(water((-180, 180, -90, 90), 5400, 2700, 'i' if res != 'l' else 'l'), (5400, 2700)) > 127).astype(np.uint8); b = bm
    def spread(mask): # carry each side's colour across the shore, so a sharp coast finds the right colour on both sides
        m = cv2.erode(mask, np.ones((3, 3), np.uint8)).astype(np.float32); c = b.astype(np.float32); num, den = c * m[..., None], m.copy(); o, d = num.copy(), den.copy()
        for k in (5, 11, 25): n2 = cv2.blur(num, (k, k)); d2 = cv2.blur(den, (k, k)); f = (d < .01); o[f] = n2[f]; d[f] = d2[f]
        return np.clip(o / np.maximum(d, 1e-4)[..., None], 0, 255).astype(np.uint8)
    L = grab(spread(lm), box, w, h).astype(np.float32) / 255; W = grab(spread(1 - lm), box, w, h).astype(np.float32) / 255
    g = grab(gray, box, w, h).astype(np.float32); base = cv2.GaussianBlur(g, (0, 0), hp); rel = g / np.maximum(base, 1); rough = np.clip(cv2.GaussianBlur(np.abs(g - base), (0, 0), hp) / rk, 0, 1)
    L = np.power(L, .8) * 1.12; mean = L.mean(2, keepdims=True); L = mean + (L - mean) * sat; W = np.power(W, .92)
    L *= np.power(rel, 1.9)[..., None]
    if extra: L = extra(L, rel, rough, land, box, w, h)
    if box[1] - box[0] < 60: inland = cv2.GaussianBlur(cv2.resize(land, None, fx=.25, fy=.25), (0, 0), w / 260); inland = cv2.resize(np.clip(inland * 4 - 2, 0, 1), (w, h))[..., None]; W = W * (1 - inland) + np.maximum(W, np.float32((.30, .19, .10))) * inland # lakes and reservoirs
    o = W * (1 - land[..., None]) + L * land[..., None]; return np.clip(o * 255, 0, 255).astype(np.uint8), land
def save(n, a, q=84): Image.fromarray(cv2.cvtColor(a, cv2.COLOR_BGR2RGB) if a.ndim == 3 else a).save(f'{OUT}/{n}.webp', quality=q, method=6); print(n, a.shape)
def hills(w, h, cell, k): # small slopes lit from the north-west
    n = np.abs(noise(w, h, cell, 6, .55) - .5) * 2; gx = cv2.Sobel(n, cv2.CV_32F, 1, 0, ksize=3); gy = cv2.Sobel(n, cv2.CV_32F, 0, 1, ksize=3); return 1 + np.clip((gx + gy) * k, -.5, .5)
def rivers(L, box, w, h, col, t, a):
    m = np.zeros((h, w), np.uint8)
    for lv, qs in polys('rivers_f', box, w, h).items():
        for q in qs: cv2.polylines(m, [np.round(np.clip(q, -30000, 60000) * 16).astype(np.int32)], False, 255, t, cv2.LINE_AA, 4)
    m = cv2.GaussianBlur(m, (0, 0), .7).astype(np.float32)[..., None] / 255 * a; return L * (1 - m) + np.float32(col) * m
def iberia(L, rel, rough, land, box, w, h):
    f = 1 - np.clip(rough * 2.2, 0, 1); L = L * ((hills(w, h, 34, .5) - 1) * (.05 + .8 * rough ** 1.5) + 1)[..., None]; m = noise(w, h, 7, 3) - .5; L = L * (1 + m * .42 * (.4 + .6 * f))[..., None]
    L = rivers(L, box, w, h, (.17, .24, .19), 1, .55); return towns(L, box, w, h, .8)
T = [(-3.70, 40.425, 7.4, 1), (-3.36, 40.482, 2.6, .9), (-3.73, 40.305, 2.6, .9), (-3.87, 40.322, 2.8, .9), (-3.765, 40.328, 2.3, .9), (-3.825, 40.347, 2.3, .9), (-3.795, 40.284, 2.4, .9), (-3.47, 40.455, 1.9, .9), (-3.64, 40.545, 2.5, .8), (-3.88, 40.492, 2.4, .6), (-3.81, 40.435, 2.0, .6), (-3.77, 40.24, 1.5, .8), (-3.70, 40.24, 1.3, .8), (-3.52, 40.35, 1.7, .7), (-3.56, 40.42, 1.8, .8), (-3.53, 40.49, 2.6, .5), (-3.43, 40.30, 1.4, .7), (-3.60, 40.03, 1.3, .8), (-3.71, 40.66, 1.3, .7), (-3.77, 40.66, 1.2, .7), (-4.02, 40.63, 1.6, .6), (-4.01, 40.29, 1.0, .7), (-3.95, 40.45, 1.6, .5), (-3.17, 40.63, 1.7, .8), (-4.02, 39.86, 1.7, .8), (-4.12, 40.945, 1.5, .8), (-4.70, 40.656, 1.7, .8), (-4.83, 39.96, 1.6, .8), (-3.01, 40.01, .9, .7), (-3.50, 39.96, .8, .7), (-4.15, 40.58, .9, .6), (-3.62, 40.99, .6, .6), (-3.45, 40.14, .8, .6)]
FAR = [(-0.376, 39.47, 5, .9), (2.16, 41.39, 7, 1), (-5.98, 37.39, 5, .9), (-0.88, 41.65, 4.4, .9), (-4.42, 36.72, 4, .9), (-1.13, 37.99, 3.6, .8), (-2.93, 43.26, 4, .9), (-4.72, 41.65, 3.4, .8), (-8.61, 41.15, 5.4, .9), (-9.14, 38.74, 7, 1), (-3.60, 37.18, 3.4, .8), (-4.78, 37.88, 3.2, .8), (-8.41, 43.36, 3, .8), (-8.72, 42.23, 3, .8), (-5.66, 43.54, 3, .8), (-5.85, 43.36, 2.6, .8), (-0.48, 38.35, 3.4, .8), (-6.97, 38.88, 2.4, .7), (-1.64, 42.81, 2.8, .8), (-1.86, 38.99, 2.4, .7), (-5.66, 40.97, 2.4, .8), (-2.45, 42.46, 2.4, .7), (-3.70, 42.34, 2.6, .7), (-5.57, 42.60, 2.4, .7), (-3.80, 43.46, 2.6, .8), (2.65, 39.57, 3.2, .8), (1.44, 43.60, 5, .9), (-0.58, 44.84, 5, .9)]
def density(box, w, h):
    x0, x1, y0, y1 = box; px = (y1 - y0) / h * 111; X = (np.arange(w) + .5) / w * (x1 - x0) + x0; Y = y1 - (np.arange(h) + .5) / h * (y1 - y0); d = np.zeros((h, w), np.float32); n = noise(w, h, max(6, 5 / px), 5, .6); fine = noise(w, h, max(3, .7 / px), 3, .7)
    for lo, la, r, s in T + FAR:
        if not (x0 - .3 < lo < x1 + .3 and y0 - .3 < la < y1 + .3): continue
        q = np.sqrt(((X[None] - lo) * 84.8) ** 2 + ((Y[:, None] - la) * 111) ** 2) / r; d = np.maximum(d, s * np.clip((1.25 - q + (n - .5) * 1.7) * 2.4, 0, 1))
    return d * (.6 + .9 * np.clip(fine, 0, 1)), d
def towns(L, box, w, h, k):
    d, core = density(box, w, h); c = np.float32((.60, .635, .67)); m = np.clip(d, 0, 1)[..., None] * k * .72; return L * (1 - m) + c * m * (.8 + .4 * noise(w, h, 4, 2)[..., None])
ROADS = [[(-3.69, 40.47), (-3.63, 40.55), (-3.59, 40.69), (-3.62, 40.86), (-3.58, 41.13), (-3.6, 41.3)], [(-3.66, 40.44), (-3.48, 40.46), (-3.36, 40.49), (-3.17, 40.62), (-2.85, 40.85), (-2.6, 41.05)], [(-3.66, 40.40), (-3.52, 40.33), (-3.44, 40.30), (-3.01, 40.02), (-2.6, 39.7)], [(-3.69, 40.39), (-3.70, 40.30), (-3.66, 40.19), (-3.61, 40.04), (-3.50, 39.96), (-3.45, 39.7)], [(-3.74, 40.40), (-3.83, 40.35), (-4.01, 40.29), (-4.42, 40.06), (-4.83, 39.96)], [(-3.72, 40.44), (-3.79, 40.46), (-3.88, 40.50), (-4.01, 40.63), (-4.15, 40.68), (-4.2, 40.72), (-4.42, 40.80), (-4.7, 40.95)], [(-3.75, 40.35), (-3.83, 40.2), (-3.95, 40.0), (-4.02, 39.88)]]
def madrid(L, rel, rough, land, box, w, h):
    x0, x1, y0, y1 = box; at = lambda lo, la: ((lo - x0) / (x1 - x0) * w, (y1 - la) / (y1 - y0) * h); f = 1 - np.clip(rough * 1.5 - .1, 0, 1); f = cv2.GaussianBlur(f, (0, 0), 20)
    L = L * ((hills(w, h, 70, .75) - 1) * (.05 + 1.1 * rough) + 1)[..., None]; n = 26000; P = np.stack([rnd.random(n) * w, rnd.random(n) * h], 1) # fields, as a mosaic of small irregular plots
    seeds = np.full((h, w), 255, np.uint8); I = P.astype(int); seeds[I[:, 1], I[:, 0]] = 0; dist, lab = cv2.distanceTransformWithLabels(seeds, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); v = rnd.random(lab.max() + 1).astype(np.float32); hue = rnd.random(lab.max() + 1).astype(np.float32); V, Hh = v[lab], hue[lab]; tone = np.stack([.9 + .1 * Hh, 1 + .0 * Hh, 1.08 - .16 * Hh], 2); K = (f * .8)[..., None]; L = L * (1 - K + K * (.80 + .40 * V[..., None]) * tone); L = L * (1 + (noise(w, h, 5, 2) - .5) * .3)[..., None]
    wood = np.clip((noise(w, h, 46, 6, .62) - .56 + .1 * rough) * 9, 0, 1) * np.clip(.25 + rough * 1.6, 0, 1) * .75; 
    for pts in ([(-3.86, 40.60), (-3.72, 40.60), (-3.70, 40.52), (-3.75, 40.47), (-3.80, 40.48), (-3.88, 40.53)], [(-3.785, 40.44), (-3.735, 40.425), (-3.735, 40.40), (-3.775, 40.395)], [(-3.689, 40.420), (-3.678, 40.420), (-3.679, 40.409), (-3.690, 40.408)]): m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.int32([at(*p) for p in pts])], 255); wood = np.maximum(wood, cv2.GaussianBlur(m, (0, 0), 5).astype(np.float32) / 255) # El Pardo, Casa de Campo, the Retiro
    parks = wood; L = rivers(L, box, w, h, (.20, .26, .20), 3, .8); d, core = density(box, w, h); st = noise(w, h, 7, 2, .8); grid = .74 + .5 * st; m = (np.clip(core, 0, 1) * (.62 + .38 * (st > .45)) * (1 - parks * .95))[..., None]; L = L * (1 - m * .86) + np.float32((.56, .59, .635)) * m * .86 * grid[..., None]; wd = (parks * .72)[..., None]; L = L * (1 - wd) + np.float32((.13, .24, .19)) * (.75 + .5 * noise(w, h, 5, 2))[..., None] * wd
    r = np.zeros((h, w), np.uint8)
    for q in ROADS: cv2.polylines(r, [np.round(np.float32([at(*p) for p in q]) * 16).astype(np.int32)], False, 210, 2, cv2.LINE_AA, 4)
    for lo, la, a, b in ((-3.690, 40.427, .043, .043), (-3.695, 40.425, .085, .062), (-3.71, 40.40, .16, .125)): cv2.ellipse(r, [int(c * 16) for c in at(lo, la)], [int(a / (x1 - x0) * w * 16), int(b / (y1 - y0) * h * 16)], 0, 0, 360, 230, 2, cv2.LINE_AA, 4)
    r = (r.astype(np.float32) / 255 * .42)[..., None]; return L * (1 - r) + np.float32((.70, .73, .76)) * r
def lights(box, w, h):
    d, c = density(box, w, h); s = (rnd.random((h, w)) < c * .5).astype(np.float32) * (.4 + .6 * rnd.random((h, w)).astype(np.float32)); r = np.zeros((h, w), np.uint8); x0, x1, y0, y1 = box
    for q in ROADS: cv2.polylines(r, [np.round(np.float32([((lo - x0) / (x1 - x0) * w, (y1 - la) / (y1 - y0) * h) for lo, la in q]) * 16).astype(np.int32)], False, 150, 1, cv2.LINE_AA, 4)
    s = s + cv2.GaussianBlur(s, (0, 0), 1.2) * 1.4 + cv2.GaussianBlur(c, (0, 0), 6) * .16 + r.astype(np.float32) / 255 * (.5 if x1 - x0 < 5 else .16) * (.5 + noise(w, h, 12, 3)); return np.clip(s * 255, 0, 255).astype(np.uint8)
G = (-180, 180, -90, 90); E = (-24, 16, 26, 58); I = (-10.6, 5.0, 34.9, 44.9); M = (-4.95, -2.45, 39.55, 41.30); want = sys.argv[5:] or 'gGnceim'
if 'g' in want or not sys.argv[5:]: a, l = compose(G, 8192, 4096, 'i', 5); save('globe', a, 82); save('globe-s', cv2.resize(a, (4096, 2048), interpolation=cv2.INTER_AREA), 80)
if 'e' in want or not sys.argv[5:]: save('europe', compose(E, 3600, 2880, 'h', 9)[0], 80)
if 'i' in want or not sys.argv[5:]: save('iberia', compose(I, 4096, 2626, 'f', 26, iberia, 9)[0], 78); save('iberia-n', lights(I, 2048, 1313), 70)
if 'm' in want or not sys.argv[5:]: save('madrid', compose(M, 2560, 2356, 'f', 110, madrid, 24, .85)[0], 78); save('madrid-n', lights(M, 1536, 1414), 70)
if 'n' in want or not sys.argv[5:]: n = cv2.cvtColor(np.array(Image.open(TG + '/img/earth-night.jpg').convert('RGB')), cv2.COLOR_RGB2BGR); save('night', cv2.resize(n, (4096, 2048), interpolation=cv2.INTER_AREA).max(2), 74)
if 'c' in want or not sys.argv[5:]: c = np.array(Image.open(TG + '/clouds/clouds.png').convert('RGBA')); save('clouds', c[..., 3] if c[..., 3].min() < 250 else c[..., 0], 76)
