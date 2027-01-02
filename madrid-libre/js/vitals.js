// The body you have to look after: food, water and the beat of your heart. Each bar has a mark at its safe level; under it you are warned, and empty for long enough you faint.
const $ = i => document.getElementById(i), cl = (v, a, b) => Math.min(b, Math.max(a, v));
export const SAFE = 25;
const DRINK = /water|agua|coffee|café|\btea\b|juice|zumo|cola|lemonade|horchata|smoothie|shake|drink|soda|milk|kombucha/i;
export class Vitals {
  constructor(G) { this.G = G; G.water = G.store.get().water ?? 80; this.bpm = 68; this.low = {}; this.t = 0 }
  step(dt) {
    const G = this.G, p = G.pl; if (!G.run) return;
    const onFoot = !p.car, v = onFoot ? Math.abs(p.v || 0) : 0, hot = G.room?.kind === 'playa' && G.room.o?.al || G.room?.kind === 'olas' || !G.room && G.hour > 12 && G.hour < 18 && !G.wet;
    G.water = Math.max(0, G.water - dt * (.06 + (v > 3 ? .07 : 0) + (hot ? .04 : 0)));
    // the heart climbs fast and settles slowly
    const want = 66 + Math.min(95, v * 17) + (p.car ? Math.min(14, Math.abs(p.car.v || 0) * .4) : 0) + (G.stars > 0 ? 30 : 0) + (G.water < SAFE ? 14 : 0) + (G.food < SAFE / 2 ? 8 : 0) + (p.hp < 35 ? 18 : 0) + (p.down > 0 ? -8 : 0);
    this.bpm += (want - this.bpm) * Math.min(1, dt / (want > this.bpm ? 6 : 18));
    this.warn('water', G.water, ['You are thirsty', 'Drink something: a bar, a vending machine, or a free tap at home or in a washroom'], ['Badly dehydrated', 'Drink now, before you faint']);
    this.warn('food', G.food, ['You are hungry', 'Eat something soon. Keep food and water above the marks'], ['Starving', 'Eat now, before you faint']);
    if (this.bpm > 165 && !this.raced) { this.raced = 1; G.toast('Your heart is racing', 'Slow down and breathe') } else if (this.bpm < 130) this.raced = 0;
    if ((this.t -= dt) > 0) return; this.t = .25;
    const h = $('bpm'), n = Math.round(this.bpm + Math.sin(G.now / 700) * 1.4);
    h.textContent = '♥ ' + n; h.classList.toggle('hi', n > 150); h.style.animationDuration = (60 / n).toFixed(2) + 's';
    $('wt').style.transform = `scaleX(${cl(G.water / 100, 0, 1)})`; $('wt').classList.toggle('low', G.water < SAFE); $('fd').classList.toggle('low', G.food < SAFE); $('hp').classList.toggle('low', p.hp < SAFE);
  }
  warn(k, v, thirsty, worse) { const level = v < 8 ? 2 : v < SAFE ? 1 : 0; if (level > (this.low[k] || 0)) this.G.toast(...(level === 2 ? worse : thirsty)); this.low[k] = level }
  // what was just eaten or drunk
  took(g) { this.G.recycle?.got(g); const G = this.G, drink = DRINK.test(g.n) || /bottle|can|cup|coffee|glass/.test(g.prop || ''); G.water = Math.min(100, G.water + (drink ? /water|agua/i.test(g.n) ? 50 : 32 : 6)) }
  tap() { const G = this.G; if (G.water > 92) return; G.water = Math.min(100, G.water + 35); G.toast('You drink from the tap', 'Cool, clean and free') }
  // hours that pass while you sleep or work
  passed(h) { const G = this.G; G.water = Math.max(Math.min(G.water, 20), G.water - h * 3.5) }
}
