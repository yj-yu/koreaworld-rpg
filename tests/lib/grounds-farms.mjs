// The baked rows of the farms and their modules as the tests build them
import { readFileSync } from 'node:fs';
import * as inside from '../../public/grounds/farms/bays.js';
import * as skyline from '../../public/grounds/farms/skyline.js';
import * as theme from '../../public/grounds/farms/theme.js';
import { TALL, unpack } from '../../public/grounds/farms/format.js';
import { rows } from '../../scripts/lib/grounds/barriers/drawn.mjs';

// the hands of the works hand their solids over as outlines
const own = m => ({ ...m, build: (s, env, out) => m.build(s, env, Object.assign(out, { coll: [] })) });
export const MODULES = { skyline: own(skyline), theme: own(theme), inside: own(inside) };
export const moduleOf = site => (TALL.has(site.kind) ? MODULES.skyline : MODULES.theme);
export const farmRows = () => rows('farms', unpack);
export const index = () => JSON.parse(readFileSync(new URL('../../public/data/grounds/index.json', import.meta.url))).groups.farms;
