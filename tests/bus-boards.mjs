import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { createBusBoards } from '../public/props-ext/bus-boards.js';

// Keep every move inside one refresh interval and control when each tile arrives.
const host = { count: 1, instanceMatrix: { array: new Float32Array(16) } };
const meshes = new Set(), requests = new Map();
const scene = { userData: {}, getObjectByName: () => host, add: mesh => meshes.add(mesh) };
let label, disposed = 0;
const deps = {
  line(atlas, uv, positions, u, i, name) { positions.push(0, 0, 0); label ||= name; },
  legendMesh(atlas, positions) {
    const first = label; label = '';
    return {
      label: first, removeFromParent() { meshes.delete(this); },
      geometry: {
        attributes: { aSgEm: { array: [] }, color: { array: new Float32Array(positions.length) } },
        dispose() { disposed++; },
      },
    };
  },
};
const boards = createBusBoards(deps, scene);
const move = x => { host.instanceMatrix.array[12] = x; boards.update(x, 0); };
const respond = async (path, data) => {
  assert.ok(requests.has(path), path);
  requests.get(path)({ json: async () => data });
  requests.delete(path);
  await tick();
};
const { fetch, document, performance } = globalThis;
try {
  globalThis.document = { baseURI: 'https://scene.test/' };
  let now = 1000;
  globalThis.performance = { now: () => now };
  globalThis.fetch = url => new Promise(resolve => requests.set(url.pathname, resolve));
  move(0);
  assert.ok(boards.busy);
  await respond('/data/bus-boards.json', { s: [0, 0, 2, 0] });
  assert.ok(boards.busy);
  await respond('/busb/b_0_0.json', { '0,0': [[0, 0, '시청']] });
  assert.equal(boards.busy, false);
  assert.deepEqual([...meshes].map(m => m.label), ['시청']);
  move(8000);
  assert.equal(disposed, 1);
  assert.equal(meshes.size, 0);
  assert.ok(boards.busy);
  await respond('/busb/b_2_0.json', { '8,0': [[8000, 0, '서울대']] });
  assert.deepEqual([...meshes].map(m => m.label), ['서울대']);
  host.count = 0;
  move(8000);
  assert.equal(disposed, 2);
  assert.equal(meshes.size, 0);
  host.count = 1;
  move(0);
  boards.dispose();
  await respond('/busb/b_0_0.json', { '0,0': [[0, 0, '시청']] });
  assert.equal(boards.busy, false);
  assert.equal(meshes.size, 0);

  // Use the real board layout at an oblique stop. The signs turn with the pole,
  // use only available names, references and routes, and leave the cache together.
  const c = Math.cos(.71), s = Math.sin(.71);
  host.instanceMatrix.array.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 10, 13, 20, 1]);
  const faces = [], map = [];
  const near = createBusBoards({
    ...deps,
    line(atlas, uv, p, u, i, name, x, z, nx, nz, hw, y, h) {
      p.push(0, 0, 0);
      const lx = c * (x - 10) - s * (z - 20), lz = s * (x - 10) + c * (z - 20);
      if (lz > .5) {
        assert.ok(Math.abs(lx + 2.375) + hw < .75 && lz < .595 && lz > .585 && y > 14.025 && y + h < 14.975, 'route map text fits its board');
        assert.ok(Math.abs(nx + s) + Math.abs(nz + c) < 1e-6, 'route map faces the people waiting');
        map.push(name);
      }
      if (lx < 4) return;
      assert.ok(Math.abs(lx - 4.65) + hw < .272 && lz < -.512 && lz > -.516, 'text fits in front of the panel');
      assert.ok(y - 13 > 1.458 && y + h - 13 < 2.522);
      assert.ok(Math.abs(nx + s) + Math.abs(nz + c) < 1e-6, 'text faces the road');
      faces.push(name);
    },
  }, scene);
  near.update(201, 20);
  await respond('/data/bus-boards.json', { s: [0, 0] });
  const lines = '9-3;461;641;643;650;5413;5524;5528;5530;6515';
  await respond('/busb/b_0_0.json', { '0,0': [[10, 20, '서울대입구역1번출구.샤로수길', '21121', lines]] });
  assert.deepEqual(faces, [], 'no extra pole text beyond the approach range');
  now += 800;
  near.update(10, 20);
  assert.deepEqual(faces, ['서울대입구역1번출구', '샤로수길', '21121', ...lines.split(';')]);
  assert.deepEqual(map, ['서울대입구역1번출구.샤로수길', ...lines.split(';').slice(0, 8)], 'the route map lists the first eight real routes');
  assert.equal(meshes.size, 1, 'all labels share the existing legend mesh');
  const old = [...meshes][0];
  now += 800;
  near.update(201, 20);
  assert.ok(!meshes.has(old) && meshes.size === 1, 'drop close labels after leaving the stop');
  near.dispose();
  assert.equal(meshes.size, 0);
  assert.equal(scene.userData.refreshBusLabels, undefined);

  // A placement worker can finish while the player stays put. The stop is
  // still inside the same rounded metre and the same 700 ms interval.
  const captions = [];
  const fixed = createBusBoards({ ...deps, line(a, b, p, u, i, name, x, z, nx, nz, w, y) {
    captions.push([x, z, nx, nz, y]); p.push(0, 0, 0);
  } }, scene);
  fixed.update(10, 20);
  await respond('/data/bus-boards.json', { s: [0, 0] });
  await respond('/busb/b_0_0.json', { '0,0': [[10, 20, '시청']] });
  const once = [...meshes][0];
  scene.userData.refreshBusLabels(10, 20);
  assert.ok(meshes.has(once), 'do not redraw unchanged shelters');
  const offset = captions.length;
  host.instanceMatrix.array.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 10.25, 13.5, 20, 1]);
  scene.userData.refreshBusLabels(10, 20);
  assert.ok(!meshes.has(once) && meshes.size === 1, 'follow the new placement before the next rooftop tick');
  const [x, z, nx, nz, y] = captions[offset];
  assert.ok(Math.abs(x - 10.33) < .0001 && Math.abs(z - 18.848) < .0001);
  assert.ok(!nx && nz === -1 && y === 13.5 + 2.595, 'follow height and direction');
  const flat = [...meshes][0];
  host.instanceMatrix.array[13] += .125;
  scene.userData.refreshBusLabels(10, 20);
  assert.ok(!meshes.has(flat) && meshes.size === 1, 'height-only correction');
  const raised = [...meshes][0];
  host.instanceMatrix.array.set([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1]);
  scene.userData.refreshBusLabels(10, 20);
  assert.ok(!meshes.has(raised) && meshes.size === 1, 'rotation-only correction');
  fixed.dispose();
  assert.equal(requests.size, 0);
  assert.equal(meshes.size, 0);

  // Low-spec doesn't run the rooftop batch. Start after placement, with the
  // board data just across a tile boundary, then move away in the same frame.
  host.instanceMatrix.array[12] = 3990;
  scene.userData.busLabelView = { x: 3990, z: 20 };
  const low = createBusBoards(deps, scene);
  await respond('/data/bus-boards.json', { s: [0, 0, 1, 0, 2, 0] });
  assert.deepEqual([...requests.keys()], ['/busb/b_0_0.json', '/busb/b_1_0.json']);
  await respond('/busb/b_0_0.json', {});
  await respond('/busb/b_1_0.json', { '4,0': [[4002, 20, '광화문']] });
  assert.deepEqual([...meshes].map(m => m.label), ['광화문']);
  scene.userData.busLabelView.x = 4150;
  scene.userData.refreshBusLabels();
  assert.equal(meshes.size, 0, 'skip all distant signs in low-spec');
  scene.userData.busLabelView.x = 3990;
  scene.userData.refreshBusLabels();
  assert.equal(meshes.size, 1);
  low.dispose();
  assert.equal(scene.userData.refreshBusLabels, undefined);
  assert.equal(meshes.size, 0);

  // A shelter that slid 45 m from its record keeps its own name, not that of a nearer stranger, and borrows the routes of the twin
  // stop across the road. With no routes anywhere it shows the notice of the display, never a made up route.
  const show = async rows => {
    const said = []; delete scene.userData.busLabelView; now += 800;
    host.instanceMatrix.array.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 100, 0, 100, 1]);
    scene.userData.xsS = [{ name: '성산시장입구', x: 100, z: 100 }];
    const b = createBusBoards({ ...deps, line(a, u0, p, u, i, name) { said.push(name); p.push(0, 0, 0); } }, scene);
    b.update(100, 100);
    await respond('/data/bus-boards.json', { s: [0, 0] });
    await respond('/busb/b_0_0.json', { '0,0': rows });
    b.dispose(); return said;
  };
  const slid = await show([[100, 145, '성산시장입구', '14001', ''], [135, 100, '다른정류장', '14009', '999'], [190, 145, '성산시장입구', '14002', '271;7013']]);
  assert.ok(slid.includes('성산시장입구') && slid.includes('14001') && slid.includes('271') && slid.includes('7013'));
  assert.ok(!slid.includes('다른정류장') && !slid.includes('999'));
  const bare = await show([]);
  assert.ok(bare.includes('성산시장입구') && bare.includes('버스 정류소') && !bare.some(t => /^\d/.test(t)));
  console.log('bus-boards: pole layout, mobile signs, tile boundaries, teleport and disposal passed');
} finally {
  globalThis.fetch = fetch;
  globalThis.performance = performance;
  if (document === undefined) delete globalThis.document;
  else globalThis.document = document;
}
