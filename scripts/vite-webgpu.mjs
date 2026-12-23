// Opt-in WebGPU build. Same game source, other renderer. The default build never loads this file.
// npm run build && npm run build:webgpu, then npm run preview:webgpu.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { skipStillMatrices } from './vite-three-lean.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const own = f => path.join(root, 'src/webgpu', f);

// Lines that choose a WebGL-only path. Each must be found exactly once, so a
// change in the game source fails the build instead of silently reopening it.
const EDITS = {
  'src/main.js': [
    // src/webgpu/pipeline.js replaces the GLSL passes of street-ao.js.
    ["const aoMode = qP.get('ao');", "const aoMode = '0';"],
    // src/webgpu/pipeline.js splits this light's shadow into boxes.
    ["scene.add(hemi, sun, sun.target, hallLight);", "scene.add(hemi, sun, sun.target, hallLight); renderer.setSun(sun);"],
    ["let streetAO, createAO, loadingAO;", "let streetAO, createAO, loadingAO; await rendererReady();"],
    ["import { Sky } from 'three/addons/objects/Sky.js';", "import { Sky } from './webgpu/sky.js'; import { rendererReady } from './webgpu/renderer.js';"],
  ],
  'src/environment.js': [
    ["import { Sky } from 'three/addons/objects/Sky.js';", "import { Sky } from './webgpu/sky.js';"],
  ],
  // Signs light the pavement, see src/webgpu/light/lamp-sources.js. Only here are their colours still known.
  'src/signs.js': [
    ["import { dropCpu } from './zero-hitch.js';", "import { dropCpu } from './zero-hitch.js'; import { signLamp } from './webgpu/light/lamp-sources.js';"],
    ["signNames.push(name);", "signNames.push(name); const lit = signLamp(it, signStyle(it), BRAND_STYLE[name]?.[0] || V_BG[hashStr(name) % V_BG.length]); if (lit) (signNames.lamps ||= []).push(lit);"],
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
    // Boulevard trees are drawn from their own instances, with or without the cluster store.
    ["if (!shell || !bvFn ||", "if (!bvFn ||"]],
};

export const THREE_EDITS = [
  // WebGLRenderer ignores morph targets on a mesh without influences. The node renderer throws.
  ['if ( morphTargetsCount === 0 ) return;', 'if ( morphTargetsCount === 0 || ! mesh.morphTargetInfluences && ! mesh.morphTexture ) return;'],
  ['1 - object.morphTargetInfluences.reduce(', '1 - ( object.morphTargetInfluences || [] ).reduce('],
  // Crowds are first drawn with zero or one walker and grow later, with the shader already built.
  ['if ( mesh.count > 1 && ( mesh.morphTexture', 'if ( ( mesh.morphTexture'],
  // A material with its own fragment writes one output. The world pass also needs its motion.
  ['resultNode = this.setupOutput( builder, fragmentNode );', `resultNode = this.setupOutput( builder, fragmentNode );
			if ( renderTarget !== null && renderer.getMRT() !== null && fragmentNode.isOutputStructNode !== true ) {
				resultNode = renderer.getMRT().merge( { outputNodes: { output: this.setupOutput( builder, vec4( this.fragmentNode ) ) }, blendModes: {}, clearColors: {} } );
			}`],
  // An object that was already drawn when a lamp with a shadow joins the scene has no notes for that lamp yet.
  ['const lightData = renderObjectData.lights[ i ];', 'const lightData = renderObjectData.lights[ i ] ||= {};'],
];

export function webgpuPlugin() {
  return {
    name: 'koop-webgpu',
    enforce: 'pre',
    transform(code, id) {
      // Objects that stand still keep their matrices, as in the normal build.
      if (/three[\\/]build[\\/]three\.core\.js$/.test(id)) return { code: skipStillMatrices(code), map: null };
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
      for (const [from, to] of edits) {
        if (code.split(from).length !== 2) this.error('WebGPU build: expected once in ' + id + ': ' + from);
        code = code.replace(from, () => to);
      }
      return { code, map: null };
    },
  };
}
export const webgpuAlias = [{ find: /^three$/, replacement: own('three.js') }];
