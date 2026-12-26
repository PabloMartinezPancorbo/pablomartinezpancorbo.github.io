// Navigation and errands, kept independent of rendering and physics for deterministic tests.
export function sweepWalk(from, to, collide, step = .15) {
  const dx = to.x - from.x, dz = to.z - from.z, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / step)); let x = from.x, z = from.z;
  for (let i = 1; i <= n; i++) { const tx = from.x + dx * i / n, tz = from.z + dz * i / n, p = { x: tx, z: tz }; collide(p); const ox = tx - p.x, oz = tz - p.z, d = Math.hypot(ox, oz); if (d > .001) return { x, z, blocked: true, nx: ox / d, nz: oz / d }; x = tx; z = tz }
  return { x, z, blocked: false, nx: 0, nz: 0 }
}
export function errandState(job, bot, player, dt, available) {
  if (!bot || bot.gone || (job.t -= dt) <= 0 || Math.hypot(bot.x - player.x, bot.z - player.z) > 130) return 'fail';
  if (!available || bot.zc || bot.bot?.one) return 'travel';
  if (job.phase === 'out' && Math.hypot(bot.x - job.dest.x, bot.z - job.dest.z) < 1.4) return 'return';
  if (job.phase === 'return' && Math.hypot(bot.x - player.x, bot.z - player.z) < 2.5) return 'done';
  return 'travel'
}
