import './style.css';
import { UI } from './engine/ui';
import { Sound } from './engine/audio';
import { Game } from './engine/game';
import { isUnlocked, mountDebug, takeAutoContinue } from './engine/debug';
import { botSeed, startBot } from './engine/bot';
import { combos, items, scenes, START_SCENE } from './game/content';

const stage = document.getElementById('stage')!;
const ui = new UI(stage);
const sound = new Sound();
ui.onMute = () => { sound.setMuted(!sound.muted); return sound.muted; };
const game = new Game(ui, sound, scenes, items, combos, START_SCENE);

mountDebug(stage, ui, scenes);
const seed = botSeed(); if (seed !== null && isUnlocked()) startBot(seed);   // dev only

const ART = './title_art.jpg';
const TITLE_BODY = 'A game by Anxiety Games\nA short horror game. Contains disturbing themes.';

async function boot(): Promise<void> {
  if (takeAutoContinue() && Game.hasSave()) { sound.start(); await game.start(true); return; }
  const buttons = Game.hasSave() ? ['Continue', 'New game', 'About'] : ['Begin', 'About'];
  let choice = await ui.screen('But its my skin...', TITLE_BODY, buttons, ART);
  while (choice === 'About') { await ui.about(); choice = await ui.screen('But its my skin...', TITLE_BODY, buttons, ART); }
  sound.start(); // needs a user tap
  await game.start(choice === 'Continue');
}
void boot();
