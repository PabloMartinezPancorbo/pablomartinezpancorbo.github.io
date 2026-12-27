// The street graph ends at the kerb. This walking line goes into both plazas.
// Surveyed against the game's solid geometry with 55 cm clearance.
const OUT = [[-883,293],[-1010,318],[-1021,330],[-1071,376],[-1073,409],
  [-1079,441],[-1095,446],[-1103,477],[-1104,478],[-1124,502],[-1150,510],
  [-1158,511],[-1161,490],[-1160,489],[-1160,479],[-1163,476],[-1165,476],
  [-1198,448],[-1209,459]];
const BACK = OUT.slice().reverse();
export function walkStop(leg) {
  const [x,z] = (leg ? BACK : OUT).at(-1);
  return {x,z};
}

// Trim at the projection onto the nearest segment so the line recedes as you walk.
// Off the route, normal navigation brings you back towards the square.
export function firstWalk(leg, x, z) {
  const path = leg ? BACK : OUT;
  let distance = 32, start, next;
  for (let i = 1; i < path.length; i++) {
    const [a,b] = path[i-1], dx = path[i][0]-a, dz = path[i][1]-b;
    const t = Math.min(1, Math.max(0, ((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    const u = a + t*dx, v = b + t*dz, d = Math.hypot(u-x,v-z);
    if (d < distance) { distance = d; start = [u,v]; next = i }
  }
  return start ? [start, ...path.slice(next)] : null;
}
