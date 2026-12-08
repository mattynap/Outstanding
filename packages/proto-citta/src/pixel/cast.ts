import type { CastId } from '../sim/career/story-content';
import { SKINS } from './pixel-art';
import type { BustLook } from './pixel-people';

/** Colore della maglia avversaria: il Rivale la indossa in ogni scena. */
export const THEIRS = 0x719ddd;

/** Aspetto fisso dei personaggi ricorrenti: tipi inventati, nessun tratto preso da persone vere. */
export const CAST_LOOK: Record<CastId, BustLook> = {
  rival: { skin: SKINS[1], hair: 0x111114, top: THEIRS, outfit: 'shirt', hairStyle: 'curly' },
  coach: {
    skin: SKINS[0],
    hair: 0x9a9a9a,
    top: 0x24324a,
    outfit: 'tracksuit',
    hairStyle: 'side',
  },
  agent: {
    skin: SKINS[2],
    hair: 0x2a1c15,
    top: 0x2b2b33,
    outfit: 'suit',
    tie: 0x7a2f8f,
    hairStyle: 'short',
    glasses: true,
  },
  pundit: {
    skin: SKINS[0],
    hair: 0x5b3a1f,
    top: 0xe0567a,
    outfit: 'suit',
    tie: 0x3fbf9f,
    hairStyle: 'bald',
  },
};
