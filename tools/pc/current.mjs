// Offline, visual estimate. Join the same wet KWM1 vertices across all tiles
// before fitting stream tangents. This never changes the bed, shore, collision
// or steps of the simulation. UV1 carries local drift in east/south metres/s.
const HEIGHT = 8, DEPTH = 24, FLOW = 32, STRIDE = 56;

function survey(parts,streamed) {
  const points = new Map();
  for (const data of parts) {
    const nv = data.readUInt32LE(4), ni = data.readUInt32LE(8);
    const end = 16 + nv * STRIDE;
    if (data.toString('ascii', 0, 4) !== 'KWM1' || data.readUInt32LE(12) !== 14 || !nv || !ni ||
        end + ni * 4 !== data.length || ni % 3) throw Error('unexpected river format');
    const vertices = [];
    for (let i = 0; i < nv; i++) {
      const at = 16 + i * STRIDE;
      const depth = data.readFloatLE(at + DEPTH);
      if (data.readFloatLE(at+FLOW) || data.readFloatLE(at+FLOW+4)) throw Error('occupied river UV1');
      if (!(depth > 0)) continue;
      const x = data.readFloatLE(at+4) / 100, z = -data.readFloatLE(at) / 100;
      const y = data.readFloatLE(at+HEIGHT) / 100;
      const key = Math.round(x*100) + ',' + Math.round(z*100);
      if (!points.has(key)) points.set(key, { x, y, z, depth, near:new Map(), refs:[] });
      const point = points.get(key);
      if (Math.abs(point.y-y) > .01 || (!streamed && Math.abs(point.depth-depth) > .01))
        throw Error(`inconsistent river seam at ${x},${z}: ${point.x},${point.z} height ${point.y}/${y}, depth ${point.depth}/${depth}`);
      // Independently clipped vector shorelines can have different depth
      // estimates on one water plane. Slow the shared ripple at the bank
      // without changing either depth or the stricter prebuilt river test.
      if (streamed) point.depth=Math.min(point.depth,depth);
      point.refs.push({ data, at });
      vertices[i] = point;
    }
    for (let i = end; i < data.length; i += 12) {
      const row = [0, 4, 8].map(j => {
        const id = data.readUInt32LE(i+j);
        if (id >= nv) throw Error('river index outside mesh');
        return vertices[id];
      });
      for (let j = 0; j < 3; j++) {
        const a = row[j], b = row[(j+1)%3];
        if (a && b && a !== b && !a.near.has(b)) {
          const distance = Math.hypot(a.x-b.x, a.z-b.z);
          a.near.set(b, distance);
          b.near.set(a, distance);
        }
      }
    }
  }
  return [...points.values()].sort((a,b) => a.x - b.x || a.z - b.z);
}

// Wet edges can have unequal lengths after splitting narrow shore triangles.
// Relax distances along the connected surface, never across land.
function reach(start) {
  const metres = new Map([[start,0]]);
  const queue = [start], waiting = new Set(queue);
  for (const a of queue) {
    waiting.delete(a);
    for (const [b, span] of a.near) {
      const next = metres.get(a) + span;
      if (next >= (metres.get(b) ?? Infinity) - 1e-6) continue;
      metres.set(b, next);
      if (!waiting.has(b)) { queue.push(b); waiting.add(b); }
    }
  }
  let far = start;
  for (const [p, d] of metres) {
    const gap = d - metres.get(far);
    if (gap > 1e-6 || (Math.abs(gap) <= 1e-6 && (p.x < far.x || (p.x === far.x && p.z < far.z)))) far = p;
  }
  return { metres, far, length:metres.get(far) };
}

function endLevel(end) {
  const heights = [];
  for (const [p, d] of end.metres) if (d <= Math.min(120, end.length * .2)) heights.push(p.y);
  heights.sort((a,b) => a-b);
  return heights[Math.floor(heights.length/2)];
}

export function writeCurrents(parts,{streamed=false}={}) {
  const todo = new Set(survey(parts,streamed)), channels = [];
  while (todo.size) {
    let head = reach(reach(todo.values().next().value).far);
    for (const p of head.metres.keys()) todo.delete(p);
    if (head.length < 180) continue;
    let tail = reach(head.far);
    // An isolated pool or a flat reach gets only wind ripples. A local
    // bridge deck or low DEM outlier must not reverse a whole channel.
    const drop = endLevel(head) - endLevel(tail);
    if (Math.abs(drop) < .5) continue;
    if (drop < 0) [head,tail] = [tail,head];
    const points = [];
    for (const [p, d] of head.metres) {
      // Branches on opposite banks contribute to the same cross section.
      const along = (head.length + d - tail.metres.get(p)) / 2;
      points.push({ p, along });
    }
    points.sort((a,b) => a.along-b.along || a.p.x-b.p.x || a.p.z-b.p.z);
    let left = 0, seams = 0, moving = 0;
    for (const { p, along } of points) {
      // Fit a tangent over the nearest 90 m on either side. Centre both
      // variables to also fit a one-sided window at the ends of the stream.
      while (points[left].along < along-90) left++;
      let w = 0, dx = 0, dz = 0, ds = 0, xx = 0, zz = 0;
      for (let i = left; i < points.length && points[i].along <= along+90; i++) {
        const other = points[i], s = other.along-along;
        const weight = (1-(s/90)**2)**2;
        const x = other.p.x-p.x, z = other.p.z-p.z;
        w += weight; dx += x*weight; dz += z*weight; ds += s*weight;
        xx += x*s*weight; zz += z*s*weight;
      }
      const x = xx - dx*ds/w, z = zz - dz*ds/w;
      const len = Math.hypot(x,z);
      if (len < 1e-5) continue;
      const amount = (.16 + .42 * Math.min(1, p.depth / .65)) / len;
      for (const { data, at } of p.refs) {
        data.writeFloatLE(x*amount, at+FLOW);
        data.writeFloatLE(z*amount, at+FLOW+4);
      }
      moving++;
      if (p.refs.length > 1) seams++;
    }
    channels.push({ span:Math.round(head.length), moving, seams });
  }
  return channels;
}
