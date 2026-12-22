# But its my skin...

A short point-and-click horror game for the browser, playable on desktop and phones (landscape).

> Three friends go camping. Something follows them up the ridge.

**Play it:** https://faisalfm1214.github.io/but-its-my-skin/

## About

- Pixel look: scenes are 320x180 pixel art scaled up with no smoothing, with dynamic lighting, flipbook animations and cuts to black done in code.
- Touch first: tap to interact, tap items to select and use them. The ◉ button highlights everything you can interact with.
- Dialogue appears in a game-style text box at the bottom of the screen, with name tags, inner thoughts in italics, and reply choices.
- Procedural audio (wind, a score that builds with tension, stingers, and one recurring quiet sound), so there are no audio files.
- Progress saves automatically in the browser.

Status: playable start to finish.

Art: original, all rights reserved (see [CREDITS.md](CREDITS.md)). Add `?bright` to the URL to view the art without the darkness.

## Tech

TypeScript + Vite, no game framework. Game content is data (`src/game/content.ts`): scenes, hotspots, items and rules; the engine (`src/engine/`) stays generic.

```
src/engine/   renderer (pixel + lighting), game logic, UI, audio
src/game/     scenes, items, puzzles, story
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
