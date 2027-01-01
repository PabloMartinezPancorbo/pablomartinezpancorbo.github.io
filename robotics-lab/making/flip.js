// The physics of the backflip: how compact the robot is and how fast it turns. flip.json comes from tools/leap/physics.py in the lab.
const flip = await (await fetch('./flip.json')).json()
const figure = document.getElementById('flipchart')
const WIDE = 440, LEFT = 8, RIGHT = 8, ROW = 104, GAP = 34, TOP = 22
const until = Math.min(flip.lands + .5, flip.rows.at(-1).t)
const rows = flip.rows.filter(row => row.t <= until)
const across = t => LEFT + (WIDE - LEFT - RIGHT) * t / until
const CURVES = [
  { key: 'inertia', name: 'How spread out its weight is', unit: 'kg·m²', colour: 'var(--cell)', digits: 1 },
  { key: 'speed', name: 'How fast it turns', unit: '°/s', colour: 'var(--hot)', digits: 0 },
]
const number = (value, digits) => value.toLocaleString('en-GB', { maximumFractionDigits: digits, minimumFractionDigits: digits })

function curve({ key, name, unit, colour, digits }, place) {
  const top = TOP + place * (ROW + GAP), most = Math.max(...rows.map(row => row[key]))
  const up = value => top + ROW - ROW * Math.max(0, value) / most
  const points = rows.map(row => `${across(row.t).toFixed(1)},${up(row[key]).toFixed(1)}`).join(' ')
  return `<text class="v" x="${LEFT}" y="${top - 8}">${name}</text><text x="${WIDE - RIGHT}" y="${top - 8}" text-anchor="end">up to ${number(most, digits)} ${unit}</text>
    <line x1="${LEFT}" x2="${WIDE - RIGHT}" y1="${top + ROW}" y2="${top + ROW}" stroke="var(--line)"/>
    <polyline fill="none" stroke="${colour}" stroke-width="2.5" stroke-linejoin="round" points="${points}"/>`
}

const high = TOP + 2 * ROW + GAP, air = [across(flip.takes_off), across(flip.lands)]
const says = row => `${number(row.t, 2)} s: turned ${Math.max(0, row.turned)}°, ${number(row.speed, 0)}°/s, ${number(row.inertia, 1)} kg·m², knees bent ${row.knee}°.`
figure.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 ${WIDE} ${high + 24}" role="img" aria-label="In the air the robot gets ${number(flip.inertia_long / flip.inertia_small, 1)} times more compact and turns ${number(flip.speed_small / flip.speed_long, 1)} times faster.">
  <rect x="${air[0]}" y="${TOP}" width="${air[1] - air[0]}" height="${high - TOP}" fill="color-mix(in oklab, var(--cell) 10%, transparent)"/>
  <text x="${(air[0] + air[1]) / 2}" y="${high + 18}" text-anchor="middle">in the air</text>
  ${CURVES.map(curve).join('')}<line class="now" y1="${TOP}" y2="${high}" stroke="var(--ink)" stroke-width="1.5" visibility="hidden"/></svg><output>Move along the curves to read them.</output>`)
const svg = figure.querySelector('svg'), now = figure.querySelector('.now'), output = figure.querySelector('output')
svg.style.touchAction = 'pan-y'
svg.onpointermove = svg.onpointerdown = event => {
  const place = svg.getBoundingClientRect(), t = ((event.clientX - place.x) / place.width * WIDE - LEFT) / (WIDE - LEFT - RIGHT) * until
  const row = rows.reduce((best, other) => Math.abs(other.t - t) < Math.abs(best.t - t) ? other : best)
  now.setAttribute('x1', across(row.t))
  now.setAttribute('x2', across(row.t))
  now.setAttribute('visibility', 'visible')
  output.textContent = says(row)
}
