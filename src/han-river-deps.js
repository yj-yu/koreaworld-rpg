import {lamps} from './mapo-survey.js';
import {mapoEdge} from './mapo-section.js';
// What public/app-ext/han-river.js needs from the bundle. Shared by the game (src/main.js) and src/han-river-build.js.
import { FloatType, FramebufferTexture, OneMinusSrcAlphaFactor, SrcAlphaFactor, Vector4 } from 'three';
import * as THREE from './three-ns.js';
import { giveUp, spent } from './spent.js';
import * as G from './han-geo.js';
import { warmHidden } from './zero-hitch.js';
import { SWAY_U, waveHan } from './tree-wind.js';
import { H, tSeoulNight, HAN_PAL, fountainOn, deckHeightAt } from './hanriver.js';

export const hanRiverDeps = () => ({
  lamps, mapoEdge, THREE, H, giveUp, spent, warmHidden, SWAY_U, waveHan, tSeoulNight, HAN_PAL, fountainOn, deckHeightAt,
  G, // live: HAN_BRIDGE_PROFILES is replaced when the river data arrives
  T3: { FloatType, FramebufferTexture, OneMinusSrcAlphaFactor, SrcAlphaFactor, Vector4 },
});
