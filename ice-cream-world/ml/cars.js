// The three helpers of Madrid Libre's cars.js that the electric cars need.
import * as T from 'three';
export const tint = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const k = new T.Color(c), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = k.r; a[i + 1] = k.g; a[i + 2] = k.b } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g };
export const box = (w, h, d, x, y, z, rx = 0, ry = 0) => new T.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).translate(x, y, z);
export const nouv = g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g };
