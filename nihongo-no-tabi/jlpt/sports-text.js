// 運動場: the sports brought over from Madrid Libre. What each one is, how to play it (Japanese ~ reading ~ English), and what is called out at each level.
const cell = t => { const [jp, kana, en] = t.split('~'); return { jp, kana, en, es: en } };
const G = `billiards|ビリヤード|ビリヤード|Billiards: pot the ball that’s called|玉|40
ビリヤードは、 棒で 玉を 打つ 遊びです。~ビリヤードは、 ぼうで たまを うつ あそびです。~In billiards you strike balls with a stick.
白い 玉だけを 打ちます。~しろい たまだけを うちます。~You only strike the white ball.
玉には 番号と 色が あります。~たまには ばんごうと いろが あります。~Each ball has a number and a colour.
番号と 色を よく 聞いて ください。 その 玉を ねらいます。~ばんごうと いろを よく きいて ください。 その たまを ねらいます。~Listen for the number and the colour. That’s the ball to aim for.
指を 後ろに 引いて、 離すと、 打てます。~ゆびを うしろに ひいて、 はなすと、 うてます。~Pull your finger back and let go to shoot.
言われた 玉が 入ると、 三点です。 ほかの 玉は 一点です。~いわれた たまが はいると、 さんてんです。 ほかの たまは いってんです。~The ball that was called scores three. Any other ball scores one.
白い 玉が 落ちると、 一点 減ります。 八回で 九点 取れば、 勝ちです。~しろい たまが おちると、 いってん へります。 はっかいで きゅうてん とれば、 かちです。~If the white ball drops you lose a point. Score nine in eight shots to win.
#darts|ダーツ|ダーツ|Darts: hit the number you hear|的|35
ダーツは、 矢を 的に 投げる 遊びです。~ダーツは、 やを まとに なげる あそびです。~In darts you throw arrows at a target.
的には、 一から 二十までの 数字が あります。~まとには、 いちから にじゅうまでの すうじが あります。~The target has the numbers from one to twenty.
数字を 聞いて、 そこを ねらって ください。~すうじを きいて、 そこを ねらって ください。~Listen to the number, and aim there.
指で 輪を 動かします。 手が 少し 震えます。~ゆびで わを うごかします。 てが すこし ふるえます。~Move the ring with your finger. Your hand trembles a little.
指を 離すと、 矢が 飛びます。~ゆびを はなすと、 やが とびます。~Let go, and the dart flies.
細い 輪に 当たると、 二点です。 ほかの 所は 一点です。~ほそい わに あたると、 にてんです。 ほかの ところは いってんです。~The thin rings score two. The rest of that number scores one.
矢は 九本です。 五点 取れば、 勝ちです。~やは きゅうほんです。 ごてん とれば、 かちです。~You have nine darts. Score five to win.
#yuki|スノーボード|スノーボード|Snowboard: down the mountain on a call|雪|40
雪の 山を、 板に 乗って 滑ります。~ゆきの やまを、 いたに のって すべります。~You ride a board down a snowy mountain.
道の 途中に、 のれんが あります。 向こうは 見えません。~みちの とちゅうに、 のれんが あります。 むこうは みえません。~There are curtains across the way. You can’t see what’s behind them.
声を よく 聞いて ください。 どう すれば いいか、 教えて くれます。~こえを よく きいて ください。 どう すれば いいか、 おしえて くれます。~Listen closely: the voice tells you what to do.
右か 左に 曲がる ときは、 指を 横に 動かします。~みぎか ひだりに まがる ときは、 ゆびを よこに うごかします。~To turn right or left, swipe sideways.
跳ぶ ときは 上、 しゃがむ ときは 下です。~とぶ ときは うえ、 しゃがむ ときは したです。~Swipe up to jump and down to crouch.
三回 ぶつかると、 終わりです。~さんかい ぶつかると、 おわりです。~Three crashes and it’s over.
のれんを 十五 くぐれば、 勝ちです。~のれんを じゅうご くぐれば、 かちです。~Pass fifteen curtains to win.
#nami|サーフィン|サーフィン|Surfing: inside the wave|波|40
海で、 大きい 波に 乗ります。~うみで、 おおきい なみに のります。~You ride a big wave at sea.
波は あなたの 後ろから 来ます。 止まりません。~なみは あなたの うしろから きます。 とまりません。~The wave comes from behind you, and it doesn’t stop.
水の カーテンの 向こうは、 見えません。~みずの カーテンの むこうは、 みえません。~You can’t see past the curtains of water.
仲間の 声を 聞いて、 すぐに 動いて ください。~なかまの こえを きいて、 すぐに うごいて ください。~Listen to your friend’s voice and move at once.
左右に 動く、 跳ぶ、 しゃがむ。 この 四つだけです。~さゆうに うごく、 とぶ、 しゃがむ。 この よっつだけです。~Left, right, jump, crouch: only these four.
三回 落ちたら、 今日は 終わりです。~さんかい おちたら、 きょうは おわりです。~Fall three times and you’re done for today.
十五回 うまく いけば、 勝ちです。~じゅうごかい うまく いけば、 かちです。~Get through fifteen times to win.
#sukebo|スケートボード|スケートボード|Skateboard: through the evening streets|板|40
夕方の 町を、 板に 乗って 走ります。~ゆうがたの まちを、 いたに のって はしります。~You ride a board through the town in the evening.
店の のれんが、 道を ふさいで います。~みせの のれんが、 みちを ふさいで います。~Shop curtains hang across the road.
友達が 先に 行って、 大きい 声で 教えて くれます。~ともだちが さきに いって、 おおきい こえで おしえて くれます。~A friend has gone ahead and shouts back to you.
聞こえたら、 指を その 方向に 動かします。~きこえたら、 ゆびを その ほうこうに うごかします。~When you hear it, swipe that way.
跳ぶと、 技が 出ます。 技の 名前も 覚えて ください。~とぶと、 わざが でます。 わざの なまえも おぼえて ください。~When you jump you do a trick. Learn their names too.
三回 転んだら、 終わりです。~さんかい ころんだら、 おわりです。~Fall over three times and it’s over.
のれんを 十五 くぐれば、 勝ちです。~のれんを じゅうご くぐれば、 かちです。~Pass fifteen curtains to win.`;
export const SPORTS = G.split('\n#').map(b => { const [h, ...l] = b.split('\n'), [id, jp, kana, en, art, pay] = h.split('|'); return { id, jp, kana, en, es: en, art, pay: +pay, sport: true, how: l.map(cell) } });
// ---------- numbers and balls
const ONES = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'], KAN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
export const number = n => ({ jp: (n > 19 ? KAN[Math.floor(n / 10)] : '') + (n > 9 ? '十' : '') + KAN[n % 10], kana: (n > 19 ? ONES[Math.floor(n / 10)] : '') + (n > 9 ? 'じゅう' : '') + ONES[n % 10] });
// a number with 点 or 回, read as people say it
export function count(n, w = '点') { if (!n) return { jp: w === '点' ? '零点' : 'ゼロ回', kana: w === '点' ? 'れいてん' : 'ゼロかい' }; const t = n > 9 ? (n > 19 ? ONES[Math.floor(n / 10)] : '') + 'じゅう' : '', u = n % 10, end = w === '点' ? 'てん' : 'かい', soft = { 1: 'いっ', 8: 'はっ', ...(w === '回' ? { 6: 'ろっ' } : {}) }; return { jp: number(n).jp + w, kana: (u ? t + (soft[u] || ONES[u]) : t.replace(/う$/, 'っ')) + end } }
export const BALLS = [null, ['黄色い', 'きいろい', 'yellow', '#e8b81c'], ['青い', 'あおい', 'blue', '#1f58c0'], ['赤い', 'あかい', 'red', '#d8281f'], ['紫の', 'むらさきの', 'purple', '#6a2a92'], ['オレンジの', 'オレンジの', 'orange', '#f07018'], ['緑の', 'みどりの', 'green', '#1c8a46'], ['茶色い', 'ちゃいろい', 'brown', '#7a3c1c'], ['黒い', 'くろい', 'black', '#17171c']];
export function ballCall(n, lv) { const [c, ck, en] = BALLS[n], N = number(n), nk = { 4: 'よん', 7: 'なな' }[n] || N.kana; return lv === 0 ? cell(`${N.jp}番！ ${c} 玉です。~${nk}ばん！ ${ck} たまです。~Number ${n}! The ${en} ball.`) : lv === 1 ? cell(`${c} 玉を 入れて ください。 ${N.jp}番です。~${ck} たまを いれて ください。 ${nk}ばんです。~Pot the ${en} ball, please. Number ${n}.`) : cell(`次は、 ${c} ${N.jp}番を 落として いただけますか。~つぎは、 ${ck} ${nk}ばんを おとして いただけますか。~Would you pot the ${en} number ${n} next?`) }
// lv 0: the number. lv 1: in a sentence, or the one before or after. lv 2: a small sum
export function dartCall(n, lv, r = Math.random) { const N = number(n), a = x => number(x); if (lv === 0) return cell(`${N.jp}！~${N.kana}！~${n}!`); if (lv === 1) { const k = r() * 3 | 0; if (k === 1 && n > 1) { const q = a(n - 1); return cell(`${q.jp}の 次の 数字です。~${q.kana}の つぎの すうじです。~The number after ${n - 1}.`) } if (k === 2 && n < 20) { const q = a(n + 1); return cell(`${q.jp}の 前の 数字です。~${q.kana}の まえの すうじです。~The number before ${n + 1}.`) } return cell(`${N.jp}を ねらって ください。~${N.kana}を ねらって ください。~Aim for ${n}, please.`) } if (r() < .5 && n > 2) { const x = 1 + (r() * (n - 1) | 0), A = a(x), B = a(n - x); return cell(`${A.jp} 足す ${B.jp}は？~${A.kana} たす ${B.kana}は？~${x} plus ${n - x}?`) } const y = 1 + (r() * (29 - n) | 0), A = a(n + y), B = a(y); return cell(`${A.jp} 引く ${B.jp}は？~${A.kana} ひく ${B.kana}は？~${n + y} minus ${y}?`) }
// ---------- what is shouted on the way. l r u d: left, right, jump, crouch
const C = s => s.split('\n').map(cell);
export const CALLS = [{ l: C('左！~ひだり！~Left!\n左へ！~ひだりへ！~To the left!'), r: C('右！~みぎ！~Right!\n右へ！~みぎへ！~To the right!'), u: C('ジャンプ！~ジャンプ！~Jump!\n跳んで！~とんで！~Jump!'), d: C('しゃがんで！~しゃがんで！~Crouch!\n頭、 下！~あたま、 した！~Head down!') },
  { l: C('左に 曲がって ください！~ひだりに まがって ください！~Turn left, please!\n右は だめです！ 左へ！~みぎは だめです！ ひだりへ！~Not right! Go left!\n左の 道が いいです！~ひだりの みちが いいです！~The way on the left is good!'), r: C('右に 曲がって ください！~みぎに まがって ください！~Turn right, please!\n左は 危ない！ 右へ！~ひだりは あぶない！ みぎへ！~Left is dangerous! Go right!\n右の 道が 広いです！~みぎの みちが ひろいです！~The way on the right is wider!'), u: C('石が ありますよ。 跳んで！~いしが ありますよ。 とんで！~There’s a rock. Jump!\n高く 跳んで ください！~たかく とんで ください！~Jump high, please!\n下に 穴が あります！~したに あなが あります！~There’s a hole at your feet!'), d: C('頭を 下げて ください！~あたまを さげて ください！~Lower your head, please!\n天井が 低いですよ！~てんじょうが ひくいですよ！~The ceiling is low!\n小さく なって！~ちいさく なって！~Make yourself small!') },
  { l: C('左に よけろ！~ひだりに よけろ！~Dodge to the left!\n右側は 行き止まりだ！~みぎがわは いきどまりだ！~The right side is a dead end!\n右から 何か 来るぞ！~みぎから なにか くるぞ！~Something’s coming from the right!\n左寄りに 進め！~ひだりよりに すすめ！~Keep to the left!'), r: C('右に よけろ！~みぎに よけろ！~Dodge to the right!\n左側は 通れないぞ！~ひだりがわは とおれないぞ！~You can’t get through on the left!\n左から 崩れて くるぞ！~ひだりから くずれて くるぞ！~It’s collapsing from the left!\n右寄りに 進め！~みぎよりに すすめ！~Keep to the right!'), u: C('跳び越えろ！~とびこえろ！~Leap over it!\n足元に 気を つけろ！~あしもとに きを つけろ！~Watch your feet!\n溝が あるぞ、 踏み切れ！~みぞが あるぞ、 ふみきれ！~There’s a ditch, take off!'), d: C('身を かがめろ！~みを かがめろ！~Duck down!\n頭上に 注意！~ずじょうに ちゅうい！~Watch out overhead!\n腰を 落とせ！~こしを おとせ！~Drop your hips!') }];
export const BUMP = C('いたっ！~いたっ！~Ouch!\n残念！~ざんねん！~Too bad!\nどんまい！~どんまい！~Never mind!'), PRAISE = C('うまい！~うまい！~Nice!\nいいね！~いいね！~Good!\nその 調子！~その ちょうし！~Keep it up!\n完璧！~かんぺき！~Perfect!'), TRICK = C('オーリー！~オーリー！~An ollie!\n一回転！~いっかいてん！~A full spin!\n空中で つかんだ！~くうちゅうで つかんだ！~Grabbed it in the air!');
