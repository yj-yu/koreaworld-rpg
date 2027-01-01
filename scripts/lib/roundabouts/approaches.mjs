// Fit the through streets before cutting the circulating lane. Each pair of cuts
// must be on the same street even if the address line changes tile on the island.
// These are decimetre game centre lines, not survey lane paths. See docs/ASSETS.md.
function road(tiles, key, c, width, x, z, X, Z) {
  const match = tiles.get(key)?.roads.filter(q => q.c === c && q.w10 === width && !q.fl &&
    q.pts[0] === x && q.pts[1] === z && q.pts.at(-2) === X && q.pts.at(-1) === Z);
  if (match?.length === 1) return match[0].pts;
}

// Route 13. The old chord went 16.5 m south of a ring of radius 14.8 m.
// Midpoints of the opposing inner lanes, with short ties to the side roads.
function route13(tiles) {
  const west = road(tiles, '13,506', 2, 173, 6504.3,253201, 6965.6,253212.2);
  const east = road(tiles, '14,506', 2, 173, 6965.6,253212.2, 7355.5,253465.9);
  const north = road(tiles, '14,506', 2, 144, 7009.8,252979.1, 7017.9,253222.6);
  const south = road(tiles, '14,506', 3, 55, 7029.6,253225.1, 7002.9,253281.5);
  if (!west || !east || !north || !south || west.at(-16) !== 6889.5 || east[4] !== 7144.9) return false;
  const seam = [6965.6,253203.2], hub = [7020,253206.1];
  west.splice(-14, 14, 6907.8,253209.5, 6924.5,253207, 6937,253205.3, 6951,253204, ...seam);
  east.splice(0, 4, ...seam, 6985.9,253203.2, ...hub, 7055.3,253212.8, 7063.2,253214.8,
    7074,253217.9, 7090,253223.3, 7106,253229.9, 7129.4,253240.9);
  north.splice(-2, 2, ...hub);
  south.splice(0, 2, ...hub, 7028,253233);
  return true;
}

// Route 31. A short end on the north-east got thrown away as a stub. Keep the
// seam beyond the lane. The A2 south approach meets a farm road at grade.
// Leave both narrow frontage roads in place.
function route31(tiles) {
  const west = road(tiles, '412,348', 2, 216, 206073.6,174141.1, 206404.6,174001.3);
  const mid = road(tiles, '412,347', 2, 216, 206404.6,174001.3, 206444.5,173989.2);
  const east = road(tiles, '413,347', 2, 216, 206444.5,173989.2, 207047.7,173753.2);
  const farm = road(tiles, '412,348', 3, 58, 206509.6,174139.2, 206455.4,174144.1);
  if (!west || !mid || !east || !farm || west.at(-8) !== 206345.5 || mid.length !== 4 || farm.length !== 4) return false;
  const a = [206405.7,174013], hub = [206431,174002.5], b = [206464.6,173980.9];
  west.splice(-6, 6, 206366.1,174022.2, 206383,174016, ...a);
  mid.splice(0, 4, ...a, ...hub, ...b);
  east.splice(0, 2, ...b, 206475.2,173975.5);
  const tie = [206486.8,174141.3];
  farm.splice(2, 0, ...tie);
  tiles.get('412,348').roads.push({ c: 2, fl: 0, w10: 158,
    pts: [...hub, 206439.9,174025.5, 206448.9,174047.5, 206471.2,174102.5, 206480.9,174126.5, ...tie] });
  return true;
}

// Some surveyed arms stop just short of the circulating lane, or share an
// old turn vertex that leaves a sub-6 m stub after cutting. Move the common
// vertex in the packs so rendering, vehicles and routes see the same junction.
// An approach can span two road tiles. Change a junction only as a whole.
function fitArms(tiles, specs) {
  const paths = specs.map(([key, c, w, x, z, X, Z]) => road(tiles, key, c, w, x, z, X, Z));
  if (paths.some((p, i) => !p || p.length !== specs[i][7] * 2)) return false;
  for (const [i, row] of specs.entries()) {
    const [first, count, ...points] = row.slice(8);
    paths[i].splice(2 * first, 2 * count, ...points);
  }
  return true;
}

