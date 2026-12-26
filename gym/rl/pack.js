'use strict';
// Packs several networks of the same shape into one small binary file (16-bit weights) and back.
// Works in Node and in the browser, on anything with nn.js's {W, b} layout.
//   GymPack.pack([net, net, ...]) → Uint8Array      GymPack.unpack(buffer, () => new blank network) → [net, ...]
(function (root) {
  const parts = net => net.W.flatMap((w, l) => [w, net.b[l]]);
  function pack(nets) {
    const size = nets.reduce((n, net) => n + parts(net).reduce((m, a) => m + 4 + a.length * 2, 0), 0), view = new DataView(new ArrayBuffer(4 + size));
    let o = 4; view.setUint32(0, nets.length, true);
    for (const net of nets) for (const a of parts(net)) {
      let top = 1e-9; for (const v of a) top = Math.max(top, Math.abs(v));
      view.setFloat32(o, top, true); o += 4;
      for (const v of a) { view.setInt16(o, Math.round(v / top * 32767), true); o += 2; }
    }
    return new Uint8Array(view.buffer);
  }
  function unpack(buffer, blank) {
    const view = new DataView(buffer), nets = []; let o = 4;
    for (let i = view.getUint32(0, true); i--;) {
      const net = blank();
      for (const a of parts(net)) { const top = view.getFloat32(o, true); o += 4; for (let k = 0; k < a.length; k++, o += 2) a[k] = view.getInt16(o, true) / 32767 * top; }
      nets.push(net);
    }
    return nets;
  }
  const api = {pack, unpack};
  if (typeof module === 'object' && module.exports) module.exports = api; else root.GymPack = api;
})(this);
