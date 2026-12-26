'use strict';
// A wall of small boards: the same network at different ages, each playing its own live games.
// Knows nothing about the game: the page supplies make, features, draw and score.
//   const wall = AgentWall.mount(el, {nets, stages, actions, make, features, draw, score, label, size, onPick})
(function (root) {
  const best = q => { let a = 0; for (let i = 1; i < q.length; i++) if (q[i] > q[a]) a = i; return a; };
  // One agent playing game after game.
  class Player {
    constructor(net, o) { this.net = net; this.o = o; this.env = o.make(); this.f = new Float32Array(net.sizes[0]); this.games = 0; this.rest = 0; }
    tick() {
      if (this.rest) { if (!--this.rest) this.env = this.o.make(); return; }
      this.o.features(this.env, this.f); this.q = this.net.forward(this.f); this.a = best(this.q);
      this.last = this.env.step(this.o.actions[this.a]);
      if (this.last.done) { this.games++; this.rest = 14; }
    }
    draw(c) { c.imageSmoothingEnabled = false; this.o.draw(c, this.env, this); }
  }
  // Runs players at a steady pace while they are on screen.
  function run(el, players, ms, after, targets = []) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, s = {on: !calm, seen: false, ms}; let last = 0;
    const visible = new Set(), observer = new IntersectionObserver(entries => { for (const e of entries) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); } s.seen = visible.size > 0; }, {rootMargin: '80px'}); [el, ...targets].filter(Boolean).forEach(target => observer.observe(target));
    const loop = t => { if (s.on && s.seen && t - last >= s.ms) { last = t; for (const p of players()) p.tick(); after(); } requestAnimationFrame(loop); };
    after(); requestAnimationFrame(loop); return s;
  }
  function mount(el, o) {
    const boards = o.nets.map((net, i) => {
      const p = new Player(net, o), b = document.createElement('button'), c = document.createElement('canvas'), t = document.createElement('span');
      c.width = c.height = o.size; b.type = 'button'; t.innerHTML = o.label(o.stages[i], i); b.append(c, t); b.onclick = () => pick(i); el.append(b);
      return {p, b, x: c.getContext('2d'), c};
    });
    const pick = i => { boards.forEach((b, j) => b.b.setAttribute('aria-pressed', j === i)); wall.picked = i; wall.player = boards[i].p; o.onPick(i, boards[i].p); if (o.onTick) o.onTick(wall.player); };
    const wall = {pick, boards};
    wall.clock = run(el, () => boards.map(b => b.p), o.ms || 70, () => { for (const b of boards) b.p.draw(b.x); if (wall.player && o.onTick) o.onTick(wall.player); }, o.inspect ? [o.inspect] : []);
    return wall;
  }
  root.AgentWall = {mount, run, Player};
})(this);
