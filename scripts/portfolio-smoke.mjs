import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8765/';
const browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? {width: 390, height: 844} : {width: 1440, height: 900},
      isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce'
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    // Reproduce a failed external stylesheet/script delivery.
    await page.route(/\/assets\/.*\.(?:css|js)(?:\?.*)?$/, route => route.abort());
    await page.goto(base, {waitUntil: 'domcontentloaded'});
    const styling = await page.evaluate(() => ({
      inline: !!document.getElementById('portfolio-css')?.sheet,
      margin: getComputedStyle(document.body).margin,
      font: getComputedStyle(document.documentElement).fontFamily,
      overflow: document.documentElement.scrollWidth <= innerWidth + 1
    }));
    assert(styling.inline && styling.margin === '0px' && styling.font.includes('DM'), JSON.stringify(styling));
    assert(styling.overflow, 'Horizontal overflow');
    if (mobile) {
      await page.locator('#menu').click();
      assert.equal(await page.locator('#menu').getAttribute('aria-expanded'), 'true');
      await page.locator('#menu').click();
    }
    // Exercise every lazy image and verify it actually decodes, including publication figures.
    const images = page.locator('img');
    for (let i = 0; i < await images.count(); i++) {
      const image = images.nth(i);
      const status = await image.evaluate(async el => {
        el.loading = 'eager';
        try { await el.decode(); return {ok: el.naturalWidth > 0, src: el.getAttribute('data-embedded-image') || el.getAttribute('src')}; }
        catch { return {ok: false, src: el.getAttribute('data-embedded-image') || el.getAttribute('src')}; }
      });
      assert(status.ok, 'Image failed to decode: ' + status.src);
    }
    const figure = page.locator('.figure');
    await figure.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('.figure').dataset.knotStatus === 'live');
    const canvas = figure.locator('canvas');
    await page.waitForTimeout(800);
    const before = await canvas.screenshot();
    const box = await canvas.boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    if (mobile) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x,y}]});
      await cdp.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[{x:x+60,y:y+20}]});
      await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
    } else {
      await page.mouse.move(x,y); await page.mouse.down();
      await page.mouse.move(x+60,y+20,{steps:8}); await page.mouse.up();
    }
    await page.waitForTimeout(200);
    assert(await figure.evaluate(e=>e.classList.contains('touched')), 'Drag did not reach renderer');
    assert(!(await canvas.screenshot()).equals(before), 'Knot did not change after drag');
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('Portfolio styling, mobile navigation and WebGL drag smoke checks passed.');
} finally { await browser.close(); }
