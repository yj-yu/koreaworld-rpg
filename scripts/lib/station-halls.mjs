import earcut from '../../src/earcut.js';
import footprints from '../../data/transit/station-entrance-footprints.json' with { type: 'json' };

// OpenStreetMap way 314952423 v10, building=train_station, layer=1 (ODbL).
// Decimetres in the Seoul grid. Keep the concourse above the tracks and
// separate from Woorim Lions Valley A. Piers and elevations are estimates,
// using the rail tile's upper rail level 15.9 m plus 7.8 m wire clearance.
function gasanHall() {
  const ring = [
    -83976,94304,-84015,94196,-83979,94183,-83972,94202,-83937,94190,
    -83954,94140,-83978,94149,-83990,94117,-83969,94110,-83949,94103,
    -84020,93902,-84120,93938,-84084,94040,-84342,94131,-84379,94029,
    -84478,94064,-84323,94502,-84440,94542,-84430,94568,-84419,94597,
    -84408,94631,-84230,94569,-84359,94215,-84319,94201,-84249,94400,
  ];
  const piers = [
    -84032,93930,-84093,93951,-84005,94182,-83953,94183,
    -84447,94080,-84395,94060,-84380,94322,-84324,94461,-84265,94532,
  ];
  return [ring, earcut(ring), 237, 279, piers, 144, 1];
}

// The rail approaches end at these elevated stations. The road, entrance
// and platform are on separate levels. Use the reviewed rings once, in the
// rail batch. Deck, roof and paired support positions are estimates.
export function stationHalls() {
  const halls = { '-9,9': [gasanHall()] };
  const levels = {
    330258695: [195, 255, 310], // Jungnang
    626515823: [405, 465, 516], // Sanggye
    613174312: [227, 301, 353], // Sindaebang
  };
  for (const [, , , , , , p, tag, way] of footprints) {
    if (tag !== 'elevated') continue;
    const [ground, deck, top] = levels[way], ring = p.map(v => Math.round(v * 10));
    const piers = [];
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      const x = p[i], z = p[i+1], dx = p[j] - x, dz = p[j+1] - z;
      const len = Math.hypot(dx, dz);
      if (len < 30) continue;
      const n = Math.ceil(len / 20);
      for (let k = 0; k < n; k++) {
        const u = (k + .5) / n, a = x + u*dx + 3*dz/len, b = z + u*dz - 3*dx/len;
        piers.push(Math.round(a * 10), Math.round(b * 10));
      }
    }
    halls[Math.floor(p[0]/1000) + ',' + Math.floor(p[1]/1000)] = [[ring, earcut(ring), deck, top, piers, ground, 1]];
  }
  return halls;
}
