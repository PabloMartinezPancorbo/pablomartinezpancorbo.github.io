// What the fox says when you stay away. Each pool belongs to a moment: the evening before a run breaks, the last call, and then one day after another.
// Japanese~reading~English, with the same spaces in both. {n}: days in a row, {yen}: what today would pay.
const cells = t => t.trim().split('\n').map(l => { const [jp, kana, en] = l.split('~'); return { jp, kana, en } });
export const SAYS = {
eve: cells(`きょうの 日本語、 まだですよ。~きょうの にほんご、 まだですよ。~Today’s Japanese is still waiting.
カードが 一まい、 さびしそうです。~カードが いちまい、 さびしそうです。~One little card looks lonely.
五分だけ。 五分だけで いいですから。~ごふんだけ。 ごふんだけで いいですから。~Five minutes. Just five, I promise.
お茶を いれました。 もう 冷めました。~おちゃを いれました。 もう さめました。~I made you tea. It’s cold now.
道の 上で 待って います。 足が いたいです。~みちの うえで まって います。 あしが いたいです。~I’m waiting on the road. My feet hurt.
きのうの あなたは すてきでした。 きょうは？~きのうの あなたは すてきでした。 きょうは？~You were wonderful yesterday. And today?
電話は 見て いるのに、 わたしは 見て くれません。~でんわは みて いるのに、 わたしは みて くれません。~You look at your phone, but never at me.
鬼が 「もう 来ない」と 笑って います。~おにが 「もう こない」と わらって います。~The demon is laughing. He says you won’t come.
ひらがなが あなたの 名前を 呼んで います。~ひらがなが あなたの なまえを よんで います。~The hiragana are calling your name.
{yen}、 いりませんか。 そうですか。~{yen}、 いりませんか。 そうですか。~{yen} for you today. No? I see.
{n}日 つづいたのに、 きょうで おわりですか。~{n}にち つづいたのに、 きょうで おわりですか。~{n} days in a row, and it ends today?
刀が さびて きました。~かたなが さびて きました。~Your sword is starting to rust.
団子を 半分 残して おきました。 早く。~だんごを はんぶん のこして おきました。 はやく。~I saved you half the dumplings. Hurry.
忙しいんですね。 わかります。 少しだけ、 わかります。~いそがしいんですね。 わかります。 すこしだけ、 わかります。~You’re busy. I understand. A little.
カエルまで あなたの 話を して います。~カエルまで あなたの はなしを して います。~Even the frogs are talking about you.
きつねは 忘れません。 ただの 話です。~きつねは わすれません。 ただの はなしです。~Foxes never forget. Just a fact.
漢字を 一つ 覚える 間に、 お湯が わきます。~かんじを ひとつ おぼえる あいだに、 おゆが わきます。~You could learn a kanji while the kettle boils.
今夜の 月は きれいです。 日本語で 言えますか。~こんやの つきは きれいです。 にほんごで いえますか。~The moon is lovely tonight. Can you say it in Japanese?
宿の 人が 部屋を しめると 言って います。~やどの ひとが へやを しめると いって います。~The innkeeper says he’s closing your room.
一回だけ 復習しましょう。 誰にも 言いません。~いっかいだけ ふくしゅうしましょう。 だれにも いいません。~Just one review. I won’t tell anyone.
あなたの 席、 まだ 温かいです。 たぶん。~あなたの せき、 まだ あたたかいです。 たぶん。~Your seat is still warm. Probably.
寝る 前に、 ちょっと だけ。~ねる まえに、 ちょっと だけ。~Just a little, before bed.
富士山は 待てます。 わたしは 待てません。~ふじさんは まてます。 わたしは まてません。~Mount Fuji can wait. I can’t.
きょう 覚えた 言葉は、 ゼロです。~きょう おぼえた ことばは、 ゼロです。~Words learned today: zero.
面が 少し 傾きました。 心も です。~めんが すこし かたむきました。 こころも です。~My mask has slipped a little. So has my heart.
夕飯は 何でしたか。 日本語で 教えて ください。~ゆうはんは なんでしたか。 にほんごで おしえて ください。~What did you have for dinner? Tell me in Japanese.
「あとで」は、 いつですか。~「あとで」は、 いつですか。~When exactly is “later”?
助詞の 「を」が 泣いて います。~じょしの 「を」が ないて います。~The particle を is crying.
あなたなら できます。 だから 言って いるんです。~あなたなら できます。 だから いって いるんです。~You can do it. That’s why I keep asking.
待つのは 得意です。 うそです。~まつのは とくいです。 うそです。~I’m good at waiting. That’s a lie.`),
last: cells(`最後の 電車が 出ます。 乗りませんか。~さいごの でんしゃが でます。 のりませんか。~The last train is leaving. Are you getting on?
{n}日の 火が 消えそうです。~{n}にちの ひが きえそうです。~The flame of {n} days is about to go out.
あと 少しで 日が 変わります。 本当に 少しです。~あと すこしで ひが かわります。 ほんとうに すこしです。~The day is almost over. I mean almost.
カード 一まいで {n}日を 守れます。~カード いちまいで {n}にちを まもれます。~One card would save all {n} days.
提灯の 油が もう ありません。~ちょうちんの あぶらが もう ありません。~The lantern is out of oil.
今なら まだ 間に合います。 走って！~いまなら まだ まにあいます。 はしって！~You can still make it. Run!
わたしは 起きて います。 ずっと 起きて います。~わたしは おきて います。 ずっと おきて います。~I’m still awake. I’ll be awake all night.
{n}日 いっしょに 歩きましたね。 楽しかったです。~{n}にち いっしょに あるきましたね。 たのしかったです。~We walked {n} days together. It was nice while it lasted.
門番が 門を 閉めはじめました。~もんばんが もんを しめはじめました。~The guard has started closing the gate.
朝の 四時まで 待ちます。 待たせますか。~あさの よじまで まちます。 またせますか。~I’ll wait until four in the morning. Will you make me?`),
d1: cells(`きのう、 来ませんでしたね。~きのう、 きませんでしたね。~You didn’t come yesterday.
気に して いません。 少しも。 本当に。~きに して いません。 すこしも。 ほんとうに。~I’m not upset. Not at all. Really.
{n}日の 道が、 ゼロに 戻りました。~{n}にちの みちが、 ゼロに もどりました。~Our {n}-day road is back to zero.
おべんとうを 二つ 作って しまいました。~おべんとうを ふたつ つくって しまいました。~I made two lunches by mistake.
理由は 聞きません。 言っても いいですよ。~りゆうは ききません。 いっても いいですよ。~I won’t ask why. You may tell me, though.
だれかと 会って いたんですか。 フランス語ですか。~だれかと あって いたんですか。 フランスごですか。~Were you seeing someone else? Was it French?`),
d2: cells(`二日も 声を 聞いて いません。~ふつかも こえを きいて いません。~Two days without hearing your voice.
ハンカチが もう ぬれて います。~ハンカチが もう ぬれて います。~My handkerchief is already soaked.
雨です。 いいえ、 わたしの 涙でした。~あめです。 いいえ、 わたしの なみだでした。~It’s raining. No, wait. Those are my tears.
あなたの 写真に 話しかけて います。~あなたの しゃしんに はなしかけて います。~I’ve been talking to your picture.
川の 水が ふえました。 わたしの せいです。~かわの みずが ふえました。 わたしの せいです。~The river has risen. That was me.
カードが 一まいずつ、 色を なくして います。~カードが いちまいずつ、 いろを なくして います。~One by one, the cards are losing their colour.`),
d3: cells(`ピシッ。 今の は 心の 音です。~ピシッ。 いまの は こころの おとです。~Crack. That was my heart.
面に ひびが 入りました。 直せるのは あなただけです。~めんに ひびが はいりました。 なおせるのは あなただけです。~My mask has cracked. Only you can mend it.
三日坊主と いう 言葉を 知って いますか。~みっかぼうずと いう ことばを しって いますか。~Do you know the word “three-day monk”? It means a quitter.
金で 直しても、 傷は 残ります。~きんで なおしても、 きずは のこります。~Even mended with gold, a crack is a crack.
大丈夫です。 半分は まだ 笑って います。~だいじょうぶです。 はんぶんは まだ わらって います。~I’m fine. Half of me is still smiling.`),
d4: cells(`もう いいです。 怒りました。~もう いいです。 おこりました。~That’s it. Now I’m angry.
鬼が わたしに 道を ゆずりました。~おにが わたしに みちを ゆずりました。~The demon stepped aside when he saw my face.
あなたの 弁当、 食べました。 二つとも。~あなたの べんとう、 たべました。 ふたつとも。~I ate your lunch. Both of them.
怒って いません。 と 言ったのは うそです。~おこって いません。 と いったのは うそです。~I said I wasn’t angry. I lied.
漢字たちが 列を 作って、 あなたの 家へ 向かいました。~かんじたちが れつを つくって、 あなたの いえへ むかいました。~The kanji have formed a line and are marching to your house.
刀を 研いで います。 なんとなく です。~かたなを といで います。 なんとなく です。~I’m sharpening the sword. No particular reason.`),
d7: cells(`一週間です。 くもが 巣を 作りました。~いっしゅうかんです。 くもが すを つくりました。~One week. A spider has moved in.
くもの 名前は 田中さんです。 いい 人です。~くもの なまえは たなかさんです。 いい ひとです。~The spider is called Mr Tanaka. He’s nice. He visits.
ほこりで 字が 書けます。 「寂しい」と 書きました。~ほこりで じが かけます。 「さびしい」と かきました。~I can write in the dust. I wrote “lonely”.
道に 草が 生えて、 もう 道では ありません。~みちに くさが はえて、 もう みちでは ありません。~Grass has grown over the road. It’s hardly a road now.
動かないで いたら、 地蔵と まちがえられました。~うごかないで いたら、 じぞうと まちがえられました。~I stood so still that someone left me an offering.`),
d10: cells(`雪が 降って きました。 まだ ここに います。~ゆきが ふって きました。 まだ ここに います。~It has started to snow. I’m still here.
寒いです。 とくに 心が。~さむいです。 とくに こころが。~I’m cold. My heart most of all.
耳が 凍りました。 あなたの 足音が 聞こえません。~みみが こおりました。 あなたの あしおとが きこえません。~My ears have frozen. I can’t hear your footsteps.
雪だるまが わたしの 新しい 友だちです。~ゆきだるまが わたしの あたらしい ともだちです。~The snowman is my new friend. He listens.`),
d14: cells(`二週間 たって、 体が 透けて きました。~にしゅうかん たって、 からだが すけて きました。~Two weeks. You can see right through me now.
うらめしや。 復習は まだですか。~うらめしや。 ふくしゅうは まだですか。~Woooo. Have you done your reviews?
壁を 通り抜けられます。 あなたには 会えません。~かべを とおりぬけられます。 あなたには あえません。~I can walk through walls now. I still can’t reach you.
夜中の 物音は、 わたしです。 すみません。~よなかの ものおとは、 わたしです。 すみません。~That noise at night? That’s me. Sorry.`),
d21: cells(`探さないで ください。 いいえ、 やっぱり 探して ください。~さがさないで ください。 いいえ、 やっぱり さがして ください。~Don’t look for me. Actually, do look for me.
旅に 出ます。 一人で。 あなたの 旅でしたけど。~たびに でます。 ひとりで。 あなたの たびでしたけど。~I’m setting off alone. On your journey, by the way.
この 場所に きつねが いました。~この ばしょに きつねが いました。~A fox used to live here.
もう 知らせは 送りません。 これは 最後の 前の 一つです。~もう しらせは おくりません。 これは さいごの まえの ひとつです。~I’ll stop writing. This is the one before the last one.
おかえりと 言う 練習を して います。~おかえりと いう れんしゅうを して います。~I’m practising how to say “welcome back”.`),
back: cells(`おかえりなさい！ 待って いませんでした。 少し 待ちました。~おかえりなさい！ まって いませんでした。 すこし まちました。~Welcome back! I wasn’t waiting. I waited a little.
泣いて いません。 目に 桜が 入りました。~ないて いません。 めに さくらが はいりました。~I’m not crying. There’s a blossom in my eye.
おかえり。 田中さん、 紹介します。~おかえり。 たなかさん、 しょうかいします。~Welcome back. Mr Tanaka, this is the one I told you about.
もう 離しません。 冗談です。 たぶん。~もう はなしません。 じょうだんです。 たぶん。~I’m never letting go again. Just joking. Probably.
やっぱり 来ましたね。 信じて いました。~やっぱり きましたね。 しんじて いました。~I knew you’d come. I always believed.`)
};
export const fillIn = (x, { n = 0, yen = '' } = {}) => ({ jp: x.jp.replaceAll('{n}', n).replaceAll('{yen}', yen), kana: x.kana.replaceAll('{n}', n).replaceAll('{yen}', yen), en: x.en.replaceAll('{n}', n).replaceAll('{yen}', yen) });
