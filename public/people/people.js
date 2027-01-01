// Builds realistic people from the shared packs (scripts/people): citizens and the player's own avatar alike.
// Nothing loads this module yet. It replaces today's characters once it can do everything they do.
import { hoodOf, overHood } from './hood.js';
import { createSwing } from './swing.js';
import { createStore } from './pack.js';
import { get } from './fetch.js';
import { useOf } from './pictures.js';
import { second } from './squeeze.js';
import { createMaterials, packSock, SOCK } from './materials.js';
import { createMoves, eyeShade, browCell, molesOf } from './faces.js';
import { createHands } from './hands.js';
import { createGround } from './ground.js';
import { createLap, measureLap } from './lap.js';
import { lengthen, lifting, resting } from './drape.js';
import { INK, isSkirt, needsShorts, hemOf, shortsFrom, openBelow, covers, sunk, overShirt, tuckedIn, underCoat, dyedTights } from './shorts.js';
import { shapeBody, follow, normals, fitBones, bareSkin, bareCloth, shadeOf, conj, turn, mulQ, panelsOf, cuffs, hems } from './shape.js';

const ARMS = body => body.bones.map(n => /Arm|Hand|Wrist|Thumb|Index|Middle|Ring|Pinky|Finger|Shoulder/.test(n)); // sleeves are no part of what hangs around the legs
const hexLin = c => (typeof c === 'number' ? [c >> 16 & 255, c >> 8 & 255, c & 255].map(x => (x / 255 <= .04045 ? x / 255 / 12.92 : ((x / 255 + .055) / 1.055) ** 2.4)) : c);

// The shell of a padded jacket. The packs give it the gloss of smooth leather (roughness .52, scripts/people/fabric.py), so with the
// sun low in front or behind, as it stands all winter, the glint on every tube outshone the cloth's own colour: a khaki jacket
// (#4d4f3c) read bright olive at noon, about twice as light as its dye, and a black one grey. Most padded jackets on a Korean
// street are matt or half-matt woven polyester or nylon; the wet-look ones are the few. .74 is an estimate (추정, no measured
// source): the sheen stays, broad and low, as on the real cloth. Simplification: one finish for all padded jackets.
const SHELL = /^(puffer|vest$)/, SHELL_ROUGH = .74;
export const shellRough = p => (SHELL.test(p.name) ? Math.max(p.fx.rough, SHELL_ROUGH) : p.fx.rough);
// pictures: the shared pictures of the game (pictures.js). image: a loader of one's own, for the worker and the tests
// lets a frame be drawn between two pieces of work
const breathe = () => (globalThis.scheduler?.yield ? scheduler.yield() : new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; c.port2.postMessage(0); }));

