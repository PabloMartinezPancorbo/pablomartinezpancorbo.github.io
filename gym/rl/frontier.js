'use strict';
// Frontier starts, a light version of Go-Explore's "first return, then explore"
// (Ecoffet et al., 2021): remember where attempts end, and start some new attempts just
// before those spots, so the hard parts (late sections, bosses) get practised far more
// often than they would from the start of each level.
//
//   const fr = new GymFrontier.Frontier({starts: {0: [4, 5, 9, ...], 1: [...]}});
//   const col = fr.pick(level, random);   // a start column, or null for the level's start
//   fr.record(level, endCol);              // after each attempt
(function (root) {
  class Frontier {
    constructor({starts, share = .4, random = .2, behind = 6, memory = 200}) {
      this.starts = starts; this.share = share; this.randomShare = random; this.behind = behind; this.memory = memory; this.ends = {};
    }
    record(level, endCol) {
      const list = this.ends[level] || (this.ends[level] = []);
      list.push(endCol); if (list.length > this.memory) list.shift();
    }
    // the valid start column closest to (but not past) a target column
    nearest(level, col) {
      let best = null;
      for (const s of this.starts[level] || []) if (s <= col && (best === null || s > best)) best = s;
      return best;
    }
    pick(level, random) {
      const u = random(), ends = this.ends[level] || [], starts = this.starts[level] || [];
      if (u < this.share && ends.length) return this.nearest(level, ends[Math.floor(random() * ends.length)] - this.behind);
      if (u < this.share + this.randomShare && starts.length) return starts[Math.floor(random() * starts.length)];
      return null;
    }
  }
  const api = {Frontier};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymFrontier = api;
})(this);
