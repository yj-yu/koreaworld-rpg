// Two-tone synthetic turf, clay cutouts and field paint. No photographic textures.
import { panels, BASE, POLE, PLATE, mound } from './gocheok-plan.js';
import { shapes, sheet } from './shapes.js';

const { PI, sin, cos, hypot } = Math;
const chalk = '#fbfaf0',
  clay = '#b46843';
function carpet(c, w, h) {
  const step = w / 160;
  c.scale(step, step);
  c.translate(80, 22);
  c.fillStyle = '#518543';
  c.fillRect(-80, -22, 160, 160);
  for (let i = -10; i < 11; i++) {
    c.fillStyle = i % 2 ? '#417f46' : '#57934b';
    c.fillRect(i * 7.4, -22, 7.42, 160);
  }
  function polygon(points, colour, width = 0) {
    c.beginPath();
    for (const [x, z] of points) c.lineTo(x, z);
    c.closePath();
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = colour;
      c.stroke();
    } else {
      c.fillStyle = colour;
      c.fill();
    }
  }
  function circle(x, z, r, colour) {
    c.fillStyle = colour;
    c.beginPath();
    c.arc(x, z, r, 0, PI * 2);
    c.fill();
  }
  // Warning track and shade below the stands.
  const boundary = panels.map((p) => [p.x, p.z]);
  c.lineJoin = 'round';
  polygon(boundary, '#a45c42', 7.6);
  polygon(boundary, '#814334', 0.45);
  for (let j = 0; j < 18; j++) polygon(boundary, 'rgba(16,23,39,.045)', 0.6 + j * 0.46);
  const dirt = [
    [0, -2.2],
    [BASE + 1.8, BASE - 1.2],
  ];
  for (let j = -60; j <= 60; j++) dirt.push([-29 * sin(j * 0.023), 18.9 + 29 * cos(j * 0.023)]);
  dirt.push([-BASE - 1.8, BASE - 1.2]);
  polygon(dirt, clay);
  polygon(dirt, 'rgba(98,45,29,.29)', 0.13);
  polygon(
    [
      [0, 2.6],
      [BASE - 2.65, BASE],
      [0, BASE * 2 - 2.7],
      [2.65 - BASE, BASE],
    ],
    '#58964f',
  );
  for (const s of [-1, 1]) {
    circle(s * BASE, BASE, 3.35, clay);
    circle(s * 12, -3.4, 2.25, '#934c39');
    circle(s * 12, -3.4, 1.6, '#263f5e');
    c.beginPath();
    c.arc(s * 12, -3.4, 1.47, 0, PI * 2);
    c.strokeStyle = chalk;
    c.lineWidth = 0.09;
    c.stroke();
    c.save();
    c.translate(s * 23, 16);
    c.rotate((-s * PI) / 4);
    c.strokeStyle = chalk;
    c.lineWidth = 0.1;
    c.strokeRect(s * 1.1, 0, s * 2.3, 5.4);
    c.restore();
  }
  circle(0, BASE * 2, 3.9, clay);
  circle(0, 0, 4.12, clay);
  circle(0, PLATE + 0.46, 2.75, '#9c573b');
  // Foot traffic wears the batter's boxes, the arcs around the bags and
  // both ends of the mound more lightly than the groomed clay beside them.
  for (const [x, z, r] of [
    [0, 0, 3.54],
    [BASE, BASE, 2.91],
    [-BASE, BASE, 2.91],
    [0, BASE * 2, 2.9],
    [0, 18, 2.9],
  ]) {
    const wash = c.createRadialGradient(x, z, 0.2, x, z, r);
    wash.addColorStop(0, 'rgba(241,192,132,.46)');
    wash.addColorStop(0.76, 'rgba(224,150,88,.15)');
    wash.addColorStop(1, 'rgba(142,56,28,.04)');
    circle(x, z, r, wash);
  }
  for (let i = 0; i < 1850; i++) {
    const x = (i % 2 ? 1 : -1) * (0.76 + 0.53 * sin(i * 39.4)),
      z = sin(i * 12.13) * 0.74 + 0.17 * cos(i * 134.2);
    c.fillStyle = i % 3 ? 'rgba(108,53,29,.18)' : 'rgba(235,180,123,.26)';
    c.fillRect(x, z, 0.02 + 0.08 * sin(i * 0.3), 0.05);
  }
  const shade = c.createRadialGradient(0, 50, 18, 0, 50, 96);
  shade.addColorStop(0, 'rgba(246,255,202,.045)');
  shade.addColorStop(0.67, 'rgba(90,125,90,.02)');
  shade.addColorStop(1, 'rgba(18,30,47,.34)');
  c.fillStyle = shade;
  c.fillRect(-80, -22, 160, 160);
  // Worn turf, scattered clay and rake streaks, deterministic on repeat visits.
  const pix = c.getImageData(0, 0, w, h),
    a = pix.data;
  let seed = 1781;
  for (let i = 0; i < a.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const x = (i >> 2) % w,
      z = (i >> 2) / w;
    const dirt = a[i] > a[i + 1];
    const d =
      ((seed >>> 24) / 255 - 0.5) * (dirt ? 34 : 18) +
      (dirt ? 3.8 : 1.8) * sin(x * 0.13 + cos(z * 0.09)) * cos(z * 0.12 + x * 0.07) +
      1.6 * cos(z * 0.77 + x * 0.09) +
      2.2 * sin(x * 0.041 - z * 0.011) * sin(z * 0.024);
    a[i] += d;
    a[i + 1] += d;
    a[i + 2] += d;
  }
  c.putImageData(pix, 0, 0);
}