export function createPeople({ THREE, base, image, pictures = null, pack = createStore(base), shade = true }) {
  const mats = createMaterials(THREE), ground = shade ? createGround(THREE) : null, textures = new Map(); let moves = null;
  const load = image || (async (u, name) => {
    const b = await createImageBitmap(await get(u, 'blob'), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (useOf(name) !== 'pair') return b;
    const c = new OffscreenCanvas(b.width, b.height), x = c.getContext('2d'); x.drawImage(b, 0, 0); b.close(); const d = x.getImageData(0, 0, c.width, c.height); second(d.data); x.putImageData(d, 0, 0); return c; // as pictures-worker.js does it
  });
  const texture = (name, { colour = false, repeat = false } = {}) => {
    if (pictures) return pictures.get(name, { colour, repeat }).ready;
    if (!textures.has(name)) textures.set(name, load(`${base}${name}.webp`, name).then(img => {
      const t = new THREE.CanvasTexture(img); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
    }).catch(e => { textures.delete(name); throw e; }));
    return textures.get(name);
  };
  const open = texture, attr = (a, n, norm = false) => new THREE.BufferAttribute(a, n, norm);
  const pick = (a, from, n) => { const o = new a.constructor(from.length * n); for (let i = 0; i < from.length; i++) for (let c = 0; c < n; c++) o[i * n + c] = a[from[i] * n + c]; return o; };

  // look: { sex, shape, face, form, skin, hair: { style, colour }, wear: [{ name, tint }], shoes: { name, tint } }
  // Nobody is ever drawn undressed: a missing top or bottom is filled in.
  const BOTTOM = /jeans|chinos|cargo|joggers|slacks|skirt|shorts|leggings|dress|uniform|pants|overalls|baji|chima|trousers/, TOP = /^knit-|sweater|shirt|hoodie|blouse|tee|dress|uniform|scrubs$|tank|jeogori|tunic|^top-|polo/;
  const dressed = w => [...(w.some(x => BOTTOM.test(x.name)) ? [] : [{ name: 'jeans' }]), ...(w.some(x => TOP.test(x.name)) ? [] : [{ name: w.some(x => /cardigan|blazer/.test(x.name)) ? 'shirt' : 'sweater' }]), ...w];

  async function make(look) {
    const rest = pictures ? breathe : () => {}, used = [], texture = (n, o) => { used.push(n); return open(n, o); };
    const s = look.sex === 'm' ? 'm' : 'f', wear = [...dressed(look.wear || []), look.shoes || { name: 'sneakers' }], colour = hexLin(look.hair?.colour ?? 0x1c1613);
    const [body, faces, hair, ...pieces] = await Promise.all([pack(`body-${s}`), pack('faces'), look.hair?.style ? pack(`hair-${look.hair.style}`) : null, ...wear.map(w => pack(`${w.name}-${s}`))]);
    const tights = dyedTights(pieces, look.shoes?.sock); if (tights) { const i = pieces.findIndex(p => p.name === 'leggings'); pieces.splice(i, 1); wear.splice(i, 1); } // under a long skirt the tights are dyed skin
    // a shirt is tucked into a skirt: the skirt goes over it, its loose hem would hang through the seated lap
    if (pieces.some(p => /^(shirt|blouse|police-shirt)/.test(p.name))) pieces.forEach((p, i) => { if (/^skirt-/.test(p.name) && p.layer < 1.6 && p.a.tuck) pieces[i] = overShirt(p, body); });
    let hem = 0; if (pieces.some(p => p.skirt && p.layer <= 2)) { // nobody is bare under a skirt
      hem = hemOf(body, pieces); if (needsShorts(pieces)) { pieces.unshift(shortsFrom(await pack(`leggings-${s}`), body, hem)); wear.unshift({ name: 'leggings', tint: INK }); }
    }
    const [skinMap, oldMap, eyeMap, lineMap, strand, pores, marks, close] = await Promise.all([texture(`skin-${look.skinSmooth ? 'f' : s}`, { colour: true }), look.skinAge > .02 ? texture(`skin-${s}-old`, { colour: true }) : null, texture('eye', { colour: true }), texture('hairline'), texture('strand'), texture('weave-pores', { repeat: true }), texture('marks'), texture('close')]);
    const cloths = await Promise.all(pieces.map(async (p, i) => { const t = `${wear[i].name}-${s}`, print = wear[i].print; const [map, normalMap, fine] = await Promise.all([texture(print ? `${wear[i].name}--${print}-${s}-c` : `${t}-c`, { colour: true }), texture(`${t}-n`), texture(`weave-${p.fx.weave}`, { repeat: true })]); return mats.cloth({ map, normalMap, fine, robe: wear[i].name === 'durumagi' ? 1 : 0, tile: p.fx.tile, amount: p.fx.amt, fuzz: p.fx.fuzz, rough: shellRough(p), lift: Math.max(0, p.layer - 1) * .006, tint: hexLin(wear[i].tint ?? [1, 1, 1]) }); }));

    await rest(); const { v, joint, moved } = shapeBody(body, faces, look), list = fitBones(body, joint), group = new THREE.Group(), bones = {}, disposables = [];
    for (const b of list) { const o = new (THREE.Bone || THREE.Group)(); o.name = b.name; o.position.fromArray(b.offset); o.quaternion.fromArray(b.rest); bones[b.name] = o; (b.parent ? bones[b.parent] : group).add(o); }
    const one = new THREE.Vector3(1, 1, 1), inverse = list.map(b => new THREE.Matrix4().compose(new THREE.Vector3(...b.bindP), new THREE.Quaternion(...b.bindQ), one).invert());
    const skeleton = new THREE.Skeleton(list.map(b => bones[b.name]), inverse), still = new THREE.Matrix4(), seats = [];
    const add = (name, geo, mat, { cast = true, order = 0 } = {}) => {
      const m = new THREE.SkinnedMesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = order; m.bind(skeleton, still); group.add(m); disposables.push(geo, mat); return m;
    };

    // skin and the small parts of the face share the body points
    await rest();
    const bn = normals(v, wholeSkin(body)); await rest(); const deep = hem ? sunk(v, bn, wholeSkin(body), pieces) : v; // skin shows more between light hair
    const shade = shadeOf(body, hair ? [...pieces, hair] : pieces), scalp = hair?.a.scalp, light = Math.min(1, colour[1] * 5), thinly = 1 - .4 * light,
      flat = t => normals(v, t.t.map(i => t.from[i]));
    await rest(); const part = n => ({ t: body.a[`${n}.t`], from: body.a[`${n}.from`], uv: body.a[`${n}.uv`] });
    const geometry = (p, n, index, v0 = v) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(pick(v0, p.from, 3), 3)); g.setAttribute('normal', attr(pick(n, p.from, 3), 3)); g.setAttribute('uv', attr(p.uv, 2)); g.setAttribute('skinIndex', attr(new Uint16Array(pick(body.a.joints, p.from, 4)), 4)); g.setAttribute('skinWeight', attr(pick(body.a.weights, p.from, 4), 4, true)); g.setIndex(index.length ? Array.from(index) : [...p.t]); return g; };
    await rest(); moves ||= createMoves(THREE, faces, body); const face = moves.face(body, v, { seed: look.seed, mood: look.mood }), live = face.uniforms;
    const jointY = n => list.find(b => b.name === n).bindP[1];
    const sk = part('skin'), gs = geometry(sk, bn, bareSkin(sk.t, sk.from, hem ? openBelow(pieces, body, hem) : pieces), deep); await rest(); const col = new Float32Array(sk.from.length * 3);
    sk.from.forEach((b, i) => { col[i * 3] = scalp ? (scalp[b] || 0) * thinly : 0; col[i * 3 + 1] = body.a.red[b]; col[i * 3 + 2] = shade[b] + (1 - shade[b]) * .55 * light * (scalp?.[b] || 0); }); // light passes through white hair down to its roots
    gs.setAttribute('color', attr(col, 3)); gs.setAttribute('lid', attr(pick(body.a.lid, sk.from, 4), 4, true)); moves.tag(gs, sk.from);
    const sockTop = tights ? jointY('LowerLeg.L') + tights - body.a.joint[body.bones.indexOf('LowerLeg.L') * 3 + 1] :
      look.wear?.some(w => w.pattern === 'jersey') ? jointY('LowerLeg.L') - .055 : jointY('Foot.L') + SOCK;
    add('skin', gs, mats.skin({ map: skinMap, old: oldMap, fine: pores, tile: body.tile, hair: colour, tone: look.skin, age: look.skinAge, crease: look.crease, lips: look.lips, marks, close, cheek: look.cheek, moles: molesOf(look), stubble: look.stubble, makeup: look.makeup, nails: look.nails, sock: packSock(look.shoes?.sock, sockTop), face: live }));
    await rest(); const ey = part('eyes'), ge = moves.tag(geometry(ey, flat(ey), []), ey.from); ge.setAttribute('color', attr(eyeShade(body, v, ey.from), 3)); add('eyes', ge, mats.eyes({ map: eyeMap, colour: look.iris, size: look.irisSize, face: live }), { cast: false });
    const te = part('teeth'); add('teeth', moves.tag(geometry(te, flat(te), []), te.from), mats.teeth({ age: look.skinAge, face: live }), { cast: false });
    const la = part('lashes'), br = part('brows'), bs = look.brows || {}, ink = bs.colour ? hexLin(bs.colour) : colour.map((x, i) => Math.min(x, .16) * .7 + [.060, .028, .015][i] * (look.sex === 'm' ? .35 : 1));
    add('lashes', moves.tag(geometry(la, flat(la), []), la.from), mats.lash({ map: lineMap, colour: [.006, .0045, .004], powder: 1, opacity: look.lashes ?? 1, face: live }), { cast: false, order: 1 });
    add('brows', moves.tag(geometry(br, flat(br), []), br.from), mats.lash({ map: lineMap, colour: ink, opacity: bs.density ?? .9, powder: (bs.powder ?? .5), cell: browCell(bs.style, bs.up), near: .004, face: live }), { cast: false, order: 1 });

    // clothes, each cut where something above it covers it
    const worn = [], lapped = pieces.find(p => p.skirt && p.layer < 2 && Object.keys(p.poses || {}).length)?.poses;
    for (const [i, p] of pieces.entries()) {
      await rest(); const q = tucked(follow(p, moved), p, pieces.filter(o => o.a.tuck && o.layer > p.layer), v, bn, body.a), g = new THREE.BufferGeometry(), f = new Float32Array(p.a.fold);
      if (isSkirt(p)) { const coats = pieces.filter(o => o.legs && o.skirt && o.layer > p.layer); if (coats.length) { const hips = list.find(b => b.name === 'Hips').bindP, cut = q.slice(), over = coats.map(o => ({ at: follow(o, moved), joints: o.a.joints, t: o.a.lod0 })); if (underCoat(q, over, ARMS(body), [hips[0], hips[2]], deep, body.a.joints) && lowest(q) < Math.min(...over.map(o => lowest(o.at))) - .04) q.cut = cut; } } // a wide skirt stays inside a long coat
      cuffs(q, q.joints ||= p.a.joints.slice(), q.weights ||= p.a.weights.slice(), list); if (p.layer === 1 && !p.skirt) hems(q, q.joints, q.weights, list);
      g.setAttribute('position', attr(q, 3)); g.setAttribute('normal', attr(normals(q, p.a.lod0, p.a.weld), 3)); await rest(); g.setAttribute('uv', attr(p.a.uv, 2)); g.setAttribute('color', attr(f, 3)); g.setAttribute('skinIndex', attr(new Uint16Array(q.joints || p.a.joints), 4)); g.setAttribute('skinWeight', attr(q.weights || p.a.weights, 4, true));
      g.setIndex(Array.from(tuckedIn(bareCloth(p.a.lod0, p, covers(p, pieces)), p, pieces, body)));
      const poses = Object.keys(p.poses || {}); // the same piece draped on a seated person, as differences
      const cut = q.cut || q, change = k => (isSkirt(p) ? p.a[k].map((x, j) => (j % 3 ? cut[j] + x : onSeat(cut[j] + x)) - q[j]) : p.a[k].slice()); // a skirt gathered under a coat is as wide as it was cut again once it lies on the lap, or the knees come through
      if (!poses.length && p.layer >= 1 && lapped) { // a loose top over a skirt: its front edge stays on the lap instead of hanging down between the knees
        const up = tail(q, q.joints || p.a.joints, list), shape = q.map((x, j) => x + up[j]), n = normals(shape, p.a.lod0, p.a.weld), n0 = g.attributes.normal.array, seat = Object.keys(lapped); await rest();
        g.morphTargetsRelative = true; g.morphAttributes.position = seat.map(() => attr(up, 3)); g.morphAttributes.normal = seat.map(() => attr(n.map((x, j) => x - n0[j]), 3)); g.poses = seat;
      }
      if (poses.length) {
        const n0 = g.attributes.normal.array, turned = []; for (const k of poses) { await rest(); turned.push(attr((p.a[k + '.n'] ? unpack(p.a[k + '.n']) : normals((q.cut || q).map((x, j) => x + p.a[k][j]), p.a.lod0, p.a.weld)).map((x, j) => x - n0[j]), 3)); }
        g.morphTargetsRelative = true; g.morphAttributes.position = poses.map(k => attr(change(k), 3)); g.morphAttributes.normal = turned;
      }
      if (wear[i].pattern) g.panels = p.panels ||= panelsOf(p.a.uv.length / 2, p.a.lod0, p.a.lod1, p.a.lod2); // the pieces of cloth it was cut in
      const m = add('cloth-' + p.name, g, cloths[i]); worn.push({ p, g, position: q, index: g.index.array || g.index, weld: p.a.weld, joints: g.attributes.skinIndex.array, weights: g.attributes.skinWeight.array }); if (poses.length) g.poses = poses; if (g.poses) seats.push({ mesh: m, at: Object.values(poses.length ? p.poses : lapped) });
    }
    // A jacket, coat or skirt of a seated person, lifted out of the trousers or the knees. The crowd asks for the one shape it is about to draw.
    // The one for somebody lying on the ground is made here, for the few who need it.
    const rested = () => { for (const { p, g, ...upper } of worn) if (rests(p) && g.poses && !g.poses.includes('lie')) {
      const change = resting(upper, { position: v, joints: body.a.joints }, list, isSkirt(p) ? 0 : OVER), n0 = g.attributes.normal.array, n = normals(upper.position.map((x, j) => x + change[j]), upper.index, upper.weld);
      g.poses = [...g.poses, 'lie']; g.morphAttributes.position.push(attr(change, 3)); g.morphAttributes.normal.push(attr(n.map((x, j) => x - n0[j]), 3));
    } };
    const drape = pose => { if (pose === 'lie') return rested(); for (const _ of draping(pose)); };
    const draping = function* (pose) {
      for (const { p, g, ...upper } of worn) {
        const k = p.poses?.[pose] && g.poses ? g.poses.indexOf(pose) : -1; if (k < 0 || (g.draped ||= new Set()).has(pose)) continue; g.draped.add(pose);
        const change = g.morphAttributes.position[k].array, n0 = g.attributes.normal.array, under = worn.filter(o => o.p.layer < p.layer && !o.p.skirt);
        if (p.layer < 3) under.push({ position: gs.attributes.position.array, index: gs.index.array || gs.index, joints: gs.attributes.skinIndex.array, weights: gs.attributes.skinWeight.array });
        lengthen(upper, change, { position: p.a.position, joints: body.a.joint }, list);
        yield* lifting(upper, change, under, list, p.poses[pose], { short: /^(blazer|coat)$/.test(p.name), ...(p.layer < 3 && { gap: .007, trunk: false }) });
        const n = normals(upper.position.map((x, j) => x + change[j]), upper.index, upper.weld), turned = g.morphAttributes.normal[k].array; for (let j = 0; j < n.length; j++) turned[j] = n[j] - n0[j];
      }
    };
    if (pictures) { rested(); await rest(); for (const { mesh } of seats) mesh.updateMorphTargets?.(); }
    if (pictures) for (const pose of new Set(worn.flatMap(o => o.g.poses || []))) for (const _ of draping(pose)) await rest();
    await rest();
    const sway = { value: [0, 0, 0, 0] }, swing = hair?.a.sway ? createSwing((look.seed || 0) % 97) : null;
    if (hair) {
      const g = new THREE.BufferGeometry(), d = hair.a.depth; let to = moved;
      if (hair.sex !== s) { to = moved.slice(); hair.a.swapAt.forEach((b, i) => { for (let c = 0; c < 3; c++) to[b * 3 + c] += hair.a.swap[i * 3 + c]; }); } // grown on the other body
      const lies = follow(hair, to), neck = list.find(b => b.name === 'Neck').bindP; for (const o of worn) { const hood = hoodOf(o.p, o.position, neck); if (hood) overHood(lies, hood); }
      g.setAttribute('position', attr(lies, 3)); await rest(); g.setAttribute('normal', attr(unpack(hair.a.normal), 3)); await rest(); g.setAttribute('strand', attr(withSway(unpack(hair.a.tangent), hair.a.sway), 4)); await rest(); g.setAttribute('uv', attr(hair.a.uv, 2)); g.setAttribute('color', attr(d, 3));
      g.setAttribute('skinIndex', attr(new Uint16Array(hair.a.joints), 4)); g.setAttribute('skinWeight', attr(hair.a.weights, 4, true)); g.setIndex(attr(hair.a.lod0, 1)); if (hair.a.shell0) g.ready = { whole: hair.whole, shells: [hair.a.shell0, hair.a.shell1] }; // light packs, for parts.js
      add('hair', g, mats.hair({ map: strand, colour, swing: sway })); const fine = new THREE.BufferGeometry(); for (const k in g.attributes) fine.setAttribute(k, g.attributes[k]); fine.setIndex(attr(hair.a.soft || hair.a.lod0, 1)); // tips and single hairs only
      add('hair-soft', fine, mats.hair({ map: strand, colour, soft: true, swing: sway }), { cast: false, order: 3 });
    }

    const P = Object.fromEntries(list.map(b => [b.name, b.bindP])), far = (a, b) => Math.hypot(...P[a].map((x, i) => x - P[b][i])), sole = pieces.at(-1).sole ?? -Math.min(...Array.from({ length: pieces.at(-1).a.position.length / 3 }, (_, i) => pieces.at(-1).a.position[i * 3 + 1]));
    if (pictures) { const done = new Map(); for (const m of [...group.children]) { shorten(THREE, m.geometry, done); await rest(); } }
    const person = { group, bones, drape, skeleton, skirted: pieces.some(p => p.skirt), seats: pieces.reduce((a, p) => (Object.keys(p.poses || {}).length > Object.keys(a).length ? p.poses : a), {}), knees: Math.min(9, ...pieces.map(p => p.knees ?? 9)), slack: Math.max(0, ...pieces.map(p => p.slack || 0)), lies: worn.some(o => rests(o.p)), leg: far('UpperLeg.L', 'LowerLeg.L') + far('LowerLeg.L', 'Foot.L'), bodyY: P.Body[1] + sole, look, face, hands: createHands(list, bones, { seed: look.seed, age: look.shape?.old || 0 }), dispose: ending({ disposables, used, pictures, skeleton, group }) };
    const cloth = group.children.filter(m => /^cloth-/.test(m.name)).map(({ geometry: g }) => ({ position: g.attributes.position.array, sit: g.poses && g.morphAttributes.position[Math.max(0, g.poses.indexOf('sit'))].array, joints: g.attributes.skinIndex.array, weights: g.attributes.skinWeight.array }));
    person.lap = measureLap(Object.fromEntries(list.map(b => [b.name, { p: b.bindP, q: b.bindQ }])), list.map(b => b.name), cloth); const lay = createLap(bones, list, person.lap);
    const hang = skirts(THREE, bones, list, Math.max(0, ...pieces.map(p => p.slack || 0)), seats, person.knees, person.lies); const under = ground?.make(person); if (under) disposables.push(under); 
    if (pictures) person.drape = draped; // every pose was draped above
    person.settle = settling({ bones, group, lay, hang: seats.length || pieces.some(p => p.skirt) ? hang : null, under, swing, sway });
    return person;
  }
  return { make, pack, texture, clock: mats.clock };
}

