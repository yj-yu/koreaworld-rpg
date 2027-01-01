// The outside of a reserve forces training site: fronts of its halls, gate, drill ground and the mock town, solid to walk against. One draw call.
//   const grounds = await createGrounds(K, PLAN)   K: visit/kit.js   -> { mesh, solids, dispose() }
// Rooms, prompts and exercises belong to the other modules of visit/reserve. What is estimated: plan.js.
import { build } from './shapes.js';
import { paint } from './art.js';
import { walls } from './plan.js';

const middle = pts => { let x = 0, z = 0; for (let i = 0; i < pts.length; i += 2) { x += pts[i]; z += pts[i + 1]; } return { x: x * 2 / pts.length, z: z * 2 / pts.length }; };
// low is kept only for things over one's head: a wall that starts on the ground must also stop feet that stand a little lower
const solid = level => ({ low, ...w }) => { const X = w.pts.filter((_, i) => !(i & 1)), Z = w.pts.filter((_, i) => i & 1); return { ...w, ...(low > level + .1 && { low }), x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }; };

export async function createGrounds(K, plan) {
  const { THREE, G } = K, coll = () => G().streamer?.collider;
  // the fronts are laid on the buildings of the map, so wait a while for these to arrive. own: a hall the plan brings itself (region.js), on level ground
  const roof = h => { const at = middle(h.pts); return coll()?.push({ ...at }, .05)?.b?.top; };
  for (let i = 0; i < 40 && !K.signal.aborted && plan.halls.some(h => !h.own && !(roof(h) > 0)); i++) await new Promise(r => setTimeout(r, 250));
  if (K.signal.aborted) return null;
  const tops = {}, held = []; // buildings that bring their own door here: the city puts no second porch on them (props-ext/civic-fronts.js, props/civic-props.js)
  for (const h of plan.halls) { if (h.own) continue; const b = coll()?.push(middle(h.pts), .05)?.b; if (!(b?.top > 0)) continue; tops[h.id] = b.top; if (!b.porch) { const d = plan.doors[h.id]; b.porch = [d.x, d.z, 6]; held.push(b); } }
  const again = () => { if (globalThis.__koopGates) globalThis.__koopGates.tables = (globalThis.__koopGates.tables || 0) + 1; }; if (held.length) again();
  const S = build(plan, { ground: plan.yard ? () => plan.town.level : (x, z) => G().heightAt(x, z), tops }), { x, z, level } = plan.town, P = new Float32Array(S.p.length);
  for (let i = 0; i < P.length; i += 3) { P[i] = S.p[i] - x; P[i + 1] = S.p[i + 1] - level; P[i + 2] = S.p[i + 2] - z; }
  const geo = new THREE.BufferGeometry(), map = paint(THREE, plan);
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(S.n, v => Math.round(v * 127)), 3, true));
  geo.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(S.c, v => Math.round(v * 65535)), 3, true)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(S.t), 2)); geo.computeBoundingSphere();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0, envMapIntensity: .6, map });
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
    if ( vMapUv.x > - .5 ) diffuseColor *= texture2D( map, vMapUv );
    else if ( vMapUv.x < - 1.5 ) { float w = fwidth( vMapUv.y ), j = fract( vMapUv.y ), d = min( j, 1. - j ); diffuseColor.rgb *= mix( mix( .62, .96 + .06 * j, smoothstep( .03, .03 + w, d ) ), .955, clamp( w * 1.6, 0., 1. ) ); }`); };
  mat.customProgramCacheKey = () => 'reserve-grounds';
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'reserve-grounds'; mesh.position.set(x, level, z); mesh.castShadow = mesh.receiveShadow = true;
  const seen = () => geo.setDrawRange(0, S.triangles * 3); mesh.onBeforeRender = seen; mesh.onBeforeShadow = () => geo.setDrawRange(S.triangles * 3, S.shade * 3); mesh.onAfterShadow = seen; seen(); K.show(mesh);
  const solids = walls(plan).map(solid(level)); let walked = coll(); walked?.addExtra(solids);
  return { mesh, solids, triangles: S.triangles, dispose() { walked?.removeExtra(solids); walked = null; for (const b of held.splice(0)) delete b.porch; again(); K.drop(mesh); } };
}
