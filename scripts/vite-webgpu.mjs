// Opt-in WebGPU build. Same game source, other renderer. The default build never loads this file.
// npm run build && npm run build:webgpu, then npm run preview:webgpu.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const own = f => path.join(root, 'src/webgpu', f);

// Lines that choose a WebGL-only path. Each must be found exactly once, so a
// change in the game source fails the build instead of silently reopening it.
const EDITS = {
  'src/main.js': [
    // The depth and glow passes in street-ao.js are GLSL. Draw directly until they are ported.
    ["const aoMode = qP.get('ao');", "const aoMode = '0';"],
    ["let streetAO, createAO, loadingAO;", "let streetAO, createAO, loadingAO; await rendererReady();"],
    ["import { Sky } from 'three/addons/objects/Sky.js';", "import { Sky } from './webgpu/sky.js'; import { rendererReady } from './webgpu/renderer.js';"],
  ],
  'src/environment.js': [
    ["import { Sky } from 'three/addons/objects/Sky.js';", "import { Sky } from './webgpu/sky.js';"],
  ],
  // The shell pool writes GL buffers. The game already has a path with one mesh per material and tile.
  'src/streamer.js': [["shell = /[?&]pool=0/.test(QS) ? null :", 'shell = true ? null :']],
};

const THREE_EDITS = [
  // WebGLRenderer ignores morph targets on a mesh without influences. The node renderer throws.
  ['if ( morphTargetsCount === 0 ) return;', 'if ( morphTargetsCount === 0 || ! mesh.morphTargetInfluences && ! mesh.morphTexture ) return;'],
  ['1 - object.morphTargetInfluences.reduce(', '1 - ( object.morphTargetInfluences || [] ).reduce('],
  // Crowds are first drawn with zero or one walker and grow later, with the shader already built.
  ['if ( mesh.count > 1 && ( mesh.morphTexture', 'if ( ( mesh.morphTexture'],
];

export function webgpuPlugin() {
  return {
    name: 'koop-webgpu',
    enforce: 'pre',
    transform(code, id) {
      if (/three[\\/]build[\\/]three\.tsl\.js$/.test(id)) {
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
