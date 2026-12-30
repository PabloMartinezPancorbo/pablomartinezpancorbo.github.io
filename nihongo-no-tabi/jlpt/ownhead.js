// The traveller's own anime head: what he chose, made into a shape by the head workshop, and kept on the device so it is made only once.
import { ready } from './kao.js?v=4'; import { TONE, DYE } from './gear.js?v=14';
const STORE = 'tabi-head', got = new Map(), MOST = 6; let shop = null;
export const workshop = () => shop ||= import('./vendor/heads.min.js?v=4').catch(e => { shop = null; throw e });
// with a hairdresser’s style (old) the workshop draws only the fringe and short hair beneath: ronin.js hangs the style on it
// skin always follows the body; hair follows the hairdresser's dye unless he picked another colour
export const colours = (f, look) => ({ skin: TONE[look.skin] || TONE.hada3, ...f.dye !== false && { hair: DYE[look.dye] || DYE.kuro } });
const sum = t => { let h = 2166136261, g = 5381; for (let i = 0; i < t.length; i++) { h = Math.imul(h ^ t.charCodeAt(i), 16777619); g = Math.imul(g, 33) + t.charCodeAt(i) | 0 } return (h >>> 0).toString(36) + (g >>> 0).toString(36) };
export const recipe = (W, f, look) => { const c = colours(f, look), r = { ...W.full(f.r), ...c }; if (c.hair) r.tip = W.shade(c.hair, .12); if (f.old) r.back = 'Buzz'; return r };
async function make(f, look, key) {
  const url = new URL(`own/${key}`, import.meta.url).href; let c = null; try { c = await caches.open(STORE); const r = await c.match(url); if (r) return ready(await r.arrayBuffer()) } catch { }
  const W = await workshop(), file = await W.pack(W.small(recipe(W, f, look), { mood: f.mood || 'Neutral', detail: .4, size: 1024 }), { side: true });
  try { if (c) { await c.put(url, new Response(file)); const l = await c.keys(); for (const k of l.slice(0, Math.max(0, l.length - 12))) await c.delete(k) } } catch { } return ready(file.buffer)
}
export function own(f, look) { const key = sum(JSON.stringify([8, f.r, f.mood || '', !!f.old, colours(f, look)])); let e = got.get(key); if (e) { got.delete(key); got.set(key, e); return e } e = { h: null }; e.p = make(f, look, key).then(h => e.h = h, () => { got.delete(key); return null }); got.set(key, e); if (got.size > MOST) got.delete(got.keys().next().value); return e }
