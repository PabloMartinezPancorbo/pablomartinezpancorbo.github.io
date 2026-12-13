'use strict';

// Original pixel art for Lead for All, drawn for a 160 × 144 screen in the spirit of
// late-1990s handheld colour games: bold dark outlines and a few bright colours per
// sprite. Each letter is a colour from COLORS; '.' is transparent.
(function (root) {
  const COLORS = {
    K: '#181820', // outline
    W: '#f8f8f0', // white
    H: '#4a2c1c', // hair
    R: '#e83c3c', r: '#982028',          // red
    S: '#f8b880', s: '#c87848',          // skin
    G: '#88b030', g: '#4a6c20',          // olive
    T: '#e0c070', t: '#a88838',          // khaki
    U: '#7a4420', u: '#4a2810',          // brown
    E: '#b0b8c8', e: '#606878', f: '#383c50', // steel
    N: '#7080b0', n: '#404870',          // slate (enemy uniform)
    M: '#a898c0', m: '#605078',          // mask grey-violet
    Y: '#f8d830', y: '#c89010',          // yellow
    O: '#f88020', o: '#b04810',          // orange
    B: '#4890f0', b: '#2850a8',          // blue
    C: '#78e0f8',                        // cyan glint
    L: '#9098a8', l: '#5c6070',          // lead grey
    P: '#f080b8',                        // pink
    Q: '#38c0a0', q: '#187060',          // teal
  };

  // ---- Sgt. Plumb, our hero. Torso (rows 0–10) and legs (rows 10–15) are drawn
  // separately so she can aim in any direction while running, jumping or crouching.
  const TORSO = {
    fwd: [
      '.....KKKKK......',
      '....KHHHHHK.....',
      '..rKRRRRRRRK....',
      '.rrKHHSSSKSK....',
      '.r.KHSSSSSSSK...',
      '....KSSSSSsK....',
      '.....KsssKK.....',
      '....KGGGGSSKEEEK',
      '...KGGgGGSSfeKK.',
      '...KGgGGGKKK....',
      '....KTTTTK......',
    ],
    up: [
      '.....KKKKKKEK...',
      '....KHHHHHKEK...',
      '..rKRRRRRRKEK...',
      '.rrKHHSSSKSEK...',
      '.r.KHSSSSSSSK...',
      '....KSSSSSsSSK..',
      '.....KsssKGSSK..',
      '....KGGGGGGKK...',
      '...KGGgGGGK.....',
      '...KGgGGGGK.....',
      '....KTTTTK......',
    ],
    down: [
      '.....KKKKK......',
      '....KHHHHHK.....',
      '..rKRRRRRRRK....',
      '.rrKHHSSSKSK....',
      '.r.KHSSSSSSSK...',
      '....KSSSSSsK....',
      '.....KsssKK.....',
      '....KGGGGGGK....',
      '...KGGgGGSSK....',
      '...KGgGGKSSK....',
      '....KTTTKEEK....',
    ],
    throw: [
      '.....KKKKK..KK..',
      '....KHHHHHKKSSK.',
      '..rKRRRRRRRKSSK.',
      '.rrKHHSSSKSKGK..',
      '.r.KHSSSSSSKGK..',
      '....KSSSSSsGK...',
      '.....KsssKGGK...',
      '....KGGGGGGK....',
      '...KGGgGGGK.....',
      '...KGgGGGGK.....',
      '....KTTTTK......',
    ],
    knife: [
      '.....KKKKK......',
      '....KHHHHHK.....',
      '..rKRRRRRRRK....',
      '.rrKHHSSSKSK....',
      '.r.KHSSSSSSSK...',
      '....KSSSSSsK....',
      '.....KsssKK..KK.',
      '....KGGGGGGKKWEK',
      '...KGGgGGGGSSKK.',
      '...KGgGGGKKKK...',
      '....KTTTTK......',
    ],
  };
  const LEGS = {
    stand: ['....KTTTTK......', '....KTTtTTK.....', '....KTtKTTK.....', '....KTK.KTK.....', '...KUUK.KUUK....', '...KKKK.KKKKK...'],
    run1:  ['....KTTTTK......', '...KTTtTTK......', '..KTtK.KTTK.....', '.KUTK...KTK.....', '.KUUK...KUUK....', '..KK....KKKKK...'],
    run2:  ['....KTTTTK......', '....KTTtTK......', '....KTKTTK......', '....KTKKTK......', '...KUUKUUK......', '...KKKKKKK......'],
    run3:  ['....KTTTTK......', '....KTTTtTK.....', '.....KTKKtTK....', '....KTK..KUUK...', '...KUUK...KKK...', '...KKKK.........'],
    jump:  ['....KTTTTK......', '...KTTtTTTK.....', '..KTtKKKTTK.....', '..KUUK.KTK......', '..KKK..KUUK.....', '.......KKKK.....'],
    crouch:['....KTTTTK......', '...KTTTTTTTK....', '..KUUKKKKUUK....', '..KKKK..KKKK....'],
  };
  const DEAD = [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '.......KKKKK....',
    '..rrKKRRRRHHK...',
    '.KKTTKGGGKSSSK..',
    'KUUTTGGgGKSKSK..',
    'KUUKTKGGGKSSSK..',
    '.KK.KK.KKKKKK...',
    '................',
  ];

  // ---- The machine invasion. Robots are drawn as filled shapes; outline() adds the
  // dark edge, so every one gets the same bold handheld look.
  const legs = (body, rows) => body.concat(rows);
  const ROBOT_BODY = [
    '......Y.........',
    '......e.........',
    '....EEEEEE......',
    '...EEEEEEEE.....',
    '...EeKCCCCC.....',
    '...EeEEEEEE.....',
    '....eeeeee......',
    '...eEEEEEEe.....',
    '..eEEECCEEEfff..',
    '..eEEECCEEEfEEf.',
    '..eeEEEEEEeff...',
    '....eEEEEe......',
  ];
  const ROBOT = {
    walk1: legs(ROBOT_BODY, ['....ef..fe......', '...Ef....fE.....', '..eEf....fEe....', '..fff....fff....']),
    walk2: legs(ROBOT_BODY, ['....effffe......', '....Ef.fE.......', '...eEffEe.......', '...ffffff.......']),
    aim: legs(ROBOT_BODY.map((r, i) => i === 4 ? '...EeKRRRRR.....' : r), ['....ef..fe......', '....Ef..fE......', '...eEf..fEe.....', '...fff..fff.....']),
  };
  const RABBIT_BODY = [
    '....EE.EE.......',
    '...EPE.EPE......',
    '...EPE.EPE......',
    '...EPE.EPE......',
    '....EE.EE.......',
    '...WWWWWWW......',
    '..WWWWWWRWW.....',
    '..WWWWWWWWWE....',
    '...WEEEEEW......',
    '..WWWWWWWWW.....',
    '.EWWWWWWWWWW....',
    '..WWWWWWWWW.....',
  ];
  const RABBIT = {
    sit: legs(RABBIT_BODY, ['...ee...ee......', '..eeee.eeee.....']),
    hop: legs(RABBIT_BODY, ['..Y.Y...Y.Y.....', '..eeee..eeee....']),
  };
  const CAP = [
    '....RRRRRRR.....',
    '..RRWWRRRRWRR...',
    '.RRWWWRRRRRRRR..',
    '.RRRRRRRWWRRRRR.',
    'RRRRWRRRWWRRWRRR',
    'rrrrrrrrrrrrrrrr',
  ];
  const STALK = eye => [
    '....eeEEEEe.....',
    '....eE' + eye + 'E.....',
    '....eEEEEEE.....',
    '...eEEEEEEEe....',
    '...eEEEEEEEe....',
    '..ffffffffff....',
    '..fefefefefe....',
    '..ffffffffff....',
  ];
  const MUSHROOM = {
    idle: ['................'].concat(CAP, STALK('KYRK')),
    puff: CAP.concat(['....e......e....'], STALK('KKKK')),
  };
  const DOG_TOP = [
    '......ffffffffff....',
    '.....eEEEEe..ff.....',
    '......eEEe..........',
    '.e.EEEEEEEEEEE.EE...',
    '..EEOOEEEEEEEEEEEE..',
    '..EEEEEEEEEEEEERWEE.',
    '..eEEEEEEEEEEEEEEEE.',
    '...eeeeeeeeeeeeEEEe.',
  ];
  const DOG = {
    walk1: legs(DOG_TOP, ['..Ee..Ee....Ee..Ee..', '..Ee..Ee....Ee..Ee..', '.Ee....Ee..Ee....Ee.', '.ff....ff..ff....ff.']),
    walk2: legs(DOG_TOP, ['...Ee.Ee.....EeEe...', '...Ee.Ee.....EeEe...', '...Ee.Ee.....EeEe...', '..fff.ff....fff.ff..']),
    fire: legs(DOG_TOP.map((r, i) => i === 0 ? '......ffffffffffYY..' : r), ['..Ee..Ee....Ee..Ee..', '..Ee..Ee....Ee..Ee..', '..Ee..Ee....Ee..Ee..', '.fff.fff...fff.fff..']),
  };
  const WOLF_TOP = [
    '..............n.n...',
    '.............nNnN...',
    'n...........nNNNNN..',
    '.nn.nnnnnnnnnNNRWNNN',
    '..nNNNNNNNNNNNNNNNKY',
    '...nNNNNNNNNNNNnnWWY',
    '....nnnnnnnnnnnn....',
  ];
  const WOLF = {
    run1: legs(WOLF_TOP, ['....nf.......nf.....', '...nf.........nf....', '..nf...........nf...', '.ff.............ff..']),
    run2: legs(WOLF_TOP, ['....nf.......nf.....', '....nf.......nf.....', '....nf.......nf.....', '...ff.......ff......']),
  };
  const MECHA_TOP = [
    '........................',
    '....RRR.........RRR.....',
    '...RWRWR.......RWRWR....',
    '...RRRRR.......RRRRR....',
    '....eee..BBBBB..eee.....',
    '....e..BBBBBBBBB..e.....',
    '......BBCCCCCCCBB.......',
    '....eeBBCWCCCCCBBee.....',
    '...eEEBBCCCCCCCBBEEe....',
    '...eEEBBBBBBBBBBBEEe....',
    '...eEebBBBBBBBBBbeEe....',
    '...ffe.bbbbbbbbb.eff....',
    '...fff..YbYbYbY..fff....',
    '........bbbbbbb.........',
  ];
  const MECHA = {
    walk1: legs(MECHA_TOP, ['.......BBb...bBB........', '.......BBb...bBB........', '......eBBe...eBBe.......', '......eEEe...eEEe.......',
      '......BBBb...bBBB.......', '......BBBb...bBBB.......', '......BBbb...bbBB.......', '.....eeeee...eeeee......', '....fffffff.fffffff.....']),
    walk2: legs(MECHA_TOP, ['.......BBb...bBB........', '......BBb.....bBB.......', '.....eBBe.....eBBe......', '.....eEEe......eEEe.....',
      '.....BBBb......bBBB.....', '....BBBb........bBBB....', '....BBbb........bbBB....', '...eeeee........eeeee...', '..fffffff......fffffff..']),
  };
  const DRAGON = {
    head: [
      '..q....q........',
      '..Qq..Qq........',
      '...QQQQQQQq.....',
      '..QQQQQQQQQQQ...',
      '.QQQYKQQQQQQQQq.',
      '.QQQQQQQQQQQQQQq',
      'qQQQQQQQWQWQWQQ.',
      'qqQQQQQ.........',
      '.qqQQQQWQWQWQ...',
      '..qqqqqqqqqqq...',
    ],
    jaw: [
      '..q....q........',
      '..Qq..Qq........',
      '...QQQQQQQq.....',
      '..QQQQQQQQQQQ...',
      '.QQQYKQQQQQQQQq.',
      '.QQQQQQQQQQQQQQq',
      'qQQQQQQQWQWQWQQ.',
      'qqQQQQ..........',
      '.qqQQQ..........',
      '..qqQQQWQWQWQ...',
      '...qqqqqqqqqq...',
    ],
    body: ['..qqqq..', '.qQQQQq.', 'qQQYQQQq', 'qQQQQQQq', 'qQQQQQQq', 'qQQQQQYq', '.qQQQQq.', '..qqqq..'],
    tail: ['......qq', '...qqQQq', '.qQQQQq.', 'qQQqq...', 'qq......'],
  };
  const SHIP = {
    a: [
      '........CCCCCC..........',
      '.......CWCCCCCC.........',
      '......CCCCCCCCCC........',
      '....mmmmmmmmmmmmmmmm....',
      '..mMMMMMMMMMMMMMMMMMMm..',
      '.mMMYMMMMMMMMYMMMMMMMMm.',
      'mmmmmmmmmmmmmmmmmmmmmmmm',
      '..ffffffffffffffffffff..',
      '......fRRf....fRRf......',
    ],
    b: [
      '........CCCCCC..........',
      '.......CWCCCCCC.........',
      '......CCCCCCCCCC........',
      '....mmmmmmmmmmmmmmmm....',
      '..mMMMMMMMMMMMMMMMMMMm..',
      '.mMMMMMMMYMMMMMMMMYMMMm.',
      'mmmmmmmmmmmmmmmmmmmmmmmm',
      '..ffffffffffffffffffff..',
      '......fPPf....fPPf......',
    ],
  };
  const DRONE = {
    a: ['eeeeeee.eeeeeee.', '.....fffff......', '.......f........', '....EEEEEEE.....', '...EEEEEEEEE....', '..EEEeKKKeEEE...', '..EEeKRRWKeEE...', '..EEeKRRRKeEE...', '...eeeKKKeee....', '....eeeeeee.....', '.....f...f......', '....ff...ff.....'],
    b: ['...eeeeeeeee....', '.....fffff......', '.......f........', '....EEEEEEE.....', '...EEEEEEEEE....', '..EEEeKKKeEEE...', '..EEeKRRWKeEE...', '..EEeKRRRKeEE...', '...eeeKKKeee....', '....eeeeeee.....', '.....f...f......', '....ff...ff.....'],
  };
  const MISSILE = ['..KKKK..', 'KKWWWWKY', 'KRRRRRKO', '..KKKK..'];
  const GEAR = ['.e.e.', 'eEEEe', '.EfE.', 'eEEEe', '.e.e.'];

  // ---- A captive engineer: round glasses, white coat, tied with rope.
  const HOSTAGE = {
    tied: [
      '................',
      '................',
      '................',
      '......KKKK......',
      '.....KHHHHK.....',
      '....KHSSSSHK....',
      '....KKWKKWKK....',
      '....KSKSSKSK....',
      '.....KSsSSK.....',
      '....KWWKKWWK....',
      '...KWyyyyyyWK...',
      '...KWWyWWyWWK...',
      '...KyyyyyyyyK...',
      '..KBBBKWWKBBBK..',
      '..KbbbbKKbbbbK..',
      '...KKKK..KKKK...',
    ],
    tied2: [
      '................',
      '................',
      '................',
      '................',
      '......KKKK......',
      '.....KHHHHK.....',
      '....KHSSSSHK....',
      '....KKWKKWKK....',
      '....KSKSSKSK....',
      '.....KSsSSK.....',
      '...KWyyyyyyWK...',
      '...KWWyWWyWWK...',
      '...KyyyyyyyyK...',
      '..KBBBKWWKBBBK..',
      '..KbbbbKKbbbbK..',
      '...KKKK..KKKK...',
    ],
    salute: [
      '......KKKK......',
      '.....KHHHHKKK...',
      '....KHSSSSHSSK..',
      '....KKWKKWKSK...',
      '....KSKSSKSK....',
      '.....KSsSSK.....',
      '....KWWKKWWK....',
      '...KWWWWWWWK....',
      '...KWKWWWWWK....',
      '...KSKWWWWWK....',
      '....KKWWWWK.....',
      '....KBBBBBK.....',
      '....KBbKBBK.....',
      '....KBK.KBK.....',
      '...KffK.KffK....',
      '...KKKK.KKKK....',
    ],
    run1: [
      '......KKKK......',
      '.....KHHHHK.....',
      '....KHSSSSHK....',
      '....KKWKKWKK....',
      '....KSKSSKSK....',
      '.....KSsSSK.....',
      '....KWWKKWWK....',
      '...KWWWWWWWK....',
      '..KSKWWWWWKSK...',
      '..KK.KWWWWK.K...',
      '....KKWWWWK.....',
      '...KBBBBBBK.....',
      '..KBbK..KBBK....',
      '.KBK.....KBK....',
      '.KffK....KffK...',
      '..KKK....KKKK...',
    ],
    run2: [
      '......KKKK......',
      '.....KHHHHK.....',
      '....KHSSSSHK....',
      '....KKWKKWKK....',
      '....KSKSSKSK....',
      '.....KSsSSK.....',
      '....KWWKKWWK....',
      '...KWWWWWWWK....',
      '...KSKWWWWSK....',
      '....KKWWWWKK....',
      '....KKWWWWK.....',
      '....KBBBBBK.....',
      '....KBbBBK......',
      '....KBKBK.......',
      '...KffKffK......',
      '...KKKKKKK......',
    ],
  };

  // ---- Pickups
  const INGOT = [
    '.KKKKKKKKKKK.',
    'KEEEEEEEEEEEK',
    'KLLKKKLKLLLLK',
    'KLLKLKLKLLLLK',
    'KLLKKKLKKKLLK',
    'KLLKLLLKLKLLK',
    'KllKllLKKKllK',
    '.KKKKKKKKKKK.',
  ];
  const CRATE_ITEM = letter => {
    const glyph = {R: ['KKK.', 'K..K', 'KKK.', 'K.K.', 'K..K'], S: ['.KKK', 'K...', '.KK.', '...K', 'KKK.'], G: ['.KKK', 'K...', 'K.KK', 'K..K', '.KKK']}[letter];
    const rows = ['.KKKKKKKKKK.', 'KYYYYYYYYYYK', 'KYyyyyyyyyYK'];
    for (const g of glyph) rows.push('KYy' + g.replace(/\./g, 'W').replace(/K/g, 'r').padEnd(4, 'W').replace(/^/, 'WW').slice(0, 6).padEnd(6, 'W') + 'yYK');
    rows.push('KYyyyyyyyyYK', 'KYYYYYYYYYYK', '.KKKKKKKKKK.');
    return rows;
  };
  const NADE_ICON = ['..KK..', '.KffK.', 'KGGGGK', 'KGgGGK', 'KGGgGK', '.KKKK.'];
  const HEART = ['.KK.KK.', 'KRRKRRK', 'KRWRRRK', 'KRRRRRK', '.KRRRK.', '..KRK..', '...K...'];
  const GRENADE = ['.KK.', 'KGGK', 'KGgK', '.KK.'];

  // ---- Tiles, 8 × 8
  const TILES = {
    groundTop: ['GLGGLGGG', 'gGgGGgGg', 'KgKgKKgK', 'TTtTTTTt', 'TtTTTtTT', 'TTTTtTTT', 'tTTTTTtT', 'TTtTTTTT'],
    ground: ['TTtTTTTt', 'TtTTTtTT', 'TTTTtTTT', 'tTTTTTtT', 'TTtTTTTT', 'TTTtTTtT', 'tTTTTTTT', 'TTTTtTTT'],
    deep: ['tTtttTtt', 'ttTttttT', 'tttTtttt', 'TttttTtt', 'tttttttT', 'ttTtttTt', 'tttttttt', 'tTttTttt'],
    brick: ['KKKKKKKK', 'UuUUUKUU', 'UUUUUKUu', 'KKKKKKKK', 'UKUUUUuU', 'uKUUUUUU', 'KKKKKKKK', 'UUUKUUUu'],
    brickTop: ['.KK..KK.', 'KUUKKUUK', 'UUUUUKUu', 'KKKKKKKK', 'UKUUUUuU', 'uKUUUUUU', 'KKKKKKKK', 'UUUKUUUu'],
    plank: ['KKKKKKKK', 'YUUUUUUY', 'UuUuUuUu', 'KKKKKKKK', '.K....K.', '.K....K.', '........', '........'],
    sandbag: ['.KKKKKK.', 'KTTTTTtK', 'KtttttKK', 'KKKKKKKK', 'KTTKTTTK', 'KttKtttK', 'KKKKKKKK', '........'],
    metal: ['KKKKKKKK', 'KEEEEEeK', 'KEeEEEeK', 'KEEEEEeK', 'KEEEEEeK', 'KEEEEeeK', 'KeeeeeeK', 'KKKKKKKK'],
    crate: ['KKKKKKKK', 'KYUUUUYK', 'KUYUUYUK', 'KUUYYUUK', 'KUUYYUUK', 'KUYUUYUK', 'KYUUUUYK', 'KKKKKKKK'],
    crateHit: ['KKKKKKKK', 'KYUUKUYK', 'KUYKUYUK', 'KUUYYKUK', 'KUKYYUUK', 'KUYUKYUK', 'KYUUUUYK', 'KKKKKKKK'],
  };
  const BARREL = [
    '.KKKKKK.',
    'KRRRRRrK',
    'KWWWWWWK',
    'KRKRRKrK',
    'KRRKKRrK',
    'KRKRRKrK',
    'KWWWWWWK',
    'KRRRRRrK',
    'KRRRRRrK',
    '.KKKKKK.',
  ];
  const PALM = [
    '...GG..G........',
    '..GgGGGGGG......',
    '.GG..GGgGGGG....',
    'G...GG.UGG.GG...',
    '...G..UU...G.G..',
    '.....UU.........',
    '.....UU.........',
    '.....uU.........',
    '......UU........',
    '......Uu........',
    '......UU........',
    '......uU........',
  ];

  // ---- The boss: the Scrap Crab, a walking tank (56 × 40), drawn with shapes then outlined.
  function crab(frame, hurt, claw) {
    const w = 56, h = 40, px = Array.from({length: h}, () => Array(w).fill('.'));
    const rect = (x, y, rw, rh, c) => { for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) if (px[j] && i >= 0 && i < w) px[j][i] = c; };
    const ell = (cx, cy, rx, ry, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1) px[j][i] = c; };
    // legs
    const step = frame % 2 ? 1 : 0;
    for (const [x, d] of [[10, 0], [20, 1], [34, 0], [44, 1]]) {
      const up = (d + step) % 2 ? 2 : 0;
      rect(x, 26 - up, 3, 10 + up, 'f'); rect(x - 2, 35, 7, 3, 'e'); rect(x - 2, 35, 7, 1, 'E');
    }
    // hull
    ell(28, 20, 22, 11, hurt ? 'W' : 'O');
    ell(28, 17, 20, 7, hurt ? 'W' : 'Y');
    rect(8, 22, 41, 3, hurt ? 'W' : 'o');
    for (let i = 10; i < 48; i += 6) rect(i, 25, 2, 2, 'K');
    // rivets and plates
    for (let i = 14; i < 44; i += 5) px[13][i] = 'o';
    // cannon turret
    rect(22, 6, 13, 6, 'e'); rect(22, 6, 13, 2, 'E'); rect(10, 8, 13, 3, 'f'); rect(8, 7, 3, 5, 'e');
    // eye
    ell(28, 15, 3, 2, 'K'); ell(28, 15, 2, 1, frame % 4 < 2 ? 'R' : 'P'); px[14][27] = 'W';
    // claws (raised when attacking)
    const cy = claw ? 4 : 16;
    rect(1, cy + 4, 9, 4, 'O'); rect(0, cy, 5, 4, 'Y'); rect(0, cy + 8, 5, 4, 'Y'); rect(5, cy + 2, 3, 2, 'o');
    rect(47, cy + 4, 9, 4, 'O'); rect(51, cy, 5, 4, 'Y'); rect(51, cy + 8, 5, 4, 'Y'); rect(48, cy + 2, 3, 2, 'o');
    rect(8, 18, 4, 3, 'o'); rect(44, 18, 4, 3, 'o');
    return outline(px.map(r => r.join('')));
  }
  function outline(rows) {
    const h = rows.length, w = rows[0].length, out = rows.map(r => r.split(''));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (rows[y][x] !== '.') continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => rows[y + dy] && rows[y + dy][x + dx] && rows[y + dy][x + dx] !== '.' && rows[y + dy][x + dx] !== 'K')) out[y][x] = 'K';
    }
    return out.map(r => r.join(''));
  }

  function paint(rows, colors = COLORS) {
    const h = rows.length, w = Math.max(...rows.map(r => r.length));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const k = row[i]; if (k !== '.' && colors[k]) { x.fillStyle = colors[k]; x.fillRect(i, j, 1, 1); } } });
    return c;
  }
  function flip(canvas) {
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
    const x = c.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(canvas, 0, 0);
    return c;
  }
  const whiten = rows => rows.map(r => r.replace(/[^.K]/g, 'W'));

  function buildAll() {
    const S = {};
    const add = (name, rows, mirror = true) => { S[name] = paint(rows); if (mirror) S[name + 'L'] = flip(S[name]); };
    for (const k in TORSO) add('t_' + k, TORSO[k]);
    for (const k in LEGS) add('l_' + k, LEGS[k]);
    add('heroDead', DEAD);
    const robot = (prefix, set) => { for (const k in set) { const rows = outline(set[k]); add(prefix + k, rows); add(prefix + 'hit_' + k, whiten(rows)); } };
    robot('robot_', ROBOT); robot('rabbit_', RABBIT); robot('mush_', MUSHROOM); robot('dog_', DOG); robot('wolf_', WOLF);
    robot('mecha_', MECHA); robot('dragon_', DRAGON); robot('ship_', SHIP); robot('drone_', DRONE);
    add('missile', MISSILE); add('gear', outline(GEAR), false);
    for (const k in HOSTAGE) add('hostage_' + k, HOSTAGE[k]);
    add('ingot', INGOT, false);
    for (const l of ['R', 'S', 'G']) add('item_' + l, CRATE_ITEM(l), false);
    add('nadeIcon', NADE_ICON, false); add('heart', HEART, false); add('grenade', GRENADE, false);
    for (const k in TILES) add(k, TILES[k], false);
    add('barrel', BARREL, false); add('barrelHit', whiten(BARREL), false);
    add('palm', PALM, false);
    for (let f = 0; f < 4; f++) { add('crab' + f, crab(f, false, false)); add('crabClaw' + f, crab(f, false, true)); }
    add('crabHit', crab(0, true, false)); add('crabHitClaw', crab(0, true, true));
    return S;
  }

  root.LeadSprites = {COLORS, buildAll};
})(this);
