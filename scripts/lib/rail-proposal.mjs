// Proposed Susaek to Gwangmyeong high speed line. Both OSM ways
// are railway=proposed, proposed:railway=rail (version 1, 2026-10-28).
// Overture 2026-11-18.0 reports class unknown and no construction flag.
// Restrict the exclusion to these sources while they remain unclassified.
// Record IDs can be the bare number, w123@1 or way/123.
export function proposedRail({ cls, osm, name }) {
  if (cls !== 'unknown') return false;
  const id = /^(?:w(?:ay[/ :])?)?(\d+)(?:@\d+)?$/.exec(String(osm))?.[1];
  return id ? routes.has(+id) : name === '수색-광명 고속철도';
}

// © OpenStreetMap contributors, ODbL. https://www.openstreetmap.org/copyright
// Way 1572476944 and 1572476945 in game metres, rounded to 1 cm.
// The released tiles only have coordinates. Never drop a whole class.
const routes = new Map([
  [1572476944, [
    -7723.29,15504.77, -7417.53,14731.49, -7239.37,14219.25, -7199.04,14004.66,
    -7191.3,13805.69, -7217.15,13607.3, -7278.86,13341.02, -7375.2,13017.66, -7620.99,12358.37,
    -7725.62,12009.97, -7763.31,11836.66, -7788.93,11651.28, -7799.39,11489.42,
    -7794.73,11327.55, -7762.91,11096.55, -7699.91,10871.65, -7614.72,10670.17,
    -7508.37,10467.87, -7375.56,10249.64, -6911.52,9517.24, -5790.46,7772.14, -5449.31,7381.85,
    -5236.62,7194.13, -4690.59,6822.97, -4209.28,6520.15, -2809.21,5733.6, -2632.59,5588.37,
    -1209.42,4225.9, -623.62,3632.49, -576.97,3547.53, -551.46,3455.12, -533.27,3360,
    -530.84,3262.55, -593.5,2733.8, -608.95,1265.46, -611.93,450.14, -639.86,298.44,
    -719.97,169.83, -822.73,75.12, -950.36,-9.45, -1119.87,-84.43, -2320.7,-397,
    -2627.61,-435.12, -3001.48,-398.69, -3867.92,-163.57, -4186.58,-129.15, -4925.7,-140.44,
    -5174.05,-170.87, -5382.47,-223.9, -5553.42,-294.14, -6142.11,-650.64, -6465.66,-891.99
  ]],
  [1572476945, [
    -7729.29,15503.03, -7422.56,14727.37, -7245.55,14218.22, -7206.22,14004.6,
    -7198.23,13806.63, -7223.81,13609.25, -7285.37,13341.43, -7381.49,13018.94,
    -7626.9,12361.44, -7731.59,12012.79, -7769.3,11839.35, -7794.94,11653.86,
    -7805.38,11490.79, -7800.7,11327.73, -7768.78,11096.51, -7705.32,10870.93,
    -7619.5,10668.39, -7513.02,10465.96, -7380.07,10247.62, -6915.62,9514.96, -5794.69,7770.01,
    -5452.67,7378.41, -5238.98,7189.9, -4693.65,6819.21, -4212.1,6516.2, -2812.16,5729.52,
    -2635.15,5584.07, -1213.95,4222.58, -628.97,3628.9, -583.24,3545.05, -558.66,3453.76,
    -541.39,3359.78, -539.86,3263.45, -602.5,2733.58, -616.17,1265.47, -621.93,451.83,
    -648.4,301.93, -726.58,175.68, -829.79,84.44, -957.54,0.85, -1118.79,-70.48,
    -2322.47,-385.62, -2627.03,-425.9, -2988.51,-390.44, -3866.59,-152.71, -4182.89,-118.99,
    -4925.82,-131.52, -5174.31,-162.2, -5385.28,-216.21, -5557.77,-287.93, -6144.67,-646.44,
    -6469.78,-888.98
  ]]
]);

function on(p, x, z) {
  for (let i = 2; i < p.length; i += 2) {
    const u = p[i - 2], v = p[i - 1], dx = p[i] - u, dz = p[i + 1] - v;
    const t = Math.min(1, Math.max(0, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(x - u - t * dx, z - v - t * dz) < .09) return true;
  }
  return false;
}

// Maximum rounding error of 7.1 cm per decoded point. Require a single
// way to match the entire piece, including both ends.
export function proposedPiece([cls, a]) {
  if (cls !== 3 || a.length < 6) return false;
  for (const [id, p] of routes) {
    let x = 0, z = 0;
    for (let i = 0; i < a.length; i += 3) {
      x += a[i]; z += a[i + 1];
      if (!on(p, x / 10, z / 10)) break;
      if (i + 3 === a.length) return id;
    }
  }
  return false;
}

// Recover only the estimated posts of a removed piece. The Seoul and
// regional writers start 25 m in, repeat every 50 m and offset the base
// 2.6 m along a normal. The arm points back to the centre of that track.
export function mastMarks([, a]) {
  const out = [];
  let x = a[0] / 10, z = a[1] / 10, at = 25;
  for (let i = 3; i < a.length; i += 3) {
    const u = a[i] / 10, v = a[i + 1] / 10, len = Math.hypot(u, v);
    while (len && at < len) {
      out.push([x + u * at / len, z + v * at / len, u / len, v / len]);
      at += 50;
    }
    x += u; z += v; at -= len;
  }
  return out;
}

export function plannedMast(marks, post, regional) {
  const angle = regional ? 2 : 3;
  if (post[angle + 1] !== 1) return false;
  const u = Math.sin(post[angle]), v = Math.cos(post[angle]);
  const x = post[0] + u * 2.6, z = post[1] + v * 2.6;
  return marks.some(([a, b, dx, dz]) => Math.abs(x - a) < .18 && Math.hypot(x - a, z - b) < .18 && Math.abs(u * dx + v * dz) < .025);
}
