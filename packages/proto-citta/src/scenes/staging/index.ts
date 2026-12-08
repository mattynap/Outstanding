import type Phaser from 'phaser';
import { ensureProps } from '../../pixel/props';
import { ensurePlace } from '../../pixel/rooms';
import { SCENES, type SceneId } from '../../sim/career/story-content';
import { airport } from './airport';
import { chalk } from './chalk';
import { connection } from './connection';
import { dedication } from './dedication';
import { delivery } from './delivery';
import { echo } from './echo';
import { pasta } from './pasta';
import { receipt } from './receipt';
import { replay } from './replay';
import { selfie } from './selfie';
import { socks } from './socks';
import { switchScene } from './switch';
import { bell } from './bell';
import { campetto } from './campetto';
import { contract } from './contract';
import { kit, OURS, type Kit, type Staging, type Tools } from './kit';
import { outburst } from './outburst';
import { pendulum } from './pendulum';
import { tunnel } from './tunnel';
import { zero } from './zero';

export { trackSign, type Staging } from './kit';

/** Una regia per scena: la mappa è esaustiva, una scena nuova senza regia non compila. */
const BUILDERS: Record<SceneId, (k: Kit) => Staging> = {
  campetto,
  bell,
  contract,
  outburst,
  zero,
  pendulum,
  airport,
  tunnel,
  delivery,
  selfie,
  socks,
  switch: switchScene,
  connection,
  receipt,
  chalk,
  pasta,
  replay,
  dedication,
  echo,
};

/** Fondale, personaggi e oggetti della scena `id`, con i tre momenti della regia. */
export function stage(scene: Phaser.Scene, id: SceneId, tools: Tools, still: boolean): Staging {
  ensureProps(scene);
  const place = SCENES.find((s) => s.id === id)!.place;
  scene.add
    .image(0, 0, ensurePlace(scene, place, OURS))
    .setOrigin(0)
    .setDepth(0);
  return BUILDERS[id](kit(scene, place, tools, still));
}
