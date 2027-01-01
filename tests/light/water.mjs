import test from 'node:test';
import assert from 'node:assert/strict';
import { rad, snell, critical, turn, compass, dot } from '../../public/journey/light/water/optics.js';
import { tankPath, tank, railX } from '../../public/journey/light/water/tank.js';
import { guide, fibre, axis, outlet, entrance } from '../../public/journey/light/water/fibre.js';
import { cast, prismEdges, refractiveIndex, spectrum, prism } from '../../public/journey/light/water/prism.js';
import { challenge, measure, solutions, bestRoute, attempt, valid, recover } from '../../public/journey/light/water/engine.js';
import { fromDesign, validDesign, toCode, parseCode, testDesign, restoreDesign, seed, stencil, demo } from '../../public/journey/light/water/design.js';

const close = (a,b) => assert.ok(Math.abs(a-b)<1e-8, a+' vs '+b);

test('Snell refraction is reciprocal up to the critical boundary', () => {
  for (const n of [1.33,1.38,1.47,1.63]) {
    for (let i=-88;i<=88;i++) {
      const a = rad*i, b = snell(a,1,n);
      close(Math.sin(a),Math.sin(b)*n);
      close(snell(b,n,1),a);
    }
    const threshold = critical(n,1);
    close(snell(threshold,n,1),Math.PI/2);
    assert.equal(snell(threshold+1e-4,n,1),null);
    assert.equal(critical(1,n),null);
  }
});

test('general oblique normals conserve tangent momentum or reflect specularly', () => {
  for (let theta=0;theta<=330;theta+=30) for (let offset=-80;offset<=80;offset+=5) {
    const ray = compass((offset+theta)*rad);
    const normal = compass(theta*rad);
    const tangent = compass((theta+90)*rad);
    const result = turn(ray,normal,1.5,1);
    close(dot(result.direction,result.direction),1);
    if (!result.reflected) close(dot(ray,tangent)*1.5,dot(result.direction,tangent));
    else {
      close(dot(ray,tangent),dot(result.direction,tangent));
      close(dot(ray,normal),-dot(result.direction,normal));
    }
  }
});

test('parallel tank boundaries conserve n sin(theta); straight beams ignore seam depth', () => {
  for (const fluid of [0,1,2]) {
    const board = tank(7);
    const vertical = tankPath(board,[4,0,fluid]);
    assert.ok(vertical.path.every(p=>p.x===railX(4)));
    const diagonal = tankPath(board,[10,9,fluid]);
    close(Math.sin(diagonal.alpha),Math.sin(diagonal.gamma)*board.lower);
    assert.ok(diagonal.ghost > diagonal.path.at(-1).x);
  }
});

test('hoops must trigger in order even when the last pearl is centred', () => {
  const board = fromDesign([260,320,320,225,0,3]);
  const r = tankPath(board,[10,0,0]);
  assert.equal(r.hits[2].offset,0);
  assert.ok(r.hits[2].blocked);
  assert.ok(!r.complete);
  const side = tankPath(board,[20,12,0]);
  assert.ok(side.side);
  assert.equal(side.path.at(-1).x,640);
});

test('guide obeys unfolding geometry; no bounce occurs at zero angle', () => {
  const board = {...fibre(7), faults:[],clad:1.01};
  for (let angle=-16;angle<=16;angle++) {
    const ray = guide(board,[0,angle,2]);
    const vertical = (outlet-entrance)*Math.abs(Math.tan(ray.beta));
    assert.equal(ray.reflections.length,Math.floor((vertical+board.height/2)/board.height));
    assert.ok(Math.abs(ray.path.at(-1).y-axis) <= board.height/2);
    for (let i=1;i<ray.reflections.length;i++) {
      assert.equal(ray.reflections[i].side,-ray.reflections[i-1].side);
    }
  }
});

test('a scratch absorbs the ray, while high external index defeats total reflection', () => {
  const board = fibre(0);
  const hit = guide(board,[0,8,0]).reflections[0];
  const patched = {...board,faults:[[hit.side,hit.x,hit.x+20]]};
  assert.equal(guide(patched,[0,8,0]).reason,'scratch');
  assert.equal(guide({...board,clad:1.48},[0,8,0]).reason,'leak');
  const open = guide(fibre(1),fibre(1).start);
  assert.equal(open.reason,'leak');
  assert.ok(open.escape > open.strike);
});

test('prism face normals point away from centroid, and vertex hits require adjustment', () => {
  const edges = prismEdges(0);
  for (const edge of edges) {
    close(dot(edge.normal,edge.normal),1);
    assert.ok(dot(edge.normal,{ x:edge.start.x-278,y:edge.start.y-154 }) > 0);
  }
  assert.equal(cast(edges,{x:32,y:edges[0].start.y},1.55).reason,'vertex');
  assert.equal(cast(edges,{x:32,y:5},1.55).reason,'miss');
});

