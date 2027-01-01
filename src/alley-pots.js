// For Node tests and scripts. The code is public/props/alley-pots.js, outside the bundle: src/street-props-bundle.js fetches it by address, so the game must not import this file.
import * as THREE from './three-ns.js';
import { createStreetProps, pip, hash, gridSteps, segD, isBldg, ring, edge, dress, stub, groundIndex } from './street-props.js';
import { facesFromShop } from './projecting-signs.js';
import { make, POT } from '../public/props/alley-pots.js';

export { POT };
export const { placePotsSteps, create: createAlleyPots } = make({ THREE, createStreetProps, pip, hash, gridSteps, segD, isBldg, ring, edge, dress, stub, groundIndex, facesFromShop });