// Route 37. The east-west chord had two turns at the SW landing.
// Use the centre of the splitter between the second points from
// the ring on B2 1247948 and 1247950. The landing is an estimate
// inside the old deck footprint. Keep its width to the ring.
function route37(tiles, hub) {
  const rows = tiles.get('92,324')?.roads;
  const decks = rows?.filter(r => r.c === 3 && r.fl === 1 && r.w10 === 86 && r.pts.length === 4 &&
    r.pts[0] === 46033 && r.pts[1] === 162495.3 && r.pts[2] === 46044.9 && r.pts[3] === 162454.7);
  if (decks?.length !== 1) return false;
  const deck = decks[0], end = [46041.1,162458.1];
  const spur = road(tiles, '92,324', 2, 155, 46044.9,162454.7, 46051.8,162449.2);
  if (spur?.length !== 4 || !fitArms(tiles, [
    ['91,324',2,155, 45976.7,162399.9,46006.5,162419.3, 3, 1,2, 45991.2,162406.5,46005.4,162413.9],
    ['92,324',2,155, 46006.5,162419.3,46044.9,162454.7, 2, 0,2, 46005.4,162413.9,46019.5,162421.4,...hub],
    ['92,324',2,155, 46051.8,162449.2,46476.4,162418.3, 15, 0,1, ...hub,46075.9,162441.1,46099.5,162445.2],
    ['92,324',3,101, 46064.5,162483.2,45984.5,162022.5, 3, 1,1, 46060,162469.9,46055.5,162454.6,...hub,46043.8,162412.5,46040.7,162388.7,46036.9,162365],
  ])) return false;
  deck.pts.splice(2, 2, ...end);
  const link = rows.find(r => r.pts === spur);
  link.c = deck.c;
  link.w10 = deck.w10;
  link.pts = [...end, ...hub];
  return true;
}

function sideRoads(tiles) {
  // Each row identifies a tile, road class, width in dm, original endpoints
  // and vertex count, then the range (first, count) and new centre points.
  const a = [-30306,182495.2], sw = [-30330.5,182527.2];
  const b = [-24649,90940.3], c = [-7496.7,192940.5], d = [901.3,250922.2];
  const e = [67443.4,277604.3];
  const f = [-23155.1,236524.7], g = [130373.2,8471.5], h = [46046.6,162434.3];
  return [
    // Route 15: the west address line used to cross the island and
    // continue to the SE arm. Use a shared axis between the A2 inner
    // lanes. Keep the northern frontage junction outside the loop.
    fitArms(tiles, [
      ['-47,472',2,220, -23394.5,236038.7,-23162.8,236477.6, 4, 1,3, -23177.9,236434.7,-23161.9,236464.7,-23157.6,236474.7],
      ['-47,472',4,34, -23159,236484.8,-22997.1,236462.3, 6, 0,1, -23154.9,236484.7],
      ['-47,473',2,173, -23294.5,236512.9,-23133,236534.3, 8, 7,1, -23205.1,236526.9,-23190.1,236527.9,...f],
      ['-47,473',2,220, -23162.8,236477.6,-23041.2,236642.9, 7, 0,5, -23157.6,236474.7,-23154.9,236484.7,-23153.8,236494.7,...f,-23126.7,236552.9,-23101.5,236578.6],
    ]),
    // Route 31: finish the western road at the measured junction.
    // The other side road is not in A2. Fit its mouth to the gap
    // between A4 footways. The short tying curves are estimates.
    fitArms(tiles, [
      ['260,16',3,79, 130303,8522.3,130332.4,8460.1, 2, 2,0, 130338.4,8459.5,130342.6,8460,130349.2,8464.4,130357.2,8468.1,...g],
      ['260,16',3,86, 130376,8461.6,130476.6,8422, 5, 0,2, ...g,130399.3,8461.4,130414,8454.9],
      ['260,16',1,260, 130341.7,8528.6,130499.5,8219.1, 5, 1,1, 130359.2,8498,...g,130391,8433.7],
      ['260,17',1,80, 130365.3,8483.9,130457,8594.8, 3, 0,1, ...g,130376.3,8488.5,130377.8,8491.5,130379.8,8493.3,130383.4,8494.4,130388.6,8495.5,130406.4,8501.3],
    ]),
    route37(tiles, h),
    // Route 26: the east and west roads met the SW arm behind the circle.
    fitArms(tiles, [
      ['-61,364',2,180, -29995.3,182017.3,-30305.1,182490.2, 2, 1,1, -30226,182371.2,-30289.5,182465.3,...a],
      ['-61,365',2,180, -30305.1,182490.2,-30318,182530.1, 2, 0,2, ...a,-30319.3,182518.2,...sw],
      ['-61,365',3,58, -30213.6,182479.6,-30315.7,182523, 2, 1,1, -30238,182488.2,-30271.9,182495.5,...a],
      ['-61,365',3,86, -30403.7,182494.7,-30313.3,182515.5, 2, 1,1, -30344,182493.6,...a],
      ['-61,365',3,65, -30315.7,182523,-30509.5,182605, 3, 0,1, ...sw,-30359,182545.2],
    ]),
    // Route 40, road 712 and Route 13: connect the two halves on the circle.
    fitArms(tiles, [
      ['-50,181',3,101, -24640,90958.9,-24480.6,90659.7, 8, 0,3, ...b,-24646.5,90904.5,-24642,90885.3],
      ['-50,182',3,101, -24683,91467.1,-24640,90958.9, 5, 4,1, -24652,91013.3,-24653.4,90975.5,...b],
    ]),
    fitArms(tiles, [
      ['-16,385',3,55, -7498.1,192923,-7506.2,192516, 6, 0,1, ...c,-7498.1,192903.5],
      ['-15,385',3,55, -7379,193004.8,-7498.1,192923, 3, 1,2, -7471.7,192951.5,...c],
      ['-15,385',4,52, -7472.1,193032,-7492.8,192940.1, 3, 1,2, -7489.2,192977,...c],
    ]),
    fitArms(tiles, [
      ['1,501',3,86, 897,250942.8,946.7,250528.9, 6, 0,1, ...d,906.1,250896.2],
      ['1,502',3,86, 732.7,251507.4,897,250942.8, 7, 6,1, 896.2,250948.6,...d],
    ]),
    // East of the bridge, two address lines share one two-way road to the fork.
    // A2 places the NE arm on the ring, not on the east road.
    fitArms(tiles, [
      ['134,555',1,82, 67425.3,277621.8,67454.7,277611.7, 2, 1,1, ...e],
      ['134,555',1,82, 67454.7,277611.7,67505,277612.3, 4, 0,3, ...e,67470.4,277608.2,67488.4,277608.9],
      ['134,555',1,80, 67511,277613.3,67299.3,277493.6, 21, 0,8, ...e],
      ['135,555',1,80, 67997.4,278008.2,67511,277613.3, 8, 7,1, 67505,277612.3],
      ['134,555',4,43, 67483.2,277609.7,67378.9,277510.2, 7, 0,3, ...e,67465.1,277588.5,67465.5,277582.8],
    ]),
  ];
}

