// Tongin Market in Seochon (Jahamun-ro 15-gil): the pointed vault of milky sheets on brown ribs, the unbroken rows of ribbed boards with the
// three winding squares, zinc lamp shades, painted hemp cloths, open shop fronts, both gates. 65 shops in the order of the street.
//   Looked at, nothing stored: Kakao Map road view (gates 17 and 24 July 2026, the whole street inside 5 and 6 November 2013), photographs of
//   Seoul's city magazine (mediahub.seoul.go.kr 1289607, 2004101, 2008037, 2014553; 2020 to 2025).
//   Which trade stands where follows the road view of 2013, so today's order, every size, price and hour is an estimate (추정). The boards
//   are the real ones of that year, read one by one and drawn anew (scripts/markets/tongin/signs.py): names, small lines, colours, lettering.
//   Telephone numbers carry the exchange 000, portraits and company marks are left out. Two boards that hung blank carry a name of data/real-shops.
//   Made by scripts/markets/tongin/ (layout.py what stands where, art.py the pictures, mesh.py the shapes with daylight and lamp light worked out
//   beforehand). One mesh, one draw. The roof sheets above it and the paving below: ../props-ext/market-lanes.js ('tongin').
//   The lunch box paid with brass coins is ../visit/seochon.js.
import { hash, join, merchants } from './merchants.js';
import { LINE } from './tongin-line.js';
import { block, nightOf, solids, underRoof } from '../visit/market-table.js';
import { material } from './tongin-look.js';
import { goods } from './tongin-goods.js';
import { createPictures } from '../people/pictures.js';
import { holdFloor, ownRoof, strip } from './floor.js';
const HERE = new URL('./tongin/', import.meta.url).href, { floor, hypot } = Math;
/** 7 to 21 h (the city magazine, May 2025), closed on the third Sunday of the month */
export const openAt = (h, day) => h >= 7 && h < 21 && !(day.getUTCDay() === 0 && floor((day.getUTCDate() - 1) / 7) === 2);

// People who look at the goods or eat on the stools: the nearest six of those who are there in this quarter of an hour, the same ones for everybody
const buyer = (r, i) => { const id = 'tongin-b' + i, h = hash(id); return { ...r, id, uid: id, floor: r.y, y: -1e4, mode: r.seat ? 'sit' : 'stand', seatHeight: r.seat || 0, age: 19 + h % 55, sex: (h >>> 8) % 100 < 58 ? '여자' : '남자', p: h % 100 / 100 }; };
function visit(K, folk, open) {
  const c = K.G()?.streamer?.collider, P = K.G()?.st?.pos; if (!c || !P) return; const n = floor(Date.now() / 9e5), h = K.hour(), busy = h < 9 || h > 19.5 ? .25 : h > 11 && h < 14.5 || h > 16.5 ? .85 : .55;
  const d = folk.map(q => open && hash(q.id + '/' + n) % 100 < busy * 100 ? hypot(q.x - P.x, q.z - P.z) : 1e9), last = Math.min(30, [...d].sort((a, b) => a - b)[5] ?? 30);
  const on = join(c, folk, d.some(v => v < 30)); folk.forEach((q, i) => { q.y = on && d[i] <= last && d[i] < 30 && d[i] > .7 ? q.floor : -1e4; });
}

