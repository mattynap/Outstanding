import Phaser from 'phaser';
import { ActionScene } from './scenes/ActionScene';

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
  scene: [ActionScene],
});
