// Jamsil's two terraces. In the distance the GLB carries the seat colours.
// At the ground each seat has its own pan and back. The moulded shells and
// steel brackets nearest the camera fit over those same cores in one batch.
import { terraceMap, nearestSeat, seatPosition } from './jamsil-terraces.js';
import { BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage,
  CanvasTexture, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Sphere, Vector3 } from 'three';

// https://stadium.seoul.go.kr/reserve/jamsil/mainstadium
// Match the published total. Locations within each sector are estimates.
const bays = 80, capacity = 65599, closeRange = 15;
const paint = [0x277bc0, 0xf1ebdc, 0xf3b531, 0xd43a30].map(hex => new Color(hex));
const stone = new Color(0xb2aea4), yellow = new Color(0xf8bb4b), iron = new Color(0x454748);
const up = new Vector3(0, 1, 0);
const between = (a, b, t) => a.clone().lerp(b, t);

// The four ramps meet the cross aisles in scripts/blender/jamsil.py.
// Use the same chords as the shell, including the flatter ends of the apron.
function section(i, upper) {
  const t = i * Math.PI * 2 / bays, c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t));
  const angle = t - 6.5 * Math.PI / 180;
  const radial = new Vector3(Math.cos(angle), 0, Math.sin(angle));
  function ring(a, b, h, k = 2) {
    const d = ((c / a) ** k + (s / b) ** k) ** (-1 / k);
    return new Vector3(.5, h, 2.5).addScaledVector(radial, d);
  }
  const front = upper ? ring(81, 113, 16.25) : ring(60, 103, 2.15, 2.3);
  const back = upper ? ring(110, 128.5, 32.3 + 4.55 * c * c) : ring(85, 115.8, 13.1);
  const aisle = between(front, back, .45);
  return [front, aisle, aisle.clone().addScaledVector(radial, 1.05), back];
}

