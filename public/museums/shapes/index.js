// The shape of every object by the word in the data file: size in metres -> triangles. Each stands on y = 0 and looks along +z.
import { branchCrown, flameOrnament, giltShoes, haloCrown, sillaCrown } from './gold.js';
import { bell, goldPlate, gun, incenseBurner, mirror, relicBottle, relicJar, shell } from './bronze.js';
import { arhat, guardian, rider, seatedMarble, standing } from './figures.js';
import { faceTile, jar, jarCoffin, landscapeTile, wheelCup } from './clay.js';
import { album, buddhaStele, dugout, lionLantern, moulds, niche, pagoda, zither } from './stone.js';

/** kind: [make(F, size), what of the size it needs] */
export const SHAPES = {
  crown: [sillaCrown, 'h d'], halo: [haloCrown, 'h'], branch: [branchCrown, 'h cap d'], flame: [flameOrnament, 'h w'], shoes: [giltShoes, 'l w h'],
  bell: [bell, 'h d'], incense: [incenseBurner, 'h'], mirror: [mirror, 'd'], relicjar: [relicJar, 'h d'], bottle: [relicBottle, 'h'], plate: [goldPlate, 'w h'],
  cannon: [(F, q) => gun(F, { ...q, bore: q.d * .5 }), 'l d'],
  mortar: [(F, q) => { gun(F, { ...q, bore: q.d * .86, mortar: true }); F.on({ x: q.d * 1.25, z: .1 }, () => shell(F, { d: q.d * .72 })); }, 'l d'],
  standing: [standing, 'h'], seated: [seatedMarble, 'h'], guardian: [guardian, 'h l w'], rider: [rider, 'h l foot'],
  arhats: [(F, { h, n }) => { for (let i = 0; i < n; i++) F.on({ x: (i - (n - 1) / 2) * h * .72, z: (i % 2) * -h * .4, ry: (i - (n - 1) / 2) * -.12 }, () => arhat(F, { h: h * (.9 + .2 * ((i * .618) % 1)), seed: i + 1 })); }, 'h n'],
  face: [faceTile, 'd'], landscape: [landscapeTile, 's t'], jar: [jar, 'h'], coffin: [jarCoffin, 'l d'], wheels: [wheelCup, 'h w'],
  niche: [niche, 'h w'], stele: [buddhaStele, 'h'], lantern: [lionLantern, 'h'], moulds: [moulds, 'l w'], zither: [zither, 'l w'], boat: [dugout, 'l w'], album: [album, 'w h'], pagoda: [pagoda, 'h'],
};
