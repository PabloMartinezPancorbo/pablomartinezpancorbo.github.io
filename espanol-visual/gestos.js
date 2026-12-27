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
