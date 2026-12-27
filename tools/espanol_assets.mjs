// Builds the small data files Español Visual needs from Madrid Libre and the old DELE page.
// Run from the repository root: node tools/espanol_assets.mjs && python3 tools/espanol_bake.py
import fs from 'node:fs'; import zlib from 'node:zlib';
const M = 'madrid-libre/', read = f => JSON.parse(fs.readFileSync(M + f, 'utf8')), write = (f, b) => { fs.mkdirSync(f.replace(/[^/]*$/, ''), { recursive: true }); fs.writeFileSync(f, b); console.log(f, Math.round(b.length / 1024), 'KB') }, TMP = 'tools/.bake/', gz = b => zlib.gzipSync(b, { level: 9 });

// characters (Microsoft Rocketbox, MIT): the walkers and the guides, with the few movements used here
const a = read('people.json'), b = read('people2.json'), pick = (o, ks) => Object.fromEntries(ks.map(k => [k, o[k]]));
const cast = { anim: { ...pick(a.anim, ['walk', 'fwalk', 'run', 'idle', 'sit']), ...pick(b.anim, ['talk']) }, tone: {} };
for (const k of ['hero', 'f1', 'f2', 'biz']) { cast[k] = a[k]; if (a.tone?.[k]) cast.tone[k] = a.tone[k] }
write(TMP + 'cast.json', JSON.stringify(cast)); // for the bake only
const { sit, ...moves } = cast.anim; write('espanol-visual/3d/anim.bin', gz(JSON.stringify(moves))); for (const k of ['hero', 'f1', 'f2', 'biz']) write(`espanol-visual/3d/${k}.bin`, gz(Buffer.from(a[k], 'base64')));
// for the scenes of Vida real: the people who serve you there, and how one sits, listens and phones
write('espanol-visual/3d/anim2.bin', gz(JSON.stringify({ sit, ...pick(b.anim, ['listen', 'phone', 'angry']) }))); for (const [o, k] of [[a, 'm2'], [a, 'm3'], [a, 'f3'], [b, 'm4'], [b, 'f5'], [a, 'cop'], [b, 'suit'], [b, 'm5'], [b, 'm6'], [b, 'f4'], [b, 'f6'], [b, 'courier']]) write(`espanol-visual/3d/${k}.bin`, gz(Buffer.from(o[k], 'base64')));

// ground heights and the walls of the Palacio de Cibeles, decoded as madrid-libre/js/world.js does
const D = read('city.json'), un = (s, C) => { const u = zlib.gunzipSync(Buffer.from(s, 'base64')); return new C(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)) };
const H = Float32Array.from(un(D.H, Uint16Array), v => v / 100 - 100);
const hz = (x, z) => { const nx = D.nx, p = Math.min(Math.max((x - D.x0) / D.cs, 0), nx - 1.001), q = Math.min(Math.max((-z - D.y0) / D.cs, 0), D.ny - 1.001), i = p | 0, j = q | 0, u = p - i, v = q - j, k = j * nx + i; return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + nx] * (1 - u) + H[k + nx + 1] * u) * v };
const P = un(D.parts, Uint16Array), X = v => v / 65535 * D.sx + D.x0, Z = v => -(v / 65535 * D.sy + D.y0), pal = [], r2 = v => Math.round(v * 100) / 100;
for (let k = 0; k < P.length;) {
  const top = P[k++] / 20 - 100; k++; const nr = P[k++], rings = []; let cx = 0, cz = 0, n = 0;
  for (let r = 0; r < nr; r++) { const m = P[k++], ring = []; for (let i = 0; i < m; i++) { const x = X(P[k++]), z = Z(P[k++]), w = P[k++]; ring.push([x, z, (w & 0xfff) / 20 - 100, w >> 12]); if (!r) { cx += x; cz += z; n++ } } rings.push(ring) }
  cx /= n; cz /= n; if (!(cx > 36 && cx < 151 && cz > -16 && cz < 120)) continue; // palace() in plazas.js
  for (const ring of rings) ring.forEach(([x1, z1, bot, ty], i) => { const [x2, z2] = ring[(i + 1) % ring.length]; if (Math.hypot(x2 - x1, z2 - z1) < .05) return; pal.push([x1, z1, x2, z2, ty === 1 || ty === 2 ? Math.max(hz(x1, z1), hz(x2, z2)) + .14 : bot, top, ty].map(r2)) });
}
const ground = { sol: hz(-880, 290), mayor: hz(-1211, 435), cibeles: hz(0, 0), alcala: hz(368, -75), castilla: 0 };
write(TMP + 'monuments.json', JSON.stringify({ pal, ground, horse: read('car.json').horse }));

// the 80 original DELE A1 exercises, carried over unchanged from the old page
const src = 'espanol-visual/clasico.html';
const bank = JSON.parse(fs.readFileSync(src, 'utf8').match(/const BANK=(\[[\s\S]*?\]);\s*\n?\s*(?:const|let|var|function|")/)[1]);
write('espanol-visual/dele-a1.json', JSON.stringify(bank)); console.log(bank.length, 'exercises', pal.length, 'palace walls', ground);
