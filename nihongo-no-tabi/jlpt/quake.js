// Earthquakes along the road: one every seven to thirteen stops, some gentle, some strong. People react each in their own way,
// and what they say afterwards teaches the grammar and the words for feelings that belong to that level.
(function (root) {
  const cell = q => { const [jp, kana, en] = q.trim().split('~'); return { jp, kana, en, es: en } };
  // stop | strength 1 to 4
  const POWER = Object.fromEntries('7:1 14:2 26:1 39:2 49:3 56:2 66:1 79:3 89:2 101:1 111:4 118:1 125:3 134:2 141:1 149:3 159:2 167:4 174:2 183:1 190:3 198:2 208:1 218:4 228:2 238:3 245:1 254:2 264:3 274:4'.split(' ').map(x => x.split(':').map(Number)));
  // Japan's own scale says how strongly a place shook, not how big the quake was
  const SHINDO = [, ['震度3', 'しんどさん', 'Intensity 3: lamps swing and dishes rattle'], ['震度4', 'しんどよん', 'Intensity 4: most people are startled'], ['震度5弱', 'しんどごじゃく', 'Intensity 5 lower: books fall and people hold on'], ['震度6弱', 'しんどろくじゃく', 'Intensity 6 lower: it is hard to stay standing']];
  // who | the feeling | the line, with the point in [ ] | two that don't fit | pattern | what it does
  const ROWS = `#5
ko|こわい~こわい~scared|じめんが [ゆれています]。~じめんが [ゆれています]。~The ground is shaking.|ゆれません|ゆれないで|〜ています|Something going on right now: verb て-form + います.
obaa|だいじょうぶ~だいじょうぶ~all right|あたまを [まもってください]。~あたまを [まもってください]。~Please protect your head.|まもりました|まもりますか|〜てください|A polite request: verb て-form + ください.
okami|こわい~こわい~scared|そとへ [でないでください]。~そとへ [でないでください]。~Please don’t go outside.|でてください|でました|〜ないでください|Asking someone not to do something: ない-form + でください.
ko|こわかった~こわかった~was scared|とても [こわかったです]。~とても [こわかったです]。~I was very scared.|こわいでした|こわくです|い-adjective, past|い changes to かった: こわい → こわかった. Never こわいでした.
nou|びっくり~びっくり~startled|じしんが [ありましたから]、 びっくりしました。~じしんが [ありましたから]、 びっくりしました。~There was an earthquake, so I was startled.|ありますまで|ありましたより|〜から|Gives the reason. The reason comes first, then から.
so|あんしん~あんしん~relief|[もう] だいじょうぶです。 いっしょに いきましょう。~[もう] だいじょうぶです。 いっしょに いきましょう。~It’s all right now. Let’s go together.|まだ|あまり|もう|もう: already, now at last. まだ would mean “still”, or “not yet”.
#4
daiku|危ない~あぶない~dangerous|棚が [倒れそうです]。~たなが [たおれそうです]。~The shelf looks as if it’s about to fall.|倒れるそうです|倒れたいです|〜そうです (looks like)|ます-stem + そう: it looks about to happen. 倒れるそうです would mean “I hear that it falls”.
haha|心配~しんぱい~worry|揺れが [止まったら]、 外に 出ましょう。~ゆれが [とまったら]、 そとに でましょう。~When the shaking stops, let’s go outside.|止まっても|止まりながら|〜たら|Once A has happened, then B: past form + ら.
sho|残念~ざんねん~a pity|お皿が 全部 [割れてしまいました]。~おさらが ぜんぶ [われてしまいました]。~All the plates broke, unfortunately.|割れておきました|割れてみました|〜てしまう|Something regrettable that can’t be undone: て-form + しまう.
sensei|不安~ふあん~uneasy|また 揺れる [かもしれません]。~また ゆれる [かもしれません]。~It might shake again.|つもりです|ことができます|〜かもしれない|It’s possible, though not certain.
#3
gaku|驚く~おどろく~to be startled|家を出た[とたん]、大きく揺れ始めた。~いえをでた[とたん]、おおきくゆれはじめた。~The moment I left the house, it began to shake hard.|うちに|最中|〜たとたん|The very moment A happened, B followed, to the speaker’s surprise. Past form + とたん.
kaisha|焦る~あせる~to panic|暗くならない[うちに]、家族に連絡しよう。~くらくならない[うちに]、かぞくにれんらくしよう。~Let me contact my family before it gets dark.|とたんに|せいで|〜ないうちに|Before a change happens and it’s too late: ない-form + うちに.
ko|不安~ふあん~uneasy|余震が[怖くてたまらない]。~よしんが[こわくてたまらない]。~I’m unbearably scared of the aftershocks.|怖いおかげだ|怖いはずがない|〜てたまらない|A feeling too strong to hold back: て-form + たまらない.
obaa|ほっとする~ほっとする~to be relieved|声を聞いて、涙が出る[ほど]ほっとした。~こえをきいて、なみだがでる[ほど]ほっとした。~Hearing your voice, I was so relieved I could have cried.|ばかり|だけ|〜ほど|To such an extent that…: it says how strong the feeling is.
ekiin|落ち着く~おちつく~to calm down|係員の指示に従う[ようにしてください]。~かかりいんのしじにしたがう[ようにしてください]。~Please make sure you follow the staff’s instructions.|ことになった|わけがない|〜ようにする|Make an effort to do it, every time: dictionary form + ようにする.
ryo|恐ろしい~おそろしい~terrifying|津波が来る[おそれがあります]。~つなみがくる[おそれがあります]。~There is a danger that a tsunami will come.|ことにします|おかげです|〜おそれがある|There is a danger of something bad. You’ll hear it in news and warnings.
tenin|困る~こまる~to be in trouble|停電の[せいで]、レジが使えない。~ていでんの[せいで]、レジがつかえない。~Because of the power cut, the till doesn’t work.|おかげで|くせに|〜せいで|Blames a cause for a bad result. おかげで is for good results.
daiku|感心する~かんしんする~to be impressed|しっかり固定した[おかげで]、家具は倒れなかった。~しっかりこていした[おかげで]、かぐはたおれなかった。~Thanks to fixing it firmly, the furniture didn’t fall.|せいで|くせに|〜おかげで|Thanks to…: a cause that brought a good result.
haha|心細い~こころぼそい~to feel alone|一人でいる[より]、みんなといるほうが安心だ。~ひとりでいる[より]、みんなといるほうがあんしんだ。~Being with everyone is more reassuring than being alone.|さえ|まで|〜より〜ほうが|A compared with B: it’s the one with ほうが that wins.
so|祈る~いのる~to pray|みんな無事である[ことを]祈っています。~みんなぶじである[ことを]いのっています。~I am praying that everyone is safe.|ものを|ところを|〜ことを祈る|こと turns a whole sentence into something you can pray for.
kaisha|慌てる~あわてる~to be flustered|今、避難[しているところ]です。~いま、ひなん[しているところ]です。~We’re in the middle of evacuating.|したつもり|しがたい|〜ているところ|Right in the middle of doing it.
gaku|悔しい~くやしい~frustrated|準備して[おけばよかった]。~じゅんびして[おけばよかった]。~I wish I had prepared.|おくことだ|おいたらいい|〜ばよかった|Regret about something not done: ば-form + よかった.
sensei|冷静~れいせい~calm|慌て[ずに]、机の下に入りなさい。~あわて[ずに]、つくえのしたにはいりなさい。~Get under your desks without panicking.|なくて|ないと|〜ずに|Without doing A, do B: the same as 〜ないで, a little more formal.
nou|辛い~つらい~painful|水が出ない[と困る]。~みずがでない[とこまる]。~We’ll be in trouble if there’s no water.|とたんに困る|うちに困る|〜と困る|If A happens, it’s a problem for me.
#2
kaisha|動揺する~どうようする~to be shaken|状況が分かり[次第]、ご連絡いたします。~じょうきょうがわかり[しだい]、ごれんらくいたします。~We will contact you as soon as we know the situation.|つつ|かねて|〜次第|As soon as A is done, B will follow: ます-stem + 次第. For plans, not for the past.
ekiin|諦める~あきらめる~to give up|運転を見合わせ[ざるを得ません]。~うんてんをみあわせ[ざるをえません]。~We have no choice but to suspend the trains.|かねません|得ません|〜ざるを得ない|No choice but to…: ない-stem + ざるを得ない.
bengo|懸念する~けねんする~to be concerned|古い塀は倒れ[かねない]。~ふるいへいはたおれ[かねない]。~An old wall could well fall down.|かねる|きれない|〜かねない|A bad thing could well happen: ます-stem + かねない. かねる is the opposite: unable to.
haha|気が気でない~きがきでない~beside oneself with worry|電話が通じず、心配[でならない]。~でんわがつうじず、しんぱい[でならない]。~I can’t get through by phone, and I’m worried sick.|にすぎない|どころではない|〜てならない|A feeling that comes by itself and can’t be stopped.
gaku|それどころではない~それどころではない~no time for that|揺れが続いて、勉強[どころではない]。~ゆれがつづいて、べんきょう[どころではない]。~With the shaking going on, this is no time for studying.|に限らない|に越したことはない|〜どころではない|The situation leaves no room for it.
okami|張り詰める~はりつめる~to be tense|大地震に[備えて]、水を買っておいた。~おおじしんに[そなえて]、みずをかっておいた。~I bought water in preparation for a big earthquake.|応じて|沿って|〜に備えて|Getting ready for something that may come.
sensei|気を引き締める~きをひきしめる~to stay alert|年齢を[問わず]、誰でも訓練に参加できる。~ねんれいを[とわず]、だれでもくんれんにさんかできる。~Anyone can join the drill, regardless of age.|めぐって|こめて|〜を問わず|Regardless of: it makes no difference.
hakase|見守る~みまもる~to watch over|揺れは次第に収まり[つつある]。~ゆれはしだいにおさまり[つつある]。~The shaking is gradually dying down.|ようがない|っこない|〜つつある|A change is under way: ます-stem + つつある. Mostly written.
kyoju|見抜く~みぬく~to see through|実験の結果に[基づいて]、建物が設計された。~じっけんのけっかに[もとづいて]、たてものがせっけいされた。~The building was designed on the basis of test results.|つれて|かけて|〜に基づいて|On the basis of facts, rules or results.
ryoko|言葉を失う~ことばをうしなう~to be lost for words|あまりの揺れに、立っている[ことさえ]できなかった。~あまりのゆれに、たっている[ことさえ]できなかった。~The shaking was such that I couldn’t even stand.|ことなく|ことから|〜さえ|“Even”: an extreme example, so everything else goes without saying.
daiku|やりきれない~やりきれない~unbearable|長年住んだ家だから、見捨てる[わけにはいかない]。~ながねんすんだいえだから、みすてる[わけにはいかない]。~I’ve lived in this house for years, so I can’t just abandon it.|っぱなしだ|わけだ|〜わけにはいかない|Not physically impossible, but something you can’t allow yourself to do.
so|感謝する~かんしゃする~to be thankful|助けてくれた人に感謝せ[ずにはいられない]。~たすけてくれたひとにかんしゃせ[ずにはいられない]。~I can’t help being grateful to those who helped.|ずにすむ|ないばかりだ|〜ずにはいられない|Can’t help doing or feeling it. する becomes せずには.
kaisha|苛立つ~いらだつ~to be irritated|連絡を待った[あげく]、電池が切れた。~れんらくをまった[あげく]、でんちがきれた。~After all that waiting for word, my battery ran out.|とたん|おかげで|〜あげく|After a lot of trouble, a bad result.
nou|途方に暮れる~とほうにくれる~at a loss|道が崩れて、進み[ようがない]。~みちがくずれて、すすみ[ようがない]。~The road has collapsed, so there’s no way to go on.|かねない|つつある|〜ようがない|There is no way to do it: ます-stem + ようがない.
sho|安堵する~あんどする~to be relieved|被害は小さかった[ものの]、油断はできない。~ひがいはちいさかった[ものの]、ゆだんはできない。~The damage was small, but we can’t let our guard down.|ものなら|ものだから|〜ものの|“Although”: A is true, but B is not what you’d expect from it.
bengo|慎重~しんちょう~careful|契約の内容[次第で]、保険金の額が変わる。~けいやくのないよう[しだいで]、ほけんきんのがくがかわる。~The payout changes depending on the contract.|をよそに|に先立って|〜次第で|It depends on that thing, and changes with it: noun + 次第で.
miko|励ます~はげます~to encourage|悲しみを[乗り越えて]こそ、町は強くなる。~かなしみを[のりこえて]こそ、まちはつよくなる。~It is only by overcoming sorrow that a town grows strong.|乗り越えずに|乗り越えるより|〜てこそ|Only by doing A does B become possible: て-form + こそ.
ryo|身がすくむ~みがすくむ~to freeze with fear|警報を聞く[か聞かないかのうちに]、みんな走り出した。~けいほうをきく[かきかないかのうちに]、みんなはしりだした。~They had hardly heard the warning when everyone started running.|にもかかわらず|とは限らず|〜か〜ないかのうちに|A had hardly happened when B did.
#1
kaisha|呆然とする~ぼうぜんとする~to be stunned|警報が鳴る[や否や]、全員が机の下に潜った。~けいほうがなる[やいなや]、ぜんいんがつくえのしたにもぐった。~No sooner did the alarm sound than everyone dived under their desks.|までもなく|とはいえ|〜や否や|No sooner A than B: dictionary form + や否や. Written style.
gaku|怯える~おびえる~to be frightened|棚は今にも倒れ[んばかりに]揺れていた。~たなはいまにもたおれ[んばかりに]ゆれていた。~The shelves shook as if they would fall at any moment.|んがために|ずじまいに|〜んばかりに|As if about to: ない-stem + んばかりに.
okami|無念~むねん~bitter regret|多くの店が休業を[余儀なくされた]。~おおくのみせがきゅうぎょうを[よぎなくされた]。~Many shops were forced to close.|禁じ得ない|ものともしない|〜を余儀なくされる|Forced into it by circumstances beyond one’s control.
haha|安堵~あんど~relief|子どもの顔を見て、安堵の涙を[禁じ得なかった]。~こどものかおをみて、あんどのなみだを[きんじえなかった]。~Seeing my child’s face, I could not hold back tears of relief.|余儀なくされた|皮切りにした|〜を禁じ得ない|Unable to suppress a feeling. Formal.
kyoju|憂える~うれえる~to grieve over|被災地の様子は、見る[に堪えない]。~ひさいちのようすは、みる[にたえない]。~The state of the stricken area is unbearable to look at.|に足る|に限る|〜に堪えない|Too painful or poor to look at or listen to: with 見る, 聞く, 読む.
hakase|戒める~いましめる~to caution|揺れが収まった[とはいえ]、油断は禁物だ。~ゆれがおさまった[とはいえ]、ゆだんはきんもつだ。~Although the shaking has stopped, we must not be careless.|とあれば|といい|〜とはいえ|“Although it is true that…”: admits A, then limits it.
bengo|決意する~けついする~to resolve|同じ悲劇を繰り返す[まいと]、町は堤防を築いた。~おなじひげきをくりかえす[まいと]、まちはていぼうをきずいた。~Determined not to repeat the tragedy, the town built a sea wall.|べく|がてら|〜まいと|Determined not to: dictionary form + まい.
sensei|痛感する~つうかんする~to feel keenly|日頃の訓練[あっての]無事である。~ひごろのくんれん[あっての]ぶじである。~We are safe only because of our regular drills.|なりの|めいた|〜あっての|B exists only thanks to A: noun + あっての + noun.
ryo|畏れる~おそれる~to hold in awe|海の力は、人の想像を超える[ものがある]。~うみのちからは、ひとのそうぞうをこえる[ものがある]。~There is something in the power of the sea that goes beyond imagination.|に至る|までだ|〜ものがある|Something about it makes you feel this strongly.
daiku|奮い立つ~ふるいたつ~to be roused|寒さを[ものともせず]、人々は復旧に当たった。~さむさを[ものともせず]、ひとびとはふっきゅうにあたった。~Undaunted by the cold, people set about the repairs.|よそに|機に|〜をものともせず|Undaunted by hardship. Praise for others, never for oneself.
so|哀悼する~あいとうする~to mourn|亡くなった方々を思うと、胸が痛む[限りだ]。~なくなったかたがたをおもうと、むねがいたむ[かぎりだ]。~My heart aches beyond words when I think of those who died.|始末だ|までのことだ|〜限りだ|The feeling has reached its limit.
sho|案じる~あんじる~to be anxious about|品薄になる[と見るや]、客が殺到した。~しなうすになる[とみるや]、きゃくがさっとうした。~The moment they saw stocks run low, customers rushed in.|にひきかえ|ともなく|〜と見るや|As soon as they saw that A, they did B.
miko|慈しむ~いつくしむ~to cherish|当たり前の毎日が、[かけがえのない]ものに思えた。~あたりまえのまいにちが、[かけがえのない]ものにおもえた。~Ordinary days came to seem irreplaceable.|たわいのない|そっけない|かけがえのない|Irreplaceable: used for people, time and life.
hogaku|憤る~いきどおる~to be indignant|災害に[かこつけて]値上げするとは、許せない。~さいがいに[かこつけて]ねあげするとは、ゆるせない。~Using the disaster as a pretext to raise prices is unforgivable.|即して|ひきかえ|〜にかこつけて|Using something as an excuse.
gijutsu|身を引き締める~みをひきしめる~to brace oneself|設計は、想定外の揺れにも耐え[得る]ものでなければならない。~せっけいは、そうていがいのゆれにもたえ[うる]ものでなければならない。~The design must be able to withstand shaking beyond what is expected.|かねる|そびれる|〜得る|It is possible: ます-stem + うる, or える. The negative is always えない.
okami|胸をなで下ろす~むねをなでおろす~to breathe a sigh of relief|全員の無事を確かめて[からというもの]、やっと眠れるようになった。~ぜんいんのぶじをたしかめて[からというもの]、やっとねむれるようになった。~Ever since I made sure that everyone was safe, I have at last been able to sleep.|までもなく|かたがた|〜てからというもの|Ever since A, things have been different.
kaisha|狼狽する~ろうばいする~to be thrown into confusion|余震が続く[なか]、記者会見が行われた。~よしんがつづく[なか]、きしゃかいけんがおこなわれた。~The press conference was held amid continuing aftershocks.|が早いか|ばこそ|〜なか|In the middle of difficult conditions.
nou|感極まる~かんきわまる~to be overcome with emotion|再び田に水が入り、感激[の極みだ]。~ふたたびたにみずがはいり、かんげき[のきわみだ]。~Water is in the paddies again. I am moved beyond measure.|のきらいがある|の始末だ|〜の極み|The utmost degree of something: noun + の極み.`;
  const POOL = { 5: [], 4: [], 3: [], 2: [], 1: [] }; { let lv = 0; for (const l of ROWS.split('\n')) { if (l[0] === '#') { lv = +l[1]; continue } const [who, feel, say, a, b, point, why] = l.split('|'), x = cell(say), cut = t => t.replace(/\[(.*?)\]/, '＿＿＿'), full = t => t.replace(/[[\]]/g, ''), right = x.jp.match(/\[(.*?)\]/)[1]; POOL[lv].push({ who, feel: cell(feel), full: { jp: full(x.jp), kana: full(x.kana), en: x.en, es: x.en }, gap: { jp: cut(x.jp), kana: cut(x.kana), en: x.en, es: x.en }, right, rightKana: x.kana.match(/\[(.*?)\]/)[1], opts: [right, a, b], point, why }) } }
  const STOPS = Object.keys(POWER).map(Number), levelAt = s => s < 32 ? 5 : s < 55 ? 4 : s < 125 ? 3 : s < 193 ? 2 : 1;
  // two sentences each time; no sentence comes back until all of its level have been used
  const lessons = s => { const lv = levelAt(s), i = STOPS.filter(x => levelAt(x) === lv).indexOf(s), P = POOL[lv]; return [P[(i * 2) % P.length], P[(i * 2 + 1) % P.length]] };
  // what each person does while the ground moves
  const REACT = { ko: 'cling', jido1: 'cling', jido2: 'cling', obaa: 'crouch', haha: 'crouch', okami: 'crouch', baa: 'crouch', so: 'pray', miko: 'pray', henro: 'pray', komuso: 'calm', bushi: 'brace', ban: 'brace', rikishi: 'brace', ninja: 'leap', kage: 'leap', kaisha: 'look', ryoko: 'look', gaku: 'stagger', sho: 'stagger', nou: 'stagger', maiko: 'stagger', daiku: 'brace', ekiin: 'calm', sensei: 'calm', kusushi: 'crouch', robo: 'calm', tanuki: 'tumble', kappa: 'tumble', yurei: 'calm' }, WAYS = ['crouch', 'stagger', 'look', 'cling', 'brace', 'tumble'];
  const reactOf = (who, i = 0) => REACT[who] || WAYS[i % WAYS.length];
  // what is shouted while it shakes, by level
  const CRY = { 5: ['うわあ！', 'こわいよ！', 'あぶない！', 'だいじょうぶ？'], 4: ['危ない！', '机の 下へ！', '落ちるぞ！', '大丈夫？'], 3: ['頭を守って！', '離れて！', '落ち着いて！', '長いな……'], 2: ['火を消せ！', '慌てるな！', '収まるまで待て！', '震源はどこだ？'], 1: ['伏せろ！', '身を低くしろ！', '只事ではない！', '落下物に注意！'] };
  const api = { POWER, SHINDO, POOL, STOPS, levelAt, lessons, reactOf, REACT, WAYS, CRY }; root.Quake = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
