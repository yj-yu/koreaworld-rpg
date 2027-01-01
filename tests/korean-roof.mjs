import assert from 'node:assert/strict';
import { Mesh, Raycaster, Vector3 } from 'three';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const restore = localLandmarkFiles();
try {
  const { LandmarkAssembler, CGP_GATE_SPEC: gate, EUNPYEONG_HANOK_SPEC: hanok } = await import('../src/landmarks/index.js');
  // The park gate and the four roofs in the hanok model use the same eaves.
  // Isolate them from the gate's bargeboards and the rooms below the hanok.
  for (const [w, d, h, yaw] of [
    [gate.hw * 2, gate.hd * 2, 3.6, gate.ry],
    [18.4, 13.2, 2.35, hanok.ry], [15.2, 10.6, 3.35, hanok.ry],
    [6.4, 7.2, 1.85, hanok.ry], [10.2, 5.2, 2.75, hanok.ry],
  ]) {
    const a = new LandmarkAssembler(), origin = new Vector3(.3, 8.2, -.55);
    a.koreanRoof(...origin, w, d, h, yaw, 0x252924, 0x327348, 0x394d46);
    const roof = new Mesh(a.b.heritage.toGeometry());
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const local = (x, y, z) => new Vector3(x * c + z * s, y, z * c - x * s);
    const ray = (x, y, z, dy, dz) =>
      new Raycaster(local(x, y, z).add(origin), local(0, dy, dz)).intersectObject(roof)[0]?.distance ?? Infinity;
    // Check both sides of each slope including the two raised ends. The
    // outline between tile joints is linear. Stay clear of the ridge beams.
    const lift = Math.max(.55, h * .26);
    for (const face of [-1, 1]) for (const u of [-.86, -.66, -.41, -.22, .035, .22, .41, .66, .86]) {
      const t = Math.abs(u), x = u * w / 2, mid = .5 ** 2.1;
      const rise = lift * (t < .5 ? 2 * t * mid : mid + (2 * t - 1) * (1 - mid));
      const edge = d / 2 * (.96 + .04 * (t < .5 ? t / 2 : 1.5 * t - .5));
      const z = face * (edge - .022);
      const top = h + 2 - ray(x, h + 2, z, -1, 0);
      const bottom = ray(x, -1, z, 1, 0) - 1;
      const at = w + 'm roof at ' + [x, z];
      assert.ok(top - bottom > .13 && top - bottom < .19, 'tile and lining ' + at);
      assert.ok(Math.abs(ray(x, rise - .108, face * (edge + .5), 0, -face) - .5) < .001, 'fascia ' + at);
    }
    assert.ok(Math.abs(ray(0, -1, 0, 1, 0) - .15) < .001, 'closed lower beam');
    roof.geometry.dispose();
    roof.material.dispose();
  }
} finally {
  restore();
}
console.log('[PASS] Both eaves, fascia and closed beam under five Korean roofs');
