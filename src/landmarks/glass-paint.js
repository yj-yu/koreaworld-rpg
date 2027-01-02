import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from '../three-ns.js';

// The four atlas rows run from the roof down. CanvasTexture flips Y, so
// a one-storey wall at V = 0..0.25 samples the last row. Keep five lights.
const lights = ['...W', 'C...', '..WW', '.W..'];
// Pools and guards use this unlit point. The conservatory samples a wider
// area around it, so leave both neighbouring panes and the one below dark.
export const WATER_UV = [96 / 256, 1 - 39 / 256];

// Each street texture owns its decoded pixels. Three releases the GPU
// texture on dispose, while the caller must close the ImageBitmap. A
// replacement scene may already have installed a new map in the uniform.
export async function bindStreetImage(texture, uniform, path) {
  const request = new AbortController();
  const { signal } = request;
  texture.flipY = false;
  function release() {
    texture.removeEventListener('dispose', release);
    request.abort();
    if (uniform.value === texture) uniform.value = null;
    texture.image?.close?.();
    texture.image = null;
  }
  texture.addEventListener('dispose', release);
  function use(image) {
    if (signal.aborted) { image.close?.(); return; }
    texture.image = image;
    texture.needsUpdate = true;
    uniform.value = texture;
  }
  try {
    const response = await fetch(path, { signal });
    if (response.ok) {
      const blob = await response.blob();
      if (signal.aborted) return;
      const bitmap = await createImageBitmap(blob, { premultiplyAlpha:'none', colorSpaceConversion:'none' });
      return use(bitmap);
    }
  } catch { /* The image element can still handle unsupported bitmap decoders. */ }
  if (!signal.aborted) {
    const image = new Image();
    image.onload = () => use(image);
    image.src = path;
  }
}

// Near glass is a non-indexed list of triangles. Pin the flat tops and
// undersides to one unlit texel. Leave pitched panes and walls alone.
export function clearGlassCaps({ pos, uv }) {
  for (let i = 1, j = 0; i < pos.length; i += 9, j += 6) {
    if (pos[i] === pos[i + 3] && pos[i] === pos[i + 6]) {
      for (let n = 0; n < 6; n++) uv[j + n] = WATER_UV[n % 2];
    }
  }
}

// Only finish the vertices just added. A shorter silhouette can follow a
// much taller one in the same arrays. Positive tags count down from the
// eaves, negative tags up from the base to align separate wall panels.
export function markSkylineGlass({ uv, nor, count }, start, finish, base, height) {
  for (let j = start; j < count * 2; j += 6) {
    if (Math.abs(nor[j * 1.5 + 1]) > .5) continue; // no caps
    // A box can have a different finish on each two-triangle face.
    const tag = Array.isArray(finish) ? finish[Math.floor((j - start) / 12)] : finish;
    if (!tag) continue;
    const offset = Math.abs(tag) * 64 + 32 + (tag === 7 ? 0 : uv[j + 2] * .5);
    for (let k = j; k < j + 6; k += 2) {
      uv[k] -= offset;
      uv[k + 1] = tag < 0 ? uv[k + 1] + base : height - uv[k + 1];
    }
  }
}

export function createGlassFacadeTextures() {
  const tiles = paintGlass().map(canvas => {
    const tex = new CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = RepeatWrapping;
    tex.colorSpace = SRGBColorSpace;
    return tex;
  });
  tiles[0].anisotropy = 4;
  return tiles;
}

export function paintGlass() {
  const S = 256, B = 64;
  const canvas = () => {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    return c;
  };
  const dc = canvas(), ec = canvas();
  const dg = dc.getContext('2d', { alpha: false }), eg = ec.getContext('2d', { alpha: false });
  dg.fillStyle = '#a2b2c0';
  dg.fillRect(0, 0, S, S);
  eg.fillStyle = '#000000';
  eg.fillRect(0, 0, S, S);

  const tones = [['#b2cce0', '#84a4bf'], ['#c2d8ea', '#94b2cc'], ['#a8c0d6', '#7b98b2']];
  const tint = ['1010', '2121', '0212', '1020'];
  for (let r = 0; r < 4; r++) {
    const y = r * B;
    dg.fillStyle = '#6c7c8c';
    dg.fillRect(0, y, S, 13);
    dg.fillStyle = '#d4dde6';
    dg.fillRect(0, y + 13, S, 2);
    for (let c = 0; c < 4; c++) {
      const x = c * B, light = lights[r][c];
      const tone = tones[tint[r][c]], grd = dg.createLinearGradient(0, y + 16, 0, y + B - 2);
      grd.addColorStop(0, tone[0]);
      grd.addColorStop(1, tone[1]);
      dg.fillStyle = grd;
      dg.fillRect(x + 3, y + 16, B - 6, B - 18);
      dg.fillStyle = 'rgba(255,255,255,0.22)';
      dg.fillRect(x + 3, y + 16, B - 6, 7);
      if (light !== '.') {
        eg.fillStyle = light === 'C' ? '#bfe2ff' : '#ffd28a';
        eg.fillRect(x + 5, y + 18, B - 10, B - 22);
      }
    }
  }

  // Each mullion straddles the repeat boundary, with a light and a shaded edge.
  for (let x = 0; x < S; x += B) {
    dg.fillStyle = '#dbe4ec';
    dg.fillRect(x, 0, 3, S);
    dg.fillStyle = '#6c7c8c';
    dg.fillRect(x + B - 2, 0, 2, S);
  }
  return [dc, ec];
}
