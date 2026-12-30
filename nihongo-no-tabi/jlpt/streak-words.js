// What he is told for coming back. Japanese~reading~English~Spanish. MARKS belong to a number of days; POOL is told in order, each line once in a lifetime.
const cut = t => { const [jp, kana, en, es] = t.split('~'); return { jp, kana, en, es } };
export const MARKS = Object.fromEntries(`1|千里の 道も 一歩から。~せんりの みち も いっぽ から。~A journey of a thousand ri begins with one step. This was yours.~Un viaje de mil leguas empieza con un paso. Este ha sido el tuyo.
2|昨日の あなたが、 今日の あなたを 呼びました。~きのうの あなたが、 きょうの あなたを よびました。~Yesterday’s you called today’s you.~El tú de ayer ha llamado al tú de hoy.
3|三日坊主に さようなら！~みっかぼうず に さようなら！~“A three-day monk” is someone who quits on day three. Goodbye to him!~«Monje de tres días» es quien abandona al tercero. ¡Adiós a ese!
4|四つ葉の クローバーは、 探す 人に 見つかる。~よつばの クローバーは、 さがす ひとに みつかる。~A four-leaf clover is found by the one who looks.~El trébol de cuatro hojas lo encuentra quien lo busca.
5|五本の 指が そろいました。 もう 握れます。~ごほんの ゆびが そろいました。 もう にぎれます。~Five fingers, all together. Now you can make a fist.~Cinco dedos juntos. Ya puedes cerrar el puño.
6|明日で 一週間。 靴の ひもを 結んで おこう。~あした で いっしゅうかん。 くつの ひも を むすんで おこう。~Tomorrow makes a week. Tie your laces.~Mañana hará una semana. Átate los cordones.
7|七転び 八起き。 だるまが 笑って います。~ななころび やおき。 だるまが わらって います。~Fall seven times, rise eight. The daruma is smiling at you.~Cae siete veces, levántate ocho. El daruma te sonríe.
8|末広がりの 八。 道は ここから 広く なる。~すえひろがりの はち。 みちは ここ から ひろく なる。~八 opens towards its foot, so it is lucky: from here the road widens.~El 八 se abre hacia abajo y trae suerte: desde aquí el camino se ensancha.
9|九日目。 二けたの 門が 見えて きました。~ここのかめ。 ふたけたの もんが みえて きました。~Day nine. The gate of double figures is in sight.~Noveno día. Ya se ve la puerta de las dos cifras.
10|十日目！ 指を 全部 使って 数えました。~とおかめ！ ゆびを ぜんぶ つかって かぞえました。~Day ten! That took every finger to count.~¡Décimo día! Han hecho falta todos los dedos para contarlo.
11|一が 二つ 並んで、 一緒に 歩いて います。~いちが ふたつ ならんで、 いっしょ に あるいて います。~Two ones, side by side, walking together.~Dos unos, uno junto a otro, caminando juntos.
12|時計の 数字が 全部 そろいました。~とけいの すうじが ぜんぶ そろいました。~Every number on the clock is now yours.~Ya tienes todos los números del reloj.
14|二週間。 これは 運では ありません。 習慣です。~にしゅうかん。 これは うん では ありません。 しゅうかんです。~Two weeks. This isn’t luck. It’s a habit.~Dos semanas. Esto no es suerte. Es un hábito.
17|五七五。 俳句と 同じ 長さに なりました。~ご しち ご。 はいく と おなじ ながさ に なりました。~Five, seven, five: your run is as long as a haiku.~Cinco, siete, cinco: tu racha mide lo que un haiku.
20|二十日は「はつか」。 特別な 読み方は、 特別な 日の ために。~はつかは「はつか」。 とくべつな よみかたは、 とくべつな ひの ため に。~20日 is read “hatsuka”. A special reading for a special day.~20日 se lee «hatsuka». Una lectura especial para un día especial.
21|三週間 前の 自分に、 手を 振って ください。~さんしゅうかん まえの じぶん に、 てを ふって ください。~Wave to the you of three weeks ago.~Saluda al tú de hace tres semanas.
28|月が ひと回り する 間、 あなたは 休まなかった。~つきが ひとまわり する あいだ、 あなたは やすまなかった。~The moon went all the way round, and you never stopped.~La luna ha dado una vuelta entera y tú no has parado.
30|一か月！ 塵も 積もれば 山と なる。~いっかげつ！ ちり も つもれば やま と なる。~One month! Even dust, piled up, becomes a mountain.~¡Un mes! Hasta el polvo, si se acumula, se hace montaña.
33|西国三十三所。 観音さまの 道を 歩き 終えました。~さいごく さんじゅうさんしょ。 かんのんさまの みちを あるき おえました。~33 temples stand on the Saigoku pilgrimage. You have a day for each.~La peregrinación de Saigoku tiene 33 templos. Tienes un día para cada uno.
36|富士山を 三十六の 角度から 見た 人が います。 北斎です。~ふじさんを さんじゅうろくの かくど から みた ひとが います。 ほくさいです。~One man saw Fuji from thirty-six angles: Hokusai.~Un hombre vio el Fuji desde treinta y seis ángulos: Hokusai.
40|四十日 続けば、 雨も 川に なる。~よんじゅうにち つづけば、 あめ も かわ に なる。~After forty days, even rain becomes a river.~Tras cuarenta días, hasta la lluvia se vuelve río.
47|四十七。 都道府県の 数だけ 来て くれました。~よんじゅうなな。 とどうふけんの かず だけ きて くれました。~Forty-seven: a day for every prefecture of Japan.~Cuarenta y siete: un día por cada prefectura de Japón.
50|五十日。 五十音の ように、 きれいに 並びました。~ごじゅうにち。 ごじゅうおんの よう に、 きれい に ならびました。~Fifty days, lined up as neatly as the “fifty sounds” of kana.~Cincuenta días, tan bien alineados como los «cincuenta sonidos» del kana.
53|東海道五十三次。 江戸から 京都まで、 一日に 一つ。~とうかいどう ごじゅうさんつぎ。 えど から きょうと まで、 いちにち に ひとつ。~The Tokaido has 53 stations. One a day, and you’d be in Kyoto.~El Tokaido tiene 53 estaciones. A una por día, ya estarías en Kioto.
60|六十日。 鶴が あなたの 後を 追い はじめました。~ろくじゅうにち。 つるが あなたの あとを おい はじめました。~Sixty days. The cranes have begun to follow you.~Sesenta días. Las grullas han empezado a seguirte.
69|中山道は 六十九次。 山の 道も 歩き ぬいた。~なかせんどうは ろくじゅうきゅうつぎ。 やまの みち も あるき ぬいた。~The Nakasendo has 69 stations. The mountain road is behind you too.~El Nakasendo tiene 69 estaciones. También has cruzado la montaña.
72|七十二候。 昔の 人は、 一年を 七十二に 分けて 楽しんだ。~しちじゅうにこう。 むかしの ひとは、 いちねんを しちじゅうに に わけて たのしんだ。~Old Japan split the year into 72 tiny seasons, to enjoy each one.~El Japón antiguo dividía el año en 72 miniestaciones para disfrutar de cada una.
77|七が 二つ。 今日は 何を しても うまく いく。~ななが ふたつ。 きょうは なにを して も うまく いく。~Two sevens. Whatever you do today will go well.~Dos sietes. Hoy todo te saldrá bien.
80|傘寿。 八十は、 傘の 字に 似て いる そうです。~さんじゅ。 はちじゅうは、 かさの じ に にて いる そうです。~Eighty is the “umbrella age”: 八十 looks like the old short form of 傘.~Ochenta es la «edad del paraguas»: 八十 se parece a la forma abreviada de 傘.
88|八十八。 組み合わせると「米」。 お米の 日です。~はちじゅうはち。 くみあわせる と「こめ」。 おこめの ひです。~Put 八十八 together and you get 米, rice. Eat well today.~Junta 八十八 y sale 米, arroz. Hoy, come bien.
90|九十日。 季節が 一つ、 あなたと 一緒に 変わりました。~きゅうじゅうにち。 きせつが ひとつ、 あなた と いっしょ に かわりました。~Ninety days. A whole season has changed along with you.~Noventa días. Ha cambiado una estación entera contigo.
99|九十九。「百」から「一」を とると「白」。 白寿です。~きゅうじゅうきゅう。「ひゃく」 から「いち」を とる と「しろ」。 はくじゅです。~Take 一 from 百 and 白, white, is left. So 99 is the “white age”.~Quita 一 a 百 y queda 白, blanco. Por eso 99 es la «edad blanca».
100|百日！ 百聞は 一見に しかず。 今の 自分を 見て ください。~ひゃくにち！ ひゃくぶんは いっけん に しかず。 いまの じぶんを みて ください。~One hundred! Seeing once beats hearing a hundred times: look at yourself now.~¡Cien! Ver una vez vale más que oír cien: mírate ahora.
108|除夜の 鐘は 百八回。 迷いは 全部、 音と 消えた。~じょやの かねは ひゃくはちかい。 まよいは ぜんぶ、 おと と きえた。~Temple bells ring 108 times on New Year’s Eve, once for each worry. All gone.~En Nochevieja las campanas suenan 108 veces, una por cada preocupación. Ya no queda ninguna.
111|一、一、一。 毎日が 一番。~いち、 いち、 いち。 まいにちが いちばん。~One, one, one. Every day comes first.~Uno, uno, uno. Cada día es el primero.
120|四か月。 夜道でも、 あなたの 足は 迷わない。~よんかげつ。 よみち で も、 あなたの あしは まよわない。~Four months. Even at night, your feet know the way.~Cuatro meses. Hasta de noche tus pies saben el camino.
150|百五十日。 もう「始めた 人」では なく、「続ける 人」です。~ひゃくごじゅうにち。 もう「はじめた ひと」 では なく、「つづける ひと」です。~150 days. You’re no longer someone who started. You’re someone who continues.~150 días. Ya no eres alguien que empezó. Eres alguien que sigue.
180|半年。 夜桜が、 あなたの 肩に 降りました。~はんとし。 よざくらが、 あなたの かた に おりました。~Half a year. The night cherry blossoms have settled on your shoulders.~Medio año. Las flores de cerezo nocturnas se han posado en tus hombros.
200|二百日。 風の 強い 日も、 ちゃんと 来ましたね。~にひゃくにち。 かぜの つよい ひ も、 ちゃんと きましたね。~200 days. You came even when the wind was against you.~200 días. Viniste hasta con el viento en contra.
222|二二二。 猫も「にゃん、にゃん、にゃん」と 祝って います。~に に に。 ねこ も「にゃん、 にゃん、 にゃん」 と いわって います。~2-2-2 sounds like “nyan nyan nyan”. The cats are celebrating.~2-2-2 suena a «nyan nyan nyan». Los gatos lo celebran.
250|二百五十日。 山頂は 雲の 上に あると、 もう 知って いる。~にひゃくごじゅうにち。 さんちょうは くも の うえ に ある と、 もう しって いる。~250 days. You know by now that the summit is above the clouds.~250 días. Ya sabes que la cima está sobre las nubes.
270|九か月。 小さな 種が、 大きな 木に なりました。~きゅうかげつ。 ちいさな たねが、 おおきな き に なりました。~Nine months. The small seed is a tall tree.~Nueve meses. La semillita ya es un gran árbol.
300|三百日。 石の 上にも 三年。 もう 石は 温かい。~さんびゃくにち。 いしの うえ に も さんねん。 もう いしは あたたかい。~300 days. “Three years on a cold stone will warm it.” Yours is warm already.~300 días. «Tres años sobre una piedra la calientan». La tuya ya está caliente.
333|三が 三つ。 声を 合わせて「お見事！」~さんが みっつ。 こえを あわせて「おみごと！」~Three threes, all shouting together: “Splendid!”~Tres treses gritando a la vez: «¡Magnífico!»
350|あと 十五日。 鳳凰が 空で 待って います。~あと じゅうごにち。 ほうおうが そら で まって います。~Fifteen days to go. The phoenix is waiting in the sky.~Faltan quince días. El fénix espera en el cielo.
364|明日、 一年が 円に なる。~あした、 いちねんが えん に なる。~Tomorrow, the year becomes a circle.~Mañana, el año se cierra en un círculo.
365|一年！ 春も 夏も 秋も 冬も、 あなたは ここに いた。~いちねん！ はる も なつ も あき も ふゆ も、 あなたは ここ に いた。~One year! Spring, summer, autumn and winter: you were here.~¡Un año! Primavera, verano, otoño e invierno: estuviste aquí.
400|四百日。 地図の 外へ ようこそ。~よんひゃくにち。 ちずの そと へ ようこそ。~400 days. Welcome to beyond the map.~400 días. Bienvenido más allá del mapa.
500|五百日。 五百羅漢の 中に、 あなたの 顔も ある はず。~ごひゃくにち。 ごひゃくらかんの なか に、 あなたの かお も ある はず。~500 days. Among the 500 stone disciples, they say, you can always find a face you know. Look for yours.~500 días. Dicen que entre los 500 discípulos de piedra siempre hay una cara conocida. Busca la tuya.
600|六百日。 川は 急がない。 でも、 必ず 海に 着く。~ろっぴゃくにち。 かわは いそがない。 でも、 かならず うみ に つく。~600 days. A river doesn’t hurry, yet it always reaches the sea.~600 días. El río no se apresura, pero siempre llega al mar.
700|七百日。 龍の 子が、 たまごの 中で 動きました。~ななひゃくにち。 りゅうの こが、 たまごの なか で うごきました。~700 days. A baby dragon has stirred inside its egg.~700 días. Una cría de dragón se ha movido dentro del huevo.
730|二年！ 龍の 子が、 あなたを 親だと 思って います。~にねん！ りゅうの こが、 あなたを おや だ と おもって います。~Two years! The baby dragon thinks you’re its parent.~¡Dos años! La cría de dragón cree que eres su padre.
777|七七七。 神さまが、 こっそり 拍手して います。~なな なな なな。 かみさまが、 こっそり はくしゅして います。~7-7-7. A god is quietly clapping.~7-7-7. Un dios aplaude a escondidas.
800|八百万の 神々が、 あなたの 名前を 覚えました。~やおよろずの かみがみが、 あなたの なまえを おぼえました。~Japan’s eight million gods have learned your name.~Los ocho millones de dioses de Japón ya saben tu nombre.
900|九百日。 あと 百日で、 千に 手が 届く。~きゅうひゃくにち。 あと ひゃくにち で、 せん に てが とどく。~900 days. A hundred more and you can touch a thousand.~900 días. Cien más y tocarás el mil.
1000|千日の 稽古を 鍛と いう。 武蔵の 言葉です。~せんにちの けいこを たん と いう。 むさしの ことばです。~“A thousand days of practice is called forging.” Miyamoto Musashi wrote that.~«Mil días de práctica se llaman forja». Lo escribió Miyamoto Musashi.
1095|三年！ 空を 見上げて ください。 天の川は、 あなたの 道です。~さんねん！ そらを みあげて ください。 あまのがわは、 あなたの みちです。~Three years! Look up. The Milky Way is your road.~¡Tres años! Mira arriba. La Vía Láctea es tu camino.
1460|四年。 もう 教える ことは ありません。 一緒に 歩きましょう。~よねん。 もう おしえる ことは ありません。 いっしょ に あるきましょう。~Four years. There’s nothing left to teach you. Let’s just walk together.~Cuatro años. No queda nada que enseñarte. Caminemos juntos.
1825|五年。 振り返れば、 そこに 道が できて いる。~ごねん。 ふりかえれば、 そこ に みちが できて いる。~Five years. Look back: there is a road there now, and you made it.~Cinco años. Mira atrás: ahora hay un camino, y lo has hecho tú.`.split('\n').map(l => { const i = l.indexOf('|'); return [l.slice(0, i), cut(l.slice(i + 1))] }));

