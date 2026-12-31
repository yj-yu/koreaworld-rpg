// Marine City. The 64 bays wrap at a change of wall. A room is a group
// of adjacent bays. The lobby, signs of occupancy and the edge lights
// are all baked into the same two maps. No lights per floor or window.
import { mulberry32 } from '../leveled-kit.mjs';
import { leveledGlass, PALETTE, paint } from '../leveled-glass.mjs';

const colours = {
  sail: [[121, 153, 171], [179, 196, 204], .193],
  zenith: [[92, 124, 152], [143, 161, 173], .218],
  hyatt: [[90, 125, 141], [156, 173, 181], .363],
  resort: [[98, 127, 139], [157, 169, 179], .382],
  xi: [[80, 114, 145], [153, 171, 184], .29],
  office: [[103, 148, 163], [169, 185, 193], .191],
};

export function glazing({ num, kind, service = [], levels, seed = num }) {
  const [glass, frame, density] = colours[kind];
  const rand = mulberry32(56981 + seed);
  const slim = kind === 'office', tall = levels > 37;
  const h = slim ? 128 : tall ? 512 : 256;
  const storeys = Math.max(2, levels - 2);
  // Four samples across glass and eight across each lit room to resolve
  // the second mullion at night. Shorter hotels reuse the same layout.
  const L = leveledGlass({ rows: storeys, height: h, nightWidth: slim ? 256 : 512,
    screenPitch: kind === 'sail' ? 1.43 : 1.18 });
  const { day, night } = L;
  const step = night.width / 64;
  for (let y = 24; y < h - 6 * storeys; y++) {
    for (const img of [day, night]) for (let x = 0; x < img.width; x++) {
      const grid = !(x % (img.width / 64)) || y % 5 === 0;
      // Behind the curved glass, open service screens take the same
      // mullion spacing as the occupied floors. Only spill reaches them.
      const sail = kind === 'sail';
      const slot = (x % 24 === 2 || x % 24 === 6) && y % 5 >= 2;
      const panel = sail ? grid ? [177, 194, 204] : slot ? [69, 88, 98] : [114, 143, 158]
        : grid ? [140, 168, 181] : [76, 111, 130];
      const dark = sail ? grid ? [27, 39, 51] : [17, 25, 32] : grid ? [15, 27, 39] : [4, 9, 14];
      paint(img, x, y, img === day ? panel : dark);
    }
  }
  for (let f = 0; f < storeys; f++) {
    const sky = kind === 'hyatt' && (f === 29 || f === 30)
      || kind === 'resort' && f === 29 || kind === 'xi' && f === 46;
    const vent = service.includes(f + 3);
    let run = 0, lit, tint;
    for (let i = 0; i < 64; i++) {
      if (run-- <= 0) {
        run = rand() < .4 ? 1 : 2;
        const tone = rand();
        tint = tone < .1 ? [193, 219, 252] : tone < .5 ? [255, 208, 149] : [254, 232, 207];
        lit = !vent && rand() < density ? .46 + rand() * .48 : 0;
      }
      const blind = Math.floor(rand() * 4), value = rand() * 28 - 14;
      const strength = sky ? .73 + rand() * .27 : lit && rand() > .18 ? lit : .024;
      for (let j = 0; j < 6; j++) {
        const y = h - 1 - (6 * f + j);
        const shadow = j >= 6 - blind;
        const column = i % 13 === 0 || i % 13 === 2;
        const gloss = (kind === 'sail' || kind === 'hyatt') && (!column || j < 2) ? f * .26 : 0;
        const shade = value + gloss + (shadow ? 21 : 0) - (column ? 33 : 0)
          + (j === 1 ? -23 : 0) + (j === 5 ? -15 : 0);
        const pane = vent ? (j % 2 ? [46, 62, 78] : [100, 119, 128]) : glass.map(c => c + shade);
        for (let x = 0; x < 4; x++) {
          const edge = !j || !x;
          const color = edge ? !j ? frame : frame.map(c => c - 26) : pane;
          paint(day, i * 4 + x, y, color);
        }
        for (let x = 0; x < step; x++) {
          const a = !x || !j ? .015 : x * 2 === step ? .22 : shadow ? .25 : j === 1 ? .62 : 1;
          const light = (sky ? PALETTE.white : tint).map(c => c * a * strength);
          paint(night, i * step + x, y, light);
        }
      }
    }
  }
  return L;
}
