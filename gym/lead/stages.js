'use strict';

// The five stages of Lead for All, built in code so they stay easy to read and edit.
// Tiles: # ground  b wall  = plank (stand on it, jump up through it)  s barrier
//        m metal  c crate (breaks after 3 hits)
// Things stand with their feet on row `feet` (the ground is row 15).
// Hostages hand over: R rapid gun, S spread gun, L laser, F flamethrower,
// M homing missiles, G grenades, P a pile of lead.
(function (root) {
  const ROWS = 18, GROUND = 15;

  function builder(width) {
    const rows = Array.from({length: ROWS}, () => Array(width).fill('.'));
    const things = [], deco = [];
    const b = {
      w: width, rows, things, deco,
      fill(x0, x1, y0, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) rows[y][x] = c; return b; },
      pit(x0, x1) { return b.fill(x0, x1, GROUND, ROWS - 1, '.'); },
      plank(x0, x1, row) { return b.fill(x0, x1, row, row, '='); },
      wall(x0, x1, top, c = 'b') { return b.fill(x0, x1, top, GROUND - 1, c); },
      crates(x, h = 1) { return b.fill(x, x, GROUND - h, GROUND - 1, 'c'); },
      put(kind, x, feet = GROUND, extra = {}) { things.push({kind, x, feet, ...extra}); return b; },
      many(kind, xs, feet = GROUND) { for (const x of xs) b.put(kind, x, feet); return b; },
      ingots(x0, n, feet = GROUND) { for (let i = 0; i < n; i++) b.put('ingot', x0 + i * 2, feet); return b; },
      hostage(x, gives, feet = GROUND) { return b.put('hostage', x, feet, {gives}); },
      prop(kind, x) { deco.push([kind, x]); return b; },
    };
    b.fill(0, width - 1, GROUND, ROWS - 1, '#');
    return b;
  }

  const STAGES = [
    {
      name: 'Dust Outskirts', theme: 'desert', boss: 'crab', bossName: 'SCRAP CRAB', level: 0,
      build() {
        const b = builder(196);
        b.prop('palm', 4).prop('rock', 11).prop('palm', 15).prop('wreck', 25).prop('palm', 33).prop('rock', 47).prop('wreck', 70)
          .prop('palm', 88).prop('rock', 104).prop('palm', 120).prop('wreck', 141).prop('palm', 158).prop('rock', 168);
        b.ingots(8, 3); b.crates(17, 2).crates(18, 1); b.put('ingot', 17, 13);
        b.put('robot', 23).put('rabbit', 31).put('robot', 36);
        b.hostage(40, 'R');
        b.wall(46, 53, 11).put('mushroom', 49, 11).put('robot', 52, 11);
        b.put('barrel', 58).put('barrel', 59).many('robot', [61, 64]);
        b.plank(68, 75, 11).ingots(69, 3, 11).put('rabbit', 73).put('drone', 78, 5);
        b.pit(84, 88).plank(85, 87, 13);
        b.put('dog', 96).put('robot', 101).crates(106, 1);
        b.hostage(110, 'G');
        b.wall(116, 119, 12).put('robot', 117, 12).put('rabbit', 123).put('rabbit', 128);
        b.plank(132, 138, 11).put('mushroom', 135, 11).ingots(133, 2, 11);
        b.put('drone', 142, 4).put('robot', 147).put('barrel', 151).put('robot', 153);
        b.hostage(160, 'S');
        b.put('boss', 186);
        return {...b, arena: 176, start: 3};
      },
    },
    {
      name: 'Neon Sprawl', theme: 'city', boss: 'gunship', bossName: 'GUNSHIP', level: 1,
      build() {
        const b = builder(214);
        for (let x = 6; x < 190; x += 13) b.prop(x % 26 === 6 ? 'lamp' : x % 39 === 6 ? 'car' : 'sign', x);
        b.ingots(7, 3); b.fill(14, 15, 13, 14, 's');
        b.many('robot', [20, 24]).put('drone', 27, 5);
        b.plank(30, 37, 11).put('robot', 34, 11).ingots(31, 2, 11);
        b.put('dog', 42).hostage(46, 'R');
        b.wall(51, 52, 12, 'm').wall(53, 57, 10, 'm').put('robot', 55, 10).put('rabbit', 60).put('rabbit', 63);
        b.pit(67, 71).plank(68, 70, 12);
        b.put('ship', 75, 4).many('robot', [78, 81, 84]).fill(87, 87, 13, 14, 's');
        b.plank(90, 98, 10).put('dog', 94, 10).ingots(91, 3, 10).put('barrel', 92).put('barrel', 93);
        b.hostage(100, 'L');
        b.put('drone', 104, 4).put('drone', 108, 6).put('dog', 112).crates(116, 2);
        b.wall(120, 126, 11, 'm').many('robot', [121, 125], 11).put('rabbit', 129);
        b.pit(133, 138).plank(134, 137, 12).put('ingot', 135, 12);
        b.put('ship', 142, 4).put('dog', 146).put('robot', 150).hostage(154, 'G');
        b.plank(158, 165, 11).put('mushroom', 161, 11).many('robot', [166, 170]).put('wolf', 175);
        b.put('drone', 178, 5).put('dog', 182).hostage(186, 'P');
        b.put('boss', 204);
        return {...b, arena: 194, start: 3};
      },
    },
    {
      name: 'Frozen Relay', theme: 'tundra', boss: 'mammoth', bossName: 'FROST MAMMOTH', level: 2,
      build() {
        const b = builder(224);
        for (let x = 5; x < 200; x += 9) b.prop(x % 27 === 5 ? 'rock' : x % 18 === 5 ? 'crystal' : 'pine', x);
        b.ingots(7, 3); b.put('wolf', 20).put('rabbit', 25).put('robot', 29);
        b.wall(33, 36, 12, 'b').put('mushroom', 34, 12).hostage(40, 'F');
        b.put('wolf', 46).put('wolf', 50).put('drone', 52, 5);
        b.pit(56, 61).plank(57, 60, 12).put('ingot', 58, 12);
        b.many('robot', [66, 69]).put('rabbit', 73).put('rabbit', 76).crates(79, 2);
        b.put('mecha', 88).put('barrel', 84).hostage(95, 'S');
        b.plank(100, 108, 11).many('rabbit', [102, 106], 11).ingots(101, 3, 11).put('wolf', 105);
        b.pit(112, 118).plank(113, 115, 13).plank(116, 117, 11);
        b.put('drone', 122, 4).put('dog', 126).many('robot', [130, 133]).hostage(137, 'G');
        b.wall(142, 147, 11).put('mushroom', 144, 11).put('robot', 146, 11).many('wolf', [151, 156]);
        b.put('ship', 160, 4).put('mecha', 168).put('rabbit', 173).put('rabbit', 176);
        b.hostage(182, 'M').put('wolf', 188).put('drone', 190, 5).many('robot', [193, 196]);
        b.plank(204, 207, 11).plank(216, 219, 11);
        b.put('boss', 214);
        return {...b, arena: 204, start: 3};
      },
    },
    {
      name: 'Overgrown Ruins', theme: 'jungle', boss: 'hydra', bossName: 'HYDRA', level: 3,
      build() {
        const b = builder(230);
        for (let x = 4; x < 206; x += 7) b.prop(x % 21 === 4 ? 'statue' : x % 14 === 4 ? 'bush' : 'fern', x);
        b.ingots(7, 3); b.put('mushroom', 18).put('rabbit', 23).put('robot', 27);
        b.wall(31, 38, 11).put('mushroom', 33, 11).put('dog', 36, 11).wall(39, 41, 8).put('robot', 40, 8);
        b.hostage(45, 'M').many('wolf', [50, 55]).put('drone', 54, 4);
        b.pit(60, 66).plank(61, 63, 12).plank(64, 65, 10);
        b.put('dragon', 74, 6).many('robot', [72, 77]).put('mushroom', 81);
        b.plank(85, 94, 11).many('robot', [87, 92], 11).ingots(86, 4, 11).put('barrel', 89).put('barrel', 90);
        b.hostage(97, 'R').put('dog', 102).put('rabbit', 106).put('rabbit', 109);
        b.wall(112, 113, 12).wall(114, 120, 10).put('mushroom', 115, 10).put('mushroom', 119, 10).put('dog', 124);
        b.pit(128, 133).plank(129, 132, 12);
        b.put('mecha', 141).put('drone', 139, 5).hostage(147, 'G').many('wolf', [152, 157]);
        b.plank(161, 168, 11).put('robot', 164, 11).put('ship', 166, 4).many('robot', [170, 173]);
        b.put('dog', 178).put('mushroom', 182).hostage(186, 'P').put('rabbit', 190).put('wolf', 195).put('drone', 197, 5);
        b.put('boss', 220);
        return {...b, arena: 210, start: 3};
      },
    },
    {
      name: 'The Foundry', theme: 'foundry', boss: 'core', bossName: 'THE CORE', level: 4,
      build() {
        const b = builder(244);
        for (let x = 6; x < 220; x += 11) b.prop(x % 33 === 6 ? 'gear' : x % 22 === 6 ? 'pipe' : 'chain', x);
        b.ingots(7, 3); b.many('robot', [16, 20]).put('dog', 25);
        b.pit(29, 34).plank(30, 33, 12);
        b.put('drone', 37, 5).hostage(40, 'L').many('wolf', [45, 49]).put('mushroom', 53);
        b.wall(57, 63, 11, 'm').many('robot', [58, 62], 11).put('dog', 67).put('barrel', 70);
        b.put('mecha', 78).put('ship', 80, 4).hostage(86, 'M');
        b.pit(91, 98).plank(92, 93, 12).plank(95, 97, 11);
        b.many('rabbit', [102, 105, 108]).put('dog', 112).put('drone', 114, 4).put('drone', 117, 6);
        b.plank(121, 129, 10).put('mushroom', 125, 10).ingots(122, 3, 10).many('robot', [123, 128]);
        b.hostage(133, 'F').put('dragon', 140, 6).many('wolf', [138, 144]);
        b.wall(148, 152, 12, 'm').put('dog', 150, 12).put('mecha', 160).crates(156, 2);
        b.pit(164, 169).plank(165, 168, 12);
        b.hostage(173, 'G').put('ship', 176, 4).many('robot', [178, 181, 184]).put('dog', 188);
        b.put('mecha', 196).put('drone', 194, 5).many('rabbit', [200, 203]).hostage(208, 'P').put('wolf', 212).put('dog', 216);
        b.put('boss', 236);
        return {...b, arena: 224, start: 3};
      },
    },
  ];

  const api = {STAGES, ROWS, GROUND};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LeadStages = api;
})(this);
