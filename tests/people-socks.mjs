// Socks (public/people/materials.js packSock, people.js, parts.js; who wears which: wardrobe.js streetWear). The bodies have no
// sock to put on, so the skin of foot and ankle is dyed: no triangle and no draw call more. Held here: the number that carries
// colour and height, the skin shader near and batched, the far shape's colours, that a winter street shows no skin between a
// shoe and a hem, and that tights under a long skirt are dyed skin instead of eleven thousand hidden triangles.
// Plain node: node tests/people-socks.mjs
import fs from 'node:fs';
import * as THREE from 'three';
import { packSock, sockOf, SOCK } from '../public/people/materials.js';
import { createBatches } from '../public/people/batch.js';
import { dyedTights } from '../public/people/shorts.js';
import { lookFrom, monthTemp } from '../public/people/wardrobe.js';
import { citizenAvatar } from '../public/npc/citizen-avatar.js';

let bad = 0;
const ok = (c, m) => { console.log(`[${c ? 'PASS' : 'FAIL'}] ${m}`); if (!c) bad++; };

// ---- one number per person
{
  const dark = [.012, .012, .015], n = packSock(dark, .221), back = sockOf(n);
  ok(Number.isInteger(n) && n < 2 ** 24 && packSock([1, 1, 1], .9) < 2 ** 24, 'colour and height fit the 24 bits a 32 bit float keeps exactly');
  ok(Math.abs(back.top - .22) < 1e-9 && back.colour.every((x, i) => Math.abs(x - dark[i]) < .004), `a dark sock comes back as it went in (${back.colour.map(x => x.toFixed(4))} at ${back.top} m)`);
  ok(sockOf(packSock([.75, .74, .7], .2)).colour.every((x, i) => Math.abs(x - [.75, .74, .7][i]) < .015), 'and so does a white one');
  ok(packSock(null, .2) === 0 && packSock(undefined, .2) === 0 && sockOf(0) === null, 'no sock: 0, and the skin stays skin');
}

// ---- the skin shader, as the batches build it
{
  const tex = () => ({ value: new THREE.Texture() }), pair = k => ({ c: { name: 'c' + k, at: 'at_big', texture: tex() }, n: { name: 'n' + k, at: 'at_big', texture: tex() } });
  const art = { plain: () => new THREE.Texture(), skin: { name: 'aSkin', at: 'at_skin', texture: tex() }, old: { name: 'aOld', at: 'at_old', texture: tex() }, weave: { name: 'aWeave', at: 'at_weave', texture: tex() }, big: pair(0), small: pair(1) };
  const size = [30, 30], B = createBatches({ THREE, renderer: {}, live: 4, people: 8, art, sizes: { skin: size, eyes: size, teeth: size, lash: size, cloth: size, hair: size, prop: size, far: size } });
  const m = B.stores.skin.mesh.material, lib = THREE.ShaderLib.physical, sh = { uniforms: THREE.UniformsUtils.clone(lib.uniforms), vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader }; m.onBeforeCompile(sh, {});
  const L = B.layouts.skin, most = Math.max(...Object.values(L).map(l => l.at + l.size));
  ok(L.uSock?.size === 1 && most <= 32, `the sock is one of a person's settings, ${most} of 32 numbers used`);
  ok(!/uniform[^;]*\buSock\b/.test(sh.fragmentShader) && /uSock = float\(own\d\.[xyzw]\)/.test(sh.fragmentShader), 'batched, it is read per person and not one value for everybody');
  ok(/vFoot = position\.y;/.test(sh.vertexShader) && /varying float vFoot;/.test(sh.fragmentShader), 'the height above the bare sole comes from the body as it was modelled, before any pose');
  const block = /if \(uSock > \.5\) \{[^}]*\}/.exec(sh.fragmentShader)?.[0] || '';
  ok(/floor\(uSock \/ 262144\.\) \* \.01/.test(block) && /mod\(floor\(uSock \/ vec3\(4096\., 64\., 1\.\)\), 64\.\) \/ 63\./.test(block), 'the shader reads height and colour as packSock wrote them');
  ok(/scalp = max\(scalp, sock\)/.test(block) && sh.fragmentShader.indexOf(block) < sh.fragmentShader.indexOf('roughnessFactor = mix(roughnessFactor, .95, scalp)'), 'a sock is matt and no light bleeds through it, as under hair');
  ok(!/texture|for\s*\(/.test(block), 'no texture read and no loop for it');
}

