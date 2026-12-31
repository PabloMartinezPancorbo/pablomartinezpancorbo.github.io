"""Plays the game by itself and fails if anything breaks: walking into things all over the city, every interior, every shift of every career, every vehicle, the robots, saving, and how much each place asks of a phone.
    pip install playwright && playwright install chromium && python3 tools/play_test.py [opening solid walk rooms careers rides crowds robots save load]
Set THREE_DIR to a copy of three@0.170.0 (and MUJOCO_DIR to one of @mujoco/mujoco@4.2.0) if the machine cannot reach the CDN."""
import functools, http.server, os, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
BASE = """window.T_ = (() => { const w = ms => new Promise(r => setTimeout(r, ms)), bad = [], P = G.pl; G.toHospital = () => {}; G.crime = () => {}; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const run = async (s, dt = .04) => { for (let i = 0; i < s / dt; i++) { P.hp = G.food = 100; G.stars = 0; G.step(dt, false); if (i % 40 == 39) await w(0) } }, ok = () => [P.x, P.y, P.z, P.v].every(Number.isFinite);
  const go = async (x, z) => { if (G.pl.car) G.getOff(); await G.world.C.need(x, z, 300); Object.assign(P, G.space.foot(x, z)); P.y = G.world.gh(P.x, P.z); P.v = P.vy = 0; await run(.4); await w(60) };
  const until = async (f, ms = 25000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) return false; await w(60); G.step(.016, false) } return true };
  const inside = async (k, o) => { let in_ = 0; for (let i = 0; i < 3 && !in_; i++) { /* it may still be walking out of the last place by itself */ G.enter(k, o); in_ = await until(() => G.room && !G.going, 9000) } if (!in_) return 'did not open'; try { await Promise.race([G.room.ready, w(20000)]) } catch (e) { return String(e) } await w(900); await run(1.2); const R = G.room; if (!R) return 'closed by itself'; if (!R.title) bad.push(k + ' has no name'); const [a, b, c, d] = R.lim; for (let i = 0; i < 24; i++) { G.auto = { x: rnd() * 2 - 1, y: rnd() * 2 - 1 }; P.yaw = G.view.yaw = rnd() * 6.3; await run(.5); if (!ok()) return 'position lost'; if (G.room !== R) return ''; if (P.x < a - 1 || P.x > c + 1 || P.z < b - 1 || P.z > d + 1) return 'went through a wall at ' + [P.x, P.z].map(v => v.toFixed(1)) } G.auto = null; return '' }, out = async () => { for (let i = 0; i < 4 && G.room; i++) { G.auto = null; G.street.close(); const R = G.room; G.leave(); await until(() => G.room !== R, 9000); await w(700) } await run(.3); return G.room ? 'could not leave' : ok() ? '' : 'position lost on the way out' };
  return { w, bad, run, ok, go, until, inside, out, rnd, P } })();"""
