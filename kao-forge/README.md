# Kao Forge

Make 3D anime characters in your browser: face, eyes, hair, colours, 44 expressions and lip-sync. Download them as game-ready heads (GLB) or as sprites.

**Open it: https://pablomartinezpancorbo.github.io/kao-forge/**

Everything runs on your own device. There is no account, and nothing you make is uploaded.

## Use it for anything, with credit

- **Code:** MIT, see [`LICENSE`](LICENSE). Keep the copyright notice.
- **Characters:** CC BY 4.0, see [`CHARACTERS-LICENSE.md`](CHARACTERS-LICENSE.md). Paid work is fine; give credit.
- **Parts by others:** see [`THIRD-PARTY.md`](THIRD-PARTY.md).

## Run your own copy

There is no build step. Serve this folder with any web server:

```
python3 -m http.server 8000
```

## Where things are

| Path | What |
| --- | --- |
| `src/app.js` | the studio |
| `src/recipe.js` | what a character is made of, the ready-made cast, the shuffle |
| `src/surface.js`, `src/face.js`, `src/hair.js`, `src/wear.js` | shapes |
| `src/styles.js` | hairstyles by region and period |
| `src/paint.js`, `src/marks.js` | skin, eyes, scars and face paint |
| `src/character.js`, `src/perform.js` | bones, blendshapes, expressions and speech |
| `src/bake.js`, `src/exporter.js`, `src/kit.js` | game-ready downloads |

Please keep new presets original: no characters from existing shows, games or comics.
