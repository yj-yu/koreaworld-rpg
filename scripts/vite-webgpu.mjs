// Opt-in WebGPU build. Same game source, other renderer. The default build never loads this file.
// npm run build && npm run build:webgpu, then npm run preview:webgpu.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { plainCore } from './three-plain-rows.mjs';
import { lazyRooms, restingCore, skipStillMatrices } from './vite-three-lean.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const own = f => path.join(root, 'src/webgpu', f);

// Lines that choose a WebGL-only path. Each must be found exactly once, so a
// change in the game source fails the build instead of silently reopening it.
const EDITS = {
  'src/main.js': [
    // src/webgpu/pipeline.js replaces the GLSL passes of street-ao.js.
    ["const aoMode = qP.get('ao');", "const aoMode = '0'; renderer.setCity({ THREE, renderer, scene, camera, env, cityLight, loadPbr, facadeTiles: streamer.facadeTiles, anchor: v => lightAnchor(v), streamer });"],
    // src/webgpu/pipeline.js splits this light's shadow into boxes.
    ["scene.add(hemi, sun, sun.target, hallLight);", "scene.add(hemi, sun, sun.target, hallLight); renderer.setSun(sun);"],
    // The city, the river and the far shade look at the graphics card when they are made. A computer that is slow to open the
    // card and quick to load the files made the city first, without the cluster store: every tile was drawn by itself.
    ["manifest.hlod?.file ? getJ(assetUrl(manifest.hlod.file), 'arrayBuffer') : null,\n  ]);", "manifest.hlod?.file ? getJ(assetUrl(manifest.hlod.file), 'arrayBuffer') : null,\n    rendererReady(),\n  ]);"],
    ["let streetAO, createAO, loadingAO;", "let streetAO, createAO, loadingAO; await rendererReady();"],
    ["import { Sky } from 'three/addons/objects/Sky.js';", "import { Sky } from './webgpu/sky.js'; import { rendererReady } from './webgpu/renderer.js';"],
  ],
  'src/environment.js': [
    ["import { Sky } from 'three/addons/objects/Sky.js';", "import { Sky } from './webgpu/sky.js';"],
  ],
  // Signs light the pavement, see src/webgpu/light/lamp-sources.js. Only here are their colours still known.
  'src/signs.js': [
    ["import { dropCpu } from './zero-hitch.js';", "import { dropCpu } from './zero-hitch.js'; import { signLamp } from './webgpu/light/lamp-sources.js';"],
    // WebGPU has no vertex format for one lone small number. The age and the glow of a sign are the fourth of four in their buffers, so
    // src/sign-glyphs.js reads all four there (below). Before, they ended the picture a few seconds after the start.
    ["geo.setAttribute('aSgAge', new InterleavedBufferAttribute(b, 1, 3, true));", "geo.setAttribute('aSgTurn', new InterleavedBufferAttribute(b, 4, 0, true));"],
    ["geo.setAttribute('aSgEm', new Half(shared, 1, 3));", "geo.setAttribute('aSgTint', new InterleavedBufferAttribute(shared, 4, 0));"],
    ["signNames.push(name);", "signNames.push(name); const lit = signLamp(it, signStyle(it), BRAND_STYLE[name]?.[0] || boardOf(hashStr(name) >>> 3, 7)[0]); if (lit) (signNames.lamps ||= []).push(lit);"],
  ],
  // Other makers of signs still bring a glow of their own (aSgEm). What a shape does not have reads 0.
  'src/sign-glyphs.js': [
    ['attribute float aSgEm,aSgAge;', 'attribute float aSgEm;attribute vec4 aSgTurn,aSgTint;'],
    ['vSgEm=aSgEm;', 'vSgEm=aSgEm+aSgTint.w;'], ['max(aSgAge,0.)', 'max(aSgTurn.w,0.)'],
  ],
  // Street names are written into the GL texture one by one, see src/webgpu/cells.js.
  'src/traffic/index.js': [["  signMesh.onBeforeRender = r => {\n", `  if (sQ) signMesh.onBeforeRender = cellPicture(signTex, sQ, 512, 128, 4, (cx, c, v) => {
    cx.translate(-(c & 3) * 512, -(c >> 2) * 128);
    if (v) drawRoadSignCell(cx, c, v[0], v[1], v[2]); else { cx.fillStyle = '#004C97'; cx.fillRect((c & 3) * 512, (c >> 2) * 128, 512, 128); }
  });
  else signMesh.onBeforeRender = r => {\n`], ["import { InstancedBufferAttribute } from 'three';", "import { InstancedBufferAttribute } from 'three'; import { cellPicture } from '../webgpu/cells.js';"]],
  // The shell pool writes GL buffers. The cluster store answers the same calls on WebGPU. It returns
  // null on the WebGL 2 backend, where the game uses its path with one mesh per material and tile.
  'src/streamer.js': [["import { createShellPool, SMALL, planes } from './shell-pool.js';", "import { SMALL, planes } from './shell-pool.js'; import { createClusterPool as createShellPool } from './webgpu/cull/pool.js';"],
    // Trees are drawn from their own instances, with or without the cluster store. One mesh per tile would keep the
    // crown it was made with, while street-trees.js gives the shared ones another crown and another picture.
    ["if (!shell || !bvFn ||", "if (!bvFn ||"], ["if (shell) {\n            const crown = near", "{\n            const crown = near"]],
};

