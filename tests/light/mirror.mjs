import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../../public/journey/light/mirror/boards.js';
import { reflect, scatter, trace, adjustOptics } from '../../public/journey/light/mirror/trace.js';
import { opticalPlan, patterns } from '../../public/journey/light/mirror/search.js';
import { bounce, direction, alignments, focus } from '../../public/journey/light/mirror/periscope.js';
import { experiment, replay, session } from '../../public/journey/light/mirror/session.js';
import { decode, encode, verify, edit, template, restoreStudio } from '../../public/journey/light/mirror/studio.js';

test('both slopes are reciprocal quarter turns; colour selection precedes bending', () => {
  for (let slope = 1; slope <= 2; slope++) for (let d = 0; d < 4; d++) {
    const out = reflect(d,slope);
    assert.equal(Math.abs(out-d) % 2,1);
    assert.equal(reflect(out,slope),d);
    assert.deepEqual(scatter('cyan',slope,d,1,8),[{ dir:d, power:8 }]);
    assert.deepEqual(scatter('cyan',slope,d,0,8),[{ dir:out, power:8 }]);
    assert.deepEqual(scatter('amber',slope,d,1,8),[{ dir:out, power:8 }]);
    assert.deepEqual(scatter('split',slope,d,0,8),[{ dir:d,power:4 },{ dir:out,power:4 }]);
  }
});

test('a star reading alone is insufficient when stamps arrive out of order', () => {
  const line = row => compile(0,0,{ rows:[row,'.'.repeat(54)],limit:1 });
  const bad = trace(line('>.2.1.*..'),[]);
  assert.deepEqual(bad.visits,[2,1]);
  assert.ok(bad.wrong && bad.checks[0] && !bad.complete);
  assert.ok(trace(line('>.1.2.*..'),[]).complete);
  assert.deepEqual(trace(line('>..#..*..'),[]).lost,[8,0]);
});

test('splitter feedback loses no energy to rounding or residual cutoff', () => {
  const board = compile(1,0,{rows:[
    '.........','..x...y..','.........','.........','.........','>.t...x..','.........'
  ]});
  const path = trace(board,board.start);
  assert.ok(path.residual[0] > 0);
  assert.equal(path.lost[0] + path.residual[0],8);
  assert.ok(path.segments.length < 500);
});

test('all paths in the duet conserve light per wavelength in every orientation', () => {
  for (let level = 0; level < 8; level++) {
    const board = experiment(1,level);
    for (let bits = 0; bits < 2**board.start.length; bits++) {
      const result = trace(board,board.start.map((_,i) => 1 + ((bits >> i) & 1)));
      for (const c of [0,1]) assert.equal(result.received.reduce((sum,p) => sum+p[c],0)
        + result.lost[c] + result.residual[c],result.source[c]);
    }
  }
});

test('minimising clicks removes an old mirror before placing another', () => {
  const board = compile(0,0,{limit:1,rows:['....*....','.........','.........','>...o....','.........','..x......','.........']});
  assert.equal(adjustOptics(board,board.start,0).error,'limit');
  const plan = opticalPlan(board,board.start,patterns(board));
  assert.deepEqual(plan,[1,1,0]);
  const values = plan.reduce((p,i) => adjustOptics(board,p,i).next,board.start);
  assert.ok(trace(board,values).complete);
});

test('finite mirror rejects backside intersections, misses and parallel lines', () => {
  const start = { x:0,y:0 };
  for (const [x,y,a] of [[-1,0,45],[1,40,90],[1,0,0]]) {
    assert.equal(bounce(start,direction(0),{x,y},a),null);
  }
  for (let a = 10; a < 170; a += 7) {
    const { point, ray } = bounce(start,direction(0),{x:25,y:0},a);
    assert.ok(Math.abs(point.x-25) < 1e-10);
    assert.ok(Math.abs(ray.x-direction(2*a).x) < 1e-10);
    assert.ok(Math.abs(ray.y-direction(2*a).y) < 1e-10);
  }
});

