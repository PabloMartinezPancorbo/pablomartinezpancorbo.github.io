// Changeable weather: long dry spells, now and then mist, drizzle or a proper shower. Wet ground has less grip for tyres and for shoes.
const cl = (x, a, b) => Math.min(b, Math.max(a, x));
const KINDS = [['mist', .2, 90, 170, 0, .9], ['drizzle', .45, 90, 170, .35, .35], ['rain', .35, 90, 200, 1, .1]]; // name, how often, shortest, longest (seconds), how hard it rains, mist
export class Weather {
  constructor(G, on) { this.G = G; this.kind = on ? 'rain' : 'clear'; this.rain = this.aim = on ? 1 : 0; this.wet = this.rain; this.mist = this.fog = 0; this.left = on ? 150 : 200 + Math.random() * 260; this.t = 0; this.last = -1 }
  get grip() { return 1 - .32 * this.wet } // 1 on dry ground
  force(on) { this.kind = on ? 'rain' : 'clear'; this.aim = on ? 1 : 0; this.fog = 0; this.left = on ? 240 : 420; this.rain = this.aim; this.wet = this.aim; this.mist = 0; this.last = -1; this.flag() }
  flag() { this.G.wet = this.wet > .3 } // for those who only ask whether it is wet: who jogs, who takes the bike out
  next() {
    const G = this.G; if (this.kind != 'clear') { this.say(this.kind == 'mist' ? 'The mist is lifting' : 'It has stopped raining', this.kind == 'mist' ? '' : 'The ground is still wet for a while'); this.kind = 'clear'; this.aim = this.fog = 0; this.left = 260 + Math.random() * 420; return }
    let r = Math.random(), k = KINDS[2]; for (const q of KINDS) if ((r -= q[1]) < 0) { k = q; break } this.kind = k[0]; this.left = k[2] + Math.random() * (k[3] - k[2]); this.aim = k[4]; this.fog = k[5]; this.say({ mist: 'Mist is coming down', drizzle: 'It is starting to drizzle', rain: 'Here comes the rain' }[k[0]], k[0] == 'mist' ? 'Drive with your lights on' : 'Tyres and shoes grip less on wet ground')
  }
  say(a, b) { if (!this.G.room && this.G.run) this.G.toast(a, b) }
  update(dt) {
    if (this.G.run && (this.left -= dt) < 0) this.next(); const to = (v, a, k) => v + cl(a - v, -dt * k, dt * k); this.rain = to(this.rain, this.aim, .07); this.mist = to(this.mist, this.fog, .05); this.wet = to(this.wet, this.aim > 0 ? Math.min(1, this.aim * 1.6) : 0, this.aim > 0 ? .035 : .014); this.flag(); if ((this.t -= dt) < 0) { this.t = .7; const s = Math.round((this.rain * 7 + this.mist * 3 + this.wet) * 40); if (s !== this.last) { this.last = s; this.G.setTime(this.G.hour) } }
  }
  slip(dt, v, turn) { return this.wet > .3 && v > 4.6 && Math.random() < dt * this.wet * (.007 + .02 * Math.min(1, Math.abs(turn))) } // sprinting on wet stone: about once every two minutes
}
