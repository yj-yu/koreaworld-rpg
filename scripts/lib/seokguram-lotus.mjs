import { addQuad, addTri } from './heritage-park-kit.mjs';

// The facing lotus nimbus is carved on the wall behind the head. The pedestal
// uses the same folded petals around a vertical axis. Spacing, relief depth and
// petal counts are estimates for the existing compressed view through the doors.
// https://encykorea.aks.ac.kr/Article/E0028362
// https://seokguram.org/bbs/content.php?co_id=div
export function carveSeokguramLotus(b, floor) {
  const light = 0xd3c6ac, middle = 0xb6a990, shade = 0x90816d;
  // Each petal rises from two shoulders to a central keel. The radial profiles
  // seat both ends in the stone so no stray edges show in an oblique view.
  function course(count, project) {
    const step = 2 * Math.PI / count;
    for (let i = 0; i < count; i++) {
      const pt = (offset, reach, lift) => project((i + offset) * step, reach, lift);
      const foot = pt(0, 0, 0);
      const peak = pt(0, .61, 1);
      const tip = pt(0, 1, 0);
      for (const s of [-1, 1]) {
        const shoulder = pt(s * .47, .44, .17);
        const edge = pt(s * .32, .81, .24);
        addTri(b, foot, shoulder, peak, shade);
        addTri(b, shoulder, edge, peak, s < 0 ? light : middle);
        addTri(b, edge, tip, peak, light);
      }
    }
  }
  const disk = (a, r, z) => [r * Math.sin(a), floor + 2.08 + r * Math.cos(a), z];
  for (let i = 0; i < 48; i++) {
    const a = Math.PI * i / 24, d = Math.PI * (i + 1) / 24;
    addTri(b, disk(0, 0, .103), disk(d, .57, .103), disk(a, .57, .103), shade);
    addQuad(b, disk(a, .57, .103), disk(d, .57, .103),
      disk(d, .57, .046), disk(a, .57, .046), middle);
    addQuad(b, disk(a, .29, .104), disk(d, .29, .104),
      disk(d, .31, .132), disk(a, .31, .132), light);
  }
  course(32, (a, u, lift) => disk(a, .298 + .265 * u, .103 + .055 * lift));
  for (const sign of [-1, 1]) {
    course(20, (a, u, lift) => {
      const r = .64 + (sign > 0 ? .27 : .2) * u + .077 * lift;
      const y = sign > 0 ? .52 + .103 * u : .21 - .092 * u;
      return [r * Math.sin(a), floor + y - sign * .018 * lift, .62 + r * Math.cos(a)];
    });
  }
}
