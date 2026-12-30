"""The self-driving cars on real routes: every one must arrive, without running a red light, without touching a person, going round a car abandoned in its lane (two of them), and without standing still for a minute and a half.
    pip install playwright && playwright install chromium && python3 tools/drive_test.py [number of routes]
Set THREE_DIR to a copy of three@0.170.0 if the machine cannot reach the CDN."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ROUTES = [((-1000, -104), (-300, 60)), ((-880, 280), (70, 1190)), ((330, -90), (290, -600)), ((-1550, -430), (-1210, 560)),
          ((-650, 1150), (-1150, -60)), ((-650, 1150), (-1150, -60), 1), ((-880, 280), (70, 1190), 1), ((300, -3700), (320, -2400)), ((2500, 3500), (1800, 2900)), ((290, -650), (20, 20))]
GO = """async ([a, b, left]) => {
  const w = ms => new Promise(r => setTimeout(r, ms)), L = G.life; G.toHospital = () => {}; G.stars = 0;
  if (window.OLD) { G.getOff(); L.cars = L.cars.filter(c => c !== OLD); G.scene.remove(OLD.g) }
  await G.world.C.need(...a, 500); Object.assign(G.pl, G.space.foot(...a)); G.pl.y = G.world.gh(G.pl.x, G.pl.z);
  for (let i = 0; i < 60; i++) { G.step(.05, false); if (i % 10 == 0) await w(30) }
  const e = G.net.near(...a, 150).filter(q => q[0].L > 25)[0][0], q = G.net.at(e, 8, G.net.off(e, 0)), to = G.net.nearest(...b);
  L.cars = L.cars.filter(c => Math.hypot(c.x - q.x, c.z - q.z) > 9 || (G.scene.remove(c.g), 0));
  L.peds.forEach(o => { if (Math.hypot(o.x - q.x, o.z - q.z) < 6) o.x += 9 });
  const c = window.OLD = new G.Vehicle(G, 'cierzo', '#1d3557', q.x, q.z, Math.atan2(q.tx, q.tz)); c.keep = 1; c.bat = .8; L.cars.push(c);
  G.ride(c); G.step(.05, false); G.drv.buckle(true); G.step(.05, false); G.setGoal({ x: to.x, z: to.z }); G.pilot.engage(); if (!c.auto) return { err: 'it did not start' };
  if (left) { const rt = (c.route || []).filter(q => q.L > 60 && q !== c.e), q = rt[0], o = G.net.at(q, q.L * .6, G.net.off(q, 0)), k = new G.Vehicle(G, 'police', '#fff', o.x, o.z, Math.atan2(o.tx, o.tz)); k.keep = 1; L.cars.push(k); L.peds.forEach(w => { if (Math.hypot(w.x - o.x, w.z - o.z) < 5) w.x += 9 }) } /* a car abandoned in its lane */
  let red = 0, hurt = 0, still = 0, most = 0, t = 0, m = 0; const f = c.s.L / 2, old = G.hitPed; G.hitPed = () => { hurt++ };
  for (let i = 0; i < 24000 && c.auto; i++) {
    const x = c.x, z = c.z, E = c.e, near = E.li.map(l => [l, l.s - c.sE - f, G.world.lightState(l.l.g, G.now)]); G.step(.05, false); t += .05; c.bat = .8; G.food = G.pl.hp = 100; m += Math.hypot(c.x - x, c.z - z);
    for (const [l, d, s] of near) if (d > 0 && (c.e === E ? l.s - c.sE - f : -1) <= 0 && s == 0) red++;
    still = c.spd < .3 ? still + .05 : 0; most = Math.max(most, still); if (i % 40 == 0) await w(0)
  }
  G.hitPed = old; return { metres: m | 0, seconds: t | 0, 'metres from the goal': Math.hypot(c.x - to.x, c.z - to.z) | 0, red, hurt, 'longest stop': most | 0 } }"""


def main():
    H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
    sv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=sv.serve_forever, daemon=True).start()
    bad, three = 0, os.environ.get('THREE_DIR')
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': 400, 'height': 240})
        if three: pg.route('**/three@0.170.0/**', lambda r: r.fulfill(path=os.path.join(three, r.request.url.split('three@0.170.0/')[1]), content_type='text/javascript'))
        pg.add_init_script("localStorage.setItem('madrid-libre', JSON.stringify({ q: 'low', me: { g: 'm', hd: 'hero', skin: '', hair: '', gl: '', x: [], fat: 0, mus: 0, h: 1.8 } })); window.requestAnimationFrame = () => 0")
        pg.goto(f'http://127.0.0.1:{sv.server_port}/index.html'); pg.wait_for_function('window.G && (G.ready || G.err)', timeout=180000, polling=500)
        pg.evaluate("() => { G.film.play = (a, b) => { document.getElementById('poster')?.remove(); document.getElementById('title').hidden = true; a(); b() }; G.teach.start = () => 0; G.play() }")
        pg.wait_for_timeout(1500)
        for r in ROUTES[:int(sys.argv[1]) if len(sys.argv) > 1 else 99]:
            o = pg.evaluate(GO, r); ok = not o.get('err') and o['metres from the goal'] < 15 and not o['red'] and not o['hurt'] and o['longest stop'] < 90; bad += not ok; print('ok  ' if ok else 'FAIL', r, o)
        b.close()
    print('all right' if not bad else f'{bad} wrong'); sys.exit(bool(bad))


main()
