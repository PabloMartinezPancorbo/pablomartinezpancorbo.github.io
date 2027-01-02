// "Prohibido fumar" on the walls of every indoor place. The walls are found by looking: a sign goes only where there is a flat stretch of wall for all of it.
import * as T from 'three';
const OPEN = /^(heron|debod|mirador|isla|londres|nieve|playa|olas|partido|garden|lookout)$/;
let mat, geo;
function face() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const x = c.getContext('2d');
  x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, 256, 320);
  x.fillStyle = '#222'; x.fillRect(58, 112, 112, 22); x.fillStyle = '#d9822b'; x.fillRect(170, 112, 28, 22); // the cigarette
  x.strokeStyle = '#9a9a9a'; x.lineWidth = 7; x.beginPath(); x.moveTo(186, 100); x.bezierCurveTo(206, 80, 168, 72, 184, 52); x.stroke();
  x.strokeStyle = '#c8102e'; x.lineWidth = 20; x.beginPath(); x.arc(128, 118, 92, 0, 7); x.moveTo(63, 53); x.lineTo(193, 183); x.stroke();
  x.fillStyle = '#16181b'; x.textAlign = 'center'; x.font = '800 34px Arial'; x.fillText('PROHIBIDO', 128, 255); x.fillText('FUMAR', 128, 295);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function noSmoking(R, from) {
  const floor = Math.round((from.y || 0) / 3); if (OPEN.test(R.kind) || R.smoked?.has(floor)) return; (R.smoked ||= new Set()).add(floor); const put = [];
  mat ||= new T.MeshStandardMaterial({ map: face(), roughness: .6 }); geo ||= new T.PlaneGeometry(.32, .4);
  R.scene.updateMatrixWorld(true); const solid = []; R.scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.visible && !o.material.transparent) solid.push(o) });
  const ray = new T.Raycaster(), at = new T.Vector3(), dir = new T.Vector3(), n = new T.Vector3(), side = new T.Vector3(); ray.far = 24;
  const hit = (o, d) => { ray.set(o, d); return ray.intersectObjects(solid, false)[0] };
  const spots = [[from.x, from.z], [from.x * .5, from.z * .5], [0, 0]];
  for (const up of [2.25, 1.75]) for (const [sx, sz] of spots) for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) {
    if (put.length >= 2) return;
    at.set(sx, (from.y || 0) + up, sz); dir.set(Math.sin(a), 0, Math.cos(a)); const h = hit(at, dir); if (!h || h.distance < 1 || !h.face || h.object.isInstancedMesh) continue;
    n.copy(h.face.normal).transformDirection(h.object.matrixWorld); if (n.dot(dir) > 0) n.negate(); if (Math.abs(n.y) > .05) continue;
    const p = h.point.clone(); if (put.some(s => s.position.distanceTo(p) < 4)) continue;
    side.set(n.z, 0, -n.x);
    // the four corners and a margin round them must lie on the same wall, with nothing in front
    const flat = [[-.26, .3], [.26, .3], [-.26, -.3], [.26, -.3], [0, 0]].every(([u, v]) => { const o = p.clone().addScaledVector(side, u).addScaledVector(n, .6); o.y += v; const k = hit(o, n.clone().negate()); return k && Math.abs(k.distance - .6) < .025 });
    if (!flat) continue;
    const m = new T.Mesh(geo, mat); m.position.copy(p).addScaledVector(n, .012); m.rotation.y = Math.atan2(n.x, n.z); R.scene.add(m); put.push(m);
  }
}
