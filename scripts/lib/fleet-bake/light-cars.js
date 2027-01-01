// 직접 모는 차(fleet-pack)의 일반 형상과 멀리 형상을 public/models/fleet-light/<차>.fmb 로 굽는다.
//   std: 문, 앞유리, 바퀴를 나눈 채 줄인 형상. 부품 이름과 자리는 원래 차와 같아 실행 중에 형상만 바꿔 끼운다.
//   far: 차 전체를 한 덩어리로 합친 형상. 바퀴와 문은 움직이지 않는다.
import fs from 'node:fs';
import * as THREE from 'three';
import * as FM from '../../../src/fleet/models.js';
import { findWheels } from '../../../public/app-ext/fleet-wheels.js';
import { farGeometry, lightParts, simplify, snapPaint } from './lighten.js';

const PART = /^(body|door-\d|windscreen|glass|bus-door-\d-(-1|1)|shuttle-interior|soft-top|ambulance-kit|(patrol|em)-(red|blue))$/, OWN = /^(ambulance-kit|(patrol|em)-(red|blue))$/, DIR = 'public/models/fleet-light';
const count = g => (g.index?.count ?? g.attributes.position.count) / 3;
const pick = (g, keep) => {
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) out.setAttribute(k, new THREE.BufferAttribute(g.attributes[k].array.filter((_, i) => keep(i / 9 | 0)), 3));
  return out;
};
const concat = list => {
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) out.setAttribute(k, new THREE.BufferAttribute(new Float32Array(list.flatMap(g => Array.from(g.attributes[k].array))), 3));
  return out;
};

// 트럭, 버스, 소방차는 모델 도구(kit.js)가 등과 창을 살려 직접 그린 일반, 멀리 형상을 쓴다. 멀리에서는 실내를 빼고 한 덩어리로 합친다.
export function drawn(draw, id) {
  const std = draw(id, '~std'), src = draw(id, '~far'), far = new THREE.Group(), rest = []; far.name = src.name;
  src.updateMatrixWorld(true);
  src.traverse(o => { if (o.isMesh) OWN.test(o.name) ? far.add(o.clone()) : o.name !== 'shuttle-interior' && rest.push((o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld)); });
  const body = new THREE.Mesh(concat(rest), new THREE.MeshStandardMaterial({ vertexColors: true })); body.name = 'body'; body.castShadow = true;
  return { std, far: far.add(body) };
}