export const THREE_EDITS = [
  // WebGLRenderer ignores morph targets on a mesh without influences. The node renderer throws.
  ['if ( morphTargetsCount === 0 ) return;', 'if ( morphTargetsCount === 0 || ! mesh.morphTargetInfluences && ! mesh.morphTexture ) return;'],
  ['1 - object.morphTargetInfluences.reduce(', '1 - ( object.morphTargetInfluences || [] ).reduce('],
  // Crowds are first drawn with zero or one walker and grow later, with the shader already built.
  ['if ( mesh.count > 1 && ( mesh.morphTexture', 'if ( ( mesh.morphTexture'],
  // Copies that read their shape from a picture never use the list beside it. Three still filled it in at every draw, found no
  // room for it, and the error turned the whole picture off for the visit.
  ['influences: mesh.morphTargetInfluences ? uniformArray', 'influences: mesh.morphTargetInfluences && ! mesh.morphTexture ? uniformArray'],
  // A material with its own fragment writes one output. The world pass also needs its motion.
  ['resultNode = this.setupOutput( builder, fragmentNode );', `resultNode = this.setupOutput( builder, fragmentNode );
			if ( renderTarget !== null && renderer.getMRT() !== null && fragmentNode.isOutputStructNode !== true ) {
				resultNode = renderer.getMRT().merge( { outputNodes: { output: this.setupOutput( builder, vec4( this.fragmentNode ) ) }, blendModes: {}, clearColors: {} } );
			}`],
  // The shadow of the sun is set up before or after the fog, depending on what is loaded first. Its values get a fixed place (ORDER below).
  ['if ( this.name !== null ) node.setName( this.name );', `if ( this.name !== null ) node.setName( this.name );
		if ( this.reference?.mapSize ) node.place = - 40 + [ 'intensity', 'normalBias', 'bias', 'radius', 'mapSize', 'blurSamples' ].indexOf( this.property );`],
  // An object that was already drawn when a lamp with a shadow joins the scene has no notes for that lamp yet.
  ['const lightData = renderObjectData.lights[ i ];', 'const lightData = renderObjectData.lights[ i ] ||= {};'],
];

