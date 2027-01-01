// Everything that moves in Everland and Caribbean Bay, one builder for each moving part. pack-rides.mjs puts them in public/rides/everland/everland.bin.
import { builder, groundOf } from './kit.mjs';
import * as tents from './family-tents.mjs';
import { TENTS } from '../../../public/rides/everland/sizes.js';
import { partList } from '../../../public/rides/everland/list.js';
import { CAR } from './vehicles.mjs';
import { TURN } from './turning-parts.mjs';
import { ROPES } from './ropeways.mjs';

/** Every moving part: { name, at, b } with its triangles in the builder b */
export const parts = () => partList().map(p => { const b = builder(7), f = TURN[p.name] || ROPES[p.name] || CAR[p.kind]; f(b, p.car); return { ...p, b }; });
export const feet = () => { const g = groundOf(tents.lat, tents.lon); return Object.fromEntries(TENTS.map(([x, z], k) => ['tent-' + k, +(g(x, z) + .1).toFixed(2)])); };