// base: 줄이기 전의 밑그림 팩(fleet-pack과 이름과 부품이 같다)
// redrawn: 줄여서 만들지 않고 같은 도면을 거칠게 다시 그린 차 { id: { std, far } } (스쿠터, scooter.js level)
export async function bakeLightCars({ base, fleetModels, createPacker, packNode, large, draw, redrawn = {} }) {
  // 바퀴 정점의 순서는 저장한 파일에서 정해지므로 구운 팩을 게임과 같은 방법으로 읽는다.
  const fetched = globalThis.fetch;
  globalThis.fetch = async u => { const f = 'public/' + u; if (u === 'models/fleet-pack.fmb') return new Response(base); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 }); };
  try { await FM.loadFleetPack('models/fleet-pack.fmb'); await FM.loadFleetFull(); }
  catch (e) { globalThis.fetch = fetched; throw e; }
  fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });
  for (const id of Object.keys(fleetModels)) {
    let car = FM.create(id), own, total = 0;
    const most = large.test(id) ? 10000 : 5000, meshes = [];
    if (car.userData.light && large.test(id)) {
      const root = drawn(draw, id), packer = createPacker(), n = r => { let k = 0; r.traverse(o => { if (o.isMesh) k += count(o.geometry); }); return k; };
      fs.writeFileSync(`${DIR}/${id}.fmb`, packer.serialize({ std: packNode(root.std, packer), far: packNode(root.far, packer) }));
      console.log(`  drivable ${id}: drawn ${n(root.std)} standard, ${n(root.far)} far`);
      if (n(root.std) <= most) continue;
      [car, own] = await FM.loadLight(id); car.userData.light = 1; // 한도를 넘는 일반 형상만 아래에서 더 줄인다
    }
    car.updateMatrixWorld(true);
    car.traverse(o => { if (o.isMesh) { total += count(o.geometry); if (PART.test(o.name) && o.geometry.attributes.color) meshes.push(o); } });
    if (!car.userData.light) continue;
    if (redrawn[id]) {
      const packer = createPacker(), models = {}, n = r => r.children.reduce((a, m) => a + count(m.geometry), 0), { std, far } = redrawn[id];
      models.std = packNode(std, packer); models.far = packNode(far, packer);
      fs.writeFileSync(`${DIR}/${id}.fmb`, packer.serialize(models));
      console.log(`  drivable ${id}: ${total} -> ${n(std)} standard, ${n(far)} far (drawn)`);
      continue;
    }
    const found = findWheels(car), parts = [], extra = total - meshes.reduce((n, o) => n + count(o.geometry), 0);
    for (const mesh of meshes) {
      const g = mesh.geometry.toNonIndexed(), ix = mesh.geometry.index.array, world = q => q.clone().applyMatrix4(mesh.matrixWorld).attributes.position.array;
      snapPaint(g.attributes.color.array);
      const which = t => (mesh === found?.mesh ? found.wheels.findIndex(w => ix[t * 3] * 3 >= w.i && ix[t * 3] * 3 < w.end) : -1);
      if (mesh === found?.mesh) found.wheels.forEach((w, i) => { const geo = pick(g, t => which(t) === i); parts.push({ mesh, wheel: w, geo, world: world(geo) }); });
      const geo = pick(g, t => which(t) < 0); parts.push({ mesh, geo, world: world(geo) });
    }
    const light = lightParts(parts, most - extra), packer = createPacker(), models = {};
    const std = new THREE.Group(), far = new THREE.Group(); std.name = far.name = car.name;
    const surface = new THREE.MeshStandardMaterial({ vertexColors: true });
    const add = (root, name, geo, from) => { const m = new THREE.Mesh(geo, surface); m.name = name; if (from) { m.position.copy(from.position); m.rotation.copy(from.rotation); } root.add(m); };
    for (const mesh of meshes) add(std, mesh.name, concat(light.filter((_, i) => parts[i].mesh === mesh)), mesh);
    if (found) std.userData.wheelContact = { ...car.userData.wheelContact, radius: found.wheels[0].r, rims: parts.flatMap((q, i) => (q.wheel ? [[q.wheel.x, q.wheel.z, light[i].attributes.position.count]] : [])) };
    // 경광등은 켜고 끄고, 구급차의 십자와 띠는 벽에 얇게 붙어 있어 멀리에서도 한 덩어리로 합치지 않는다.
    let left = most * .3;
    if (!own) for (const q of parts) if (OWN.test(q.mesh.name)) {
      const { position, normal, color } = q.geo.attributes, kit = q.mesh.name === 'ambulance-kit';
      const o = simplify({ p: position.array, n: normal.array, c: color.array, m: new Float64Array(position.count / 3) }, kit ? .004 : .02, { normal: .01, prune: false });
      left -= o.p.length / 9;
      add(far, q.mesh.name, new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)).setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)), q.mesh);
    }
    if (!own) add(far, 'body', farGeometry(concat(parts.filter(q => !OWN.test(q.mesh.name)).map(q => q.geo.clone().applyMatrix4(q.mesh.matrixWorld))), left));
    models.std = packNode(std, packer); models.far = packNode(own || far, packer);
    fs.writeFileSync(`${DIR}/${id}.fmb`, packer.serialize(models));
    const n = r => r.children.reduce((a, m) => a + count(m.geometry), 0);
    console.log(`  drivable ${id}: ${total} -> ${n(std) + extra} standard, ${n(own || far)} far (${found?.wheels.length ?? 0} wheels)`);
  }
  globalThis.fetch = fetched;
}