// Shapes rest outside the page's memory (public/lib/geometry-rest.js). Questions about the type of their numbers must not wake them.
const KINDS = [
  // A model may call plain floats normalized. WebGL pays no attention, WebGPU would have no format and leave the object out.
  ['const { itemSize, normalized } = geometryAttribute;', 'const { itemSize } = geometryAttribute, normalized = geometryAttribute.normalized && ! ( geometryAttribute.kind instanceof Float32Array );', 1],
  ['const array = dataAttribute.array;', 'const array = dataAttribute.kind;', 2],
  // Half floats in a shared buffer are marked on the buffer. Three asks only the class of the attribute and took them for whole numbers.
  ['typedAttributeToVertexFormatPrefix.get( AttributeType ) ||', "( geometryAttribute.data?.isFloat16BufferAttribute ? [ 'float16' ] : typedAttributeToVertexFormatPrefix.get( AttributeType ) ) ||", 1],
  ['! ( attribute instanceof Float16BufferAttribute )', '! ( attribute instanceof Float16BufferAttribute || dataAttribute.isFloat16BufferAttribute )', 1],
  // Shapes in floats and in whole numbers (packed models) read their points differently, so they cannot share a shader. Three
  // did not tell them apart: whichever came second was left out of the picture.
  ["if ( attribute.normalized ) cacheKey += 'n,';", "cacheKey += attribute.normalized ? 'n,' : attribute.kind instanceof Float32Array ? '' : attribute.kind?.constructor.name + ',';", 1],
  // An error halfway through a list of bindings left the first half behind, and it spoiled the next list of any object.
  ["_bindGroupDescriptor.label = 'bindGroup_' + bindGroup.name;", "_bindGroupDescriptor.reset(); _bindGroupDescriptor.label = 'bindGroup_' + bindGroup.name;", 1],
  ['geometry.index.array instanceof Uint16Array', 'geometry.index.kind instanceof Uint16Array', 1],
  ['const indexFormat = ( index.array instanceof Uint16Array )', 'const indexFormat = ( index.kind instanceof Uint16Array )', 1],
  ['const bytesPerElement = geometryAttribute.array.BYTES_PER_ELEMENT;', 'const bytesPerElement = geometryAttribute.kind.BYTES_PER_ELEMENT;', 1],
  ['const ArrayType = geometryAttribute.array.constructor;', 'const ArrayType = geometryAttribute.kind.constructor;', 1],
  ['		if ( attribute.array ) {\n\n			return attribute.array.byteLength;', '		if ( attribute._r?.asleep || attribute._r?.mine ) return attribute._r.bytes || attribute._r.mine.byteLength;\n		if ( attribute.array ) {\n\n			return attribute.array.byteLength;', 1],
];
// The same shader must come out as the same text, or it is built again. Two things changed places between two builds of the walls and
// roads: shared values, listed by when their node was made (`place` gives the nodes of a new picture chain a fixed one), and functions,
// listed by which was met first. WGSL does not care about the order of functions, GLSL does.
const ORDER = [
  ['a.nodeUniform.node.id - b.nodeUniform.node.id', '( a.nodeUniform.node.place || a.nodeUniform.node.id ) - ( b.nodeUniform.node.place || b.nodeUniform.node.id )', 1],
  ['for ( const nodeCode of codes ) {', 'for ( const nodeCode of this.renderer.backend.isWebGPUBackend === true ? [ ...codes ].sort( ( a, b ) => a.code < b.code ? - 1 : a.code > b.code ? 1 : 0 ) : codes ) {', 1],
];
export const askKinds = code => {
  for (const [from, to, n] of [...KINDS, ...ORDER]) {
    if (code.split(from).length !== n + 1) throw new Error('WebGPU build: Three changed, recheck the resting shapes and the order of shader texts: ' + from);
    code = code.replaceAll(from, to);
  }
  return code;
};

export function webgpuPlugin() {
  return {
    name: 'koop-webgpu',
    enforce: 'pre',
    transform(code, id) {
      // Objects that stand still keep their matrices, and large rooms for copies stay untouched, as in the normal build. Up to
      // 1,024 copies Three reads the matrices as a block of values, which src/webgpu/memory.js does not see.
      if (/three[\\/]build[\\/]three\.core\.js$/.test(id)) return { code: plainCore(restingCore(lazyRooms(skipStillMatrices(code), 1025))), map: null };
      if (/three[\\/]build[\\/]three\.webgpu\.js$/.test(id)) return { code: askKinds(code), map: null };
      const three = /three[\\/]build[\\/]three\.tsl\.js$/.test(id);
      if (three) {
        for (const [from, to] of THREE_EDITS) {
          if (code.split(from).length !== 2) this.error('WebGPU build: Three changed, expected once: ' + from);
          code = code.replace(from, () => to);
        }
        return { code, map: null };
      }
      const edits = EDITS[path.relative(root, id.split('?')[0]).replaceAll('\\', '/')];
      if (!edits) return;
      code = code.replaceAll('\r\n', '\n'); // a checkout on Windows
      for (const [from, to] of edits) {
        if (code.split(from).length !== 2) this.error('WebGPU build: expected once in ' + id + ': ' + from);
        code = code.replace(from, () => to);
      }
      return { code, map: null };
    },
  };
}
export const webgpuAlias = [{ find: /^three$/, replacement: own('three.js') }];