export function buildField(T, group, detail) {
  const map = sheet(T, 2048, 2048, carpet);
  map.anisotropy = 8;
  const turf = new T.Mesh(new T.PlaneGeometry(160, 160), new T.MeshBasicMaterial({ map, toneMapped: false }));
  turf.name = 'gocheok-turf';
  turf.rotation.x = -PI / 2;
  turf.position.z = 58;
  group.add(turf);
  const S = shapes(T);
  // Paint as geometry so a 10 cm line stays unbroken from the fourth tier.
  const line = (x, z, X, Z, w = 0.103) =>
    S.box((x + X) / 2, 0.008, (z + Z) / 2, hypot(X - x, Z - z), 0.007, w, chalk, -Math.atan2(Z - z, X - x));
  for (const s of [-1, 1]) {
    line(s * 0.85, 0.85, s * POLE, POLE);
    line(s * 0.28, -0.86, s * 0.28, 0.97);
    line(s * 1.49, -0.86, s * 1.49, 0.97);
    line(s * 0.28, 0.97, s * 1.49, 0.97);
    line(s * 0.28, -0.86, s * 1.49, -0.86);
    line(s * 0.54, -0.86, s * 0.54, -2.42);
    const x = s * BASE;
    S.box(x, 0.005, BASE, 0.41, 0.093, 0.41, '#eee9da', PI / 4);
    // Foul pole, braces and fair-side yellow wing.
    const gold = '#ffca17';
    S.tube(s * POLE, 0, POLE, 0.17, 0.112, 19, gold);
    for (let y = 4; y < 19; y += 0.36) S.box(s * (POLE - 0.49), y, POLE, 0.98, 0.038, 0.05, gold);
    S.box(s * (POLE - 0.98), 4, POLE, 0.06, 15, 0.055, gold);
  }
  line(-0.54, -2.42, 0.54, -2.42);
  line(-BASE - 0.72, BASE - 0.72, -10.35, 8.91);
  S.box(0, 0.005, BASE * 2, 0.41, 0.093, 0.41, '#eee9da', PI / 4);
  S.quad([-0.216, 0.024, 0.43], [0.216, 0.024, 0.43], [0.216, 0.024, 0.215], [-0.216, 0.024, 0.215], chalk);
  S.quad([-0.216, 0.024, 0.215], [0.216, 0.024, 0.215], [0, 0.024, 0], [0, 0.024, 0], chalk);
  // Crown with flat pitching rubber and an actual rise under the player's shoes.
  buildMound(T, group);
  S.box(0, 0.267, PLATE + 0.076, 0.61, 0.016, 0.152, chalk);
  group.add(S.mesh(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: T.DoubleSide }), 'gocheok-diamond'));
  if (!detail) return;
  // Close-up fibres and the shadows of the banks above the track.
  const dust = sheet(T, 256, 256, (c, w, h) => {
    let seed = 283;
    for (let z = 0; z < h; z++)
      for (let x = 0; x < w; x++) {
        seed = Math.imul(seed, 48271) >>> 0;
        c.fillStyle = seed & 1024 ? '#292b24' : '#eae8c4';
        c.globalAlpha = (seed >>> 24) / 1900;
        c.fillRect(x, z, 1, 1);
      }
  });
  dust.wrapS = dust.wrapT = T.RepeatWrapping;
  dust.repeat.set(40, 40);
  const grain = new T.Mesh(
    turf.geometry.clone(),
    new T.MeshBasicMaterial({ map: dust, transparent: true, depthWrite: false, toneMapped: false }),
  );
  grain.rotation.x = -PI / 2;
  grain.position.set(0, 0.003, 58);
  group.add(grain);
}

