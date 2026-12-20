// Ember Vale art: original pixel sprites (letter maps + palettes) and tiles drawn in code, 16 px per tile.
(function (root) {
  const MAPS = {"hero_down": ["................", ".....oooooo.....", "....ohhhhhho....", "...ohhhhhhhho...", "...ohssssssho...", "...osesssseso...", "...osssssssso...", "....oossssoo....", "...ottdttdtto...", "..osttttttttso..", "..osbbbbbbbbso..", "...otttttttto...", "...oppo..oppo...", "...obbo..obbo...", "...oooo..oooo...", "................"], "hero_up": ["................", ".....oooooo.....", "....ohhhhhho....", "...ohhhhhhhho...", "...ohhhhhhhho...", "...ohhhhhhhho...", "...oshhhhhhso...", "....oossssoo....", "...otttttttto...", "..osttttttttso..", "..osbbbbbbbbso..", "...otttttttto...", "...oppo..oppo...", "...obbo..obbo...", "...oooo..oooo...", "................"], "hero_side": ["................", ".....ooooo......", "....ohhhhhoo....", "...ohhhhhhhho...", "...ohhhhsssso...", "...ohhhssseso...", "....ohsssssso...", ".....oossso.....", "....otttdtto....", "....otttttso....", "....obbbbbbo....", "....otttttto....", "....oppo.opo....", "...obbo..obbo...", "...oooo..oooo...", "................"], "slime_a": ["................", "................", "......oooo......", "....oollggoo....", "...olllggggo....", "..olggggggggo...", "..oggwegwegggo..", "..ogggggggggo...", "..oggggmmgggdo..", "...odggggggddo..", "....oddddddoo...", ".....oooooo....."], "slime_b": ["................", "................", "................", "................", ".....oooooo.....", "...oollgggggo...", "..olggwegweggo..", ".oggggggggggggo.", ".ogggggmmggggdo.", ".oddggggggggddo.", "..odddddddddoo..", "...oooooooooo..."], "bat_a": ["o..............o", "oo............oo", "opo...o..o...opo", "oppo..oooo..oppo", "opppooppppoopppo", "oppppppwwppppppo", ".opppppeeppppo..", "..oo.oppppo.oo..", ".....o.oo.o.....", "................"], "bat_b": ["................", "................", "......o..o......", "......oooo......", "....ooppppoo....", "..oopppwwpppoo..", ".opppppeepppppo.", "opppooppppooppo.", "opo..oppppo..opo", "oo....o..o....oo"], "archer": ["................", "......oooo......", ".....offffo.....", "....offffffo....", "....ofsssssfo...", "....ofsesesfo...", "....offssssfo...", "...offffffffo...", "..oyfffffffffo..", "..oyoffaafffo...", "..oy.offfffo....", "..oy.offfffo....", "..oo.offfffo....", ".....odd.ddo....", ".....ooo.ooo....", "................"], "knight": ["................", ".....oooooo.....", "....olllllo.....", "...ollllllllo...", "...olkkkkklo....", "...ollllllllo...", "....olllllo.....", "...olllnnlllo...", "..ollllnnllllo..", "..olllllllllo...", "..odllllllldo...", "...olllllllo....", "...oll..lllo....", "...odd..ddo.....", "...ooo..ooo.....", "................"], "elder": ["................", ".....oooooo.....", "....owwwwwwo....", "...owwsssswwo...", "...owsesseswo...", "...owsssssswo...", "...owwwwwwwwo...", "....owwwwwwo....", "...ommwwwwmmo...", "..ommmmwwmmmmo..", "..osmmmmmmmmso..", "...ommmmmmmmo...", "...ommmmmmmmo...", "...ommmmmmmmo...", "....oooooooo....", "................"], "girl": ["................", "....oooooooo....", "...ohhhhhhhho...", "..ohhhhhhhhhho..", "..ohhssssssho...", "..ohsesssseso...", "..ohssssssssho..", "..ohhossssohho..", "...occcccccco...", "..osccccccccso..", "..osccccccccso..", "...occcccccco...", "..occcccccccco..", "...oooooooooo...", "....oss..sso....", "....ooo..ooo...."], "heir": ["....y.y..y.y....", "....yyyyyyyy....", "...ohhhhhhhho...", "..ohhssssssho...", "..ohsesssseso...", "..ohssssssssho..", "..ohhossssohho..", "...oppppppppo...", "..osppppppppso..", "..osppppppppso..", "...oppppppppo...", "..oppppppppppo..", "..oppppppppppo..", ".oppppppppppppo.", ".oooooooooooooo.", "................"], "warden": ["................................", "..........oooooooooooo..........", "........ooggggggggggggoo........", ".......ogglllggggggllgggo.......", "......ogglllggggggggggggo.......", "......oggggggggggggggggggo......", "......ogggeeeggggggeeeggggo.....", "......oggeyyeeggggeeyyegggo.....", "......oggeeeeggggggeeeegggo.....", ".......ogggggggmmmmgggggo.......", "....oooogggggggggggggggoooo.....", "..ooggggooggggggggggggooggggoo..", ".ogglllggogggggggggggogggllggo..", ".oggllggggoggcccccggoggggllggo..", ".oggggggggoggcrrrcgggoggggggggo.", ".ogggggggggoggcrrrcggogggggggggo", ".odggggggggoggcccccggogggggggddo", "..oddgggggogggggggggggogggggddo.", "...ooddddoggggggggggggoddddoo...", ".....oooogggggggggggggoooo......", "........ogggggggggggggggo.......", "........oggggoooooogggggo.......", "........ogggo......ogggo........", "........odddo......odddo........", ".......oddddo......oddddo.......", ".......oooooo......oooooo.......", "................................", "................................", "................................", "................................", "................................", "................................"]};
  const PAL = {
    hero: {o: '#20142c', h: '#7a4424', s: '#f6c8a0', e: '#20142c', t: '#d8503c', d: '#f0c040', b: '#6a4428', p: '#e8dcb8'},
    slime: {o: '#1c2a1c', g: '#5cc85c', l: '#b8f0a0', d: '#2e8a3e', w: '#ffffff', e: '#1c1424', m: '#1c3a1c'},
    bat: {o: '#1c1424', p: '#7a4aa8', w: '#ff8a8a', e: '#ffd34d'},
    archer: {o: '#1c1424', f: '#3a6a3a', s: '#e8b890', e: '#1c1424', y: '#a8763a', a: '#d8c070', d: '#3a2a1c'},
    knight: {o: '#1c1424', l: '#a8b0c0', k: '#3a3a50', n: '#c84040', d: '#6a7080'},
    elder: {o: '#1c1424', w: '#f0f0f0', s: '#f0c8a0', e: '#1c1424', m: '#5a64b8'},
    girl: {o: '#1c1424', h: '#e88a3a', s: '#f6c8a0', e: '#1c1424', c: '#4aa86a'},
    heir: {o: '#1c1424', y: '#ffd34d', h: '#f0c860', s: '#f6c8a0', e: '#1c1424', p: '#e86aa8'},
    warden: {o: '#1c1424', g: '#8a8478', l: '#b8b2a4', d: '#5a5448', e: '#3a3448', y: '#ff8a3a', m: '#3a3448', c: '#3a3448', r: '#5a5448'},
  };
  const cache = {};
  function paint(rows, pal, flip = false) {
    const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length;
    const g = c.getContext('2d');
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.' && pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(flip ? c.width - 1 - x : x, y, 1, 1); } }));
    return c;
  }
  function sprite(name, palName, flip = false, override = null) {
    const key = name + palName + flip + (override ? JSON.stringify(override) : '');
    return cache[key] || (cache[key] = paint(MAPS[name], override ? {...PAL[palName], ...override} : PAL[palName], flip));
  }
  // the hero's walk: the second frame swaps the legs
  const LEGS_B = ['....oppoppo.....', '....obbobbo.....', '....ooooooo.....'];
  function hero(face, step) {
    const base = face === 'left' || face === 'right' ? 'hero_side' : 'hero_' + face;
    const key = 'H' + face + step;
    if (cache[key]) return cache[key];
    let rows = MAPS[base];
    if (step) rows = rows.slice(0, 12).concat(LEGS_B.map(r => r.slice(0, 16)), rows.slice(15));
    return (cache[key] = paint(rows, PAL.hero, face === 'left'));
  }

  // ---- tiles ----
  const THEME = {
    over: {g: '#78c850', g2: '#5aa83a', path: '#e0c884', path2: '#c8a868', tree: '#2e7a3a', tree2: '#58a848', trunk: '#7a4a28'},
    forest: {g: '#4a9a44', g2: '#3a7a34', path: '#c8b07a', path2: '#a8905a', tree: '#1e5a2e', tree2: '#3e8a3e', trunk: '#5a3a20'},
    dun: {floor: '#4a4a6a', floor2: '#3a3a58', wall: '#6a6a8a', wall2: '#2a2a40', top: '#8a8aa8'},
    cave: {floor: '#7a5a3a', floor2: '#6a4a2e', wall: '#5a3e28', wall2: '#2e1e14', top: '#8a6a48'},
    arena: {floor: '#d8c08a', floor2: '#c4aa74', wall: '#8a7a6a', wall2: '#4a3e34', top: '#a89a88'},
  };
  const O = '#1c1424';
  const tcache = {};
  function tile(ch, theme, frame, variant) {
    const key = ch + theme + frame + variant;
    if (tcache[key]) return tcache[key];
    const c = document.createElement('canvas'); c.width = 16; c.height = 16;
    const g = c.getContext('2d'), P = THEME[theme] || THEME.over, px = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const outdoor = theme === 'over' || theme === 'forest';
    const ground = () => {
      if (outdoor) { px(P.g, 0, 0, 16, 16); const v = variant % 4; for (const [x, y] of [[2 + v, 3], [10, 2 + v], [6, 11], [13 - v, 13], [3, 9 + (v & 1)]]) { px(P.g2, x, y, 1, 2); px(P.g2, x + 1, y + 1); } }
      else { px(P.floor, 0, 0, 16, 16); px(P.floor2, 0, 15, 16, 1); px(P.floor2, 15, 0, 1, 16); if (variant % 3 === 0) px(P.floor2, 4, 6, 3, 1); }
    };
    switch (ch) {
      case ',': ground(); for (const [x, y, col] of [[3, 4, '#ff7aa8'], [11, 6, '#fff07a'], [6, 12, '#ffffff'], [13, 12, '#ff7aa8']]) { px(col, x, y, 2, 2); px('#3a7a2a', x, y + 2, 1, 2); } break;
      case '=': px(P.path || P.floor, 0, 0, 16, 16); for (const [x, y] of [[3, 4], [11, 9], [6, 13], [13, 2]]) px(P.path2 || P.floor2, x, y, 2, 1); break;
      case 'T': ground(); break; // the tree itself is drawn in layers (trunk under, canopy over)
      case 'b': ground(); g.fillStyle = O; g.beginPath(); g.arc(8, 9, 7, 0, 7); g.fill(); g.fillStyle = '#3a9a3a'; g.beginPath(); g.arc(8, 9, 6, 0, 7); g.fill(); px('#7ad06a', 5, 5, 3, 2); px('#2a7a2a', 10, 11, 3, 2); px('#7ad06a', 9, 7, 2, 1); break;
      case 'w': px('#3a88d8', 0, 0, 16, 16); px('#5aa8f0', 0, 0, 16, 2); for (const [x, y] of [[2, 6], [9, 10], [5, 13]]) px('#a8d8ff', (x + frame * 3) % 14, y, 4, 1); break;
      case '^': ground(); px('#a87848', 0, 6, 16, 10); px('#c89868', 0, 6, 16, 3); px(O, 0, 5, 16, 1); px('#7a5030', 2, 11, 3, 3); px('#7a5030', 9, 12, 4, 2); px('#7a5030', 13, 9, 2, 3); break;
      case 'C':
        if (outdoor) { ground(); g.fillStyle = O; g.beginPath(); g.ellipse(8, 9, 8, 7, 0, 0, 7); g.fill(); g.fillStyle = '#9a948a'; g.beginPath(); g.ellipse(8, 9, 7, 6, 0, 0, 7); g.fill(); px('#c8c2b8', 4, 5, 4, 2); }
        else { px(P.wall, 0, 0, 16, 16); for (let y = 0; y < 16; y += 5) { px(P.wall2, 0, y, 16, 1); px(P.wall2, (y * 3) % 16, y, 1, 5); } }
        g.strokeStyle = O; g.lineWidth = 1; g.beginPath(); g.moveTo(5, 4); g.lineTo(8, 8); g.lineTo(6, 11); g.moveTo(8, 8); g.lineTo(12, 9); g.stroke(); break;
      case 'K': ground(); g.fillStyle = O; g.beginPath(); g.ellipse(8, 10, 7, 6, 0, 0, 7); g.fill(); px('#4a3a2a', 3, 4, 10, 2); break;
      case 'o': ground(); g.fillStyle = O; g.beginPath(); g.arc(8, 9, 7, 0, 7); g.fill(); g.fillStyle = '#9a9aaa'; g.beginPath(); g.arc(8, 9, 6, 0, 7); g.fill(); g.fillStyle = '#3a88d8'; g.beginPath(); g.arc(8, 9, 4, 0, 7); g.fill(); px('#a8d8ff', 6, 7, 2, 1); break;
      case 'X': {
        const P2 = outdoor ? THEME.dun : P;
        px(P2.wall, 0, 0, 16, 16); px(P2.top, 0, 0, 16, 3);
        for (let y = 4; y < 16; y += 4) { px(P2.wall2, 0, y, 16, 1); for (let x = (y / 4) % 2 ? 0 : 4; x < 16; x += 8) px(P2.wall2, x, y - 3, 1, 3); }
        break;
      }
      case 'p': px('#0c0a14', 0, 0, 16, 16); px((P.floor2 || '#333'), 0, 0, 16, 3); px('#1c1a28', 0, 3, 16, 2); break;
      case 'i': ground(); px(O, 5, 7, 6, 9); px('#8a7a6a', 6, 8, 4, 8); { const f = frame % 2; px('#ff8a3a', 5 - f, 2 + f, 6 + f, 5); px('#ffd34d', 6, 3 + f, 4, 3); px('#fff8c8', 7, 4 + f, 2, 1); } break;
      case 'u': px(P.floor || '#555', 0, 0, 16, 16); for (let y = 2; y < 16; y += 4) { px(P.top || '#999', 1, y, 14, 2); px(P.wall2 || '#222', 1, y + 2, 14, 2); } break;
      case 'L': case 'B': case 'D': case 'G': case 'g': {
        const P2 = outdoor ? THEME.dun : P;
        px(P2.wall, 0, 0, 16, 16);
        if (ch === 'g') { px(O, 2, 2, 12, 14); break; }
        px(O, 2, 2, 12, 14); px(ch === 'L' ? '#8a5a2a' : ch === 'B' ? '#6a2a3a' : '#5a5a6a', 3, 3, 10, 13);
        if (ch === 'L') { px('#ffd34d', 6, 7, 4, 4); px(O, 7, 8, 2, 2); px(O, 7.5, 10, 1, 2); }
        if (ch === 'B') { px('#c8a040', 5, 5, 6, 6); px(O, 6, 7, 1, 1); px(O, 9, 7, 1, 1); px(O, 7, 9, 2, 1); }
        if (ch === 'G') { px('#c8c8d8', 4, 6, 8, 4); px('#3a88d8', 7, 7, 2, 2); }
        break;
      }
      default: ground();
    }
    return (tcache[key] = c);
  }
  // trees: trunk with the tile, canopy drawn after the characters so you can walk behind them
  function treeCanopy(theme) {
    const key = 'canopy' + theme;
    if (tcache[key]) return tcache[key];
    const P = THEME[theme] || THEME.over, c = document.createElement('canvas'); c.width = 20; c.height = 22;
    const g = c.getContext('2d');
    g.fillStyle = O; g.beginPath(); g.arc(10, 9, 10, 0, 7); g.fill();
    g.fillStyle = P.tree; g.beginPath(); g.arc(10, 9, 9, 0, 7); g.fill();
    g.fillStyle = P.tree2; g.beginPath(); g.arc(8, 7, 5, 0, 7); g.fill();
    g.fillStyle = '#a8e07a'; g.fillRect(6, 4, 3, 2);
    g.fillStyle = O; g.fillRect(8, 17, 4, 5); g.fillStyle = P.trunk; g.fillRect(9, 17, 2, 5);
    return (tcache[key] = c);
  }
  // a house is drawn once per 3 × 3 block
  function house(roof = '#c84a3a') {
    const key = 'house' + roof;
    if (tcache[key]) return tcache[key];
    const c = document.createElement('canvas'); c.width = 48; c.height = 48;
    const g = c.getContext('2d'), px = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    px(O, 3, 22, 42, 25); px('#efe2c4', 4, 23, 40, 23); px('#d8c8a4', 4, 40, 40, 6);
    for (let x = 4; x < 44; x += 6) px('#d8c8a4', x, 23, 1, 17);
    g.fillStyle = O; g.beginPath(); g.moveTo(0, 25); g.lineTo(24, 1); g.lineTo(48, 25); g.fill();
    g.fillStyle = roof; g.beginPath(); g.moveTo(3, 23); g.lineTo(24, 4); g.lineTo(45, 23); g.fill();
    g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 9; y < 23; y += 4) g.fillRect(0, y, 48, 1);
    px(O, 19, 30, 10, 16); px('#8a5a32', 20, 31, 8, 15); px('#ffd34d', 25, 38, 2, 2);
    for (const x of [7, 33]) { px(O, x - 1, 27, 10, 9); px('#8cc8ff', x, 28, 8, 7); px(O, x + 3, 28, 1, 7); px('#5aa83a', x - 1, 36, 10, 2); }
    return (tcache[key] = c);
  }

  // ---- small things ----
  function item(name, t = 0) {
    const key = 'item' + name + (name === 'rupee' || name === 'rupee5' ? Math.floor(t / 10) % 2 : '');
    if (tcache[key]) return tcache[key];
    const c = document.createElement('canvas'); c.width = 12; c.height = 12;
    const g = c.getContext('2d'), px = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    if (name === 'heart') { const H = ['.oo..oo.', 'orrooRro', 'orrrrrro', 'orrrrrro', '.orrrro.', '..orro..', '...oo...']; H.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') px(ch === 'o' ? O : ch === 'R' ? '#ffb0b0' : '#e83a4a', x + 2, y + 3); })); }
    if (name === 'rupee' || name === 'rupee5') { const col = name === 'rupee' ? '#3ad86a' : '#4a8aff', hi = Math.floor(t / 10) % 2; px(O, 4, 1, 4, 10); px(O, 3, 2, 6, 8); px(col, 4, 2, 4, 8); px(hi ? '#ffffff' : '#c8ffd8', 5, 3, 1, 4); }
    if (name === 'arrows') { for (let i = 0; i < 3; i++) { px('#8a5a2a', 2 + i * 3, 3, 1, 8); px('#c8c8d8', 1 + i * 3, 1, 3, 2); px('#e8e0c8', 1 + i * 3, 10, 3, 1); } }
    if (name === 'bombsP' || name === 'bombs') { g.fillStyle = O; g.beginPath(); g.arc(6, 7, 5, 0, 7); g.fill(); g.fillStyle = '#3a3a6a'; g.beginPath(); g.arc(6, 7, 4, 0, 7); g.fill(); px('#8a8ac8', 4, 5, 2, 2); px('#c8a040', 6, 1, 2, 2); px('#ff8a3a', 8, 0, 2, 2); }
    if (name === 'key') { px(O, 3, 1, 6, 6); px('#ffd34d', 4, 2, 4, 4); px(O, 5, 3, 2, 2); px('#ffd34d', 5, 6, 2, 5); px('#ffd34d', 7, 8, 2, 1); px('#ffd34d', 7, 10, 2, 1); }
    if (name === 'bow') { g.strokeStyle = O; g.lineWidth = 3; g.beginPath(); g.arc(2, 6, 7, -1.1, 1.1); g.stroke(); g.strokeStyle = '#a8763a'; g.lineWidth = 1.5; g.beginPath(); g.arc(2, 6, 7, -1.1, 1.1); g.stroke(); px('#e8e0c8', 5, 0, 1, 12); }
    if (name === 'boomerang') { px(O, 1, 1, 10, 4); px(O, 1, 1, 4, 10); px('#c8763a', 2, 2, 8, 2); px('#c8763a', 2, 2, 2, 8); px('#ffd34d', 2, 2, 2, 2); }
    if (name === 'heart' + 'c' || name === 'relic') { px(O, 2, 1, 8, 10); px('#ff6a3a', 3, 2, 6, 8); px('#ffd34d', 4, 3, 4, 4); px('#fff8c8', 5, 4, 1, 2); }
    return (tcache[key] = c);
  }
  const api = {MAPS, PAL, sprite, hero, tile, treeCanopy, house, item, THEME, paint};
  root.ValeArt = api;
})(typeof self !== 'undefined' ? self : this);
