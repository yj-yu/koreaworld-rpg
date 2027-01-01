// The worker supplies wall outlines and the ridge endpoints. Roof structure and panel
// layouts are estimates. Keep one box batch and the existing distance cutoffs.
// North lights: https://historicengland.org.uk/listing/heritage-gateway/results/record/1f885988-2bef-42e5-ba07-140dde779795/MCH7289
const { abs, hypot, min, max, round, atan2 } = Math;
const sheet = [[.50,.56,.62], [.36,.55,.56], [.64,.69,.71], [.32,.49,.66]].map(rgb => rgb.map(v => v ** 2.2));
const glass = [.25,.31,.37].map(v => v ** 2.2);
const pv = [.13,.22,.34].map(v => v ** 2.2);

// Fit a centred rectangle to the four half planes. An average of opposite edge
// lengths alone lets the roof overhang at the narrow end of a tapered hall.
function inset(P, cx, cz, ux, uz, length, width) {
  let scale = 1;
  for (let i = 0; i < 8; i += 2) {
    const j = (i + 2) % 8, dx = P[j] - P[i], dz = P[j + 1] - P[i + 1];
    const gap = abs(dx * (cz - P[i + 1]) - dz * (cx - P[i])) - .4 * hypot(dx, dz);
    scale = min(scale, 2 * gap / (abs(dx * uz - dz * ux) * length + abs(dx * ux + dz * uz) * width));
  }
  return scale;
}

// Asan has rooftop PV (Hyundai Motor 2014 annual report, Korean p.22).
// Match just the two large gables in the mapped car works, Overture/OSM
// 52d38fd7-be7e-363b-a841-7b8310253d35. The individual strings are estimated.
export function asanRoof(out, { ridge, top }, x, z) {
  if (x < -9600 || x > -9000 || z < 79400 || z > 79900) return;
  if (hypot(x + 9445, z - 79509) > 15 && hypot(x + 9177, z - 79740) > 15) return;
  const [ax, az, bx, bz, rise, run, hip] = ridge;
  const len = hypot(bx - ax, bz - az);
  if (hip || len < 150 || run < 70 || !(rise > 0)) return;
  const ux = (bx - ax) / len, uz = (bz - az) / len;
  const rows = min(8, Math.floor(run / 10)), pitch = (run - 8) / rows;
  for (const sign of [-1, 1]) {
    const vx = -uz * sign, vz = ux * sign;
    for (let i = 0; i < rows; i++) {
      const d = 4 + (i + .5) * pitch;
      for (const side of [-1, 1]) {
        const u = side * len / 4;
        out.push({ t: 0, x: (ax + bx) / 2 + ux * u + vx * d, z: (az + bz) / 2 + uz * u + vz * d,
          y: top - rise * d / run + .19, yaw: atan2(-vz, vx), pz: -atan2(rise, run),
          s: [pitch - 1.5, .18, len / 2 - 6], col: pv });
      }
    }
  }
}

export function hallRoof(out, b, { cx, cz, ux, uz, A, B }, seed) {
  // z increases south. Pick the axis closest to north independently of winding.
  if (abs(ux) > abs(uz)) {
    [ux, uz] = [-uz, ux];
    [A, B] = [B, A];
  }
  if (uz > 0) { ux = -ux; uz = -uz; }
  const fit = inset(b.pts, cx, cz, ux, uz, A, B);
  const length = A * fit, width = B * fit;
  if (!(length > 3 && width > 3)) return 0;
  const yaw = atan2(-uz, ux), col = sheet[Math.floor(seed * sheet.length)];
  // Break up spans over broad halls with a maintenance aisle. Limit the number
  // of bays to the original pair-of-boxes budget even when the axes swap.
  const budget = max(2, round((max(A, B) - .8) / 9));
  const rows = min(budget, max(1, round(length / 11)));
  const spans = min(Math.floor(budget / rows), max(1, round(width / 55)));
  const pitch = length / rows, bay = width / spans;
  const rise = min(2.2, pitch * .21), pz = atan2(rise, pitch);
  const slope = [hypot(pitch, rise), .14, bay - (spans > 1 ? 1.2 : 0)];
  const light = [.12, rise, slope[2]], y = b.top + rise / 2 + .02;
  for (let j = 0; j < spans; j++) {
    const side = (j + .5) * bay - width / 2;
    const x = cx - uz * side, z = cz + ux * side;
    for (let i = 0; i < rows; i++) {
      const end = (i + 1) * pitch - length / 2, mid = end - pitch / 2;
      out.push({ t: 0, x: x + ux * mid, y, z: z + uz * mid, yaw, s: slope, col, pz });
      out.push({ t: 0, x: x + ux * (end - .06), y, z: z + uz * (end - .06), yaw, s: light, col: glass });
    }
  }
  return rows * spans;
}
