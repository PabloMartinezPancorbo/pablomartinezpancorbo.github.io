// Everything the traveller can wear, carry, eat or learn: the shops, the goods, and what the shopkeepers say.
// Coins are worked out from the study record: they are never stored, only what was spent is.
(function (root) {
  // tier: how far along the road a shop opens. 0 kana, 1 N5, 2 N4, 3 and 4 N3, 5 and 6 N2, 7 and 8 N1, 9 the whole road walked
  const SHOPS = `chaya|0|茶屋|ちゃや|Tea house|Casa de té
hakimono|0|履物屋|はきものや|Sandal maker|Tienda de calzado
komono|0|小間物屋|こまものや|Charms and bags|Amuletos y bolsas
kasa|1|笠屋|かさや|Hat maker|Sombrerería
gofuku|1|呉服屋|ごふくや|Kimono shop|Tienda de kimonos
men|1|面屋|めんや|Mask carver|Tallador de máscaras
kami|1|髪結い床|かみゆいどこ|Hairdresser|Peluquería
hoju|1|宝珠堂|ほうじゅどう|Wish jewels|Joyas de los deseos
kaji|1|刀鍛冶|かたなかじ|Swordsmith|Forja de espadas
nin|2|忍具屋|にんぐや|Ninja supplies|Artículos ninja
kotto|3|骨董屋|こっとうや|Curiosities|Antigüedades
yohin|4|洋品店|ようひんてん|Western outfitter|Moda occidental
garage|5|単車屋|たんしゃや|Motorcycle garage|Taller de motos
omocha|5|玩具店|おもちゃや|Toy shop|Juguetería
denno|6|電脳街|でんのうがい|Neon market|Mercado de neón`;
  // id|slot|shop|tier|price|Japanese|reading|English|Spanish     price * = a prize for passing that part of the road
  const GOODS = `kitsune|mask|start|0|0|白狐の面|しろぎつねの めん|White fox|Zorro blanco
kurogitsune|mask|start|0|0|黒狐の面|くろぎつねの めん|Black fox|Zorro negro
hannya|mask|start|0|0|般若の面|はんにゃの めん|Hannya, the jealous spirit|Hannya, el espíritu celoso
akaoni|mask|start|0|0|赤鬼の面|あかおにの めん|Red oni|Oni rojo
aooni|mask|start|0|0|青鬼の面|あおおにの めん|Blue oni|Oni azul
tengu|mask|start|0|0|天狗の面|てんぐの めん|Tengu of the mountains|Tengu de la montaña
okame|mask|start|0|0|おかめの面|おかめの めん|Okame, the cheerful face|Okame, la cara alegre
hyottoko|mask|start|0|0|ひょっとこの面|ひょっとこの めん|Hyottoko, the fire blower|Hyottoko, el que sopla el fuego
koomote|mask|start|0|0|小面|こおもて|Ko-omote, a young woman of Noh|Ko-omote, joven del teatro nō
kumadori|mask|start|0|0|隈取の面|くまどりの めん|Kabuki hero|Héroe de kabuki
usagi|mask|men|1|180|兎の面|うさぎの めん|Rabbit|Conejo
neko|mask|men|1|180|猫の面|ねこの めん|Cat|Gato
saru|mask|men|1|220|猿の面|さるの めん|Monkey|Mono
hanagitsune|mask|men|2|320|花狐の面|はなぎつねの めん|Flower fox|Zorro de las flores
okina|mask|men|2|360|翁の面|おきなの めん|Okina, the smiling old man|Okina, el anciano sonriente
karasu|mask|men|2|420|烏天狗の面|からすてんぐの めん|Crow tengu|Tengu cuervo
kurohannya|mask|men|3|600|黒般若の面|くろはんにゃの めん|Black hannya|Hannya negra
shishi|mask|men|3|680|獅子の面|ししの めん|Lion dancer|León danzante
menpo|mask|men|4|900|武者の面頬|むしゃの めんぽお|Samurai war mask|Máscara de guerra samurái
kintsugi|mask|men|5|1400|金継ぎの面|きんつぎの めん|Broken and mended with gold|Rota y reparada con oro
kinkitsune|mask|prize|2|*|黄金の狐|おうごんの きつね|Golden fox|Zorro dorado
kintengu|mask|prize|3|*|黄金の天狗|おうごんの てんぐ|Golden tengu|Tengu dorado
ginokami|mask|prize|4|*|白銀の狼|はくぎんの おおかみ|Silver wolf|Lobo de plata
kinhannya|mask|prize|5|*|黄金の般若|おうごんの はんにゃ|Golden hannya|Hannya dorada
hisui|mask|prize|6|*|翡翠の獅子|ひすいの しし|Jade lion|León de jade
ryu|mask|prize|7|*|黄金の龍|おうごんの りゅう|Golden dragon|Dragón dorado
denki|mask|prize|8|*|電光の狐|でんこうの きつね|Neon fox|Zorro de neón
shura|mask|prize|9|*|極光の鬼|きょっこうの おに|Aurora oni|Oni de la aurora
hagane|mask|men|5|1100|鋼の半面|はがねの はんめん|Steel half mask|Media máscara de acero
okamiago|mask|denno|6|1500|狼の顎|おおかみの あご|Wolf’s jaw|Mandíbula de lobo
dokumasuku|mask|denno|6|1300|防毒マスク|ぼうどく マスク|Respirator|Máscara antigás
denkoago|mask|denno|7|1900|電光の口|でんこうの くち|Mouth of neon|Boca de neón
hada1|skin|start|0|0|磁器色|じきいろ|Porcelain|Porcelana
hada2|skin|start|0|0|桃色|ももいろ|Peach|Melocotón
hada3|skin|start|0|0|小麦色|こむぎいろ|Wheat|Trigo
hada4|skin|start|0|0|蜂蜜色|はちみついろ|Honey|Miel
hada5|skin|start|0|0|飴色|あめいろ|Amber|Ámbar
hada6|skin|start|0|0|栗皮色|くりかわいろ|Chestnut|Castaña
hada7|skin|start|0|0|焦茶色|こげちゃいろ|Deep brown|Marrón oscuro
hada8|skin|start|0|0|黒檀色|こくたんいろ|Ebony|Ébano
hadashi|shoes|start|0|0|裸足|はだし|Bare feet|Descalzo
waraji|shoes|hakimono|0|40|草鞋|わらじ|Straw sandals|Sandalias de paja
zori|shoes|hakimono|0|90|草履|ぞうり|Flat sandals|Sandalias planas
geta|shoes|hakimono|1|150|下駄|げた|Wooden clogs|Zuecos de madera
tabi|shoes|hakimono|2|260|足袋と雪駄|たび と せった|Split-toe socks and fine sandals|Calcetines tabi y sandalias finas
takageta|shoes|hakimono|2|320|一本歯下駄|いっぽんばげた|One-tooth tengu clogs|Zuecos de tengu de un diente
jikatabi|shoes|hakimono|3|480|地下足袋|じかたび|Split-toe work boots|Botas de dedo partido
bootsu|shoes|yohin|4|700|革のブーツ|かわの ブーツ|Leather boots|Botas de cuero
undogutsu|shoes|yohin|5|950|運動靴|うんどうぐつ|Canvas sports shoes|Zapatillas de lona
runner|shoes|yohin|6|1500|厚底ランナー|あつぞこ ランナー|Thick-soled runners|Zapatillas de suela gruesa
yuyami|shoes|yohin|6|1800|夕闇ランナー|ゆうやみ ランナー|Dusk long-distance runners|Zapatillas de fondo del crepúsculo
hacho|shoes|denno|7|2200|波長スニーカー|はちょう スニーカー|Wavelength sneakers|Zapatillas longitud de onda
fuyu|shoes|denno|8|3200|浮遊靴|ふゆうぐつ|Hover shoes|Zapatos flotantes
yaregasa|hat|start|0|0|破れ笠|やぶれがさ|Torn straw hat|Sombrero de paja roto
sugegasa|hat|kasa|1|120|菅笠|すげがさ|New sedge hat|Sombrero de juncia nuevo
takegasa|hat|kasa|2|260|竹編みの笠|たけあみの かさ|Fine bamboo hat|Sombrero fino de bambú
urushi|hat|kasa|3|520|黒漆の笠|くろうるしの かさ|Black lacquer hat|Sombrero lacado negro
shugasa|hat|kasa|4|800|朱塗りの笠|しゅぬりの かさ|Vermilion hat with gold|Sombrero bermellón con oro
kingasa|hat|kasa|5|1600|金箔の笠|きんぱくの かさ|Gold leaf hat|Sombrero de pan de oro
hikarigasa|hat|denno|7|2400|光輪の笠|こうりんの かさ|Halo hat|Sombrero halo
taiyogasa|hat|denno|8|3000|太陽光の笠|たいようこうの かさ|Solar hat|Sombrero solar
nekomimi|hat|omocha|5|700|猫耳ヘッドホン|ねこみみ ヘッドホン|Cat-ear headphones|Auriculares con orejas de gato
nekoatama|hat|omocha|5|900|大きな猫の頭|おおきな ねこの あたま|Giant cat head|Cabeza de gato gigante
kumaatama|hat|omocha|5|900|大きな熊の頭|おおきな くまの あたま|Giant bear head|Cabeza de oso gigante
onigiriatama|hat|omocha|5|700|おにぎりの頭|おにぎりの あたま|Rice ball head|Cabeza de bola de arroz
ebiatama|hat|omocha|6|800|海老天の頭|えびてんの あたま|Fried prawn head|Cabeza de gamba frita
dennobuto|hat|denno|6|1700|電脳ヘルメット|でんのう ヘルメット|Cyber helmet|Casco cibernético
onibuto|hat|denno|7|2500|鬼のヘルメット|おにの ヘルメット|Oni helmet|Casco de oni
hikaributo|hat|denno|8|3200|光速ヘルメット|こうそく ヘルメット|Light-speed helmet|Casco velocidad luz
boro|outfit|start|0|0|ぼろ着|ぼろぎ|Worn-out rags|Harapos
momen|outfit|gofuku|1|160|木綿の着物|もめんの きもの|Plain cotton kimono|Kimono sencillo de algodón
tabishozoku|outfit|gofuku|1|320|旅装束|たびしょうぞく|Traveller’s cloak|Capa de viajero
aizome|outfit|gofuku|2|520|藍染の袴|あいぞめの はかま|Indigo hakama|Hakama índigo
haori|outfit|gofuku|3|850|紋付羽織|もんつき はおり|Crested haori coat|Haori con emblema
yoroi|outfit|gofuku|4|1500|武者鎧|むしゃ よろい|Samurai armour|Armadura samurái
nishiki|outfit|gofuku|5|2200|錦の陣羽織|にしきの じんばおり|Brocade war coat|Abrigo de brocado
manto|outfit|yohin|4|1100|学生マント|がくせい マント|Student’s cape, 1910s|Capa de estudiante, años 1910
sukajan|outfit|yohin|5|1300|スカジャン|スカジャン|Embroidered satin jacket|Chaqueta de satén bordada
tekku|outfit|yohin|6|1900|黒のテックウェア|くろの テックウェア|Black techwear|Ropa técnica negra
saiba|outfit|denno|7|3200|電脳コート|でんのう コート|Cyberpunk coat|Abrigo ciberpunk
yako|outfit|tama|5|0|夜行の衣|やこうの ころも|Suit of the night march|Traje de la marcha nocturna
neo|outfit|denno|7|3600|ネオ江戸|ネオ えど|Neo-Edo streetwear|Moda urbana neo-Edo
sora|outfit|denno|8|4200|太陽の衣|たいようの ころも|Solarpunk robe|Túnica solarpunk
suihei|outfit|yohin|5|1500|水兵襟の上着|すいへいえりの うわぎ|Sailor-collar jacket|Chaqueta de cuello marinero
meido|outfit|omocha|5|1400|喫茶店の制服|きっさてんの せいふく|Café apron dress|Uniforme de cafetería
kyoryu|outfit|omocha|5|1200|恐竜の着ぐるみ|きょうりゅうの きぐるみ|Dinosaur costume|Disfraz de dinosaurio
neonbomba|outfit|denno|6|2100|ネオンジャンパー|ネオン ジャンパー|Neon bomber jacket|Cazadora de neón
keiko|outfit|denno|6|1900|蛍光レインコート|けいこう レインコート|Fluorescent raincoat|Impermeable fluorescente
denko|outfit|denno|7|3600|電光スーツ|でんこう スーツ|Suit of light lines|Traje de líneas de luz
gaikokkaku|outfit|denno|8|4800|外骨格スーツ|がいこっかく スーツ|Powered exosuit|Exoesqueleto
nagagami|hair|start|0|0|結び髪|むすびがみ|Tied back|Recogido
mijikai|hair|kami|1|60|短髪|たんぱつ|Short cut|Corte corto
chonmage|hair|kami|1|90|髷|まげ|Topknot|Moño alto
oroshi|hair|kami|1|90|下ろし髪|おろしがみ|Long and loose|Largo y suelto
mitsuami|hair|kami|2|140|三つ編み|みつあみ|Braid|Trenza
futatsu|hair|kami|3|160|二つ結び|ふたつむすび|Two tails|Dos coletas
tsunge|hair|kami|4|240|逆立てた髪|さかだてた かみ|Wild spikes|Puntas salvajes
bobu|hair|kami|5|300|おかっぱ|おかっぱ|Sharp bob|Melena recta
togari|hair|kami|5|350|尖った二つ結び|とがった ふたつむすび|Spiked twin tails|Coletas de púas
kariage|hair|kami|6|380|刈り上げ|かりあげ|Undercut|Lados rapados
poni|hair|kami|6|420|高い一つ結び|たかい ひとつむすび|High ponytail|Coleta alta
mohikan|hair|kami|7|480|モヒカン|モヒカン|Mohawk|Cresta
doreddo|hair|kami|7|520|光る編み髪|ひかる あみがみ|Locks with light rings|Rastas con anillos de luz
honoogami|hair|kami|8|640|炎のような髪|ほのおのような かみ|Hair like a flame|Pelo como una llama
kuro|dye|start|0|0|黒髪|くろかみ|Black|Negro
kogecha|dye|start|0|0|焦茶|こげちゃ|Dark brown|Castaño oscuro
kuri|dye|start|0|0|栗色|くりいろ|Chestnut|Castaño
akage|dye|start|0|0|赤毛|あかげ|Red hair|Pelirrojo
kinpatsu|dye|start|0|0|金髪|きんぱつ|Blond|Rubio
gin|dye|kami|2|120|銀色|ぎんいろ|Silver|Plateado
beni|dye|kami|3|160|紅色|べにいろ|Crimson|Carmesí
ai|dye|kami|3|160|藍色|あいいろ|Indigo|Índigo
sakurairo|dye|kami|4|200|桜色|さくらいろ|Cherry pink|Rosa cerezo
hikari|dye|kami|7|900|光る青緑|ひかる あおみどり|Glowing teal|Verde azulado brillante
uraaka|dye|kami|5|350|黒と赤|くろと あか|Black, red inside|Negro con rojo dentro
uraao|dye|kami|5|350|黒と青|くろと あお|Black, blue inside|Negro con azul dentro
uramidori|dye|kami|5|350|黒と緑|くろと みどり|Black, green inside|Negro con verde dentro
keikopinku|dye|kami|6|500|蛍光ピンク|けいこう ピンク|Fluorescent pink|Rosa fluorescente
keikomidori|dye|kami|6|500|蛍光の緑|けいこうの みどり|Fluorescent green|Verde fluorescente
keikoki|dye|kami|6|500|蛍光の黄色|けいこうの きいろ|Fluorescent yellow|Amarillo fluorescente
keikodai|dye|kami|7|600|蛍光オレンジ|けいこう オレンジ|Fluorescent orange|Naranja fluorescente
keikomurasaki|dye|kami|7|600|蛍光の紫|けいこうの むらさき|Fluorescent purple|Morado fluorescente
gyakko|dye|kami|7|900|ネオン二色|ネオン にしょく|Two-tone neon|Neón de dos tonos
niji|dye|kami|8|1200|虹色のネオン|にじいろの ネオン|Rainbow neon|Neón arcoíris
tsue|sword|start|0|0|木の枝|きの えだ|A stick|Un palo
bokuto|sword|kaji|1|90|木刀|ぼくとう|Wooden kendo sword|Espada de kendo de madera
mizu|sword|kaji|1|380|水の刀|みずの かたな|Water blade|Hoja de agua
katana|sword|kaji|2|700|鉄の刀|てつの かたな|Iron katana|Katana de hierro
kaze|sword|kaji|2|750|風の刀|かぜの かたな|Wind blade|Hoja de viento
honoo|sword|kaji|3|900|炎の刀|ほのおの かたな|Flame blade|Hoja de llama
kaminari|sword|kaji|3|1000|雷の刀|かみなりの かたな|Thunder blade|Hoja del trueno
yuki|sword|kaji|4|1200|雪の刀|ゆきの かたな|Snow blade|Hoja de nieve
hana|sword|kaji|5|1400|花の刀|はなの かたな|Blossom blade|Hoja de flores
tsuki|sword|kaji|6|1800|月の刀|つきの かたな|Moon blade|Hoja de luna
kosen|sword|tama|5|0|光線銃|こうせんじゅう|Ray gun|Pistola de rayos
hikariken|sword|denno|7|2800|光子刀|こうしとう|Photon blade|Hoja de fotones
kidanju|sword|denno|6|2800|電磁ライフル|でんじ ライフル|Rail rifle|Rifle electromagnético
purizumu|sword|denno|8|4600|虹の大砲|にじの たいほう|Prism cannon|Cañón prisma
mukade|sword|kaji|5|2600|百足丸|むかでまる|Centipede blade|Hoja ciempiés
tsugi|sword|kaji|7|5000|継ぎ太刀|つぎたち|Mended greatsword|Espadón reparado con oro
furoshiki|bag|komono|0|50|風呂敷包み|ふろしきづつみ|Cloth bundle|Hatillo de tela
kinchaku|bag|komono|1|130|肩かけ袋|かたかけ ぶくろ|Side bag|Bolsa cruzada
kago|bag|komono|2|220|背負い籠|せおいかご|Basket for the back|Cesta para la espalda
kusuri|bag|komono|3|420|薬箱|くすりばこ|Medicine pedlar’s chest|Cofre de boticario
ryukku|bag|yohin|5|800|革のリュック|かわの リュック|Leather rucksack|Mochila de cuero
soraryukku|bag|denno|7|1900|発光リュック|はっこう リュック|Light-up rucksack|Mochila luminosa
raiju|ride|garage|5|3000|雷獣|らいじゅう|Thunder beast motorcycle|Moto bestia del trueno
kawasemi|ride|garage|6|3800|翡翠|かわせみ|Kingfisher motorcycle|Moto martín pescador
byakko|ride|garage|7|6000|白虎|びゃっこ|White tiger motorcycle|Moto tigre blanco
yata|ride|garage|8|8000|八咫烏|やたがらす|Three-legged crow motorcycle|Moto cuervo de tres patas
kurogane|ride|garage|7|7000|黒鉄|くろがね|Black iron, the heavy one|Hierro negro, la pesada
suzaku|ride|garage|7|9000|朱雀|すざく|Vermilion bird, long and low|Pájaro bermellón, larga y baja
suisei|ride|garage|8|12000|彗星|すいせい|Comet, wheels of light|Cometa, ruedas de luz
suzu|charm|komono|0|30|鈴|すず|Little bell|Cascabel
omamori|charm|komono|0|60|お守り|おまもり|Luck charm|Amuleto de la suerte
hyotan|charm|komono|1|80|瓢箪|ひょうたん|Drinking gourd|Calabaza para beber
manekineko|charm|komono|2|200|招き猫|まねきねこ|Lucky cat|Gato de la suerte
shuriken|charm|nin|2|240|手裏剣|しゅりけん|Throwing stars|Estrellas arrojadizas
magatama|charm|kotto|3|300|勾玉|まがたま|Curved jade bead|Cuenta curva de jade
fuda|charm|kotto|3|360|呪符|じゅふ|Sealing talismans|Talismanes de sello
fuinbako|charm|kotto|4|500|封印の箱|ふういんの はこ|Box that must stay sealed|Caja que no debe abrirse
goshikidama|charm|kotto|4|700|五色の玉|ごしきの たま|Orbs of five colours|Orbes de cinco colores
tamasagashi|charm|kotto|5|900|玉さがし鏡|たまさがし かがみ|Orb-finding mirror|Espejo buscador de orbes
hanafuda|charm|omocha|5|300|花札|はなふだ|Flower cards|Cartas de flores
manhoru|charm|omocha|5|350|マンホールカード|マンホール カード|Manhole cover cards|Cartas de tapas de alcantarilla
sumaho|charm|omocha|5|1200|携帯電話|けいたい でんわ|Mobile phone, with apps in Japanese|Teléfono móvil, con apps en japonés
gemuki|charm|omocha|5|800|携帯ゲーム機|けいたい ゲームき|Pocket game console|Consola de bolsillo
figyua|charm|omocha|5|650|侍フィギュア|さむらい フィギュア|Samurai figurine|Figura de samurái
shikidama|charm|omocha|6|900|式神カプセル|しきがみ カプセル|Paper-spirit capsule|Cápsula de espíritu de papel
denshi|charm|omocha|6|950|電子の相棒|でんしの あいぼう|Digital companion|Compañero digital
doron|charm|denno|7|1700|狐ドローン|きつね ドローン|Fox drone|Dron zorro
shunshin|trick|nin|2|400|瞬身の巻物|しゅんしんの まきもの|Scroll: vanish and reappear|Pergamino: desaparecer y reaparecer
kawarimi|trick|nin|2|500|分身丸太の巻物|ぶんしん まるたの まきもの|Scroll: copies that turn to logs|Pergamino: copias que se vuelven troncos
shurikentrick|trick|nin|3|450|手裏剣投げの巻物|しゅりけん なげの まきもの|Scroll: throwing stars|Pergamino: lanzar estrellas
fukyu|trick|nin|3|800|渦玉の巻物|うずだまの まきもの|Scroll: whirling orb|Pergamino: orbe giratorio
ryujin|trick|nin|6|1600|水龍の巻物|すいりゅうの まきもの|Scroll: water dragon|Pergamino: dragón de agua
hoju1|gem|hoju|1|250|赤い宝珠|あかい ほうじゅ|Red wish jewel|Joya roja de los deseos
hoju2|gem|hoju|1|300|橙色の宝珠|だいだいいろの ほうじゅ|Orange wish jewel|Joya naranja de los deseos
hoju3|gem|hoju|2|400|黄色い宝珠|きいろい ほうじゅ|Yellow wish jewel|Joya amarilla de los deseos
hoju4|gem|hoju|3|500|緑の宝珠|みどりの ほうじゅ|Green wish jewel|Joya verde de los deseos
hoju5|gem|hoju|4|650|水色の宝珠|みずいろの ほうじゅ|Pale blue wish jewel|Joya celeste de los deseos
hoju6|gem|hoju|5|800|青い宝珠|あおい ほうじゅ|Blue wish jewel|Joya azul de los deseos
hoju7|gem|hoju|6|1000|紫の宝珠|むらさきの ほうじゅ|Purple wish jewel|Joya morada de los deseos
mizunomi|food|chaya|0|5|水|みず|Water|Agua
ryokucha|food|chaya|0|10|緑茶|りょくちゃ|Green tea|Té verde
onigiri|food|chaya|0|12|おにぎり|おにぎり|Rice ball|Bola de arroz
mochi|food|chaya|0|15|餅|もち|Rice cake|Mochi
dango|food|chaya|1|18|団子|だんご|Dumplings on a stick|Dango
makizushi|food|chaya|1|25|巻き寿司|まきずし|Maki rolls|Rollos maki
soba|food|chaya|2|30|蕎麦|そば|Buckwheat noodles|Fideos de trigo sarraceno
unagi|food|chaya|3|60|鰻重|うなじゅう|Grilled eel on rice|Anguila sobre arroz
ramen|food|chaya|5|50|ラーメン|ラーメン|Ramen|Ramen
kaiseki|food|chaya|3|*|黄金の懐石|おうごんの かいせき|Golden feast|Banquete dorado
kintaiyaki|food|chaya|5|*|黄金の鯛焼き|おうごんの たいやき|Golden taiyaki|Taiyaki dorado
kinsoba|food|chaya|7|*|金箔そば|きんぱく そば|Gold leaf soba|Soba con pan de oro
daruma|charm|renzoku|0|+7|七転びだるま|ななころび だるま|Seven-falls daruma|Daruma de las siete caídas
asayake|dye|renzoku|0|+14|朝焼け色|あさやけいろ|Daybreak hair|Pelo de amanecer
hanagasa|hat|renzoku|0|+30|満月の花笠|まんげつの はながさ|Full moon flower hat|Sombrero de flores de luna llena
senbazuru|bag|renzoku|0|+60|千羽鶴|せんばづる|Thousand cranes|Mil grullas
hoshigeta|shoes|renzoku|0|+90|星あかりの下駄|ほしあかりの げた|Starlight clogs|Zuecos de luz de estrellas
hotaru|charm|renzoku|0|+120|蛍籠|ほたるかご|Firefly cage|Jaula de luciérnagas
yozakura|outfit|renzoku|0|+180|夜桜の衣|よざくらの ころも|Night blossom robes|Ropas de cerezo nocturno
hoo|bag|renzoku|0|+365|鳳凰の翼|ほうおうの つばさ|Phoenix wings|Alas de fénix
ryunoko|charm|renzoku|0|+730|龍の子|りゅうの こ|Baby dragon|Cría de dragón
amanogawa|outfit|renzoku|0|+1095|天の川の衣|あまのがわの ころも|Milky Way robes|Ropas de la Vía Láctea
sobabou|hat|matsuri|0|@omisoka|年越しそばの帽子|としこしそばの ぼうし|Noodle bowl hat|Sombrero de fideos
joyanokane|charm|matsuri|0|@omisoka2|除夜の鐘|じょやの かね|Year-end bell|Campana de fin de año
kagamimochi|hat|matsuri|0|@shogatsu|鏡餅の冠|かがみもちの かんむり|New Year rice cake crown|Corona de mochi de Año Nuevo
hatsuhinode|outfit|matsuri|0|@shogatsu2|初日の出の衣|はつひのでの ころも|First sunrise robes|Ropas del primer amanecer
oninotsuno|hat|matsuri|0|@setsubun|鬼の角|おにの つの|Demon horns|Cuernos de demonio
fukumame|charm|matsuri|0|@setsubun2|福豆の枡|ふくまめの ます|Box of lucky beans|Caja de judías de la suerte
hinakanmuri|hat|matsuri|0|@hina|雛の冠|ひなの かんむり|Doll’s crown|Corona de muñeca
juunihitoe|outfit|matsuri|0|@hina2|十二単|じゅうにひとえ|Twelve-layer robes|Ropas de doce capas
sakurakanmuri|hat|matsuri|0|@hanami|桜の花冠|さくらの はなかんむり|Cherry blossom crown|Corona de cerezo
sakuraeda|bag|matsuri|0|@hanami2|桜の枝|さくらの えだ|Branch of blossom|Rama de cerezo
kabutoori|hat|matsuri|0|@gw|新聞紙の兜|しんぶんしの かぶと|Newspaper helmet|Casco de papel de periódico
koinobori|bag|matsuri|0|@gw2|鯉のぼり|こいのぼり|Carp streamers|Carpas al viento
kaerubou|hat|matsuri|0|@tsuyu|蛙の雨帽子|かえるの あまぼうし|Frog rain hat|Gorro de rana para la lluvia
teruteru|charm|matsuri|0|@tsuyu2|てるてる坊主|てるてるぼうず|Fair weather doll|Muñeco del buen tiempo
hoshikazari|hat|matsuri|0|@tanabata|星の髪飾り|ほしの かみかざり|Crown of stars|Corona de estrellas
negaizasa|bag|matsuri|0|@tanabata2|願いの笹|ねがいの ささ|Wishing bamboo|Bambú de los deseos
uchiwamaki|hat|matsuri|0|@hanabi|祭りの鉢巻|まつりの はちまき|Festival headband|Cinta de fiesta
hanabiyukata|outfit|matsuri|0|@hanabi2|花火の浴衣|はなびの ゆかた|Firework kimono|Kimono de fuegos artificiales
chochinkasa|hat|matsuri|0|@obon|提灯の笠|ちょうちんの かさ|Lantern hat|Sombrero de farolillos
kyuriuma|charm|matsuri|0|@obon2|きゅうりの馬|きゅうりの うま|Cucumber horse|Caballo de pepino
tsukiusagi|hat|matsuri|0|@tsukimi|月うさぎの耳|つきうさぎの みみ|Moon rabbit ears|Orejas del conejo lunar
tsukimidango|charm|matsuri|0|@tsukimi2|月見団子|つきみ だんご|Moon-viewing dumplings|Dango de luna
kabochaatama|hat|matsuri|0|@halloween|南瓜の頭|かぼちゃの あたま|Pumpkin head|Cabeza de calabaza
majomanto|outfit|matsuri|0|@halloween2|魔女の外套|まじょの マント|Witch’s cloak|Capa de bruja
ohanakanzashi|hat|matsuri|0|@shichigosan|花かんざし|はなかんざし|Flower hairpins|Horquillas de flores
chitoseame|charm|matsuri|0|@shichigosan2|千歳飴|ちとせあめ|Thousand-year sweets|Caramelos de los mil años
momijikanmuri|hat|matsuri|0|@koyo|紅葉の冠|もみじの かんむり|Maple crown|Corona de arce
momijigoromo|outfit|matsuri|0|@koyo2|紅葉の衣|もみじの ころも|Autumn robes|Ropas de otoño
santabou|hat|matsuri|0|@xmas|サンタの帽子|サンタの ぼうし|Santa hat|Gorro de Papá Noel
okurimono|bag|matsuri|0|@xmas2|贈り物の袋|おくりものの ふくろ|Sack of presents|Saco de regalos`;
  // what is said at the counter: [who speaks, right answer, wrong, wrong, meaning of the right answer in English, in Spanish]
  const TALK = [
    [['You want this one. What do you say?', 'これを ください。', 'おはよう ございます。', 'これは なんですか。', 'This one, please.', 'Este, por favor.'], ['You want to know the price.', 'いくらですか。', 'なんじですか。', 'どこですか。', 'How much is it?', '¿Cuánto cuesta?'], ['Someone gives you your things. Thank them.', 'ありがとう ございます。', 'ごめんなさい。', 'いただきます。', 'Thank you.', 'Gracias.'], ['You want one of them.', 'ひとつ ください。', 'ひとりです。', 'いちじです。', 'One, please.', 'Uno, por favor.'], ['You want two.', 'ふたつ ください。', 'ふたりです。', 'ふつかです。', 'Two, please.', 'Dos, por favor.'], ['You want to see that one over there.', 'あれを みせて ください。', 'あれを たべて ください。', 'ここに きて ください。', 'Please show me that one.', 'Enséñeme aquel, por favor.'], ['You like it.', 'これが すきです。', 'これが きらいです。', 'これは ほんです。', 'I like this one.', 'Me gusta este.'], ['You call the shopkeeper.', 'すみません。', 'おやすみなさい。', 'ただいま。', 'Excuse me.', 'Disculpe.']],
    [['You would like to try it on.', '着てみてもいいですか。', '着なければなりませんか。', '着たことがありますか。', 'May I try it on?', '¿Puedo probármelo?'], ['It’s a little big for you.', 'もう少し小さいのはありますか。', 'もう少し大きいのはありますか。', 'もう少し高いのはありますか。', 'Do you have a smaller one?', '¿Tiene uno más pequeño?'], ['You’ve made up your mind.', 'これにします。', 'これになります。', 'これがします。', 'I’ll take this one.', 'Me llevo este.'], ['You’d like it wrapped.', '包んでいただけませんか。', '包んであげませんか。', '包んではいけませんか。', 'Could you wrap it for me?', '¿Me lo puede envolver?'], ['It costs too much for you.', '高すぎて買えません。', '安すぎて売れません。', '高くて買いやすいです。', 'It’s too expensive for me.', 'Es demasiado caro para mí.'], ['You ask if there are other colours.', '他の色もありますか。', '他の人もいますか。', '色が変わりますか。', 'Are there other colours?', '¿Hay otros colores?']],
    [['お店の人「何かお探しでしょうか。」', 'いえ、ちょっと見ているだけです。', 'はい、お探しになっています。', 'いえ、お見えになりました。'], ['お店の人「お会計は別々になさいますか。」', '一緒でお願いします。', '一緒になさいます。', '別々でいらっしゃいます。'], ['お店の人「贈り物用にお包みしましょうか。」', 'お願いできますか。', 'お包みになります。', '贈られてしまいました。'], ['お店の人「あいにく品切れでして。」', 'いつ頃入荷しますか。', 'では、二つください。', 'どうぞ召し上がれ。'], ['お店の人「お気に召しましたか。」', 'ええ、とても気に入りました。', 'ええ、お気に召しました。', 'いいえ、気にしません。'], ['お店の人「袋はご利用ですか。」', 'いえ、そのままで結構です。', 'いえ、袋が結構です。', 'はい、ご利用になります。']],
    [['店主「保証書をお付けいたしますので、少々お待ちいただけますか。」', '承知しました。お手数をおかけします。', 'お待ちになっております。', '保証には及びません、とお伝えください。'], ['店主「これは一点物でございまして。」', '道理で、見事な出来栄えですね。', 'では、同じ物を十点ほど。', '一点では負けてしまいますね。'], ['店主「お値段の方は、これが精一杯でして。」', 'では、そのお値段でいただきます。', '精一杯頑張ってください。', 'それは値が張らなくて残念です。'], ['店主「この品の良さがおわかりとは、お目が高い。」', 'いえいえ、お恥ずかしい限りです。', 'ええ、背は高い方です。', '目には自信がございまして、二・〇です。'], ['店主「またのお越しをお待ちしております。」', 'ええ、ぜひまた寄らせていただきます。', 'では、お越しになります。', 'お待ちくださいませ。']]
  ];
  // [welcome, buy, thanks] per stage: Japanese, then English and Spanish for the first two
  const LINES = [[['いらっしゃいませ！', 'Welcome!', '¡Bienvenido!'], ['かいます', 'Buy', 'Comprar'], ['ありがとう ございました！', 'Thank you very much!', '¡Muchas gracias!'], ['おかねが たりません。', 'Not enough money.', 'No tienes bastante dinero.']], [['いらっしゃいませ。何が欲しいですか。', 'Welcome. What would you like?', 'Bienvenido. ¿Qué desea?'], ['買う', 'Buy', 'Comprar'], ['ありがとうございました。また来てください。', 'Thank you. Please come again.', 'Gracias. Vuelva pronto.'], ['お金が足りません。', 'Not enough money.', 'No tienes bastante dinero.']], [['いらっしゃいませ。何かお探しでしょうか。'], ['購入する'], ['お買い上げ、ありがとうございました。'], ['所持金が足りません。']], [['ようこそお越しくださいました。どうぞごゆっくりご覧くださいませ。'], ['買い求める'], ['誠にありがとうございます。またのお越しを心よりお待ちしております。'], ['恐れ入りますが、残高が不足しております。']]];
  const SLOTS = ['mask', 'skin', 'hat', 'hair', 'dye', 'outfit', 'shoes', 'sword', 'bag', 'charm', 'ride', 'trick'], NONE = { mask: 'kitsune', skin: 'hada3', hat: 'yaregasa', hair: 'nagagami', dye: 'kuro', outfit: 'boro', shoes: 'hadashi', sword: 'tsue', bag: '', charm: '', ride: '', trick: '' };
  const shops = SHOPS.split('\n').map(l => { const [id, tier, jp, kana, en, es] = l.split('|'); return { id, tier: +tier, jp, kana, en, es } });
  const goods = GOODS.split('\n').map(l => { const [id, slot, shop, tier, price, jp, kana, en, es] = l.split('|'); return { id, slot, shop, tier: +tier, prize: price === '*', days: price[0] === '+' ? +price.slice(1) : 0, fest: price[0] === '@' ? price.slice(1) : '', price: /^[*+@]/.test(price) ? 0 : +price, jp, kana, en, es } }), byId = Object.fromEntries(goods.map(g => [g.id, g]));

  const fresh = () => ({ own: [], wear: {}, spent: 0, bonus: 0, meal: '', eaten: 0, chosen: false, lang: '', tongue: '' }), whole = x => Number.isInteger(x) && x >= 0 && x < 1e9;
  function read(k) { const o = fresh(); if (!k || typeof k !== 'object') return o; if (Array.isArray(k.own)) o.own = [...new Set(k.own.filter(x => byId[x]))]; for (const s of SLOTS) { const w = k.wear?.[s]; if (w === '' ? !NONE[s] : byId[w]?.slot === s) o.wear[s] = w } for (const n of ['spent', 'bonus', 'eaten']) if (whole(k[n])) o[n] = k[n]; if (byId[k.meal]?.slot === 'food') o.meal = k.meal; o.chosen = k.chosen === true; if (k.lang === 'es' || k.lang === 'en') o.lang = k.lang; if (/^(en|es|fr|it|de|ru|ar|he|hi|zh|ko|th|sw)$/.test(k.tongue || '')) o.tongue = k.tongue; const f = readFace(k.face); if (f) o.face = f; const b = k.body; if (b && ['neutral', 'female', 'male'].includes(b.type) && ['skinny', 'slim', 'average', 'athletic', 'muscular'].includes(b.build)) o.body = { type: b.type, build: b.build }; return o }
  // a head of his own (see ownhead.js). r: what differs from the standard build; anything odd is left out
  function readFace(f) { if (!f || typeof f !== 'object' || !f.r || typeof f.r !== 'object') return null; const o = { on: f.on === true, mask: ['face', 'side', 'off'].includes(f.mask) ? f.mask : 'face', hat: f.hat !== false, dye: f.dye !== false, old: f.old === true, mood: typeof f.mood === 'string' ? f.mood.slice(0, 20) : 'Neutral', r: {} }; for (const [n, v] of Object.entries(f.r).slice(0, 120)) if (/^\w{1,20}$/.test(n) && n !== '__proto__' && (typeof v === 'boolean' || typeof v === 'number' && Math.abs(v) < 1e5 || typeof v === 'string' && v.length < 41 || Array.isArray(v) && v.length < 9 && v.every(x => typeof x === 'string' && x.length < 41))) o.r[n] = v; return o }
  // points come from study; a stamp and a passed barrier bring more
  const earned = (points, stamps, gates, k) => Math.floor(points / 2) + stamps * 30 + gates * 250 + k.bonus, purse = (points, stamps, gates, k) => Math.max(0, earned(points, stamps, gates, k) - k.spent);
  // the stick is only for someone with nothing better
  const armed = k => k.own.some(x => byId[x]?.slot === 'sword'), has = (k, g, tier) => g.id === 'tsue' ? !armed(k) : g.shop === 'start' || (g.prize ? tier >= g.tier : k.own.includes(g.id)), open = (g, tier) => g.shop !== 'start' && g.shop !== 'tama' && !g.prize && !g.days && !g.fest && tier >= g.tier;
  const bestSword = k => k.own.filter(x => byId[x]?.slot === 'sword' && x !== 'kosen').sort((a, b) => byId[b].tier - byId[a].tier)[0] || 'tsue', worn = k => ({ ...NONE, ...k.wear, ...((k.wear.sword || 'tsue') === 'tsue' && armed(k) && { sword: bestSword(k) }), ...k.face?.on && { face: k.face }, ...k.body && { body: k.body } }), stage = tier => tier < 2 ? 0 : tier < 3 ? 1 : tier < 7 ? 2 : 3;
  function buy(k, id, coins, tier) { const g = byId[id]; if (g?.slot === 'food' && g.prize && tier >= g.tier && !k.meal) { k.meal = id; return true } if (!g || !open(g, tier) || coins < g.price || (g.slot !== 'food' && has(k, g, tier)) || (g.slot === 'food' && k.meal)) return false; k.spent += g.price; if (g.slot === 'food') k.meal = id; else { k.own.push(id); if (g.slot !== 'gem') k.wear[g.slot] = id } return true }
  // gifts for days in a row: never sold, never won by passing a level. Gives every one due after n days, once
  const GIFTS = goods.filter(g => g.days).sort((a, b) => a.days - b.days), gifts = (k, n) => { const l = GIFTS.filter(g => g.days <= n && !k.own.includes(g.id)).map(g => g.id); k.own.push(...l); return l };
  // gifts of the festivals (fest.js): the first for its game, the second for coming back while it lasts. Gives it once
  const feast = (k, key) => { const g = goods.find(g => g.fest === key); if (!g || k.own.includes(g.id)) return null; k.own.push(g.id); return g };
  // the seven jewels: which are his, and letting them go once the wishes are made
  const gems = k => goods.filter(g => g.slot === 'gem').map(g => k.own.includes(g.id)), spendGems = k => { k.own = k.own.filter(id => byId[id].slot !== 'gem') };
  // a meal pays off after the next lesson or review: twice its price, or 60 for a golden one
  const digest = k => { const g = byId[k.meal]; if (!g) return 0; const n = g.prize ? 60 : g.price * 2; k.bonus += n; k.eaten++; k.meal = ''; return n };

  const ROMA = { きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo', しゃ: 'sha', しゅ: 'shu', しょ: 'sho', ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho', にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo', ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo', みゃ: 'mya', みゅ: 'myu', みょ: 'myo', りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo', ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo', じゃ: 'ja', じゅ: 'ju', じょ: 'jo', びゃ: 'bya', びゅ: 'byu', びょ: 'byo', ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo', てぃ: 'ti', でぃ: 'di', ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo', うぇ: 'we', うぃ: 'wi' };
  { const rows = ['a i u e o', 'ka ki ku ke ko', 'sa shi su se so', 'ta chi tsu te to', 'na ni nu ne no', 'ha hi fu he ho', 'ma mi mu me mo', 'ya yu yo', 'ra ri ru re ro', 'wa wo n', 'ga gi gu ge go', 'za ji zu ze zo', 'da ji zu de do', 'ba bi bu be bo', 'pa pi pu pe po'].join(' ').split(' '); [...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ'].forEach((c, i) => ROMA[c] = rows[i]) }
  function sound(t) { const s = [...t].map(c => c >= 'ァ' && c <= 'ヶ' ? String.fromCharCode(c.charCodeAt(0) - 96) : c).join(''); let out = '', dbl = false; for (let i = 0; i < s.length; i++) { const two = s.slice(i, i + 2); if (s[i] === 'っ') { dbl = true; continue } if (s[i] === 'ー') { out += out.slice(-1); continue } let r = ROMA[two]; if (r) i++; else r = ROMA[s[i]] ?? ({ '。': '.', '、': ',', '！': '!', '？': '?' }[s[i]] || s[i]); if (dbl) { r = (r.startsWith('ch') ? 't' : r[0]) + r; dbl = false } out += r } return out }
  // particles are written apart, and as they sound: は wa, へ e, を o
  const PART = { は: 'wa', へ: 'e', を: 'o', が: 'ga', に: 'ni', の: 'no' }, KEEP = /^(この|その|あの|どの|.*もの|.*おに|かに|さすが|あけぼの|おおきに)$/, ALONE = { は: 'wa', へ: 'e', を: 'o', では: 'dewa', には: 'ni wa' };
  const romaji = t => t.replace(/([^ 「])「/g, '$1 「').replace(/」(?=[ぁ-んァ-ヶ])/g, '」 ').split(' ').map(w => { const [, q9, a, b] = w.match(/^(「*)(.*?)([。、！？…「」]*)$/); let x; if (q9) return '“' + romaji(a + b).replace(/」/g, '”'); if (ALONE[a]) x = ALONE[a]; else if (/^(こんにち|こんばん|では$)/.test(a)) x = sound(a.slice(0, -1)) + 'wa'; else if (a.length > 1 && PART[a.at(-1)] && !KEEP.test(a)) x = sound(a.slice(0, -1)) + ' ' + PART[a.at(-1)]; else x = sound(a).replace(/^(kore|are|sore|doko|kocchi)(wa|ga)?(nan|dou|doko)/, (m, p, q, r) => p + (q ? ' ' + q : '') + ' ' + r).replace(/^koreha/, 'kore wa ').replace(/(\w)desu(ka|ne|yo)?$/, (m, p, q) => p + ' desu' + (q ? ' ' + q : '')).replace(/^desu(ka|ne|yo)$/, 'desu $1').replace(/masu(ka|ne|yo)$/, 'masu $1').replace(/masen(ka)$/, 'masen $1'); return x + sound(b) }).join(' ').replace(/  +/g, ' ').replace(/「/g, '“').replace(/」/g, '”').replace(/ ([.,!?])/g, '$1');
  const KN = '〇一二三四五六七八九'; function kanjiNumber(n) { if (!n) return KN[0]; let o = ''; for (const [v, u] of [[10000, '万'], [1000, '千'], [100, '百'], [10, '十'], [1, '']]) { const d = Math.floor(n / v); n %= v; if (d) o += (d === 1 && v > 1 && v < 10000 ? '' : d > 9 ? kanjiNumber(d) : KN[d]) + u } return o }
  const api = { GIFTS, gifts, feast, SHOPS: shops, GOODS: goods, SLOTS, TALK, LINES, byId, fresh, read, earned, purse, has, open, worn, stage, buy, gems, spendGems, digest, romaji, kanjiNumber };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Goods = api;
})(typeof window === 'object' ? window : globalThis);
