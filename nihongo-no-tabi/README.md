# 日本語の旅 (Nihongo no tabi)

Japanese, from kana to JLPT N1.

[Open the app](https://pablomartinezpancorbo.github.io/nihongo-no-tabi/)

Learn kana, N5 and N4 on a 3D walk along the Tokaido, the old road from Edo to Kyoto, then N3 on the Nakasendo, the mountain road back, and N2 on the Narrow Road, the way the poet Bashō walked north, and N1 through modern Japan from Hiroshima to Tokyo. Each station holds a small set of cards, and each barrier is a 20-question test. Study also has every word with search, all the grammar, and real-life documents and politeness scenes.

## How it works

- `jlpt/engine.js`: cards, review dates, questions and tests. Cards come back after 1, 3, 7, 14, 30, 60 and 120 days.
- `jlpt/journey.js` and `journey.css`: the home screen, study sessions, stamp book and navigation.
- `jlpt/data.js`: the words, kanji, grammar, sentences, memory hooks and scenes. Edit the notes in `jlpt/source`, then run `tools/build.py`.
- `jlpt/world.js`: the 3D road, drawn with three.js (kept in `jlpt/vendor`).
- `jlpt/ronin.js`: the traveller, his walk, scarf and sword.
- `jlpt/classes.js`, `jlpt/classes.css`: the classroom. A short lesson comes before the cards of each stop, and all of them are under Study > Lessons. The lessons are in `jlpt/classes/`, one file for each level; `plan.json` says which stop each belongs to. Edit those files directly, and raise the number after `?v=` in `classes.js`.
- `jlpt/snowbed.js`: snow on the ground, in drifts and patches that never repeat, on the northern road and, at Christmas and New Year’s Eve, on every road.
- `jlpt/paving.js`: the road through the towns of N2 and N1: paving stones for feet, a coloured strip for bikes, a line of yellow studs, and signs on the ground every few stops, one set for each path. Riders keep to the bike path.
- `jlpt/clearway.js`: keeps paved side roads clear: whatever a festival would put on one (a bell, a tree, a picnic) stands on its far side instead, and ropes reach across.
- `jlpt/back.js`: the phone’s back button: one level up from whatever is open, and out of the app only from the road, on the second press.
- `jlpt/footprints.js`: the marks he leaves in that snow, on foot, on horseback or on a motorbike. They fill up again within a minute.
- `jlpt/voices.js`, `jlpt/voices.json`, `jlpt/voice/`: recorded voices for the words, kanji and lessons, brought from Japanese Level Up by `tools/voices.mjs`. A recording is named after its text; what has none is read by the phone.
- `jlpt/level.js`, `jlpt/level.css`: the level of each stretch of the road, with its colour, and everything that shows it: the strip along the top, the plate beside the name, the signpost and the card on arrival.
- `jlpt/manga.js`, `jlpt/manga.css`: a manga page for each stop, with a question or two, on the home card and under Study > Manga. The stories are written in `jlpt/source/manga.txt`; the pages the app reads are in `jlpt/manga/`, one file for each level, with a reading in brackets after every kanji word. The pictures are not files: the game's own people and rooms are photographed on the phone and printed in ink and dots. A new player goes in `CAST`, a new place in `PLACE`.
- `jlpt/pages.js`, `jlpt/pages.css`: a magazine page or a letter to read at each stop from N4 on, with two exam questions, on the home card and under Study > Reading. The texts are written in `jlpt/source/reading.txt`, with the grammar of the stop in `{…}`; the pages the app reads are in `jlpt/pages/`, one file for each level. The photographs come from the press in `manga.js`, printed in colour.
- The doors of the road: the kana barrier is a quiz of 20 questions. Every door from N5 up asks for an exam of its level (`door` in `jlpt/exam.js`), a full one at the end of a level and half of one halfway through it, and opens at `MORE` times the real pass mark, in all and in each section.
- `jlpt/fest.js`, `jlpt/fest.css`: the festivals of the year. `FESTS` says when each one is; its texts are written in `jlpt/source/festivals.txt` and read from `jlpt/festivals.json`. While a festival lasts it has a page, a game and two gifts, and under Games > Festivals any of them can be looked at.
- `jlpt/festdeco.js`: how the road looks during each festival (`DECO`, `SKY`). `jlpt/festart.js`: the picture of its game, which fills up from 0 to 10. `jlpt/festwear.js`: its two gifts, which are listed in `goods.js` with `@name` and `@name2` in place of a price.
- `jlpt/nudge.js`, `jlpt/nudge-words.js`, `jlpt/foxface.js`: reminders. One plan for the next two months (what the fox says, when, and with which face), his lines, and the logo in fourteen moods. `sw.js` shows them in the background; `icons/mood` holds the pictures.
- `jlpt/juice.js`, `jlpt/juice.css`: the feel of the app. It watches every page for right and wrong answers, coins and finished lessons, and adds light, sound and touch. No page has to know about it.
- `jlpt/moto.js`: the four motorcycles, two for N2 and two for N1.
- `jlpt/relics.js`, `jlpt/relicfx.js`: the two great swords of N2 and N1. The first file draws them; the second makes the whip, the giant centipede, the ring of shards and the sword that falls from the sky.
- `jlpt/neo.js`: the wardrobe of the neon city: jackets, helmets, big silly heads, hair, colours that glow, and two rifles. The half masks are in `jlpt/masks.js`, the motorcycles in `jlpt/moto.js`.
- `jlpt/spirits.js`: who an awakened sword brings along: the porcelain fox with nine tails, the storm spirit of the thunder blade, and lightning itself.
- `jlpt/landmarks.js`: the landmark at each stop, built from simple shapes.
- `jlpt/monuments.js`: seventeen real castles, temples and gates, built with their tiles, rafters and railings.
- `jlpt/masks.js`, `jlpt/gear.js`, `jlpt/goods.js`: the masks, everything he can wear, and the shops' stock, prices and talk. All designs are our own.
- `jlpt/shop.js`, `jlpt/studio.js`: the dressing room and the shops. Coins are worked out from the study record, never stored.
- `jlpt/trail.js`: the rules of the journey: stars, titles, obstacles, and every conversation. `jlpt/quest.js` plays them, and `jlpt/people.js` draws the people, spirits and obstacles.
- `jlpt/source/stops.txt`: what each of the 281 stops shows: landmark, light and weather, and its line in Japanese and English. Run `tools/build.py` after a change.
- The words, grammar, exams and games are in the HTML file. Edit a word there and the journey picks it up.

Progress is saved in the browser only. Settings has a backup you can copy.

- `jlpt/visual.js`: kanji that come apart, word pictures and sentence tiles. `tools/strokes.py` builds the stroke files.
- `jlpt/listen.js` and `jlpt/sheets.js`: listening practice and the exam-day cheat sheets.

- `jlpt/source/exam-n4.txt`, `exam-n3.txt`, `exam-n2.txt` and `exam-n1.txt`: the full mock exams. The right answer comes first in each line; `tools/build.py` mixes the options.

- `jlpt/games.js`, `jlpt/exam.js` and `jlpt/play.js`: the eight games, the exam hall, and the sound and sparks they share. Their content is `jlpt/practice.json` and `jlpt/audio`, made by `tools/practice.js`.

- `jlpt/pitch.js` and `jlpt/compare.js`: pitch accent (`jlpt/pitch.json`) and the side-by-side pages. Edit the comparisons in `jlpt/source/compare.json`.

The app used to live at `Language_Learning_Sharing/JLPT_N5N4_Interactive_Cheatsheet_refined-1.html`. That address forwards here, and the earlier history is in that repository.

- `jlpt/library.js`: the kanji library. Its stories, parts and drawings are `sounds.txt`, `parts-see.txt`, `parts-art.txt` and `parts-art-more.txt` in `jlpt/source`; `tools/kanji.py` turns them into `jlpt/kanji.json`. N1 kanji that no listed word uses are in `kanji-n1-more.txt`, and the rarer ones outside the everyday list in `kanji-names.txt`; each line ends with an example word.

There is no build step. Run the checks with `node --test tests/*.test.js`.

- `jlpt/fx.js`: the big effects in the games (the forge hammer, fireworks, the katana, ink, lanterns and the finales for a perfect run). They stay off when the phone asks for less motion.

- `jlpt/motion.js`: the moving pictures. Each grammar pattern has a small scene that acts out its meaning (`moves.txt`: a kind of scene, then its cast), about 590 words act out theirs (`deeds.txt`), and the verb lift shows how each form is made. Scenes play twice, rest on the frame that shows the idea, and stay still if the device asks for less motion.

- `jlpt/body.js`: how a two-legged body moves: planted feet, a pelvis that follows them, weight, gaze and springs in every joint. The demons in `creatures.js` use it.
- `jlpt/fur-skirt.js`: the tiger skin at a demon’s waist. A net of points with weight that the thighs push aside, with stripes and fur drawn in the shader.
- `jlpt/scars.js`: what fights leave on the ground, by element. Cracks, burns and cuts stay for good (saved on the phone); water dries and frost melts.
- `jlpt/arrive.js`: how monsters come. Demons in a pillar of their own fire, frogs and ninja out of smoke.
- `jlpt/human.js` and `flesh.js`: how a person is drawn. Heads (man, woman, child, elder), hands and feet are sculpted by `tools/sculpt/people.py`; eyes, brows and mouth are ink that follows the skin, so moods are options (`smile`, `mood`, `blush`, `old`). `people.js` dresses them.
- `jlpt/kao.js`, `faces.json` and `faces/`: the anime head of each person, one to a file (about 50 KB: shape, picture, and how lids and mouth move). `human.js` leaves a mark where each head goes, and the plain head stays until the finer one has loaded. `tests/kao.test.js` says who is missing one.
- **Every new human character gets an anime head.** Draw the person with `people.js` as usual, then run `python3 tools/heads.py look`, check the picture, and run `python3 tools/heads.py` to make and list the missing heads. The same goes after a change to a person’s hair, skin, mood, age or robe, which gives them a new key. Heads come from the author’s own anime head generator, packed in `jlpt/vendor/heads.min.js` (a built file: don’t edit it). After replacing that file, also run `python3 tools/heads.py sheet`.
- `jlpt/fit.js`: hair gives way to what is worn over it: pressed down inside a hat, laid over scarf and shoulders. A new hat shape needs its `lining` here; `tests/face.test.js` checks every hairstyle under it.
- `jlpt/figure.js`: the traveller’s figure (neutral, female, male) from skinny to muscular. It bends the drawn clothes with the body, so a new outfit needs no extra work. Young faces keep the plain figure.
- `jlpt/facelab.js` and `ownhead.js`: the traveller’s own face. The Face tab of the dressing room is the designer, and it adds choices below the masks, hats, hairstyles and dyes that were there before; those all still work, also on a face of his own. What he chose is saved in `kit.face` as the difference from a standard build, made into a head on the device, and kept there.
- `jlpt/strangers.js`: the passers-by. A pool of 72 heads, a wardrobe for each age and things to carry, mixed anew at every stop: `strangers(stop, how many, age)` gives one drawing function for each person, for any scene that wants a crowd.
- `jlpt/streak.js`: days in a row and what they pay. `pay(n)` is the whole table: change the amounts there. The rules know nothing about the screen, so another app can use them with its own `{ day: points }`.
- `jlpt/streak-words.js`: what he is told for coming back. `MARKS` belong to special numbers of days, `POOL` is told in order; nobody hears a line twice. `jlpt/streak-fx.js`: the shows, painted on a canvas: `art()` for an ordinary day, `show()` for weeks, months, special numbers and years. The gifts are the goods whose price reads `+days` in `goods.js`; no shop sells them and no level brings them.
- `jlpt/greet.js`: what a passer-by says when tapped, by level (N5 to N1), hour, weather, age and what they carry. Add a line to the list and it is used.

- `jlpt/watch.js`, `subs.js` and `stage3.js`: the films. A small 3D stage, and subtitles that light up word by word with the voice. New films go in `jlpt/source/shorts.txt`; then run `tools/subs.py`, which cuts every line into words with reading and meaning and finds each phrase in the recordings. Wrong readings are corrected in `tools/subs-fix.txt`.

- `tools/bump.py`: raises the `?v=` of everything a change touches. Run it once before committing.

- `jlpt/sports.js`, `sports-text.js` and `billiards.js`: the sports from Madrid Libre (billiards, darts, snowboard, surfing, skateboard), rebuilt for this app: what you hear decides what you do. They load only when one is opened.
