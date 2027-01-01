// For Node tests and scripts. The code is public/props/street-poles.js, outside the bundle: src/street-props-bundle.js fetches it by address, so the game must not import this file.
import * as THREE from './three-ns.js';
import * as D from './districts.js';
import { HAN_RIVER_SPINE } from './hanriver.js';
import { dressRoad } from './props/streetlights.js';
import { createStreetProps, pip, hash, segD, run, mergeParts, gridSteps, warm } from './street-props.js';
import { make, POLE } from '../public/props/street-poles.js';

export { POLE };
export const { placePoles, placePolesSteps, create: createStreetPoles } = make({ THREE, createStreetProps, pip, hash, segD, run, mergeParts, gridSteps, warm, dressRoad, D, hanSpine: () => HAN_RIVER_SPINE });
