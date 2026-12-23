# Madrid Libre

An open-world driving game in a true-scale 3D central Madrid (about 3.6 x 2.5 km). Plain ES modules and Three.js, no build step: serve the folder and open `index.html`.

- `js/world.js` terrain, buildings, streets, trees, sky. `js/tex.js` generated materials.
- `js/traffic.js` street graph, driving physics, traffic, police, pedestrians. `js/cars.js`, `js/people.js` models.
- `js/people.js` clips, outfits, props and limb posing. `js/bikes.js` two-wheelers and riders. `js/fly.js` drone, helicopter, flying car.
- `js/place.js`: free-space checks, every person and vehicle is placed through here
- `js/drive.js`: dashboard, speed limits (`limits.json`, from OpenStreetMap signs via `tools/limits.py`), limiter, mirror, seat belt and crashes without one
- `js/i18n.js`: 15 languages. Add or change a sentence in `lang/en.json` and in every other file at the same place, then run `tools/lang_check.py`
- `js/harm.js` how much each crash hurts, pedalling and stamina. `js/bici.js` public bikes and fares. `js/social.js` conversations, robbery, troublemakers and 112
- `js/phone.js` calls, contacts, favours, meetings, friends and a partner
- `js/screen.js`: play upright or sideways, the player's choice; the page is turned where phones refuse the lock
- `js/me.js`: who the player is (hairstyle, skin and hair colour, build, height, accessories) and how each outfit maps to a men's or women's cut. `js/creator.js`: the character screen. `js/teach.js`: the lessons in moving and driving
- `js/shops.js` the shop catalogue (all food is vegan). `js/rooms.js`, `js/malls.js` interiors. `js/street.js` talking, fighting, buying, dressing.
- `js/careers.js` careers and quests, built from small reusable steps. `js/metro.js`, `js/bus.js` public transport.
- `js/landmarks.js` monuments. `js/sound.js` synthesised audio. `js/game.js` player, camera, HUD, map, jobs.
- `city.json`, `bus.json`, `people.json`, `people2.json`, `people3.json`, `car.json` baked data. The scripts that made them are in `tools/` and need the source data below; their paths are from the original workspace.

## Data and credits

- Streets, crossings and traffic lights: (c) OpenStreetMap contributors, ODbL 1.0.
- Building footprints, heights and years: Ayuntamiento de Madrid open data and Direccion General del Catastro, via the Madrid Interactive Atlas by Daniel Almazan. Simplified and restyled here.
- Metro stations, EMT stops and lines: CRTM and EMT Madrid open data, via the same atlas. Line 3 stops were added by hand. Stop order on each bus line is reconstructed on the street graph and can differ from the real service. Not affiliated with Metro de Madrid or EMT; their logos are not used.
- Interiors, including Principe Pio and Heron City, are impressions and not surveys.
- Sports car: adapted from "Car Concept", Khronos glTF Sample Assets, CC BY 4.0 (simplified, badges removed).
- People, animations and horse: Microsoft Rocketbox, MIT, licence below.

Shops, characters and jobs are invented.

## Microsoft Rocketbox licence

MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

The alpha channel of the head and body textures is a mask, not transparency: 1 skin, 0.75 cloth or eyes, 0.5 hair. `tools/mask.py` segments it and `tools/pack.py` writes the three people packs.

Shops: `js/fitout.js` opens the interior made for each of the 36 trades. `js/fit-food.js`, `js/fit-wear.js` and `js/fit-things.js` hold the interiors, `js/kit.js` the shared fittings (shelves, counters, glass cases, fridges, rails) and `js/stock.js` the products and their printed labels. Prices are in `js/shops.js` (`SOLD`).