// What stays with a person is made out here: a function made inside make() would keep every opened pack of theirs in memory.
// settle: call after every change of the pose, with the seconds since the last one if hair should move
const settling = ({ bones, group, lay, hang, under, swing, sway }) => dt => {
  lay(); hang?.(); under?.settle(); if (!swing || !dt) return;
  bones.Head.updateWorldMatrix(true, false); const e = bones.Head.matrixWorld.elements, o = swing.step(dt, e[12], e[14], Math.atan2(e[8], e[10])), g = group.matrixWorld.elements, k = 1 / (g[0] * g[0] + g[2] * g[2] || 1); // back into the person's own axes
  sway.value = [(o[0] * g[0] + o[2] * g[2]) * k, 0, (o[0] * g[8] + o[2] * g[10]) * k, o[3]];
};
const draped = () => {};
// Directions need no more than 16 bits. Everything that is worked out from them has been by now.
// done: what was shortened already, tips of hair share their points with the rest
function shorten(THREE, g, done) {
  for (const k of ['normal', 'strand']) {
    const a = g?.attributes[k]; if (!(a?.array instanceof Float32Array)) continue;
    if (!done.has(a)) { const n = a.itemSize, s = new Int16Array(a.count * 4); let fits = true; for (let i = 0; i < a.count && fits; i++) for (let c = 0; c < n; c++) { const x = a.array[i * n + c]; if (!(Math.abs(x) <= 1.0001)) fits = false; s[i * 4 + c] = Math.round(Math.max(-1, Math.min(1, x)) * 32767); } done.set(a, fits ? new THREE.BufferAttribute(s, 4, true) : a); }
    g.setAttribute(k, done.get(a));
  }
}
const ending = ({ disposables, used, pictures, skeleton, group }) => () => { disposables.forEach(d => d.dispose()); if (pictures) used.splice(0).forEach(pictures.drop); skeleton.dispose(); group.removeFromParent(); };

