// The stone monuments and lighthouses made in Blender carry far more triangles
// than their shape needs (46,918 on a pair of flagpole supports) and one draw
// for each paint. Before they stand in the game: weld, drop what moves the
// surface less than `error` metres, and keep at most two draws (painted parts
// with vertex colours, and glazing or metal). Run once per file: a slimmed
// model says so in its extras. Then registers the new files.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, joinPrimitives, prune, simplify, transformPrimitive, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { detailLast } from '../lib/detail-last.mjs';
import { dropHidden } from '../lib/drop-hidden.mjs';
import { markHeritageGlb } from '../lib/heritage-watermark.mjs';

const IDS = {
  'gimje-geumsansa-flagpole-supports': .01, 'gurye-hwaeomsa-gakhwangjeon-lantern': .008,
  'jangheung-borimsa-bojo-stupa': .003, 'hwasun-ssangbongsa-cheolgam-stupa': .003, 'gokseong-taeansa-gwangja-stupa': .003,
  'namwon-old-seodo-station': .004, 'damyang-namsanri-pagoda': .003, 'yeosu-baekyado-lighthouse': .005,
  'jeju-chujado-lighthouse': .004, 'jeju-biyangdo-lighthouse': .004, 'seogwipo-marado-lighthouse': .004,
  'yeosu-sorido-lighthouse': .004, 'suncheon-old-wonchang-station': .003, 'sinan-gageodo-lighthouse': .004,
  // Models already in the game beside a new one: the same triangles nobody sees go, thin parts stop being drawn past 420 m.
  'gimje-geumsansa-hexagonal-pagoda': .003, 'gimje-geumsansa-pagoda': .003, 'gurye-hwaeomsa-east-pagoda': .003,
  'jeonju-pungnammun': 0, 'yeosu-sky-tower': 0, 'yeosu-sonocalm': 0,
};
const NEAR = /^(jeonju-pungnammun|yeosu-s)/;
const out = process.env.HERO_OUT || 'public/models/heroes';
const only = process.argv.slice(2);
await MeshoptSimplifier.ready;

for (const [id, error] of Object.entries(IDS)) {
  if (only.length && !only.includes(id)) continue;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(`public/models/heroes/${id}.glb`), root = doc.getRoot(), scene = root.listScenes()[0];
  if (root.getExtras().slim) { console.log(id, 'already slim'); continue; }
  await doc.transform(flatten());
  const all = root.listNodes().filter(n => n.getMesh());
  const tris = ps => ps.reduce((n, p) => n + (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3, 0);
  const before = tris(all.flatMap(n => n.getMesh().listPrimitives()));
  const draws = all.reduce((n, o) => n + o.getMesh().listPrimitives().length, 0);
  if (draws > 2 && error) {
    const glass = root.listMaterials().some(m => m.getAlphaMode() === 'BLEND');
    const shiny = m => glass ? m.getAlphaMode() === 'BLEND' : m.getMetallicFactor() > .15 || m.getRoughnessFactor() < .4;
    const groups = [[], []];
    for (const node of all) for (const old of node.getMesh().listPrimitives()) {
      const p = old.clone(), m = p.getMaterial();
      for (const s of p.listSemantics()) if (s !== 'POSITION' && s !== 'NORMAL') p.setAttribute(s, null);
      for (const s of p.listSemantics()) p.setAttribute(s, p.getAttribute(s).clone());
      transformPrimitive(p, node.getWorldMatrix());
      const n = p.getAttribute('POSITION').getCount(), c = m.getBaseColorFactor(), colour = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) colour.set(c.slice(0, 3), i * 3);
      p.setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setArray(colour).setBuffer(root.listBuffers()[0]));
      groups[+shiny(m)].push({ p, m, area: tris([p]) });
    }
    for (const n of all) n.dispose();
    for (const [k, list] of groups.entries()) if (list.length) {
      const mean = f => list.reduce((s, q) => s + f(q.m) * q.area, 0) / list.reduce((s, q) => s + q.area, 0);
      const mat = doc.createMaterial(k ? 'Glazing and metal' : 'Painted surfaces').setDoubleSided(list.some(q => q.m.getDoubleSided()))
        .setMetallicFactor(mean(m => m.getMetallicFactor())).setRoughnessFactor(mean(m => m.getRoughnessFactor()));
      if (list[0].m.getAlphaMode() === 'BLEND') mat.setAlphaMode('BLEND').setBaseColorFactor([1, 1, 1, list[0].m.getAlpha()]);
      for (const q of list) q.p.setMaterial(mat);
      const joined = joinPrimitives(list.map(q => q.p));
      scene.addChild(doc.createNode(mat.getName()).setMesh(doc.createMesh(mat.getName()).addPrimitive(joined)));
    }
  }
  await doc.transform(prune({ keepAttributes: true }), dedup(), weld());
  const size = root.listNodes().filter(n => n.getMesh()).flatMap(n => n.getMesh().listPrimitives().map(p => {
    const a = p.getAttribute('POSITION'), s = n.getWorldScale()[0], lo = a.getMin([]), hi = a.getMax([]);
    return Math.max(...hi.map((h, e) => h - lo[e])) * s;
  }));
  if (error) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: error / Math.max(...size), lockBorder: false }), prune({ keepAttributes: true }));
  root.setExtras({ ...root.getExtras(), slim: 1 });
  const file = `${out}/${id}.glb`;
  await io.write(file, doc);
  const { after } = await dropHidden(file, { width: NEAR.test(id) ? .6 : 0 });
  const far = NEAR.test(id) ? (await detailLast(file, { width: .6, least: 4000 })).standard : after;
  const bytes = markHeritageGlb(id, file), ps = root.listMeshes().flatMap(m => m.listPrimitives());
  console.log(id, before, '->', after, 'tris', far, 'far', draws, '->', ps.length, 'draws', bytes, 'bytes');
}
