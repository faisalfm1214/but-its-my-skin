# But its my skin...

A short point-and-click horror game for the browser, playable on desktop and phones (landscape).

> Three friends go camping. Something follows them up the ridge.

A game by Anxiety Games.

**Play it:** https://faisalfm1214.github.io/but-its-my-skin/

## About

- PS1-era look: real-time 3D scenes drawn at 512x288 with dithering, VHS noise, vertex snapping, fog and a cold colour grade. The scenes and characters are low-poly models.
- Touch first: tap to interact, tap items to select and use them. The ◉ button highlights everything you can interact with.
- Dialogue appears in a game-style text box at the bottom of the screen, with name tags, inner thoughts in italics, and reply choices.
- Procedural audio (wind, a score that builds with tension, stingers, and one recurring quiet sound), so there are no audio files.
- Progress saves automatically in the browser.

Inspired by horror games like Mouthwashing and the games of Puppet Combo and Chilla's Art.

Status: playable start to finish.

Art: original, all rights reserved (see [CREDITS.md](CREDITS.md)). Add `?bright` to the URL to view the scenes without the darkness.

## Tech

TypeScript + Vite + three.js, no game framework. Game content is data (`src/game/content.ts`): scenes, hotspots, items and rules; the engine (`src/engine/`) stays generic.

```
src/engine/   three.js renderer, game logic, UI, audio
src/game/     scenes, items, story, and the 3D world for each scene
public/models 3D models (GLB)
art_src/      Blender scripts that regenerate the models
```

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173, also reachable from your phone on the same network
npm run build    # type-check + production build in dist/
```

The build uses relative paths (`base: './'`), so the `dist/` folder works on GitHub Pages or inside any folder on another website.

## Licence

Code: MIT. Story, characters and artwork: all rights reserved.
