# Packs Español Visual's monuments (and, with the word rooms or stops, only those) into espanol-visual/3d/*.bin. Needs Playwright and Chrome.
# Set THREE_DIR to a checkout of three.js r170 to work without reaching the CDN.
import asyncio, base64, gzip, mimetypes, os, pathlib, sys
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; THREE = os.environ.get('THREE_DIR'); CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/'
PAGE = '<script type="importmap">{"imports":{"three":"%sbuild/three.module.js","three/addons/":"%sexamples/jsm/"}}</script>' % (CDN, CDN)
async def route(r):
    u = r.request.url.split('?')[0]
    if u == 'http://bake.test/tools/': return await r.fulfill(body=PAGE, content_type='text/html')
    f = ROOT / u.split('bake.test/')[1] if 'bake.test/' in u else pathlib.Path(THREE) / u[len(CDN):] if THREE and u.startswith(CDN) else None
    if not f: return await r.continue_()
    if not f.is_file(): return await r.fulfill(status=404, body='')
    await r.fulfill(body=f.read_bytes(), content_type='text/javascript' if f.suffix == '.js' else mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome'); pg = await b.new_page(); await pg.route('**/*', route); pg.on('pageerror', lambda e: print('error', e)); pg.on('console', lambda m: print(m.text) if m.text.startswith('notes') or m.type == 'error' else None)
        await pg.goto('http://bake.test/tools/')
        out = await pg.evaluate("import('/tools/espanol_monuments.js').then(m => m.bake(%s))" % ("'rooms'" if 'rooms' in sys.argv else '1' if 'stops' in sys.argv else ''))
        for k, x in out.items():
            z = gzip.compress(base64.b64decode(x['b64']), 9, mtime=0); (ROOT / f'espanol-visual/3d/{k}.bin').write_bytes(z); print(k, x['verts'], 'points', x['parts'], 'parts', len(z) // 1024, 'KB')
        await b.close()
if __name__ == '__main__': asyncio.run(main())