// One small, reusable seat in metres, +z facing the field. Curved lips,
// a hollow grip, bolts, a box-section leg and an anchor plate.
function chair() {
  const positions = [], colors = [], indices = [];
  function quad(a, b, c, d, shade, end = shade) {
    const n = positions.length / 3;
    positions.push(...a, ...b, ...c, ...d);
    for (const v of [shade, shade, end, end]) colors.push(v, v, v);
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  // Sweep a rounded rectangle in cross section. Corners of the back
  // wrap towards the occupant, sides of the pan rise above the centre.
  function shell(profile, back) {
    let last;
    for (const [h, d, w, tone] of profile) {
      const line = [-1, -.52, .52, 1].map(k => {
        const curve = k * k * .029;
        return [w * k, h + (back ? 0 : curve), d + (back ? curve : 0)];
      });
      if (last) {
        const [prev, shade] = last;
        const lip = ([x, y, z]) => [x * .96, y - (back ? 0 : .044), z - (back ? .046 : 0)];
        const under = prev.map(lip), bottom = line.map(lip);
        for (let j = 0; j < 3; j++) {
          if (back && j === 1 && h === .788) {
            quad(prev[j], prev[j+1], under[j+1], under[j], .9, .35);
            quad(line[j], line[j+1], bottom[j+1], bottom[j], .48, .24);
            for (const k of [1, 2]) quad(prev[k], line[k], bottom[k], under[k], .66, .38);
            continue;
          }
          quad(prev[j], prev[j+1], line[j+1], line[j], shade, tone);
          quad(under[j], under[j+1], bottom[j+1], bottom[j], shade * .61, tone * .68);
          if (h === profile[1][0]) quad(prev[j], prev[j+1], under[j+1], under[j], .38);
          if (h === profile.at(-1)[0]) quad(line[j], line[j+1], bottom[j+1], bottom[j], .82);
        }
        for (const j of [0, 3]) quad(prev[j], line[j], bottom[j], under[j], tone * .83, tone * .51);
      }
      last = [line, tone];
    }
  }
  shell([[.375, .193, .188, .42], [.401, .214, .205, .97], [.446, .176, .217, 1.2],
    [.432, .06, .224, .87], [.429, -.096, .216, .57], [.46, -.164, .202, .43]], false);
  shell([[.414, -.128, .194, .33], [.50, -.119, .209, .79],
    [.688, -.147, .215, 1.04], [.744, -.158, .211, 1], [.788, -.167, .203, 1.07],
    [.82, -.18, .19, 1.24], [.831, -.192, .167, 1.34]], true);
  function block(x, y, z, w, h, d, shade) {
    const a = [x-w,y,z+d], b = [x+w,y,z+d], c = [x+w,y,z-d], e = [x-w,y,z-d];
    const top = [a,b,c,e].map(([x,y,z]) => [x,y+h,z]);
    quad(...top, shade * 1.4);
    const bottom = [a,b,c,e];
    for (let i = 0; i < 4; i++) {
      const j = (i+1) % 4;
      quad(bottom[i], bottom[j], top[j], top[i], shade * .55, shade);
    }
  }
  block(0, .002, -.058, .113, .032, .118, .12);
  block(0, .034, -.066, .048, .337, .056, .17);
  block(0, .366, -.032, .165, .069, .132, .13);
  for (const x of [-.137, .137]) block(x, .516, -.108, .009, .018, .007, .35);
  // The label lies on the flat panel above the fasteners.
  quad([-.039, .609, -.123], [.039, .609, -.123], [.039, .657, -.131], [-.039, .657, -.131], .9);
  const uv = new Float32Array(positions.length / 3 * 2);
  uv.set([.05,.06, .95,.06, .95,.94, .05,.94], uv.length - 8);
  const g = new BufferGeometry();
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// A small sheet of enamel number plates. The WebGL material looks up a
// different plate per instance, without making another pass over the stand.
function plates(material) {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e5e2d2';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#182535';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < 64; i++) ctx.fillText(i+1, i % 8 * 64 + 32, 256 - (i >> 3) * 32 - 7);
  const labels = new CanvasTexture(canvas);
  material.onBeforeCompile = shader => {
    shader.uniforms.numbers = { value: labels };
    shader.vertexShader = 'attribute float numberId; varying vec3 seatLabel;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nseatLabel = vec3(uv, numberId);');
    shader.fragmentShader = 'uniform sampler2D numbers; varying vec3 seatLabel;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      if (seatLabel.x > 0.0) {
        vec2 tile = vec2(mod(seatLabel.z, 8.), floor(seatLabel.z / 8.));
        diffuseColor.rgb = texture2D(numbers, (tile + seatLabel.xy) / 8.).rgb;
      }`);
  };
  material.addEventListener('dispose', () => labels.dispose());
}

// Pack the continuous terraces and distant chairs together. Positions have
// a 4 mm grid. The only changing buffer belongs to the nearby instances.
function concrete() {
  // Three faces per chair plus the steps, side panels and painted nosings.
  const size = capacity * 3 + 75000, scale = 240;
  const xyz = new Int16Array(size * 12), rgb = new Uint8Array(size * 12);
  const normals = new Int8Array(size * 12), index = new Uint32Array(size * 6);
  let count = 0;
  const normal = new Vector3(), edge = new Vector3();
  function quad(a, b, c, d, color, base, top = base) {
    normal.crossVectors(edge.subVectors(b, a), normal.subVectors(d === a ? c : d, a)).normalize();
    let n = count * 12;
    for (const point of [a, b, c, d]) {
      const light = 255 * (point === a || point === b ? base : top);
      xyz[n] = Math.round(point.x * scale);
      xyz[n+1] = Math.round(point.y * scale);
      xyz[n+2] = Math.round(point.z * scale);
      normals[n] = normal.x * 127;
      normals[n+1] = normal.y * 127;
      normals[n+2] = normal.z * 127;
      rgb[n] = Math.min(255, color.r * light);
      rgb[n+1] = Math.min(255, color.g * light);
      rgb[n+2] = Math.min(255, color.b * light);
      n += 3;
    }
    const i = count * 4;
    index.set([i, i+1, i+2, i, i+2, i+3], count++ * 6);
  }
  function finish(material) {
    const geo = new BufferGeometry(), end = count * 12;
    geo.setAttribute('position', new BufferAttribute(xyz.subarray(0, end), 3, true));
    geo.setAttribute('normal', new BufferAttribute(normals.subarray(0, end), 3, true));
    geo.setAttribute('color', new BufferAttribute(rgb.subarray(0, end), 3, true));
    geo.setIndex(new BufferAttribute(index.subarray(0, count * 6), 1));
    const mesh = new Mesh(geo, material);
    mesh.scale.setScalar(32767 / scale);
    geo.boundingSphere = new Sphere(new Vector3(), 1.05);
    mesh.name = 'Jamsil terraces';
    return mesh;
  }
  return { quad, finish };
}

function level(p, h) { return p.clone().setY(h); }

// Span each half-block from a sector seam to the stairs. Shorter blocks
// behind the goals have fewer rows so the chairs keep their depth.
function terrace(rows, quad, rings, i, ramp, floors) {
  const upper = ramp >= 2, rear = ramp % 2;
  const centre = i + (i % 2 ? 0 : 1);
  const [a, b] = rings[centre].slice(rear * 2);
  const [c, d] = rings[i % 2 ? i+1 : i].slice(rear * 2);
  const length = Math.hypot(a.x - b.x, a.z - b.z);
  const n = Math.round(length / .64);
  const sector = Math.abs((centre + 20) % 40 - 20);
  const zone = (upper ? [5, 9, 11] : [7, 9, 13]).filter(stop => sector > stop).length;
  const color = paint[zone];
  const portal = !ramp && [13, 27, 53, 67].includes(centre);
  const sign = i % 2 ? 1 : -1;
  const side = (t, u) => between(between(a, b, t), between(c, d, t), u);
  const stair = .78 / a.distanceTo(c);
  const shade = upper ? (rear ? .58 : .86) : (rear ? .93 : 1.04);
  for (let row = 0; row < n; row++) {
    const t = row / n, f = (row+1) / n;
    const light = shade * (1 - (rear ? .49 : .17) * t);
    // Split the stairs around the hood, then reunite the flights with
    // a wide tread where the roof meets the rake.
    const opening = centre === 1 || (!upper && centre === 79);
    const slot = rear ? (opening ? 2.02 : 1.24) : portal ? 4.36 : 0;
    const end = rear ? 5.72 : 7.1;
    const inner = t * length < end ? slot / a.distanceTo(c) : 0;
    const outer = stair + inner;
    const edge = !inner && (row - 1) * length / n < end ? stair + slot / a.distanceTo(c) : outer;
    // Individual risers, half-steps at the aisle, and a yellow edge.
    const parts = Math.max(2, Math.round((b.y - a.y) / n / .18));
    for (let j = 0; j < parts; j++) {
      const s = t + j / (n * parts), v = t + (j+1) / (n * parts);
      const l = side(s, inner), r = side(s, edge), ll = side(v, inner), rr = side(v, edge);
      const x = level(l, ll.y + .025), y = level(r, rr.y + .025);
      ll.y += .025; rr.y += .025;
      floors.add(x, y, rr, ll, ramp);
      quad(l, r, y, x, stone, light * .36, light * .53);
      quad(x, y, between(y, rr, .22), between(x, ll, .22), yellow, light * .95);
      quad(between(x, ll, .22), between(y, rr, .22), rr, ll, stone, light, light * .68);
    }
    const l = side(t, edge), r = side(t, 1), ll = side(f, edge), rr = side(f, 1);
    ll.y += .026; rr.y += .026;
    const x = level(l, ll.y), y = level(r, rr.y);
    quad(l, r, y, x, stone, light * .21, light * .44);
    quad(x, y, rr, ll, stone, light * .74, light * .16);
    quad(l, x, ll, l, stone, light * .46);
    quad(r, y, rr, r, stone, light * .42);
    const left = between(x, ll, .56), right = between(y, rr, .56);
    const axis = right.clone().sub(left);
    const width = Math.hypot(axis.x, axis.z);
    const rise = axis.y / width;
    axis.setY(0).normalize();
    const front = new Vector3(-axis.z * sign, 0, axis.x * sign);
    // Reserve clearance beside the access hoods and four tunnels, and
    // behind the big screen on the south curve.
    const cut = portal && t * length < 7.1 ? 4.55 : rear && t * length < 5.84 ? 2.17 : 0;
    const gap = Math.max(.06, cut - edge * a.distanceTo(c));
    const start = left.clone().addScaledVector(axis, gap);
    start.y += gap * rise;
    let span = width - gap - .04;
    // The screen masks the first rows of two upper blocks. Shorten the
    // affected rows at the screen edge instead of filling behind it.
    if (upper && start.y < 30 && (start.z - 2.5) * .994 + (start.x - .5) * .113 > 111) {
      const u = (start.x - .5) * .994 - (start.z - 2.5) * .113;
      const du = axis.x * .994 - axis.z * .113;
      if (Math.abs(u) < 15) {
        const skip = (Math.sign(du) * 15 - u) / du;
        start.addScaledVector(axis, skip);
        start.y += skip * rise;
        span -= skip;
      } else if (u * du < 0) span = Math.min(span, (Math.sign(u) * 15 - u) / du);
    }
    const run = { start, axis, rise, front, span, color, light,
      seed: i * 83 + row * 37 + ramp, sign, block: Math.floor(((i + 1) % bays) / 2) * 4 + ramp, row };
    if (span >= .47) rows.push(run);
    floors.add(x, y, rr, ll, ramp, run);
  }
}

// Distribute complete chairs to the widest remaining gaps, leaving room
// for the rim of each shell. Respect the stair and portal cuts above.
function allocate(rows) {
  const pitch = rows.reduce((sum, r) => sum + r.span, 0) / capacity;
  let remaining = capacity;
  for (const r of rows) {
    r.count = Math.floor(r.span / pitch);
    remaining -= r.count;
  }
  const next = r => r.span / (r.count + 1);
  for (const r of [...rows].sort((a, b) => next(b) - next(a))) {
    if (!remaining) break;
    if (next(r) < .458) throw Error('Jamsil seat narrower than its shell');
    r.count++;
    remaining--;
  }
  // The two halves meet at the sector seam. Keep counting past it.
  const halves = new Map();
  for (const r of rows) if (r.sign > 0) halves.set(r.block * 100 + r.row, r.count);
  for (const r of rows) {
    if (!r.count) continue;
    r.offset = r.sign > 0 ? 0 : (halves.get(r.block * 100 + r.row) ?? 0);
    r.step = r.span / r.count;
    r.start.addScaledVector(r.axis, r.step / 2);
    r.start.y += r.step * r.rise / 2;
  }
}

function cores(row, quad) {
  const { start, axis, rise, front, step, count, light, color, seed } = row;
  const p = new Vector3();
  function point(u, h, v) {
    return p.clone().addScaledVector(axis, u).addScaledVector(front, v).addScaledVector(up, h);
  }
  for (let k = 0; k < count; k++) {
    p.copy(start).addScaledVector(axis, k * step);
    p.y += k * step * rise;
    const gain = light * wear(seed + k);
    const u = point(-.19, .405, -.155), v = point(.19, .405, -.155);
    quad(point(-.19, .405, .181), point(.19, .405, .181), v, u, color, gain, gain * .55);
    quad(u, v, point(.18, .732, -.173), point(-.18, .732, -.173), color, gain * .62, gain * 1.2);
    quad(point(-.043, 0, -.07), point(.043, 0, -.07),
      point(.043, .405, -.07), point(-.043, .405, -.07), iron, light * .42);
  }
}

function wear(id) {
  return .85 + ((id * 167 + id * id * 13) % 101) * .0025;
}

export function* stadiumSeats(current = () => true) {
  const deck = concrete(), rows = [], floors = terraceMap();
  for (const upper of [false, true]) {
    const rings = Array.from({ length: bays + 1 }, (_, i) => section(i, upper));
    for (let i = 0; i < bays; i++) {
      if (!current()) return null;
      floors.add(rings[i][1], rings[i+1][1], rings[i+1][2], rings[i][2], upper ? 2 : 0);
      for (const rear of [0, 1]) terrace(rows, deck.quad, rings, i, 2 * upper + rear, floors);
      yield;
    }
  }
  allocate(rows);
  for (let i = 0; i < rows.length; i++) {
    if (!rows[i].count) continue;
    cores(rows[i], deck.quad);
    if (!(i % 32)) {
      if (!current()) return null;
      yield;
    }
  }
  const material = new MeshStandardMaterial({ side: DoubleSide, vertexColors: true, roughness: .73 });
  const bowl = deck.finish(material);
  const plastic = material.clone();
  plastic.roughness = .52;
  plates(plastic);
  const seats = new InstancedMesh(chair(), plastic, 4096);
  const runs = [], columns = new Uint8Array(seats.instanceMatrix.count);
  const labels = new InstancedBufferAttribute(new Uint8Array(seats.instanceMatrix.count), 1);
  seats.geometry.setAttribute('numberId', labels.setUsage(DynamicDrawUsage));
  seats.name = 'Jamsil moulded seats';
  seats.instanceMatrix.setUsage(DynamicDrawUsage);
  seats.boundingSphere = new Sphere(new Vector3(), 144);
  seats.count = 0;
  seats.visible = false;
  seats.receiveShadow = bowl.receiveShadow = true;
  const last = new Vector3(Infinity, 0, 0), pos = new Vector3(), right = new Vector3();
  const matrix = new Matrix4(), color = new Color();

  function update(local) {
    if (last.distanceToSquared(local) < 1) return;
    last.copy(local);
    let count = 0;
    for (const row of rows) {
      const { start, axis, step, rise, front, light, seed } = row;
      if (!row.count || start.distanceToSquared(local) > (closeRange + step * row.count) ** 2) continue;
      right.crossVectors(up, front);
      matrix.makeBasis(right, up, front);
      for (let k = 0; k < row.count; k++) {
        pos.copy(start).addScaledVector(axis, k * step);
        pos.y += k * step * rise;
        if (pos.distanceToSquared(local) > closeRange ** 2) continue;
        runs[count] = row; columns[count] = k;
        seats.setMatrixAt(count, matrix.setPosition(pos));
        labels.setX(count, row.sign > 0 ? k : row.offset + row.count - 1 - k);
        seats.setColorAt(count++, color.copy(row.color).multiplyScalar(light * wear(seed + k)));
      }
    }
    seats.count = count;
    seats.visible = count > 0;
    if (count) {
      for (const attribute of [seats.instanceMatrix, seats.instanceColor, labels]) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, count * attribute.itemSize);
        attribute.needsUpdate = true;
      }
    }
  }
  return {
    floors, nearestSeat,
    // Draw without replacement from real seats across the field. Keep
    // neighbouring seats together sometimes, without a repeating grid.
    *supporters(left) {
      const west = rows.filter(run=>run.count && run.start.x<-32);
      let available = west.reduce((n,r)=>n+r.count,0), seed = 425;
      for (const run of west) {
        let neighbour = false;
        for (let k=0;k<run.count;k++) {
          if (!left) return;
          seed = (Math.imul(1664525,seed)+1013904223)>>>0;
          const rate = left/available--;
          neighbour = seed/4294967296 < rate + .27*(+neighbour-rate);
          if (neighbour || available<left) {
            yield seatPosition(run,k);
            left--;
          }
        }
      }
    },
    seatAt(id) { if (id >= 0 && id < seats.count) return seatPosition(runs[id], columns[id]); },
    bowl, seats, update, count: rows.reduce((n, r) => n + r.count, 0),
    dispose() {
      seats.removeFromParent();
      bowl.removeFromParent();
      seats.dispose();
      seats.geometry.dispose();
      bowl.geometry.dispose();
      plastic.dispose();
      material.dispose();
    }
  };
}
