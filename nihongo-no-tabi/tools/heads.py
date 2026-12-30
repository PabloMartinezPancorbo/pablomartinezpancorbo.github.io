"""Anime heads for the people of the game. Every new person gets one from the head workshop (jlpt/vendor/heads.min.js).
python3 tools/heads.py          makes the heads that are missing, removes those nobody wears, and updates jlpt/faces.json
python3 tools/heads.py look     draws the missing ones to heads-look.png without saving them (look all: everybody)
python3 tools/heads.py sheet    draws the pictures of the dressing room again (after the workshop file has changed)
Needs: pip install playwright && playwright install chromium"""
import base64, functools, hashlib, http.server, json, pathlib, sys, threading
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; J = R / 'jlpt'; LIST = J / 'faces.json'; do = sys.argv[1] if len(sys.argv) > 1 else ''
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
web = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(R))); threading.Thread(target=web.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); g = b.new_page(); g.on('pageerror', lambda e: print('ERROR', e)); g.goto(f'http://127.0.0.1:{web.server_port}/tools/heads/index.html'); g.wait_for_function('window.ready', timeout=60000)
    if do == 'sheet':
        n, d = g.evaluate('sheet(128, 12)'); (J / 'heads.webp').write_bytes(base64.b64decode(d)); print(n, 'pictures')
    else:
        want = g.evaluate('keys()'); have = json.loads(LIST.read_text()); new = [k for k in want if k not in have or not (J / 'faces' / (k + '.bin')).exists()]
        if do == 'look':
            todo = want if 'all' in sys.argv else new
            if todo: (R / 'heads-look.png').write_bytes(base64.b64decode(g.evaluate('look(%s)' % json.dumps(todo))))
            print(todo)
        else:
            for k in new: d = base64.b64decode(g.evaluate('bake(%s)' % json.dumps(k))); (J / 'faces' / (k + '.bin')).write_bytes(d); have[k] = hashlib.sha1(d).hexdigest()[:4]; print('made', k, len(d))
            for k in [k for k in have if k not in want]: del have[k]; (J / 'faces' / (k + '.bin')).unlink(missing_ok=True); print('removed', k)
            LIST.write_text(json.dumps(have, sort_keys=True, separators=(',', ':'))); print(len(have), 'heads')
    b.close()
