// The road legend can be the only visible user of the shared atlas.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { threeLeanPlugin } from '../scripts/vite-three-lean.mjs';
import { ShaderLib } from 'three';
import { setSignFinish, getSignAtlas, getSignMaterial, disposeSignAtlas, GLYPH_CELL as cell } from '../src/sign-glyphs.js';
import { bakeGlyphSign, countSignVerts } from '../src/signs.js';

// One strip per batch: every letter cell carries the same centre sample.
const strip = (w, h) => {
  const img = new Uint8ClampedArray(w*h*4);
  for (let x = 32; x < w; x += cell) img[(32*w + x)*4 + 3] = 213;
  return img;
};
const clips = [];
const original = globalThis.OffscreenCanvas;
globalThis.OffscreenCanvas = class {
  getContext() {
    return {
      fillText() {}, clearRect() {}, save() {}, restore() {}, beginPath() {}, clip() {},
      rect: (x, y, w, h) => clips.push([x, y, w, h]),
      getImageData: (x, y, w, h) => ({ data: strip(w, h) }),
      measureText: ch => ch === 'f'
        ? { width: 16, actualBoundingBoxLeft: 7, actualBoundingBoxRight: 13 }
        : { width: 46, actualBoundingBoxLeft: 22, actualBoundingBoxRight: 23 },
    };
  }
};
try {
  const { lettering } = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url)));
  setSignFinish(lettering);
  const a = getSignAtlas(), mat = getSignMaterial();
  const shader = { ...ShaderLib.standard, uniforms: {} };
  mat.onBeforeCompile(shader);
  for (const hook of lettering) assert.ok(shader.fragmentShader.includes(hook), 'street finish hook missing');
  assert.ok(!shader.fragmentShader.includes('#include <color_fragment>'), 'do not tint the painted panel twice');
  assert.ok(shader.fragmentShader.includes('textureGrad('), 'stable atlas filtering');
  assert.ok(shader.vertexShader.includes('vSgAt='), 'keep surface wear fixed to the sign');
  const placements = [[[0,0,0,0,0,0,1,0,0,-1], 0, 4, 1, 1, 2, 1, 0, '서울 f']];
  countSignVerts(placements);
  assert.equal(a.count, 1, 'counting geometry must not rasterise a cold district');
  const glyph = a.glyph('서'), uv = a.uv(glyph, []);
  const width = a.texture.image.width;
  assert.equal(a.texture, mat.map);
  assert.equal(a.adv(glyph), 48/50, 'advance uses the font size, excluding cell padding');
  assert.equal(a.adv(a.glyph('f')), 28/50, 'respect asymmetric side bearings');
  assert.equal(a.adv(a.glyph(' ')), .3);
  assert.equal(a.texture.image.data[32*width+cell+32], 0, 'letters are painted in one batch at flush');
  // Exercise the renderer after the production transform. A warning-only stub
  // used to advance the atlas cursor without submitting the new glyph to GL.
  const file = fileURLToPath(import.meta.resolve('three/src/renderers/WebGLRenderer.js'));
  const code = threeLeanPlugin().transform(readFileSync(file, 'utf8'), file).code;
  const start = code.indexOf('this.copyTextureToTexture =');
  const end = code.indexOf('this.initRenderTarget =', start);
  assert.ok(start > 0 && end > start);
  const uploads = [], unpack = new Map();
  let mips = 0;
  const gl = {
    UNPACK_ROW_LENGTH: 'stride', UNPACK_SKIP_PIXELS: 'x', UNPACK_SKIP_ROWS: 'y',
    texSubImage2D(target, level, x, y, w, h, format, type, pixels) {
      assert.equal(pixels, a.texture.image.data);
      assert.equal(format, a.texture.format);
      assert.equal(type, a.texture.type);
      assert.deepEqual(['stride','x','y'].map(k => unpack.get(k)), [width,x,y]);
      uploads.push([x, y, x + w, y + h, a.texture.source.dataReady]);
    },
    generateMipmap() { mips++; },
  };
  const renderer = {
    initTexture(tex) {
      assert.equal(tex.source.dataReady, false);
      assert.equal(tex.mipmapsAutoUpdate, false, 'do not mipmap empty storage');
    },
    _gl: gl, getContextAttributes: () => ({ antialias:true }),
    textures: { setTexture2D(dst) { assert.equal(dst, a.texture); } },
    properties: { has(src) { assert.equal(src.format, a.texture.format); return false; } },
    utils: { convert: v => v },
    state: {
      activeTexture() {}, unbindTexture() {},
      getParameter: k => unpack.get(k) || 0, pixelStorei: (k, v) => unpack.set(k, v),
    },
  };
  runInNewContext(code.slice(start, end), renderer);
  a.flush();
  assert.equal(a.texture.image.data[32*width+32], 255, 'solid panel swatch');
  assert.equal(a.texture.image.data[32*width+cell-1], 0, 'no leakage into the first character');
  assert.equal(a.texture.image.data[32*width+cell+32], 213);
  assert.equal(a.texture.image.data[32*width+2*cell+32], 213, 'second letter of the same batch');
  assert.deepEqual(clips, [[0, 0, cell, cell], [cell, 0, cell, cell]], 'each letter is clipped to its own cell');
  mat.onBeforeRender(renderer);
  assert.equal(mat.alphaToCoverage, true);
  assert.deepEqual(uploads[0], [0, 0, 4*cell, cell, false]);
  assert.equal(a.texture.source.dataReady, true);
  assert.equal(a.glyph('서'), glyph);
  assert.equal(a.flush(), false);
  mat.onBeforeRender(renderer);
  assert.equal(uploads.length, 1);
  a.glyph('울');
  a.flush();
  mat.onBeforeRender(renderer);
  assert.deepEqual(uploads[1], [4*cell, 0, 5*cell, cell, true]);
  assert.deepEqual(['stride','x','y'].map(k => unpack.get(k)), [0,0,0], 'restore the unpack state for other textures');
  let cp = 0x4e00;
  while (a.count <= 1024) a.glyph(String.fromCodePoint(cp++));
  a.flush();
  mat.onBeforeRender(renderer);
  assert.deepEqual(uploads[2], [0, 0, width, 17*cell, false]);
  assert.equal(a.texture.source.dataReady, true);
  assert.equal(a.rows, 20, 'grow by 1 MB, not by doubling');
  assert.equal(mat.userData.uSgVScale.value, 64 / 20);
  assert.deepEqual(a.uv(glyph, []), uv);
  assert.equal(a.texture.image.data[32*width+cell+32], 213);
  // The first new glyph ends a 64-cell row, the next starts a row.
  while (a.count < 1087) a.glyph(String.fromCodePoint(cp++));
  a.flush(); mat.onBeforeRender(renderer);
  const seen = uploads.length, previousMips = mips;
  a.glyph('역'); a.glyph('앞');
  a.flush(); mat.onBeforeRender(renderer);
  assert.deepEqual(uploads.slice(seen), [
    [width-cell, 16*cell, width, 17*cell, true],
    [0, 17*cell, cell, 18*cell, true],
  ]);
  assert.equal(mips, previousMips + 1, 'generate mipmaps once per batch');
  assert.equal(a.texture.mipmapsAutoUpdate, true);
  while (a.count < 4096) a.glyph(String.fromCodePoint(cp++));
  assert.equal(a.glyph('한'), 0);
  const B = {v:0,i:0}, [v,i] = countSignVerts(placements);
  for (const k of ['pos','norm','uv','col','em','idx']) B[k] = new Float32Array(3*v + i);
  const p = placements[0];
  bakeGlyphSign(B, [...p.slice(0,8),'서'], a);
  const known = B.v;
  B.v = B.i = 0;
  bakeGlyphSign(B, [...p.slice(0,8),'서한'], a);
  assert.equal(B.v, known, 'a full atlas must not turn an unknown letter into a solid square');
  console.log('[PASS] Shared sign ink, partial texture uploads, atlas growth and exhaustion');
} finally {
  disposeSignAtlas();
  if (original) globalThis.OffscreenCanvas = original; else delete globalThis.OffscreenCanvas;
}
