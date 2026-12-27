// The flag of the European Union: twelve gold stars in a circle on blue. On a pole, or on a wall screen with a title.
import * as T from 'three';
const stars = (q, X0, Y0, R, r) => { q.fillStyle = '#ffcc00'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, X = X0 + Math.sin(a) * R, Y = Y0 - Math.cos(a) * R; q.beginPath(); for (let k = 0; k < 10; k++) { const b = k * Math.PI / 5 - Math.PI / 2, d = k % 2 ? r * .4 : r; q[k ? 'lineTo' : 'moveTo'](X + Math.cos(b) * d, Y + Math.sin(b) * d) } q.fill() } };
const cloth = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.fillStyle = '#003399'; q.fillRect(0, 0, w, h); draw(q); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t };
export function flag(x, z, h = 2.6) {
  const t = cloth(384, 256, q => stars(q, 192, 128, 84, 15)), g = new T.Group(), W = h * .46, pole = new T.Mesh(new T.CylinderGeometry(.02, .025, h, 10), new T.MeshStandardMaterial({ color: '#c9a24a', metalness: .7, roughness: .3 })), geo = new T.PlaneGeometry(W, W / 1.5, 14, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / W * 9) * .035 * h / 2.6); geo.computeVertexNormals(); const f = new T.Mesh(geo, new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: .8 })); pole.position.y = h / 2; f.position.set(W / 2, h - W / 3, 0); f.castShadow = pole.castShadow = true; g.add(pole, f); g.position.set(x, 0, z); return g;
}
export function panel(x, y, z, w, h, title, sub) {
  const t = cloth(1024, Math.round(1024 * h / w), q => { const H = q.canvas.height; stars(q, 250, H / 2, H * .3, H * .055); q.fillStyle = '#fff'; q.textBaseline = 'middle'; q.font = '800 78px system-ui, sans-serif'; q.fillText(title, 470, H * .44, 520); q.font = '500 44px system-ui, sans-serif'; q.fillStyle = '#ffdf6b'; q.fillText(sub, 470, H * .6, 520) }), m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); return m;
}
