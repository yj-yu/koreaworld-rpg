// Seen from high up, the opaque pass draws the building walls before the near ground, so ground that a wall hides fails
// the depth test and its shader does not run (public/app-ext/ground-order.js). three orders opaque meshes by renderOrder,
// then by material id. The ground material is older than the wall material, so with the order they share the ground
// comes first and every wall is shaded on top of it. At street level that order stays.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GROUND_ORDER, groundAfterWalls, groundOrder } from '../public/app-ext/ground-order.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const src = read('src/streamer.js'), num = re => { const m = src.match(re); assert.ok(m, 'not found: ' + re); return +m[1]; };
const ground = num(/terrainMat\.userData\.ro = ([\d.]+);/), wall = num(/mats\.wall\.userData\.ro = ([\d.]+);/);
const overview = num(/renderOrder: ([\d.]+), \.\.\.\(o\.kr && \{ frustumCulled: false \}\)/);
const [low, high] = GROUND_ORDER;

// 1. What the module relies on in the bundle: the orders, and where the pages and the wall material are found.
assert.equal(low, ground, 'at street level the near ground keeps the order the streamer gives it');
assert.equal(ground, wall, 'which it shares with the walls: the reason the ground is shaded first');
assert.ok(high > wall && high < overview, 'from high up the near ground comes after the walls and before the far overview ground');
assert.ok(src.indexOf('terrainMat.userData.ro =') < src.indexOf('const plazaMat = terrainMat.clone()'), 'the plaza ground carries the order too');
assert.ok(read('src/shell-pool.js').includes('renderOrder: pool.mat.userData.ro | 0'), 'a pool page starts with the order of its material');
assert.ok(read('src/main.js').includes('camera.userData.main = true;'), 'the camera of the picture on screen is marked');
assert.ok(/import \{ groundOrder \} from '\.\/ground-order\.js';[\s\S]*export function createFlightFx\(THREE, scene\) \{\n  groundOrder\(scene\);/.test(read('public/app-ext/flight-fx.js')), 'the flight effects, fetched at the start, switch it on');
for (const f of ['src/streamer.js', 'src/shell-pool.js', 'src/main.js', 'src/lazy-entry.js']) assert.ok(!read(f).includes('ground-order'), f + ' does not name the module: the bundle stays as it was');

// 2. The switch by the camera's height over the ground: on above 100 m, off again below 90 m.
assert.equal(groundAfterWalls(false, 1.7), false, 'on foot');
assert.equal(groundAfterWalls(false, 70), false, 'a low flight, among the towers');
assert.equal(groundAfterWalls(false, 100), false);
assert.equal(groundAfterWalls(false, 101), true, 'high up');
assert.equal(groundAfterWalls(true, 95), true, 'between the two heights it keeps what it had');
assert.equal(groundAfterWalls(false, 95), false);
assert.equal(groundAfterWalls(true, 90), false, 'back down');
assert.equal(groundAfterWalls(false, NaN), false, 'no height yet');
{ let on = false, flips = 0; for (let i = 0; i < 600; i++) { const next = groundAfterWalls(on, 95 + 4 * Math.sin(i / 7)); if (next !== on) flips++; on = next; } assert.equal(flips, 0, 'hovering between 91 and 99 m never flips it'); }
{ let on = false, flips = 0; for (let h = 0; h <= 300; h += 5) { const next = groundAfterWalls(on, h); if (next !== on) flips++; on = next; } for (let h = 300; h >= 0; h -= 5) { const next = groundAfterWalls(on, h); if (next !== on) flips++; on = next; } assert.equal(flips, 2, 'a climb and a descent flip it once each'); assert.equal(on, false); }

// 3. In a scene: pages as the pool makes them, a camera, and the game the module reads.
const groundMat = { id: 17, userData: { ro: ground } }, plazaMat = { id: 19, userData: { ro: ground } }, wallMat = { id: 20, userData: { ro: wall } }, roadMat = { id: 23, userData: {} };
const page = material => ({ isBatchedMesh: true, material, renderOrder: material.userData.ro | 0 });
const pages = [page(groundMat), page(wallMat), page(roadMat), page(plazaMat)], tree = { material: { id: 30, userData: {} }, renderOrder: 0 };
const root = { children: [...pages, tree] }, GROUND_Y = 40;
let asked = 0, earlier = 0;
const game = { heightAt: () => (asked++, GROUND_Y), streamer: { root, mats: { wall: wallMat } } };
const scene = { onBeforeRender() { earlier++; } }, renderer = { isWebGLRenderer: true };
const camera = (y, main = true) => ({ userData: { main }, matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 5, y, 7, 1] } });
const draw = (cam, r = renderer) => scene.onBeforeRender(r, scene, cam, null);
const orders = () => pages.map(p => p.renderOrder);
// three's opaque order (WebGLRenderLists painterSortStable): renderOrder, then material id
const drawn = () => [...pages].sort((a, b) => a.renderOrder - b.renderOrder || a.material.id - b.material.id).map(p => ({ 17: 'ground', 19: 'plaza', 20: 'wall', 23: 'road' })[p.material.id]);
groundOrder(scene, () => game);

