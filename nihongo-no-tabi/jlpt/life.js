// Real life in Japan, to be played: tickets, shops, inns, shrines, schools and stages. Each place has its talk at three levels: A for N5, B for N4 and N3, C for N2 and N1.
// #id|room|name|reading|English|what you do|how it runs (T: a line of talk; the rest are things to do)|the part of the road it opens in
// A, B, C|what they say|the best reply|one that doesn't fit    (Japanese~reading~English)
// D|what is called out or described|what to do, or the word that fits
(function (root) {
  const TEXT = `
#konbini|konbini|コンビニ|コンビニ|Convenience store|Buy a rice ball and answer everything the clerk asks|T T pay T T|0
A|いらっしゃいませ！ おにぎり、 あたためますか。~いらっしゃいませ！ おにぎり、 あたためますか。~Welcome! Shall I warm up the rice ball?|はい、 おねがいします。~はい、 おねがいします。~Yes, please.|はい、 あたたかいです。~はい、 あたたかいです。~Yes, it’s warm today.
A|おはしは いりますか。~おはしは いりますか。~Do you need chopsticks?|いいえ、 いりません。~いいえ、 いりません。~No, I don’t.|いいえ、 はしりません。~いいえ、 はしりません。~No, I won’t run.
A|ふくろは いりますか。~ふくろは いりますか。~Do you need a bag?|はい、 ください。~はい、 ください。~Yes, please.|はい、 はいります。~はい、 はいります。~Yes, I’ll get in.
A|ありがとう ございました！~ありがとう ございました！~Thank you very much!|どうも。~どうも。~Thanks.|おかえりなさい。~おかえりなさい。~Welcome home.
B|いらっしゃいませ。 お弁当は 温めますか。~いらっしゃいませ。 おべんとうは あたためますか。~Welcome. Shall I heat your lunch box?|はい、 温めて ください。~はい、 あたためて ください。~Yes, please heat it.|はい、 温まって ください。~はい、 あたたまって ください。~Yes, please warm yourself up.
B|袋は 三円ですが、 お付けしますか。~ふくろは さんえんですが、 おつけしますか。~A bag is 3 yen. Would you like one?|いいえ、 このままで 大丈夫です。~いいえ、 このままで だいじょうぶです。~No, it’s fine as it is.|いいえ、 袋が 大丈夫では ありません。~いいえ、 ふくろが だいじょうぶでは ありません。~No, the bag is not all right.
B|お箸と おしぼりは お使いに なりますか。~おはしと おしぼりは おつかいに なりますか。~Will you use chopsticks and a wet wipe?|お箸だけ お願いします。~おはしだけ おねがいします。~Just the chopsticks, please.|お箸しか お願いします。~おはししか おねがいします。~(しか needs a negative verb)
B|レシートは ご利用ですか。~レシートは ごりようですか。~Would you like the receipt?|いえ、 結構です。~いえ、 けっこうです。~No, thank you.|はい、 結構な レシートです。~はい、 けっこうな レシートです。~Yes, it’s a splendid receipt.
C|いらっしゃいませ。ポイントカードやアプリはお持ちでしょうか。~いらっしゃいませ。ポイントカードやアプリはおもちでしょうか。~Welcome. Do you have a points card or our app?|いえ、持ち合わせておりません。~いえ、もちあわせておりません。~No, I don’t have one with me.|はい、アプリは重くて持てません。~はい、アプリはおもくてもてません。~Yes, the app is too heavy to carry.
C|年齢確認が必要な商品です。画面にタッチをお願いいたします。~ねんれいかくにんがひつようなしょうひんです。がめんにタッチをおねがいいたします。~This item needs an age check. Please touch the screen.|はい、こちらでよろしいですか。~はい、こちらでよろしいですか。~Yes, is this right?|年齢は触れません。~ねんれいはさわれません。~One cannot touch an age.
C|宅配便のお荷物でしたら、こちらの伝票にご記入ください。~たくはいびんのおにもつでしたら、こちらのでんぴょうにごきにゅうください。~If you’re sending a parcel, please fill in this slip.|着払いでお願いできますか。~ちゃくばらいでおねがいできますか。~Could the recipient pay, please?|伝票を食べてもよろしいですか。~でんぴょうをたべてもよろしいですか。~May I eat the slip?
C|ただいまキャンペーン中でして、くじを一枚お引きください。~ただいまキャンペーンちゅうでして、くじをいちまいおひきください。~We’re running a promotion, so please draw one lot.|では、遠慮なく引かせていただきます。~では、えんりょなくひかせていただきます。~Then I’ll gladly draw one.|では、くじを足させていただきます。~では、くじをたさせていただきます。~Then allow me to add a lot.
#bosai|kyoshitsu|防災教室|ぼうさいきょうしつ|Disaster safety class|Learn what to do in an earthquake and a tsunami, and the words you’d hear|T T T T|0
A|じしんの とき、 どこに はいりますか。~じしんの とき、 どこに はいりますか。~Where do you go in an earthquake?|つくえの したです。~つくえの したです。~Under a table.|でんしゃの うえです。~でんしゃの うえです。~On top of a train.
A|うみの ちかくです。 どこへ にげますか。~うみの ちかくです。 どこへ にげますか。~You’re near the sea. Where do you run?|たかい ところへ にげます。~たかい ところへ にげます。~To a high place.|うみへ にげます。~うみへ にげます。~To the sea.
A|エレベーターに のりますか。~エレベーターに のりますか。~Do you take the lift?|いいえ、 かいだんです。~いいえ、 かいだんです。~No, the stairs.|はい、 はやいですから。~はい、 はやいですから。~Yes, because it’s fast.
A|かばんに なにを いれますか。~かばんに なにを いれますか。~What do you put in the bag?|みずと たべものです。~みずと たべものです。~Water and food.|つくえと いすです。~つくえと いすです。~A desk and a chair.
B|大きな 揺れを 感じたら、 まず 何を しますか。~おおきな ゆれを かんじたら、 まず なにを しますか。~What do you do first when you feel strong shaking?|机の 下で 頭を 守ります。~つくえの したで あたまを まもります。~Protect my head under a table.|急いで 外へ 飛び出します。~いそいで そとへ とびだします。~Rush outside.
B|津波警報が 出ました。 どう しますか。~つなみけいほうが でました。 どう しますか。~A tsunami warning is out. What do you do?|すぐに 高台へ 避難します。~すぐに たかだいへ ひなんします。~Evacuate to high ground at once.|写真を 撮りに 行きます。~しゃしんを とりに いきます。~Go and take photos.
B|家族と 連絡が 取れない ときは？~かぞくと れんらくが とれない ときは？~And if you can’t reach your family?|災害用伝言ダイヤル、 一七一を 使います。~さいがいようでんごんダイヤル、 いちなないちを つかいます。~Use the disaster message line, 171.|百十九番に 何度も かけます。~ひゃくじゅうきゅうばんに なんども かけます。~Call 119 over and over.
B|家具は どう して おけば いいですか。~かぐは どう して おけば いいですか。~What should you do about furniture?|倒れないように、 壁に 固定して おきます。~たおれないように、 かべに こていして おきます。~Fix it to the wall so it can’t fall.|倒れるように、 積んで おきます。~たおれるように、 つんで おきます。~Stack it so that it falls.
C|避難指示が発令された場合の、適切な行動は何でしょうか。~ひなんしじがはつれいされたばあいの、てきせつなこうどうはなんでしょうか。~What is the right action when an evacuation order is issued?|危険な場所から、全員速やかに避難します。~きけんなばしょから、ぜんいんすみやかにひなんします。~Everyone in a dangerous place evacuates promptly.|様子を見て、翌朝に判断します。~ようすをみて、よくあさにはんだんします。~Wait and see, and decide the next morning.
C|津波は繰り返し襲来し、後から来る波の方が高いこともあります。~つなみはくりかえししゅうらいし、あとからくるなみのほうがたかいこともあります。~Tsunami strike repeatedly, and later waves may be higher.|警報が解除されるまで、決して戻りません。~けいほうがかいじょされるまで、けっしてもどりません。~I will never go back until the warning is lifted.|一波目が引いたら、荷物を取りに戻ります。~いっぱめがひいたら、にもつをとりにもどります。~I’ll go back for my things once the first wave is out.
C|避難経路は、日頃どのように確認しておくべきですか。~ひなんけいろは、ひごろどのようにかくにんしておくべきですか。~How should you check your evacuation route in advance?|ハザードマップを見て、実際に歩いてみます。~ハザードマップをみて、じっさいにあるいてみます。~Look at the hazard map, and actually walk it.|当日、煙の方向で決めます。~とうじつ、けむりのほうこうできめます。~Decide on the day by the direction of the smoke.
C|停電が復旧した際に、特に警戒すべきことは何ですか。~ていでんがふっきゅうしたさいに、とくにけいかいすべきことはなんですか。~What needs special care when the power comes back?|通電火災です。避難前にブレーカーを落とします。~つうでんかさいです。ひなんまえにブレーカーをおとします。~Fires when power returns. I switch off the breaker before evacuating.|冷蔵庫の寂しさです。~れいぞうこのさびしさです。~The loneliness of the fridge.
#kippu|kippu|切符売り場|きっぷうりば|Ticket office|Buy a ticket from the clerk at the window|T T pay T|0
A|いらっしゃいませ。 どちらまで ですか。~いらっしゃいませ。 どちらまで ですか。~Welcome. Where to?|つぎの えきまで、 一まい ください。~つぎの えきまで、 いちまい ください。~One ticket to the next station, please.|えきは おおきいです。~えきは おおきいです。~The station is big.
A|おとな 一まい ですね。 三百二十円です。~おとな いちまい ですね。 さんびゃくにじゅうえんです。~One adult, then. That’s 320 yen.|はい、 おねがいします。~はい、 おねがいします。~Yes, please.|いいえ、 わたしは でんしゃです。~いいえ、 わたしは でんしゃです。~No, I am a train.
A|二ばんせんです。 いってらっしゃい。~にばんせんです。 いってらっしゃい。~Platform 2. Have a good trip.|ありがとう ございます。~ありがとう ございます。~Thank you very much.|ただいま。~ただいま。~I’m home.
B|お待たせしました。 どちらまで 行かれますか。~おまたせしました。 どちらまで いかれますか。~Sorry to keep you waiting. Where are you going?|次の 町まで 片道を 一枚 お願いします。~つぎの まちまで かたみちを いちまい おねがいします。~A one-way ticket to the next town, please.|昨日まで 待ちました。~きのうまで まちました。~I waited until yesterday.
B|指定席と 自由席、 どちらに なさいますか。~していせきと じゆうせき、 どちらに なさいますか。~Reserved or non-reserved seat?|窓側の 指定席が あれば、 それで。~まどがわの していせきが あれば、 それで。~A reserved window seat, if there is one.|自由に 立っています。~じゆうに たっています。~I am standing freely.
B|まもなく 発車しますので、 お急ぎください。~まもなく はっしゃしますので、 おいそぎください。~It leaves shortly, so please hurry.|はい、 何番線ですか。~はい、 なんばんせんですか。~All right. Which platform?|いいえ、 発車しません。~いいえ、 はっしゃしません。~No, I don’t depart.
C|申し訳ございません。強風の影響で、一部列車に遅れが出ております。~もうしわけございません。きょうふうのえいきょうで、いちぶれっしゃにおくれがでております。~We’re very sorry. Because of strong winds, some trains are running late.|では、振替輸送は利用できますか。~では、ふりかえゆそうはりようできますか。~Then can I use the substitute service?|風の切符を一枚ください。~かぜのきっぷをいちまいください。~One ticket for the wind, please.
C|乗り継ぎのお時間が短くなりますが、よろしいですか。~のりつぎのおじかんがみじかくなりますが、よろしいですか。~You’ll have little time to change trains. Is that all right?|差し支えなければ、一本後の便でお願いします。~さしつかえなければ、いっぽんあとのびんでおねがいします。~If it’s no trouble, the next one after that, please.|時間を短く切ってください。~じかんをみじかくきってください。~Please cut the time short.
C|領収書はご入り用でしょうか。~りょうしゅうしょはごいりようでしょうか。~Will you need a receipt?|はい、宛名は空欄で結構です。~はい、あてなはくうらんでけっこうです。~Yes. You can leave the name blank.|いいえ、領収書は食べません。~いいえ、りょうしゅうしょはたべません。~No, I don’t eat receipts.
#kenbaiki|kenbaiki|券売機|けんばいき|Ticket machine|Work a ticket machine like the ones in Tokyo and Ōsaka|machine T|0
A|きっぷを ここに いれて ください。~きっぷを ここに いれて ください。~Please put your ticket in here.|はい、 ここですね。~はい、 ここですね。~Yes, here, right?|はい、 たべます。~はい、 たべます。~Yes, I’ll eat it.
B|出るときも 使うので、 切符を なくさないで ください。~でるときも つかうので、 きっぷを なくさないで ください。~You’ll need it to get out too, so please don’t lose your ticket.|はい、 財布に 入れて おきます。~はい、 さいふに いれて おきます。~I’ll keep it in my wallet.|もう 使い終わったので、 捨てました。~もう つかいおわったので、 すてました。~I’ve finished with it, so I threw it away.
C|乗り越しの際は、降車駅の精算機をご利用ください。~のりこしのさいは、こうしゃえきのせいさんきをごりようください。~If you ride past your stop, please use the fare adjustment machine at your station.|承知しました。差額だけ払えばいいのですね。~しょうちしました。さがくだけはらえばいいのですね。~Understood. So I only pay the difference.|精算機に乗ればいいのですね。~せいさんきにのればいいのですね。~So I should ride the machine.
#super|super|スーパー|スーパー|Supermarket|Fill your basket from a list and pay the total you hear|T basket T pay T|0
A|いらっしゃいませ。~いらっしゃいませ。~Welcome.|すみません、 りんごは どこですか。~すみません、 りんごは どこですか。~Excuse me, where are the apples?|さようなら。~さようなら。~Goodbye.
A|ふくろは いりますか。~ふくろは いりますか。~Do you need a bag?|はい、 一つ ください。~はい、 ひとつ ください。~Yes, one please.|はい、 わたしは ふくろです。~はい、 わたしは ふくろです。~Yes, I am a bag.
A|ありがとう ございました。~ありがとう ございました。~Thank you very much.|どうも。~どうも。~Thanks.|いただきます。~いただきます。~(said before eating)
B|何か お探しですか。~なにか おさがしですか。~Are you looking for something?|卵が 見つからないんですが。~たまごが みつからないんですが。~I can’t find the eggs.|はい、 探偵です。~はい、 たんていです。~Yes, I’m a detective.
B|ポイントカードは お持ちですか。~ポイントカードは おもちですか。~Do you have a points card?|いいえ、 持って いません。~いいえ、 もって いません。~No, I don’t.|ええ、 重いですね。~ええ、 おもいですね。~Yes, it’s heavy, isn’t it.
B|お箸は 何膳 お付けしますか。~おはしは なんぜん おつけしますか。~How many pairs of chopsticks shall I put in?|二膳 お願いします。~にぜん おねがいします。~Two pairs, please.|二匹 お願いします。~にひき おねがいします。~Two (animals), please.
C|恐れ入りますが、こちらの商品は一家族様一点限りでございます。~おそれいりますが、こちらのしょうひんはいちかぞくさまいってんかぎりでございます。~I’m sorry, but this item is limited to one per family.|では、一つだけにしておきます。~では、ひとつだけにしておきます。~Then I’ll take just one.|うちの家族は限りがありません。~うちのかぞくはかぎりがありません。~My family has no limits.
C|消費期限が本日までですが、よろしいでしょうか。~しょうひきげんがほんじつまでですが、よろしいでしょうか。~Its use-by date is today. Is that all right?|今晩いただくので、構いません。~こんばんいただくので、かまいません。~I’ll have it tonight, so I don’t mind.|本日を消費してしまいました。~ほんじつをしょうひしてしまいました。~I have used up today.
C|お会計は別々になさいますか、ご一緒でよろしいですか。~おかいけいはべつべつになさいますか、ごいっしょでよろしいですか。~Would you like to pay separately, or together?|まとめてお願いします。~まとめておねがいします。~All together, please.|会計と一緒に帰ります。~かいけいといっしょにかえります。~I’ll go home with the bill.
#michi||道を聞く|みちを きく|Asking the way|Listen to directions and walk them on the map|T map T|0
A|はい、 なんですか。~はい、 なんですか。~Yes, what is it?|すみません、 えきは どこですか。~すみません、 えきは どこですか。~Excuse me, where is the station?|すみません、 えきは だれですか。~すみません、 えきは だれですか。~Excuse me, who is the station?
A|ここです。 ちかいですね。~ここです。 ちかいですね。~Here it is. It’s close, isn’t it?|はい、 ありがとう ございます。~はい、 ありがとう ございます。~Yes, thank you.|はい、 とおい くつです。~はい、 とおい くつです。~Yes, a far shoe.
B|どうか しましたか。~どうか しましたか。~Is something the matter?|道に 迷って しまったんです。~みちに まよって しまったんです。~I’ve got lost.|道を 食べて しまったんです。~みちを たべて しまったんです。~I’ve eaten the road.
B|無事に 着きましたね。~ぶじに つきましたね。~You got here safely.|おかげさまで、 助かりました。~おかげさまで、 たすかりました。~Thanks to you. You saved me.|着物は 着て いません。~きものは きて いません。~I’m not wearing a kimono.
C|お困りのようですが、何かお手伝いしましょうか。~おこまりのようですが、なにかおてつだいしましょうか。~You seem to be in difficulty. Can I help?|恐縮ですが、最寄りの駅まではどう行けばよろしいでしょうか。~きょうしゅくですが、もよりのえきまではどういけばよろしいでしょうか。~I’m sorry to trouble you, but how do I get to the nearest station?|困るのは私の趣味です。~こまるのはわたしのしゅみです。~Being in trouble is my hobby.
C|この辺りは道が入り組んでいますからね。~このあたりはみちがいりくんでいますからね。~The streets around here are a maze, you see.|ご親切に、本当に助かりました。~ごしんせつに、ほんとうにたすかりました。~How kind of you. You really saved me.|では、道に入り組んでみます。~では、みちにいりくんでみます。~Then I’ll try tangling myself in the road.
#ginko|ginko|銀行|ぎんこう|Bank|Take money out at the cash machine, and talk at the counter|T atm T|1
A|こんにちは。 きょうは なんですか。~こんにちは。 きょうは なんですか。~Hello. What can I do for you today?|おかねを だしたいです。~おかねを だしたいです。~I want to take out money.|おかねを ききたいです。~おかねを ききたいです。~I want to listen to money.
A|カードを わすれないで ください。~カードを わすれないで ください。~Please don’t forget your card.|はい、 あります。~はい、 あります。~Yes, I have it.|はい、 わすれます。~はい、 わすれます。~Yes, I’ll forget it.
B|どのような ご用件でしょうか。~どのような ごようけんでしょうか。~How may I help you?|お金を 引き出したいんですが、 機械の 使い方が 分かりません。~おかねを ひきだしたいんですが、 きかいの つかいかたが わかりません。~I’d like to withdraw money, but I don’t know how to use the machine.|引き出しに お金が 住んでいます。~ひきだしに おかねが すんでいます。~Money lives in my drawer.
B|暗証番号は 誰にも 教えないで くださいね。~あんしょうばんごうは だれにも おしえないで くださいね。~Please don’t tell anyone your PIN.|はい、 気を つけます。~はい、 きを つけます。~I’ll be careful.|はい、 皆に 教えました。~はい、 みんなに おしえました。~Yes, I’ve told everyone.
C|口座のご開設ですね。本人確認書類はお持ちでしょうか。~こうざのごかいせつですね。ほんにんかくにんしょるいはおもちでしょうか。~You’d like to open an account. Do you have identification with you?|在留カードを持参しました。~ざいりゅうカードをじさんしました。~I’ve brought my residence card.|本人はまだ確認中です。~ほんにんはまだかくにんちゅうです。~I am still being confirmed.
C|手数料につきましては、時間帯によって異なります。~てすうりょうにつきましては、じかんたいによってことなります。~The fee differs depending on the time of day.|では、手数料のかからない時間に改めて伺います。~では、てすうりょうのかからないじかんにあらためてうかがいます。~Then I’ll come back at a time when there’s no fee.|時間に手数を掛けてください。~じかんにてすうをかけてください。~Please put trouble on time.
#ryokan|ryokan|旅館|りょかん|Traditional inn|Check in, take off your shoes, and stay the night|T T T|0
A|いらっしゃいませ。 おなまえは？~いらっしゃいませ。 おなまえは？~Welcome. Your name?|たびびとです。 よやくが あります。~たびびとです。 よやくが あります。~I’m Tabibito, the traveller. I have a reservation.|なまえは おいしいです。~なまえは おいしいです。~My name is delicious.
A|くつを ぬいで ください。~くつを ぬいで ください。~Please take off your shoes.|はい、 ここで いいですか。~はい、 ここで いいですか。~Yes. Is here all right?|いいえ、 くつは さんじです。~いいえ、 くつは さんじです。~No, the shoes are at three o’clock.
A|あさごはんは 七じです。~あさごはんは しちじです。~Breakfast is at seven.|わかりました。 おやすみなさい。~わかりました。 おやすみなさい。~All right. Good night.|七じは きれいですね。~しちじは きれいですね。~Seven o’clock is pretty.
B|ご予約の お名前を お願いいたします。~ごよやくの おなまえを おねがいいたします。~May I have the name on the booking?|一泊で 予約した 旅人です。~いっぱくで よやくした たびびとです。~I’m Tabibito. I booked for one night.|予約は 名前が ありません。~よやくは なまえが ありません。~The booking has no name.
B|お夕食は 何時に いたしましょうか。~おゆうしょくは なんじに いたしましょうか。~What time would you like dinner?|六時半に お願いします。~ろくじはんに おねがいします。~Half past six, please.|六人に お願いします。~ろくにんに おねがいします。~To six people, please.
B|お布団は 後ほど お敷きします。~おふとんは のちほど おしきします。~We’ll lay out your futon later.|では、 先に お風呂に 入って きます。~では、 さきに おふろに はいって きます。~Then I’ll go for a bath first.|布団は 飲めません。~ふとんは のめません。~I can’t drink a futon.
C|本日は遠路はるばるお越しくださいまして、誠にありがとうございます。~ほんじつはえんろはるばるおこしくださいまして、まことにありがとうございます。~Thank you so much for coming such a long way today.|こちらこそ、お世話になります。~こちらこそ、おせわになります。~The pleasure is mine. Thank you for having me.|遠路は遥かに短いです。~えんろははるかにみじかいです。~The long way is by far short.
C|苦手な食材やアレルギーはございませんか。~にがてなしょくざいやアレルギーはございませんか。~Is there anything you don’t like, or any allergies?|肉と魚は控えているので、精進料理にしていただけますか。~にくとさかなはひかえているので、しょうじんりょうりにしていただけますか。~I don’t eat meat or fish. Could I have temple food instead?|アレルギーは大盛りでお願いします。~アレルギーはおおもりでおねがいします。~A large helping of allergies, please.
C|何かございましたら、ご遠慮なくお申し付けください。~なにかございましたら、ごえんりょなくおもうしつけください。~If there’s anything at all, please don’t hesitate to ask.|お心遣い、恐れ入ります。~おこころづかい、おそれいります。~That’s very thoughtful of you.|遠慮はもう済ませました。~えんりょはもうすませました。~I’ve already finished hesitating.
#minshuku|minshuku|民宿|みんしゅく|Country home stay|Spend a night by the hearth with a farming family|T T T|0
A|よく きたね。 さあ、 どうぞ。~よく きたね。 さあ、 どうぞ。~So you’ve come! In you go.|おじゃまします。~おじゃまします。~Excuse me for intruding. (on entering a home)|いってきます。~いってきます。~I’m off. (on leaving home)
A|おちゃと おにぎり、 どちらが いい？~おちゃと おにぎり、 どちらが いい？~Tea or a rice ball, which would you like?|おにぎりを ください。~おにぎりを ください。~A rice ball, please.|おちゃは にちようびです。~おちゃは にちようびです。~The tea is on Sunday.
A|おいしい？~おいしい？~Is it good?|とても おいしいです！~とても おいしいです！~It’s very good!|とても たかいです！~とても たかいです！~It’s very tall!
B|遠慮しないで、 火の そばに 座りなさい。~えんりょしないで、 ひの そばに すわりなさい。~Don’t be shy, sit by the fire.|ありがとうございます。 暖かいですね。~ありがとうございます。 あたたかいですね。~Thank you. It’s so warm.|火は 蕎麦が 好きですか。~ひは そばが すきですか。~Does the fire like soba?
B|明日の朝、 畑を 手伝って くれるかい。~あしたのあさ、 はたけを てつだって くれるかい。~Will you help in the field tomorrow morning?|喜んで。 何時に 起きれば いいですか。~よろこんで。 なんじに おきれば いいですか。~Gladly. What time should I get up?|畑は 起きて いません。~はたけは おきて いません。~The field is not awake.
B|また いつでも おいで。~また いつでも おいで。~Come again any time.|お世話に なりました。 また 来ます。~おせわに なりました。 また きます。~Thank you for everything. I’ll be back.|お世話は もう 来ません。~おせわは もう きません。~The care won’t come any more.
C|この柿は渋くてね、干さなきゃ食べられたもんじゃないんだ。~このかきはしぶくてね、ほさなきゃたべられたもんじゃないんだ。~These persimmons are bitter; you can’t eat them unless they’re dried.|干すと甘くなるなんて、昔の人の知恵ですね。~ほすとあまくなるなんて、むかしのひとのちえですね。~That drying makes them sweet: the wisdom of people long ago.|渋い柿は人柄がいいですね。~しぶいかきはひとがらがいいですね。~Bitter persimmons have a good personality.
C|若い者は皆、都会に出てしまって、寂しくなる一方だよ。~わかいものはみな、とかいにでてしまって、さびしくなるいっぽうだよ。~The young have all left for the city. It only gets lonelier.|こんなにいい所なのに、もったいないですね。~こんなにいいところなのに、もったいないですね。~And it’s such a lovely place. What a shame.|都会は一方通行です。~とかいはいっぽうつうこうです。~The city is a one-way street.
C|大したもてなしもできなくて、すまないねえ。~たいしたもてなしもできなくて、すまないねえ。~I’m sorry I can’t offer you much.|とんでもない。何よりのご馳走でした。~とんでもない。なによりのごちそうでした。~Not at all. It was the best meal of all.|確かに大したことはありませんでした。~たしかにたいしたことはありませんでした。~Indeed, it was nothing much.
#hoteru|hoteru|ホテル|ホテル|Hotel and hostel|Check in at the front desk and ask for what you need|T T T|3
A|いらっしゃいませ。 なんぱく ですか。~いらっしゃいませ。 なんぱく ですか。~Welcome. How many nights?|ふたばん、 おねがいします。~ふたばん、 おねがいします。~Two nights, please.|ふたつ、 たべます。~ふたつ、 たべます。~I’ll eat two.
A|おへやは 五かいです。~おへやは ごかいです。~Your room is on the fifth floor.|エレベーターは どこですか。~エレベーターは どこですか。~Where is the lift?|五かい ねました。~ごかい ねました。~I slept five times.
A|かぎを どうぞ。~かぎを どうぞ。~Here is your key.|ありがとう ございます。~ありがとう ございます。~Thank you.|かぎは あまいですか。~かぎは あまいですか。~Is the key sweet?
B|相部屋と 個室が ございますが。~あいべやと こしつが ございますが。~We have shared rooms and private rooms.|安い ほうが いいので、 相部屋に します。~やすい ほうが いいので、 あいべやに します。~I’d like the cheaper one, so a shared room.|部屋と 相談します。~へやと そうだんします。~I’ll discuss it with the room.
B|チェックアウトは 十時までに お願いします。~チェックアウトは じゅうじまでに おねがいします。~Please check out by ten.|荷物を 夕方まで 預かって もらえますか。~にもつを ゆうがたまで あずかって もらえますか。~Could you keep my luggage until evening?|十時は 重すぎます。~じゅうじは おもすぎます。~Ten o’clock is too heavy.
B|お部屋で 何か 問題が ありましたか。~おへやで なにか もんだいが ありましたか。~Was there a problem with the room?|エアコンが 動かないんです。~エアコンが うごかないんです。~The air conditioner doesn’t work.|問題は 全部 解けました。~もんだいは ぜんぶ とけました。~I solved all the problems.
C|あいにく本日は満室でして、系列のホテルをご案内いたします。~あいにくほんじつはまんしつでして、けいれつのホテルをごあんないいたします。~Unfortunately we’re full tonight, but we can direct you to our sister hotel.|助かります。歩いて行ける距離でしょうか。~たすかります。あるいていけるきょりでしょうか。~That helps. Is it within walking distance?|満室おめでとうございます。~まんしつおめでとうございます。~Congratulations on being full.
C|お支払いは、前払いにてお願いしております。~おしはらいは、まえばらいにておねがいしております。~We ask for payment in advance.|分かりました。カードは使えますか。~わかりました。カードはつかえますか。~I see. Can I use a card?|前を払ってきました。~まえをはらってきました。~I have brushed the front.
C|またのご利用を心よりお待ち申し上げております。~またのごりようをこころよりおまちもうしあげております。~We sincerely look forward to your next stay.|大変快適に過ごせました。~たいへんかいてきにすごせました。~I had a very comfortable stay.|待たせて申し上げます。~またせてもうしあげます。~I humbly make you wait.
#onsen|yokujo|温泉|おんせん|Hot spring|Pay, choose the right curtain, and learn the manners|T T bathe T|0
A|いらっしゃい。 おとな 五百円です。~いらっしゃい。 おとな ごひゃくえんです。~Welcome. 500 yen for adults.|はい。 タオルは ありますか。~はい。 タオルは ありますか。~Here you are. Do you have towels?|はい。 おゆを のみます。~はい。 おゆを のみます。~Yes. I’ll drink the hot water.
A|さきに からだを あらって ください。~さきに からだを あらって ください。~Please wash yourself first.|はい、 わかりました。~はい、 わかりました。~Yes, I understand.|あとで あらいません。~あとで あらいません。~I won’t wash later.
A|いい おゆでしたか。~いい おゆでしたか。~Was the water good?|はい、 きもちが よかったです。~はい、 きもちが よかったです。~Yes, it felt good.|はい、 からかったです。~はい、 からかったです。~Yes, it was spicy.
B|タオルを お湯に 入れないように お願いします。~タオルを おゆに いれないように おねがいします。~Please keep your towel out of the water.|はい、 頭の 上に のせて おきます。~はい、 あたまの うえに のせて おきます。~I’ll keep it on my head.|タオルも 疲れて います。~タオルも つかれて います。~The towel is tired too.
B|貴重品は ロッカーに 入れて ください。~きちょうひんは ロッカーに いれて ください。~Please put your valuables in a locker.|鍵は どう すれば いいですか。~かぎは どう すれば いいですか。~What should I do with the key?|ロッカーは 貴重ですね。~ロッカーは きちょうですね。~Lockers are precious.
B|のぼせないように 気を つけて くださいね。~のぼせないように きを つけて くださいね。~Be careful not to get dizzy from the heat.|ええ、 そろそろ 上がります。~ええ、 そろそろ あがります。~Yes, I’ll get out soon.|ええ、 山に 登ります。~ええ、 やまに のぼります。~Yes, I’ll climb the mountain.
C|当館の湯は源泉かけ流しで、神経痛に効くと言われております。~とうかんのゆはげんせんかけながしで、しんけいつうにきくといわれております。~Our water flows straight from the source, and is said to ease nerve pain.|道理で、体の芯から温まるわけですね。~どうりで、からだのしんからあたたまるわけですね。~No wonder it warms you to the core.|流れた源泉は拾いましたか。~ながれたげんせんはひろいましたか。~Did you pick up the source that flowed away?
C|露天風呂は、ただいま清掃中につきご利用いただけません。~ろてんぶろは、ただいませいそうちゅうにつきごりよういただけません。~The open-air bath is closed for cleaning at the moment.|何時頃から入れますか。~なんじごろからはいれますか。~From about what time can I use it?|では、清掃に入ります。~では、せいそうにはいります。~Then I’ll bathe in the cleaning.
C|湯上がりに冷たい牛乳はいかがですか。~ゆあがりにつめたいぎゅうにゅうはいかがですか。~How about some cold milk after your bath?|豆乳があれば、そちらをいただきます。~とうにゅうがあれば、そちらをいただきます。~If you have soy milk, I’ll have that.|牛乳は湯冷めしました。~ぎゅうにゅうはゆざめしました。~The milk caught a chill after its bath.
#fuku|fuku|服屋|ふくや|Clothes shop|Ask about size, colour and price, and find the right one|T rack T pay|1
A|いらっしゃいませ。 なにを おさがしですか。~いらっしゃいませ。 なにを おさがしですか。~Welcome. What are you looking for?|シャツを みせて ください。~シャツを みせて ください。~Please show me a shirt.|シャツは わたしを みます。~シャツは わたしを みます。~The shirt looks at me.
A|ちょうど いいですか。~ちょうど いいですか。~Is it the right size?|はい、 これを ください。~はい、 これを ください。~Yes, I’ll take this.|いいえ、 ちょうどは いません。~いいえ、 ちょうどは いません。~No, “just right” isn’t here.
B|ご試着 なさいますか。~ごしちゃく なさいますか。~Would you like to try it on?|はい、 試着室は どこですか。~はい、 しちゃくしつは どこですか。~Yes, where’s the fitting room?|はい、 食べて みます。~はい、 たべて みます。~Yes, I’ll try eating it.
B|とても お似合いですよ。~とても おにあいですよ。~It really suits you.|そうですか。 じゃあ、 これに します。~そうですか。 じゃあ、 これに します。~Really? Then I’ll take this one.|いいえ、 似て いません。~いいえ、 にて いません。~No, we don’t look alike.
C|こちらは今季の新作で、着心地の良さには定評がございます。~こちらはこんきのしんさくで、きごこちのよさにはていひょうがございます。~This is new this season, and known for how comfortable it is.|手触りもいいですね。色違いはありますか。~てざわりもいいですね。いろちがいはありますか。~It feels nice too. Does it come in other colours?|定評は少しきついです。~ていひょうはすこしきついです。~The reputation is a little tight.
C|裾上げは三十分ほどで仕上がります。~すそあげはさんじゅっぷんほどでしあがります。~We can have the hem taken up in about thirty minutes.|それなら、その間に他を見て回ります。~それなら、そのあいだにほかをみてまわります。~In that case I’ll look around in the meantime.|裾はもう上がりましたか、お疲れさまです。~すそはもうあがりましたか、おつかれさまです。~Has the hem finished work already? Well done.
#puru|puru|プール|プール|Swimming pool|Pay, get changed, and swim to the coach’s calls|T T swim T|3
A|こんにちは。 およぎますか。~こんにちは。 およぎますか。~Hello. Are you going to swim?|はい、 一じかん およぎたいです。~はい、 いちじかん およぎたいです。~Yes, I’d like to swim for an hour.|はい、 みずは よみます。~はい、 みずは よみます。~Yes, I read water.
A|ぼうしを かぶって ください。~ぼうしを かぶって ください。~Please wear a swimming cap.|はい、 かぶります。~はい、 かぶります。~Yes, I’ll put it on.|はい、 のみます。~はい、 のみます。~Yes, I’ll drink it.
A|じょうずですね！~じょうずですね！~You’re good!|いいえ、 まだまだです。~いいえ、 まだまだです。~Oh no, not yet.|はい、 プールです。~はい、 プールです。~Yes, I’m a pool.
B|初めての 方は、 まず 受付で 登録して ください。~はじめての かたは、 まず うけつけで とうろくして ください。~If it’s your first time, please register at the desk first.|はい、 ここに 名前を 書けば いいですか。~はい、 ここに なまえを かけば いいですか。~All right. Do I write my name here?|受付は 初めて 会いました。~うけつけは はじめて あいました。~I met the desk for the first time.
B|泳ぐ 前に、 準備運動を しましょう。~およぐ まえに、 じゅんびうんどうを しましょう。~Let’s warm up before swimming.|はい、 お願いします。~はい、 おねがいします。~Yes, please.|運動は 準備が できて いません。~うんどうは じゅんびが できて いません。~Exercise isn’t ready.
B|前より 速く 泳げるように なりましたね。~まえより はやく およげるように なりましたね。~You can swim faster than before.|毎日 練習した おかげです。~まいにち れんしゅうした おかげです。~It’s thanks to practising every day.|前は 後ろより 速いです。~まえは うしろより はやいです。~The front is faster than the back.
C|刺青のある方は、ラッシュガードの着用をお願いしております。~いれずみのあるかたは、ラッシュガードのちゃくようをおねがいしております。~We ask people with tattoos to wear a rash guard.|了解しました。貸し出しはありますか。~りょうかいしました。かしだしはありますか。~Understood. Can I borrow one?|刺青は泳げません。~いれずみはおよげません。~Tattoos can’t swim.
C|息継ぎのタイミングさえつかめれば、ぐんと楽になりますよ。~いきつぎのタイミングさえつかめれば、ぐんとらくになりますよ。~Once you get the timing of your breathing, it gets much easier.|なるほど、コツを意識してみます。~なるほど、コツをいしきしてみます。~I see. I’ll keep that in mind.|タイミングは滑って掴めません。~タイミングはすべってつかめません。~Timing is slippery and I can’t grab it.
C|無理は禁物です。適度に休憩を挟んでください。~むりはきんもつです。てきどにきゅうけいをはさんでください。~Don’t overdo it. Take breaks now and then.|では、一休みしてから続けます。~では、ひとやすみしてからつづけます。~Then I’ll rest a little before going on.|休憩をパンに挟みます。~きゅうけいをパンにはさみます。~I’ll put a break in a sandwich.
#jinja|jinja|神社|じんじゃ|Shrine wishes|Pay your respects the proper way, and write a wish on a wooden plaque|T pray ema T|0
A|ようこそ おまいりくださいました。~ようこそ おまいりくださいました。~Welcome to the shrine.|おまいりの しかたを おしえて ください。~おまいりの しかたを おしえて ください。~Please teach me how to pray.|おまいりは いくらですか。~おまいりは いくらですか。~How much is a prayer?
A|ねがいが かないますように。~ねがいが かないますように。~May your wish come true.|ありがとう ございます。~ありがとう ございます。~Thank you.|ねがいは ねむいです。~ねがいは ねむいです。~The wish is sleepy.
B|絵馬に 願い事を 書いて、 あそこに かけて ください。~えまに ねがいごとを かいて、 あそこに かけて ください。~Write your wish on a plaque, and hang it over there.|試験に 合格できるように、 と 書きます。~しけんに ごうかくできるように、 と かきます。~I’ll write: may I pass my exam.|馬に 電話を かけます。~うまに でんわを かけます。~I’ll phone the horse.
B|おみくじも 引いて みますか。~おみくじも ひいて みますか。~Would you like to draw a fortune too?|はい、 大吉だと いいな。~はい、 だいきちだと いいな。~Yes. I hope it’s great luck.|はい、 風邪を 引きます。~はい、 かぜを ひきます。~Yes, I’ll catch a cold.
C|鳥居をくぐる前に、一礼なさるのが習わしでございます。~とりいをくぐるまえに、いちれいなさるのがならわしでございます。~It is the custom to bow once before passing through the gate.|存じませんでした。改めてお辞儀をいたします。~ぞんじませんでした。あらためておじぎをいたします。~I didn’t know. I’ll go back and bow.|鳥居は潜水しますか。~とりいはせんすいしますか。~Does the gate dive?
C|凶が出ても、枝に結べば難を逃れると申します。~きょうがでても、えだにむすべばなんをのがれるともうします。~Even if you draw bad luck, they say tying it to a branch lets you escape it.|それを聞いて、胸をなで下ろしました。~それをきいて、むねをなでおろしました。~I’m relieved to hear that.|枝に難しい顔をされました。~えだにむずかしいかおをされました。~The branch made a difficult face at me.
#kabuki|butai|歌舞伎|かぶき|Kabuki theatre|Watch a play, and shout the actor’s name at the right moment|T stage T|1
A|まもなく はじまります。 すわって ください。~まもなく はじまります。 すわって ください。~It’s about to begin. Please sit down.|はい、 どこに すわりますか。~はい、 どこに すわりますか。~Yes. Where do I sit?|いいえ、 わたしは たちます、 さようなら。~いいえ、 わたしは たちます、 さようなら。~No, I stand up, goodbye.
A|しばいは どうでしたか。~しばいは どうでしたか。~How was the play?|とても おもしろかったです。~とても おもしろかったです。~It was very interesting.|とても やすみでした。~とても やすみでした。~It was very holiday.
B|見得を 切ったら、 屋号を 呼んで ください。~みえを きったら、 やごうを よんで ください。~When he strikes a pose, call out the house name.|どんなふうに 呼べば いいですか。~どんなふうに よべば いいですか。~How should I call it?|見得を 切ったら 痛いです。~みえを きったら いたいです。~It hurts if you cut a pose.
B|女の人の 役も、 男の人が 演じて いるんですよ。~おんなのひとの やくも、 おとこのひとが えんじて いるんですよ。~Men play the women’s parts too, you know.|えっ、 全然 気が つきませんでした。~えっ、 ぜんぜん きが つきませんでした。~Really? I didn’t notice at all.|男の人は 役に 立ちません。~おとこのひとは やくに たちません。~Men are of no use.
C|隈取りの赤は正義、青は悪を表しているのです。~くまどりのあかはせいぎ、あおはあくをあらわしているのです。~In the face paint, red stands for justice and blue for evil.|色を見ただけで役柄が分かるわけですね。~いろをみただけでやくがらがわかるわけですね。~So you can tell the character from the colour alone.|赤信号は正義ですね。~あかしんごうはせいぎですね。~So a red light is justice.
C|花道は、役者と観客を結ぶ大切な場でございます。~はなみちは、やくしゃとかんきゃくをむすぶたいせつなばでございます。~The hanamichi walkway is the precious place that ties actors and audience together.|道理で、あんなに迫力があったのですね。~どうりで、あんなにはくりょくがあったのですね。~No wonder it was so powerful.|花を踏まないように気をつけます。~はなをふまないようにきをつけます。~I’ll be careful not to step on the flowers.
#ozashiki|ozashiki|お座敷遊び|おざしきあそび|The cup game|Play Konpira fune fune with a maiko: open hand, closed hand|T cup T|1
A|おいでやす。 いっしょに あそびましょう。~おいでやす。 いっしょに あそびましょう。~Welcome. Let’s play together.|はい、 おしえて ください。~はい、 おしえて ください。~Yes, please teach me.|いいえ、 あそびは くろいです。~いいえ、 あそびは くろいです。~No, play is black.
A|たのしかったですか。~たのしかったですか。~Did you have fun?|はい、 とても たのしかったです。~はい、 とても たのしかったです。~Yes, it was great fun.|はい、 とても さむかったです。~はい、 とても さむかったです。~Yes, it was very cold.
B|お椀が あれば 手を 開いて、 なければ 握って ください。~おわんが あれば てを ひらいて、 なければ にぎって ください。~If the bowl is there, open your hand; if not, make a fist.|分かりました。 間違えたら 負けですね。~わかりました。 まちがえたら まけですね。~I see. If I get it wrong, I lose.|お椀が なければ 寿司を 握ります。~おわんが なければ すしを にぎります。~If there’s no bowl, I’ll make sushi.
B|だんだん 速く なりますえ。~だんだん はやく なりますえ。~It gets faster and faster. (Kyoto speech)|負けないように 頑張ります。~まけないように がんばります。~I’ll do my best not to lose.|段々は 階段です。~だんだんは かいだんです。~“Dandan” is a staircase.
C|三味線の調子が上がるにつれ、皆さん慌ててしまわはります。~しゃみせんのちょうしがあがるにつれ、みなさんあわててしまわはります。~As the shamisen speeds up, everyone gets flustered. (Kyoto speech)|落ち着いて臨みたいものです。~おちついてのぞみたいものです。~I hope to keep my composure.|調子に乗って上がりました。~ちょうしにのってあがりました。~I got carried away and went up.
C|お見事どした。これほどお強い方は久しぶりです。~おみごとどした。これほどおつよいかたはひさしぶりです。~Splendid. It’s a long time since I met anyone so strong. (Kyoto speech)|お相手いただき、光栄でした。~おあいていただき、こうえいでした。~It was an honour to play with you.|久しぶりに強い味でした。~ひさしぶりにつよいあじでした。~It was a strong taste after a long time.
#kendo|dojo|剣道|けんどう|Kendo school|Bow in, and strike where the master calls|T drill T|0
A|まず、 れい！~まず、 れい！~First, bow!|よろしく おねがいします。~よろしく おねがいします。~I’m in your hands. (said before practice)|ごちそうさまでした。~ごちそうさまでした。~Thank you for the meal.
A|よく できました。~よく できました。~Well done.|ありがとう ございました。~ありがとう ございました。~Thank you very much. (said after practice)|はじめまして。~はじめまして。~Nice to meet you.
B|大きな 声を 出さなければ、 一本に ならないぞ。~おおきな こえを ださなければ、 いっぽんに ならないぞ。~Without a big shout, it doesn’t count as a point.|はい、 もっと 声を 出します。~はい、 もっと こえを だします。~Yes, I’ll shout louder.|声は 家に 忘れました。~こえは いえに わすれました。~I left my voice at home.
B|勝っても、 相手への 礼を 忘れるな。~かっても、 あいてへの れいを わすれるな。~Even when you win, never forget to respect your opponent.|はい、 心に 留めて おきます。~はい、 こころに とめて おきます。~Yes, I’ll keep it in mind.|礼は もう 買いました。~れいは もう かいました。~I’ve already bought the bow.
C|技に走るな。まずは間合いを見極めることだ。~わざにはしるな。まずはまあいをみきわめることだ。~Don’t rush into techniques. First learn to judge the distance.|肝に銘じます。もう一本お願いします。~きもにめいじます。もういっぽんおねがいします。~I’ll take it to heart. One more, please.|走ってはいません、歩いてきました。~はしってはいません、あるいてきました。~I’m not running, I walked here.
C|剣は心なり。心正しからざれば、剣もまた正しからず。~けんはこころなり。こころただしからざれば、けんもまたただしからず。~The sword is the mind. If the mind is not right, neither is the sword.|己の未熟さを思い知りました。~おのれのみじゅくさをおもいしりました。~I’ve been made to see how green I am.|剣と心の値段は同じですか。~けんとこころのねだんはおなじですか。~Do a sword and a mind cost the same?
D|めん！~めん！~Men!|あたま~あたま~the head
D|こて！~こて！~Kote!|て~て~the wrist
D|どう！~どう！~Dō!|おなか~おなか~the side
D|つき！~つき！~Tsuki!|のど~のど~the throat
#karate|dojo|空手|からて|Karate school|Punch, kick and block to the call|T drill T|0
A|まっすぐ たって。 はじめ！~まっすぐ たって。 はじめ！~Stand straight. Begin!|おす！~おす！~Osu! (yes, sir)|おやすみなさい。~おやすみなさい。~Good night.
A|いい うごきです。~いい うごきです。~Good movement.|もう いちど おねがいします。~もう いちど おねがいします。~Once more, please.|もう たべません。~もう たべません。~I won’t eat any more.
B|力を 抜いて、 最後に だけ 締めるんだ。~ちからを ぬいて、 さいごに だけ しめるんだ。~Stay loose, and tighten only at the end.|こう ですか。 やって みます。~こう ですか。 やって みます。~Like this? I’ll try.|窓を 締めて きます。~まどを しめて きます。~I’ll go and shut the window.
B|型は 毎日 続けて こそ 身に つく。~かたは まいにち つづけて こそ みに つく。~Forms only sink in if you keep at them every day.|毎朝 練習する ことに します。~まいあさ れんしゅうする ことに します。~I’ll practise every morning.|肩は 毎日 ついて います。~かたは まいにち ついて います。~My shoulders are attached every day.
C|空手に先手なし。争いを避けるのが第一だ。~からてにせんてなし。あらそいをさけるのがだいいちだ。~There is no first strike in karate. Avoiding a fight comes first.|強さとは、使わずに済ませることなのですね。~つよさとは、つかわずにすませることなのですね。~So strength means managing without using it.|先手は手袋の中です。~せんてはてぶくろのなかです。~The first strike is in my glove.
C|型を守り、破り、そして離れる。それが修行の道筋だ。~かたをまもり、やぶり、そしてはなれる。それがしゅぎょうのみちすじだ。~Keep the form, break it, then leave it. That is the path of training.|まずは守ることから始めます。~まずはまもることからはじめます。~I’ll start with keeping it.|型を破ったので弁償します。~かたをやぶったのでべんしょうします。~I broke the form, so I’ll pay for it.
D|つき！~つき！~Tsuki!|てで うつ~てで うつ~punch
D|けり！~けり！~Keri!|あしで うつ~あしで うつ~kick
D|うけ！~うけ！~Uke!|てで まもる~てで まもる~block
D|れい！~れい！~Rei!|おじぎを する~おじぎを する~bow
#judo|dojo|柔道|じゅうどう|Judo school|Learn to fall, then to throw|T drill T|0
A|くつを ぬいで、 たたみに あがって。~くつを ぬいで、 たたみに あがって。~Take off your shoes and step onto the mat.|はい、 しつれいします。~はい、 しつれいします。~Yes, excuse me.|はい、 くつを たべます。~はい、 くつを たべます。~Yes, I’ll eat my shoes.
A|いたいですか。~いたいですか。~Does it hurt?|だいじょうぶです。~だいじょうぶです。~I’m fine.|すいようびです。~すいようびです。~It’s Wednesday.
B|投げる 前に、 相手の バランスを 崩すんだ。~なげる まえに、 あいての バランスを くずすんだ。~Before you throw, break your opponent’s balance.|なるほど、 引いてから 投げるんですね。~なるほど、 ひいてから なげるんですね。~I see, you pull and then throw.|お金を 崩して きます。~おかねを くずして きます。~I’ll go and get change.
B|受け身が できれば、 怪我を しない。~うけみが できれば、 けがを しない。~If you can fall properly, you won’t get hurt.|では、 転び方から 教えて ください。~では、 ころびかたから おしえて ください。~Then please teach me how to fall first.|怪我は 受け取りません。~けがは うけとりません。~I won’t accept injuries.
C|柔よく剛を制す。力任せでは、いずれ行き詰まる。~じゅうよくごうをせいす。ちからまかせでは、いずれゆきづまる。~Softness overcomes hardness. Rely on force, and you’ll hit a wall one day.|相手の力を生かすわけですね。~あいてのちからをいかすわけですね。~So you make use of the other’s strength.|力に任せて帰ります。~ちからにまかせてかえります。~I’ll leave it to strength and go home.
C|精力善用、自他共栄。これが柔道の精神だ。~せいりょくぜんよう、じたきょうえい。これがじゅうどうのせいしんだ。~“Best use of energy; you and others prosper together.” That is the spirit of judo.|自分だけでなく、相手のためでもあるのですね。~じぶんだけでなく、あいてのためでもあるのですね。~So it’s for the other person too, not only oneself.|自他は兄弟ですか。~じたはきょうだいですか。~Are “self” and “other” brothers?
D|せおいなげ！~せおいなげ！~Seoi-nage!|せなかで なげる~せなかで なげる~throw over your back
D|おおそとがり！~おおそとがり！~Ōsoto-gari!|あしを かる~あしを かる~sweep the leg
D|おさえこみ！~おさえこみ！~Osaekomi!|おさえる~おさえる~hold down
D|まいった！~まいった！~Maitta!|はなす~はなす~let go
#rikisha||人力車|じんりきしゃ|Rickshaw|Ride through the old streets with a runner who tells you what you see|T rickshaw T|0
A|のりますか。 たのしいですよ！~のりますか。 たのしいですよ！~Want a ride? It’s fun!|はい、 いくらですか。~はい、 いくらですか。~Yes. How much is it?|はい、 わたしが はしります。~はい、 わたしが はしります。~Yes, I will do the running.
A|つきました！ どうでしたか。~つきました！ どうでしたか。~Here we are! How was it?|かぜが きもちよかったです。~かぜが きもちよかったです。~The breeze felt lovely.|かぜを ひきました。~かぜを ひきました。~I caught a cold.
B|三十分コースと 一時間コースが ありますが。~さんじゅっぷんコースと いちじかんコースが ありますが。~There’s a thirty-minute course and an hour course.|三十分の ほうで お願いします。~さんじゅっぷんの ほうで おねがいします。~The thirty-minute one, please.|半分だけ 乗ります。~はんぶんだけ のります。~I’ll ride only half of me.
B|写真を お撮りしましょうか。~しゃしんを おとりしましょうか。~Shall I take your photo?|お願いします。 後ろの 塔も 入れて ください。~おねがいします。 うしろの とうも いれて ください。~Please. And get the tower behind us in too.|写真は 重いので 結構です。~しゃしんは おもいので けっこうです。~Photos are heavy, so no thank you.
C|段差がございますので、足元にご注意の上、お乗りください。~だんさがございますので、あしもとにごちゅういのうえ、おのりください。~There’s a step, so please mind your feet as you get on.|では、お言葉に甘えて手をお借りします。~では、おことばにあまえててをおかりします。~Then I’ll take you up on that and borrow your hand.|段差も乗せてあげてください。~だんさものせてあげてください。~Please give the step a ride too.
C|この界隈は、震災を免れた建物が今も残っております。~このかいわいは、しんさいをまぬがれたたてものがいまものこっております。~Around here, buildings that escaped the great earthquake still stand.|当時の面影が偲ばれますね。~とうじのおもかげがしのばれますね。~You can still sense how it was then.|建物に免許は要りません。~たてものにめんきょはいりません。~Buildings don’t need a licence.
#daigaku|kyoshitsu|大学|だいがく|University|Sit in on a lecture and find the right word|T terms T|5
C|本日は、少子高齢化が経済に及ぼす影響について論じます。~ほんじつは、しょうしこうれいかがけいざいにおよぼすえいきょうについてろんじます。~Today we discuss how low birth rates and ageing affect the economy.|具体的な統計はございますか。~ぐたいてきなとうけいはございますか。~Are there concrete figures?|経済は何歳ですか。~けいざいはなんさいですか。~How old is the economy?
C|レポートの提出期限は、来週の金曜日とします。~レポートのていしゅつきげんは、らいしゅうのきんようびとします。~The report is due next Friday.|参考文献は何本ほど必要でしょうか。~さんこうぶんけんはなんぼんほどひつようでしょうか。~About how many references do we need?|金曜日は提出できません、私のものです。~きんようびはていしゅつできません、わたしのものです。~I can’t hand in Friday, it’s mine.
D|自分の考えを筋道を立てて述べた文章~じぶんのかんがえをすじみちをたててのべたぶんしょう~a text that sets out your view step by step|論文~ろんぶん~academic paper
D|まだ正しいと確かめられていない考え~まだただしいとたしかめられていないかんがえ~an idea not yet shown to be right|仮説~かせつ~hypothesis
D|大学を出るために必要な点数の単位~だいがくをでるためにひつようなてんすうのたんい~what you collect to graduate|単位~たんい~credit
D|学費を助けてもらうお金~がくひをたすけてもらうおかね~money that helps with tuition|奨学金~しょうがくきん~scholarship
D|先生のもとで少人数で学ぶ授業~せんせいのもとでしょうにんずうでまなぶじゅぎょう~a small class under one teacher|ゼミ~ゼミ~seminar
#hoka|hoso|法科大学院|ほうかだいがくいん|Law school|Argue a small case and match the terms|T terms T|5
C|契約は口頭でも成立します。書面がなくとも、です。~けいやくはこうとうでもせいりつします。しょめんがなくとも、です。~A contract can be made by word of mouth, even with nothing in writing.|とはいえ、証拠として残すべきではありませんか。~とはいえ、しょうことしてのこすべきではありませんか。~Even so, shouldn’t one keep it as evidence?|口頭は歯医者に任せます。~こうとうははいしゃにまかせます。~I leave the mouth to the dentist.
C|疑わしきは罰せず。これが刑事裁判の原則です。~うたがわしきはばっせず。これがけいじさいばんのげんそくです。~“When in doubt, do not punish.” That is the principle of criminal trials.|立証する責任は検察側にあるわけですね。~りっしょうするせきにんはけんさつがわにあるわけですね。~So the burden of proof lies with the prosecution.|疑いは罰金でお願いします。~うたがいはばっきんでおねがいします。~A fine for the doubt, please.
D|裁判を起こした側の人~さいばんをおこしたがわのひと~the side that brings the case|原告~げんこく~plaintiff
D|訴えられた側の人~うったえられたがわのひと~the side being sued|被告~ひこく~defendant
D|裁判所が下す最終的な判断~さいばんしょがくだすさいしゅうてきなはんだん~the court’s final decision|判決~はんけつ~judgment
D|損害を金銭で埋め合わせること~そんがいをきんせんでうめあわせること~making up for harm with money|賠償~ばいしょう~compensation
D|判決に不服で、上の裁判所に訴えること~はんけつにふふくで、うえのさいばんしょにうったえること~taking the case to a higher court|控訴~こうそ~appeal
#robolab|robolab|ロボット研究所|ロボットけんきゅうじょ|Robotics and AI lab|Meet a robot, and learn the words of the field|T terms T|5
C|このロボットは、失敗を重ねることで動きを学習します。~このロボットは、しっぱいをかさねることでうごきをがくしゅうします。~This robot learns to move by failing again and again.|人間と同じように、試行錯誤するのですね。~にんげんとおなじように、しこうさくごするのですね。~So it learns by trial and error, just like people.|失敗を何枚重ねましたか。~しっぱいをなんまいかさねましたか。~How many sheets of failure did you stack?
C|人工知能の判断根拠をいかに説明するかが、今後の課題です。~じんこうちのうのはんだんこんきょをいかにせつめいするかが、こんごのかだいです。~The challenge ahead is how to explain what an AI bases its decisions on.|信頼を得る上で欠かせない点ですね。~しんらいをえるうえでかかせないてんですね。~That’s essential for earning trust.|課題は人工的に食べました。~かだいはじんこうてきにたべました。~I ate the homework artificially.
D|大量のデータから規則を見つけさせること~たいりょうのデータからきそくをみつけさせること~having a machine find rules in lots of data|機械学習~きかいがくしゅう~machine learning
D|周りの様子を感じ取る装置~まわりのようすをかんじとるそうち~a device that senses its surroundings|感知器~かんちき~sensor
D|人の手を借りずに動くこと~ひとのてをかりずにうごくこと~working without human hands|自動化~じどうか~automation
D|脳の仕組みをまねた計算の網~のうのしくみをまねたけいさんのあみ~a web of sums modelled on the brain|神経回路網~しんけいかいろもう~neural network
D|守るべき人としての道~まもるべきひととしてのみち~the right way for people to act|倫理~りんり~ethics
#kagaku|kagaku|実験室|じっけんしつ|Science lab|Chemistry, physics and things a billionth of a metre wide|T terms T|5
C|薬品は必ず換気の良い場所で扱ってください。~やくひんはかならずかんきのよいばしょであつかってください。~Always handle chemicals somewhere well ventilated.|手袋と保護眼鏡も着用します。~てぶくろとほごめがねもちゃくようします。~I’ll wear gloves and goggles too.|換気は良い香りがします。~かんきはいいかおりがします。~Ventilation smells nice.
C|一ナノメートルは、十億分の一メートルに当たります。~いちナノメートルは、じゅうおくぶんのいちメートルにあたります。~A nanometre is a billionth of a metre.|髪の毛の太さとは比べものになりませんね。~かみのけのふとさとはくらべものになりませんね。~A hair’s breadth is nothing like it.|十億メートルは近所です。~じゅうおくメートルはきんじょです。~A billion metres is round the corner.
D|物質を形づくる最小の粒~ぶっしつをかたちづくるさいしょうのつぶ~the smallest grain that makes up an element|原子~げんし~atom
D|原子がいくつか結びついたもの~げんしがいくつかむすびついたもの~several atoms joined together|分子~ぶんし~molecule
D|自分は変わらず、反応を速めるもの~じぶんはかわらず、はんのうをはやめるもの~speeds a reaction without changing itself|触媒~しょくばい~catalyst
D|物が地球に引かれる力~ものがちきゅうにひかれるちから~the pull of the earth on things|重力~じゅうりょく~gravity
D|液体が気体に変わること~えきたいがきたいにかわること~a liquid turning to gas|蒸発~じょうはつ~evaporation
#hatsuden|hatsuden|発電所|はつでんしょ|Power station|Tour the control room and its safety rules|T terms T|5
C|当施設では、二重三重の安全対策を講じております。~とうしせつでは、にじゅうさんじゅうのあんぜんたいさくをこうじております。~At this plant we take double and triple safety measures.|万一の際の避難経路も教えてください。~まんいちのさいのひなんけいろもおしえてください。~Please tell me the escape route in case of an emergency too.|安全は二十三です。~あんぜんはにじゅうさんです。~Safety is twenty-three.
C|発電の方法には、それぞれ長所と短所があります。~はつでんのほうほうには、それぞれちょうしょとたんしょがあります。~Every way of making power has its strengths and weaknesses.|一概にどれが良いとは言えないのですね。~いちがいにどれがいいとはいえないのですね。~So you can’t simply say which is best.|長所は背が高いですね。~ちょうしょはせがたかいですね。~The strengths are tall.
D|原子の中心が分かれて熱を出すこと~げんしのちゅうしんがわかれてねつをだすこと~the heart of an atom splitting and giving off heat|核分裂~かくぶんれつ~nuclear fission
D|熱くなった炉を冷ます働き~あつくなったろをさますはたらき~bringing down the heat of a reactor|冷却~れいきゃく~cooling
D|目に見えないが、体に害を及ぼしうるもの~めにみえないが、からだにがいをおよぼしうるもの~cannot be seen, but may harm the body|放射線~ほうしゃせん~radiation
D|使い終わった後に残る、捨てるべきもの~つかいおわったあとにのこる、すてるべきもの~what is left over and must be disposed of|廃棄物~はいきぶつ~waste
D|太陽や風のように、なくならない力~たいようやかぜのように、なくならないちから~power that doesn’t run out, like sun and wind|再生可能エネルギー~さいせいかのうエネルギー~renewable energy
#ryori|daidoko|精進料理|しょうじんりょうり|Vegan kitchen|Cook four vegan dishes with a master chef: maki, tantan ramen, wakame salad and gyoza|T cook T|0
A|いらっしゃいませ！ にくは たべますか。~いらっしゃいませ！ にくは たべますか。~Welcome! Do you eat meat?|いいえ、 やさいだけ おねがいします。~いいえ、 やさいだけ おねがいします。~No, only vegetables, please.|いいえ、 やさいは いきません。~いいえ、 やさいは いきません。~No, the vegetables aren’t going.
A|できました！ さあ、 どうぞ。~できました！ さあ、 どうぞ。~It’s ready! Here you are.|いただきます。~いただきます。~(said before eating)|ただいま。~ただいま。~I’m home.
B|うちの 料理は 野菜だけです。 一緒に 作って みませんか。~うちの りょうりは やさいだけです。 いっしょに つくって みませんか。~We cook only with vegetables. Would you like to try making something with me?|はい、 ぜひ 教えて ください。~はい、 ぜひ おしえて ください。~Yes, please teach me.|はい、 ぜひ 教えて あげます。~はい、 ぜひ おしえて あげます。~Yes, I’ll gladly teach you.
B|お味は いかがですか。~おあじは いかがですか。~How does it taste?|とても おいしいです。 肉が なくても 満足です。~とても おいしいです。 にくが なくても まんぞくです。~Delicious. I’m satisfied even without meat.|とても おいしいです。 肉が ないので 不満です。~とても おいしいです。 にくが ないので ふまんです。~Delicious. I’m unhappy because there’s no meat.
C|当店では、だしも昆布と椎茸だけで取っております。~とうてんでは、だしもこんぶとしいたけだけでとっております。~Here, even the stock is made only from kelp and shiitake.|動物性のものは一切使っていないのですね。~どうぶつせいのものはいっさいつかっていないのですね。~So you use nothing at all from animals.|動物は一切料理ができないのですね。~どうぶつはいっさいりょうりができないのですね。~So animals can’t cook at all.
C|お口に合いましたでしょうか。~おくちにあいましたでしょうか。~Was it to your taste?|ええ、素材の味が生きていて、感服いたしました。~ええ、そざいのあじがいきていて、かんぷくいたしました。~Yes. You can taste every ingredient, and I’m full of admiration.|ええ、口は一つしかございません。~ええ、くちはひとつしかございません。~Yes, I have only one mouth.
#kyojin|kyojin|巨人の訓練|きょじんの くんれん|Giant training|Climb a giant as tall as a five-storey building with hook and rope, to the captain’s calls|T climb T|0
A|くんれんせいですか。 あの きょじんに のぼります！~くんれんせいですか。 あの きょじんに のぼります！~Are you a trainee? We’re going to climb that giant!|はい、 がんばります！~はい、 がんばります！~Yes, I’ll do my best!|はい、 おいしいです！~はい、 おいしいです！~Yes, he’s delicious!
A|すごい！ かねが なりました！~すごい！ かねが なりました！~Wow! The bell rang!|とても たかかったです。~とても たかかったです。~It was very high.|とても やすかったです。~とても やすかったです。~It was very cheap.
B|綱を しっかり 持って。 落ちないように 気を つけるんだぞ。~つなを しっかり もって。 おちないように きを つけるんだぞ。~Hold the rope tight. Be careful not to fall.|はい、 絶対に 手を 離しません。~はい、 ぜったいに てを はなしません。~Right, I’ll never let go.|はい、 絶対に 手を 洗いません。~はい、 ぜったいに てを あらいません。~Right, I’ll never wash my hands.
B|よく やった！ 初めてなのに、 一番 上まで 登れたな。~よく やった！ はじめてなのに、 いちばん うえまで のぼれたな。~Well done! It was your first time, and you made it to the very top.|皆さんが 教えて くれた おかげです。~みなさんが おしえて くれた おかげです。~It’s thanks to everyone who taught me.|皆さんが 教えて くれた せいです。~みなさんが おしえて くれた せいです。~It’s everyone’s fault for teaching me.
C|相手は山をも動かす巨人だ。一瞬の油断が命取りになる。~あいてはやまをもうごかすきょじんだ。いっしゅんのゆだんがいのちとりになる。~He’s a giant who moves mountains. One careless moment could be fatal.|肝に銘じます。いつでも出発できます。~きもにめいじます。いつでもしゅっぱつできます。~I’ll take it to heart. I’m ready to go at any time.|肝を冷やします。いつまでも出発できません。~きもをひやします。いつまでもしゅっぱつできません。~I’m scared stiff. I can never leave.
C|見事だ。巨人も満足げに笑っているぞ。~みごとだ。きょじんもまんぞくげにわらっているぞ。~Splendid. Even the giant is smiling, well pleased.|日頃の鍛錬の賜物です。~ひごろのたんれんのたまものです。~It’s the fruit of daily training.|日頃の怠慢の賜物です。~ひごろのたいまんのたまものです。~It’s the fruit of daily laziness.
D|なげろ！~なげろ！~Throw!|かぎを なげる~かぎを なげる~throw the hook
D|のぼれ！~のぼれ！~Climb!|うえに いく~うえに いく~go up
D|つかめ！~つかめ！~Grab hold!|しっかり もつ~しっかり もつ~hold on tight
D|とべ！~とべ！~Jump!|そらに ジャンプする~そらに ジャンプする~jump into the air
D|とまれ！~とまれ！~Stop!|うごかない~うごかない~don’t move
D|まがれ！~まがれ！~Turn!|むきを かえる~むきを かえる~change direction
D|ふせろ！~ふせろ！~Get down!|からだを ひくく する~からだを ひくく する~make yourself low
#manhole||マンホールカード|マンホールカード|Manhole cards|Ask for the free card that goes with a town’s painted manhole cover|T manhole T|0
A|こんにちは。 なにか？~こんにちは。 なにか？~Hello. Can I help you?|マンホールカードを ください。~マンホールカードを ください。~A manhole card, please.|マンホールに はいりたいです。~マンホールに はいりたいです。~I want to go into the manhole.
A|おひとりさま 一まいです。~おひとりさま いちまいです。~One per person.|ありがとう ございます！~ありがとう ございます！~Thank you!|百まい たべます。~ひゃくまい たべます。~I’ll eat a hundred.
B|カードは 無料で お配りして います。~カードは むりょうで おくばりして います。~We give the cards out free.|写真を 見せなくても もらえますか。~しゃしんを みせなくても もらえますか。~Can I have one without showing a photo?|無料は いくらですか。~むりょうは いくらですか。~How much is free?
B|このふたは、 町の 名物が 描かれて いるんです。~このふたは、 まちの めいぶつが えがかれて いるんです。~This cover shows what our town is famous for.|町ごとに 違うなんて、 面白いですね。~まちごとに ちがうなんて、 おもしろいですね。~How interesting that every town’s is different.|ふたりは 有名ですか。~ふたりは ゆうめいですか。~Are the two of them famous?
C|配布は先着順となっておりますので、ご了承ください。~はいふはせんちゃくじゅんとなっておりますので、ごりょうしょうください。~They are given out first come, first served. Thank you for understanding.|まだ在庫は残っておりますか。~まだざいこはのこっておりますか。~Are there any left?|先着の方はもう帰りました。~せんちゃくのかたはもうかえりました。~The first arrival has already gone home.
C|下水道への理解を深めていただくのが狙いでして。~げすいどうへのりかいをふかめていただくのがねらいでして。~The aim is to help people understand the sewers better.|足元にも文化があるのですね。~あしもとにもぶんかがあるのですね。~So there’s culture even under our feet.|下水道はもう十分深いです。~げすいどうはもうじゅうぶんふかいです。~The sewers are deep enough already.
`;
  const cell = q => { const [jp, kana, en] = q.split('~'); return { jp, kana, en, es: en } }, LIFE = []; for (const l of TEXT.trim().split('\n')) { if (l[0] === '#') { const [id, room, jp, kana, en, about, run, tier] = l.slice(1).split('|'); LIFE.push({ id, room, jp, kana, en, about, run: run.split(' '), tier: +tier, A: [], B: [], C: [], D: [] }); continue } const [k, ...x] = l.split('|'), s = LIFE.at(-1); k === 'D' ? s.D.push(x.map(cell)) : s[k].push({ line: cell(x[0]), good: cell(x[1]), bad: cell(x[2]) }) }
  const level = tier => tier < 2 ? 'A' : tier < 5 ? 'B' : 'C';
  // the talk of a place at a level; a place written only for the last road keeps its own
  const talk = (s, tier) => { const k = level(tier); return s[k].length ? s[k] : s.C.length ? s.C : s.A };
  // a place to stop at on the way: every few stops there is something to do
  const CHEF = [15, 36, 75, 156, 268], GIANT = [20, 48, 78, 140, 240], at = (s, tier) => { if (GIANT.includes(s)) return LIFE.find(x => x.id === 'kyojin'); if (CHEF.includes(s)) return LIFE.find(x => x.id === 'ryori'); if (s % 3 !== 2) return null; const l = LIFE.filter(x => x.tier <= tier && !/ryori|kyojin/.test(x.id)); return l[Math.floor(s / 3) * 5 % l.length] };

  // ---------- numbers as they're read
  const D1 = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'], H = ['', 'ひゃく', 'にひゃく', 'さんびゃく', 'よんひゃく', 'ごひゃく', 'ろっぴゃく', 'ななひゃく', 'はっぴゃく', 'きゅうひゃく'], S = ['', 'せん', 'にせん', 'さんぜん', 'よんせん', 'ごせん', 'ろくせん', 'ななせん', 'はっせん', 'きゅうせん'];
  const small = n => S[Math.floor(n / 1000)] + H[Math.floor(n / 100) % 10] + (n % 100 >= 10 ? (Math.floor(n / 10) % 10 > 1 ? D1[Math.floor(n / 10) % 10] : '') + 'じゅう' : '') + D1[n % 10], yomi = n => (n >= 10000 ? small(Math.floor(n / 10000)) + 'まん' : '') + small(n % 10000), yen = n => (yomi(n) + 'えん').replace('よんえん', 'よえん');
  // counting things: [reading for 1, 2, 3…]
  const COUNT = { 'つ': ['', 'ひとつ', 'ふたつ', 'みっつ', 'よっつ', 'いつつ'], '本': ['', 'いっぽん', 'にほん', 'さんぼん', 'よんほん', 'ごほん'], '個': ['', 'いっこ', 'にこ', 'さんこ', 'よんこ', 'ごこ'], '枚': ['', 'いちまい', 'にまい', 'さんまい', 'よんまい', 'ごまい'], '袋': ['', 'ひとふくろ', 'ふたふくろ', 'みふくろ', 'よんふくろ', 'ごふくろ'], '丁': ['', 'いっちょう', 'にちょう', 'さんちょう', 'よんちょう', 'ごちょう'], '束': ['', 'ひとたば', 'ふたたば', 'みたば', 'よんたば', 'ごたば'] }, KN = ['', '一', '二', '三', '四', '五'];
  // the shelves: picture, word, reading, English, counter, price
  const GOODS = `🍎 りんご りんご apples つ 120|🍌 バナナ バナナ bananas 本 40|🥕 にんじん にんじん carrots 本 60|🥚 卵 たまご eggs 個 30|🍞 食パン しょくパン bread 袋 180|🧃 お茶 おちゃ tea 本 110|🍙 おにぎり おにぎり plum\u00a0rice\u00a0balls 個 130|🧅 玉ねぎ たまねぎ onions 個 50|🍅 トマト トマト tomatoes 個 90|🥬 白菜 はくさい Chinese\u00a0cabbage 個 240|🫘 豆腐 とうふ tofu 丁 80|🍋 レモン レモン lemons 個 100|🍇 ぶどう ぶどう grapes つ 380|🥒 きゅうり きゅうり cucumbers 本 45|🍠 さつまいも さつまいも sweet\u00a0potatoes 本 150|🌿 ほうれん草 ほうれんそう spinach 束 160`.split('|').map(x => { const [pic, jp, kana, en, c, price] = x.split(' '); return { pic, jp, kana, en: en.replace(/\u00a0/g, ' '), c, price: +price } });
  const wants = (tier, rnd = Math.random) => { const l = [...GOODS].map(g => [rnd(), g]).sort((a, b) => a[0] - b[0]).map(x => x[1]), n = tier < 2 ? 2 : tier < 5 ? 3 : 4; return { shelf: l.slice(0, 8), list: l.slice(0, n).map(g => { const k = 1 + Math.floor(rnd() * (tier < 2 ? 3 : 4)); return { g, n: k, jp: `${g.jp}を${g.c === 'つ' && tier < 2 ? '' : ''}${KN[k]}${g.c}`, kana: `${g.kana}を${COUNT[g.c][k]}`, en: `${k} × ${g.en}` } }) } };
  const total = list => list.reduce((s, x) => s + x.g.price * x.n, 0);

  // ---------- a map of streets: a walk from the bottom, told in Japanese
  const TURN = { A: { go: n => [`まっすぐ いって、`, `まっすぐ いって、`, 'Go straight,'], r: n => [`${n}つめの かどを みぎに まがって ください。`, `${COUNT['つ'][n]}めの かどを みぎに まがって ください。`, `turn right at the ${ORD[n]} corner.`], l: n => [`${n}つめの かどを ひだりに まがって ください。`, `${COUNT['つ'][n]}めの かどを ひだりに まがって ください。`, `turn left at the ${ORD[n]} corner.`], end: d => [`${d.jp}は ${d.side === 'r' ? 'みぎ' : 'ひだり'}に あります。`, `${d.kana}は ${d.side === 'r' ? 'みぎ' : 'ひだり'}に あります。`, `The ${d.en} is on your ${d.side === 'r' ? 'right' : 'left'}.`] }, B: { go: () => ['この道をまっすぐ進んで、', 'このみちをまっすぐすすんで、', 'Go straight along this road,'], r: n => [`${KN[n]}つ目の信号を右に曲がってください。`, `${COUNT['つ'][n]}めのしんごうをみぎにまがってください。`, `and turn right at the ${ORD[n]} lights.`], l: n => [`${KN[n]}つ目の信号を左に曲がってください。`, `${COUNT['つ'][n]}めのしんごうをひだりにまがってください。`, `and turn left at the ${ORD[n]} lights.`], end: d => [`少し歩くと、${d.side === 'r' ? '右側' : '左側'}に${d.jp}が見えます。`, `すこしあるくと、${d.side === 'r' ? 'みぎがわ' : 'ひだりがわ'}に${d.kana}がみえます。`, `Walk a little and you’ll see the ${d.en} on the ${d.side === 'r' ? 'right' : 'left'}.`] }, C: { go: () => ['この通りを道なりに進み、', 'このとおりをみちなりにすすみ、', 'Follow this street,'], r: n => [`${KN[n]}つ目の交差点を右折してください。`, `${COUNT['つ'][n]}めのこうさてんをうせつしてください。`, `and turn right at the ${ORD[n]} junction.`], l: n => [`${KN[n]}つ目の交差点を左折してください。`, `${COUNT['つ'][n]}めのこうさてんをさせつしてください。`, `and turn left at the ${ORD[n]} junction.`], end: d => [`突き当たりの手前、${d.side === 'r' ? '右手' : '左手'}に${d.jp}がございます。`, `つきあたりのてまえ、${d.side === 'r' ? 'みぎて' : 'ひだりて'}に${d.kana}がございます。`, `Just before the end, the ${d.en} is on your ${d.side === 'r' ? 'right' : 'left'}.`] } }, ORD = ['', 'first', 'second', 'third'];
  const PLACES = [['🚉', '駅', 'えき', 'station'], ['🏦', '銀行', 'ぎんこう', 'bank'], ['🏥', '病院', 'びょういん', 'hospital'], ['🏫', '学校', 'がっこう', 'school'], ['📮', '郵便局', 'ゆうびんきょく', 'post office'], ['🏪', 'コンビニ', 'コンビニ', 'convenience store'], ['🌳', '公園', 'こうえん', 'park'], ['🍜', '食堂', 'しょくどう', 'diner']].map(([pic, jp, kana, en]) => ({ pic, jp, kana, en }));
  // four streets each way. He starts at the bottom, turns once at the n-th corner, and the place is beside that street
  function route(tier, rnd = Math.random) { const L = TURN[level(tier)], n = 1 + Math.floor(rnd() * 3), col = 1 + Math.floor(rnd() * 2), way = rnd() < .5 ? 'r' : 'l', side = rnd() < .5 ? 'r' : 'l', p = { ...PLACES[Math.floor(rnd() * PLACES.length)], side }, row = n - 1, bx = way === 'r' ? col : col - 1, up = way === 'r' ? side === 'l' : side === 'r', by = up ? row + 1 : row; const join = (...l) => ({ jp: l.map(x => x[0]).join(' '), kana: l.map(x => x[1]).join(' '), en: l.map(x => x[2]).join(' '), es: l.map(x => x[2]).join(' ') }); return { col, n, way, side, place: p, goal: [bx, by], text: join(L.go(n), L[way](n), L.end(p)) } }

  // ---------- old and new challengers of the road are kept with the fights
  const api = { LIFE, CHEF, GIANT, byId: Object.fromEntries(LIFE.map(x => [x.id, x])), level, talk, at, yomi, yen, COUNT, KN, GOODS, wants, total, route, PLACES }; root.Life = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