SOLID = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'solid.js'), encoding='utf-8').read()
TESTS = {
    'opening': """const { run, P, bad } = T_, el = id => document.getElementById(id),
      pick = i => el('opts').children[i].click(),
      here = () => { const g = G.goal; P.x = g.x; P.z = g.z; P.y = G.world.gh(P.x, P.z); G.step(.04, false) },
      saved = () => JSON.parse(localStorage.getItem('madrid-libre'));
      await run(.4);
      if (G.from.at?.n !== 'Puerta del Sol') bad.push('unexpected first spawn');
      el('jobs').click(); pick(2);
      if (G.hasJob()) bad.push('free roam started a job');
      el('jobs').click(); pick(0);
      if (!G.hasJob() || el('delivery').hidden) bad.push('no instructions');
      const { firstWalk } = await import('./js/first-walk.js');
      const path = firstWalk(0, P.x, P.z);
      if (!path) bad.push('no walking route from Sol');
      for (let i = 1; i < (path?.length || 0); i++) {
        const [x,z] = path[i-1], dx = path[i][0]-x, dz = path[i][1]-z;
        const steps = Math.ceil(Math.hypot(dx,dz)*3);
        for (let k = 0; k <= steps; k++) {
          const a = x+dx*k/steps, b = z+dz*k/steps, q = {x:a,z:b};
          G.world.collide(q,.34,G.world.gh(a,b)+.55);
          if (Math.hypot(q.x-a,q.z-b) > .05) { bad.push('obstacle on segment '+i); break }
        }
      }
      G.setGoal({x: P.x, z: P.z}); await run(.5);
      if (G.store.get().firstDelivery !== 1) bad.push('a different goal counted as pickup');
      el('delivery').click(); pick(1);
      if (G.hasJob() || saved().firstDelivery) bad.push('cancel did not clear the checkpoint');
      el('jobs').click(); pick(0);
      here(); await run(.5);
      if (saved().firstDelivery !== 2 || !el('timer').hidden) bad.push('pickup not saved or timed');
      const balance = G.money, count = G.found.size;
      here(); await run(.5);
      if (G.job !== 1 || G.hasJob() || saved().firstDelivery || G.money !== balance + 120 + 50 * (G.found.size - count))
        bad.push('wrong payout or final checkpoint');
      el('jobs').click(); pick(0); pick(0); el('jobs').click();
      if (!G.career.on || G.career.id !== 'robot' || !G.goal) bad.push('lab handoff failed');
      G.career.stop(); G.career.set(null); el('jobs').click(); pick(1);
      here(); await run(.3);
      if (el('timer').hidden) bad.push('later timed job has no clock');
      G.career.set('robot'); await run(.3);
      if (!el('timer').hidden) bad.push('abandoned timer still ticking');
      return [bad, 'free roam, route, cancel, checkpoint, payout, lab and clock']""",
    'solid': SOLID + """;const { go, run } = T_, bad = []; let n = 0; for (const [name, x, z] of [['Plaza Mayor', -1180, 390], ['Callao', -1000, -180], ['Moncloa', -2150, -1760], ['Princesa', -2080, -1640], ['Chamberí', -800, -1500], ['Hortaleza', 4400, -6120], ['Lavapiés', -670, 1160], ['Salamanca', 900, -900], ['Usera', -1100, 3600], ['Tetuán', -430, -4570], ['Vallecas', 2500, 3500], ['Castilla', 335, -5230]]) { await go(x, z); await run(1); const o = await AUD(x, z, 35), c = +o[0].split(' ')[1]; n += c || 0; if (!c) bad.push(name + ': ' + o[0]); for (const l of o) if (/^BREACH|^float .*d(99|0[.][5-9])/.test(l)) bad.push(name + ': ' + l) } return [bad, n + ' half metres walked, 12 places']""",
    'walk': """const { P, run, go, ok, rnd } = T_, bad = [], W = G.world; const { PLACES } = await import('./js/landmarks.js'), L = PLACES.filter(p => p.x != null); let n = 0, m = 0; for (let i = 0; i < L.length; i += 2) { const p = L[i]; await go(p.x + rnd() * 30 - 15, p.z + rnd() * 30 - 15); let x = P.x, z = P.z; for (let k = 0; k < 14; k++) { G.view.yaw = P.yaw = rnd() * 6.3; G.auto = { x: 0 }; if (k % 3 == 1) G.leap.press?.(); await run(1.3); if (G.room) break; if (!ok()) { bad.push(p.n + ': position lost'); break } const g = W.gh(P.x, P.z); if (P.y < g - 1.6 && !W.deep.floor(P.x, P.z, P.y + 1)) bad.push(p.n + ': under the ground, ' + (g - P.y).toFixed(1) + ' m at ' + [P.x, P.z].map(v => v.toFixed(0))); const d = Math.hypot(P.x - x, P.z - z); m += d; if (d > 40) bad.push(p.n + ': jumped ' + d.toFixed(0) + ' m'); x = P.x; z = P.z } G.auto = null; if (G.room) await T_.out(); n++ } return [bad, n + ' places, ' + (m | 0) + ' m walked']""",
    'rooms': """const { inside, out, go, run } = T_, bad = []; const { SHOPS } = await import('./js/shops.js'); let n = 0; const seen = new Set(); await go(-1000, -85); const D = G.world.shopsNear(-1000, -85, 1500).filter(s => s.t < 41 && s.d > 5 && !seen.has(SHOPS[s.t][5]) && seen.add(SHOPS[s.t][5])); for (const s of D) { const e = await inside('store', { t: s.t, seed: s.x + s.z | 0, door: s }) || await out(); if (e) bad.push(SHOPS[s.t][0] + ': ' + e); n++ } return [[...bad, ...T_.bad], n + ' shops']""",
    'places': """const { inside, out, go, run } = T_, bad = []; let n = 0; await go(-1000, -85); for (const [name, kind] of G.doorsAll()) { const d = G.doorOf(name); if (!d) { bad.push(name + ': no door'); continue } const e = await inside(kind, { door: d, title: d.o?.title }) || await out(); if (e) bad.push(name + ': ' + e); n++ } return [[...bad, ...T_.bad], n + ' interiors']""",
    'careers': """const { run, go, P } = T_, bad = [], C = G.careers; const { CAREERS } = await import('./js/careers.js'); let n = 0, k = 0; await go(-1000, -85); for (const c of CAREERS) { C.set(c.id); for (const [set, own] of [[c.q, 0], [c.sp || [], 1]]) for (let i = 0; i < set.length; i++) { C.lv[c.id] = own ? 3 : i; C.up[c.id] = { p: own ? i : null, x: [0, 0], c: 0 }; C.begin(own); n++; let s = 0; while (C.on && s++ < 14) { try { await run(.25); if (!C.text()) bad.push(set[i][0] + ': step ' + s + ' has no text'); for (const o of C.extra(P) || []) if (!o.t) bad.push(set[i][0] + ': button without a name'); C.T = 0; if (C.on) C.next(); k++ } catch (e) { bad.push(set[i][0] + ': step ' + s + ' ' + e.message); C.stop(); break } } if (C.on) { bad.push(set[i][0] + ': never ends'); C.stop() } G.street.close(); if (P.car) G.getOff(); G.path.fork = G.path.ask = 0; if (n % 6 == 0) await go(-1000, -85) } } C.set(null); return [bad, n + ' shifts, ' + k + ' steps']""",
    'doors': """const { go, run, P, until, w } = T_, bad = [], K = G.links; let n = 0; const walk = async (yaw, s, stop) => { const R = G.room; for (let i = 0; i < s * 5 && !stop?.(); i++) { G.auto = { x: 0 }; G.view.yaw = yaw(); await run(.2); if (G.room !== R) break } G.auto = null; return G.room !== R }, open = async f => { for (let i = 0; i < 30; i++) { await run(.4); await w(300); const l = f(); if (l && K.other(l)) return l } return null }, face = l => () => l.a + Math.PI;
      await go(-520, 142); const S = G.world.shopsNear(-520, 142, 220).filter(s => s.t < 40).slice(0, 3); for (const s of S) { const L = Math.hypot(s.nx, s.nz); P.x = s.x + s.nx / L * 4; P.z = s.z + s.nz / L * 4; P.y = G.world.gh(P.x, P.z); const l = await open(() => K.gate); if (!l) { bad.push('a shop did not open'); continue } P.x = l.x + Math.sin(l.a) * 3; P.z = l.z + Math.cos(l.a) * 3; if (!await walk(face(l), 6)) { bad.push('could not walk into a shop'); continue } const q = G.room.links[0]; if (!await walk(() => q.a + Math.PI, 5)) bad.push('could not walk out of a shop'); n++ }
      { const s = G.metro.find(s => s.n == 'Sevilla'), y = () => s.a + Math.PI; P.x = s.x + Math.sin(s.a) * 3.4; P.z = s.z + Math.cos(s.a) * 3.4; P.y = G.world.gh(P.x, P.z); if (!await open(() => K.street.find(l => l.pit))) bad.push('the metro stair did not open'); else if (!await walk(y, 9) || G.room.kind != 'hall') bad.push('could not walk down to the ticket hall'); else { n++; const l = G.room.links.find(l => /^l/.test(l.id)); P.x = l.x; P.z = -7.6; if (!await open(() => l) || !await walk(face(l), 9) || G.room.kind != 'platform') bad.push('could not walk down to the platform'); else { n++; const u = G.room.links[0]; if (!await walk(face(u), 5) || G.room.kind != 'hall') bad.push('could not walk back up from the platform'); n++ } } G.leave(); await until(() => !G.room, 9000); await w(900) }
      const d = G.doorOf('Aeropuerto T1'); for (const [k, at, id, to] of [['termi', 'desk', 'secu', 'control'], ['termi', 'desk', 'way', 'airway'], ['airway', 't1', 'metro', 'airhall'], ['barajas', 'burger', 'out', 'termi'], ['barajas', 'burger', 'toa', 'diquea'], ['barajas', 'stairs', 'down', 'busgate'], ['diquea', 'gates', 'down1', 'busgate']]) { for (let t = 0; t < 20 && G.room?.kind != k; t++) { G.enter(k, { keep: 1, at, door: d }); await w(1800) } await w(900); const l = G.room.links.find(l => l.id == id), f = l.from, S = Math.sin(l.a), C = Math.cos(l.a), back = id.startsWith('down') ? 9.6 : 3; Object.assign(P, { x: l.x + S * back + (id.startsWith('down') ? C * -.8 : 0), z: l.z + C * back - (id.startsWith('down') ? S * -.8 : 0) }); P.y = id.startsWith('down') ? 0 : l.y; if (!await open(() => l)) { bad.push(k + ' ' + id + ': nothing behind it'); continue } if (!await walk(face(l), 9) || G.room.kind != to) bad.push(k + ' ' + id + ': could not walk through, still at ' + [G.room?.kind, P.x.toFixed(1), P.y.toFixed(1), P.z.toFixed(1)]); n++ } return [[...bad, ...T_.bad], n + ' openings']""",
    'rides': """const { run, go, ok, P, rnd } = T_, bad = []; let n = 0; for (const t of Object.keys(G.garage.types)) { await go(-300, 60); const r = G.net.nearest(-300, 60), q = G.space.spot(r.x, r.z, G.garage.types[t].s), v = new G.Vehicle(G, t, '#1d3557', q.x, q.z, q.yaw); v.keep = 1; v.bat = .9; G.life.cars.push(v); try { G.ride(v); await run(.3); G.drv.buckle?.(true); if (P.car !== v) { bad.push(t + ': could not get in'); continue } for (let i = 0; i < 7; i++) { G.auto = { x: rnd() * 1.4 - .7, thr: 1, f: 1, u: i < 3 ? 1 : 0 }; await run(1); if (![v.x, v.z, v.yaw, v.v].every(Number.isFinite)) { bad.push(t + ': position lost'); break } } G.auto = null } catch (e) { bad.push(t + ': ' + e.message) } G.auto = null; if (P.car) { v.v = v.vx = v.vz = 0; if (v.s.fly) v.y = G.world.gh(v.x, v.z); try { G.getOff() } catch (e) { bad.push(t + ' getting off: ' + e.message) } } await run(.3); if (!ok()) bad.push(t + ': lost after getting off'); G.life.cars = G.life.cars.filter(c => c !== v || (G.scene.remove(v.g), 0)); n++ } return [bad, n + ' kinds of vehicle']""",
    'robots': """const { run, go, ok, P, until } = T_, bad = []; await go(-1000, -85); await G.bot.be(0, 'rover'); await run(1); if (G.bot.kind != 'rover') bad.push('delivery robot: did not start'); G.auto = { x: 0 }; await run(4); G.auto = null; G.bot.off(); await run(.5); await G.bot.be(); if (!G.bot.on) return [['G1: did not start'], '']; for (const m of ['wave', 'getdown', 'crawlup', 'spinkick', 'knock', 'rise']) { G.bot.show(m); await run(1); if (!G.bot.bot.one && !G.bot.bot.low) bad.push('G1 ' + m + ': did not play'); await run(9) } G.bot.drive(1); let road = 0; for (let i = 0; i < 40; i++) { await run(1); if (G.world.road(P.x, P.z) && !G.bot.o?.zc) road++ } if (road > 4) bad.push('G1 walked on the road for ' + road + ' s'); G.bot.off(); await run(.5); if (!G.hero.g.visible || !ok()) bad.push('G1: you did not come back'); return [bad, 'G1 and delivery robot']""",
    'crowds': """const { go, run, P } = T_, bad = [], F = G.flock, W = G.world; const s = G.buses.used.slice().sort((a, b) => Math.hypot(a.x + 300, a.z - 60) - Math.hypot(b.x + 300, b.z - 60))[0]; await go(s.x - Math.cos(s.a) * 5, s.z + Math.sin(s.a) * 5); G.setTime(11); let q, n = 0, on = 0; for (let i = 0; i < 90; i++) { await run(1); q = F.Q.find(q => q.stop === s); n = Math.max(n, q?.L.length || 0) } if (!n) bad.push('nobody waited for the bus'); G.buses.call(s, s.lines[0]); for (let i = 0; i < 2400 && !on; i++) { await run(.04); if (q?.go) on = 1 } if (n && !on) bad.push('nobody got on the bus');
      await go(-1000, -85); await run(20); if (!G.life.peds.length) bad.push('the street is empty'); let into = 0, run_ = 0; { const o = G.life.peds.slice().sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; if (o) F.alarm(o.x + 2, o.z + 2, 'shot') } for (const o of G.life.peds) o.wr_ = W.road(o.x, o.z); for (let i = 0; i < 150; i++) { await run(.04); for (const o of G.life.peds) { const r = W.road(o.x, o.z); if (o.fear > 0) { run_++; if (r && o.wr_ === false && !o.zc) into++ } o.wr_ = r } } if (into > 2) bad.push(into + ' ran into the road'); let close = 0, all = 0; await go(-300, 60); for (let i = 0; i < 600; i++) { await run(.04); const L = G.life.peds.filter(o => !o.down && !o.lead); for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const d = Math.hypot(L[a].x - L[b].x, L[a].z - L[b].z); if (d < 1.2) { all++; if (d < .3) close++ } } } if (close > 40) bad.push('people walk through each other: ' + close); if (G.life.peds.some(o => ![o.x, o.z, o.yaw].every(Number.isFinite))) bad.push('somebody is nowhere'); return [bad, n + ' in the queue, ' + run_ + ' steps running away, ' + close + ' overlaps in ' + all + ' meetings of ' + G.life.peds.length + (G.room ? ' (indoors?)' : '') + (G.run ? '' : ' (stopped?)')]""",
    'save': """const { go, run, P } = T_, bad = []; await go(-600, 200); G.money = 1234; G.eco.save?.(); G.persist(); G.store.flush(); const s = JSON.parse(localStorage.getItem('madrid-libre')); if (!s.p || Math.hypot(s.p[0] - P.x, s.p[1] - P.z) > 3) bad.push('the place was not saved'); if (JSON.stringify(s).includes('NaN') || JSON.stringify(s).length > 4e5) bad.push('the saved game is too big: ' + JSON.stringify(s).length); return [bad, (JSON.stringify(s).length / 1024).toFixed(0) + ' kB']""",
    'load': """const { go, run } = T_, bad = [], R = G.ren, out = [], a = R.info.render; G.setTime(13); for (const [n, x, z, max] of [['Puerta del Sol', -884, 268, 2.5], ['Gran Vía', -1000, -85, 2.3], ['Cibeles', 0, 20, 2.6], ['Moncloa', -2230, -1690, 3.2], ['Vallecas', 2500, 3500, 2.3], ['Castilla', 330, -5230, 2.7]]) { await go(x, z); await run(3); let t = 0, c = 0; for (let i = 0; i < 4; i++) { G.turn(1.57); G.step(.016); G.step(.016, false); G.fr |= 1; G.step(.016); t = Math.max(t, a.triangles / 1e6); c = Math.max(c, a.calls) } out.push(n + ' ' + t.toFixed(2) + 'M/' + c); if (t > max) bad.push(n + ': ' + t.toFixed(2) + ' million triangles, more than ' + max) } return [bad, out.join(', ')]""",
}


