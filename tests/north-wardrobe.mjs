// Fit against the same nine indexed citizen files used by the street renderer.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { create } from '../public/npc/npc-geo.js';
import { sleeveShare, walkStyleShader } from '../public/npc/walk-style.js';
import { castLooks } from '../public/people/walkers.js';
import { wardrobe, tailor, fabric, dressWalker } from '../public/npc/north-wardrobe.js';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const base = 'models/citizens/';
const ids = JSON.parse(read(base+'manifest.json')).archetypes.map(a => a.id);
const usable = ids.map((_,i) => i);
const py = wardrobe(true, sleeveShare(21)), province = wardrobe(false, sleeveShare(21));
assert.equal(wardrobe(true, sleeveShare(undefined, 12)), wardrobe(true, sleeveShare(-3)));
assert.equal(wardrobe(false, sleeveShare(undefined, 8)), wardrobe(false, sleeveShare(27)));
const seen = new Set();
let workers = 0, regional = 0;
for (let i = 0; i < 1024; i++) {
  const cityId = ids[py.pick(ids, usable, i, i % 7 === 0, false, 13)];
  seen.add(cityId);
  workers += cityId === 'kr-worker';
  regional += ids[province.pick(ids, usable, i, i % 7 === 0, false, 13)] === 'kr-worker';
  assert.ok(!ids[py.pick(ids, usable, i, false, true, 13)].includes('child'));
  assert.ok(!ids[py.pick(ids, usable, i, false, false, 18)].includes('child'));
  assert.ok([1,3].includes(py.pick(ids, [1,3], i, false, false, 13)));
  const look = py.look(cityId,i);
  assert.deepEqual(look, py.look(cityId,i));
  assert.ok([look.hs, look.wf, look.c, ...look.lk].every(Number.isFinite));
}
assert.deepEqual(seen, new Set(ids));
assert.ok(regional > workers);
const top = (capital, t) => wardrobe(capital, sleeveShare(t)).look('kr-office-f', 232).c;
assert.notEqual(top(true, -3), top(true, 26));
assert.notDeepEqual(py.look('kr-office-m',3), province.look('kr-office-m',3));

for(const id of ['kr-child-boy','kr-child-girl']){
  const palette=t=>new Set(Array.from({length:128},(_,i)=>wardrobe(true,sleeveShare(t)).look(id,i).c));
  const cold=palette(-3);
  assert.ok(cold.size>4);
  assert.deepEqual(cold,palette(7.9));
  assert.ok([...palette(8),...palette(25)].every(c=>!cold.has(c)));
}