const STRIDE = .8; // radians: from here on a skirt slows the thigh down
const wholeSkin = body => body.a.whole ||= body.a['skin.t'].map(i => body.a['skin.from'][i]);
// What sitting adds to a top that hangs over a skirt: in front, all that reaches below the lap is gathered just above it.
function tail(v, joints, list) {
  const at = n => list.find(b => b.name === n).bindP, arm = list.map(b => /Arm|Hand|Wrist|Thumb|Index|Middle|Ring|Pinky|Finger/.test(b.name)), lap = at('UpperLeg.L')[1] + .13, z = at('Hips')[2], out = new Float32Array(v.length);
  for (let i = 0; i < v.length; i += 3) { const k = Math.min(1, Math.max(0, (v[i + 2] - z - .01) / .08)); if (v[i + 1] < lap && !arm[joints[i / 3 * 4]]) out[i + 1] = (lap - v[i + 1]) * .9 * k * k * (3 - 2 * k); }
  return out;
}
// Where another garment is worn over a loose top or loose trousers, they lie close to the body, so their edge goes in behind that garment.
// Loose trousers pressed to the leg also bend with it, joint for joint.
function tucked(q, p, over, v, n, skin) {
  if (p.layer < 1.5 && !p.loose) over = p.layer < 1 ? [] : over.filter(o => o.legs); // close-cut trousers only give way under a long coat
  if (!over.length || p.skirt) return q;
  const { tie, tieWeight } = p.a; if (p.loose) { q.joints = p.a.joints.slice(); q.weights = p.a.weights.slice(); }
  for (let i = 0; i < q.length / 3; i++) {
    let k = 0; const to = [0, 0, 0];
    for (let j = i * 4; j < i * 4 + 4; j++) { const b = tie[j], w = tieWeight[j] / 255; let t = 0; for (const o of over) t = Math.max(t, o.a.tuck[b]); k += t * w; for (let c = 0; c < 3; c++) to[c] += (v[b * 3 + c] + n[b * 3 + c] * .003) * w; }
    if (k > .01) for (let c = 0; c < 3; c++) q[i * 3 + c] += (to[c] - q[i * 3 + c]) * Math.min(1, k);
    if (p.loose && k > .5) { let j = i * 4; for (let a = j + 1; a < i * 4 + 4; a++) if (tieWeight[a] > tieWeight[j]) j = a; for (let c = 0; c < 4; c++) { q.joints[i * 4 + c] = skin.joints[tie[j] * 4 + c]; q.weights[i * 4 + c] = skin.weights[tie[j] * 4 + c]; } }
  }
  return q;
}

