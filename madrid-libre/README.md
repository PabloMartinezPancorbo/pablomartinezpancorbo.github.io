# Madrid Libre

An open-world driving game in a true-scale 3D central Madrid (about 3.6 x 2.5 km). Plain ES modules and Three.js, no build step: serve the folder and open `index.html`.

- `js/world.js` terrain, buildings, streets, trees, sky. `js/tex.js` generated materials.
- `js/traffic.js` street graph, driving physics, traffic, police, pedestrians. `js/cars.js`, `js/people.js` models.
- `js/landmarks.js` monuments. `js/sound.js` synthesised audio. `js/game.js` player, camera, HUD, map, jobs.
- `city.json`, `people.json`, `car.json` baked data. The scripts that made them are in `tools/` and need the source data below; their paths are from the original workspace.

## Data and credits

- Streets, crossings and traffic lights: (c) OpenStreetMap contributors, ODbL 1.0.
- Building footprints, heights and years: Ayuntamiento de Madrid open data and Direccion General del Catastro, via the Madrid Interactive Atlas by Daniel Almazan. Simplified and restyled here.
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
