// Ember Vale world: rooms of 15 × 10 tiles (16 px each = 240 × 160, a handheld screen).
// Tiles: T tree · . ground · , flowers · = path · b bush (cut with the sword) · w water · h house (3 × 3 blocks) · H archive hall · s paved plaza
//        o well (heals) · ^ cliff ledge (blocks walking, not arrows) · C cracked rock or wall (bombs)
//        X dungeon wall · p pit · i torch · u stairs (warp) · K cave mouth (warp) · G fortress gate (eye unlocks, A raises)
//        L locked door (a key) · B boss door (opened by the crystal) · D shutter (closed while the boss lives)
// Spawns use tile coordinates. Room keys are "area:x,y"; walking off an edge enters the neighbouring room.
(function (root) {
  const R = rows => { rows.forEach((r, i) => { if (r.length !== 15) throw new Error(`row ${i} has ${r.length} tiles: ${r}`); }); if (rows.length !== 10) throw new Error('need 10 rows'); return rows; };

  const ROOMS = {
    // ---------------- overworld ----------------
    'over:0,0': {name: 'Emberford village', theme: 'over', music: 'village', checkpoint: {x: 7, y: 5}, rows: R([
      'TTTTTTTTTTTTTTT',
      'T,...TTTTT..,.T',
      'T.hhh..hhh.ss.T',
      'T.hhh..hhh.ss.T',
      '..hhh==hhh===..',
      '===============',
      '..,..=.o.=.....',
      'T....=====..,.T',
      'T.,....=..b...T',
      'TTTTTT.=.TTTTTT']),
      spawns: [
        {k: 'npc', x: 4, y: 6, who: 'elder', name:'Maren', say: ['Elder Maren: {hero}, the Warden of the old shrine has woken and carried off {target}!', 'Take my sword and shield. Hold the sword button to charge a spin: while you spin, arrows break against your blade.', 'Hold the shield button to block whatever comes at your face. The shrine lies north-east, past the forest.']},
        {k: 'npc', x: 11, y: 6, who: 'vaelric', name:'Vaelric', say: ['Vaelric: Please find my family manuscript in Whisperwood.']},
        {k: 'npc', x: 12, y: 3, who: 'forgekeeper', name:'Odren', shop: 'Emberford forge'},
        {k:'npc',x:2,y:5,who:'girl',name:'Tessa',say:['Tessa: I saw strange lights in Whisperwood. Take care beyond the village.']},
        {k: 'pickup', x: 5, y: 5, item: 'rupee5'},
        {k: 'sign', x: 4, y: 8, say: ['The well of Emberford: drink to heal. East: the meadow. The forge to the north-east sells supplies and sword upgrades.']},
      ]},
    'over:1,0': {name: 'Sunlit meadow', theme: 'over', rows: R([
      'TTTTTT...TTTTTT',
      'T....,....,...T',
      'T.bb.......bb.T',
      'T......,......T',
      '...............',
      '....=========..',
      '...............',
      'T..,....bb....T',
      'T.....,.....,.T',
      'TTTTTTTTTTTTTTT']),
      spawns: [{k: 'slime', x: 4, y: 3}, {k: 'slime', x: 10, y: 6}, {k: 'slime', x: 7, y: 2}, {k: 'sign', x: 6, y: 1, say: ['North: Whisperwood. East: the cliffs and the shrine road.']}]},
    'over:1,-1': {name: 'Whisperwood', theme: 'forest', rows: R([
      'TTTTTT...TTTTTT',
      'TT..T....T..TTT',
      'T..,..T.....,.T',
      'T.T....bb..T..T',
      'T....T.....T...',
      'T.b............',
      'T...T.....T...T',
      'TT.....,....T.T',
      'T..T..b....T..T',
      'TTTTTT...TTTTTT']),
      spawns: [{k: 'chest', x: 8, y: 5, item: 'manuscript', id: 'bow'}, {k: 'bat', x: 4, y: 2}, {k: 'bat', x: 11, y: 7}, {k: 'bat', x: 9, y: 2}, {k: 'slime', x: 3, y: 6}]},
    'over:2,0': {name: 'Redstone cliffs', theme: 'over', rows: R([
      'TTTTTT...TTTTTT',
      'T..T.......TCTT',
      'T..........,.TT',
      'T^^^^^...^^^^^T',
      '..............T',
      '....=====.....T',
      '......,..b....T',
      'T.....,.......T',
      'T..b.......,..T',
      'TTTTTTTTTTTTTTT']),
      warps: {'12,1': {room: 'cave:0,0', x: 7, y: 6}},
      spawns: [{k: 'archer', x: 3, y: 2}, {k: 'archer', x: 11, y: 2}, {k: 'slime', x: 9, y: 7}, {k:'chest',x:10,y:1,item:'ore',id:'rowan-ore'}, {k: 'sign', x: 2, y: 6, say: ['Cracked rocks hide caves. Bombs would open them.']}]},
    'over:2,-2': {name: 'Warden’s fortress', theme: 'over', rows: R([
      'TTTXXXXXXXXXTTT',
      'T..XXXXXXXXX..T',
      'T..XXXXGXXXX..T',
      'T......=......T',
      '.......=......T',
      '.......=.....,T',
      '......===.....T',
      'T.,....=......T',
      'T......=....,.T',
      'TTTTTT...TTTTTT']),
      warps: {'7,2': {room: 'dun:0,0', x: 7, y: 7}},
      spawns: [{k: 'eye', x: 8, y: 2}, {k: 'knight', x: 4, y: 5}, {k: 'archer', x: 11, y: 4}, {k: 'sign', x: 5, y: 3, say: ['Shoot the stone eye beside the gate to release its lock. Then face the gate and press A to raise it.']}]},
    'over:2,-1': {name:"Shrine foothills",theme:"over",rows:R(["TTTTTT...TTTTTT","T.....===.....T","T..b...=...b..T","T......=......T",".......=......T",".......=......T","......===.....T","T.,....=......T","T......=....,.T","TTTTTT...TTTTTT"]),spawns:[{"k":"knight","x":4,"y":5},{"k":"slime","x":11,"y":4},{"k":"sign","x":5,"y":3,"say":["North: the shrine. West: Whisperwood."]}]},
    'over:1,-2': {name:"Deep Whisperwood",theme:"forest",rows:R(["TTTTTTTTTTTTTTT","TT..T....T..TTT","T..,..T.....,.T","T.T....bb..T..T","T....T.....T...","T.b............","T...T.....T....","TT.....,....T.T","T..T..b....T..T","TTTTTT...TTTTTT"]),spawns:[{"k":"bat","x":4,"y":2},{"k":"bat","x":11,"y":7},{"k":"slime","x":3,"y":6},{"k":"pickup","x":8,"y":5,"item":"rupee5"},{"k":"chest","x":11,"y":8,"item":"recipe","id":"mira-recipe"}]},
    'cave:0,0': {name: 'Hidden grotto', theme: 'cave', rows: R([
      'XXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXX',
      'XXXX.......XXXX',
      'XXX..i...i..XXX',
      'XXX.........XXX',
      'XXX.........XXX',
      'XXX.........XXX',
      'XXXX...u...XXXX',
      'XXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXX']),
      warps: {'7,7': {room: 'over:2,0', x: 12, y: 2}},
      spawns: [{k: 'chest', x: 7, y: 3, item: 'heart', id: 'grotto-heart'}, {k: 'pickup', x: 5, y: 5, item: 'rupee5'}, {k: 'pickup', x: 9, y: 5, item: 'rupee5'}]},

    'over:-1,0': {name:'Emberford archive',theme:'over',music:'village',rows:R(["TTTTTTTTTTTTTTT", "T..HHHHHHH....T", "T..HHHHHHH..,.T", "T..HHHHHHH....T", "...sssssss=....", "===sssssss=====", "..,...=........", "T.b.,===.,b...T", "T..,..=....,..T", "TTTTTT...TTTTTT"]),spawns:[
      {k:'npc',x:5,y:4,who:'archivist',name:'Imani',say:['Archivist Imani: Welcome to the town archive. We preserve the history of Emberford and the stories of all its people.','The plaza and gardens are open to everyone. The village forge is east of here.']},
      {k:'npc',x:9,y:5,who:'smith',name:'Rowan',say:['Rowan: I need redstone ore.']},
      {k:'npc',x:12,y:3,who:'nahla',name:'Nahla',face:'left',say:['Nahla: I travel between the hills and the coast collecting stories. Imani always has a new one for me.']},
      {k:'sign',x:11,y:6,say:['Archive plaza. West: the Tideglass coast. South: the village gardens. East: the village square.']}
    ]},
    'over:0,1': {name:"Emberford commons",theme:'over',music:'village',rows:R(["TTTTTT.=.TTTTTT","T.hhh..=..hhh.T","T.hhh..=..hhh.T","T.hhh..=..hhh.T","...=========..T","=======.......T",".......=......T","T.....===.....T","T.,.........,.T","TTTTTTTTTTTTTTT"]),spawns:[{"k":"npc","x":9,"y":6,"who":"cook","name":"Mira","say":["Mira: My family recipe is missing."]},{k:"npc",x:4,y:6,who:"soren",name:"Soren",face:"right",say:["Soren: The free fountain is in the village square. A rest before the woods can save your life."]},{k:"npc",x:12,y:7,who:"aki",name:"Aki",say:["Aki: The commons is the best place to swap stories after a long journey."]}]},
    'over:-1,1': {name:"Emberford gardens",theme:'over',music:'village',rows:R(["TTTTTT...TTTTTT","T.,.........,.T","T..b.......b..T","T.....===.....T","T..............","T.....===......","T.....===......","T..b.......b..T","T.,.........,.T","TTTTTT...TTTTTT"]),spawns:[{"k":"sign","x":5,"y":3,"say":["North: the town archive. East: the commons."]},{k:"npc",x:3,y:4,who:"ivara",name:"Ivara",face:"right",say:["Ivara: The gardens are for everyone. If you head south, bring a shield to the knight arena."]},{k:"npc",x:11,y:6,who:"miroven",name:"Miroven",face:"left",say:["Miroven: I come from the mist coast. Emberford is a good place to call home."]}]},

    // Tideglass: an original coastal community built on raised timber platforms.
    'over:-2,0': {name:'Tideglass harbour',theme:'coast',music:'village',rows:R(["wwwwwwwwwwwwwwT", "wwzzwwwwzzww..T", "wwzzjjjjzzww..T", "wwjjjjjjjjjj..T", "wwjjwwjjwwjj===", "wwjjjjjjjjjj===", "wwjjwwjjjjjj===", "wwwwjjjjjww...T", "wwwwwwjjjww...T", "wwwwwwjjjwwwwww"]),spawns:[
      {k:'npc',x:6,y:3,who:'shaman',name:'Oshara',say:['Shaman Oshara: Welcome, traveller. The Frost Wand awaits someone who restores the lost tide pearl.']},
      {k:'npc',x:3,y:5,who:'taviri',name:'Taviri',face:'right',say:['Taviri: We build above the water so the reef can flourish underneath.']},
      {k:'npc',x:10,y:4,who:'nelu',name:'Nelu',face:'left',say:['Nelu: The shaman studies the cold currents beneath the sea. The reef to the south is dangerous.']},
      {k:'npc',x:9,y:6,who:'serai',name:'Serai',say:['Serai: A frozen foe cannot move or attack, but its ice armour softens each blow.']},
      {k:'npc',x:5,y:7,who:'kelan',name:'Kelan',face:'right',say:['Kelan: Follow the timber walkway south to the pearl reef.']},
      {k:'sign',x:11,y:3,say:['Tideglass harbour. South: pearl reef. East: Emberford archive.']}
    ]},
    'over:-2,1': {name:'Tideglass pearl reef',theme:'coast',onClear:{chest:{x:7,y:8,item:'tidePearl',id:'tide-pearl'}},rows:R(["wwwwwwjjjwwwwww", "wwwwwwjjjwwwwww", "www...jjj...www", "ww....jjj....ww", "w.....===.....w", "w..b..===..b..w", "w......=......w", "ww....===....ww", "www.........www", "wwwwwwwwwwwwwww"]),spawns:[
      {k:'slime',x:4,y:5},{k:'bat',x:10,y:4},{k:'knight',x:7,y:7},
      {k:'sign',x:10,y:2,say:['Pearl reef: brave the guardians to find Oshara’s tide pearl.']}
    ]},
    'over:-1,2': {name:'Emberford knight arena',theme:'arena',rows:R(["XXXXXX...XXXXXX","X.............X","X..i.......i..X","X.............X","X.............X","X.............X","X.............X","X..i.......i..X","X.............X","XXXXXXXXXXXXXXX"]),onClear:{chest:{x:7,y:5,item:'axe',id:'knight-axe'}},spawns:[{k:'knight',x:7,y:5},{k:'sign',x:3,y:2,say:['Defeat the knight to earn the throwing axe.']}]},
    // ---------------- the Warden's shrine ----------------
    'dun:0,0': {name: 'Shrine entrance', theme: 'dun', checkpoint: {x: 7, y: 7}, rows: R([
      'XXXXXX...XXXXXX',
      'Xi...........iX',
      'X.............X',
      'X...p.....p...X',
      'X..............',
      'X..............',
      'X...p.....p...X',
      'X.............X',
      'Xi.....u.....iX',
      'XXXXXXXXXXXXXXX']),
      warps: {'7,8': {room: 'over:2,-2', x: 7, y: 4}},
      spawns: [{k: 'slime', x: 3, y: 2}, {k: 'slime', x: 11, y: 2}, {k: 'npc', x: 12, y: 7, who: 'shrineforge', name:'Kaito', shop: 'Shrine forge'}, {k:'pickup',x:11,y:7,item:'rupee5'}]},
    'dun:0,-1': {name: 'Hall of doors', theme: 'dun', rows: R([
      'XXXXXXXBXXXXXXX',
      'X.............X',
      'X..i.......i..X',
      'X.............X',
      'C.............L',
      'C.............L',
      'X.............X',
      'X..i.......i..X',
      'X.............X',
      'XXXXXX...XXXXXX']),
      onClear: {chest: {x: 7, y: 4, item: 'key', id: 'hall-key'}},
      spawns: [{k: 'slime', x: 4, y: 3}, {k: 'slime', x: 10, y: 6}, {k: 'archer', x: 12, y: 1}, {k: 'bat', x: 7, y: 2}, {k: 'sign', x: 7, y: 8, say: ['North: the Warden. East: a locked door. West: the wall sounds hollow.']}]},
    'dun:1,-1': {name: 'Powder store', theme: 'dun', rows: R([
      'XXXXXXXXXXXXXXX',
      'X.............X',
      'X.ppp.....ppp.X',
      'X.............X',
      '..............X',
      '..............X',
      'X.............X',
      'X.ppp.....ppp.X',
      'X.............X',
      'XXXXXXXXXXXXXXX']),
      spawns: [{k: 'chest', x: 12, y: 4, item: 'bombs', id: 'bombs'}, {k: 'archer', x: 7, y: 1}, {k: 'archer', x: 7, y: 8}, {k: 'slime', x: 10, y: 5}]},
    'dun:-1,-1': {name: 'Crystal gallery', theme: 'dun', rows: R([
      'XXXXXXXXXXXXXXX',
      'X.............X',
      'X..i......i...X',
      'X.............X',
      'X..............',
      'X..............',
      'Xppppp........X',
      'Xpp.pp...i....X',
      'Xppppp........X',
      'XXXXXXXXXXXXXXX']),
      spawns: [{k: 'chest', x: 7, y: 2, item: 'boomerang', id: 'boomerang'}, {k: 'crystal', x: 3, y: 7}, {k: 'bat', x: 10, y: 4}, {k: 'knight', x: 6, y: 5},
        {k: 'sign', x: 12, y: 2, say: ['The crystal across the pit opens the Warden\'s door. Something that flies out and comes back could reach it.']}]},
    'dun:0,-2': {name: 'The Warden\'s chamber', theme: 'dun', boss: true, trial: true, rows: R([
      'XXXXXXX.XXXXXXX',
      'Xi...........iX',
      'X.............X',
      'X.............X',
      'X.............X',
      'X..........u..X',
      'X.............X',
      'X.............X',
      'Xi...........iX',
      'XXXXXXX.XXXXXXX']),
      spawns: [{k: 'warden', x: 6, y: 2}], warps: {'11,5': {room: 'arena:0,0', x: 7, y: 6}}},

    'dun:0,-3': {name:"Frozen sanctuary",theme:'dun',rows:R(["XXXXXXXXXXXXXXX","X.............X","X.IIIIIIIIIII.X","X.IIXIIIIXIII.X","X.IIIIIIIIIII.X","X.IIIIXIIIIII.X","X.IIIIIIIIIII.X","X.IIXIIIIXIII.X","X.............X","XXXXXXX.XXXXXXX"]),spawns:[{"k":"chest","x":12,"y":1,"item":"heart","id":"ice-heart"},{"k":"sign","x":5,"y":8,"say":["Ice carries you in a straight line until you reach stone or dry ground."]}]},
    'dun:1,0': {name:"Frozen passage",theme:'dun',rows:R(["XXXXXXXXXXXXXXX","X.............X","X.IIIIIIIIIVV.X","X.IIIIXIIIIXV.X","..IIIIIIIIIXV.X","..IIXIIIIIIXX.X","X.IIIIIIIIIII.X","X.IIIIIIIIIII.X","X.............X","XXXXXXXXXXXXXXX"]),spawns:[{"k":"chest","x":12,"y":2,"item":"heart","id":"frost-heart"},{"k":"bat","x":10,"y":7},{"k":"sign","x":2,"y":2,"say":["Heavy timber barriers can only be broken with a throwing axe."]}]},
    // ---------------- training arena (the agent's room) ----------------
    'arena:0,0': {name: 'The Ember Trial', theme: 'arena', rows: R([
      'XXXXXXXXXXXXXXX',
      'X.............X',
      'X.............X',
      'X...i.....i...X',
      'X.............X',
      'X.............X',
      'X...i.....i...X',
      'X.............X',
      'X......u......X',
      'XXXXXXXXXXXXXXX']),
      spawns: [], warps: {'7,8': {room: 'dun:0,-2', x: 11, y: 4}}},
  };
  // the arena's waves: each a list of spawns, harder as they go
  const WAVES = [
    [{k: 'slime', x: 3, y: 2}, {k: 'slime', x: 11, y: 2}, {k: 'slime', x: 7, y: 7}],
    [{k: 'bat', x: 3, y: 2}, {k: 'bat', x: 11, y: 7}, {k: 'archer', x: 12, y: 2}],
    [{k: 'knight', x: 3, y: 7}, {k: 'archer', x: 2, y: 2}, {k: 'archer', x: 12, y: 2}],
    [{k: 'knight', x: 11, y: 7}, {k: 'knight', x: 3, y: 2}, {k: 'bat', x: 7, y: 2}, {k: 'slime', x: 7, y: 7}, {k: 'archer', x: 12, y: 5}],
    [{k:'riftmaw',x:7,y:2},{k:'pickup',x:5,y:7,item:'heart'},{k:'pickup',x:9,y:7,item:'heart'},{k:'pickup',x:7,y:3,item:'arrows'}],
  ];
  const START = {room: 'over:0,0', x: 7, y: 5};
  const MERCHANTS = [{room:'over:0,0',x:12,y:3,name:'Emberford forge'},{room:'dun:0,0',x:12,y:7,name:'Shrine forge'}];
  const api = {ROOMS, WAVES, START, MERCHANTS};
  if (typeof module !== 'undefined') module.exports = api; else root.ValeWorld = api;
})(typeof self !== 'undefined' ? self : this);


