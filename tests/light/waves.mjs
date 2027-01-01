import test from 'node:test';
import assert from 'node:assert/strict';
import { experiment } from '../../public/journey/light/waves/model.js';
import {
  combine, phasor, sample, energy, tau, diffraction, envelope, sinc, transmission,
  ray, through, detectors, coordinates, fitsPattern, pattern, percent
} from '../../public/journey/light/waves/physics.js';
import { fresh, replay, restoreLog, update } from '../../public/journey/light/color/journal.js';

const near=(value,expected)=>assert.ok(Math.abs(value-expected)<1e-9,value+' vs '+expected);

for(let mode=0;mode<3;mode++) {
  test(['field','slits','polarizers'][mode]+' have legal guides from all opening settings and neighbour states',()=>{
    for(let level=0;level<8;level++) {
      const game=experiment(mode,level);
      const start=game.stage.initial;
      assert.ok(game.valid(start));
      assert.ok(!game.won(start));
      const route=game.solve(start);
      assert.ok(route.length>1 && route.length<=80);
      let log=fresh(game);
      for(const key of route) {
        log=restoreLog(game,JSON.parse(JSON.stringify(log)));
        const prev=replay(game,log);
        assert.ok(!game.won(prev));
        log=update(game,log,key);
        assert.ok(game.valid(replay(game,log)));
        assert.deepEqual(replay(game,update(game,log,'undo')),prev);
      }
      assert.ok(game.won(replay(game,log)));
      assert.equal(restoreLog(game,log),null);
      for(const [i] of start.entries()) for(const sign of ['-','+']) {
        const state=game.move(start,i+sign);
        if(!state) continue;
        const path=game.solve(state);
        assert.ok(game.won(path.reduce(game.move,state)));
        assert.ok(path.length>=route.length-1);
      }
      for(const bad of [[],null,Array(start.length),[...start,0],['0',...start.slice(1)]]) assert.equal(game.valid(bad),false);
      for(const key of ['','00','5+',false,1,['1+'],'1-\n']) assert.equal(game.move(start,key),null);
    }
  });
}

test('invalid scene, illegal fixed changes and colliding slit widths are rejected',()=>{
  assert.throws(()=>experiment(0,-1),RangeError);
  assert.throws(()=>experiment(3,3),RangeError);
  const game=experiment(1,7);
  assert.equal(game.move(game.stage.initial,'0+'),null);
  assert.equal(game.move(game.stage.initial,'1-'),null);
  const first=experiment(1,0);
  assert.equal(first.move(first.stage.initial,'2+'),null);
  const log={...fresh(first),steps:['2+']};
  assert.equal(restoreLog(first,log),null);
});

test('component addition matches direct time samples and interference intensities',()=>{
  for(let p=0;p<8;p++) for(let q=0;q<8;q++) {
    const sum=combine([3,p,4,q]);
    near(energy(sum),25+24*Math.cos((p-q)*tau/8));
    for(let i=0;i<24;i++) {
      const t=tau*i/24;
      near(sample(sum,t),3*Math.sin(t+p*tau/8)+4*Math.sin(t+q*tau/8));
    }
  }
  near(energy(phasor(3,2)),9);
  near(energy(combine([2,0,2,4])),0);
});

test('slit geometry reproduces an independent complex sum and removable singularities',()=>{
  near(sinc(0),1);
  near(diffraction([1,4,4,6,0],0),1);
  near(diffraction([1,4,4,6,2],0),0);
  near(diffraction([2,5,1,6,0],.3),0);
  for(const step of [0,1,2,3]) for(const n of [1,2,3,4,5]) {
    const state=[2,5,n,6,step];
    for(const u of coordinates) {
      let x=0,y=0;
      for(let j=0;j<n;j++) {
        const phi=tau*j*(5*u/.6+step/4);
        x+=Math.cos(phi);
        y+=Math.sin(phi);
      }
      const value=diffraction(state,u);
      near(value,envelope(state,u)*(x*x+y*y)/(n*n));
      assert.ok(value>=0 && value<=1);
    }
  }
});

test('scaled slits are equivalent, a single changed sensor above tolerance fails',()=>{
  const a=[1,4,3,4,0],b=[2,8,3,8,0];
  const target=pattern(a);
  assert.equal(fitsPattern(b,target),true);
  target[72]-=.004;
  assert.equal(fitsPattern(a,target),true);
  target[72]-=.002;
  assert.equal(fitsPattern(a,target),false);
});

test('crossed sheets block light and a diagonal intermediate sheet gives one quarter',()=>{
  near(transmission(2,14),1);
  near(transmission(0,6),0);
  near(transmission(3,0),.5);
  near(through(ray(0,[0],6),[3]).at(-1).light,.25);
  assert.equal(percent(.24997),'25.0%');
  for(let i=0;i<12;i++) {
    const paths=detectors([ray(1,[0],0),ray(1,[0],6)],[i]);
    near(paths[0]+paths[1],transmission(1,i));
    const values=through(ray(2,[0,1,2],7),[i,4,9]);
    for(let j=1;j<values.length;j++) assert.ok(values[j].light<=values[j-1].light);
  }
});
