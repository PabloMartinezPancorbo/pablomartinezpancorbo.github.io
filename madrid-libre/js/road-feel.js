// Presentation and handling calculations, independent of Three.js.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function roadGrip(surface) { return ({ road: 1, pave: .91, dirt: .72, grass: .58 })[surface] ?? .88 }
export function steeringLock(wheelbase, speed, lateral, grip) { return Math.min(.60, Math.atan(Math.max(.5, wheelbase) * lateral * grip / Math.max(9, speed * speed)) * 1.1) }
export function axlePose(frontL, frontR, rearL, rearR, front, rear, halfTrack) {
  const F = (frontL + frontR) / 2, R = (rearL + rearR) / 2, span = Math.max(.5, front - rear), w = Math.max(.1, halfTrack * 2);
  return { y: R + (F - R) * clamp(-rear / span, 0, 1), pitch: Math.atan2(R - F, span), roll: Math.atan2((frontL + rearL - frontR - rearR) / 2, w) };
}
export function spring(state, target, dt, rate = 11) {
  const t = Math.max(0, Math.min(.1, dt)), x = state.x - target, v = state.v, e = Math.exp(-rate * t), k = v + rate * x;
  return { x: target + (x + k * t) * e, v: (v - rate * k * t) * e };
}
export function bodyTargets(spec, velocity, yawRate, acceleration) {
  const soft = spec.m > 3 ? 1.3 : spec.h < 1.35 ? .72 : 1;
  return { lean: clamp(-yawRate * velocity * .007 * soft, -.09, .09), dive: clamp(-acceleration * .005 * soft, -.07, .07) };
}
// The cabin uses positive X for the left seat (vehicles face local +Z).
export function cabinLayout(s, type) {
  const big = type === 'bus' || type === 'truck' || type === 'lorry', low = s.h < 1.35;
  const frontRoof = s.g?.[2] ?? (big ? s.L / 2 - .72 : s.L * .10);
  const frontBase = s.g?.[3] ?? (big ? s.L / 2 - .12 : s.L * .25);
  const eye = { x: s.W * .235, y: big ? Math.min(s.h - .48, 2.40) : s.h - (low ? .17 : .22), z: frontRoof - (big ? .48 : .38) };
  const dashY = eye.y - (big ? .40 : low ? .28 : .30), dashZ = Math.max(eye.z + .65, frontBase - .17);
  return { eye, dashY, dashZ, frontRoof, frontBase, half: s.W * .47, wheel: { x: eye.x, y: dashY + .04, z: eye.z + .49, r: big ? .23 : .185 }, roof: s.h - .055, hood: s.L / 2, big };
}
export const isCabinVehicle = c => !!(c?.s && !c.s.two && !c.s.fly && c.b && c.g);
export const wheelAngle = steer => -clamp(steer || 0, -.60, .60) * 4.2;