draw(camera(GROUND_Y + 3.6));
assert.equal(earlier, 1, 'what the scene did before a picture still happens');
assert.deepEqual(orders(), [low, wall, 0, low], 'on foot nothing is touched');
assert.deepEqual(drawn(), ['road', 'ground', 'plaza', 'wall']);
draw(camera(GROUND_Y + 150));
assert.deepEqual(orders(), [high, wall, 0, high], 'high up the ground and the plaza go after the walls');
assert.deepEqual(drawn(), ['road', 'wall', 'ground', 'plaza']);
assert.equal(tree.renderOrder, 0, 'other meshes stay');
draw(camera(GROUND_Y + 95));
assert.deepEqual(orders(), [high, wall, 0, high], 'coming down to 95 m keeps it');
// a page made while high starts with its material's order and is caught at the next picture
const late = page(groundMat); pages.push(late); root.children.push(late);
assert.equal(late.renderOrder, low);
draw(camera(GROUND_Y + 150));
assert.equal(late.renderOrder, high, 'a new page joins');
// the cutaway view moves the walls alone (order 0): the module leaves them where the streamer put them
pages[1].renderOrder = 0; draw(camera(GROUND_Y + 150)); assert.equal(pages[1].renderOrder, 0); pages[1].renderOrder = wall;
// other cameras of the same scene and the other renderer change nothing
draw(camera(GROUND_Y + 3, false)); assert.equal(late.renderOrder, high, 'a camera that is not the main one');
draw(camera(GROUND_Y + 3), { isWebGLRenderer: false }); assert.equal(late.renderOrder, high, 'another renderer');
draw(camera(GROUND_Y + 85));
assert.deepEqual(orders(), [low, wall, 0, low, low], 'below 90 m everything is back');
draw(camera(GROUND_Y + 95));
assert.deepEqual(orders(), [low, wall, 0, low, low], 'climbing to 95 m does not switch yet');
// on foot the pages are not walked through: the only cost is one height lookup
{ let walked = 0; const kept = root.children; root.children = new Proxy(kept, { get(t, k) { if (k === Symbol.iterator) walked++; return Reflect.get(t, k); } }); const n = asked; for (let i = 0; i < 100; i++) draw(camera(GROUND_Y + 2)); assert.equal(walked, 0); assert.equal(asked - n, 100); root.children = kept; }
// before the game exists, and before the streamer does, it waits
{ const s2 = { onBeforeRender() {} }; let g = undefined; groundOrder(s2, () => g); s2.onBeforeRender(renderer, s2, camera(500), null); g = {}; s2.onBeforeRender(renderer, s2, camera(500), null); }

// 4. three's rule, read from the installed copy, so a change there is noticed here.
const lists = readFileSync(fileURLToPath(import.meta.resolve('three/src/renderers/webgl/WebGLRenderLists.js')), 'utf8').replace(/\s+/g, ' ');
assert.ok(lists.includes('function painterSortStable( a, b ) { if ( a.groupOrder !== b.groupOrder ) { return a.groupOrder - b.groupOrder; } else if ( a.renderOrder !== b.renderOrder ) { return a.renderOrder - b.renderOrder; } else if ( a.material.id !== b.material.id ) { return a.material.id - b.material.id; }'), 'three sorts opaque meshes by renderOrder, then material id');

console.log(`ground-after-walls: OK (street detail 0, walls ${wall}, near ground ${low} or ${high}, far ground ${overview})`);
