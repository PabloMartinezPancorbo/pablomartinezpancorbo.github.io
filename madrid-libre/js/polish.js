// Small, frame-rate independent presentation helpers; no renderer dependencies.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ease = (dt, rate) => -Math.expm1(-Math.max(0, dt) * rate);
export const turnPace = (speed, error) => speed * (.25 + .75 * Math.max(0, Math.cos(error)));
export const phaseTime = (time, from, to) => from > 0 && to > 0 ? ((time % from + from) % from) / from * to : 0;
export function cameraDistance(current, desired, free, dt) {
  const want = Math.min(desired, Math.max(.18, free - .35));
  return current > want ? want : current + (want - current) * ease(dt, 4);
}
export class CameraHeight {
  reset() { this.valid = false }
  follow(x, y, z, context, dt, enabled) {
    if (!enabled) { this.reset(); return y }
    if (!this.valid || this.context !== context || Math.hypot(x - this.x, z - this.z) > 4 || Math.abs(y - this.target) > 1) this.y = y;
    else this.y = clamp(this.y + (y - this.y) * ease(dt, 14), y - .16, y + .16);
    Object.assign(this, { x, z, target: y, context, valid: true });
    return this.y
  }
}
export class FootstepClock {
  reset() { this.distance = 0; this.idle = 0; this.side ||= 1 }
  advance(distance, dt, enabled, speed, context) {
    if (!enabled || this.context !== context || distance > 1 || dt > .1) { this.context = context; this.reset(); return 0 }
    if (speed < .2 || distance < .001) { this.idle += dt; if (this.idle > .16) this.reset(); return 0 }
    this.idle = 0; this.distance += distance;
    const stride = .52 + .43 * clamp((speed - 1.6) / 4, 0, 1);
    if (this.distance < stride) return 0;
    this.distance %= stride; this.side = -this.side; return this.side
  }
}
export function frameStats(samples) {
  const s = samples.filter(v => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
  if (!s.length) return null;
  const percentile = p => s[Math.ceil(s.length * p) - 1] * 1000;
  return { fps: s.length / s.reduce((a, b) => a + b, 0), p95: percentile(.95), p99: percentile(.99), hitch: s.filter(v => v > .05).length, stop: s.filter(v => v > .1).length };
}
export function tileBudget(near, high, lag) {
  if (lag > .042) return near ? 5 : 1.75;
  if (lag > .028) return near ? 8 : 2.5;
  return near ? 12 : high ? 5 : 3.5;
}