// How far to the side the cloth of a seated skirt lies: past the thighs a wide one is folded in, not spread like a table top. Estimates (추정).
const THIGH = .23, FOLD = .3, onSeat = x => (Math.abs(x) > THIGH ? Math.sign(x) * (THIGH + (Math.abs(x) - THIGH) * FOLD) : x);
const lowest = q => { let y = 9; for (let i = 1; i < q.length; i += 3) if (q[i] < y) y = q[i]; return y; };
const withSway = (t, s) => { const n = t.length / 3, o = new Float32Array(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = t[i * 3]; o[i * 4 + 1] = t[i * 3 + 1]; o[i * 4 + 2] = t[i * 3 + 2]; o[i * 4 + 3] = s ? s[i] / 255 : 0; } return o; };
export function unpack(o) { // two bytes to a unit vector
  const n = o.length / 2, out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { let x = o[i * 2] / 127, y = o[i * 2 + 1] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a < 0 ? -1 : 1); y = (1 - Math.abs(a)) * (y < 0 ? -1 : 1); } const l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); out[i * 3] = x * l; out[i * 3 + 1] = y * l; out[i * 3 + 2] = z * l; }
  return out;
}

// What comes to rest on the legs of somebody lying down: skirts, and coats that hang below the hips, which lie over what is worn beneath (metres).
const rests = p => p.skirt && (isSkirt(p) || p.legs), OVER = .018, ROOM = .14;
// Coat and skirt fronts hang from the leg that is ahead, backs from the leg behind, each pulling the other side along.
// Seated, they turn with the thighs and fade into the shape they were draped in (scripts/people/sit.py); a skirt keeps the knees within `knees`.
// lies: a skirt or a long coat with a shape for lying down ('lie'), in which it rests on the legs.
export function skirts(THREE, bones, list, slack = 0, seats = [], knees = 9, lies = false) {
  const at = Object.fromEntries(list.map(b => [b.name, b])), rest = {}; for (const s of 'LR') rest[s] = turn(conj(at[`UpperLeg.${s}`].bindQ), at[`LowerLeg.${s}`].bindP.map((x, i) => x - at[`UpperLeg.${s}`].bindP[i]));
  const shin = {}; for (const s of 'LR') shin[s] = turn(conj(at[`LowerLeg.${s}`].bindQ), at[`Foot.${s}`].bindP.map((x, i) => x - at[`LowerLeg.${s}`].bindP[i]));
  const lean = {}, out = {}, m = new THREE.Matrix4(), level = new THREE.Quaternion(...conj(at.Hips.bindQ)), lap = new THREE.Matrix4(), q0 = new THREE.Quaternion();
  const together = () => { // a seated person in a skirt does not spread the legs
    let H = [0, 0, 0, 1]; for (let b = at[at['UpperLeg.L'].parent]; b; b = at[b.parent]) H = mulQ(bones[b.name].quaternion.toArray(), H);
    for (const s of 'LR') {
      const b = bones[`UpperLeg.${s}`], d = turn(mulQ(H, b.quaternion.toArray()), rest[s]), g = s === 'L' ? 1 : -1, a = Math.atan2(d[0] * g, d[2]) - knees;
      if (a > 1e-4 && d[2] > .5 * Math.hypot(...d)) { const y = [0, Math.sin(-a * g / 2), 0, Math.cos(a / 2)]; b.quaternion.fromArray(mulQ(conj(H), mulQ(y, mulQ(H, b.quaternion.toArray())))); }
    }
  };
  // Runs for everybody near on every frame, so the numbers are worked out once and written into the same arrays each time.
  const mul = (o, a, b) => { const x = a[0], y = a[1], z = a[2], w = a[3], X = b[0], Y = b[1], Z = b[2], W = b[3]; o[0] = w * X + x * W + y * Z - z * Y; o[1] = w * Y - x * Z + y * W + z * X; o[2] = w * Z + x * Y - y * X + z * W; o[3] = w * W - x * X - y * Y - z * Z; return o; };
  const spin = (o, q, v) => { const [x, y, z] = v, a = q[0], b = q[1], c = q[2], w = q[3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[0] = x + w * tx + b * tz - c * ty; o[1] = y + w * ty + c * tx - a * tz; o[2] = z + w * tz + a * ty - b * tx; return o; };
  const read = (o, q, k = 1) => { o[0] = q.x * k; o[1] = q.y * k; o[2] = q.z * k; o[3] = q.w; return o; }, near = {}, thigh = { L: [0, 0, 0], R: [0, 0, 0] }, was = {}, qa = [0, 0, 0, 1], qb = [0, 0, 0, 1], calf = [0, 0, 0], away = turn(conj(at.Hips.bindQ), [0, 0, 1]);
  for (const s of 'LR') { const v = turn(at[`UpperLeg.${s}`].bindQ, rest[s]); was[s] = { a: Math.atan2(v[2], -v[1]), b: Math.atan2(v[0], Math.hypot(v[1], v[2])) }; }
  let up = null; // made on the first call: parts-worker.js builds bodies with a THREE that knows no matrices
  const bent = s => mulQ(at.Hips.bindQ, mulQ(conj(bones.Hips.quaternion.toArray()), bones[`UpperLeg.${s}`].quaternion.toArray()));
  const forward = s => { const now = turn(bent(s), rest[s]), was = turn(at[`UpperLeg.${s}`].bindQ, rest[s]); return Math.atan2(now[2], -now[1]) - Math.atan2(was[2], -was[1]); };
  const stride = () => { // a closed skirt holds back the thigh that swings ahead in a run; the calf keeps its direction
    const l = forward('L'), r = forward('R'), s = l > r ? 'L' : 'R', a = Math.max(l, r), free = Math.min(1, Math.max(0, (Math.min(l, r) - .1) / .35)); if (a <= STRIDE || free >= 1) return; // both thighs up: seated or crouching
    const d = (a - STRIDE - .15 * (1 - Math.exp((STRIDE - a) / .15))) * (1 - free), hips = mulQ(bones.Hips.quaternion.toArray(), conj(at.Hips.bindQ)), old = bent(s), now = mulQ([Math.sin(d / 2), 0, 0, Math.cos(d / 2)], old);
    bones[`UpperLeg.${s}`].quaternion.fromArray(mulQ(hips, now)); const calf = bones[`LowerLeg.${s}`]; calf.quaternion.fromArray(mulQ(conj(now), mulQ(old, calf.quaternion.toArray())));
  };
  const lying = () => { let q = mulQ(bones.Hips.quaternion.toArray(), conj(at.Hips.bindQ)); for (let b = at[at.Hips.parent]; b; b = at[b.parent]) q = mulQ(bones[b.name].quaternion.toArray(), q); return Math.min(1, Math.max(0, (.65 - Math.abs(turn(q, [0, 1, 0])[1])) / .4)); };
  return () => {
    up ||= new THREE.Matrix4().makeRotationFromQuaternion(level); if (knees < 9) { together(); stride(); } const hips = mul(qb, at.Hips.bindQ, read(qa, bones.Hips.quaternion, -1)), [h0, h1, h2, h3] = hips;
    for (const s of 'LR') { // how far each leg has turned forwards and outwards since the bind pose
      qb[0] = h0; qb[1] = h1; qb[2] = h2; qb[3] = h3; const q = mul(qb, qb, read(qa, bones[`UpperLeg.${s}`].quaternion)), t = spin(thigh[s], q, rest[s]), side = Math.sqrt(t[1] * t[1] + t[2] * t[2]);
      lean[s] = Math.atan2(t[2], -t[1]) - was[s].a; out[s] = Math.atan2(t[0], side) - was[s].b;
      const c = spin(calf, mul(qb, q, read(qa, bones[`LowerLeg.${s}`].quaternion)), shin[s]); // how far the calf is behind the hip, seen from knee height: it pushes the back of a skirt
      near[s] = Math.atan((t[2] + c[2] * .6) / Math.sqrt(t[0] * t[0] + side * side));
    }
    const front = Math.max(lean.L, lean.R, 0), back = Math.min(lean.L, lean.R), sit = Math.min(1, Math.max(0, (back - .45) / .5)), lie = lies ? lying() : 0;
    for (const s of 'LR') for (const f of 'FB') {
      const wide = lies ? (s === 'L' ? ROOM : -ROOM) * Math.min(1, Math.max(0, lean[s] / .35)) * (1 - sit) : 0; // the knee that swings ahead pushes a long coat to its side, or it comes through there
      // While walking the cloth leans with the leg but keeps its height: a hem swings forwards, it does not flip up. A wide
      // skirt waits until the thigh has crossed the gap. Sitting, both thighs are up and the cloth turns with them.
      const a = f === 'F' ? Math.max(0, Math.min(.96, Math.max(lean[s], front * .75) * 1.05 + .02 - slack)) : Math.min(0, Math.min(lean[s], near[s], Math.min(back, 0) * .55) * 1.05 - .02 + slack * .7), bone = bones[`Skirt.${f}${s}`];
      m.set(1, -Math.tan(out[s] * .6 + wide), 0, 0, 0, 1, 0, 0, 0, -Math.tan(a), 1, 0, 0, 0, 0, 1); bone.matrixAutoUpdate = false; bone.matrix.multiplyMatrices(up, m);
      const bulge = (.13 * (1 / Math.cos(a) - 1) + .012 * Math.min(1, Math.abs(a) * 3)) * (f === 'F' ? 1 : -1), push = away; // a turned thigh is thicker, seen level
      bone.matrix.setPosition(bone.position.x + push[0] * bulge, bone.position.y + push[1] * bulge, bone.position.z + push[2] * bulge);
      if (sit) { const L = at[`UpperLeg.${s}`], thigh = bones[L.name], q = conj(bones.Hips.quaternion.toArray()); lap.makeRotationFromQuaternion(q0.fromArray(mulQ(q, mulQ(thigh.quaternion.toArray(), conj(L.bindQ))))).setPosition(...turn(q, thigh.position.toArray().map((x, i) => x - bones.Hips.position.getComponent(i)))); for (let i = 0; i < 16; i++) bone.matrix.elements[i] += (lap.elements[i] - bone.matrix.elements[i]) * sit; } bone.matrixWorldNeedsUpdate = true;
    }
    if (lie > .5 && !seats[0]?.mesh) return 'lie';
    for (const { mesh } of seats) { const i = mesh?.geometry.poses.indexOf('lie') ?? -1; if (i >= 0) mesh.morphTargetInfluences[i] = lie * (1 - sit); }
    if (!seats.length || !sit) { for (const { mesh } of seats) mesh?.geometry.poses.forEach((n, i) => { if (n !== 'lie') mesh.morphTargetInfluences[i] = 0; }); return ''; } const dirs = []; for (const s of 'LR') { const d = thigh[s], l = Math.hypot(...d); dirs.push(...d.map(x => x / l)); }
    if (!seats[0].mesh) { let best = '', near = 9; for (const { name, at: p } of seats) { const d = p.reduce((o, x, i) => o + (x - dirs[i]) ** 2, 0); if (d < near) { near = d; best = name; } } return sit > .5 ? best : ''; } // shared crowd: which shape fits
    for (const { mesh, at: poses } of seats) { // the nearest sitting pose counts most
      const w = poses.map(p => (.004 + p.reduce((o, x, i) => o + (x - dirs[i]) ** 2, 0)) ** -4), all = w.reduce((a, b) => a + b); w.forEach((x, i) => { mesh.morphTargetInfluences[i] = sit * x / all; });
    }
  };
}
