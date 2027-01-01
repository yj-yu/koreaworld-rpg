// The visitor uses the same two triangles as the visible tread. The two
// decks overlap in plan, so resolve height relative to the last footfall.
export function terraceMap() {
  const bins = new Map();
  const bin = x => Math.floor(x / 4);
  function add(a, b, c, d, ramp, seats) {
    const face = { a, b, c, d, ramp, seats };
    const left = bin(Math.min(a.x, b.x, c.x, d.x)), right = bin(Math.max(a.x, b.x, c.x, d.x));
    const top = bin(Math.min(a.z, b.z, c.z, d.z)), bottom = bin(Math.max(a.z, b.z, c.z, d.z));
    for (let i = left; i <= right; i++) for (let j = top; j <= bottom; j++) {
      const key = i * 128 + j;
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key).push(face);
    }
  }
  function at(x, z, height, from) {
    const faces = bins.get(bin(x) * 128 + bin(z));
    if (!faces) return;
    for (const face of faces) {
      const { a, b, c, d, ramp, seats } = face;
      if (Math.abs(a.y - height) > 1.5) continue;
      // Enter a row from either end. Climb via the yellow stair edges,
      // never over a seat back or through the front row from a walkway.
      if (seats && from?.seats && seats !== from.seats &&
        (seats.block !== from.seats.block || seats.row !== from.seats.row)) continue;
      const y = onTriangle(x, z, a, b, c) ?? onTriangle(x, z, a, c, d);
      if (y == null || Math.abs(y - height) > .57) continue;
      return { y, ramp, seats };
    }
  }
  return { add, at };
}

function onTriangle(x, z, a, b, c) {
  const u = b.x - a.x, v = b.z - a.z, s = c.x - a.x, t = c.z - a.z;
  const det = u * t - v * s;
  const i = ((x - a.x) * t - (z - a.z) * s) / det;
  const j = ((z - a.z) * u - (x - a.x) * v) / det;
  if (i >= -1e-6 && j >= -1e-6 && i + j <= 1.000001) return a.y + i * (b.y - a.y) + j * (c.y - a.y);
}

// Both the keyboard prompt and pointer hits use the numbered instance's
// centre, including the slight rise along a row of the upper stand.
export function seatPosition(run, k) {
  const { start, axis, rise, front, step, sign, offset, count, block, row } = run;
  const dist = k * step;
  return { x: start.x + axis.x * dist, z: start.z + axis.z * dist, y: start.y + rise * dist,
    yaw: Math.atan2(front.x, front.z), number: 1 + (sign > 0 ? k : offset + count - 1 - k),
    block: block + 1, row: row + 1 };
}

export function nearestSeat({ seats }, x, z) {
  if (!seats?.count) return;
  const { start, axis, step, count } = seats;
  const k = Math.round(((x - start.x) * axis.x + (z - start.z) * axis.z) / step);
  const p = seatPosition(seats, Math.max(0, Math.min(count - 1, k)));
  if ((x - p.x) ** 2 + (z - p.z) ** 2 < .8 ** 2) return p;
}
