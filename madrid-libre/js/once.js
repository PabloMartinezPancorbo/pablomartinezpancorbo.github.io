// You only die once. When a life ends, everything it had built is gone; the same character can begin again, from nothing.
import { eur } from './economy.js';
const KEEP = ['q', 'lang', 'hold', 'lim', 'lamp', 'me'], $ = i => document.getElementById(i), EVERY = 420;
export const RULE = 'You only die once. There is no return from death. Choose wisely.';
export class Once {
  constructor(G) { this.G = G; this.t = 40; G.once = () => { G.toast('You only die once', 'There is no return from death. Choose wisely.'); this.t = EVERY }; this.show() }
  show() { for (const e of [$('yodo'), $('yod2')]) if (e) e.textContent = this.G.tr(RULE) }
  update(dt) { const G = this.G, low = G.pl.hp < 40 && !G.room; if (low != this.low) { this.low = low; $('yod2').hidden = !low; this.show() } if (G.street.on || G.teach?.on || G.pl.down > 0) return; const v = G.pl.car, fast = v && !G.pl.pass && Math.hypot(v.vx, v.vz) > 27 && !G.drv.belt && !v.s.fly; if (fast && !this.f) { this.f = 1; this.t = Math.min(this.t, .5) } if (!v) this.f = 0; if ((this.t -= dt) < 0) G.once() }
  end(why) { // written down at once, so that closing the page changes nothing
    const G = this.G; if (this.over) return; this.over = 1; G.gone = 1; const S = G.eco.S, tr = G.tr, s = G.store.get(), o = {}; for (const k of KEEP) if (k in s) o[k] = s[k]; const L = G.lives.cur, worth = G.eco.worth(); delete L.data; L.died = (L.died || 0) + 1; G.lives.write(); localStorage.setItem('madrid-libre', JSON.stringify(o)); G.store.set = () => { }; G.snd.burst(0, 1.4, 90, .8); G.music?.sting(false); document.exitPointerLock?.(); const D = $('dead'); $('deadt').textContent = tr('You have died'); $('deadw').textContent = tr(why || ''); $('deadr').textContent = tr(RULE); $('deads').textContent = tr(`You lived ${Math.max(1, S.day)} days and leave behind ${eur(worth)}.`); $('deadp').textContent = tr('You can be the same person again, but everything starts from zero.'); const b = $('deadb'); b.textContent = tr('Start from zero'); b.onclick = () => location.reload(); setTimeout(() => { D.hidden = false; b.focus(); G.hold = 1 }, 1500)
  }
}
