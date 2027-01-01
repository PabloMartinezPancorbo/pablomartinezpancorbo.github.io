// Numbers for the scale on the floor and the size of a robot. No drawing here, so that it can be tested without a screen.
export const STRONG = 5    // every fifth ring is stronger, with degrees on it
const APART = 4.7          // about so many rings' width from one label to the next along a ring

/** A length as people say it: 1.29 m, 49 cm, 3.1 cm. */
export function say(metres) {
  if (metres >= .995) return `${metres.toFixed(2)} m`
  const centimetres = metres * 100
  return centimetres >= 9.95 ? `${Math.round(centimetres)} cm` : `${centimetres.toFixed(1)} cm`
}

/** Where the rings around the start get their labels, seen from x, y: nearest first. `between`: metres from ring to ring. `away`: 0 here, 1 as far as one can see. */
export function ringsNear(x, y, between, reach) {
  const from = Math.hypot(x, y), sight = reach * .85, found = []
  for (let number = Math.max(1, Math.ceil((from - sight) / between)); number * between <= from + sight; number++) {
    const around = 4 * 2 ** Math.max(0, Math.round(Math.log2(2 * Math.PI * number / APART / 4)))
    for (let i = 0; i < around; i++) {
      const angle = i / around * 2 * Math.PI, radius = number * between
      const away = Math.hypot(radius * Math.cos(angle) - x, radius * Math.sin(angle) - y)
      if (away < sight) found.push({ number, angle, radius, away: away / reach })
    }
  }
  return found.sort((a, b) => a.away - b.away)
}
