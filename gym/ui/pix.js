// Pixel-art renderer shared by the gym's games. Draw a sprite with ordinary canvas shapes and gradients at 4×,
// and get back crisp pixel art: averaged down, hard alpha edges, colour bands with ordered dithering, and a
// selective outline (each edge darkened from the colour beside it, as modern hand-pixelled art does).
//   const c = Pix.make(32, 32, (g, w, h) => { ...draw in sprite pixels... }, {levels: 18, dither: 0.7, outline: 'auto'});
(function (root) {
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  function hash(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  // smooth value noise, for sunlit patches, moss and stone variation
  function vnoise(x, y, scale, s = 0) {
    const fx = x / scale, fy = y / scale, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), d = hash(x0 + 1, y0 + 1, s);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  const bayer = (x, y) => BAYER[y & 3][x & 3] / 16 - 0.47;
  function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  function make(w, h, draw, {ss = 4, levels = 18, dither = 0.7, alphaCut = 0.5, outline = 'auto', ink = '#1a1226', inkMix = 0.55} = {}) {
    const big = document.createElement('canvas'); big.width = w * ss; big.height = h * ss;
    const bg = big.getContext('2d'); bg.scale(ss, ss); draw(bg, w, h);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(big, 0, 0, w, h);
    const im = g.getImageData(0, 0, w, h), d = im.data, step = 255 / (levels - 1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] < alphaCut * 255) { d[i + 3] = 0; continue; }
      d[i + 3] = 255;
      const t = bayer(x, y) * dither * step;
      for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, Math.round((d[i + k] + t) / step) * step));
    }
    if (outline) {
      const src = new Uint8ClampedArray(d), I = hex(ink);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4; if (src[i + 3]) continue;
        let n = 0, acc = [0, 0, 0];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
          const j = (Y * w + X) * 4; if (!src[j + 3]) continue;
          acc[0] += src[j]; acc[1] += src[j + 1]; acc[2] += src[j + 2]; n++;
        }
        if (!n) continue;
        const col = outline === 'ink' ? I : mix(acc.map(v => v / n * 0.35), I, inkMix);
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  // helpers for drawing: a radial-gradient blob lit from the top left
  function blob(g, x, y, r, light, base, dark, ry = r) {
    const gr = g.createRadialGradient(x - r * 0.35, y - ry * 0.4, r * 0.1, x, y, Math.max(r, ry) * 1.05);
    gr.addColorStop(0, light); gr.addColorStop(0.55, base); gr.addColorStop(1, dark);
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill();
  }
  function lin(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s)); return gr; }
  root.Pix = {make, hash, vnoise, bayer, hex, mix, blob, lin};
})(typeof self !== 'undefined' ? self : this);