export function create(K) {
  const { THREE } = K, U = { night: { value: 0 }, open: { value: 1 }, map: { value: null } }, men = merchants(K, { prefix: 'tongin', most: 12 });
  let folk = [], turn = 0, dead = false, data = null, mesh = null, ranges = null, shown = null, wait = 0, free = null, food = null, hold = null; const roof = underRoof(K.scene, LINE);
  const chunksIn = () => { const S = K.G().streamer; return [-2, -1].every(x => S?.isChunkLoaded(x, -4)); };
  async function load() {
    const phone = !!K.G()?.mobile?.enabled, pictures = createPictures({ THREE, renderer: K.renderer || K.G().renderer, base: HERE, phone });
    const [d, b, steps] = await Promise.all([fetch(HERE + 'tongin.json', { signal: K.signal }).then(r => r.json()), fetch(HERE + 'tongin.bin', { signal: K.signal }).then(r => r.arrayBuffer()), pictures.levels('tongin', { half: phone })]).finally(() => pictures.dispose());
    if (dead) return;
    // the picture sheet, packed for the graphics chip on the device (../people/pictures.js); a phone takes it at half size
    const picture = Object.assign(new THREE.Texture(), { flipY: false, generateMipmaps: false, minFilter: 1008, anisotropy: 8, unpackAlignment: 1, colorSpace: THREE.SRGBColorSpace, name: 'market-tongin', mipmaps: steps, image: { data: steps[0].data, width: steps[0].width, height: steps[0].height }, isCompressedTexture: !!pictures.kind, isDataTexture: !pictures.kind, format: pictures.kind ? pictures.format : THREE.RGBAFormat });
    picture.onUpdate = () => { if ((K.renderer || K.G().renderer).writeLayer) return; for (const l of steps) l.data = null; picture.image.data = null; }; picture.needsUpdate = true; U.map.value = picture;
    // the triangles lie as shut, both, open, glass: closed is the first part of the list, open the last
    const n = d.n, [shut, both, open, glass] = d.idx, m = shut + both + open + glass, g = new THREE.BufferGeometry(); let at = m * 4;
    const take = (name, T, size, norm) => { g.setAttribute(name, new THREE.BufferAttribute(new T(b, at, n * size), size, norm)); at += n * size * T.BYTES_PER_ELEMENT; };
    take('position', Int16Array, 3); take('uv', Uint16Array, 2, true); take('aA', Uint8Array, 4); take('normal', Int8Array, 3, true); take('aC', Uint8Array, 3, true);
    ranges = [[0, shut + both], [shut, m - shut]]; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 130 / d.step); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, 0, m), 1)); g.setDrawRange(...ranges[1]);
    mesh = new THREE.Mesh(g, material(THREE, U, d)); mesh.name = 'market-tongin'; mesh.position.set(...d.o); mesh.scale.setScalar(d.step); mesh.receiveShadow = true; data = d; K.show(mesh);
    { const a = holdFloor(K.scene, strip(LINE, 5.5, 5.2)), b = ownRoof(K.scene, ['tongin']); hold = () => { a(); b(); }; } men.set(d.people); folk = d.buyers.map(buyer); free = solids(d.solid.map(([k, ...q]) => k === 'box' ? block([[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]]], K.ground(q[0], q[1]) + q[8]) : block([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [q[0] + a * q[2], q[1] + b * q[2]]), K.ground(q[0], q[1]) + 4)));
    const f = await goods(K, d.goods, { x: d.o[0], y: d.o[1], z: d.o[2] }); if (dead) { f?.geometry.dispose(); f?.material.release(); return; } food = f; if (f) K.scene.add(f);
  }
  return {
    men, get mesh() { return mesh; },
    step(dt) {
      roof.step();
      if (!data) { if (data === null && (wait -= dt) < 0) { wait = 1; if (chunksIn()) { data = false; load().catch(e => { if (!dead) { console.warn('[tongin]', e); data = null; wait = 8; } }); } } return; }
      const open = openAt(K.hour(), K.kst()), night = nightOf(); U.night.value += (night - U.night.value) * Math.min(1, dt * 2 + (shown === null)); U.open.value = open ? 1 : 0;
      if (open !== shown) { shown = open; mesh.geometry.setDrawRange(...ranges[+open]); }
      if (food) { food.visible = open; food.material.userData.shop.value = .5 + 3 * U.night.value; }
      men.step(dt, open); if ((turn -= dt) < 0) { turn = .5; visit(K, folk, open); }
    },
    dispose() { dead = true; men.clear(); if (folk.length) { const c = K.G()?.streamer?.collider; if (c) join(c, folk, false); } roof.clear(); free?.(); hold?.(); if (food) { food.removeFromParent(); food.geometry.dispose(); food.material.release(); food = null; } if (mesh) { U.map.value?.dispose(); K.drop(mesh); mesh = null; } },
  };
}
