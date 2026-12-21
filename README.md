# But its my skin...

A short point-and-click horror game for the browser, playable on desktop and phones (landscape).

> Three friends go camping. Two of them disappear in the night. You wake up alone.

**Play it:** https://faisalfm1214.github.io/but-its-my-skin/

## About

- Pixel look: the scene renders at 320×180 and is scaled up, with dynamic lighting (moonlight, embers, a flashlight that follows your cursor or finger) and drifting fog.
- Touch first: tap to interact, tap items to select and use them. The ◉ button highlights everything you can interact with.
- Dialogue appears in a game-style text box at the bottom of the screen, with name tags for speakers.
- Procedural audio (wind, a score that builds with tension and a heartbeat, bats, jump-scare stingers), so there are no audio files yet.
- Progress saves automatically in the browser.

Status: early vertical slice: the campsite, the woods, the cave (with the first jump scare) and the way out.

Art: backgrounds are CC0 pixel art by Luis Zuno (ansimuz), recoloured at runtime to fit the game's palette (see [CREDITS.md](CREDITS.md)). Props, lighting and the cave close-up are drawn in code from shaded pixel shapes. Add `?bright` to the URL to view the art without the darkness.

## Tech

TypeScript + Vite, no game framework. Game content is data (`src/game/content.ts`): scenes, hotspots, items and rules; the engine (`src/engine/`) stays generic.

```
src/engine/   renderer (pixel + lighting + VHS), game logic, UI, audio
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
