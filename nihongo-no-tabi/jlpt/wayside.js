// What fills the road between the lessons: who sits in the way, family and friends met by chance, earthquakes and how to stay safe, and monsters to bring home.
(function (root) {
  const cell = q => { const [jp, kana, en] = q.trim().split('~'); return { jp, kana, en, es: en } }, turn = t => { const [l, g, b, why] = t.split('|'); return { lines: [cell(l)], good: cell(g), bad: cell(b), why } };
  // ---------- who blocks the road. Five toads, each its own colour; everyone else only once or twice
  // stop | who | what the card says | their line | the polite way | one that doesn't fit
  const GUARD = Object.fromEntries(`10|gama|A giant green toad is asleep on the road|グーグー……。~グーグー……。~Zzz…|すみません、 とおして ください。~すみません、 とおして ください。~Excuse me, please let me through.|すみません、 たべて ください。~すみません、 たべて ください。~Excuse me, please eat.
22|rikishi|A sumo wrestler is practising in the middle of the road|どすこい！ わたしは つよいですよ。~どすこい！ わたしは つよいですよ。~Dosukoi! I am strong, you know.|すごいですね。 ちょっと とおります。~すごいですね。 ちょっと とおります。~Amazing. Just passing through.|すごいですね。 ちょっと たべます。~すごいですね。 ちょっと たべます。~Amazing. I’ll eat you a little.
34|kyubi|A fox god burns in the middle of the road|しっぽを ふまないで ください。~しっぽを ふまないで ください。~Please don’t step on my tails.|はい、 きを つけて とおります。~はい、 きを つけて とおります。~Yes, I’ll pass carefully.|はい、 しっぽを ください。~はい、 しっぽを ください。~Yes, give me a tail.
46|gama2|A red toad is having a bath in the sun|今日は あついですね。 動きたく ないです。~きょうは あついですね。 うごきたく ないです。~It’s hot today. I don’t want to move.|少しだけ 動いて くれませんか。~すこしだけ うごいて くれませんか。~Won’t you move just a little?|少しだけ 動物に なりませんか。~すこしだけ どうぶつに なりませんか。~Won’t you become an animal, just a little?
58|neko|A cat the size of a house is asleep on the road|むにゃむにゃ……。 あと 五分だけ……。~むにゃむにゃ……。 あと ごふんだけ……。~Mumble mumble… just five more minutes…|起こして すみません。 通っても いいですか。~おこして すみません。 とおっても いいですか。~Sorry to wake you. May I go through?|五分だけ 猫に なっても いいですか。~ごふんだけ ねこに なっても いいですか。~May I become a cat for five minutes?
70|daida|A giant is sitting on the road, looking at the clouds|ん？ 声が 聞こえるが、 どこに いるのだ。~ん？ こえが きこえるが、 どこに いるのだ。~Hm? I hear a voice, but where are you?|足元です。 またいで 通して もらえますか。~あしもとです。 またいで とおして もらえますか。~At your feet. Could you step over and let me pass?|雲の 上です。 落として もらえますか。~くもの うえです。 おとして もらえますか。~Above the clouds. Could you drop me?
82|heitai|A guard of honour is drilling on the road|全体、止まれ！行進の練習中である。~ぜんたい、とまれ！こうしんのれんしゅうちゅうである。~Company, halt! We are practising our march.|お疲れさまです。端を通らせていただけますか。~おつかれさまです。はしをとおらせていただけますか。~Thank you for your hard work. May I go through at the side?|全体、座れ！~ぜんたい、すわれ！~Company, sit!
94|akambo|An enormous baby is sulking on the road|おぎゃあ！つまんない！遊んでくれなきゃ、どかない！~おぎゃあ！つまんない！あそんでくれなきゃ、どかない！~Waah! I’m bored! I won’t move unless you play with me!|いないいない、ばあ！通ってもいい？~いないいない、ばあ！とおってもいい？~Peekaboo! Can I go through?|残業はありますか。~ざんぎょうはありますか。~Is there any overtime?
106|jido|Schoolchildren are queuing, just as their teacher told them|先生が、一列に並びなさいって。~せんせいが、いちれつにならびなさいって。~Teacher said to stand in one line.|えらいね。間を通してもらってもいいかな。~えらいね。あいだをとおしてもらってもいいかな。~Good for you. Could you let me through between you?|えらいね。間違えてもらってもいいかな。~えらいね。まちがえてもらってもいいかな。~Good for you. Could you make a mistake for me?
118|gama3|A grey toad sits there like a rock|わしは石じゃ。気にするな。~わしはいしじゃ。きにするな。~I am a rock. Pay me no mind.|石なら、少しずれていただけると助かります。~いしなら、すこしずれていただけるとたすかります。~If you’re a rock, it would help if you shifted a little.|石なら、漬物を作りましょう。~いしなら、つけものをつくりましょう。~If you’re a rock, let’s make pickles.
130|yukio|A snow monster blocks the pass|寒いか？俺はちょうどいい。~さむいか？おれはちょうどいい。~Cold? I find it just right.|凍えそうなので、通していただけませんか。~こごえそうなので、とおしていただけませんか。~I’m about to freeze, so could you let me through?|暖房をつけたので、溶けてください。~だんぼうをつけたので、とけてください。~I put the heating on, so please melt.
142|unko|Something large and golden brown sits on the road, smiling|踏まれると、運が付くと言われています。~ふまれると、うんがつくといわれています。~They say stepping on me brings good luck. (うん: luck, and also this)|ご遠慮します。横を失礼しますね。~ごえんりょします。よこをしつれいしますね。~I’ll pass on that. Excuse me, I’ll go round.|では、お言葉に甘えて。~では、おことばにあまえて。~Then I’ll take you up on that.
154|maru|A round robot has rolled to a stop on the road|ピピッ。障害物を検知。……私ですか？~ピピッ。しょうがいぶつをけんち。……わたしですか？~Beep. Obstacle detected. …Is it me?|恐れ入りますが、脇に転がっていただけますか。~おそれいりますが、わきにころがっていただけますか。~I’m sorry, but could you roll to the side?|充電器を食べてもいいですか。~じゅうでんきをたべてもいいですか。~May I eat your charger?
166|gama4|A toad of every colour is waiting for applause|どうだ、この色。昨夜、自分で塗ったのだ。~どうだ、このいろ。ゆうべ、じぶんでぬったのだ。~What do you think of these colours? I painted them myself last night.|お見事です。拝見しながら通ってもよろしいですか。~おみごとです。はいけんしながらとおってもよろしいですか。~Splendid. May I admire them as I pass?|お見事です。洗ってもよろしいですか。~おみごとです。あらってもよろしいですか。~Splendid. May I wash them off?
178|nomi|Office workers are singing karaoke in the middle of the road|課長、もう一曲だけ！今夜は無礼講ですよ！~かちょう、もういっきょくだけ！こんやはぶれいこうですよ！~Boss, just one more song! Tonight we drop the formalities!|盛り上がっているところすみません、通らせてください。~もりあがっているところすみません、とおらせてください。~Sorry to interrupt the fun, but please let me through.|盛り上がらないので、解散してください。~もりあがらないので、かいさんしてください。~This is no fun, so please break it up.
190|shiro|A white fox and a masked princess stand in the snow|白き炎に触れれば、身も心も焼き尽くされますよ。~しろきほのおにふれれば、みもこころもやきつくされますよ。~Touch the white fire, and it will burn you away, body and soul.|失礼いたしました。離れて通らせていただきます。~しつれいいたしました。はなれてとおらせていただきます。~Please forgive me. I shall pass at a distance.|ちょうど寒かったので、少し当たらせてください。~ちょうどさむかったので、すこしあたらせてください。~I was just feeling cold, so let me warm myself a little.|〜させていただく asks, very politely, to be allowed. 白き is the old form of 白い, still used by gods and poets.
202|hitogomi|A crowd fills the road, all looking at their phones|限定品の発売を待って、昨夜から並んでいるんです。~げんていひんのはつばいをまって、ゆうべからならんでいるんです。~We’ve been queuing since last night for a limited release.|申し訳ありません、前を横切らせていただけますか。~もうしわけありません、まえをよこぎらせていただけますか。~I’m so sorry, might I cut across in front of you?|申し訳ありません、最前列に入れていただけますか。~もうしわけありません、さいぜんれつにいれていただけますか。~I’m so sorry, might I join at the very front?
214|nomi|The office party has moved to this road|二次会どころか、もう五次会ですよ！~にじかいどころか、もうごじかいですよ！~Forget the second party, this is already the fifth!|ほどほどになさってくださいね。失礼します。~ほどほどになさってくださいね。しつれいします。~Don’t overdo it. Excuse me.|では、五時に帰りましょう。~では、ごじにかえりましょう。~Then let’s go home at five.
226|maru|A round robot is updating itself on the road|更新中です。残り時間は、およそ三百年です。~こうしんちゅうです。のこりじかんは、およそさんびゃくねんです。~Updating. Time remaining: about three hundred years.|差し支えなければ、路肩で続けていただけますか。~さしつかえなければ、ろかたでつづけていただけますか。~If you don’t mind, could you carry on at the roadside?|電源を抜いて差し上げます。~でんげんをぬいてさしあげます。~Allow me to unplug you.
238|unko|The golden brown one has moved to the city|都会では、誰も目を合わせてくれません。~とかいでは、だれもめをあわせてくれません。~In the city, nobody meets my eyes.|お気持ちはお察しします。脇を通らせてください。~おきもちはおさっしします。わきをとおらせてください。~I can imagine how you feel. Please let me past at the side.|流されやすい性格なのでしょう。~ながされやすいせいかくなのでしょう。~You must be easily swept away.
250|hitogomi|Commuters stand shoulder to shoulder across the road|押さないでください。順番にお進みください。~おさないでください。じゅんばんにおすすみください。~Please don’t push. Move forward in turn.|すみません、降ります！……いえ、通ります。~すみません、おります！……いえ、とおります。~Excuse me, getting off! …I mean, coming through.|すみません、押します！~すみません、おします！~Excuse me, pushing!
262|gama5|A golden toad guards the last stretch|ここを通る者には、福が訪れると言われておる。~ここをとおるものには、ふくがおとずれるといわれておる。~It is said that good fortune visits those who pass here.|では、ありがたく通らせていただきます。~では、ありがたくとおらせていただきます。~Then I shall gratefully pass.|では、福だけ置いていってください。~では、ふくだけおいていってください。~Then just leave the good fortune here.
274|rikishi|The grand champion is stamping the ground before a match|千秋楽を前に、気が高ぶっておりましてな。~せんしゅうらくをまえに、きがたかぶっておりましてな。~The final day is near, and my spirits are high.|ご健闘をお祈りします。お邪魔にならぬよう通ります。~ごけんとうをおいのりします。おじゃまにならぬようとおります。~I wish you every success. I’ll pass without getting in your way.|では、代わりに私が出場します。~では、かわりにわたくしがしゅつじょうします。~Then I shall compete in your place.`.split('\n').map(l => { const [s, who, h, ...p] = l.split('|'); return [+s, { s: +s, who, head: h, ...turn(p.join('|')) }] }));
  const guardAt = s => GUARD[s] || GUARD[10], TOADS = Object.values(GUARD).filter(g => /^gama/.test(g.who)).map(g => g.who);
  // who stands there, where, and how they get out of the way
  // friends of the two foxes: a fire brigade apprentice, and a princess who wears a fox mask
  const PALS = { kyubi: [['hikeshi', 2.7, 2.2, -.35]], shiro: [['hime', 2.7, 2.4, -.35]] };
  const CASTS = { heitai: [['hei', -2.3, .2], ['hei', -.8, -.2], ['hei', .8, .2], ['hei', 2.3, -.2]], jido: [['jido1', -2.2, 0], ['jido2', -1.2, .3], ['jido1', -.2, 0], ['jido2', .8, .3], ['jido1', 1.8, 0], ['obaa', 3.1, .4]], nomi: [['nomi1', -1.9, .2, .3], ['nomi2', .1, -.2, 0], ['nomi1', 1.9, .3, -.4], ['karaoke', 3.6, -.4, -.3]], hitogomi: [['kaisha', -2.6, .2], ['gaku', -1.7, -.3], ['okami', -.8, .3], ['ryoko', .1, -.2], ['kaisha', .9, .4], ['obaa', 1.8, -.1], ['gaku', 2.7, .3], ['kaisha', -1.2, -1.3], ['okami', 1.3, -1.4]] };

  // ---------- family and friends, met by chance. stop | who | two exchanges, one per line after it
  const KIN = {}; { let k = null; for (const l of `#18|ani
お、 元気？ 何を して いるの？~お、 げんき？ なにを して いるの？~Oh, how are you? What are you doing?|日本語を 勉強して いるよ。~にほんごを べんきょうして いるよ。~I’m studying Japanese.|はい、 兄です。~はい、 あにです。~Yes, I am an older brother.
がんばって。 おかねは ある？~がんばって。 おかねは ある？~Do your best. Do you have money?|うん、 だいじょうぶ。 ありがとう。~うん、 だいじょうぶ。 ありがとう。~Yes, I’m fine. Thanks.|うん、 お金は 兄だよ。~うん、 おかねは あにだよ。~Yes, the money is my brother.
#42|haha
あら、 こんな ところで 会うなんて！ ちゃんと 寝て いる？~あら、 こんな ところで あうなんて！ ちゃんと ねて いる？~Oh, fancy meeting you here! Are you sleeping properly?|毎日 八時間 寝て いるよ。~まいにち はちじかん ねて いるよ。~I sleep eight hours every day.|今、 寝て いるよ。~いま、 ねて いるよ。~I’m asleep right now.
お弁当を 作って きたから、 食べなさい。~おべんとうを つくって きたから、 たべなさい。~I made you a lunch box, so eat it.|わあ、 お母さんの 卵焼き、 大好き！~わあ、 おかあさんの たまごやき、 だいすき！~Wow, I love your rolled omelette!|わあ、 お母さんを 食べます！~わあ、 おかあさんを たべます！~Wow, I’ll eat you, Mum!
#68|tomo
久しぶり！全然変わってないね。……あれ、お面？~ひさしぶり！ぜんぜんかわってないね。……あれ、おめん？~Long time no see! You haven’t changed at all. …Wait, a mask?|久しぶり！これには深い訳があって。~ひさしぶり！これにはふかいわけがあって。~Long time! There’s a long story behind this.|初めまして。どちら様ですか。~はじめまして。どちらさまですか。~Pleased to meet you. Who are you?
今度、みんなで花火に行かない？~こんど、みんなではなびにいかない？~Shall we all go to the fireworks some time?|行く行く！浴衣、着ていこうよ。~いくいく！ゆかた、きていこうよ。~I’m in! Let’s wear yukata.|花火には行かせません。~はなびにはいかせません。~I won’t let you go to the fireworks.
#98|ani
母さんが心配してたぞ。たまには電話しろよ。~かあさんがしんぱいしてたぞ。たまにはでんわしろよ。~Mum was worried. Give her a call once in a while.|ごめん、つい忘れちゃって。今夜かけるよ。~ごめん、ついわすれちゃって。こんやかけるよ。~Sorry, it slipped my mind. I’ll call tonight.|電話は兄さんがしろよ。命令だ。~でんわはにいさんがしろよ。めいれいだ。~You do the calling. That’s an order.
実は俺、来年結婚するんだ。~じつはおれ、らいねんけっこんするんだ。~Actually, I’m getting married next year.|えっ、本当？おめでとう！相手はどんな人？~えっ、ほんとう？おめでとう！あいてはどんなひと？~What, really? Congratulations! What’s your partner like?|それは大変だ。元気を出して。~それはたいへんだ。げんきをだして。~That’s terrible. Cheer up.
#146|haha
荷物、多すぎない？無理して体を壊さないでよ。~にもつ、おおすぎない？むりしてからだをこわさないでよ。~Isn’t that too much luggage? Don’t push yourself and ruin your health.|心配かけてごめん。これでも鍛えてるんだ。~しんぱいかけてごめん。これでもきたえてるんだ。~Sorry to worry you. I do train, you know.|荷物を壊さないように、体を捨てます。~にもつをこわさないように、からだをすてます。~I’ll throw away my body so as not to break the luggage.
お父さんね、口には出さないけど、あなたのことを誇りに思ってるのよ。~おとうさんね、くちにはださないけど、あなたのことをほこりにおもってるのよ。~Your father won’t say it, but he’s proud of you.|……そっか。今度、ゆっくり話してみるよ。~……そっか。こんど、ゆっくりはなしてみるよ。~…I see. I’ll have a proper talk with him soon.|口に出さないなら、耳に入れます。~くちにださないなら、みみにいれます。~If it won’t come out of his mouth, I’ll put it in his ear.
#210|tomo
転職しようか迷ってるんだ。どう思う？~てんしょくしようかまよってるんだ。どうおもう？~I’m torn about changing jobs. What do you think?|本当にやりたいことなら、背中を押すよ。~ほんとうにやりたいことなら、せなかをおすよ。~If it’s what you really want, I’m behind you.|迷ったなら、交番で聞いてみたら？~まよったなら、こうばんできいてみたら？~If you’re lost, why not ask at the police box?
お前に話したら、肩の荷が下りたよ。~おまえにはなしたら、かたのにがおりたよ。~Talking to you took a weight off my shoulders.|水くさいな。いつでも頼ってくれよ。~みずくさいな。いつでもたよってくれよ。~Don’t be a stranger. Lean on me any time.|その荷物、いくらですか。~そのにもつ、いくらですか。~How much is that luggage?
#246|ani
親父の還暦祝い、何がいいと思う？~おやじのかんれきいわい、なにがいいとおもう？~What do you think would be good for Dad’s 60th birthday?|赤いちゃんちゃんこは定番だけど、旅行もいいね。~あかいちゃんちゃんこはていばんだけど、りょこうもいいね。~A red vest is the classic, but a trip would be nice too.|還暦は冷やして飲むのが一番だよ。~かんれきはひやしてのむのがいちばんだよ。~A 60th birthday is best served chilled.
お前もすっかり一人前だな。兄貴として鼻が高いよ。~おまえもすっかりいちにんまえだな。あにきとしてはながたかいよ。~You’ve really come into your own. As your brother, I’m proud.|兄さんの背中を見て育ったからね。~にいさんのせなかをみてそだったからね。~I grew up following your example.|鼻が高いなら、面を貸そうか。~はながたかいなら、めんをかそうか。~If your nose is that long, shall I lend you a mask?`.split('\n')) { if (l[0] === '#') { const [s, who] = l.slice(1).split('|'); k = KIN[+s] = { who, turns: [] } } else k.turns.push(turn(l)) } }

  // ---------- the ground shakes. stop | strength | what you do, a question at a time
  const QUAKE = {}; { let k = null; for (const l of `#7|1
じしんです！ じしんです！~じしんです！ じしんです！~Earthquake! Earthquake!|つくえの したに はいります。~つくえの したに はいります。~I’ll get under a table.|そとへ はしります。~そとへ はしります。~I’ll run outside.|Get under a sturdy table and protect your head. Don’t rush outside.
#14|1
ゆれが とまりました。 火を けして ください。~ゆれが とまりました。 ひを けして ください。~The shaking has stopped. Please put out the fire.|はい、 すぐ けします。~はい、 すぐ けします。~Yes, I’ll put it out right away.|はい、 すぐ つけます。~はい、 すぐ つけます。~Yes, I’ll light it right away.|When the shaking stops, turn off the cooker and open a door so you have a way out.
#26|1
ゆれて いますね。 だいじょうぶですか。~ゆれて いますね。 だいじょうぶですか。~It’s shaking. Are you all right?|あたまを まもって ください。~あたまを まもって ください。~Protect your head.|あたまを あらって ください。~あたまを あらって ください。~Wash your hair.|まもる, protect: your head comes first.
#39|2
地震の とき、 エレベーターを 使っても いいですか。~じしんの とき、 エレベーターを つかっても いいですか。~May I use the lift during an earthquake?|いいえ、 階段を 使います。~いいえ、 かいだんを つかいます。~No, use the stairs.|はい、 早いですから。~はい、 はやいですから。~Yes, because it’s quick.|A lift can stop with you inside. Take the stairs, after the shaking has ended.
#56|2
緊急地震速報です。 強い 揺れに 備えて ください。~きんきゅうじしんそくほうです。 つよい ゆれに そなえて ください。~This is an Earthquake Early Warning. Prepare for strong shaking.|丈夫な 机の 下に 入って、 頭を 守る。~じょうぶな つくえの したに はいって、 あたまを まもる。~Get under a sturdy table and protect your head.|窓の そばで 外の 様子を 見る。~まどの そばで そとの ようすを みる。~Stand by the window and watch outside.|The warning comes seconds before the strong shaking. Stay away from glass.
揺れが 収まりました。 次に 何を しますか。~ゆれが おさまりました。 つぎに なにを しますか。~The shaking has stopped. What do you do next?|火を 消して、 ドアを 開けて おく。~ひを けして、 ドアを あけて おく。~Put out any flames, and open a door.|すぐに 元の 生活に 戻る。~すぐに もとの せいかつに もどる。~Go straight back to normal life.|Doors can jam in an aftershock (余震), so make sure there’s a way out.
#79|3
海の近くで大きく揺れたら、どうしますか。~うみのちかくでおおきくゆれたら、どうしますか。~What do you do after strong shaking near the sea?|警報を待たずに、すぐ高い所へ逃げる。~けいほうをまたずに、すぐたかいところへにげる。~Go to high ground at once, without waiting for a warning.|波が来るかどうか、海岸で確かめる。~なみがくるかどうか、かいがんでたしかめる。~Check from the beach whether a wave is coming.|A tsunami can arrive within minutes. Leave the coast and the rivers straight away.
津波の第一波が引きました。もう戻っても大丈夫ですか。~つなみのだいいっぱがひきました。もうもどってもだいじょうぶですか。~The first tsunami wave has gone out. Is it safe to go back?|いいえ、警報が解除されるまで戻らない。~いいえ、けいほうがかいじょされるまでもどらない。~No, not until the warning is lifted.|はい、波は一度しか来ない。~はい、なみはいちどしかこない。~Yes, a wave only comes once.|Tsunami come again and again, and later waves can be higher.
#101|2
普段から、家族と何を決めておくべきでしょうか。~ふだんから、かぞくとなにをきめておくべきでしょうか。~What should you settle with your family in advance?|避難場所と連絡の取り方。~ひなんばしょとれんらくのとりかた。~Where to evacuate, and how to get in touch.|誰が一番に逃げるか。~だれがいちばんににげるか。~Who gets to run first.|Phone lines jam. In a disaster you can leave a voice message for family by dialling 171.
#125|3
ただいまの地震により、津波警報が発表されました。~ただいまのじしんにより、つなみけいほうがはっぴょうされました。~A tsunami warning has been issued following the earthquake.|直ちに高台か避難ビルへ避難する。~ただちにたかだいかひなんビルへひなんする。~Evacuate immediately to high ground or an evacuation building.|車で海沿いの様子を見に行く。~くるまでうみぞいのようすをみにいく。~Drive along the coast to have a look.|高台: high ground. 直ちに: immediately. Both appear in real warnings.
避難する際、持ち出すべきものはどれですか。~ひなんするさい、もちだすべきものはどれですか。~Which of these should you take when you evacuate?|用意しておいた非常用持ち出し袋。~よういしておいたひじょうようもちだしぶくろ。~The emergency bag you prepared.|冷蔵庫の中身を全部。~れいぞうこのなかみをぜんぶ。~Everything in the fridge.|Water, food, a torch, a radio, medicine, copies of documents: packed before you need it.
#149|3
揺れを感じましたが、震度はどのくらいでしたか。~ゆれをかんじましたが、しんどはどのくらいでしたか。~I felt shaking. What was the intensity?|震度五弱です。余震に注意してください。~しんどごじゃくです。よしんにちゅういしてください。~Intensity 5 lower. Beware of aftershocks.|体重五キロです。運動に注意してください。~たいじゅうごキロです。うんどうにちゅういしてください。~Five kilos. Beware of exercise.|震度 is how strongly a place shook, on Japan’s scale up to 7. It isn’t the magnitude.
避難所での心得として、正しいものはどれでしょう。~ひなんじょでのこころえとして、ただしいものはどれでしょう。~Which is right when staying at a shelter?|お互いに譲り合い、体調の悪い人を優先する。~おたがいにゆずりあい、たいちょうのわるいひとをゆうせんする。~Give way to one another, and put those who are unwell first.|早い者勝ちなので、場所を広く取る。~はやいものがちなので、ばしょをひろくとる。~First come, first served, so take plenty of space.|譲り合う: to give way to each other.
#174|3
運転中に緊急地震速報を受けた場合は、どうすべきですか。~うんてんちゅうにきんきゅうじしんそくほうをうけたばあいは、どうすべきですか。~What should you do if you get an early warning while driving?|ハザードを点け、ゆっくり左に寄せて止まる。~ハザードをつけ、ゆっくりひだりによせてとまる。~Put on your hazard lights, pull over slowly to the left and stop.|急ブレーキを踏み、道の真ん中に車を置いて逃げる。~きゅうブレーキをふみ、みちのまんなかにくるまをおいてにげる。~Brake hard and abandon the car mid-road.|No sudden braking: the driver behind may not have heard the warning.
#198|2
高層ビルでは、揺れが長く続くことがあるそうです。~こうそうビルでは、ゆれがながくつづくことがあるそうです。~In tall buildings the shaking can go on for a long time, they say.|長周期地震動ですね。家具を固定しておきましょう。~ちょうしゅうきじしんどうですね。かぐをこていしておきましょう。~Long-period ground motion. Let’s secure the furniture.|では、揺りかごを買いましょう。~では、ゆりかごをかいましょう。~Then let’s buy a cradle.|家具の固定, fixing furniture to the wall, prevents many injuries.
#245|3
流言に惑わされず、公的機関の情報に基づいて行動してください。~りゅうげんにまどわされず、こうてききかんのじょうほうにもとづいてこうどうしてください。~Do not be misled by rumours; act on information from official sources.|気象庁と自治体の発表を確認します。~きしょうちょうとじちたいのはっぴょうをかくにんします。~I’ll check what the Meteorological Agency and the local authorities say.|拡散されている噂を、さらに広めます。~かくさんされているうわさを、さらにひろめます。~I’ll spread the rumours going round even further.|流言 or デマ: false rumours, which spread fast after a disaster.
#264|2
備蓄は、最低何日分が目安とされていますか。~びちくは、さいていなんにちぶんがめやすとされていますか。~How many days’ supplies is the minimum recommended?|三日分、できれば一週間分です。~みっかぶん、できればいっしゅうかんぶんです。~Three days’ worth, a week’s if possible.|三十分ぶんあれば十分です。~さんじゅっぷんぶんあればじゅうぶんです。~Thirty minutes’ worth is plenty.|About three litres of water per person per day.`.split('\n')) { if (l[0] === '#') { const [s, m] = l.slice(1).split('|'); k = QUAKE[+s] = { power: +m, turns: [] } } else k.turns.push(turn(l)) } }
  const SAFE = [['Japan Meteorological Agency: what to do (PDF)', 'https://www.jma.go.jp/jma/en/Activities/intsummary.pdf'], ['Tokyo Fire Department: earthquake guidelines', 'https://www.tfd.metro.tokyo.lg.jp/eng/eng_pamph_p4.html']];

  // ---------- monsters that frighten villagers. Caught gently in a thread ball, they go to a sanctuary
  const WILD = `kawa|河太郎~かわたろう~River imp|水~みず~water|kappa
kasa|唐傘~からかさ~Hopping umbrella|雨~あめ~rain|kasa
hinoko|火の子~ひのこ~Little flame|火~ひ~fire|hi
yukinko|雪ん子~ゆきんこ~Snow sprite|雪~ゆき~snow|kori
kodama|木霊~こだま~Tree echo|木~き~tree|ki
doron|泥丸~どろまる~Mud ball|泥~どろ~mud|doro
raiju|雷獣~らいじゅう~Thunder beast|雷~かみなり~thunder|kumo
kagebo|影法師~かげぼうし~Shadow walker|影~かげ~shadow|yami`.split('\n').map(l => { const [id, n, e, draw] = l.split('|'); return { id, ...cell(n), likes: cell(e), draw } });
  const wildAt = s => s % 23 === 5 || s % 23 === 17 ? WILD[Math.floor(s / 11) % WILD.length] : null;
  const KEEPER = { who: 'encho', lines: [cell('まあ、こんなに！この子たちは、山の保護区でのびのび暮らせますよ。~まあ、こんなに！このこたちは、やまのほごくでのびのびくらせますよ。~My, so many! They’ll live freely in our sanctuary in the mountains.')], good: cell('よろしくお願いします。優しくしてあげてください。~よろしくおねがいします。やさしくしてあげてください。~Please take care of them, and be kind.'), bad: cell('よろしくお願いします。よく焼いてください。~よろしくおねがいします。よくやいてください。~Please take care of them. Well done, please.') };
  const NAMES = { konbini: ['コンビニ', 'Convenience store'], rikishi: ['りきし', 'Sumo wrestler'], kyubi: ['きゅうびの きつね', 'Nine-tailed fox'], shiro: ['しろい きつね', 'White nine-tailed fox'], neko: ['おおねこ', 'Giant cat'], daida: ['おおおとこ', 'Giant'], heitai: ['へいたい', 'Guard of honour'], akambo: ['おおきな あかんぼう', 'Enormous baby'], jido: ['しょうがくせい', 'Schoolchildren'], yukio: ['ゆきおとこ', 'Snow monster'], unko: ['うんこさん', 'Mr Poo'], maru: ['まるい ロボット', 'Round robot'], nomi: ['かいしゃいん', 'Office workers'], hitogomi: ['ひとごみ', 'The crowd'], ani: ['あに', 'Your older brother'], haha: ['はは', 'Your mum'], tomo: ['しんゆう', 'Your best friend'], encho: ['ほごくの えんちょう', 'Sanctuary keeper'], neoki: ['ねている かいしゃいん', 'Sleeping office worker'], bosai: ['ぼうさい ほうそう', 'Disaster broadcast'], gama2: ['おおがま', 'Giant toad'], gama3: ['おおがま', 'Giant toad'], gama4: ['おおがま', 'Giant toad'], gama5: ['おおがま', 'Giant toad'], ...Object.fromEntries(WILD.map(w => [w.id, [w.kana, w.en]])) };
  for (const k in NAMES) NAMES[k][2] ||= NAMES[k][1];
  const api = { GUARD, guardAt, TOADS, CASTS, PALS, KIN, QUAKE, SAFE, WILD, wildAt, KEEPER, NAMES }; root.Wayside = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