const TEXT = `継続は 力なり。~けいぞくは ちから なり。~Keeping at it is strength.~La constancia es fuerza.
猿も 木から 落ちる。~さる も き から おちる。~Even monkeys fall from trees.~Hasta el mono se cae del árbol.
雨垂れ 石を うがつ。~あまだれ いしを うがつ。~Dripping water wears through stone.~La gota horada la piedra.
笑う 門には 福 来たる。~わらう かど には ふく きたる。~Good fortune comes to the home that laughs.~La suerte llega a la casa donde se ríe.
今日の 単語は、 明日の 会話です。~きょうの たんごは、 あしたの かいわです。~Today’s word is tomorrow’s conversation.~La palabra de hoy es la conversación de mañana.
初心 忘るべからず。~しょしん わするべからず。~Never forget the heart you began with.~Nunca olvides el corazón con el que empezaste.
一期一会~いちご いちえ~One time, one meeting: treat every encounter as the only one.~Una vez, un encuentro: trata cada uno como si fuera único.
花より 団子。~はな より だんご。~Dumplings over blossoms: some prefer the snack to the view.~Mejor los dulces que las flores: hay quien prefiere comer a mirar.
窓の 外で、 すずめが あなたを ほめて います。~まどの そと で、 すずめが あなたを ほめて います。~Outside the window, a sparrow is singing your praises.~Al otro lado de la ventana, un gorrión te alaba.
井の中の 蛙、 大海を 知らず。~いの なかの かわず、 たいかいを しらず。~The frog in the well knows nothing of the great sea. You climbed out.~La rana del pozo no conoce el mar. Tú ya has salido.
案ずるより 産むが やすし。~あんずる より うむ が やすし。~Doing it is easier than worrying about it.~Hacerlo es más fácil que preocuparse.
百発百中~ひゃっぱつ ひゃくちゅう~A hundred shots, a hundred hits.~Cien tiros, cien aciertos.
口に 出して 読むと、 言葉は 体に 入ります。~くち に だして よむ と、 ことばは からだ に はいります。~Read a word aloud and it moves into your body.~Si lees una palabra en voz alta, se te queda en el cuerpo.
竜頭蛇尾は だめ。 最後まで 竜で いこう。~りゅうとうだびは だめ。 さいご まで りゅう で いこう。~No “dragon’s head, snake’s tail”. Stay a dragon to the end.~Nada de «cabeza de dragón, cola de serpiente». Dragón hasta el final.
出る 杭は 打たれる。 出すぎた 杭は 打たれない。~でる くいは うたれる。 ですぎた くいは うたれない。~The nail that sticks out is hammered. One that sticks out far enough isn’t.~El clavo que sobresale recibe martillazos. El que sobresale mucho, no.
木漏れ日。 英語には ない、 きれいな 言葉です。~こもれび。 えいご には ない、 きれいな ことばです。~Komorebi: sunlight through leaves. English has no word for it.~Komorebi: la luz del sol entre las hojas. No hay palabra para eso en español.
備え あれば 憂いなし。~そなえ あれば うれい なし。~Be prepared and you’ll have no regrets.~Quien se prepara no tiene de qué preocuparse.
失敗は 成功の もと。~しっぱいは せいこうの もと。~Failure is where success comes from.~El fracaso es el origen del éxito.
習うより 慣れよ。~ならう より なれよ。~Rather than learning it, get used to it.~Más que aprenderlo, acostúmbrate.
電車で 日本語が 聞こえたら、 そっと 耳を すまして。~でんしゃ で にほんごが きこえたら、 そっと みみを すまして。~If you hear Japanese on the train, listen in, quietly.~Si oyes japonés en el tren, afina el oído con disimulo.
温故知新~おんこ ちしん~Study the old and discover the new.~Estudia lo antiguo y descubre lo nuevo.
鬼に 金棒。~おに に かなぼう。~An iron club for a demon: now you’re unbeatable.~Un garrote de hierro para un demonio: ahora eres invencible.
目から うろこが 落ちる。~め から うろこが おちる。~Scales fall from your eyes: suddenly you see.~Se te caen las escamas de los ojos: de pronto lo ves claro.
お茶が 冷める 前に、 もう 一つだけ 覚えましょう。~おちゃが さめる まえ に、 もう ひとつ だけ おぼえましょう。~Learn just one more before your tea goes cold.~Aprende solo una más antes de que se enfríe el té.
大器晩成~たいき ばんせい~Great vessels take a long time to make.~Las grandes vasijas tardan en hacerse.
能ある 鷹は 爪を 隠す。~のう ある たかは つめを かくす。~A skilled hawk hides its talons.~El halcón hábil esconde las garras.
情けは 人の ためならず。~なさけは ひとの ため ならず。~Kindness to others comes back to you.~La bondad con los demás vuelve a ti.
あなたの 辞書は、 昨日より 少し 重く なりました。~あなたの じしょは、 きのう より すこし おもく なりました。~Your dictionary is a little heavier than yesterday.~Tu diccionario pesa un poco más que ayer.
電光石火~でんこう せっか~Quick as lightning, or a spark from flint.~Rápido como el rayo o la chispa del pedernal.
聞くは 一時の 恥、 聞かぬは 一生の 恥。~きくは いっときの はじ、 きかぬは いっしょうの はじ。~To ask is a moment’s shame. Not to ask is a lifetime’s.~Preguntar es vergüenza de un momento; no preguntar, de toda la vida.
好きこそ ものの 上手なれ。~すき こそ もの の じょうず なれ。~What you love, you become good at.~Lo que te gusta se te acaba dando bien.
二兎を 追う 者は 一兎をも 得ず。~にとを おう ものは いっと を も えず。~Chase two hares and you’ll catch neither.~Quien persigue dos liebres no caza ninguna.
富士山は、 一年の ほとんどを 雪の 帽子で 過ごします。~ふじさんは、 いちねんの ほとんどを ゆきの ぼうし で すごします。~Mount Fuji wears its snow cap for most of the year.~El monte Fuji lleva su gorro de nieve la mayor parte del año.
為せば 成る。~なせば なる。~If you do it, it can be done.~Si lo haces, se puede.
切磋琢磨~せっさ たくま~Polishing one another, like gems.~Pulirse unos a otros, como gemas.
灯台もと 暗し。~とうだい もと くらし。~It’s dark at the foot of the lamp: look close to home.~Al pie de la lámpara está oscuro: mira cerca de ti.
間違えた 言葉ほど、 よく 覚える ものです。~まちがえた ことば ほど、 よく おぼえる ものです。~The words you got wrong are the ones you’ll remember best.~Las palabras que fallas son las que mejor recordarás.
急いては 事を 仕損じる。~せいて は ことを しそんじる。~Haste spoils the work.~Las prisas estropean el trabajo.
猫の 手も 借りたい。~ねこの て も かりたい。~So busy you’d borrow even a cat’s paw.~Tan ocupado que pedirías prestada hasta la pata del gato.
七夕の 夜、 笹に 願いを 書いて 結びます。~たなばたの よる、 ささ に ねがいを かいて むすびます。~On the night of Tanabata, wishes are written down and tied to bamboo.~En la noche de Tanabata se escriben deseos y se atan al bambú.
塞翁が 馬。~さいおうが うま。~Old Sai’s horse: you can’t tell yet if luck is good or bad.~El caballo del viejo Sai: aún no se sabe si la suerte es buena o mala.
一石二鳥~いっせき にちょう~One stone, two birds.~Dos pájaros de un tiro.
今日の 自分に、 花丸を あげましょう。~きょうの じぶん に、 はなまるを あげましょう。~Give today’s you a flower stamp, the kind teachers draw.~Ponte hoy una flor, como las que dibujan los maestros.
果報は 寝て 待て。~かほうは ねて まて。~Good news comes to those who sleep and wait.~Las buenas noticias se esperan durmiendo.
一寸の 虫にも 五分の 魂。~いっすんの むし に も ごぶの たましい。~Even an inch-long insect has half an inch of soul.~Hasta el bicho más pequeño tiene alma.
青は 藍より 出でて 藍より 青し。~あおは あい より いでて あい より あおし。~Blue comes from indigo, yet is bluer: the pupil outgrows the teacher.~El azul sale del índigo y es más azul: el alumno supera al maestro.
駅の 案内を、 目を 閉じて 聞いて みよう。~えきの あんないを、 めを とじて きいて みよう。~Try listening to a station announcement with your eyes closed.~Prueba a escuchar los avisos de una estación con los ojos cerrados.
臥薪嘗胆~がしん しょうたん~Sleeping on firewood, tasting gall: enduring hardship for a goal.~Dormir sobre leña y probar la hiel: aguantar por una meta.
知らぬが 仏。~しらぬ が ほとけ。~Not knowing is Buddha: ignorance is bliss.~Quien no sabe es un buda: ojos que no ven, corazón que no siente.
犬も 歩けば 棒に 当たる。~いぬ も あるけば ぼう に あたる。~Even a dog that walks about finds a stick: go out and things happen.~Hasta un perro que pasea se topa con algo: sal y pasarán cosas.
漢字は 絵です。 川は 流れ、 山は 立って います。~かんじは えです。 かわは ながれ、 やまは たって います。~Kanji are pictures. 川 flows, and 山 stands.~Los kanji son dibujos. 川 fluye y 山 se alza.
喉元 過ぎれば 熱さを 忘れる。~のどもと すぎれば あつさを わすれる。~Once it’s past your throat, you forget how hot it was.~Pasado el trago, se olvida cuánto quemaba.
心機一転~しんき いってん~A fresh change of heart.~Un nuevo comienzo de corazón.
終わり よければ すべて よし。~おわり よければ すべて よし。~All’s well that ends well.~Bien está lo que bien acaba.
渡りに 船。~わたり に ふね。~A boat, just when you needed to cross.~Una barca, justo cuando había que cruzar.
カラスの 声は「カー」、 すずめは「チュン」。~カラスの こえは「カー」、 すずめは「チュン」。~In Japanese, crows say “kaa” and sparrows say “chun”.~En japonés, los cuervos dicen «kaa» y los gorriones «chun».
棚から ぼたもち。~たな から ぼたもち。~A rice cake falling off the shelf: a windfall.~Un pastel que cae del estante: suerte inesperada.
一心不乱~いっしん ふらん~One heart, undisturbed.~Un solo corazón, sin distracciones.
良薬は 口に 苦し。~りょうやくは くち に にがし。~Good medicine tastes bitter. So do hard kanji.~La buena medicina es amarga. Los kanji difíciles, también.
雨 降って 地 固まる。~あめ ふって じ かたまる。~After the rain, the ground hardens.~Tras la lluvia, la tierra se afirma.
あなたが 来ると、 道の 提灯が 一つ 増えます。~あなたが くる と、 みちの ちょうちんが ひとつ ふえます。~Each time you come, one more lantern lights the road.~Cada vez que vienes, se enciende un farol más en el camino.
三人 寄れば 文殊の 知恵。~さんにん よれば もんじゅの ちえ。~Three people together have the wisdom of Monju.~Tres personas juntas tienen la sabiduría de Monju.
泣き面に 蜂。~なきつら に はち。~A bee sting on a crying face: it never rains but it pours.~Una picadura en una cara que llora: las desgracias nunca vienen solas.
以心伝心~いしん でんしん~From heart to heart, without words.~De corazón a corazón, sin palabras.
住めば 都。~すめば みやこ。~Live there and it becomes your capital.~Si vives allí, acaba siendo tu capital.
温泉に 入ると、 日本人は「極楽、 極楽」と 言います。~おんせん に はいる と、 にほんじんは「ごくらく、 ごくらく」 と いいます。~Sinking into a hot spring, people sigh “gokuraku”: paradise.~Al meterse en las termas, la gente suspira «gokuraku»: el paraíso.
蒔かぬ 種は 生えぬ。~まかぬ たねは はえぬ。~Seeds you don’t sow don’t grow.~La semilla que no se siembra no brota.
勝って 兜の 緒を 締めよ。~かって かぶとの おを しめよ。~After a victory, tighten the cord of your helmet.~Tras la victoria, ajústate el casco.
有言実行~ゆうげん じっこう~Say it, then do it.~Decirlo y hacerlo.
覚えた 言葉は、 荷物に なりません。~おぼえた ことばは、 にもつ に なりません。~A word you’ve learned weighs nothing in your bag.~Una palabra aprendida no pesa en la mochila.
石橋を たたいて 渡る。~いしばしを たたいて わたる。~Tapping a stone bridge before crossing it.~Golpear el puente de piedra antes de cruzarlo.
弘法にも 筆の 誤り。~こうぼう に も ふでの あやまり。~Even the great calligrapher Kobo made slips of the brush.~Hasta al gran calígrafo Kobo se le iba el pincel.
森羅万象~しんら ばんしょう~Everything in creation.~Todo lo que existe.
静かな 夜には、 ひらがなが よく 似合う。~しずかな よる には、 ひらがなが よく にあう。~Hiragana suits a quiet night.~El hiragana le sienta bien a una noche tranquila.
立つ 鳥 跡を 濁さず。~たつ とり あとを にごさず。~A bird taking off leaves the water clear.~El ave que parte no enturbia el agua.
早起き した 朝顔が、 先に 待って いました。~はやおき した あさがおが、 さき に まって いました。~The morning glory got up early and was here before you.~La campanilla madrugó y te estaba esperando.
楽 あれば 苦 あり。~らく あれば く あり。~Where there’s ease, there’s hardship, and the other way round.~Donde hay placer hay esfuerzo, y al revés.
不言実行~ふげん じっこう~Do it without a word.~Hacerlo sin decir nada.
鉄は 熱い うちに 打て。~てつは あつい うち に うて。~Strike while the iron is hot.~A hierro candente, batir de repente.
覆水 盆に 返らず。~ふくすい ぼん に かえらず。~Spilt water won’t go back in the tray.~El agua derramada no vuelve a la bandeja.
今日 会った 漢字に、 明日 また 会えたら 友達です。~きょう あった かんじ に、 あした また あえたら ともだちです。~A kanji you met today and meet again tomorrow is a friend.~Un kanji que conoces hoy y ves mañana ya es un amigo.
類は 友を 呼ぶ。~るいは ともを よぶ。~Like calls to like.~Dios los cría y ellos se juntan.
十人十色~じゅうにん といろ~Ten people, ten colours.~Diez personas, diez colores.
河童の 川流れ。~かっぱの かわながれ。~Even a kappa can be swept away by the river.~Hasta a un kappa se lo puede llevar el río.
「いただきます」は、 命への ありがとう です。~「いただきます」は、 いのち へ の ありがとう です。~“Itadakimasu” thanks the life that became your meal.~«Itadakimasu» da las gracias a la vida que se hizo comida.
後悔 先に 立たず。~こうかい さき に たたず。~Regret never comes first.~El arrepentimiento nunca llega primero.
馬の 耳に 念仏。~うまの みみ に ねんぶつ。~Chanting sutras in a horse’s ear.~Rezarle sutras al oído a un caballo.
正々堂々~せいせい どうどう~Fair and square, with your head high.~Limpiamente y con la cabeza alta.
影も、 あなたと 同じだけ 歩いて います。~かげ も、 あなた と おなじ だけ あるいて います。~Your shadow has walked just as far as you.~Tu sombra ha caminado tanto como tú.
親しき 仲にも 礼儀あり。~したしき なか に も れいぎ あり。~Good manners, even between close friends.~Buenas maneras, incluso entre amigos íntimos.
旅は 道連れ、 世は 情け。~たびは みちづれ、 よは なさけ。~On a journey, a companion. In life, kindness.~En el viaje, compañía; en la vida, bondad.
一日千秋~いちじつ せんしゅう~One day that feels like a thousand autumns.~Un día que parece mil otoños.
初めて 読めた 看板を、 覚えて いますか。~はじめて よめた かんばんを、 おぼえて いますか。~Do you remember the first sign you could read?~¿Recuerdas el primer cartel que pudiste leer?
溺れる 者は 藁をも つかむ。~おぼれる ものは わら を も つかむ。~A drowning person clutches even at straws.~Quien se ahoga se agarra a un clavo ardiendo.
捨てる 神 あれば 拾う 神 あり。~すてる かみ あれば ひろう かみ あり。~One god lets you go, another picks you up.~Un dios te suelta y otro te recoge.
無我夢中~むがむちゅう~So absorbed that you forget yourself.~Tan absorto que te olvidas de ti.
蛍は 静かに 光る。 勉強も 同じです。~ほたるは しずか に ひかる。 べんきょう も おなじです。~Fireflies glow without a sound. So does study.~Las luciérnagas brillan en silencio. El estudio, también.
虎穴に 入らずんば 虎子を 得ず。~こけつ に いらずんば こじを えず。~You won’t get the tiger’s cub without entering its den.~Quien no entra en la guarida no consigue el cachorro de tigre.
豚に 真珠。~ぶた に しんじゅ。~Pearls before swine.~Perlas a los cerdos.
日進月歩~にっしん げっぽ~Forward by the day, onward by the month.~Avanzar cada día, progresar cada mes.
雪だるまも、 最初は 小さな 玉でした。~ゆきだるま も、 さいしょは ちいさな たま でした。~Even a snowman began as a small ball.~Hasta el muñeco de nieve empezó siendo una bolita.
口は 災いの もと。~くちは わざわいの もと。~The mouth is where trouble starts.~La boca es la fuente de los problemas.
郷に 入っては 郷に 従え。~ごう に いって は ごう に したがえ。~When in the village, do as the village does.~Donde fueres, haz lo que vieres.
自由自在~じゆう じざい~Freely, exactly as you wish.~Con total libertad.
新幹線も、 一駅ずつ 進みます。~しんかんせん も、 ひとえき ずつ すすみます。~Even the bullet train goes one station at a time.~Hasta el tren bala avanza estación a estación.
身から 出た 錆。~み から でた さび。~Rust from your own blade: a trouble you made yourself.~El óxido de tu propia hoja: un problema que te has buscado.
負けるが 勝ち。~まける が かち。~Sometimes losing is winning.~A veces perder es ganar.
千載一遇~せんざい いちぐう~A chance that comes once in a thousand years.~Una ocasión que llega una vez cada mil años.
折り紙は、 一枚の 紙を 信じる 遊びです。~おりがみは、 いちまいの かみを しんじる あそびです。~Origami is the art of trusting one sheet of paper.~El origami es el arte de confiar en una hoja de papel.
のれんに 腕押し。~のれん に うでおし。~Pushing on a shop curtain: no resistance, no result.~Empujar una cortina: ni resistencia ni resultado.
人の 噂も 七十五日。~ひとの うわさ も しちじゅうごにち。~Gossip lasts only seventy-five days. Streaks can last longer.~Los rumores duran solo setenta y cinco días. Las rachas, más.
起死回生~きし かいせい~Back from the brink.~Volver desde el borde del abismo.
その 発音、 江戸っ子も うなずいて います。~その はつおん、 えどっこ も うなずいて います。~Even an old Tokyo native nods at that pronunciation.~Hasta un viejo tokiota asiente ante esa pronunciación.
火の ない 所に 煙は 立たぬ。~ひの ない ところ に けむりは たたぬ。~No smoke without fire.~No hay humo sin fuego.
帯に 短し たすきに 長し。~おび に みじかし たすき に ながし。~Too short for a belt, too long for a sash.~Corto para faja, largo para cinta.
疾風迅雷~しっぷう じんらい~Swift wind, sudden thunder.~Viento veloz, trueno repentino.
眠い 日に 来た ことを、 私は 忘れません。~ねむい ひ に きた ことを、 わたしは わすれません。~I won’t forget that you came on a sleepy day.~No olvidaré que viniste un día de sueño.
転石 苔を 生ぜず。~てんせき こけを しょうぜず。~A rolling stone gathers no moss.~Piedra que rueda no cría musgo.
三つ子の 魂 百まで。~みつごの たましい ひゃく まで。~The soul of a three-year-old lasts to a hundred.~El alma de los tres años dura hasta los cien.
花鳥風月~かちょう ふうげつ~Flowers, birds, wind and moon: the beauty of nature.~Flores, aves, viento y luna: la belleza de la naturaleza.
箸の 持ち方より、 ごちそうさまの 笑顔。~はしの もちかた より、 ごちそうさまの えがお。~A smile after the meal matters more than how you hold your chopsticks.~Más que cómo coges los palillos, importa la sonrisa al terminar.
門前の 小僧 習わぬ 経を 読む。~もんぜんの こぞう ならわぬ きょうを よむ。~The boy at the temple gate chants sutras no one taught him.~El niño de la puerta del templo recita sutras que nadie le enseñó.
鯛の 尾より 鰯の 頭。~たいの お より いわしの あたま。~Better the head of a sardine than the tail of a sea bream.~Mejor cabeza de sardina que cola de besugo.
前人未到~ぜんじん みとう~Where no one has set foot before.~Donde nadie ha pisado antes.
春は あけぼの。 清少納言の 言葉です。~はるは あけぼの。 せいしょうなごんの ことばです。~“In spring, the dawn.” Sei Shonagon wrote that a thousand years ago.~«En primavera, el amanecer». Lo escribió Sei Shonagon hace mil años.
月と すっぽん。~つき と すっぽん。~The moon and a turtle: both round, but nothing alike.~La luna y una tortuga: redondas las dos, pero nada que ver.
仏の 顔も 三度。~ほとけの かお も さんど。~Even a Buddha’s patience ends at the third time.~Hasta a un buda se le acaba la paciencia a la tercera.
一念発起~いちねん ほっき~Making up your mind, once and for all.~Decidirse de una vez por todas.
ひと休み して、 肩を 回して みましょう。~ひとやすみ して、 かたを まわして みましょう。~Take a short break and roll your shoulders.~Descansa un momento y gira los hombros.
論より 証拠。~ろん より しょうこ。~Proof beats argument.~Obras son amores y no buenas razones.
縁の 下の 力持ち。~えんの したの ちからもち。~The strong one under the floor: the helper nobody sees.~El forzudo bajo el suelo: el que ayuda sin que lo vean.
粉骨砕身~ふんこつ さいしん~Giving it everything, down to the bone.~Dejarse la piel.
梅の 花は、 寒い うちに 咲きはじめます。~うめの はなは、 さむい うち に さきはじめます。~Plum blossoms open while it’s still cold.~El ciruelo florece cuando aún hace frío.
医者の 不養生。~いしゃの ふようじょう。~The doctor who doesn’t look after himself.~En casa del herrero, cuchillo de palo.
海老で 鯛を 釣る。~えび で たいを つる。~Catching a sea bream with a shrimp.~Pescar un besugo con una gamba.
電光朝露。 だから、 今日が 大切です。~でんこう ちょうろ。 だから、 きょうが たいせつです。~Life is lightning and morning dew. So today matters.~La vida es relámpago y rocío. Por eso importa el día de hoy.
お地蔵さまは、 雨の 日も ここに 立って います。~おじぞうさまは、 あめの ひ も ここ に たって います。~The stone Jizo stands here on rainy days too. Like you.~El Jizo de piedra está aquí también los días de lluvia. Como tú.
船頭 多くして 船 山に 上る。~せんどう おおくして ふね やま に のぼる。~Too many captains and the ship climbs a mountain.~Con demasiados capitanes, el barco sube al monte.
袋の ねずみ。~ふくろの ねずみ。~A mouse in a bag: cornered.~Un ratón en un saco: acorralado.
意気投合~いき とうごう~Two people who click at once.~Dos personas que congenian al instante.
日本の 川は 短くて 速い。 学びは 長くて いい。~にほんの かわは みじかくて はやい。 まなびは ながくて いい。~Japan’s rivers are short and fast. Learning can be long.~Los ríos de Japón son cortos y rápidos. El aprendizaje puede ser largo.
背水の 陣~はいすいの じん~Back to the river: no way but forward.~De espaldas al río: solo queda avanzar.
朱に 交われば 赤く なる。~しゅ に まじわれば あかく なる。~Mix with red and you turn red.~Quien anda con rojo, rojo se vuelve.
一刀両断~いっとう りょうだん~One stroke, cut clean in two.~De un tajo, en dos.
知らない 言葉に 会うと、 うれしく なって きましたか。~しらない ことば に あう と、 うれしく なって きましたか。~Have you started to feel glad when you meet a word you don’t know?~¿Ya te alegras cuando te encuentras una palabra que no conoces?
短気は 損気。~たんきは そんき。~A short temper is a losing temper.~El mal genio sale caro.
絵に 描いた 餅。~え に かいた もち。~A rice cake in a picture: lovely, but you can’t eat it.~Un pastel pintado: bonito, pero no se come.
威風堂々~いふう どうどう~With great dignity.~Con gran dignidad.
雨の 音にも 名前が ある。 しとしと、 ざあざあ。~あめの おと に も なまえが ある。 しとしと、 ざあざあ。~Even the sound of rain has names: shito-shito when soft, zaa-zaa when heavy.~Hasta el sonido de la lluvia tiene nombre: shito-shito si es suave, zaa-zaa si es fuerte.
人事を 尽くして 天命を 待つ。~じんじを つくして てんめいを まつ。~Do all you can, then leave the rest to heaven.~Haz todo lo que puedas y deja el resto al cielo.
臭い ものに 蓋を する。~くさい もの に ふたを する。~Putting a lid on something smelly.~Tapar lo que huele mal.
奇想天外~きそう てんがい~An idea from beyond the sky.~Una idea de más allá del cielo.
ポケットに ひらがなを 一つ。 どこへでも 行けます。~ポケット に ひらがなを ひとつ。 どこ へ で も いけます。~One hiragana in your pocket, and you can go anywhere.~Con un hiragana en el bolsillo puedes ir a cualquier parte.
鶴は 千年、 亀は 万年。~つるは せんねん、 かめは まんねん。~The crane lives a thousand years, the turtle ten thousand.~La grulla vive mil años y la tortuga, diez mil.
七人の 敵が いても、 八人の 味方が いる。~しちにんの てきが いて も、 はちにんの みかたが いる。~Even with seven enemies, you have eight friends.~Aunque tengas siete enemigos, tienes ocho amigos.
単刀直入~たんとう ちょくにゅう~Straight to the point, one sword in hand.~Directo al grano, espada en mano.
古池や 蛙 飛びこむ 水の 音。 芭蕉~ふるいけ や かわず とびこむ みずの おと。 ばしょう~The old pond; a frog jumps in; the sound of water. Basho~El viejo estanque; salta una rana; ruido de agua. Basho
柿 食えば 鐘が 鳴るなり 法隆寺。 子規~かき くえば かねが なる なり ほうりゅうじ。 しき~I bite a persimmon and the bell rings: Horyu-ji. Shiki~Muerdo un caqui y suena la campana: Horyu-ji. Shiki
やせ蛙 負けるな 一茶 これに あり。~やせがえる まけるな いっさ これ に あり。~Skinny frog, don’t give up! Issa is here with you.~¡Rana flaca, no te rindas! Issa está contigo.
菜の花や 月は 東に 日は 西に。 蕪村~なのはな や つきは ひがし に ひは にし に。 ぶそん~Rape blossoms; the moon in the east, the sun in the west. Buson~Flores de colza; la luna al este, el sol al oeste. Buson
雀の子 そこのけ そこのけ お馬が 通る。 一茶~すずめのこ そこのけ そこのけ おうまが とおる。 いっさ~Little sparrow, out of the way, out of the way! A horse is coming. Issa~Gorrioncito, ¡aparta, aparta! Que pasa un caballo. Issa
夏草や 兵どもが 夢の跡。 芭蕉~なつくさ や つわものどもが ゆめの あと。 ばしょう~Summer grass: all that is left of the warriors’ dreams. Basho~Hierba de verano: lo que queda de los sueños de los guerreros. Basho
閑さや 岩に しみ入る 蝉の 声。 芭蕉~しずかさ や いわ に しみいる せみの こえ。 ばしょう~Such stillness: the cicadas’ voices sink into the rocks. Basho~Qué quietud: el canto de las cigarras penetra en las rocas. Basho
雪とけて 村いっぱいの 子ども かな。 一茶~ゆき とけて むら いっぱいの こども かな。 いっさ~The snow melts, and the village is full of children. Issa~Se derrite la nieve y el pueblo se llena de niños. Issa
春の海 終日 のたり のたり かな。 蕪村~はるの うみ ひねもす のたり のたり かな。 ぶそん~The spring sea, rising and falling, all day long. Buson~El mar de primavera, meciéndose, meciéndose todo el día. Buson
荒海や 佐渡に 横たう 天の河。 芭蕉~あらうみ や さど に よこたう あまのがわ。 ばしょう~A wild sea; over Sado island lies the Milky Way. Basho~Mar bravo; sobre la isla de Sado se tiende la Vía Láctea. Basho
いろはにほへと ちりぬるを。~いろは にほへと ちりぬる を。~“Colours are fragrant, but they scatter.” This old poem uses every kana just once.~«Los colores son fragantes, pero se marchitan». Este antiguo poema usa cada kana una sola vez.
祇園精舎の 鐘の 声、 諸行無常の 響きあり。~ぎおんしょうじゃの かねの こえ、 しょぎょうむじょうの ひびき あり。~“The bells of Gion echo that nothing lasts.” So begins the Tale of the Heike.~«Las campanas de Gion dicen que nada perdura». Así empieza el Cantar de Heike.
月日は 百代の 過客にして、 行き交う 年も また 旅人なり。~つきひは はくたいの かかく に して、 ゆきこう とし も また たびびと なり。~“The months and days are travellers of eternity.” Basho, setting out.~«Los meses y los días son viajeros de la eternidad». Basho, al partir.
男は 度胸、 女は 愛嬌。 今は 両方、 誰にでも。~おとこは どきょう、 おんなは あいきょう。 いまは りょうほう、 だれ に で も。~The old saying gave courage to men and charm to women. Today, both are for everyone.~El viejo dicho daba valor al hombre y encanto a la mujer. Hoy, ambos son para todos.
ひらがなは、 漢字を くずした 形から 生まれました。~ひらがなは、 かんじを くずした かたち から うまれました。~Hiragana grew out of kanji written quickly.~El hiragana nació de kanji escritos deprisa.
カタカナは、 お坊さんの メモから 始まりました。~カタカナは、 おぼうさんの メモ から はじまりました。~Katakana began as monks’ notes.~El katakana empezó como apuntes de monjes.
「森」は 木が 三本。 では「林」は？~「もり」は きが さんぼん。 では「はやし」は？~森, forest, is three trees. And 林, wood? Count them.~森, bosque, son tres árboles. ¿Y 林, arboleda? Cuéntalos.
「休」は、 人が 木に もたれて いる 姿です。~「きゅう」は、 ひとが き に もたれて いる すがたです。~休, rest, shows a person leaning on a tree.~休, descanso, es una persona apoyada en un árbol.
「明」は、 日と 月が 並んで いるから 明るい。~「めい」は、 ひ と つきが ならんで いる から あかるい。~明 is bright because the sun and the moon stand side by side.~明 es brillante porque el sol y la luna están juntos.
「峠」は 日本で 作られた 漢字。 山の 上と 下です。~「とうげ」は にほん で つくられた かんじ。 やまの うえ と したです。~峠, mountain pass, was made in Japan: mountain, up, down.~峠, puerto de montaña, se creó en Japón: montaña, arriba, abajo.
「働」も 日本生まれ。 人が 動くと 書きます。~「はたらく」 も にほん うまれ。 ひとが うごく と かきます。~働, to work, is Japanese-born too: a person who moves.~働, trabajar, también nació en Japón: una persona que se mueve.
「侍」は、 人が 寺の そばに いる 字です。~「さむらい」は、 ひとが てらの そば に いる じです。~侍, samurai, is written as a person beside a temple.~侍, samurái, se escribe como una persona junto a un templo.
「忍」は、 刃の 下に 心が ある。~「にん」は、 やいばの した に こころが ある。~忍, as in ninja, is a heart beneath a blade.~忍, el de ninja, es un corazón bajo una hoja.
「夢」の 中には、 夕方が 入って います。~「ゆめ」の なか には、 ゆうがたが はいって います。~Inside 夢, dream, you’ll find 夕, evening.~Dentro de 夢, sueño, está 夕, el atardecer.
天ぷらは、 ポルトガルから 来た 言葉だと 言われて います。~てんぷらは、 ポルトガル から きた ことば だ と いわれて います。~“Tempura” is said to come from Portuguese.~Se dice que «tempura» viene del portugués.
「さようなら」は、 もともと「それなら」と いう 意味でした。~「さようなら」は、 もともと「それなら」 と いう いみ でした。~“Sayonara” first meant “if it must be so”.~«Sayonara» significaba al principio «si ha de ser así».
「ありがとう」は「有り難い」、 めったに ない こと。~「ありがとう」は「ありがたい」、 めった に ない こと。~“Arigatou” comes from “hard to come by”: something rare.~«Arigatou» viene de «difícil de que exista»: algo raro y valioso.
江戸の 人は、 時刻を 動物で 数えました。 今は 何の 刻？~えどの ひとは、 じこくを どうぶつ で かぞえました。 いまは なんの こく？~In Edo, the hours were named after animals. Which hour is it now?~En Edo las horas tenían nombre de animal. ¿Qué hora es ahora?
昔の 旅人は、 一日に 三十キロ以上 歩いた そうです。~むかしの たびびとは、 いちにち に さんじゅっキロ いじょう あるいた そうです。~Travellers of old, they say, walked over thirty kilometres a day.~Dicen que los viajeros de antaño andaban más de treinta kilómetros al día.
一里塚は 約 四キロごとに 置かれ、 旅人を 励ました。~いちりづかは やく よんキロ ごと に おかれ、 たびびとを はげました。~A mound marked every ri, about four kilometres, to cheer travellers on.~Un montículo marcaba cada ri, unos cuatro kilómetros, para animar al viajero.
奈良の 鹿は、 おじぎを する ことが あります。~ならの しかは、 おじぎを する ことが あります。~The deer of Nara sometimes bow to you.~Los ciervos de Nara a veces hacen reverencias.
北海道の 雪は、 踏むと「きゅっ」と 鳴ります。~ほっかいどうの ゆきは、 ふむ と「きゅっ」 と なります。~Step on Hokkaido’s snow and it squeaks: kyu.~Al pisar la nieve de Hokkaido, cruje: kyu.
沖縄では「いらっしゃい」を「めんそーれ」と 言います。~おきなわ では「いらっしゃい」を「めんそーれ」 と いいます。~In Okinawa, “welcome” is “mensore”.~En Okinawa, «bienvenido» se dice «mensore».
大阪の「おおきに」は、「ありがとう」です。~おおさかの「おおきに」は、「ありがとう」です。~Osaka’s “ookini” means thank you.~El «ookini» de Osaka significa gracias.
日本には 島が 一万以上 あります。 言葉の 島は もっと 多い。~にほん には しまが いちまん いじょう あります。 ことばの しまは もっと おおい。~Japan has over ten thousand islands. Its words have more.~Japón tiene más de diez mil islas. Sus palabras, aún más.
桜の 前線は、 南から 北へ 旅を します。~さくらの ぜんせんは、 みなみ から きた へ たびを します。~The cherry blossom front travels from south to north.~El frente de los cerezos viaja de sur a norte.
紅葉は 逆に、 北から 南へ 下ります。~こうようは ぎゃく に、 きた から みなみ へ くだります。~The autumn colours go the other way, from north to south.~Los colores del otoño van al revés, de norte a sur.
茶柱が 立つと、 いい ことが あると 言います。~ちゃばしらが たつ と、 いい ことが ある と いいます。~A tea stalk floating upright means good luck.~Un tallo de té flotando de pie trae buena suerte.
初夢に 見たい もの。 一富士、 二鷹、 三なすび。~はつゆめ に みたい もの。 いちふじ、 にたか、 さんなすび。~Best first dreams of the year: one, Fuji; two, a hawk; three, an aubergine.~Los mejores primeros sueños del año: uno, el Fuji; dos, un halcón; tres, una berenjena.
福は 内、 鬼は 外！~ふくは うち、 おには そと！~Fortune in, demons out!~¡Fortuna dentro, demonios fuera!
指切り げんまん。 明日も 来ると 約束しましょう。~ゆびきり げんまん。 あした も くる と やくそくしましょう。~Pinky promise: you’ll come again tomorrow.~Promesa de meñique: mañana vuelves.
招き猫の 右手は お金を、 左手は 人を 呼びます。~まねきねこの みぎては おかねを、 ひだりては ひとを よびます。~A beckoning cat’s right paw calls money, its left paw calls people.~La pata derecha del gato de la suerte llama al dinero; la izquierda, a la gente.
てるてる坊主、 明日 天気に しておくれ。~てるてるぼうず、 あした てんき に して おくれ。~Teru-teru-bozu, make tomorrow a sunny day.~Teru-teru-bozu, haz que mañana haga sol.
橋の 下にも、 空は 映って います。~はしの した に も、 そらは うつって います。~Under the bridge, too, there’s a sky in the water.~También bajo el puente hay un cielo en el agua.
歩幅は 小さくて いい。 向きが 合って いれば。~ほはばは ちいさくて いい。 むきが あって いれば。~Small steps are fine, as long as they point the right way.~Los pasos pueden ser pequeños si van en la dirección correcta.
今日の 十分は、 来年の 自分への 手紙です。~きょうの じゅっぷんは、 らいねんの じぶん へ の てがみです。~Today’s ten minutes are a letter to next year’s you.~Los diez minutos de hoy son una carta para el tú del año que viene.
覚えられない 日も、 耳は ちゃんと 働いて います。~おぼえられない ひ も、 みみは ちゃんと はたらいて います。~Even on days when nothing sticks, your ears are at work.~Hasta los días en que nada se queda, tus oídos trabajan.
この 道で、 あなたの 足音が 一番 好きです。~この みち で、 あなたの あしおとが いちばん すきです。~Of all the footsteps on this road, I like yours best.~De todos los pasos de este camino, los tuyos son los que más me gustan.
剣は 毎日 磨かないと、 すぐに 曇ります。~けんは まいにち みがかない と、 すぐ に くもります。~A sword not polished daily soon goes dull.~La espada que no se pule a diario se empaña pronto.
鬼たちが 噂して います。「あいつ、 また 来た」~おにたちが うわさして います。「あいつ、 また きた」~The demons are gossiping: “It’s him again.”~Los demonios murmuran: «Ese ha vuelto otra vez».
笠の 影から、 ずいぶん 頼もしい 顔が 見えます。~かさの かげ から、 ずいぶん たのもしい かおが みえます。~From under that hat, I see a very dependable face.~Bajo ese sombrero veo una cara de lo más fiable.
宿の 主人が、 あなたの 茶わんを もう 覚えました。~やどの しゅじんが、 あなたの ちゃわんを もう おぼえました。~The innkeeper already knows which tea bowl is yours.~El posadero ya sabe cuál es tu cuenco de té.
カエルの 先生も、「けろっ」と 感心して います。~カエルの せんせい も、「けろっ」 と かんしんして います。~Even the frog master is impressed: “Kero!”~Hasta el maestro rana está impresionado: «¡Kero!»
今日は 風が、 ページを めくって くれました。~きょうは かぜが、 ページを めくって くれました。~Today the wind turned the page for you.~Hoy el viento ha pasado la página por ti.
字が 下手でも、 気持ちは きちんと 届きます。~じが へた で も、 きもちは きちんと とどきます。~Even in clumsy handwriting, feelings arrive safely.~Aunque la letra sea torpe, los sentimientos llegan.
山びこは、 大きな 声の 人に 返事を します。~やまびこは、 おおきな こえの ひと に へんじを します。~The mountain echo answers whoever speaks up.~El eco de la montaña responde a quien habla alto.
金魚も 三秒 以上 覚えて います。 あなたは もっと です。~きんぎょ も さんびょう いじょう おぼえて います。 あなたは もっと です。~Goldfish remember for longer than three seconds. You, far longer.~Los peces recuerdan más de tres segundos. Tú, muchísimo más.
助詞は 小さい。 でも、 文の 骨です。~じょしは ちいさい。 でも、 ぶんの ほねです。~Particles are tiny, but they’re the bones of a sentence.~Las partículas son diminutas, pero son los huesos de la frase.
敬語は 距離では なく、 思いやりです。~けいごは きょり では なく、 おもいやりです。~Polite language isn’t distance. It’s care.~El lenguaje cortés no es distancia. Es consideración.
耳が 慣れると、 雑音が 歌に 変わります。~みみが なれる と、 ざつおんが うた に かわります。~Once your ears get used to it, the noise becomes a song.~Cuando el oído se acostumbra, el ruido se vuelve canción.
迷ったら、 声の する ほうへ。~まよったら、 こえの する ほう へ。~If you’re lost, walk towards the voices.~Si te pierdes, camina hacia las voces.
夕焼けの 次の 日は 晴れ。 昔からの 言い伝えです。~ゆうやけの つぎの ひは はれ。 むかし からの いいつたえです。~A red sunset means a fine day tomorrow, so the old saying goes.~Cielo rojo al atardecer, buen día al amanecer, dice el refrán.
ゆっくり 食べる 人は、 味を たくさん 知って いる。~ゆっくり たべる ひとは、 あじを たくさん しって いる。~Those who eat slowly know more flavours.~Quien come despacio conoce más sabores.
竹は 節が あるから、 高く 伸びても 折れません。~たけは ふしが ある から、 たかく のびて も おれません。~Bamboo has joints, so it grows tall and doesn’t snap. Your days are the joints.~El bambú tiene nudos, por eso crece alto sin romperse. Tus días son los nudos.
砂時計は 逆さに すれば、 また 始まる。~すなどけいは さかさ に すれば、 また はじまる。~Turn an hourglass over and it begins again.~Dale la vuelta al reloj de arena y vuelve a empezar.
一番 星を 見つけた 人から、 お願いを どうぞ。~いちばん ぼしを みつけた ひと から、 おねがいを どうぞ。~Whoever spots the first star may make a wish.~Quien vea la primera estrella puede pedir un deseo.
あなたの「おはよう」が、 誰かの 朝を 変えるかも しれない。~あなたの「おはよう」が、 だれかの あさを かえる か も しれない。~Your “good morning” may change someone’s whole morning.~Tu «buenos días» puede cambiarle la mañana a alguien.
どんな 達人も、「あ」から 始めました。~どんな たつじん も、「あ」 から はじめました。~Every master began with あ.~Todo maestro empezó por la あ.
筆の 先に、 今日の 気分が 出ます。~ふでの さき に、 きょうの きぶんが でます。~The tip of a brush shows how you feel today.~La punta del pincel muestra cómo te sientes hoy.
分からない ところに 線を 引く。 それも 勉強です。~わからない ところ に せんを ひく。 それ も べんきょうです。~Underlining what you don’t understand is studying too.~Subrayar lo que no entiendes también es estudiar.
秋刀魚は「秋の 刀の 魚」と 書きます。 よく 切れそう。~さんまは「あきの かたなの さかな」 と かきます。 よく きれそう。~Sanma is written “autumn sword fish”. Sharp!~Sanma se escribe «pez espada de otoño». ¡Qué afilado!
「向日葵」は、 日に 向かう 花。 今日は あなたも。~「ひまわり」は、 ひ に むかう はな。 きょうは あなた も。~向日葵, sunflower, is the flower that faces the sun. Today, so do you.~向日葵, girasol, es la flor que mira al sol. Hoy, tú también.
「海月」は 海の 月。 くらげと 読みます。~「くらげ」は うみの つき。 くらげ と よみます。~海月, “sea moon”, is read kurage: jellyfish.~海月, «luna de mar», se lee kurage: medusa.
「流石」と 書いて「さすが」。 さすが、 あなたです。~「さすが」 と かいて「さすが」。 さすが、 あなたです。~流石 is read sasuga: “just what I’d expect of you”.~流石 se lee sasuga: «no esperaba menos de ti».
「美味しい」は「美しい 味」と 書きます。~「おいしい」は「うつくしい あじ」 と かきます。~美味しい, delicious, is written “beautiful taste”.~美味しい, delicioso, se escribe «sabor hermoso».
「お疲れさま」は、 がんばった 人への 花束です。~「おつかれさま」は、 がんばった ひと へ の はなたばです。~“Otsukaresama” is a bouquet for someone who worked hard. It’s yours.~«Otsukaresama» es un ramo para quien se ha esforzado. Es para ti.
「いってきます」には、「帰って きます」が 入って います。~「いってきます」 には、「かえって きます」が はいって います。~“Ittekimasu” has a promise inside: I’ll go, and I’ll come back.~«Ittekimasu» lleva dentro una promesa: me voy, y volveré.
「懐かしい」と 感じる 日本語が、 もう ありますか。~「なつかしい」 と かんじる にほんごが、 もう ありますか。~Is there a Japanese word that already makes you nostalgic?~¿Hay ya alguna palabra japonesa que te dé nostalgia?`;
export const POOL = TEXT.split('\n').map(cut);
// ---------- which line comes next. s: { said: how many of the pool he has heard, marks: the numbers already celebrated }. After the pool come other sentences and then words (more), so he never hears the same thing twice
export const next = (s, n) => { if (MARKS[n] && !s.marks.includes(n)) { s.marks.push(n); return s.last = 'm' + n } return s.last = 'p' + s.said++ };
const STEP = 89; // the pool is walked in long strides, so that proverbs, poems and jokes come mixed
export const line = (id, more = () => null) => { if (!/^[mp]\d+$/.test(id || '')) return null; const i = +id.slice(1); return id[0] === 'm' ? MARKS[i] || null : i < POOL.length ? POOL[(i * STEP) % POOL.length] : more(i - POOL.length) };
