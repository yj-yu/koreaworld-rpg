// Compare labels returned by the traffic manager in the actual streamed
// towns. The graph has a larger radius here than the release estimator.
import assert from 'node:assert/strict';
import { regionalCity } from './helpers/regional-city.mjs';
import { read, release } from '../scripts/lib/junction-names/national.mjs';

const rows = read(release);
const locations = [
  '2600006014', '2380053501', '3920001801', '3670062201',
  '3360033901', '3180040001', '3660009004', '2770052401', '3071124200', '3110121407'
];
const city = await regionalCity({ survey: true });
try {
  // The former candidate at Jinbyeon is 600 m from the existing plate.
  // Preserve the existing one even though both road signals are valid.
  await city.go([-8071, 141483]);
  const nearby = city.traffic.getSignalState().junctions;
  assert.ok(nearby.filter(ko => ko === '진변사거리').length <= 1);
  for (const id of locations) {
    const r = rows.find(v => v.points.some(p => p[0] === id));
    assert.ok(r, id);
    await city.go([r.x, r.z]);
    for (let k = 0; k < 60; k++) {
      city.traffic.update(1 / 30, city.st.pos, null, null);
      if (k % 8 === 0) await new Promise(resolve => setTimeout(resolve, 5));
    }
    const { junctions } = city.traffic.getSignalState();
    assert.ok(junctions.includes(r.ko), r.ko + ' missing');
    assert.ok(junctions.length <= 48, 'Existing plate cap');
    assert.equal(junctions.filter(name => name === r.ko).length, 1);
    assert.ok(city.lights().some(L => Math.hypot(r.x - L[0], r.z - L[1]) < 50), r.ko);
    console.log('[PASS]', r.ko, r.survey ? 'survey' : 'estimated', junctions.length);
  }
} finally {
  city.close();
}