test('wavelength affects glass index, dock order reverses on an internally reflected path', () => {
  for (let material=0; material<3; material++) {
    assert.ok(refractiveIndex(material,1)>refractiveIndex(material,0));
  }
  const direct = spectrum(prism(5),[0,10,2]);
  assert.ok(direct.complete && direct.rays[0].y < direct.rays[1].y);
  const reflected = spectrum(prism(7),[13,8,2]);
  assert.ok(reflected.complete && reflected.rays[0].y > reflected.rays[1].y);
  assert.ok(reflected.rays.every(r=>r.events.filter(e=>e.reflected).length===1));
});

for (const mode of [0,1,2]) test('all stages in mode '+mode+' solve through real control changes and survive restore', () => {
  for (let level=0;level<8;level++) {
    const board = challenge(mode,level);
    assert.ok(valid(board,board.start) && !measure(board,board.start).complete);
    const choices = solutions(board);
    assert.ok(choices.length>0);
    for (const settings of choices) {
      assert.ok(valid(board,settings));
      assert.ok(measure(board,settings).complete);
    }
    let save = null;
    const store = data=>{save=structuredClone(data);};
    let game = attempt(board,null,store);
    const budget = bestRoute(board.start,choices).cost;
    assert.ok(budget > 0 && budget<=80);
    for (let i=budget;i>0;i--) {
      const next = bestRoute(game.values,choices);
      assert.equal(next.cost,i);
      assert.ok(game.set(next.index,next.value));
      if (i>1) {
        assert.ok(save && JSON.stringify(save).length<16384);
        game = attempt(board,save,store);
        assert.equal(game.protectedDraft,false);
      }
    }
    assert.ok(game.reading.complete);
    assert.equal(game.hint(),null);
    assert.equal(save,null);
    assert.ok(!game.undo() && !game.reset() && !game.set(0,2));
  }
});

test('history bounds protect snapshots, restore rejects impossible transitions and solved data',()=>{
  const board = challenge(0,0);
  let snapshot;
  const game = attempt(board,null,data=>{snapshot=data;});
  assert.equal(game.set(0,2),false);
  assert.equal(game.set(1,0),false);
  assert.equal(game.set(1,1.5),false);
  for (let i=0;i<120;i++) game.set(1,1+i%2);
  assert.equal(snapshot.history.length,81);
  assert.ok(recover(board,snapshot));
  const loaded = attempt(board,snapshot,()=>{});
  assert.ok(loaded.undo());
  assert.deepEqual(loaded.values,[6,1,0]);
  assert.ok(loaded.reset());
  assert.deepEqual(loaded.values,board.start);
  for (const patch of [{v:3},{moves:-1},{mode:1},{level:3},{history:[board.start,[6,6,0]]},
    {history:[board.start,[6,12,1]]},{history:Array(82).fill(board.start)},{history:[[6,NaN,0]]}]) {
    const bad = attempt(board,{...snapshot,...patch},()=>assert.fail('bad data overwritten'));
    assert.ok(bad.protectedDraft);
    bad.set(1,2);
    bad.reset();
  }
});

test('custom tank codes are canonical, bounded and validated before play',()=>{
  const code = toCode(seed);
  assert.deepEqual(parseCode(code),seed);
  for (const input of ['AQ2-0-0-320-210-0-4','AQ1-00-0-320-210-0-4',code+'\n','<svg>',code.repeat(10),{},null]) {
    assert.equal(parseCode(input),null);
  }
  assert.equal(validDesign([11,200,370,240,0,5]),false);
  assert.equal(testDesign([0,0,320,210,1,3]).error,'ready');
  assert.equal(testDesign([34,600,35,260,0,2]).error,'blocked');
  assert.ok(testDesign(seed).total>0);
  assert.equal(restoreDesign({v:1,states:Array(49).fill([seed,demo])}),null);
  assert.equal(restoreDesign({v:1,states:[[seed,[0,125,1]]]}),null);
  assert.deepEqual(restoreDesign({v:1,states:[[seed,demo]]}),[[seed,demo]]);
});

test('probe alignment preserves disabled sensors and creates playable paths',()=>{
  const draft = [0,327,367,254,0,4];
  for (const beam of [[3,10,2],[12,-5,1],[10,11,0]]) {
    const aligned = stencil(draft,beam);
    assert.equal(aligned[0],0);
    assert.ok(tankPath(fromDesign(aligned),beam).complete);
    assert.ok(testDesign(aligned).board);
  }
  assert.equal(stencil(seed,[20,12,0]),null);
});