// Route 31 at the five-arm circle. The address width (26 m)
// overlaps two building footprints. Approximate the nearby B2 road edges
// with an 8 m NE road and a 13 m SW road. Both ties to the wider line are stepped estimates. The
// shared ends keep the same coordinates and width as the next record.
function coastWidths(tiles) {
  const trunk = road(tiles, '260,16', 1, 260, 130341.7,8528.6, 130499.5,8219.1);
  const south = road(tiles, '260,17', 1, 260, 130115.6,8976.6, 130341.7,8528.6);
  const matches = (p, wanted) => p?.length === wanted.length && p.every((n, i) => n === wanted[i]);
  if (!matches(trunk, [130341.7,8528.6,130359.2,8498,130373.2,8471.5,130391,8433.7,130411.6,8397.4,130491.5,8241.5,130499.5,8219.1]) ||
      !matches(south, [130115.6,8976.6,130203.4,8807.4,130268.7,8676.9,130316.7,8574.4,130319.6,8566.1,130341.7,8528.6]) ||
      !road(tiles, '261,16', 1, 260, 130499.5,8219.1, 130500.6,8215.1) ||
      !road(tiles, '260,18', 1, 260, 129973.6,9255.8, 130115.6,8976.6)) return false;
  const ends = [
    ['260,16',1,80,130391,8433.7], ['260,16',3,86,130404.8,8409.9],
    ['260,16',1,80,130427.1,8367.1], ['260,16',4,34,130458.9,8304.2], ['260,16',1,80,130462.9,8296.6],
    ['260,17',1,80,130132.2,8944.5], ['260,17',1,80,130157.8,8895.8], ['260,17',1,80,130240.6,8732],
    ['260,17',3,79,130271,8671.1], ['260,17',1,80,130278.1,8655.3], ['260,17',3,79,130319.1,8567.6],
  ];
  // Keep a real vertex on the line at each T. With both navigation
  // sources present, a duplicate end may already have degree two.
  if (ends.some(([k,c,w,x,z]) => !tiles.get(k).roads.some(r => r.c === c && r.w10 === w && !r.fl &&
    (r.pts[0] === x && r.pts[1] === z || r.pts.at(-2) === x && r.pts.at(-1) === z)))) return false;
  function sections(key, pts, cuts) {
    const rows = tiles.get(key).roads, at = rows.findIndex(q => q.pts === pts);
    let start = pts.slice(0, 2);
    rows.splice(at, 1, ...cuts.map(([w10, ...tail]) => {
      const segment = { c: 1, fl: 0, w10, pts: [...start, ...tail] };
      start = tail.slice(-2);
      return segment;
    }));
  }
  sections('260,17', south, [
    [260, 130132.2,8944.5, 130157.8,8895.8, 130203.4,8807.4, 130240.6,8732],
    [240, 130251,8712.3],
    [220, 130261.3,8691.7],
    [200, 130268.7,8676.9, 130271,8671.1],
    [180, 130278.1,8655.3],
    [160, 130288,8635.7],
    [140, 130298.6,8613.1],
    [130, 130316.7,8574.4, 130319.1,8567.6, 130341.7,8528.6],
  ]);
  sections('260,16', trunk, [
    [130, 130359.2,8498, 130373.2,8471.5],
    [80, 130391,8433.7, 130404.8,8409.9, 130411.6,8397.4, 130427.1,8367.1, 130443.6,8334.9],
    [100, 130451.4,8319.7],
    [120, 130458.9,8304.2],
    [140, 130462.9,8296.6],
    [160, 130471,8281.5],
    [180, 130478.3,8267.2],
    [200, 130485.6,8253],
    [220, 130491.5,8241.5, 130492.5,8238.6],
    [240, 130496.2,8228.4],
    [260, 130499.5,8219.1],
  ]);
  return true;
}