// ---- who wears them
const ARCHS = ['kr-office-m', 'kr-office-f', 'kr-youth-m', 'kr-youth-f', 'kr-worker', 'kr-senior-m', 'kr-senior-f', 'kr-child-boy', 'kr-child-girl'], AGES = { office: [26, 58], youth: [14, 34], worker: [32, 60], senior: [65, 82], child: [7, 12] };
const street = when => ARCHS.flatMap(arch => Array.from({ length: 400 }, (_, i) => { const job = arch.split('-')[1], [a, b] = AGES[job], age = a + i % (b - a + 1), uuid = `sock-${arch}-${i}`; return { arch, job, look: lookFrom(citizenAvatar({ uuid, age }, arch), { id: uuid, age, job, ...when }) }; }));
const lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2], winter = street({ season: 'w' });
{
  const men = winter.filter(p => p.arch === 'kr-office-m'), dressy = men.filter(p => /derby|loafers/.test(p.look.shoes.name)), loafers = men.filter(p => p.look.shoes.name === 'loafers');
  ok(loafers.length > 20 && loafers.length < men.length * .3, `office men in loafers again in winter: ${loafers.length} of ${men.length}`);
  ok(dressy.every(p => lum(p.look.shoes.sock) < .06), 'with leather shoes an office man wears dark socks');
  const young = winter.filter(p => p.job === 'youth' && !p.look.wear.some(w => w.name === 'leggings')), white = young.filter(p => lum(p.look.shoes.sock) > .7).length / young.length;
  ok(white > .15 && white < .45, `white socks on ${(white * 100).toFixed(0)}% of the young (an estimate)`);
  ok(street({ season: 's', temp: 28 }).every(p => !p.look.shoes.sock), 'summer is as it was: no sock is drawn');
}
// ---- spring and autumn: no bare ankle in March, loafers on bare feet in May (wardrobe.js COOL_FEET, WARM_FEET, BARE_MOST: estimates)
{
  const OPEN = /^(loafers|flats|pumps|mary-janes|slip-ons)$/, march = street({ season: 'm', temp: monthTemp(3) }), april = street({ season: 'm', temp: monthTemp(4) }), may = street({ season: 'm', temp: monthTemp(5) }), pct = x => (x * 100).toFixed(0) + '%';
  const open = l => l.filter(p => OPEN.test(p.look.shoes.name)), bare = l => open(l).filter(p => !p.look.shoes.sock).length / open(l).length, short = l => l.filter(p => p.look.wear.some(w => /^skirt-(?!long)|^dress-shirt/.test(w.name))), tights = l => short(l).filter(p => p.look.wear.some(w => w.name === 'leggings')).length / short(l).length;
  ok(monthTemp(3) < 9 && monthTemp(5) > 17 && monthTemp(1) < 0 && monthTemp(8) > 25 && monthTemp(12) === monthTemp(0) && monthTemp(13) === monthTemp(1), `a usual March day in Seoul has ${monthTemp(3)} degrees, a May day ${monthTemp(5)}`);
  ok(march.every(p => p.look.shoes.sock) && open(march).length > 100, `March: every one of ${march.length} wears socks, the ${open(march).length} in loafers, flats and pumps too`);
  ok(short(march).length > 60 && tights(march) === 1 && march.every(p => !p.look.wear.some(w => w.name === 'leggings') || p.look.shoes.sock.every((x, i) => Math.abs(x - [.012, .012, .015][i]) < .02)), `and tights under every skirt above the calf (${short(march).length}), whose foot is the sock`);
  ok(bare(may) > .45 && bare(may) < .85 && bare(april) > .1 && bare(april) < bare(may) - .15, `open shoes on bare feet: ${pct(bare(april))} in April, ${pct(bare(may))} in May`);
  ok(may.filter(p => !OPEN.test(p.look.shoes.name)).every(p => p.look.shoes.sock), 'sneakers, boots and laced shoes keep their socks');
  ok(tights(may) < .2 && tights(april) > tights(may) + .2 && tights(april) < 1, `tights under a short skirt: ${pct(tights(april))} in April, ${pct(tights(may))} in May`);
  const women = l => open(l).filter(p => p.arch.endsWith('-f')), men = l => open(l).filter(p => p.arch.endsWith('-m')), share = l => l.filter(p => !p.look.shoes.sock).length / l.length;
  ok(share(women(may)) > share(men(may)), `more women (${pct(share(women(may)))}) than men (${pct(share(men(may)))}) go without a visible sock`);
  ok(street({ season: 'm', temp: 22 }).every(p => OPEN.test(p.look.shoes.name) || p.look.shoes.sock) && street({ season: 'm', temp: 3 }).every(p => p.look.shoes.sock), 'a warm October day and a cold one follow the same rule');
  ok(/temp: Number\.isFinite\(t\) \? t : s === 'm' \? monthTemp\(/.test(fs.readFileSync('public/people/stage.js', 'utf8')), 'without live weather the street dresses for the usual temperature of the month');
}

// ---- on the bodies as they are drawn
const packs = process.env.PEOPLE_PACKS || (fs.existsSync('public/people-packs/skirt-long-f.kpl') ? 'public/people-packs' : '');
if (packs) {
  const [{ createParts }, { createStore, createShelf }, { openMotion }, { MeshoptSimplifier }, { faceFor }] = await Promise.all([import('../public/people/parts.js'), import('../public/people/pack.js'), import('../public/avatar/motion-clips.js'), import('../public/lib/meshopt_simplifier.js'), import('../public/people/faces.js')]);
  await MeshoptSimplifier.ready; const read = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  const shelf = await createShelf(packs + '/', async f => JSON.parse(fs.readFileSync(f))).ready, pack = createStore(packs + '/', async f => read(f.replace(/\?.*/, '')), { shelf }), flat = { data: new Uint8ClampedArray(4).fill(200), width: 1, height: 1 };
  const P = createParts({ base: packs + '/', pack, simplifier: MeshoptSimplifier, pixels: async () => flat, bank: openMotion(read('public/avatar-assets/motion.bin')) }); await P.start();
  const person = (sex, wear, shoes, sock) => ({ sex, ...faceFor(3, { sex, age: 34 }), hair: { style: sex === 'f' ? 'long' : 'crop', colour: 0x120d0b }, wear: wear.map(name => ({ name, tint: [.05, .05, .06] })), shoes: { name: shoes, tint: [.03, .03, .03], ...(sock && { sock }) } });
  const tris = h => Object.values(h.kinds).reduce((a, k) => a + k.index.length / 3, 0), skinOf = h => h.slots.find(s => s.kind === 'skin'), DARK = [.012, .012, .015];
  // an office man in loafers: the ankle between shoe and hem is skin triangles, all of them under the sock's top
  {
    const bare = await P.harvest(person('m', ['slacks', 'shirt', 'coat'], 'loafers')), on = await P.harvest(person('m', ['slacks', 'shirt', 'coat'], 'loafers', DARK)), s = sockOf(skinOf(on).uSock), m = on.kinds.skin, foot = on.bones.find(b => b.name === 'Foot.L').bindP[1];
    let low = 0, over = 0; for (let i = 0; i < m.index.length; i += 3) { const y = Math.max(...[0, 1, 2].map(k => m.position[m.index[i + k] * 3 + 1])); if (y < .55) { low++; if (y > s.top) over++; } }
    ok(!skinOf(bare).uSock && Math.abs(s.top - foot - SOCK) < .006 && s.colour.every((x, i) => Math.abs(x - DARK[i]) < .004), `his sock reaches ${(s.top * 100).toFixed(0)} cm above the sole, ${(SOCK * 100).toFixed(0)} cm above the ankle joint`);
    ok(low > 50 && over === 0, `${low} skin triangles show between loafer and hem, none of them above the sock`);
    ok(tris(on) === tris(bare) && Object.keys(on.kinds).join() === Object.keys(bare.kinds).join() && on.slots.length === bare.slots.length, `socks cost no triangle, no piece and no settings row (${tris(on)} triangles either way)`);
    // from afar the colour of every point is baked: the ankle is sock there too
    const far0 = (await P.far(bare, 'm')).mesh, far1 = (await P.far(on, 'm')).mesh; let changed = 0, high = 0, darkest = 255;
    for (let i = 0; i < far1.color.length / 4; i++) if ([0, 1, 2].some(k => far0.color[i * 4 + k] !== far1.color[i * 4 + k])) { changed++; if (far1.position[i * 3 + 1] > .4) high++; darkest = Math.min(darkest, far1.color[i * 4]); }
    ok(far0.color.length === far1.color.length && changed > 0 && high === 0 && darkest < 70, `the far shape: ${changed} points at the ankle turn dark, nothing above changes`);
  }
  // tights under a long skirt: the foot and what shows below the hem is dyed skin, the leggings that nobody saw are gone
  {
    const wear = ['leggings', 'skirt-long', 'sweater', 'coat'], was = await P.harvest(person('f', wear, 'loafers')), now = await P.harvest(person('f', wear, 'loafers', DARK)), s = sockOf(skinOf(now).uSock), knee = now.bones.find(b => b.name === 'LowerLeg.L').bindP[1];
    const maps = h => h.slots.filter(x => x.kind === 'cloth').map(x => x.map.replace(/-f-c$/, '')), saved = tris(was) - tris(now);
    ok(maps(was).filter(n => n === 'leggings').length === 1 && maps(now).filter(n => n === 'leggings').length === 1 && now.slots.length === was.slots.length, 'one legwear piece either way: whole tights before, safety shorts now');
    ok(saved > 3000, `a woman in a long skirt is ${saved} triangles lighter up close (${tris(was)} to ${tris(now)})`);
    ok(s.top > knee + .03 && s.top <= .63 && s.colour.every((x, i) => Math.abs(x - DARK[i]) < .004), `the dye reaches ${(s.top * 100).toFixed(0)} cm, above the knee joint at ${(knee * 100).toFixed(0)} cm`);
    const m = now.kinds.skin; let shown = 0; for (let i = 0; i < m.index.length; i += 3) { const y = Math.max(...[0, 1, 2].map(k => m.position[m.index[i + k] * 3 + 1])); if (y < s.top) shown++; }
    ok(shown > 500, `${shown} skin triangles carry the tights from the foot to above the knee`);
    // a skirt to the knee keeps its tights as cloth
    const knees = [await pack('leggings-f'), await pack('skirt-knee-f')], longs = [await pack('leggings-f'), await pack('skirt-long-f')];
    ok(dyedTights(knees, DARK) === 0 && dyedTights(longs, DARK) > .45 && dyedTights(longs, null) === 0 && dyedTights([longs[1]], DARK) === 0, 'only a long skirt, only over tights, only with a sock colour');
    const short = await P.harvest(person('f', ['leggings', 'skirt-knee', 'sweater'], 'pumps', DARK)), t = sockOf(skinOf(short).uSock);
    ok(maps(short).includes('leggings') && t.top < .26, `under a knee skirt the tights stay cloth and only the foot is dyed, to ${(t.top * 100).toFixed(0)} cm`);
  }
} else console.log('[SKIP] no people packs here: the checks on drawn bodies need public/people-packs');

console.log(bad ? `\n${bad} check(s) failed` : '\nsocks: all checks passed');
process.exit(bad ? 1 : 0);
