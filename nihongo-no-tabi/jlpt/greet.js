// What a passer-by says when tapped: chosen by the reader's level, the hour and the weather, who it is, and what they carry.
// level|when|Japanese~reading~English~Spanish. Level 0 is N5, 1 N4, 2 N3, 3 N2 and N1. when: a light, a thing they carry, or kid, old, any
const TEXT = `
0|dawn|おはようございます！~おはよう ございます！~Good morning!~¡Buenos días!
0|dawn|おはようございます。 いい 朝ですね。~おはよう ございます。 いい あさですね。~Good morning. A lovely morning, isn’t it?~Buenos días. Qué buena mañana, ¿verdad?
0|day|こんにちは。 いい 天気ですね。~こんにちは。 いい てんきですね。~Hello. Nice weather, isn’t it?~Hola. Qué buen tiempo, ¿verdad?
0|day|こんにちは。 どこへ 行きますか。~こんにちは。 どこへ いきますか。~Hello. Where are you going?~Hola. ¿Adónde va?
0|dusk|こんばんは。 空が きれいですね。~こんばんは。 そらが きれいですね。~Good evening. The sky is beautiful, isn’t it?~Buenas tardes. Qué bonito está el cielo, ¿verdad?
0|night|こんばんは。 今日は 月が きれいです。~こんばんは。 きょうは つきが きれいです。~Good evening. The moon is beautiful today.~Buenas noches. Hoy la luna está preciosa.
0|night|こんばんは。 夜は 静かですね。~こんばんは。 よるは しずかですね。~Good evening. It’s quiet at night, isn’t it?~Buenas noches. Qué tranquila es la noche, ¿verdad?
0|rain|雨ですね。 傘は ありますか。~あめですね。 かさは ありますか。~It’s raining. Do you have an umbrella?~Está lloviendo. ¿Tiene paraguas?
0|snow|寒いですね。 雪です！~さむいですね。 ゆきです！~It’s cold, isn’t it? It’s snowing!~Qué frío, ¿verdad? ¡Está nevando!
0|any|はじめまして。 どうぞ よろしく。~はじめまして。 どうぞ よろしく。~Nice to meet you.~Encantado de conocerle.
0|any|私は この 町が 好きです。~わたしは この まちが すきです。~I like this town.~Me gusta este pueblo.
0|kid|こんにちは！ 一緒に 遊ぶ？~こんにちは！ いっしょに あそぶ？~Hello! Want to play with me?~¡Hola! ¿Jugamos?
0|kid|今日は 学校が 休みです。~きょうは がっこうが やすみです。~There’s no school today.~Hoy no hay colegio.
0|kid|うちの 犬は 白いです。~うちの いぬは しろいです。~Our dog is white.~Nuestro perro es blanco.
0|old|元気ですか。 私は 元気ですよ。~げんきですか。 わたしは げんきですよ。~How are you? I’m well.~¿Cómo está? Yo estoy bien.
0|old|お茶は 好きですか。~おちゃは すきですか。~Do you like tea?~¿Le gusta el té?
0|coffee|コーヒーを 飲みますか。~コーヒーを のみますか。~Would you like some coffee?~¿Quiere café?
0|camera|写真が 好きです。~しゃしんが すきです。~I like photos.~Me gustan las fotos.
0|phone|すみません、 今 何時ですか。~すみません、 いま なんじですか。~Excuse me, what time is it now?~Perdone, ¿qué hora es?
0|bag|今日は 買い物を しました。~きょうは かいものを しました。~I went shopping today.~Hoy he ido de compras.
1|dawn|朝の 空気は 気持ちが いいですね。~あさの くうきは きもちが いいですね。~The morning air feels good, doesn’t it?~Qué bien sienta el aire de la mañana, ¿verdad?
1|day|散歩を して いる ところです。~さんぽを して いる ところです。~I’m just out for a walk.~Estoy dando un paseo.
1|day|この 道を まっすぐ 行くと、 橋が あります。~この みちを まっすぐ いく と、 はしが あります。~If you go straight along this road, there’s a bridge.~Si sigue recto por este camino, hay un puente.
1|dusk|もうすぐ 暗く なりますから、 気を つけて ください。~もうすぐ くらく なります から、 きを つけて ください。~It’ll be dark soon, so please take care.~Pronto oscurecerá, así que tenga cuidado.
1|night|こんな 時間に 一人で 歩いて いるんですか。~こんな じかんに ひとり で あるいて いるんですか。~Are you walking alone at this hour?~¿Camina solo a estas horas?
1|rain|雨が やむまで、 ここで 待った ほうが いいですよ。~あめが やむ まで、 ここ で まった ほうが いいですよ。~You’d better wait here until the rain stops.~Es mejor que espere aquí hasta que pare de llover.
1|snow|道が すべりやすいので、 ゆっくり 歩いて ください。~みちが すべりやすい ので、 ゆっくり あるいて ください。~The road is slippery, so please walk slowly.~El camino resbala, así que camine despacio.
1|any|どこかで 会った ことが ありますか。~どこか で あった ことが ありますか。~Have we met somewhere before?~¿Nos hemos visto antes?
1|any|日本語が 上手に なりましたね。~にほんごが じょうずに なりました ね。~Your Japanese has got better.~Su japonés ha mejorado.
1|kid|大きく なったら、 侍に なりたい！~おおきく なったら、 さむらいに なりたい！~When I grow up, I want to be a samurai!~¡De mayor quiero ser samurái!
1|kid|鬼を 見た ことが ある？~おにを みた ことが ある？~Have you ever seen a demon?~¿Has visto un demonio alguna vez?
1|old|若い ときは、 よく この 道を 歩きました。~わかい ときは、 よく この みちを あるきました。~When I was young, I often walked this road.~De joven caminaba mucho por aquí.
1|tsue|この つえが ないと、 歩けません。~この つえが ない と、 あるけません。~I can’t walk without this stick.~Sin este bastón no puedo andar.
1|bundle|これは 友達に あげる プレゼントです。~これは ともだちに あげる プレゼントです。~This is a present for a friend.~Es un regalo para un amigo.
1|chochin|暗いですから、 明かりを 持って きました。~くらい です から、 あかりを もって きました。~It’s dark, so I brought a light.~Está oscuro, así que he traído una luz.
1|kago|朝、 畑で とった 野菜です。~あさ、 はたけ で とった やさいです。~These are vegetables I picked in the field this morning.~Son verduras que he cogido esta mañana en el huerto.
1|camera|すみません、 写真を とって もらえませんか。~すみません、 しゃしんを とって もらえませんか。~Excuse me, could you take a photo for me?~Perdone, ¿podría hacerme una foto?
1|phone|友達が まだ 来ないんです。~ともだちが まだ こない んです。~My friend still isn’t here.~Mi amigo todavía no llega.
1|rucksack|これから 山に 登る つもりです。~これから やまに のぼる つもりです。~I’m planning to climb the mountain now.~Ahora pienso subir a la montaña.
1|coffee|毎朝 この 店の コーヒーを 飲んで います。~まいあさ この みせの コーヒーを のんで います。~I drink this shop’s coffee every morning.~Todas las mañanas tomo el café de esta tienda.
2|dawn|早起きは 三文の 徳と 言いますからね。~はやおきは さんもんの とく と いいます からね。~The early bird catches the worm, as they say.~A quien madruga, Dios le ayuda.
2|day|せっかく 晴れたんだから、 出かけない わけには いきませんよ。~せっかく はれた んだから、 でかけない わけ には いきません よ。~It’s finally sunny, so I can’t just stay in.~Ya que por fin hace sol, no puedo quedarme en casa.
2|dusk|日が 沈む 前に、 宿に 着くと いいですね。~ひが しずむ まえに、 やどに つく と いいですね。~I hope you reach your inn before the sun sets.~Ojalá llegue a la posada antes de que se ponga el sol.
2|night|遅く なって しまったので、 急いで 帰る ところです。~おそく なって しまった ので、 いそいで かえる ところです。~It got late, so I’m hurrying home.~Se me ha hecho tarde y vuelvo a casa con prisa.
2|rain|天気予報では 晴れの はずだったのに。~てんきよほう では はれの はず だった のに。~The forecast said it was supposed to be sunny…~Pues el pronóstico decía que haría sol…
2|snow|この 調子だと、 明日までに かなり 積もりそうです。~この ちょうし だと、 あした までに かなり つもりそう です。~At this rate, it looks like it’ll pile up a lot by tomorrow.~A este ritmo, mañana habrá mucha nieve.
2|any|旅の 途中ですか。 くれぐれも お気を つけて。~たびの とちゅうですか。 くれぐれ も おきを つけて。~Are you on a journey? Do take care.~¿Está de viaje? Cuídese mucho.
2|any|この 辺りは、 初めてだと 迷いやすいんですよ。~この あたりは、 はじめて だと まよいやすいんですよ。~It’s easy to get lost around here if it’s your first time.~Por aquí es fácil perderse la primera vez.
2|kid|お母さんに 内緒で 来ちゃった。~おかあさんに ないしょ で きちゃった。~I came without telling Mum.~He venido sin decírselo a mamá.
2|kid|宿題なら、 もう 終わったよ。 たぶん。~しゅくだい なら、 もう おわった よ。 たぶん。~Homework? I’ve already finished it. Probably.~¿Los deberes? Ya los he acabado. Creo.
2|old|年を とるに つれて、 朝が 早く なりましてね。~としを とるに つれて、 あさが はやく なりまして ね。~The older I get, the earlier I wake up.~Cuanto más mayor me hago, más temprano me despierto.
2|tsue|歩けば 歩くほど、 元気に なるんですよ。~あるけば あるく ほど、 げんきに なるんですよ。~The more I walk, the better I feel.~Cuanto más camino, mejor me siento.
2|bag|安かったから、 つい 買いすぎて しまいました。~やすかった から、 つい かいすぎて しまいました。~It was cheap, so I ended up buying too much.~Como estaba barato, he acabado comprando demasiado.
2|phone|地図を 見ながら 歩いて いるのに、 迷って しまいました。~ちずを みながら あるいて いる のに、 まよって しまいました。~I’m walking with the map in front of me, and I still got lost.~Voy mirando el mapa y aun así me he perdido.
2|camera|山と 雲が 重なる 瞬間を 待って いるんです。~やま と くもが かさなる しゅんかんを まって いるんです。~I’m waiting for the moment when the mountain and the clouds overlap.~Espero el momento en que se junten la montaña y las nubes.
2|coffee|コーヒーが ないと、 仕事に ならないんです。~コーヒーが ない と、 しごとに ならない んです。~Without coffee, I can’t get any work done.~Sin café no hay quien trabaje.
2|ring|この 光は、 歩く 力で 発電して いるんです。~この ひかりは、 あるく ちから で はつでんして いるんです。~This light makes its power from my walking.~Esta luz genera su energía cuando camino.
3|dawn|夜明けの 静けさには、 心が 洗われる 思いが します。~よあけの しずけさ には、 こころが あらわれる おもいが します。~The quiet of daybreak seems to cleanse the heart.~La calma del amanecer parece limpiar el corazón.
3|day|これほどの 晴天に 恵まれるとは、 思いも よりませんでした。~これほどの せいてんに めぐまれる とは、 おもい も よりませんでした。~I never imagined we’d be blessed with such fine weather.~Nunca imaginé que tendríamos un día tan espléndido.
3|dusk|夕焼けを 眺めて いると、 時の たつのを 忘れて しまいます。~ゆうやけを ながめて いる と、 ときの たつ の を わすれて しまいます。~When I gaze at the sunset, I lose track of time.~Cuando contemplo el atardecer, pierdo la noción del tiempo.
3|night|夜も 更けて まいりましたので、 そろそろ 失礼いたします。~よる も ふけて まいりました ので、 そろそろ しつれい いたします。~It has grown late, so I shall be on my way.~Se ha hecho tarde, así que me despido.
3|rain|雨に 煙る 街並みも、 趣が あって よい ものです。~あめに けむる まちなみ も、 おもむきが あって よい ものです。~A street veiled in rain has a charm of its own.~Las calles veladas por la lluvia también tienen su encanto.
3|snow|雪が 降り積もる 音さえ、 聞こえて きそうな 夜明けですね。~ゆきが ふりつもる おと さえ、 きこえて きそうな よあけですね。~So quiet that you could almost hear the snow settling.~Tan silencioso que casi se oye caer la nieve.
3|any|袖振り合うも 多生の 縁と 申します。~そでふりあう も たしょうの えん と もうします。~Even a chance meeting, they say, is destined from a past life.~Dicen que hasta un encuentro casual viene escrito de otra vida.
3|any|急がば 回れ。 旅も 学びも、 同じ ことです。~いそがば まわれ。 たび も まなび も、 おなじ ことです。~More haste, less speed. It’s the same for journeys and for learning.~Vísteme despacio, que tengo prisa. Viajar y aprender son lo mismo.
3|kid|子供だからと いって、 甘く 見ないでよね。~こども だから と いって、 あまく みないで よね。~Don’t underestimate me just because I’m a kid.~No me subestimes solo porque sea pequeño.
3|old|長生きは する ものですな。 毎日が 発見ですよ。~ながいきは する もの ですな。 まいにちが はっけんですよ。~It’s worth living long. Every day is a discovery.~Vale la pena vivir muchos años. Cada día es un descubrimiento.
3|tsue|転ばぬ 先の つえとは、 よく 言った ものです。~ころばぬ さきの つえ とは、 よく いった ものです。~“A stick before you stumble”: how true that saying is.~«El bastón, antes de caer»: qué razón tiene el dicho.
3|bag|衝動買いは 控えようと、 誓った ばかりなのですが。~しょうどうがいは ひかえよう と、 ちかった ばかり なのですが。~And I’d only just sworn to give up impulse buying.~Y eso que acababa de jurar que no compraría más por impulso.
3|phone|便利に なった 反面、 目を 合わせる ことが 減りましたね。~べんりに なった はんめん、 めを あわせる ことが へりました ね。~Life is more convenient, but we look each other in the eye less.~Todo es más cómodo, pero nos miramos menos a los ojos.
3|ring|技術が いくら 進もうとも、 人の 心は 変わりません。~ぎじゅつが いくら すすもう とも、 ひとの こころは かわりません。~However far technology advances, people’s hearts don’t change.~Por mucho que avance la técnica, el corazón humano no cambia.`;
export const GREET = TEXT.trim().split('\n').map(l => { const [lv, when, t] = l.split('|'), [jp, kana, en, es] = t.split('~'); return { lv: +lv, when, jp, kana, en, es } });
const HOUR = { dawn: 'dawn', dusk: 'dusk', gold: 'dusk', night: 'night', snight: 'night', fire: 'night', rain: 'rain', storm: 'rain', snow: 'snow' };
// w: { kind: 'kid' | 'old' | anything else, what: the thing carried }. n: how many times he has asked, so that the next line is another one
export function greeting(w, mood, lv, n = 0) {
  const own = w.kind === 'kid' ? ['kid'] : [HOUR[mood] || 'day', 'any', w.what, w.kind === 'old' ? 'old' : ''], fit = l => own.includes(l.when), now = GREET.filter(l => l.lv === lv && fit(l)), was = lv ? GREET.filter(l => l.lv === lv - 1 && fit(l)) : [];
  // the thing in their hand first, then the rest; easier lines come in between
  const rank = l => l.when === w.what ? 0 : l.when === 'old' ? 1 : l.when === 'any' ? 3 : 2, a = now.sort((x, y) => rank(x) - rank(y)), all = [...a, ...was]; return all[n % all.length];
}
