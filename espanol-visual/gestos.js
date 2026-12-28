// Arms that do something: after the usual animation, each arm is turned to point where it should. Directions are the person's own (x to their left, z ahead).
import * as T from 'three';
const Q = new T.Quaternion(), R = new T.Quaternion(), W = new T.Quaternion(), A = new T.Vector3(), B = new T.Vector3(), D = new T.Vector3(), memo = new WeakMap();
const turn = (b, kid, dir, k) => { b.updateWorldMatrix(true, false); kid.updateWorldMatrix(false, false); A.setFromMatrixPosition(b.matrixWorld); B.setFromMatrixPosition(kid.matrixWorld).sub(A).normalize(); D.set(...dir).normalize().applyQuaternion(W); Q.setFromUnitVectors(B, D); if (k < 1) Q.slerp(R.identity(), 1 - k); b.getWorldQuaternion(R).premultiply(Q); b.parent.getWorldQuaternion(Q); b.quaternion.copy(Q.invert().multiply(R)); b.updateMatrixWorld(true) };
export function brazos(p, { R: r, Rf, L: l, Lf }, k = 1) { // upper arm and forearm of each side
  let b = memo.get(p.g); if (!b) { b = {}; p.g.traverse(o => { const m = /^Bip01_([RL])_(UpperArm|Forearm|Hand)$/.exec(o.name); if (m) b[m[1] + m[2]] ||= o }); memo.set(p.g, b) } if (!b.RHand) return; p.g.getWorldQuaternion(W);
  if (r) turn(b.RUpperArm, b.RForearm, r, k); if (Rf) turn(b.RForearm, b.RHand, Rf, k); if (l) turn(b.LUpperArm, b.LForearm, l, k); if (Lf) turn(b.LForearm, b.LHand, Lf, k);
}
export const mano = (p, s = 'R') => { let o = null; p.g.traverse(q => { if (q.name === `Bip01_${s}_Hand`) o ||= q }); return o };
export function baila(p, t) { // sevillanas: arms high and curved, wrists turning, the body swaying
  const s = Math.sin(t * 2.1), c = Math.cos(t * 2.1); brazos(p, { R: [-.75 - s * .12, .75 + s * .2, .1], Rf: [.55 + c * .2, .85, .15 + s * .2], L: [.75 - s * .12, .75 - s * .2, .1], Lf: [-.55 + c * .2, .85, .15 - s * .2] });
}
// knees bent, as on a board: k from 0 (standing) to 1. Returns how far the hips have come down, so that the feet stay where they were
const legs = new WeakMap(), F0 = new T.Quaternion();
export function agacha(p, k = .5, open = .16) {
  let b = legs.get(p.g); if (!b) { b = {}; p.g.traverse(o => { const m = /^Bip01_([RL])_(Thigh|Calf|Foot)$/.exec(o.name); if (m) b[m[1] + m[2]] ||= o }); legs.set(p.g, b) } if (!b.RFoot) return 0; p.g.getWorldQuaternion(W); b.RFoot.updateWorldMatrix(true, false); const y0 = A.setFromMatrixPosition(b.RFoot.matrixWorld).y;
  for (const s of ['R', 'L']) { const x = s === 'R' ? -1 : 1; b[s + 'Foot'].getWorldQuaternion(F0); const keep = F0.clone(); turn(b[s + 'Thigh'], b[s + 'Calf'], [x * open, -1, k * .95], 1); turn(b[s + 'Calf'], b[s + 'Foot'], [x * open * .6, -1, -k * .7], 1); b[s + 'Foot'].parent.getWorldQuaternion(Q); b[s + 'Foot'].quaternion.copy(Q.invert().multiply(keep)); b[s + 'Foot'].updateMatrixWorld(true) } return A.setFromMatrixPosition(b.RFoot.matrixWorld).y - y0;
}
export const rider = (p, t, k = .55) => { const drop = agacha(p, k + Math.sin(t * 1.7) * .06, .24); brazos(p, { R: [-1, -.25 + Math.sin(t * 1.3) * .1, .12], Rf: [-.8, .05, .5], L: [1, -.2 - Math.sin(t * 1.3) * .1, .12], Lf: [.8, .1, .45] }); return drop };
