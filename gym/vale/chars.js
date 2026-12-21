// Ember Vale characters, placed pixel by pixel like handheld RPG sprites (24 × 32 art pixels): big heads,
// two- and three-tone shading, and single pixels that read as things (a gold buckle, an amulet gem with a
// glint, leather wristbands with a stud, boot cuffs and soles). Four-frame walk cycles and an action pose.
// One body system makes the hero, the villagers, the princess, the archer and the knight.
(function (root) {
  const W = 24, H = 32, cache = {};
  const LOOKS = {
    hero: {skin: ['#ffe4c8', '#f2b890', '#c8805a'], hair: ['#f0a050', '#b8602a', '#7a3418'], top: ['#ff9a6a', '#e0503a', '#a02a28', '#6a1a20'], belt: ['#a0703e', '#5a3618'], gold: ['#ffe070', '#c89020'],
      legs: ['#f4ead2', '#cabb92', '#8a7a5a'], boots: ['#b07a46', '#6a4022', '#3a2212'], cape: ['#7a9aff', '#3a52c0', '#1e2a7a'], scarf: ['#9afce6', '#3ac8b0', '#1a7a78'], gem: '#4af0c8', eye: '#2a1830', iris: '#3a6ac8', hair_style: 'spiky', wrist: true, amulet: true, pouch: true},
    elder: {skin: ['#ffe2c8', '#eab894', '#b88060'], hair: ['#ffffff', '#dcdce8', '#a8a8bc'], top: ['#a8b4ff', '#5a64c8', '#363c8a', '#22265a'], belt: ['#d8b060', '#8a6a2a'], gold: ['#ffe070', '#c89020'],
      legs: null, robe: true, boots: ['#8a6a4a', '#5a4030', '#2e2016'], cape: null, scarf: null, gem: '#7ae0ff', eye: '#2a1830', iris: '#4a4a6a', hair_style: 'elder', beard: true, staff: true},
    girl: {skin: ['#ffe4cc', '#f4c098', '#cc8a64'], hair: ['#ffb060', '#e8743a', '#a8441e'], top: ['#9af0a8', '#3aa86a', '#1e6a42', '#103e26'], belt: ['#fff4dc', '#d8c8a4'], gold: ['#ffe070', '#c89020'],
      legs: null, robe: true, apron: true, boots: ['#a07040', '#6a4426', '#3a2414'], cape: null, scarf: null, gem: '#ff7ab0', eye: '#2a1830', iris: '#3a8a4a', hair_style: 'bob'},
    heir: {skin: ['#ffeada', '#f6c8aa', '#d09278'], hair: ['#fff0a0', '#f0c850', '#b88a20'], top: ['#ffc0e0', '#e86aa8', '#a83a78', '#6a1e4a'], belt: ['#ffe070', '#c89020'], gold: ['#ffe070', '#c89020'],
      legs: null, robe: true, gown: true, boots: ['#ffe070', '#c89020', '#7a5410'], cape: null, scarf: null, gem: '#4af0c8', eye: '#2a1830', iris: '#3a7ac8', hair_style: 'long', crown: true, amulet: true},
    archer: {skin: ['#e8c0a0', '#c89878', '#8a6048'], hair: ['#6aaa5a', '#3a6a3a', '#1e3a22'], top: ['#6aaa5a', '#3a6a3a', '#23442a', '#142a18'], belt: ['#8a6a3a', '#4a3218'], gold: ['#d8c070', '#8a7030'],
      legs: ['#6a5a44', '#4a3e30', '#2a221a'], boots: ['#5a4430', '#3a2a1c', '#1e140c'], cape: null, scarf: null, gem: '#ffd34d', eye: '#ffd860', iris: '#ffd860', hair_style: 'hood', quiver: true},
    knight: {skin: ['#e8eef8', '#b8c2d4', '#6a7490'], hair: ['#e8eef8', '#b8c2d4', '#6a7490'], top: ['#f4f8ff', '#b8c2d4', '#7a849c', '#4a5268'], belt: ['#8a2a2a', '#5a1818'], gold: ['#ffd34d', '#b88a1a'],
      legs: ['#c8d0e0', '#8a94a8', '#4a5268'], boots: ['#8a94a8', '#5a6478', '#2e3444'], cape: ['#e05050', '#a82a2a', '#5a1414'], scarf: null, gem: '#ff5030', eye: '#ff5030', iris: '#ff5030', hair_style: 'helmet', armor: true},
  };

  function draw(look, face, frame, act, extra = {}) {
    return Pix.make(W, H, (g) => {
      const R = (x, y, w, h, c) => { if (c) { g.fillStyle = c; g.fillRect(x, y, w, h); } }, P = (x, y, c) => R(x, y, 1, 1, c);
      const L = look, side = face === 'left' || face === 'right', up = face === 'up';
      if (face === 'left') { g.translate(W, 0); g.scale(-1, 1); }
      const walk = act ? 0 : frame, b = walk === 1 || walk === 3 ? -1 : 0;         // body bob on the passing frames
      const [S1, S2, S3] = L.skin, [H1, H2, H3] = L.hair, [T1, T2, T3, T4] = L.top, [B1, B2] = L.belt, [G1, G2] = L.gold;
      if (side) return drawSide(g, R, P, L, walk, b, act, extra);

      // ---- facing you (down) or away (up) ----
      // cape behind the body
      if (L.cape) { const [C1, C2, C3] = L.cape; R(6, 16 + b, 12, up ? 10 : 9, up ? C2 : C3); if (!up) { R(6, 16 + b, 2, 9, C2); R(16, 16 + b, 2, 9, C3); } }
      // legs and boots (or a robe to the floor)
      const lift = [walk === 1 ? 1 : 0, walk === 3 ? 1 : 0];
      if (L.robe) {
        const [O1, O2, O3] = L.boots;
        R(9 - (walk === 1 ? 1 : 0), 29, 3, 2, O2); R(13 + (walk === 3 ? 1 : 0), 29, 3, 2, O2); P(9, 29, O1); P(14, 29, O1);
        const wide = L.gown ? 2 : 1;
        R(7 - wide, 22 + b, 10 + wide * 2, 8 - b, T2); R(7 - wide, 22 + b, 2, 8 - b, T1); R(15 + wide, 22 + b, 2, 8 - b, T3); R(7 - wide, 29, 10 + wide * 2, 1, T4);
        for (const fx of [10, 13]) R(fx, 24 + b, 1, 5, T3);
        if (L.gown) { R(5, 27, 14, 1, L.gold[0]); for (let x = 6; x < 18; x += 3) P(x, 28, '#ffffff'); }
        if (L.apron && !up) { R(9, 21 + b, 6, 8, '#fff4dc'); R(14, 21 + b, 1, 8, '#d8c8a4'); P(11, 24 + b, '#ff9ac0'); }
      } else {
        const [L1, L2, L3] = L.legs, [O1, O2, O3] = L.boots;
        [[8, lift[0]], [13, lift[1]]].forEach(([x, l]) => {
          R(x, 24, 3, 4 - l, L2); R(x, 24, 1, 4 - l, L1); R(x + 2, 24, 1, 4 - l, L3);
          R(x - 1, 28 - l, 4, 1, O1); R(x - 1, 29 - l, 4, 2, O2); P(x, 29 - l, O1); R(x - 1, 31 - l, 4, 1, O3);
          if (L.armor) P(x + 1, 25, '#ffffff');
        });
      }
      // Subtle, independently selectable body silhouettes; physics is unchanged.
      const shoulder=L.body==='broad'?1:0,hip=L.body==='curved'?1:0,straight=L.body==='straight';
      R(8-shoulder,15+b,8+shoulder*2,4,T2);R(8,19+b,8,2,T2);
      R(9-shoulder,15+b,1,4,T1);R(15+shoulder,15+b,1,4,T3);R(15,19+b,1,2,T3);R(8,20+b,8,1,T3);
      if (L.armor) { R(8, 15 + b, 8, 2, T1); P(9, 18 + b, '#ffffff'); R(11, 17 + b, 2, 3, L.cape ? L.cape[1] : T3); P(11, 17 + b, G1); }
      if (!up && !L.armor && !L.robe) { P(11, 15 + b, S2); P(12, 15 + b, S2); P(11, 16 + b, S3); }
      if (!up && L.amulet) { P(10, 16 + b, G2); P(13, 16 + b, G2); P(10, 15 + b, G1); P(13, 15 + b, G1); R(11, 17 + b, 2, 2, L.gem); P(11, 17 + b, '#ffffff'); P(12, 18 + b, '#1a7a68'); }
      // belt, buckle and pouch, then the tunic skirt
      R(7+(straight?1:0)-hip,21+b,10-(straight?2:0)+hip*2,1,B2); R(7+(straight?1:0)-hip,21+b,4,1,B1);
      if (!up) { R(11, 21 + b, 2, 1, G1); P(12, 21 + b, G2); }
      if (L.pouch) { R(up ? 7 : 14, 21 + b, 2, 2, B1); P(up ? 7 : 14, 22 + b, B2); }
      if (!L.robe) { const x=7+(straight?1:0)-hip,w=10-(straight?2:0)+hip*2;R(x,22+b,w,2,T2);P(9,22+b,T3);P(12,23+b,T3);P(14,22+b,T3);R(x,24+b,w,1,T4);R(x,22+b,1,2,T1); }
      if (up && L.cape) { const [C1, C2, C3] = L.cape; R(7, 15 + b, 10, 10, C2); R(7, 15 + b, 1, 10, C1); R(16, 15 + b, 1, 10, C3); R(10, 17 + b, 1, 7, C3); R(13, 18 + b, 1, 6, C3); R(7, 25 + b, 10, 1, C3); }
      // arms swing opposite the legs; wristbands with a gold stud
      const sw = walk === 1 ? 1 : walk === 3 ? -1 : 0;
      [[5-shoulder, sw], [17+shoulder, -sw]].forEach(([x, dy], k) => {
        const reach = act && k === 1 && !up ? 2 : 0;
        R(x, 15 + b, 2, 3, T2); R(x, 15 + b, 2, 1, T1); P(k ? x + 1 : x, 16 + b, T3);
        if (L.armor) { R(x - 1, 14 + b, 4, 2, T1); P(x - 1, 15 + b, T3); }
        R(x, 18 + b + dy + reach, 2, 2, L.armor ? T2 : S2); P(k ? x + 1 : x, 19 + b + dy + reach, L.armor ? T3 : S3);
        if (L.wrist) { R(x, 20 + b + dy + reach, 2, 1, B1); P(x, 20 + b + dy + reach, G1); }
        R(x, 21 + b + dy + reach, 2, 2, L.armor ? T3 : S1); P(x + 1, 22 + b + dy + reach, L.armor ? T4 : S2);
      });
      if(L.workApron){R(9,18+b,6,4,L.workApron[0]);R(8,22+b,8,5,L.workApron[0]);R(15,22+b,1,5,L.workApron[1]);R(8,27+b,8,1,L.workApron[1]);if(!up){P(10,19+b,G1);P(13,19+b,G2);R(10,24+b,4,1,L.workApron[1]);}}
      if(L.book&&!up){R(3,18+b,5,6,'#503244');R(4,19+b,4,4,'#a97447');R(5,20+b,2,2,'#eadcb6');R(3,24+b,5,1,'#eee0c5');}
      if(L.basket&&!up){R(16,21+b,6,5,'#996b3c');R(17,20+b,4,1,'#d8aa67');R(18,21+b,2,1,'#73b358');R(17,23+b,4,1,'#d5a65d');P(16,25+b,'#694c2f');}
      if (L.staff && !up) { R(19, 6 + b, 1, 24, '#8a5a2a'); P(19, 6 + b, '#c8945a'); R(18, 3 + b, 3, 3, L.gem); P(18, 3 + b, '#ffffff'); }
      if (L.quiver && up) { R(13, 14 + b, 3, 9, '#7a4a24'); R(13, 13 + b, 1, 2, '#e8e0c8'); R(15, 12 + b, 1, 3, '#e8e0c8'); }
      if (extra.bow && !up) { R(19, 13 + b, 1, 12, '#a8763a'); P(18, 13 + b, '#a8763a'); P(18, 24 + b, '#a8763a'); R(18, 14 + b, 1, 10, extra.aim ? '#ffffff' : null); if (extra.aim) { R(13, 18 + b, 6, 1, '#c8945a'); P(12, 18 + b, '#e8eef8'); } }
      // scarf with a tail
      if (L.scarf) { const [F1, F2, F3] = L.scarf; R(7, 13 + b, 10, 2, F2); R(8, 13 + b, 4, 1, F1); R(7, 14 + b, 10, 1, F3); if (!up) { R(15, 15 + b, 2, 3, F2); P(16, 17 + b, F3); } else { R(11, 15 + b, 2, 2, F2); R(10, 17 + b, 1, 3 + (walk % 2), F3); R(13, 17 + b, 1, 2 + ((walk + 1) % 2), F2); } }
      // head
      if (L.hair_style === 'helmet') {
        R(6, 3 + b, 12, 11, T2); R(7, 3 + b, 3, 6, T1); R(17, 4 + b, 1, 9, T3); R(6, 12 + b, 12, 2, T3); P(8, 4 + b, '#ffffff');
        if (!up) { R(7, 8 + b, 10, 2, '#1a1226'); P(9, 8 + b, L.eye); P(14, 8 + b, L.eye); for (let x = 8; x < 16; x += 2) P(x, 11 + b, T3); }
        const [C1, C2] = L.cape; R(11, 0 + b, 2, 3, C1); R(10, 1 + b, 4, 2, C2); P(13, 0 + b, C1); R(up ? 11 : 12, 3 + b, 2, 1, C2);
        return;
      }
      if (L.hair_style === 'hood') {
        R(5, 2 + b, 14, 12, T2); R(6, 2 + b, 4, 8, T1); R(17, 3 + b, 2, 10, T3); R(5, 13 + b, 14, 2, T3);
        if (!up) { R(8, 6 + b, 8, 7, '#1a1420'); R(9, 11 + b, 6, 2, S3); P(10, 9 + b, L.eye); P(13, 9 + b, L.eye); P(11, 9 + b, '#ffffff'); }
        else { R(10, 3 + b, 4, 9, T3); }
        return;
      }
      R(7, 5 + b, 10, 8, S2); R(8, 6 + b, 4, 2, S1); R(16, 6 + b, 1, 6, S3); R(9, 12 + b, 6, 1, S3);
      P(6, 9 + b, S2); P(6, 10 + b, S3); P(17, 9 + b, S3); P(17, 10 + b, S3);
      if (!up) {
        for (const ex of [9, 13]) { R(ex, 8 + b, 2, 3, L.eye); P(ex + 1, 8 + b, '#ffffff'); P(ex, 10 + b, L.iris); }
        R(11, 11 + b, 2, 1, S3); P(8,10+b,S2); P(15,10+b,S2);
        if (L.hair_style !== 'elder') { R(9, 7 + b, 2, 1, H3); R(13, 7 + b, 2, 1, H3); }
      }
      // hair
      const st = L.hair_style;
      if (st === 'spiky') {
        R(6, 2 + b, 12, 5, H2); R(7, 1 + b, 10, 1, H2); P(8, 0 + b, H2); P(11, 0 + b, H1); P(12, 0 + b, H2); P(15, 0 + b, H2); P(16, 1 + b, H3); P(5, 3 + b, H2); P(18, 3 + b, H3);
        R(8, 2 + b, 4, 1, H1); R(9, 3 + b, 2, 1, H1); R(14, 3 + b, 3, 3, H3); R(6, 6 + b, 12, 1, H3);
        R(6, 5 + b, 1, 5, H2); R(17, 5 + b, 1, 5, H3);
        if (!up) { P(7, 7 + b, H2); P(12, 7 + b, H3); P(16, 7 + b, H3); P(10, 6 + b, H2); }
        else { R(6, 7 + b, 12, 5, H2); R(8, 7 + b, 2, 4, H1); R(15, 7 + b, 2, 5, H3); P(11, 11 + b, H3); P(12, 10 + b, H1); }
      } else if (st === 'bob' || st === 'long') {
        const len = st === 'long' ? 16 : 10;
        R(6, 2 + b, 12, 5, H2); R(7, 1 + b, 10, 1, H2); R(8, 2 + b, 4, 1, H1); R(6, 6 + b, 12, 1, H3);
        R(5, 5 + b, 2, len - 4, H2); R(17, 5 + b, 2, len - 4, H3); P(5, 5 + b, H1);
        if (up) { R(6, 6 + b, 12, len - 5, H2); R(8, 7 + b, 2, len - 7, H1); R(16, 7 + b, 1, len - 6, H3); }
        if (st === 'bob') { R(16, 2 + b, 3, 2, L.gem); P(17, 2 + b, '#ffffff'); }
      } else if(st==='braids'){
        R(6,2+b,12,5,H2);R(7,1+b,10,1,H2);R(8,2+b,4,1,H1);R(6,6+b,12,1,H3);
        for(const x of [5,17]){R(x,5+b,2,9,H2);R(x,12+b,2,6,H3);for(let y=7;y<17;y+=3)P(x+(x===5?0:1),y+b,H1);R(x,15+b,2,1,L.hairTie||L.gem);}
        if(up){R(7,6+b,10,9,H2);R(8,7+b,2,7,H1);R(15,7+b,1,8,H3);}
      } else if(st==='bun'){
        R(9,0+b,6,3,H2);R(10,0+b,3,1,H1);R(6,3+b,12,4,H2);R(8,3+b,4,1,H1);P(6,7+b,H3);P(17,7+b,H3);
        if(up){R(7,6+b,10,7,H2);R(10,8+b,4,4,H1);R(10,12+b,4,1,H3);}
      } else if(st==='buzz'){
        R(7,3+b,10,3,H2);R(8,3+b,8,1,H1);R(6,5+b,2,3,H3);R(16,5+b,2,3,H3);if(up)R(7,6+b,10,7,H2);
      } else if(st==='curls'){
        R(6,2+b,12,6,H2);for(const [x,y] of [[5,4],[6,1],[9,0],[12,1],[15,0],[17,2],[18,5],[5,7],[17,7]]){R(x,y+b,2,2,H3);P(x,y+b,H1);}if(up){R(6,7+b,12,6,H2);for(let x=7;x<17;x+=3)P(x,10+b,H1);}
      } else if(st==='mohawk'){
        R(7,4+b,10,2,H3);R(10,1+b,4,6,H2);R(11,0+b,2,5,H1);P(13,0+b,H2);if(up)R(10,6+b,4,7,H2);
      } else if(st==='tendrils'){
        R(7,2+b,10,5,H2);R(9,0+b,2,5,H1);R(13,0+b,2,5,H1);R(5,4+b,2,8,H2);R(17,4+b,2,8,H3);R(4,8+b,2,7,H1);R(18,8+b,2,7,H2);R(5,14+b,1,3,H3);R(18,14+b,1,3,H3);if(up){R(7,6+b,10,8,H2);R(10,7+b,2,8,H1);}
      } else if (st === 'elder') {
        R(7, 3 + b, 10, 3, H1); R(6, 5 + b, 2, 6, H2); R(16, 5 + b, 2, 6, H3); P(8, 3 + b, '#ffffff');
        if (up) { R(7, 5 + b, 10, 8, H2); R(8, 5 + b, 3, 6, H1); R(15, 6 + b, 2, 7, H3); }
        if (!up) { R(9, 7 + b, 2, 1, H2); R(13, 7 + b, 2, 1, H2); }
        if (L.beard && !up) { R(8, 11 + b, 8, 5, H1); R(9, 15 + b, 6, 2, H2); R(15, 11 + b, 1, 5, H3); P(11, 11 + b, S3); P(12, 11 + b, S3); }
      }
      if(L.headband){R(6,5+b,12,1,L.headband[0]);R(6,6+b,12,1,L.headband[1]);if(!up)P(11,5+b,G1);}
      if(!up){
        if(L.glasses){for(const x of [8,12]){R(x,8+b,4,1,L.glasses);R(x,10+b,4,1,L.glasses);P(x,9+b,L.glasses);P(x+3,9+b,L.glasses);}P(11,9+b,L.glasses);P(12,9+b,L.glasses);}
        if(L.freckles){P(8,11+b,S3);P(10,10+b,S3);P(15,11+b,S3);}
        if(L.shortBeard){R(8,11+b,8,2,H3);R(9,13+b,6,1,H2);R(11,11+b,2,1,S3);}
        if(L.earring){P(6,10+b,L.earring);P(17,11+b,L.earring);}
      }
      if (L.crown) { R(8, 0 + b, 8, 2, L.gold[0]); P(8, -1 + b, L.gold[0]); P(11, -1 + b, L.gold[0]); P(12, -1 + b, L.gold[0]); P(15, -1 + b, L.gold[0]); P(11, 1 + b, L.gem); P(12, 1 + b, L.gem); R(8, 1 + b, 8, 1, L.gold[1]); P(11, 0 + b, '#ffffff'); }
    }, {ss: 1, levels: 256, dither: 0, inkMix: 0.6});
  }

  // ---- in profile (facing right; left is mirrored) ----
  function drawSide(g, R, P, L, walk, b, act, extra) {
    const [S1, S2, S3] = L.skin, [H1, H2, H3] = L.hair, [T1, T2, T3, T4] = L.top, [B1, B2] = L.belt, [G1, G2] = L.gold;
    // stride: contact (feet apart), passing (together, one lifted)
    const stride = [[-3, 3], [-1, 1], [3, -3], [1, -1]][walk], liftF = walk === 1 ? 1 : 0, liftB = walk === 3 ? 1 : 0;
    if (L.cape) { const [C1, C2, C3] = L.cape; const fl = walk % 2; R(5 - fl, 16 + b, 5, 10, C3); R(6 - fl, 16 + b, 3, 9, C2); P(5 - fl, 25 + b, C3); }
    if (L.scarf) { const [F1, F2, F3] = L.scarf; const fl = walk % 2 ? 1 : 0; R(3, 13 + b + fl, 6, 2, F2); R(3, 14 + b + fl, 6, 1, F3); P(2, 15 + b + fl, F3); P(4, 13 + b + fl, F1); }
    if (L.robe) {
      const [O1, O2] = L.boots; R(10 + stride[1], 29, 4, 2, O2); R(11 + stride[0], 29, 4, 2, O2); P(14 + stride[0], 29, O1);
      R(8, 22 + b, 9, 8 - b, T2); R(8, 22 + b, 2, 8 - b, T1); R(15, 22 + b, 2, 8 - b, T3); R(8, 29, 9, 1, T4); if (L.gown) { R(7, 22 + b, 11, 8 - b, T2); R(7, 27, 11, 1, G1); }
    } else {
      const [L1, L2, L3] = L.legs, [O1, O2, O3] = L.boots;
      [[stride[1], liftB, L3], [stride[0], liftF, L2]].forEach(([dx, l, col]) => {
        const x = 11 + dx; R(x, 24, 3, 4 - l, col); R(x, 24, 1, 4 - l, L1);
        R(x - 1, 28 - l, 5, 1, O1); R(x - 1, 29 - l, 5, 2, O2); P(x + 3, 29 - l, O1); R(x - 1, 31 - l, 5, 1, O3);
      });
    }
    const sh=L.body==='broad'?1:0,hip=L.body==='curved'?1:0; R(9-sh,15+b,7+sh,4,T2);R(9,19+b,7,2,T2);R(9-sh,15+b,2,4,T1);R(15,15+b,1,6,T3);R(9,20+b,7,1,T3);
    if (L.armor) { R(9, 15 + b, 7, 2, T1); P(10, 17 + b, '#ffffff'); }
    if (L.amulet) { P(15, 16 + b, G2); R(15, 17 + b, 1, 2, L.gem); }
    R(8-hip,21+b,9+hip,1,B2); R(14,21+b,2,1,G1); if (L.pouch) R(9, 21 + b, 2, 2, B1);
    if (!L.robe) { R(8-hip,22+b,9+hip,2,T2);P(11,23+b,T3);R(8-hip,24+b,9+hip,1,T4); }
    if (L.quiver) { R(7, 14 + b, 3, 9, '#7a4a24'); R(7, 12 + b, 1, 3, '#e8e0c8'); R(9, 11 + b, 1, 4, '#e8e0c8'); }
    // the near arm swings; in the action pose it reaches forward
    const ax = act ? 15 : [14, 12, 10, 12][walk], ay = act ? 17 : 18;
    R(11, 15 + b, 3, 3, T2); R(11, 15 + b, 3, 1, T1);
    if (L.armor) { R(10, 14 + b, 5, 2, T1); }
    R(ax - (act ? 2 : 0), ay + b, act ? 4 : 2, 2, L.armor ? T2 : S2); if (L.wrist) R(ax + (act ? 1 : 0), ay + b + (act ? 0 : 2), act ? 1 : 2, act ? 2 : 1, B1);
    R(ax + (act ? 2 : 0), ay + b + (act ? 0 : 3), 2, 2, L.armor ? T3 : S1);
    if (extra.bow) { R(17, 12 + b, 1, 13, '#a8763a'); P(16, 12 + b, '#a8763a'); P(16, 24 + b, '#a8763a'); R(16, 13 + b, 1, 11, extra.aim ? null : '#f0e8d0'); if (extra.aim) { R(10, 18 + b, 8, 1, '#c8945a'); P(18, 18 + b, '#e8eef8'); R(12, 13 + b, 1, 5, '#f0e8d0'); R(12, 19 + b, 1, 5, '#f0e8d0'); } }
    if(L.workApron){R(11,18+b,5,4,L.workApron[0]);R(10,22+b,7,5,L.workApron[0]);R(16,22+b,1,5,L.workApron[1]);R(10,27+b,7,1,L.workApron[1]);}
    if(L.book){R(16,18+b,5,6,'#503244');R(17,19+b,3,4,'#a97447');R(17,24+b,4,1,'#eee0c5');}
    if(L.basket){R(17,21+b,6,5,'#996b3c');R(18,20+b,4,1,'#d8aa67');P(20,21+b,'#73b358');R(18,23+b,4,1,'#d5a65d');}
    if (L.scarf) { const [F1, F2, F3] = L.scarf; R(9, 13 + b, 7, 2, F2); R(10, 13 + b, 3, 1, F1); R(9, 14 + b, 7, 1, F3); }
    // head in profile
    if (L.hair_style === 'helmet') {
      R(8, 3 + b, 10, 11, T2); R(9, 3 + b, 3, 6, T1); R(8, 12 + b, 10, 2, T3); R(13, 8 + b, 5, 2, '#1a1226'); P(16, 8 + b, L.eye);
      const [C1, C2] = L.cape; R(10, 0 + b, 3, 3, C1); R(7, 1 + b, 4, 3, C2); P(6, 3 + b, C2); return;
    }
    if (L.hair_style === 'hood') { R(7, 2 + b, 11, 12, T2); R(8, 2 + b, 3, 8, T1); R(7, 12 + b, 11, 2, T3); R(13, 6 + b, 5, 7, '#1a1420'); R(14, 11 + b, 4, 2, S3); P(16, 9 + b, L.eye); P(4, 10 + b, T2); R(5, 9 + b, 2, 4, T3); return; }
    R(10, 5 + b, 8, 8, S2); R(11, 6 + b, 3, 2, S1); P(18, 9 + b, S2); P(18, 10 + b, S3); R(11, 12 + b, 6, 1, S3);
    R(15, 8 + b, 2, 3, L.eye); P(16, 8 + b, '#ffffff'); P(15, 10 + b, L.iris); R(16, 11 + b, 2, 1, S3); P(14,10+b,S2);
    P(12, 9 + b, S3); P(12, 10 + b, S3);
    const st = L.hair_style;
    if (st === 'spiky') {
      R(8, 2 + b, 9, 5, H2); R(9, 1 + b, 7, 1, H2); P(10, 0 + b, H1); P(14, 0 + b, H2); P(7, 2 + b, H2); P(6, 3 + b, H2); P(5, 4 + b, H3);
      R(7, 4 + b, 4, 7, H2); R(7, 9 + b, 3, 2, H3); P(6, 6 + b, H2); P(6, 8 + b, H3); R(10, 2 + b, 4, 1, H1); R(15, 6 + b, 2, 1, H3); P(17, 5 + b, H2); P(16, 7 + b, H2);
      R(14, 7 + b, 1, 1, H3);
    } else if (st === 'bob' || st === 'long') {
      const len = st === 'long' ? 16 : 10;
      R(8, 2 + b, 9, 5, H2); R(9, 2 + b, 4, 1, H1); R(7, 4 + b, 5, len - 2, H2); R(7, 5 + b, 1, len - 4, H1); R(11, 6 + b, 1, len - 5, H3); P(16, 6 + b, H2);
      if (st === 'bob') { R(12, 2 + b, 3, 2, L.gem); P(13, 2 + b, '#ffffff'); }
    } else if(st==='braids'){R(8,2+b,9,5,H2);R(9,2+b,4,1,H1);R(7,5+b,3,12,H2);R(7,12+b,2,6,H3);for(let y=7;y<17;y+=3)P(7,y+b,H1);R(7,15+b,2,1,L.hairTie||L.gem);}
    else if(st==='bun'){R(6,2+b,5,4,H2);R(7,2+b,3,1,H1);R(8,3+b,9,4,H2);R(9,3+b,3,1,H1);R(8,6+b,3,6,H3);}
    else if(st==='buzz'){R(9,3+b,8,3,H2);R(8,4+b,3,5,H3);R(10,3+b,6,1,H1);}
    else if(st==='curls'){R(8,2+b,9,6,H2);R(7,4+b,5,8,H2);for(const [x,y]of [[7,2],[10,0],[13,1],[15,2],[6,5],[7,8],[10,10]]){R(x,y+b,2,2,H3);P(x,y+b,H1);}}
    else if(st==='mohawk'){R(9,4+b,8,2,H3);R(10,0+b,4,6,H2);R(10,0+b,2,4,H1);R(8,3+b,2,4,H3);}
    else if(st==='tendrils'){R(8,2+b,9,5,H2);R(10,0+b,2,4,H1);R(14,0+b,2,4,H1);R(7,4+b,4,11,H2);R(6,8+b,2,8,H1);R(9,13+b,2,4,H3);}
    else if (st === 'elder') { R(9, 3 + b, 8, 3, H1); R(8, 5 + b, 4, 6, H2); if (L.beard) { R(14, 11 + b, 5, 5, H1); R(15, 15 + b, 3, 2, H2); } }
    if(L.headband){R(8,5+b,9,1,L.headband[0]);R(8,6+b,9,1,L.headband[1]);}
    if(L.glasses){R(14,8+b,4,1,L.glasses);R(14,10+b,4,1,L.glasses);P(14,9+b,L.glasses);P(17,9+b,L.glasses);R(11,8+b,3,1,L.glasses);}
    if(L.freckles){P(14,11+b,S3);P(15,10+b,S3);}
    if(L.shortBeard){R(14,11+b,4,2,H3);R(15,13+b,3,1,H2);}
    if(L.earring)P(12,11+b,L.earring);
    if (L.crown) { R(11, 0 + b, 6, 2, G1); P(11, -1 + b, G1); P(14, -1 + b, G1); P(16, -1 + b, G1); P(14, 1 + b, L.gem); }
    if (L.staff) { R(19, 6 + b, 1, 24, '#8a5a2a'); R(18, 3 + b, 3, 3, L.gem); P(18, 3 + b, '#ffffff'); }
  }

  // ---- creatures ----
  // a slime: jelly shading lit from the top left, a rim of reflected light, bubbles inside; squash and stretch
  function slime(frame, hurt) {
    return Pix.make(26, 22, (g) => {
      const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
      const pal = hurt ? ['#ffffff', '#ffe8e8', '#ffb0b0', '#e86a6a', '#a83a3a', '#6a1a1a'] : ['#f0ffe0', '#b8f490', '#6ad064', '#38a04a', '#1e6a36', '#123e22'];
      const [w, h] = [[20, 14], [23, 11], [16, 18]][frame], cx = 13, top = 21 - h;
      for (let r = 0; r < h; r++) {
        const y = top + r, k = Math.sin(Math.min(1, (r + 1) / (h * 0.62)) * Math.PI / 2), hw = Math.max(1, Math.round(w / 2 * k));
        for (let x = cx - hw; x < cx + hw; x++) {
          const s = (x - cx + hw * 0.3) / hw * 0.55 + r / h * 1.1 + Pix.bayer(x, y) * 0.3;
          R(x, y, 1, 1, pal[Math.max(1, Math.min(5, Math.floor(1 + s * 2.4)))]);
        }
      }
      R(cx - Math.round(w / 2) + 2, 20, w - 4, 1, pal[5]);
      R(cx - w / 2 + 3, top + h - 4, 2, 2, pal[1]);                                  // reflected rim light
      R(cx - 5, top + 2, 3, 2, '#ffffff'); R(cx - 6, top + 4, 1, 2, '#ffffff'); R(cx - 2, top + 1, 1, 1, pal[0]);
      for (const [bx, by] of [[cx + 3, top + h - 6], [cx + 6, top + h - 4]]) { R(bx, by, 2, 2, pal[1]); R(bx, by, 1, 1, '#ffffff'); }
      const ey = top + Math.round(h * 0.42);
      for (const ex of [cx - 5, cx + 2]) { R(ex, ey, 3, 4, '#14241a'); R(ex + 1, ey, 1, 1, '#ffffff'); R(ex, ey + 3, 3, 1, '#2a5a3a'); }
      R(cx - 1, ey + 5, 3, 1, '#14241a'); R(cx, ey + 6, 1, 1, '#c84a4a');
    }, {ss: 1, levels: 256, dither: 0, inkMix: 0.7});
  }
  // shields, by facing: the hero's (blue, gold rim, sun emblem) and the knight's (steel and red, a gold cross)
  function shield(owner, face, dull) {
    const side = face === 'left' || face === 'right', w = side ? 6 : 12, h = 14;
    return Pix.make(w + 2, h + 2, (g) => {
      const R = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(x, y, ww, hh); };
      const base = dull ? ['#c8c8d0', '#9a9aa8', '#6a6a78'] : owner === 'hero' ? ['#8ab0ff', '#3a5ad8', '#1e2a88'] : ['#ff8a7a', '#c83a3a', '#7a1a1a'];
      const rim = dull ? '#b0b0b8' : owner === 'hero' ? '#ffd34d' : '#e8eef8';
      for (let y = 0; y < h; y++) { const shrink = y > h * 0.6 ? Math.round((y - h * 0.6) / (h * 0.4) * (w / 2 - 1)) : 0; for (let x = shrink; x < w - shrink; x++) R(x + 1, y + 1, 1, 1, x === shrink || x === w - shrink - 1 || y === 0 ? rim : x < w / 2 - 1 ? base[0] : x > w / 2 ? base[2] : base[1]); }
      if (side) { R(3, 4, 2, 6, rim); }
      else if (owner === 'hero') { R(5, 4, 4, 4, '#ffd34d'); R(6, 3, 2, 6, '#ffd34d'); R(4, 5, 6, 2, '#ffd34d'); R(6, 5, 2, 2, '#fff8c0'); }
      else { R(6, 3, 2, 9, '#ffd34d'); R(3, 6, 8, 2, '#ffd34d'); }
    }, {ss: 1, levels: 256, dither: 0});
  }

  // public: cached sprites
  // Each named NPC has their own persistent appearance. Skin colour, hair,
  // profession and name are independent, and fantastical residents are ordinary
  // neighbours. No random rolls on room entry, so identities remain recognisable.
  const C=root.ValeCast;
  const skin=key=>C.SKINS[key].colors,hair=key=>C.HAIR[key].colors;
  const civilian=(tone,colour,style,top,options={})=>({...LOOKS.hero,skin:skin(tone),hair:hair(colour),hair_style:style,top,body:'straight',cape:null,scarf:null,amulet:false,pouch:false,wrist:false,gem:'#e1b76b',iris:'#493b44',...options});
  LOOKS.elder={...LOOKS.elder,skin:skin('tan'),body:'straight',scale:.94};
  LOOKS.vaelric=civilian('fair','chestnut','long',['#f2ce93','#b97d43','#79502e','#4a3023'],{body:'broad',book:true,pouch:true,earring:'#ffd480',iris:'#648a95'});
  LOOKS.forgekeeper=civilian('deep','black','buzz',['#b9b4a8','#796d60','#4b403c','#302829'],{body:'broad',workApron:['#925c39','#603923'],shortBeard:true,wrist:true,headband:['#987345','#513623']});
  LOOKS.girl=civilian('brown','black','braids',['#f0a4a6','#bd596d','#7f3448','#502337'],{body:'curved',robe:true,hairTie:'#8af1c9',gem:'#6be1c1',earring:'#ffd480',scale:.90});
  LOOKS.archivist=civilian('deep','black','bun',['#c1e0c5','#699d8e','#386c63','#254d48'],{robe:true,glasses:'#e7c786',book:true,body:'straight',earring:'#e7c786'});
  LOOKS.smith=civilian('fair','auburn','spiky',['#e0b681','#ae7354','#71482e','#493126'],{body:'broad',freckles:true,workApron:['#604b64','#392f40'],wrist:true});
  LOOKS.nahla=civilian('yellow','silver','long',['#d8b7ed','#9871b4','#63457f','#412b56'],{body:'curved',robe:true,scarf:['#faeab6','#ca9c63','#9b6c3c'],earring:'#ace8ff',iris:'#965da8'});
  LOOKS.cook=civilian('tan','black','bob',['#ffdb9b','#c9894e','#8c5439','#513b2b'],{body:'curved',robe:true,apron:true,basket:true,gem:'#e6a8bb'});
  LOOKS.soren=civilian('brown','chestnut','bun',['#9ab4e5','#536f9a','#34476c','#202d49'],{body:'broad',shortBeard:true,pouch:true,scarf:['#f0d181','#c5a051','#836538']});
  LOOKS.aki=civilian('fair','black','bob',['#a5d4d4','#519a9c','#30676b','#204349'],{body:'straight',headband:['#ee9c98','#a94c54'],scarf:['#e9a09e','#bd515c','#74344a'],scale:.92});
  LOOKS.ivara=civilian('green','violet','curls',['#e0c6a1','#b38c62','#73573e','#4f3c2c'],{body:'curved',robe:true,basket:true,earring:'#f4c58b',iris:'#675899'});
  LOOKS.miroven=civilian('blue','silver','mohawk',['#cfb5ec','#9776b7','#60477f','#403054'],{body:'broad',cape:['#b3dfde','#69b3b1','#3e7578'],pouch:true,headband:['#f5df8b','#af883f'],iris:'#406d94'});
  LOOKS.shrineforge=civilian('brown','silver','braids',['#bac6d9','#758ca5','#4c5e71','#303f51'],{body:'straight',workApron:['#ac7854','#684c35'],hairTie:'#7adbc0',gem:'#9ce7dc',wrist:true,scale:.95});
  LOOKS.shaman=civilian('blue','silver','braids',['#d9d0a7','#697e8e','#3d526b','#26384a'],{body:'straight',robe:true,staff:true,amulet:true,earring:'#ffcc7a',gem:'#9ef6f3',hairTie:'#fad99a',scale:.96});
  LOOKS.taviri=civilian('green','black','long',['#e8c68c','#ac8754','#78563b','#493725'],{body:'broad',pouch:true,headband:['#fde2aa','#ba9556'],wrist:true});
  LOOKS.nelu=civilian('blue','violet','bun',['#e1b5be','#ba7487','#804859','#4d2a3c'],{body:'curved',robe:true,earring:'#ffda91',basket:true});
  LOOKS.serai=civilian('green','silver','curls',['#f2d6a1','#d0ad65','#967444','#5b492d'],{body:'straight',scarf:['#90eeea','#379eaa','#236678'],headband:['#f6cbdc','#a97583'],scale:.92});
  LOOKS.kelan=civilian('blue','black','spiky',['#d3edba','#7db17e','#477856','#2e4b3b'],{body:'broad',workApron:['#94724f','#62482f'],shortBeard:true,earring:'#dbffcc'});
  function customLook(who,person,rival){
    const C=root.ValeCast, base=LOOKS[who];
    if(!person||!C||!['hero','heir'].includes(who))return base;
    const p=who==='hero'?C.normalise({hero:person}).hero:C.normalise({rescue:person}).rescue;
    let look={...base,skin:C.SKINS[p.skin].colors,hair:C.HAIR[p.hair].colors,hair_style:p.style,body:p.body};
    if(who==='hero'&&rival)look={...look,cape:['#f6b4e8','#b95189','#74345c'],scarf:['#e4e0ff','#a39ade','#645788']};
    if(who==='heir'){
      if(p.role==='sovereign')look={...look,top:['#a9cbf4','#5279b7','#35477f','#2a2953'],cape:['#e8aa72','#b66a40','#743a31'],gown:p.body==='curved',crown:true};
      if(p.role==='heir')look={...look,top:['#e9bedf','#b76ca6','#753f83','#4e285d'],gown:p.body==='curved',crown:true};
      if(p.role==='treasurer')look={...look,top:['#b1dfca','#579b89','#386d66','#2b494c'],crown:false,gown:false,pouch:true};
      if(p.role==='child')look={...LOOKS.hero,skin:look.skin,hair:look.hair,hair_style:p.style,body:'straight',top:['#ffe49a','#d3a54f','#997041','#6a4c31'],cape:null,scarf:null,amulet:false,pouch:false,wrist:false,child:true};
    }
    return look;
  }
  function sprite(who, face = 'down', frame = 0, act = 0, extra = {}) {
    const key = `${who}|${face}|${frame}|${act}|${extra.bow ? 1 : 0}${extra.aim ? 1 : 0}|${JSON.stringify(extra.person||null)}|${!!extra.rival}`;
    if(cache[key])return cache[key];
    const look=customLook(who,extra.person,extra.rival),img=draw(look,face,frame,act,extra);
    if(!look.child&&!look.scale)return cache[key]=img;
    const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
    const w=look.child?18:Math.round(W*look.scale),h=look.child?25:Math.round(H*look.scale);
    g.drawImage(img,Math.floor((W-w)/2),H-h,w,h);return cache[key]=c;
  }
  const memo = (k, f) => cache[k] || (cache[k] = f());
  root.ValeChars = {sprite, LOOKS, W, H,
    slime: (frame, hurt) => memo(`slime${frame}${hurt}`, () => slime(frame, hurt)),
    shield: (owner, face, dull) => memo(`shield${owner}${face}${dull}`, () => shield(owner, face, dull)),
    white: img => memo('w' + (img._id || (img._id = Math.random())), () => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); return c; })};
})(typeof self !== 'undefined' ? self : this);