const gx = create(T), loader = new GLTFLoader();
const bodies = await Promise.all(ids.map(async id => {
  const {scene} = await loader.parseAsync(Uint8Array.from(read(base+id+'.glb')).buffer, '');
  const g = scene.getObjectByName(id).geometry, c = g.attributes.color;
  const rgb = new T.BufferAttribute(new Float32Array(c.count * 3), 3);
  for (let i = 0; i < c.count; ++i) rgb.setXYZ(i, c.getX(i), c.getY(i), c.getZ(i));
  g.setAttribute('color', rgb);
  return gx.eyes(g);
}));
const src = gx.merge(bodies), copy = src.clone(), g = tailor(T, src, ids);
const nv = src.attributes.position.count, {position, normal, uv, aKd, aCls} = g.attributes;
assert.notEqual(g, src);
assert.deepEqual(src.index.array, copy.index.array);
for (const [name, attr] of Object.entries(g.attributes)) {
  assert.deepEqual(src.attributes[name].array, copy.attributes[name].array, 'preserve KR '+name);
  assert.ok(attr.count === position.count && attr.array.every(Number.isFinite), name);
}
assert.ok(g.index.count > src.index.count && g.index.count < src.index.count*1.06);
const additions = ids.map(() => new Set());
const seams = new Map();
let joined = 0;
for (let i = nv; i < position.count; ++i) {
  const bone = uv.getX(i), w = uv.getY(i);
  assert.ok(Number.isInteger(bone) && (bone >> 8) < 20 && (bone & 255) < 20);
  assert.ok(w >= .5 && w <= 1);
  assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(normal, i).length()-1)<1e-5);
  additions[aKd.getX(i)].add(aCls.getX(i));
  // A padded seam cannot separate as its two triangles move outward.
  if (aCls.getX(i) === 10 || aCls.getX(i) === 11) {
    const key = [aKd.getX(i), position.getX(i), position.getY(i), position.getZ(i)].join('/');
    const vector = [normal.getX(i), normal.getY(i), normal.getZ(i), bone, w];
    if (seams.has(key)) {
      assert.deepEqual(vector, seams.get(key));
      joined++;
    } else seams.set(key, vector);
  }
}
assert.ok(joined > 50);
assert.ok(additions.every(s => s.has(10)));
// A paired ring wraps the two thighs. The upper two rings stay at the
// hips. Both legs must be available before the shader's weight blend.
const trim = ids.map(() => 0);
let shell=0, waist=0;
for(let i=nv;i<position.count;++i) {
  if(aCls.getX(i)===7) {
    assert.equal(uv.getX(i),5*256+5);
    assert.equal(uv.getY(i),1);
    ++trim[aKd.getX(i)];
  }
  if(aCls.getX(i)!==13)continue;
  assert.equal(ids[aKd.getX(i)],'kr-office-f');
  if(position.getY(i)>.9){
    assert.equal(uv.getX(i),0);
    waist++;
  }else{
    assert.equal(uv.getX(i),(14<<8)|17);
    assert.equal(uv.getY(i),.5);
    const start=i*3;
    const x=g.attributes.color.array[start+1]-.5, z=g.attributes.color.array[start+2]-.5;
    assert.ok(x!==0 && Math.hypot(x,z)<.115);
    shell++;
  }
}
assert.ok(shell && waist);
assert.ok(trim.every(n=>n>0));
assert.ok(additions[ids.indexOf('kr-senior-m')].has(12));
assert.ok(additions[ids.indexOf('kr-office-f')].has(13));
// Cold-weather caps use the head joint. In the bind-pose shadow their
// contracted vertices must fit inside the head, even in summer.
const cap = ids.map(()=>new T.Box3());
const anchor = new T.Vector3(-.02,1.1,0);
for(let i=nv;i<position.count;i++)if(aCls.getX(i)===15){
  assert.equal(uv.getX(i),5*256+5);
  assert.equal(uv.getY(i),1);
  const p=new T.Vector3().fromBufferAttribute(position,i);
  assert.ok(p.distanceTo(anchor)<.046);
  cap[aKd.getX(i)].expandByPoint(p.sub(anchor).multiplyScalar(4).add(anchor));
}
for(const [i,id] of ids.entries()){
  assert.equal(cap[i].isEmpty(),!id.startsWith('kr-child'));
  if(!cap[i].isEmpty()){
    assert.ok(cap[i].min.y>1.03 && cap[i].max.y>1.22 && cap[i].max.y<1.28);
    assert.ok(cap[i].min.x<-.11 && cap[i].max.x>.07);
  }
}
// A split vertex can have its own colour but must keep the padded
// jacket's displacement, joint weights and normal. Check both sleeves.
const panels = new Map();
for(const i of new Set(g.index.array)){
  const key=[aKd.getX(i),position.getX(i),position.getY(i),position.getZ(i)].join('/');
  const a=panels.get(key)||[];
  a.push(i);
  panels.set(key,a);
}
const padded=i=>{
  const cl=aCls.getX(i),bone=uv.getX(i)>>8;
  return cl===3 && bone!==9 && bone!==13 || cl===10 || cl===11 || cl>=16;
};
let hems=0, splits=0;
for(const row of panels.values()){
  if(row.length<2)continue;
  const i=row.find(j=>aCls.getX(j)===3);
  if(i===undefined)continue;
  for(const j of row){
    if(i===j)continue;
    assert.equal(padded(j),padded(i));
    assert.equal(uv.getX(j),uv.getX(i));
    assert.equal(uv.getY(j),uv.getY(i));
    assert.deepEqual(new T.Vector3().fromBufferAttribute(normal,j),new T.Vector3().fromBufferAttribute(normal,i));
    if(aCls.getX(j)>=16){
      assert.equal(aCls.getX(j)-16,src.attributes.aCls.getX(j));
      splits++;
    }
    if(!padded(i) && aCls.getX(j)===1)hems++;
  }
}
assert.equal(hems,20);
assert.equal(splits,140);
// The wrist is shared with a bare hand. Skin triangles may continue
// toward the fingers. Neither office cuff may have gaps up the forearm.
const covered=[0,0];
for (let off=0;off<g.index.count;off+=3) {
  const tri=g.index.array.subarray(off,off+3);
  if(ids[aKd.getX(tri[0])]!=='kr-office-f')continue;
  for (const arm of [8,12]) {
    if(!tri.some(i=>(uv.getX(i)>>8)===arm) ||
        !tri.some(i=>uv.getX(i)===((arm+1)<<8|arm)))continue;
    for(const i of tri) {
      assert.equal(aCls.getX(i),(uv.getX(i)>>8)===arm?10:0);
      assert.equal(new T.Color().fromBufferAttribute(g.attributes.color,i).getHex(),0xf4efe8);
    }
    if(tri[0]>=nv)covered[arm===8?0:1]++;
  }
}
assert.deepEqual(covered,[9,3]);
let last = -1;
for (let i = 0; i < g.index.count; ++i) {
  const v = g.index.getX(i), k = aKd.getX(v);
  assert.ok(k === last || (i%3 === 0 && k === last+1), 'one contiguous draw range per body');
  last = k;
}
assert.equal(last, ids.length-1);
const partial = gx.merge(bodies.map((g,i) => i%2 ? null : g));
const sparse = tailor(T, partial, ids);
assert.ok(sparse.index.array.every(i => !(sparse.attributes.aKd.getX(i)%2)));
assert.equal(tailor(T, partial.deleteAttribute('aCls'), ids), partial);