test('all scope alignment suggestions transmit the entire beam across every slit', () => {
  for (let level = 0; level < 8; level++) {
    const board = experiment(2,level);
    const solutions = alignments(board);
    assert.ok(solutions.length > 0);
    for (const candidate of solutions) {
      const result = focus(board,candidate);
      assert.equal(result.passed,3);
      assert.ok(result.rays.every(r => Math.abs(r.angle) < 1e-10));
    }
  }
});

for (let mode = 0; mode < 3; mode++) {
  test('every stage in mode ' + mode + ' solves after saving and reopening each move', () => {
    for (let level = 0; level < 8; level++) {
      let draft = null;
      const board = experiment(mode,level);
      const fresh = () => session(board,draft,data => { draft = structuredClone(data); });
      let game = fresh();
      assert.equal(game.result.complete,false);
      for (let i=1; i<=80; i++) {
        assert.ok(game.act(game.hint()).next);
        assert.equal(game.moves,i);
        if (game.result.complete) break;
        assert.ok(draft && JSON.stringify(draft).length < 16384);
        const restored = fresh();
        assert.equal(restored.readOnly,false);
        assert.deepEqual(restored.values,game.values);
        game = restored;
      }
      assert.ok(game.result.complete);
      assert.equal(draft,null);
      assert.equal(game.act(0).error,'finished');
      assert.equal(game.undo(),false);
      assert.equal(game.hint(),null);
    }
  });
}

test('replay rejects broken commands, oversized tails and solved drafts', () => {
  const board = experiment(0,0);
  let draft;
  const game = session(board,null,v => {draft=v;});
  game.act(game.hint());
  for (const patch of [{v:2},{ops:['0']},{ops:[100]},{ops:Array(97).fill(0),moves:97},
    {base:[1,0,0]},{ops:[...draft.ops,game.hint()],moves:2},{bogus:1}]) {
    const bad = {...draft,...patch};
    assert.equal(replay(board,bad),null);
    const protectedGame = session(board,bad,() => assert.fail('overwrote bad record'));
    assert.ok(protectedGame.readOnly);
    protectedGame.act(0);
    protectedGame.restart();
  }
  for (let i=0;i<150;i++) {
    game.act(0);
  }
  assert.ok(replay(board,draft));
  assert.equal(draft.ops.length,96);
  game.restart();
  assert.equal(draft,null);
});

test('studio encodes bounded unfinished drafts and tests playability independently', () => {
  const code = encode(template);
  assert.deepEqual(decode(code),template);
  assert.equal(verify(template).clicks,2);
  const empty = {cells:'.'.repeat(63),limit:1};
  assert.equal(verify(empty).error,'missing');
  const loaded = restoreStudio({v:1,current:encode(empty),undo:[code]});
  assert.deepEqual(loaded,{scene:empty,undo:[template]});
  assert.equal(restoreStudio({v:1,current:code,undo:Array(41).fill(code)}),null);
  for (const invalid of [null,5,{},code.repeat(100),code+'\n',code.slice(0,68)+'<','MP1-1-'+'5'.repeat(63)]) {
    assert.equal(decode(invalid),null);
  }
  assert.equal(edit(template,10,'x').error,'close');
  assert.equal(edit(template,63,'#').error,'invalid');
  const moved = edit(template,0,'v').scene;
  assert.equal(moved.cells[45],'.');
  assert.equal(moved.cells[0],'v');
  assert.equal(verify(edit(template,20,'.').scene).error,'order');
  assert.equal(verify(edit(template,46,'#').scene).error,'blocked');
  assert.deepEqual(verify({...template,limit:1}),{error:'short',need:2});
  const solved = edit(edit(template,11,'x').scene,47,'x').scene;
  assert.equal(verify(solved).error,'ready');
});
