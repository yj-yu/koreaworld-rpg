// Sixty-four bays wrap around a tower. The blinds vary by bay,
// but the electric light belongs to the apartment behind the glass.
import { mulberry32 } from '../leveled-kit.mjs';
import { leveledGlass, paint, PALETTE } from '../leveled-glass.mjs';

const styles = {
  first: [[103, 131, 144], [185, 185, 173], .107],
  art: [[89, 112, 131], [202, 188, 164], .289],
  park1: [[64, 116, 137], [132, 153, 161], .177],
  park2: [[73, 121, 142], [147, 167, 165], .165],
  sheraton: [[110, 137, 149], [209, 212, 204], .463],
  holiday: [[76, 132, 155], [115, 150, 163], .391],
  bridge: [[71, 109, 128], [136, 154, 165], .273],
  lake: [[57, 49, 48], [114, 86, 55], .196],
};

export function glazing({ type, rows, seed }) {
  const [glass, frame, lit] = styles[type];
  const rand = mulberry32(seed * 7159);
  const art = type === 'art', first = type === 'first';
  const hotel = rows < 30, height = hotel ? 256 : 512;
  const L = leveledGlass({ rows, pixels: 7, height });
  const { day, night } = L;
  for (const map of [day, night]) {
    for (let y = 24; y < height - 7 * rows; y++) for (let x = 0; x < map.width; x++) {
      if (type === 'park2') {
        // The lake-facing blades are backlit. Map this strip once
        // across the width, with a taller wash on the upper half.
        const v = Math.min(1, (height - rows * 7 - y) / 40);
        const u = x / map.width * 7 % 1;
        const rib = Math.abs(u - .5);
        const joint = y % 5 === 0;
        const w = (.45 + v * .48) * Math.min(1, Math.max(.07, 1.53 - 4.6 * rib));
        const pane = joint ? [52, 68, 83] : [87, 103, 112];
        paint(map, x, y, map === day ? pane : [192, 174, 244].map(c => c * w * (joint ? .76 : 1)));
        continue;
      }
      if (first) {
        // Uplight within the two deep returns of the crown. Leave
        // the strip that feeds the room lights completely independent.
        const u = x / map.width;
        const v = (height - rows * 7 - y) / 60;
        const pool = Math.pow(Math.max(0, Math.cos(Math.PI * 3 * u)), 4) * Math.exp(-v * 2.2);
        const intensity = .53 + .32 * pool + .1 * (1 - v);
        const seam = x % (map.width / 16) < map.width / 256;
        const panel = seam ? [105, 74, 45] : [194, 152, 100];
        paint(map, x, y, map === day ? panel : [255, 187, 94].map(c => c * intensity * (seam ? .55 : 1)));
        continue;
      }
      const edge = !(x % (map.width / 64)) || y % 5 === 0;
      const tone = edge ? [119, 145, 159] : [42, 62, 77];
      paint(map, x, y, map === day ? tone : edge ? [17, 25, 32] : [3, 4, 5]);
    }
  }

  for (let r = 0; r < rows; r++) {
    // Residential floors at Artwin start at 4. Floors 20 and 40
    // contain plant and refuges instead of flats.
    const service = art && (r === 16 || r === 36);
    const high = art && r >= 48;
    const fascia = high ? [72, 89, 107] : frame;
    const view = type === 'holiday' && r === rows - 1;
    const density = type === 'holiday' && r < 9 ? .136 : lit;
    let rest = 0, strength, tint;
    for (let i = 0; i < 64; i++) {
      if (rest-- <= 0) {
        const colour = rand();
        tint = colour < .08 ? [183, 218, 255] : colour < .56 ? [255, 206, 137] : [254, 236, 201];
        strength = !service && (view || rand() < density) ? (view ? .52 : .55 + rand() * .43) : .023;
        rest = hotel ? 0 : rand() < .43 ? 1 : 2;
      }
      // At Sheraton the pool and banquet levels have a deeper clear
      // facade below the guest floors. The plant screen above is unlit.
      const grand = type === 'sheraton', side = grand && (i >= 22 && i < 29 || i >= 51);
      if (grand) {
        if (r >= 18 || r < 3 || side || i % 9 === 5 && r % 5) strength = .017;
        else if (tint[0] > 200) tint = [255, 191 + i % 4 * 10, 116 + (r % 3) * 13];
      }
      const blind = Math.floor(rand() * 4);
      const tintShift = Math.round(rand() * 30 - 15) + (high ? -17 : 0) + Math.floor(10 * r / rows);
      const closed = (i + (r >> 1)) % 15 === 2;
      for (let y = 0; y < 7; y++) {
        const line = height - 1 - r * 7 - y;
        const shade = y >= 7 - blind;
        const dark = y === 1 ? 20 : y === 6 ? 14 : 0;
        const tone = !grand ? 0 : side ? 26 : r < 3 ? -24 : 12;
        const change = tone + tintShift + (shade ? 25 : 0) - dark - (closed ? 29 : 0);
        const pane = service ? (y % 2 ? [45, 61, 68] : [87, 101, 108]) : glass.map(c => c + change);
        for (let x = 0; x < 4; x++) {
          const trim = !y || art && !high && y === 1;
          const body = !x ? fascia.map(c => c - (first ? 19 : 31)) : pane;
          paint(day, 4 * i + x, line, trim ? fascia : body);
        }
        for (let x = 0; x < 8; x++) {
          const alpha = !x || !y || art && y === 1 && !high ? .024
            : x === 4 ? .21 : shade ? .19 : y === 1 ? .55 : .97;
          const bulb = tint.map(c => c * strength * alpha);
          if (art && !high) {
            // Amber spill from below reaches the stone bands of the
            // three lower wings. Leave the upper blue glass in shadow.
            const gain = .45 + .55 * Math.pow(1 - r / 48, 1.6);
            const pale = !x || y < 2, core = i % 7 === 3;
            const spill = gain * (pale ? core ? .46 : .87 : core || service ? .13 : .245);
            const wash = [197, 136, 57];
            for (let q = 0; q < 3; q++) bulb[q] = Math.max(bulb[q], wash[q] * spill);
          }
          paint(night, 8 * i + x, line, bulb);
        }
      }
    }
  }
  if (hotel) {
    // More space between the hotel lobby and the light palette keeps
    // the small panes from picking up multiple colours in the mip chain.
    const bottom = height - rows * 7 - 1;
    for (const map of [day, night]) {
      for (let y = 24; y <= bottom; y++) {
        const row = Math.max(5, 22 - Math.floor((bottom - y) / 4));
        const pitch = map.width * 4;
        map.data.copyWithin(y * pitch, row * pitch, (row + 1) * pitch);
      }
    }
    L.foyer = (k, pts, slot, tone = 0xffffff) =>
      L.screen(k, pts, slot * 8 + .45, slot * 8 + 7.55, 60, 60, tone);
    if (type === 'holiday') {
      const names = Object.keys(PALETTE);
      const w = night.width / names.length;
      const start = w * names.indexOf('green');
      for (let i = 0; i < w; i++) for (let j = 0; j < 4; j++)
        paint(night, start + i, j, [47, 245, 87]);
    }
  }
  return L;
}
