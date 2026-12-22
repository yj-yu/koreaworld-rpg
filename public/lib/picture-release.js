// Pictures of landmark models leave main memory once the graphics card has its copy.
// A 1024x1024 sheet takes 4 MB unpacked, and Gangnam alone has 17 of them, which a phone browser pays for by closing the page.
// The packed file (about 0.4 MB) stays. If three asks for the picture again (lost graphics context, a changed
// texture setting), it is unpacked again and sent on a following frame.
const OPTIONS = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; // the same as GLTFLoader
const HOLD = 20000, WAIT = 2000; // the parts that share a sheet are drawn within the same few frames

// A lost graphics context takes every upload with it.
export const card = { losses: 0 };
let watched;
const watch = canvas => { if (canvas && canvas !== watched) (watched = canvas).addEventListener('webglcontextlost', () => { card.losses++; }); };

export function releaseAfterUpload(source, blob, { decode = b => createImageBitmap(b, OPTIONS), later = setTimeout } = {}) {
  // Stands in for a picture that is on the card already: three looks at it, finds the upload and sends nothing.
  const onCard = { width: source.data.width, height: source.data.height };
  let picture = source.data, busy = false, timer = false, sent = '', wanted = -Infinity;
  const now = () => card.losses + ':' + source.version, held = () => sent === now();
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
  drop(); // most buildings around the player are behind the camera and may never be drawn
  return () => (wanted = performance.now(), held() || !!picture || (ask(), false));
}

// A GLTFLoader plugin step. Returns a check that is true once the model can be drawn with its pictures. Only pictures packed inside this one model: shared files are used again by later models.
export async function releaseModelPictures(parser, scene) {
  const { textures = [], images = [] } = parser.json, users = new Map(), ready = [];
  watch(globalThis.__game?.renderer?.domElement);
  const index = new Map();
  for (const [texture, at] of parser.associations) if (texture.isTexture && at?.textures !== undefined) index.set(texture.source, textures[at.textures].source);
  // Two samplers or colour spaces for one picture are two uploads at different times. Keep such a picture.
  scene.traverse(o => {
    for (const m of [].concat(o.material || [])) for (const t of Object.values(m)) if (t?.isTexture) {
      if (!users.has(t.source)) users.set(t.source, new Set());
      users.get(t.source).add([t.wrapS, t.wrapT, t.magFilter, t.minFilter, t.anisotropy, t.colorSpace, t.flipY].join());
    }
  });
  for (const [source, kinds] of users) {
    const image = images[index.get(source)];
    if (kinds.size > 1 || image?.bufferView === undefined || typeof ImageBitmap === 'undefined' || !(source.data instanceof ImageBitmap)) continue;
    ready.push(releaseAfterUpload(source, new Blob([await parser.getDependency('bufferView', image.bufferView)], { type: image.mimeType })));
  }
  return () => { let all = true; for (const r of ready) all = r() && all; return all; };
}
