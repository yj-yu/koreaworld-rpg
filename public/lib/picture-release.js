// Pictures of landmark models leave main memory once the graphics card has its copy.
// A 1024x1024 sheet takes 4 MB unpacked, and Gangnam alone has 17 of them, which a phone browser pays for by closing the page.
// The packed file (about 0.4 MB) stays. If three asks for the picture again (lost graphics context, a changed
// texture setting), it is unpacked again and sent on a following frame.
import { joinFarLists } from './far-lists.js';

const OPTIONS = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; // the same as GLTFLoader
const HOLD = 20000, WAIT = 2000; // the parts that share a sheet are drawn within the same few frames

// A lost graphics context takes every upload with it, and whatever was sent while it was away never arrived.
export const card = { losses: 0 };
let watched;
const watch = canvas => { if (canvas && canvas !== watched) for (const e of ['webglcontextlost', 'webglcontextrestored']) (watched = canvas).addEventListener(e, () => { card.losses++; }); };

export function releaseAfterUpload(source, blob, { decode = b => createImageBitmap(b, OPTIONS), later = setTimeout, textures = [], live } = {}) {
  // Stands in for a picture that is on the card already: three looks at it, finds the upload and sends nothing.
  const onCard = { width: source.data.width, height: source.data.height };
  let picture = source.data, busy = false, timer = false, sent = '', wanted = -Infinity;
  const now = () => card.losses + ':' + source.version, held = () => sent === now() && (!live || live());
  const ask = () => {
    if (!picture && !busy) {
      busy = true;
      decode(blob).then(p => { picture = p; busy = false; drop(); }, () => { busy = false; });
    }
  };
  const drop = () => {
    if (timer) return;
    timer = true;
    later(() => {
      timer = false;
      if (!held() && performance.now() - wanted < HOLD) { drop(); return; } // on show, but not drawn yet: a slow frame or a shader still compiling
      picture?.close(); picture = null;
    }, WAIT);
  };
  // three reads `source.data` only when it is about to upload, for this texture or any copy that shares the source.
  // Another part of the building may be drawn for the first time long after the upload and shares it.
  // While it finds nothing it asks again on every frame, so the picture only has to be there in time.
  Object.defineProperty(source, 'data', { configurable: true, set(p) { picture = p; }, get() {
    if (!picture && held()) return onCard;
    ask();
    if (picture) sent = now();
    return picture;
  } });
  const load = force => source.card.away && !force || (wanted = performance.now(), held() || !!picture || (ask(), false));
  // For code that is not three (app-ext/block-draw.js). Reading `data` counts as an upload, so it takes the size from here,
  // calls load(true) until it is true before it has three upload the picture, and sets
  // `away` while it draws the sheet from a copy of its own: the model then counts as ready without it.
  source.card = { ...onCard, away: false, load, forget() { sent = ''; } };
  for (const t of textures) t.addEventListener('dispose', source.card.forget); // its copy on the card goes with it
  drop(); // most buildings around the player are behind the camera and may never be drawn
  return () => load();
}

// Files that several models use (tex/palace-atlas.jpg and others, shareTex in src/landmarks/index.js): one source and one upload. three
// deletes the upload with the last texture that uses it, so each model needs a texture of its own, and the card is asked, not counted.
// Only where the renderer says what is on the card: the WebGPU one does not, there the unpacked file stays.
const shared = new WeakMap();
const sent = t => { const p = globalThis.__game?.renderer?.properties, e = p?.has(t) && p.get(t); return !!(e && e.__webglTexture); };
const current = t => sent(t) && globalThis.__game.renderer.properties.get(t).__version === t.version;
// shareTex keeps the first texture for future visits. Its listener must not keep a past model's other textures.
function track(textures, texture) {
  function forget() {
    textures.delete(texture);
    texture.removeEventListener('dispose', forget);
  }
  textures.add(texture);
  texture.addEventListener('dispose', forget);
}
async function share(source, textures, scene, open) {
  let s = shared.get(source);
  if (!s) {
    shared.set(source, s = { textures: new Set(), ready: null });
    // The packed file, so that the picture can come back at any time. Without it the picture stays.
    s.file = open().then(blob => { s.ready = releaseAfterUpload(source, blob, { live: () => [...s.textures].some(sent) }); }).catch(() => {});
  }
  const own = new Map([...textures].map(t => [t, s.textures.has(t) ? t.clone() : t]));
  scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) if (own.has(m[k])) m[k] = own.get(m[k]); });
  const mine = [...own.values()];
  for (const t of mine) track(s.textures, t);
  await s.file;
  // A model that is drawn already does not wait while the picture is sent again for the next one.
  return () => !s.ready || mine.every(current) || s.ready();
}

// A GLTFLoader plugin step. Returns a check that is true once the model can be drawn with its pictures.
export async function releaseModelPictures(parser, scene) {
  const { textures = [], images = [] } = parser.json, users = new Map(), held = new Map(), ready = [];
  watch(globalThis.__game?.renderer?.domElement);
  const index = new Map();
  for (const [texture, at] of parser.associations) if (texture.isTexture && at?.textures !== undefined) index.set(texture.source, textures[at.textures].extensions?.EXT_texture_webp?.source ?? textures[at.textures].source); // palaces name their WebP pictures there
  // Two samplers or colour spaces for one picture are two uploads at different times. Keep such a picture.
  scene.traverse(o => {
    for (const m of [].concat(o.material || [])) for (const t of Object.values(m)) if (t?.isTexture) {
      if (!users.has(t.source)) { users.set(t.source, new Set()); held.set(t.source, new Set()); }
      held.get(t.source).add(t);
      users.get(t.source).add([t.wrapS, t.wrapT, t.magFilter, t.minFilter, t.anisotropy, t.colorSpace, t.flipY].join());
    }
  });
  for (const [source, kinds] of users) {
    const image = images[index.get(source)];
    if (kinds.size === 1 && globalThis.__game?.renderer?.isWebGLRenderer && (shared.has(source) || /^tex\//.test(image?.uri || '') && source.data instanceof ImageBitmap)) {
      ready.push(await share(source, held.get(source), scene, () => fetch(new URL(image.uri, new URL(parser.options.path, document.baseURI))).then(r => r.ok ? r.blob() : Promise.reject(r.status))));
      continue;
    }
    if (kinds.size > 1 || image?.bufferView === undefined || typeof ImageBitmap === 'undefined' || !(source.data instanceof ImageBitmap)) continue;
    ready.push(releaseAfterUpload(source, new Blob([await (parser.viewBytes ? parser.viewBytes(image.bufferView) : parser.getDependency('bufferView', image.bufferView))], { type: image.mimeType }), { textures: held.get(source) }));
  }
  return () => { let all = true; for (const r of ready) all = r() && all; return all; };
}

// The last step of loading a landmark model. result.pics(d2) picks the triangle list for that squared distance and
// says whether the pictures are ready. On WebGPU they go up another way, so there they stay in memory.
export async function finishModel(THREE, parser, result) {
  const [show, ready] = await Promise.all([joinFarLists(THREE, parser, result),
    globalThis.__game?.renderer?.isWebGLRenderer && releaseModelPictures(parser, result.scene)].map(p => Promise.resolve(p).catch(() => null)));
  if (show || ready) result.pics = d2 => { show?.(d2); return !ready || ready(); };
}
