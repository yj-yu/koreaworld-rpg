// A small game for the tests of public/uses: the real kit, prompts and meshes on a ground that the test gives, with keys that are pressed by name and a purse.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { TILE, decodeTile, tileName } from '../../public/grounds/format.js';

const DATA = new URL('../../public/data/grounds/', import.meta.url);
const tiles = JSON.parse(readFileSync(new URL('index.json', DATA))).groups;

/** Every baked row of a group: [{ row, x, z }] */
export function rowsOf(group) {
  const out = [];
  const all = tiles[group];
  for (let i = 0; i < all.length; i += 2) {
    for (const row of decodeTile(new Uint8Array(readFileSync(new URL(tileName(group, all[i], all[i + 1]), DATA))))) out.push({ row, x: all[i] * TILE + row[0] / 10, z: all[i + 1] * TILE + row[1] / 10 });
  }
  return out;
}

class Element {
  constructor(tag) {
    Object.assign(this, { tag, children: [], style: {}, on: {}, attributes: {}, className: '', own: '', dataset: {} });
    const names = new Set();
    this.classList = { add: n => names.add(n), remove: n => names.delete(n), contains: n => names.has(n) };
  }
  set textContent(t) { this.own = String(t); this.children = []; }
  get textContent() { return this.own + this.children.map(c => (typeof c === 'string' ? c : c.textContent)).join(''); }
  append(...list) { for (const c of list) { this.children.push(c); if (c instanceof Element) c.parent = this; } }
  replaceChildren(...list) { this.children = []; this.append(...list); }
  remove() { const c = this.parent?.children; if (c) c.splice(c.indexOf(this), 1); this.parent = null; }
  addEventListener(name, f) { (this.on[name] ||= []).push(f); }
  fire(name, e = {}) { for (const f of this.on[name] || []) f({ preventDefault() {}, stopPropagation() {}, pointerId: 1, ...e }); }
  setAttribute(k, v) { this.attributes[k] = v; }
}

/** high(x, z): the ground */
export function createGame({ high = () => 0, hour = 14, day = 200, won = 1e6, extra = null } = {}) {
  const listeners = {};
  globalThis.document = { head: new Element('head'), body: new Element('body'), createElement: tag => new Element(tag), baseURI: 'http://localhost/' };
  globalThis.fetch = async url => new Response(readFileSync(new URL('../../public/' + new URL(url).pathname.slice(1), import.meta.url)));
  globalThis.addEventListener = (n, f) => (listeners[n] ||= []).push(f);
  globalThis.removeEventListener = (n, f) => { listeners[n] = (listeners[n] || []).filter(q => q !== f); };
  globalThis.dispatchEvent = e => (listeners[e.type] || []).forEach(f => f(e));
  globalThis.__god = { s: {}, saved: 0, sv() { this.saved++; } };
  globalThis.__koopSfx = null;
  let services = [];
  const said = [];
  const did = [];
  const purse = { won };
  listeners['koop:act'] = [e => did.push(e.detail)];
  const scene = new THREE.Scene();
  const game = globalThis.__game = {
    THREE, scene, keys: new Set(), said, did, purse, clock: hour,
    st: { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, camYaw: 0, camPitch: .2, camDist: 7, lastMouse: 0, car: { id: 'sedan_c', pos: new THREE.Vector3(), yaw: 0, speed: 0 } },
    camera: new THREE.PerspectiveCamera(65, 1.6, .3, 1000), velVec: new THREE.Vector3(),
    heightAt: high, surfaceAt: high, clockH: () => game.clock, weather: { mode: 'clear' }, toast: s => said.push(s),
    fleet: { specs: { sedan_c: { length: 4.7, width: 1.82 } } }, streamer: { collider: { extra } },
    interact: { register: s => services.push(s) },
    ensureQuests: async () => ({ stats: () => purse, addWon: n => { purse.won += n; }, addXp() {} }),
  };
  /** The street layer: one frame of everything that follows the player */
  game.frame = (dt = 1 / 60) => {
    const { st } = game;
    if (st.seat && st.seat(dt) === false && st.seat) st.seat = null;
    scene.userData.nearby?.step(dt, st.pos);
    st.airView?.apply?.(game.camera, new THREE.Vector3(), dt);
  };
  game.run = (seconds, each, dt = 1 / 60) => { for (let t = 0; t < seconds - 1e-9; t += dt) { if (each?.(t) === false) return t; game.frame(dt); } return seconds; };
  game.prompts = () => {
    const out = [];
    for (const s of services) s.near(game.st.pos.x, game.st.pos.z, out);
    return out.sort((a, b) => a.low - b.low || a.d - b.d);
  };
  /** Waits for modules and tiles */
  game.settle = async (done, tries = 400) => {
    for (let i = 0; i < tries && !done(); i++) {
      await new Promise(r => setTimeout(r, 5));
      game.frame(.3);
    }
    if (!done()) throw new Error('nothing came: ' + game.prompts().map(p => p.label));
  };
  game.key = code => dispatchEvent(Object.assign(new Event('keydown'), { code, repeat: false, stopImmediatePropagation() {} }));
  game.press = async p => { await p.run(); await new Promise(r => setTimeout(r, 0)); };
  /** What the line on the screen says, its buttons, and a card */
  game.line = () => document.body.children.find(e => e.className === 'uses-line')?.textContent || '';
  game.buttons = () => document.body.children.find(e => e.className === 'uses-tools')?.children || [];
  game.card = () => document.body.children.find(e => e.className === 'uses-card');
  game.meshes = () => scene.children.filter(o => o.name === 'uses').length;
  game.walk = (x, z) => game.st.pos.set(x, high(x, z), z);
  game.env = { day };
  return game;
}
