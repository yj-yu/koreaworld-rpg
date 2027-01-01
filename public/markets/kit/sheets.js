// The pictures of all goods in the markets, of every maker, as one texture and one material: goodsMaterial(K, ['raw', 'cooked']).
//   A sheet is public/markets/sheets/NAME.webp, 1024 x 1024: 4 x 5 cells of 256 x 192 from the top left, below them a strip of 64 px that begins with
//   a white square (plain boxes take their colour from the vertices). NAME.js says what lies where. Pieces are modelled and rendered offline
//   (scripts/markets), the heights go along, so a heap has relief. The sheets a market names are put side by side in one texture, two across,
//   packed for the graphics chip on the device (people/pictures.js); a phone takes them at half size.
import { createPictures } from '../../people/pictures.js';
const SIDE = 1024, ACROSS = 2, held = new Map(), tables = new Map();
export const CELL = [256, 192], GRID = [17, 13];
const G = () => globalThis.__game;
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

/** What lies on a sheet, once loaded: { name: { at, w, d, up, view, h: Uint8Array } } */
export const tableOf = name => tables.get(name);
export async function loadTable(name) {
  if (!tables.has(name)) { const t = (await import(`../sheets/${name}.js`)).default, out = {}; for (const k in t) out[k] = { ...t[k], h: t[k].h ? bytes(t[k].h) : null }; tables.set(name, out); }
  return tables.get(name);
}
/** Where a sheet stands in the joined texture: [left, top, width, height], 0 to 1 */
export const spot = (i, n) => { const w = Math.min(n, ACROSS), h = Math.ceil(n / ACROSS); return [i % ACROSS / w, Math.floor(i / ACROSS) / h, 1 / w, 1 / h]; };

// The steps of several packed (or plain) square pictures joined to one: rows of blocks side by side
export function joinSheets(lists, packed) {
  const n = lists.length, w = Math.min(n, ACROSS), h = Math.ceil(n / ACROSS), out = [];
  for (let k = 0; k < lists[0].length; k++) {
    const s = lists[0][k].width; if (packed && s < 4) break;
    const row = packed ? s * 4 : s * 4, rows = packed ? s / 4 : s, data = new Uint8Array(row * rows * w * h);
    lists.forEach((l, i) => { const a = l[k].data, x = i % ACROSS, y = Math.floor(i / ACROSS); for (let r = 0; r < rows; r++) data.set(a.subarray(r * row, (r + 1) * row), ((y * rows + r) * w + x) * row); });
    out.push({ data, width: s * w, height: s * h });
  }
  return out;
}

const VERT = ['#include <common>\nattribute float aLit;varying float vLit;', '#include <begin_vertex>\nvLit=aLit;'];
const FRAG = ['#include <common>\nvarying float vLit;uniform float uShop;', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vLit*(.7+2.6*vLit*vLit)*uShop;'];
/** One material for the goods of the sheets named. Shared and counted: release() when the market closes. `await material.ready` before maker(). */
export function goodsMaterial(K, names) {
  const key = names.join(); let e = held.get(key);
  if (!e) {
    const { THREE } = K, renderer = K.renderer || G().renderer, phone = !!G()?.mobile?.enabled;
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0, alphaTest: .4 }), shop = { value: 1 };
    m.name = 'market-goods'; m.userData.shop = shop;
    m.onBeforeCompile = s => { s.uniforms.uShop = shop; s.vertexShader = s.vertexShader.replace('#include <common>', VERT[0]).replace('#include <begin_vertex>', VERT[1]); s.fragmentShader = s.fragmentShader.replace('#include <common>', FRAG[0]).replace('#include <emissivemap_fragment>', FRAG[1]); };
    m.customProgramCacheKey = () => 'market-goods';
    e = { m, users: 0, gone: false }; held.set(key, e); const mine = e;
    m.ready = Promise.all(names.map(loadTable)).then(() => m);
    const pictures = createPictures({ THREE, renderer, base: new URL('../sheets/', import.meta.url).href, phone });
    m.painted = Promise.all(names.map(n => pictures.levels(n, { half: phone }))).then(lists => {
      if (mine.gone) return m;
      const list = joinSheets(lists, !!pictures.kind), t = new THREE.Texture();
      Object.assign(t, { flipY: false, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, unpackAlignment: 1, colorSpace: THREE.SRGBColorSpace, name: 'market-goods' });
      Object.assign(t, { mipmaps: list, image: { data: list[0].data, width: list[0].width, height: list[0].height }, isCompressedTexture: !!pictures.kind, isDataTexture: !pictures.kind, format: pictures.kind ? pictures.format : THREE.RGBAFormat });
      t.onUpdate = () => { if (renderer.writeLayer) return; for (const l of list) l.data = null; t.image.data = null; }; t.needsUpdate = true;
      m.map = t; m.needsUpdate = true; return m;
    }).finally(() => pictures.dispose());
    m.release = () => { if (--mine.users > 0) return; mine.gone = true; held.delete(key); m.map?.dispose(); m.dispose(); };
  }
  e.users++; return e.m;
}
