// Works of art that stand free. MEASURED: place, kind of work, the size of some. ESTIMATED: everything one sees of it: the shapes are plain ones made for this game and
// chosen by the place, none is the copy of a real work, and the plate on its base stays blank. Murals, buildings and things of temples are left out.
import { NOTE } from '../../../../public/grounds/points/format.js';
import { onBuilding } from '../clear.mjs';
import { smallestRect } from '../shapes.mjs';
import { toWay, turned } from './turn.mjs';

const FLAT = new Set(['mural', 'painting', 'graffiti', 'mosaic', 'land_art']);
const OTHER = new Set(['architecture', 'aircraft']);
const TEMPLE = /불상|석탑|마애|여래|보살|와불|미륵|부처|삼존|석불|사지|가마|아치|arch|gate|문$|벽화|mural|트릭아트|print/i;
const FIGURE = /상$|동상|소녀|statue|장군|어머니|모자/;
const LARGEST = 14; // metres of an outline that may still be one work
const HIGH = { steel: [2.2, 5], figure: [2.4, 3.6], bust: [1.7, 2], pillar: [2.6, 5], stone: [1.4, 2.6], relief: [1.8, 2.2], frames: [2.2, 3.6] };
const pickFrom = (list, share) => list[Math.floor(share * list.length)];
const between = ([a, b], t) => a + (b - a) * t;

function formOf({ tags, name = '', seed }) {
  const type = tags.artwork_type;
  if (type === 'bust') return 'bust';
  if (type === 'stone' || /표지석|표시석|비석/.test(name)) return 'stone';
  if (type === 'relief') return 'relief';
  if (type === 'installation') return pickFrom(['frames', 'frames', 'steel'], seed(1));
  if (/탑$|기념비/.test(name)) return 'pillar';
  if (type === 'statue' || tags.memorial === 'statue' || FIGURE.test(name)) return 'figure';
  if (tags.material === 'stone') return pickFrom(['stone', 'pillar', 'relief'], seed(1));
  if (['metal', 'steel', 'bronze', 'aluminium'].includes(tags.material)) return 'steel';
  return pickFrom(['steel', 'steel', 'steel', 'pillar', 'stone', 'relief', 'frames'], seed(1));
}

export function artwork(item, { room }) {
  const { x, z, points, tags, name = '', seed } = item;
  const taken = room.taken(x, z);
  if (taken) return { why: taken };
  if (FLAT.has(tags.artwork_type)) return { why: 'painted on a wall' };
  if (OTHER.has(tags.artwork_type) || tags.building || tags['tower:type'] || tags.man_made === 'geoglyph') return { why: 'not a work that stands free' };
  if (TEMPLE.test(name + ' ' + (tags.artwork_type || ''))) return { why: 'a thing of a temple, a gate or a picture' };
  if (tags.historic || room.heritage(x, z, 30)) return { why: 'a heritage' };
  if (onBuilding(x, z)) return { why: 'the building stands' };
  const box = points.length > 2 ? smallestRect(points) : null;
  if (box && box.long > LARGEST) return { why: 'the outline of a place' };
  const kind = formOf(item);
  const told = Number(tags.height);
  const high = told > .8 && told < 12 ? told : between(HIGH[kind], seed(2)) * (box ? Math.min(1.3, .8 + box.long / 12) : 1);
  const base = { relief: 3.2, stone: 1.2, bust: .8 }[kind] ?? 1.6;
  const wide = box ? Math.max(.8, Math.min(5, box.long)) : base;
  const deep = kind === 'relief' ? .7 : kind === 'stone' ? wide * .7 : wide;
  const { yaw } = turned(item, toWay);
  const at = room.fit(box?.x ?? x, box?.z ?? z, kind === 'relief' ? [yaw, wide, deep] : Math.max(wide, deep) / 2, 4);
  if (!at) return { why: 'no room' };
  const metal = ['bronze', 'brass', 'gold'].includes(tags.material) ? 1 : ['metal', 'steel', 'aluminium'].includes(tags.material) ? 0 : tags.material === 'stone' ? 2 : 3;
  return { kind, x: at[0], z: at[1], yaw, wide, deep, high, look: metal + 4 * Math.floor(seed(3) * 16), notes: NOTE.size };
}
