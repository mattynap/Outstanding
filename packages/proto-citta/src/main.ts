import Phaser from 'phaser';
import { session } from './game/session';
import { keepStorage, registerOffline } from './platform/offline';
import { ActionScene } from './scenes/ActionScene';
import { CityScene } from './scenes/CityScene';
import { StoryScene } from './scenes/StoryScene';
import { title } from './ui/title';
import './ui/ui.css';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#14301a',
  pixelArt: true,
  antialias: false,
  banner: false,
  audio: { noAudio: true },
  input: { activePointers: 3 },
  scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
  scene: [CityScene, ActionScene, StoryScene],
});

title.show();
registerOffline();
keepStorage();

// Solo in sviluppo: le prove nel browser leggono e preparano la carriera senza passare dai pixel.
if (import.meta.env.DEV) (window as unknown as { __session?: unknown }).__session = session;
