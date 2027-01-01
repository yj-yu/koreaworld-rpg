import { walls } from '../leveled-kit.mjs';
import { panel } from '../regional-highrises/windows.mjs';
import { foyer } from '../regional-highrises/foyer.mjs';
import { cap } from './roofs.mjs';
const limestone = 0xf5f0e4, champagne = 0xcfab82, ivory = 0xf4f6f6;
const dark = 0x304456, metal = 0x7e929d, blueGrey = 0x55708c;

function homes(L, e, i, unit, base) {
  const { key, floors, top } = unit;
  const { b, d } = L, { bar, len, quad } = e;
  const park = key >= 400;
  const end = top - 10, count = floors - 3;
  const n = Math.max(2, Math.round(len / (park ? 3.71 : 4.12)));
  const y = j => base + j / count * (end - base);
  const lines = park ? [13, 26, 38] : [Math.round(count * (key >= 200 ? .44 : .53))];
  const colour = park ? ivory : limestone, piers = park ? 0xe0e6ed : champagne;
  const accent = len > 9.2 && (i + key) % 4 !== 1;
  // A deep border and paired vertical strips enclose the middle bays.
  quad(b, 0, len, base, end, 0, colour);
  const a = Math.min(park ? 1.88 : 1.72, len * .19), c = len - a;
  L.room(b, e, key + i, a, c, base, end, park ? 0xeef4ff : 0xf8fbff, .071, 0, count);
  const m = Math.floor(n / 2);
  for (let j = 0; j <= n; j++) {
    const s = a + (c - a) * j / n;
    const edge = j === 0 || j === n, frame = accent && edge;
    const width = frame ? .57 : edge ? .24 : j === m ? .35 : park ? .21 : .19;
    const tint = frame ? piers : colour;
    if (frame) {
      bar(b, s - width, s + width, base, end, .022, .43, tint);
      quad(d, s - .081, s + .081, base, end, .49, colour);
    } else quad(b, s - width, s + width, base, end, .16, colour);
  }
  if (accent) {
    bar(b, a - .44, c + .44, end - 1.46, end, .07, .48, piers);
    L.light(b, panel(e, a - .41, c + .41, end - 1.49, end - 1.25, .51), park ? 'white' : 'amber');
    const u = len * .5;
    for (let j = 1; j <= 8; j++)
      quad(d, u - .66, u + .66, end - 1.29 + .13*j, end - 1.23 + .13*j, .53, dark);
  }
  for (const j of lines) {
    const level = y(j);
    // The broad refuge floor contains a row of narrow dark vents.
    quad(b, 0, len, level - .73, level + (park ? .88 : 3.25), .49, colour);
    if (!park) {
      quad(b, .2, len - .2, level-.38, level+.17, .54, dark);
      quad(b, .2, len - .2, level+2.75, level+3.26, .54, dark);
    }
    const start = park ? .23 : 1.88;
    const count = Math.max(2, Math.floor(len / (park ? 5.12 : 3.45)));
    for (let k = 0; k < count; k++) {
      const x = .25 + len * k / count;
      quad(b, x, x + len/count - .5, level + start - .65, level + start, .55, dark);
    }
    quad(d, 0, len, level - .74, level - .57, .57, metal);
    if (park && j === 38 && accent)
      L.light(b, panel(e, a, c, level - .52, level - .31, .59), 'white');
  }
  for (let j = 2; j < count - 1; j += park ? 4 : 3) {
    quad(d, a, c, y(j), y(j) + .48, .21, colour);
    if (accent && !park) {
      const u = len * .5;
      quad(d, u - .76, u + .76, y(j)+.38, y(j)+.53, .24, piers);
    }
  }
}

function glass(L, e, i, unit, base) {
  const { b, d } = L, { len, quad, p } = e;
  const levels = unit.floors - 3, end = unit.top - 10, apt = unit.key === 301;
  quad(b, 0, len, base, end, 0, blueGrey);
  const wide = len > 14;
  const parts = Math.ceil(len / 13.81), pitch = len / parts;
  // Both towers start the window atlas at floor 4. The apartment
  // tower also has a second refuge floor and the lounge at 67.
  const retreat = apt ? [16, 46] : [16];
  for (let j = 0; j < parts; j++) {
    const a = j * pitch, c = a + pitch, z = apt && j % 2 ? .6 : .13;
    L.room(b, e, 11 * i + j, a + .19, c - .19, base, end, 0xd7edff, z, 0, levels);
    if (apt && wide) e.bar(b, a, a + .29, base, end, 0, .79, dark);
    else quad(b, a, a + .21, base, end, .21, metal);
    for (let k = 1; k < 5; k++) {
      const u = a + k * pitch / 5;
      quad(d, u - .068, u + .068, base, end, z + .04, blueGrey);
    }
  }
  // Undulating light strips follow each balcony on the apartment
  // block. At a distance the joints are already in the colour map.
  for (let j = 0; j < levels; j++) {
    const y = base + j / levels * (end - base);
    const refuge = retreat.includes(j);
    const z = apt ? .94 + .16 * Math.sin(.45 * j + i * .24) : .47;
    const h = refuge ? 2.51 : apt ? .49 : .32;
    const dest = refuge || j % 4 === 0 ? b : d;
    if (apt && len > 25 && !refuge) {
      const mid = len / 2;
      dest.pushQuad(0, p(0,y+h,z), p(mid,y+h,z+.36), p(mid,y,z+.36), p(0,y,z), ivory);
      dest.pushQuad(0, p(mid,y+h,z+.36), p(len,y+h,z), p(len,y,z), p(mid,y,z+.36), ivory);
    } else quad(dest, 0, len, y, y + h, z, refuge ? dark : ivory);
    if (apt && j === 63) {
      L.light(b, panel(e, .2, len - .2, y + .45, y + .73, z + .43), 'white');
    }
    if (refuge) {
      for (const gap of [.44, 1.86, 2.21]) {
        quad(d, .39, len - .39, y+gap, y+gap+.095, z+.09, blueGrey);
      }
      quad(d, .12, len - .12, y+.83, y+1.08, z+.04, metal);
      L.light(b, panel(e, .18, len - .18, y+1.41, y+1.61, z+.07), 'pearl');
    }
  }
}

export function tower(L, unit, shape, centre) {
  const raised = unit.key === 301 || unit.key === 302;
  const base = raised ? 12.92 : 10.57;
  walls(shape, (e, i) => {
    if (e.len <= 2.4) e.quad(L.b, 0, e.len, -7, base, 0, metal);
    else foyer(L, e, i, unit, base);
    (raised ? glass : homes)(L, e, i, unit, base);
  });
  cap(L, unit, shape, centre);
}
