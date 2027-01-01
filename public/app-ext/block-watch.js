import { followNearby } from '../lib/nearby.js';
import { hideGround } from './ground-behind.js';

const HOOKS = { v: ['common', 'uv_vertex', 'beginnormal_vertex', 'begin_vertex', 'project_vertex', 'worldpos_vertex', 'fog_vertex'],
  f: ['common', 'map_fragment', 'color_fragment', 'roughnessmap_fragment', 'metalnessmap_fragment', 'normal_fragment_begin', 'normal_fragment_maps', 'emissivemap_fragment',
    'lights_physical_fragment', 'lights_fragment_begin', 'lights_fragment_maps', 'lights_fragment_end', 'aomap_fragment', 'opaque_fragment', 'tonemapping_fragment', 'colorspace_fragment', 'fog_fragment'] };
const stub = list => list.map(k => `#include <${k}>`).join('\n');

// What a material's shader change adds, and the values it brings.
export function probe(m, renderer) {
  const s = { uniforms: {}, vertexShader: stub(HOOKS.v), fragmentShader: stub(HOOKS.f), defines: {} };
  m.onBeforeCompile(s, renderer);
  return { text: s.vertexShader + '\n//\n' + s.fragmentShader, uniforms: s.uniforms };
}

// The sixteen buildings with batchable fronts are within 430 m of the
// crossing. Their detailed models reach 600 m further. Start a little early
// to warm the first shader. The detached originals always draw on their own.
function inRange(g, scene, pos, r) {
  const o = g?.manifest?.origin;
  if (!o || !pos || g.st?.metro || (g.scene && g.scene !== scene)) return false;
  const x = (127.0276 - o.lon) * o.kx, z = (o.lat - 37.4979) * o.kz;
  return (pos.x - x) ** 2 + (pos.z - z) ** 2 <= r * r;
}

export function watchBlocks(deps, load = () => import('./block-draw.js')) {
  const {scene, renderer} = deps;
  if (!renderer.properties?.get || !renderer.copyTextureToTexture || !renderer.extensions?.has?.('WEBGL_multi_draw')) return null;
  hideGround(deps.THREE, scene.getObjectByName?.('terrain-overview-skirt'));
  let visit, retry = 0;
  function close() {
    const old = visit;
    visit = null;
    old?.draw?.dispose();
    return false;
  }
  function scan(pos, below) {
    const g = globalThis.__game;
    if (visit && visit.game !== g) close();
    if (below || !inRange(g, scene, pos, visit ? 1400 : 1200)) return close();
    if (visit) { visit.draw?.tick(); return true; }
    if (retry > Date.now()) return false;
    const here = visit = {game:g};
    load().then(m => {
      if (visit !== here) return;
      if (g !== globalThis.__game || !inRange(g, scene, g.st?.pos, 1400)) return close();
      here.draw = m.createBlockDraw(deps);
      here.draw?.tick();
    }).catch(error => {
      if (visit !== here) return;
      close();
      retry = Date.now() + 15000;
      console.warn('Gangnam blocks', error);
    });
    return true;
  }
  const stop = followNearby(scene, { period:.5, scan });
  return { dispose() { stop(); close(); } };
}