// Realistic walkers borrow one body and keep its outfit as the view
// moves in. Colours are chosen when a walker is spawned, including
// whether the outermost visible layer is a light shirt or a dark coat.
const archs = ids.map(id => ({ id }));
for (const share of [1, .6]) for (const [season, t] of [['s', 29], ['m', 16], ['w', -6]]) {
  const air = { season, temp: t }, original = castLooks(archs, share, air);
  const cast = castLooks(archs, share, air, dressWalker);
  const identity = m => [m.arch, m.k, m.age, m.look.sex, m.look.face, m.look.hair, m.look.shape];
  assert.deepEqual(cast.map(identity), original.map(identity));
  assert.deepEqual(cast, castLooks(archs, share, air, dressWalker));
  assert.deepEqual(original, castLooks(archs, share, air), 'a return south must keep the original wardrobe');
  const city = wardrobe(true, sleeveShare(t)), coast = wardrobe(false, sleeveShare(t));
  for (const { arch, look, k, denim, blue } of cast) {
    assert.ok(!denim && !blue);
    assert.ok(look.wear.some(w => w.name === look.dye.top));
    assert.ok(look.wear.some(w => w.name === look.dye.bottom));
    assert.ok(!look.props.some(p => p.name === 'tie'));
    const names = look.wear.map(w => w.name);
    const pupil = arch.startsWith('kr-child');
    assert.equal(look.props.some(p => p.name === 'neckerchief'), pupil && season !== 'w');
    if (pupil) {
      assert.ok(names.some(n => n === 'shirt' || n === 'shirt-short'));
      assert.ok(names.includes('skirt-school') || names.includes('slacks'));
      const bag = look.props.find(p => p.name === 'backpack');
      if (bag) assert.ok(bag.narrow && bag.colour !== '#f4c422');
    }
    if (season === 'w') assert.ok(names.some(n => /^(puffer|coat|jacket-work)/.test(n)));
    if (names.includes('blazer')) assert.ok(names.some(n => /shirt|blouse/.test(n)));
    for (const item of [...look.wear, look.shoes]) {
      assert.ok(item.tint.length === 3 && item.tint.every(Number.isFinite));
      assert.ok(existsSync(new URL('../public/people-packs/' + item.name + '-' + look.sex + '.kpl', import.meta.url)), item.name);
    }
    for (const place of [city, coast]) {
      const { c, lk } = place.look(arch, k, look.dye.top);
      assert.equal(lk[2], place.look(arch, k).lk[2]);
      if (pupil && season === 's') assert.ok((c >>> 16) > 190 && (c & 255) > 190);
    }
  }
  const workers = cast.filter(m => m.arch === 'kr-worker');
  assert.ok(workers.some(m => m.look.wear.every(w => !w.name.startsWith('work-vest'))));
  if (season === 'm') {
    assert.ok(workers.some(m => m.look.dye.top === 'jacket-work'));
    assert.notEqual(city.look('kr-office-m', 1, 'blazer').c, coast.look('kr-office-m', 1, 'blazer').c);
  }
}

// Verify that shader substitutions still match the production colour hook.
const templates = JSON.parse(read('data/npc/templates.json'));
let vertex=T.ShaderLib.standard.vertexShader;
for (const replacement of templates.ui.gl.slice(0,4)) vertex=vertex.replace(...replacement);
for (const animated of [false,true]) {
  const sh = { uniforms:{}, vertexShader:vertex };
  if (animated) walkStyleShader(sh, {}, ids.length);
  fabric(sh);
  assert.match(sh.vertexShader, /_k==13/);
  assert.ok(sh.vertexShader.includes('vec3 _hem;'));
  assert.ok(sh.vertexShader.includes('transformed=_hem;'));
  assert.ok(sh.vertexShader.includes('modelViewMatrix * instanceMatrix[3]'));
  assert.ok(sh.vertexShader.includes('mat3(instanceMatrix) * transformed'));
  assert.ok(!sh.vertexShader.includes('#include <project_vertex>'));
  assert.equal(sh.vertexShader.includes('uSlv>=1.'), animated);
  assert.equal(sh.vertexShader.includes('&&!_slv&&mod(abs(aLk.z),3.)'),animated);
  assert.equal(sh.vertexShader.includes('if(_k==8||_k==9){gl_Position='),!animated);
  assert.match(sh.vertexShader, /if\(_sewn\)_k-=16/);
  assert.equal(sh.vertexShader.includes('if(_sewn||'),animated);
  assert.equal(sh.vertexShader.includes('_b0==10&&_b1==11||'),animated);
  assert.equal(sh.vertexShader.includes('_k==15&&uSlv>=1.'),animated);
  assert.equal(sh.vertexShader.includes('_k==3&&_b0!=9&&_b0!=13'),animated);
  assert.equal(sh.vertexShader.includes('_k==11)transformed+=normal*uPad'), animated);
}
console.log('[PASS] KP anonymous street clothing', ids.length, 'bodies,', (g.index.count-src.index.count)/3, 'additional triangles');