// Route 29. The two access streets NE and SW meet the main road
// before the circle. The narrow west road enters from the parking
// area. Its old continuation across the south exit was a second
// copy of that turn. Keep the outer junctions, including both ends
// of the cross street north of the NE fork.
function route29(tiles) {
  const hub = [-9929.7,222133.7], ne = [-9903.2,222087.1], sw = [-9965.9,222195.2];
  const main = road(tiles, '-21,444', 2, 220, -10105.2,222456,-9925.8,222138.6);
  if (main?.length !== 4 || !road(tiles, '-20,444', 4, 34, ...ne, -9919,222070.8) ||
      !fitArms(tiles, [
        ['-20,443',2,144, -9915.3,222116.2,-9716.3,221482.5, 27, 0,1, ...ne],
        ['-20,444',2,144, -9925.8,222138.6,-9915.3,222116.2, 2, 0,2, ...hub,-9915.2,222108.3,...ne],
        ['-20,444',4,34, -9924.5,222125.1,-9804.4,221995.3, 10, 0,3, ...ne],
        ['-20,444',4,34, -9992,222248.4,-9940.9,222145.7, 7, 4,3],
        ['-20,444',4,52, -10012.2,222112.8,-9916.8,222154.1, 4, 2,2, -9954.5,222139.3,...hub],
        ['-20,444',3,86, -9933.8,222124.8,-9563.9,222345.3, 11, 0,2, ...hub,-9904.6,222126.7],
        ['-20,444',3,115, -9640.6,222596,-9960.3,222090.3, 6, 3,2, -9916.8,222154.1,...hub,-9953.2,222101.2],
      ])) return false;
  // Four lanes at the circle. Taper back to the wider address street.
  main.splice(2, 2, -9998.1,222257.9);
  const roads = tiles.get('-21,444').roads;
  let start = main.slice(-2);
  for (const [w10, pts] of [
    [200, [-9989.8,222242.3]], [180, [-9981.6,222226.7]],
    [160, [-9973.3,222211]], [144, [...sw, -9945.2,222162.6,...hub]],
  ]) {
    roads.push({ c: 2, fl: 0, w10, pts: [...start, ...pts] });
    start = pts.slice(-2);
  }
  return true;
}

export function fitRoundApproaches(tiles) {
  return { route13: route13(tiles), route31: route31(tiles), branches: sideRoads(tiles), coast: coastWidths(tiles), route29: route29(tiles) };
}
