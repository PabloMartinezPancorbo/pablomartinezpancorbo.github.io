// The live robot without a browser: stands, walks up a slope, is pushed, falls and gets up. node tools/g1_test.mjs PATH_TO/@mujoco/mujoco/mujoco.js
import fs from 'fs'; import { Live } from '../js/g1live.js';
const at = f => new URL('../g1/' + f, import.meta.url), mj = await (await import(process.argv[2])).default(), buf = fs.readFileSync(at('minds.bin')), L = new Live(mj, fs.readFileSync(at('live.xml'), 'utf8'), JSON.parse(fs.readFileSync(at('minds.json'))), buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
let bad = 0; const run = (s, f) => { for (let i = 0; i < s * 60; i++) { f?.(i / 60); L.step(1 / 60) } }, say = (n, ok, ...a) => { console.log(ok ? 'ok  ' : 'BAD ', n, ...a.map(v => typeof v == 'number' ? +v.toFixed(2) : v)); bad += !ok }, slope = (x, z) => z * .05;
L.start(() => 0, 0, 0, 0); run(5); say('stands', L.h > .7 && L.upright > .98, L.h);
L.start(slope, 10, 20, 0); L.want = [.8, 0, 0]; run(15); let p = L.at(); say('walks up a slope', p[2] > 27 && L.h > .7, p[2] - 20, L.h);
L.start(() => 0, 0, 0, Math.PI / 2); L.want = [.8, 0, 0]; run(8); p = L.at(); say('goes the way it faces', p[0] > 4 && Math.abs(p[2]) < 2.5, p[0], p[2]);
L.want = [0, 0, .8]; run(4); say('turns', L.h > .7, L.h); L.want = [0, 0, 0]; run(1); L.shove(80, 0); run(3); say('takes a push', L.h > .7 && !L.fell, L.h);
let up = 0; for (const f of [[700, 0], [-700, 100], [0, 800], [400, -500], [-500, -400], [900, 300]]) { L.start(() => 0, 0, 0, 0); run(1); L.shove(...f, .25); let t = 0; run(1.5); const fell = L.fell || L.mode != 'walk'; while (t < 30 && L.mode != 'walk') { run(.5); t += .5 } const ok = fell && L.h > .7; up += ok; console.log('    fall', f, 'back up:', ok, 'after', t, 's') }
say('gets up from most falls', up >= 5, up + ' of 6'); L.start(() => 0, 0, 0, 0); run(1); L.go('liedown'); run(4.5); L.go('settle'); let t = 0; while (t < 14 && L.mode != 'walk') { run(.5); t += .5 } say('lies down and gets up', L.h > .7, t);
console.log('milliseconds a picture:', +L.cost.toFixed(2)); console.log(bad ? bad + ' wrong' : 'all right'); process.exit(bad ? 1 : 0)