def main():
    H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT); http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
    sv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); sv.handle_error = lambda *a: None; threading.Thread(target=sv.serve_forever, daemon=True).start()
    three, mj, wrong, seen = os.environ.get('THREE_DIR'), os.environ.get('MUJOCO_DIR'), 0, []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for name in [a for a in sys.argv[1:] if a in TESTS] or TESTS: # a clean page for each, so that one failure does not hide another
            t, pg = time.time(), b.new_page(viewport={'width': 480, 'height': 270}); pg.set_default_timeout(0)
            if three: pg.route('**/three@0.170.0/**', lambda r: r.fulfill(path=os.path.join(three, r.request.url.split('three@0.170.0/')[1]), content_type='text/javascript'))
            if mj: pg.route('**/@mujoco/mujoco@**', lambda r: r.fulfill(path=os.path.join(mj, r.request.url.split('/')[-1]), content_type='application/wasm' if r.request.url.endswith('wasm') else 'text/javascript'))
            err = []; pg.on('pageerror', lambda e: err.append(str(e)[:200])); pg.on('console', lambda m: err.append(m.text[:200]) if m.type == 'error' and 'Failed to load resource' not in m.text and 'net::' not in m.text else None)
            pg.add_init_script("localStorage.getItem('madrid-libre') || localStorage.setItem('madrid-libre', JSON.stringify({ q: 'low', me: { g: 'm', hd: 'hero', skin: '', hair: '', gl: '', x: [], fat: 0, mus: 0, h: 1.8 } })); window.requestAnimationFrame = () => 0")
            pg.goto(f'http://127.0.0.1:{sv.server_port}/index.html'); pg.wait_for_function('window.G && (G.ready || G.err)', timeout=240000, polling=500)
            try:
                pg.evaluate("() => { G.film.play = (a, b) => { document.getElementById('poster')?.remove(); document.getElementById('title').hidden = true; a(); b() }; G.teach.start = () => 0; return G.play() }"); pg.wait_for_timeout(1200); pg.evaluate('() => {' + BASE + '}')
                bad, what = pg.evaluate('async () => {' + TESTS[name] + '}')
            except Exception as e: bad, what = [str(e)[:400]], ''
            bad += sorted(set(err)); wrong += len(bad); print('ok  ' if not bad else 'FAIL', name, '-', what, f'({time.time() - t:.0f} s)', flush=True)
            for x in bad[:25]: print('      ', x, flush=True)
            pg.close()
        b.close()
    print('all right' if not wrong else f'{wrong} wrong'); os._exit(bool(wrong))


main()