// The pitching rubber is level on the crown. The sloped annulus uses the
// same radial height profile as the walking surface, including at its seams.
function buildMound(T, group) {
  const lip = PLATE + 0.46;
  const map = sheet(T, 512, 512, (c, w, h) => {
    const image = c.getImageData(0, 0, w, h),
      pixels = image.data;
    let seed = 84233;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const x = (i - w / 2) / 91,
          z = (j - h / 2) / 91,
          r = hypot(x, z);
        const k = (j * w + i) * 4;
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const grain = ((seed >>> 24) / 255 - 0.5) * 37;
        const wear = 32 * Math.exp(-x * x * 2.4 - (z + 0.84) ** 2 * 0.74);
        const v =
          grain + wear + 9 * sin(2 * x + cos(4 * z)) * cos(2 * z) + 5 * cos(r * 110) * sin(4 * x) + 4 * sin(z * 22 + sin(x * 9)) - r * 2;
        pixels[k] = 173 + v;
        pixels[k + 1] = 93 + v;
        pixels[k + 2] = 56 + 0.76 * v;
        pixels[k + 3] = 255;
      }
    c.putImageData(image, 0, 0);
    // Scuffed toe and landing areas, oriented toward home.
    for (const [u, v] of [
      [242, 190],
      [273, 197],
      [261, 99],
    ]) {
      for (let i = 0; i < 100; i++) {
        const x = u + 9 * cos(i * 7) + 3 * sin(i * 4),
          y = v + 5 * sin(i * 3) + 8 * cos(i * 1.5);
        c.fillStyle = i % 3 ? '#5f2f1b32' : '#f1bd8c50';
        c.fillRect(x, y, 4, 1.6);
      }
    }
    c.fillStyle = '#592e2280';
    c.fillRect(227, 212, 58, 18);
  });
  const xyz = [0, 0.268, lip],
    uv = [0.5, 0.5],
    idx = [];
  for (const r of [0.64, 2.74])
    for (let j = 0; j < 64; j++) {
      const a = (j * PI) / 32,
        x = r * sin(a),
        z = r * cos(a);
      xyz.push(x, 0.014 + mound(x, z + lip), z + lip);
      uv.push(0.5 + x / 5.62, 0.5 - z / 5.62);
      if (r > 0.64) continue;
      const m = j + 1,
        n = ((j + 1) % 64) + 1;
      idx.push(0, m, n, m, m + 64, n, n, m + 64, n + 64);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const clay = new T.Mesh(geo, new T.MeshBasicMaterial({ map, toneMapped: false, side: T.DoubleSide }));
  clay.name = 'gocheok-mound';
  group.add(clay);
}
