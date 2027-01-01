// node scripts/render-vehicle-stills.mjs [id ...]
// Shoot the garage cards (public/ui/vehicles) and job pictures (public/ui/job-*.webp) from the
// models the game draws. Run it after rebaking a vehicle: tests/vehicle-stills.mjs fails until then.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { STILLS, RECORD, fingerprints } from './lib/vehicle-stills.mjs';

const only = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..');
const jobs = STILLS.filter(s => !only.length || only.includes(s.name));
assert.ok(jobs.length, 'unknown still: ' + only);
const prints = fingerprints();

async function loadPw() {
  try { return await import('playwright'); } catch {}
  const req = createRequire(import.meta.url);
  for (const r of [process.env.NODE_PATH, path.join(path.dirname(process.execPath), '..', 'lib', 'node_modules'), '/usr/lib/node_modules', '/usr/local/lib/node_modules'].filter(Boolean)) { try { return req(path.join(r, 'playwright')); } catch {} }
  throw Error('Playwright for Node was not found');
}
const { chromium } = await loadPw();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body:
      '<script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>' });
    const file = [root, path.join(root, 'public')].map(d => path.join(d, url.pathname)).find(f => fs.existsSync(f));
    return file ? route.fulfill({ path: file }) : route.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://localhost/');
  const shots = await page.evaluate(async jobs => {
    const T = await import('three'), { loadGlbGeometries } = await import('/src/glb-lite.js');
    const data = async name => (await fetch('/data/' + name + '.json')).json();
    const { setStreamerShaders } = await import('/src/streamer.js'), { setPlateFinish, finishCar } = await import('/src/fleet/exterior.js');
    const { createFleetManager, setFleetSpecs, loadFleetPack, loadFleetFull } = await import('/src/fleet/index.js');
    const { studio } = await import('/ui/turntable.js'), { findWheels } = await import('/app-ext/fleet-wheels.js');
    const shaders = await data('streamer-shaders');
    setStreamerShaders(shaders); setPlateFinish(shaders.plate);
    setFleetSpecs((await data('world-static')).fleetSpecs);
    await loadFleetPack('/models/fleet-pack.fmb'); await loadFleetFull();
    const car = { pos: new T.Vector3(), yaw: 0 };
    const fleet = createFleetManager({ scene: new T.Scene(), st: { mode: 'walk', pos: new T.Vector3(), car }, coll: { push() {} }, heightAt: () => 0, clampWorld() {} });

    // Swap the body colour for the paint, vertex by vertex, and leave glass, lamps and trim alone.
    function respray(geometry, paint, isBody) {
      const tint = new T.Color(paint), from = geometry.attributes.color, to = new T.BufferAttribute(new Float32Array(from.count * 3), 3);
      for (let i = 0; i < from.count; i++) {
        const c = [from.getX(i), from.getY(i), from.getZ(i)], share = isBody(c, from, i, geometry);
        to.setXYZ(i, ...(share ? [tint.r * share, tint.g * share, tint.b * share] : c));
      }
      return geometry.clone().setAttribute('color', to);
    }
    // The taxi's silver panels: blue a touch over red, in two shades. The alloy wheels are silver too and stay so.
    const silver = wheels => ([r, , b], _, i, { attributes: { position: p } }) => r > .49 && r < .57 && b > r && b - r < .08 &&
      !wheels.some(w => Math.hypot(p.getY(i) - w.r, p.getZ(i) - w.z) < w.r) ? r / .554 : 0;
    const white = ([r, g, b]) => +(r === 1 && g === 1 && b === 1);
    // The city bus is a street model. White is its paint and pure green the route sign, dark when off (traffic shader).
    async function cityBus(file) {
      const geometry = (await loadGlbGeometries('/' + file)).bus, c = geometry.attributes.color;
      for (let i = 0; i < c.count; i++) if (!c.getX(i) && c.getY(i) === 1) c.setXYZ(i, .01, .01, .01);
      const body = finishCar(new T.MeshStandardMaterial({ vertexColors: true, metalness: .17, roughness: .43 }), geometry, 'shuttle', { n: 'body' });
      return new T.Mesh(geometry, body);
    }
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.shadowMap.enabled = true; // medium quality and up: the detailed models
    const out = {};
    for (const { name, id, file, paint, size: [w, h] } of jobs) {
      const obj = file ? await cityBus(file) : fleet.model(id);
      while (!file && !obj.children.length) await new Promise(r => setTimeout(r, 50)); // aircraft fill in when their file arrives
      const isBody = file ? white : paint && silver(findWheels(obj).wheels);
      if (paint) obj.traverse(o => { if (o.geometry?.attributes.color) o.geometry = respray(o.geometry, paint, isBody); });
      const { scene, cam, look } = studio(T, obj, w / h, renderer);
      look(.9);
      renderer.setSize(w * 2, h * 2);
      // The first frame asks for an aircraft's detailed version, the next one draws it.
      renderer.render(scene, cam);
      await new Promise(r => setTimeout(r, /plane|heli|airliner/.test(id) ? 1500 : 0));
      renderer.render(scene, cam); renderer.render(scene, cam);
      const still = Object.assign(document.createElement('canvas'), { width: w, height: h }), ctx = still.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(renderer.domElement, 0, 0, w, h);
      out[name] = still.toDataURL('image/webp', .9).split(',')[1];
    }
    return out;
  }, jobs);
  assert.deepEqual(errors, []);
  const record = fs.existsSync(RECORD) ? JSON.parse(fs.readFileSync(RECORD)) : {};
  for (const { name, to } of jobs) {
    const bytes = Buffer.from(shots[name], 'base64');
    fs.writeFileSync(path.join(root, to), bytes);
    record[name] = prints[name];
    console.log(to, bytes.length);
  }
  fs.writeFileSync(RECORD, JSON.stringify(record, null, 1) + '\n');
} finally { await browser.close(); }
