// あそび処: what each traditional game is, how to play it step by step (Japanese ~ reading ~ English), and what a win pays.
const cell = t => { const [jp, kana, en] = t.split('~'); return { jp, kana, en, es: en } };
const G = `janken|じゃんけん|じゃんけん|Janken, then “look that way!”|拳|20
じゃんけんは、 手の 形で 勝負します。~じゃんけんは、 ての かたちで しょうぶします。~Janken is decided by the shape of your hand.
グーは 石、 チョキは はさみ、 パーは 紙です。~グーは いし、 チョキは はさみ、 パーは かみです。~Gū is a stone, choki is scissors and pā is paper.
石は はさみに、 はさみは 紙に、 紙は 石に 勝ちます。~いしは はさみに、 はさみは かみに、 かみは いしに かちます。~Stone beats scissors, scissors beat paper, and paper beats stone.
「最初は グー、 じゃんけん ぽん！」で 出します。~「さいしょは グー、 じゃんけん ぽん！」で だします。~You show your hand on “Saisho wa gū, janken pon!”
同じ ときは 「あいこで しょ！」で もう一度です。~おなじ ときは 「あいこで しょ！」で もういちどです。~If both are the same, say “Aiko de sho!” and go again.
勝ったら 「あっち 向いて ホイ！」と 指を さします。~かったら 「あっち むいて ホイ！」と ゆびを さします。~If you win, say “Acchi muite hoi!” (look that way!) and point somewhere.
相手が 同じ 方を 向いたら、 一点です。 三点で 勝ちです。~あいてが おなじ ほうを むいたら、 いってんです。 さんてんで かちです。~If the other player looks the same way, you get a point. Three points win.
#menko|めんこ|めんこ|Menko: flip the other card|面|30
めんこは、 厚い 紙の 札です。~めんこは、 あつい かみの ふだです。~Menko are thick paper cards.
自分の 札を 地面に たたきつけます。~じぶんの ふだを じめんに たたきつけます。~You slam your card down on the ground.
風で 相手の 札が 裏返ったら、 もらえます。~かぜで あいての ふだが うらがえったら、 もらえます。~If the rush of air flips the other card over, you keep it.
まず、 場所を 決めます。 札の すぐ 横が いいです。~まず、 ばしょを きめます。 ふだの すぐ よこが いいです。~First choose the spot. Right beside the card is best.
次に、 力を 決めます。 強い ほど 風が 出ます。~つぎに、 ちからを きめます。 つよい ほど かぜが でます。~Then choose the strength. The harder you throw, the more air you make.
五回ずつ 投げて、 札が 多い ほうの 勝ちです。~ごかいずつ なげて、 ふだが おおい ほうの かちです。~Each player throws five times. Whoever takes more cards wins.
#ohajiki|おはじき|おはじき|Ohajiki: flick the glass|弾|40
おはじきは、 小さい ガラスの 玉を 指で はじく 遊びです。~おはじきは、 ちいさい ガラスの たまを ゆびで はじく あそびです。~In ohajiki you flick small pieces of glass with a finger.
一つ 選んで、 ほかの 一つを ねらいます。~ひとつ えらんで、 ほかの ひとつを ねらいます。~Choose one piece and aim at another.
引っぱって、 はなすと、 はじきます。~ひっぱって、 はなすと、 はじきます。~Pull back and let go to flick it.
一つだけに 当たったら、 その おはじきを もらえます。~ひとつだけに あたったら、 その おはじきを もらえます。~If it hits exactly one piece, you take that piece.
二つに 当たったり、 外れたり したら、 交代です。~ふたつに あたったり、 はずれたり したら、 こうたいです。~If it hits two, or misses, it’s the other player’s turn.
たくさん 取った ほうの 勝ちです。~たくさん とった ほうの かちです。~Whoever takes more pieces wins.
#kendama|けん玉|けんだま|Kendama: cup and ball|剣|40
けん玉は、 十字の 「けん」と、 糸の ついた 玉で 遊びます。~けんだまは、 じゅうじの 「けん」と、 いとの ついた たまで あそびます。~Kendama is played with a cross-shaped “ken” and a ball on a string.
指で けんを 動かします。 玉は 糸で ついて きます。~ゆびで けんを うごかします。 たまは いとで ついて きます。~Move the ken with your finger. The ball follows on its string.
すばやく 上に 引くと、 玉が 上がります。~すばやく うえに ひくと、 たまが あがります。~Pull up quickly and the ball flies up.
玉の 下に 皿を 入れて、 ひざを 使うように やわらかく 受けます。~たまの したに さらを いれて、 ひざを つかうように やわらかく うけます。~Bring the cup under the ball and catch it softly, as if bending your knees.
大皿、 小皿、 中皿、 最後は 「とめけん」です。~おおざら、 こざら、 ちゅうざら、 さいごは 「とめけん」です。~The big cup, the small cup, the middle cup, and last the spike.
六十秒で 百点 取ったら 勝ちです。~ろくじゅうびょうで ひゃくてん とったら かちです。~Score 100 points in sixty seconds to win.
#karuta|いろはかるた|いろはかるた|Iroha karuta: proverbs by ear|札|60
かるたは、 読み札と 絵札で 遊びます。~かるたは、 よみふだと えふだで あそびます。~Karuta is played with reading cards and picture cards.
読む 人が、 ことわざを 読みます。~よむ ひとが、 ことわざを よみます。~The reader reads out a proverb.
最初の 文字が 書いて ある 絵札を さがします。~さいしょの もじが かいて ある えふだを さがします。~Look for the picture card with its first letter.
相手より 早く 札を 取って ください。~あいてより はやく ふだを とって ください。~Take the card before the other player does.
違う 札に さわると 「お手つき」です。 一枚 相手に わたします。~ちがう ふだに さわると 「おてつき」です。 いちまい あいてに わたします。~Touching the wrong card is an “otetsuki”: you give one card away.
札を 多く 取った ほうの 勝ちです。~ふだを おおく とった ほうの かちです。~Whoever takes more cards wins.
#hanafuda|花札|はなふだ|Hanafuda: matching flowers|花|60
花札は 四十八枚です。 一月から 十二月まで、 四枚ずつ あります。~はなふだは よんじゅうはちまいです。 いちがつから じゅうにがつまで、 よんまいずつ あります。~There are 48 flower cards: four for each month from January to December.
月ごとに 花が 決まって います。 一月は 松、 三月は 桜です。~つきごとに はなが きまって います。 いちがつは まつ、 さんがつは さくらです。~Each month has its plant. January is pine, March is cherry blossom.
手札から 一枚 出します。 場に 同じ 月の 札が あれば、 二枚とも 取れます。~てふだから いちまい だします。 ばに おなじ つきの ふだが あれば、 にまいとも とれます。~Play one card. If the table has a card of the same month, you take both.
次に、 山札を 一枚 めくります。 これも 同じ ように 合わせます。~つぎに、 やまふだを いちまい めくります。 これも おなじ ように あわせます。~Then turn over one card from the deck, and match it the same way.
合わない 札は、 場に 残ります。~あわない ふだは、 ばに のこります。~A card with no match stays on the table.
光は 二十点、 タネは 十点、 短冊は 五点、 カスは 一点です。~ひかりは にじゅってん、 タネは じゅってん、 たんざくは ごてん、 カスは いってんです。~Brights are worth 20 points, animals 10, ribbons 5 and plain cards 1.
手札が なくなったら 終わりです。 点が 多い ほうの 勝ちです。~てふだが なくなったら おわりです。 てんが おおい ほうの かちです。~The game ends when the hands are empty. The higher score wins.
#koikoi|こいこい|こいこい|Koi-koi: dare to go on|恋|90
こいこいは、 花札で 役を 作る 遊びです。~こいこいは、 はなふだで やくを つくる あそびです。~In koi-koi you make sets, called yaku, with flower cards.
札の 取り方は、 花合わせと 同じです。~ふだの とりかたは、 はなあわせと おなじです。~You take cards in the same way as in the matching game.
猪、 鹿、 蝶で 「猪鹿蝶」。 五文です。~いのしし、 しか、 ちょうで 「いのしかちょう」。 ごもんです。~Boar, deer and butterflies make “Ino-shika-chō”, worth five.
赤い 短冊が 三枚で 「赤短」、 青い 短冊が 三枚で 「青短」です。~あかい たんざくが さんまいで 「あかたん」、 あおい たんざくが さんまいで 「あおたん」です。~Three red poetry ribbons are “Akatan”; three blue ribbons are “Aotan”.
光が 三枚で 「三光」。 盃と 桜の 幕で 「花見で 一杯」です。~ひかりが さんまいで 「さんこう」。 さかずきと さくらの まくで 「はなみで いっぱい」です。~Three brights are “Sankō”. The sake cup with the cherry curtain is “Hanami de ippai”.
タネと 短冊は 五枚から、 カスは 十枚から 一文です。~タネと たんざくは ごまいから、 カスは じゅうまいから いちもんです。~Five animals or five ribbons are worth one, and so are ten plain cards. Each extra card adds one.
役が できたら、 選びます。 「あがり」で 点を もらうか、 「こいこい」で 続けるか。~やくが できたら、 えらびます。 「あがり」で てんを もらうか、 「こいこい」で つづけるか。~When you make a yaku you choose: “agari” to take the points, or “koi-koi” to go on.
続けて、 相手が 先に 上がると、 相手の 点は 二倍です。~つづけて、 あいてが さきに あがると、 あいての てんは にばいです。~If you go on and the other player finishes first, their points are doubled.
七文 以上も 二倍です。 三か月 遊んで、 点が 多い ほうの 勝ちです。~ななもん いじょうも にばいです。 さんかげつ あそんで、 てんが おおい ほうの かちです。~Seven or more is doubled too. After three rounds, the higher score wins.
#daifugo|大富豪|だいふごう|Daifugō: the very rich|富|70
大富豪は、 トランプの 遊びです。 四人で します。~だいふごうは、 トランプの あそびです。 よにんで します。~Daifugō is a card game for four players.
手札を 早く なくした 人の 勝ちです。~てふだを はやく なくした ひとの かちです。~Whoever gets rid of their cards first wins.
三が 一番 弱くて、 二が 一番 強いです。~さんが いちばん よわくて、 にが いちばん つよいです。~Threes are the weakest cards and twos are the strongest.
前の 人より 強い 札を 出します。 同じ 数字なら 二枚、 三枚でも 出せます。~まえの ひとより つよい ふだを だします。 おなじ すうじなら にまい、 さんまいでも だせます。~Play a stronger card than the last player. Cards of the same number can go down in twos or threes.
枚数は、 前の 人と 同じに します。 出せない ときは 「パス」です。~まいすうは、 まえの ひとと おなじに します。 だせない ときは 「パス」です。~You must play as many cards as the last player did. If you can’t, say “pass”.
みんなが パスしたら、 場が 流れて、 最後に 出した 人から 始めます。~みんなが パスしたら、 ばが ながれて、 さいごに だした ひとから はじめます。~When everyone has passed, the pile is cleared and the last to play starts again.
八を 出すと 「八切り」です。 すぐに 場が 流れます。~はちを だすと 「はちぎり」です。 すぐに ばが ながれます。~An eight is “hachi-giri”: it clears the pile at once.
同じ 数字を 四枚 出すと 「革命」です。 強さが 反対に なります。~おなじ すうじを よんまい だすと 「かくめい」です。 つよさが はんたいに なります。~Four of a kind is “kakumei”, a revolution: strong and weak change places.
ジョーカーは 何にでも なります。 でも、 スペードの 三には 負けます。~ジョーカーは なんにでも なります。 でも、 スペードの さんには まけます。~The joker can be any card. On its own, though, it loses to the three of spades.
#shogi|将棋|しょうぎ|Shōgi: Japanese chess|王|200
将棋は、 相手の 玉を 取る 遊びです。~しょうぎは、 あいての ぎょくを とる あそびです。~In shōgi you try to capture the other king.
駒を 一つずつ、 交代で 動かします。 駒は 前に 進みます。~こまを ひとつずつ、 こうたいで うごかします。 こまは まえに すすみます。~Players take turns to move one piece. Your pieces point forwards.
歩は 前に 一つだけ 進みます。 香車は 前に どこまでも 進みます。~ふは まえに ひとつだけ すすみます。 きょうしゃは まえに どこまでも すすみます。~The pawn moves one square forwards. The lance goes forwards as far as it likes.
桂馬は 二つ 前の 左右に 跳びます。~けいまは ふたつ まえの さゆうに とびます。~The knight jumps two squares forwards and one to the side.
銀は 前と ななめ、 金は 前と 横と まっすぐ 後ろに 動きます。~ぎんは まえと ななめ、 きんは まえと よこと まっすぐ うしろに うごきます。~The silver moves forwards or diagonally. The gold moves forwards, sideways or straight back.
飛車は 縦と 横、 角は ななめに どこまでも 進みます。~ひしゃは たてと よこ、 かくは ななめに どこまでも すすみます。~The rook moves any distance in straight lines, the bishop any distance diagonally.
取った 駒は、 自分の 駒に なります。 空いて いる 所に 打てます。~とった こまは、 じぶんの こまに なります。 あいて いる ところに うてます。~A piece you capture becomes yours. You can drop it on an empty square.
相手の 三段目までに 入ると、 「成る」 ことが できます。 駒が 強く なります。~あいての さんだんめまでに はいると、 「なる」 ことが できます。 こまが つよく なります。~When a piece enters the last three rows it can promote, and it becomes stronger.
同じ 縦の 列に、 歩を 二枚 打っては いけません。 「二歩」です。~おなじ たての れつに、 ふを にまい うっては いけません。 「にふ」です。~You may not have two pawns in the same column. That’s called “nifu”.
玉が ねらわれたら 「王手」。 逃げられなければ 「詰み」で、 負けです。~ぎょくが ねらわれたら 「おうて」。 にげられなければ 「つみ」で、 まけです。~When a king is under attack it’s “ōte” (check). If it can’t escape it’s “tsumi” (mate), and the game is lost.
#mahjong|麻雀|マージャン|Riichi mahjong, one hand|中|200
麻雀は、 四人で 牌を 集める 遊びです。~マージャンは、 よにんで はいを あつめる あそびです。~Mahjong is a game for four in which you collect tiles.
牌は 三種類の 数字と、 風と、 三元牌です。~はいは さんしゅるいの すうじと、 かぜと、 さんげんぱいです。~There are three suits of numbers, the four winds and the three dragons.
手牌は 十三枚です。 一枚 引いて、 一枚 捨てます。~てはいは じゅうさんまいです。 いちまい ひいて、 いちまい すてます。~You hold thirteen tiles. Each turn you draw one and throw one away.
三枚の 組を 四つと、 同じ 牌を 二枚 そろえると、 上がりです。~さんまいの くみを よっつと、 おなじ はいを にまい そろえると、 あがりです。~Four sets of three and one pair make a finished hand.
組は、 二・三・四の ような 順番か、 同じ 牌 三枚です。~くみは、 に・さん・よんの ような じゅんばんか、 おなじ はい さんまいです。~A set is a run such as 2-3-4, or three of the same tile.
上がるには 「役」が 一つ いります。~あがるには 「やく」が ひとつ いります。~To win you also need at least one yaku, a scoring pattern.
あと 一枚で 上がれる ことを 「テンパイ」と 言います。~あと いちまいで あがれる ことを 「テンパイ」と いいます。~Being one tile away from winning is called “tenpai”.
テンパイしたら 「リーチ」と 言えます。 これも 役です。~テンパイしたら 「リーチ」と いえます。 これも やくです。~Once you’re one tile away you can declare “riichi”. That counts as a yaku.
自分で 引いて 上がるのが 「ツモ」、 人の 捨て牌で 上がるのが 「ロン」です。~じぶんで ひいて あがるのが 「ツモ」、 ひとの すてはいで あがるのが 「ロン」です。~Winning on your own draw is “tsumo”. Winning on someone’s discard is “ron”.
「ポン」は 同じ 牌 三枚、 「チー」は 左の 人の 牌で 順番を 作ります。~「ポン」は おなじ はい さんまい、 「チー」は ひだりの ひとの はいで じゅんばんを つくります。~“Pon” takes a discard to make three of a kind. “Chī” takes one from the player on your left to make a run.
でも、 ポンや チーを すると、 リーチは できません。~でも、 ポンや チーを すると、 リーチは できません。~But after a pon or a chī you can’t declare riichi.
自分が 捨てた 牌では ロンできません。 「フリテン」です。~じぶんが すてた はいでは ロンできません。 「フリテン」です。~You can’t win by ron on a tile you’ve thrown away yourself. That’s “furiten”.`;
export const GAMES = G.split('\n#').map(b => { const [h, ...l] = b.replace(/^#/, '').split('\n'), [id, jp, kana, en, art, pay] = h.split('|'); return { id, jp, kana, en, es: en, art, pay: +pay, how: l.map(cell) } });
// old proverbs from the Edo iroha cards, and the picture each one gets
export const IROHA = `い|犬も歩けば棒に当たる|いぬもあるけばぼうにあたる|Even a dog finds a stick if it walks about|🐕
ろ|論より証拠|ろんよりしょうこ|Proof beats argument|🔍
は|花より団子|はなよりだんご|Dumplings rather than blossoms|🍡
に|憎まれっ子世にはばかる|にくまれっこよにはばかる|Ill weeds grow apace|😈
ほ|骨折り損のくたびれ儲け|ほねおりぞんのくたびれもうけ|All that work, and only tiredness to show for it|🦴
ち|塵も積もれば山となる|ちりもつもればやまとなる|Even dust, piled up, becomes a mountain|⛰️
ぬ|盗人の昼寝|ぬすびとのひるね|Even a thief’s nap has a reason|😴
を|老いては子に従え|おいてはこにしたがえ|When old, listen to your children|👴
わ|割れ鍋に綴じ蓋|われなべにとじぶた|Every cracked pot finds its lid|🍲
か|可愛い子には旅をさせよ|かわいいこにはたびをさせよ|If you love your child, let them travel|🎒
た|旅は道連れ世は情け|たびはみちづれよはなさけ|Company on a journey, kindness in life|🥾
れ|良薬は口に苦し|れうやくはくちににがし|Good medicine tastes bitter|💊
つ|月夜に釜を抜かれる|つきよにかまをぬかれる|Robbed of the pot on a moonlit night|🌕
ね|念には念を入れよ|ねんにはねんをいれよ|Check, and then check again|✅
な|泣きっ面に蜂|なきっつらにはち|A bee sting on a crying face|🐝
ら|楽あれば苦あり|らくあればくあり|Where there’s ease there’s hardship|🎭
う|嘘から出たまこと|うそからでたまこと|Truth that came out of a lie|🤥
の|喉元過ぎれば熱さを忘れる|のどもとすぎればあつさをわすれる|Once swallowed, the heat is forgotten|🍵
く|臭い物に蓋をする|くさいものにふたをする|Putting a lid on what smells|🗑️
や|安物買いの銭失い|やすものがいのぜにうしない|Buy cheap and lose your money|💸
ま|負けるが勝ち|まけるがかち|Sometimes losing is winning|🏳️
け|芸は身を助ける|げいはみをたすける|A skill will see you through|🎨
こ|転ばぬ先の杖|ころばぬさきのつえ|A stick before you stumble|🦯
あ|頭隠して尻隠さず|あたまかくしてしりかくさず|Hiding the head but not the tail|🙈
さ|猿も木から落ちる|さるもきからおちる|Even monkeys fall from trees|🐒
ゆ|油断大敵|ゆだんたいてき|Carelessness is the great enemy|⚠️
め|目の上のこぶ|めのうえのこぶ|A bump above the eye|🤕
み|身から出た錆|みからでたさび|Rust from your own blade|🗡️
し|知らぬが仏|しらぬがほとけ|Not knowing is bliss|🙏
え|縁の下の力持ち|えんのしたのちからもち|The strong one under the floor, holding it up|💪
ひ|瓢箪から駒|ひょうたんからこま|A horse out of a gourd|🐴
も|門前の小僧習わぬ経を読む|もんぜんのこぞうならわぬきょうをよむ|The boy by the temple gate recites sutras he was never taught|📿`.split('\n').map(l => { const [k, jp, kana, en, pic] = l.split('|'); return { k, jp, kana, en, es: en, pic } }).map(c => c.k === 'れ' ? { ...c, kana: 'りょうやくはくちににがし', k: 'り' } : c.k === 'を' ? { ...c, k: 'お' } : c.k === 'け' ? { ...c, k: 'げ' } : c);
