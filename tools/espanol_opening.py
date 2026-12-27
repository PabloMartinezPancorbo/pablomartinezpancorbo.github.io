# Films Español Visual's opening into espanol-visual/3d/opening*.mp4 and .webp. Needs Playwright, Chrome and ffmpeg.
# "still" renders one frame to /tmp instead. THREE_DIR: see espanol_bake.py.
import asyncio, base64, io, pathlib, shutil, subprocess, sys, tempfile
from playwright.async_api import async_playwright
from PIL import Image
sys.path.insert(0, str(pathlib.Path(__file__).parent)); from espanol_bake import route, ROOT
SHOTS = {'opening': (720, 1280), 'opening-wide': (1280, 720)}; FPS = 30
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for name, (w, h) in SHOTS.items():
            pg = await b.new_page(); await pg.route('**/*', route); pg.on('pageerror', lambda e: print('error', e)); await pg.goto('http://bake.test/tools/')
            D = await pg.evaluate(f"import('/tools/espanol_opening.js').then(async m => {{ window.O = await m.open({w}, {h}); return O.D }})"); n = round(D * FPS); shot = lambda t: pg.evaluate('t => O.frame(t)', t)
            if 'still' in sys.argv:
                pathlib.Path(f'/tmp/{name}.jpg').write_bytes(base64.b64decode(await shot(.12))); print(name, D, n); await pg.close(); continue
            d = pathlib.Path(tempfile.mkdtemp())
            for i in range(n): (d / f'{i:04}.jpg').write_bytes(base64.b64decode(await shot(i / n)))
            out = ROOT / f'espanol-visual/3d/{name}'; Image.open(d / '0000.jpg').save(f'{out}.webp', quality=72, method=6)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(n / D), '-i', str(d / '%04d.jpg'), '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', f'{out}.mp4'], check=True); shutil.rmtree(d); print(name, n, 'frames', [pathlib.Path(f'{out}.{x}').stat().st_size // 1024 for x in ('mp4', 'webp')], 'KB'); await pg.close()
        await b.close()
asyncio.run(main())
