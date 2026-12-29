// The way into the public toilets (wc.js) and back to where you were. On its own, because the bars need it before the rooms exist.
const PI = Math.PI;
export const toWC = (G, text) => { const R = G.room, p = G.pl; G.enter('aseo', { keep: 1, big: /barajas|control|airhall|termi|airway|diquea/.test(R.kind) ? 1 : 0, back: [R.kind, R.o, { x: p.x, z: p.z, yaw: p.yaw + PI }], ...(text || {}) }) };
