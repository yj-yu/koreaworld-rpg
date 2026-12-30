// Every attraction modelled in this folder.
import * as loopCoaster from './loop-coaster.mjs';
import * as flumeRide from './flume.mjs';
import * as familyTents from './family-tents.mjs';
import * as topSpin from './top-spin.mjs';
import * as pandaHall from './panda-hall.mjs';
import * as mainGate from './main-gate.mjs';
import * as wavePool from './wave-pool.mjs';
import * as megaStorm from './mega-storm.mjs';
import * as aquaLoop from './aqua-loop.mjs';
import * as towerSlides from './tower-slides.mjs';
import { hurricane, twist, rodeo, ships } from './flat-rides.mjs';
import { racing } from './racing-coaster.mjs';
import { rapids } from './river-rapids.mjs';
import { garden } from './garden-train.mjs';
import { safaris } from './safaris.mjs';
import { QUARTER_SITES } from './park-buildings.mjs';

export const SITES = [loopCoaster, flumeRide, familyTents, topSpin, pandaHall, mainGate, wavePool, megaStorm, aquaLoop, towerSlides, hurricane, twist, rodeo, ships, racing, rapids, garden, safaris, ...QUARTER_SITES];
