# But its my skin...

A short point-and-click horror game for the browser, playable on desktop and phones (landscape).

> Three friends go camping. Two of them disappear in the night. You wake up alone.

**Play it:** https://faisalfm1214.github.io/but-its-my-skin/

## About

- VHS / pixel look: the scene renders at 320×180 and is scaled up, with dynamic lighting (moonlight, fire, a flashlight that follows your cursor or finger), fog, scanlines, RGB split, tracking glitches and a tape counter.
- Touch first: tap to interact, tap items to select and use them. The ◉ button highlights everything you can interact with.
- Dialogue appears in a game-style text box at the bottom of the screen, with name tags for speakers.
- Procedural audio (wind, drone, stingers), so there are no audio files yet.
- Progress saves automatically in the browser.

Status: early vertical slice (the campsite and the woods). Art is generated from simple shapes and lights, and will be replaced with hand-made pixel art scene by scene.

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
