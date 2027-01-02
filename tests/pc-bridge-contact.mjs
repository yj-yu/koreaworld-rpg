// Direct PC ground must meet the same raised finish as the walking camera.
// Sample both carriageways, footways, banks and raised paths.
import assert from 'node:assert/strict';
import * as T from 'three';
import {bridgeFloor,heritageSites,placeHeritage} from '../src/landmarks/palace-detail.js';
import {PONDS,world,deck as deckY} from '../public/palaces/pond-plan.js';
import {connect,pavingHeight,avoidPalaceProps} from '../public/palaces/grounds.js';
import {landmarks} from '../tools/pc/world/landmarks.mjs';
import {fineHeight} from '../src/chunk-decode.js';
import {openGround} from '../tools/pc/world/ground.mjs';
import {bridgeSurfaceAt,HAN_BRIDGE_PROFILES,offsetAt} from '../src/han-geo.js';
import {deckHeightAt} from '../src/hanriver.js';

const ground=await openGround();
try {
  const b=HAN_BRIDGE_PROFILES[8], s=536;
  const point=l=>{
    const t=offsetAt(b.curve,s)+l;
    return [b.x1+b.ux*s-b.uz*t,b.z1+b.uz*s+b.ux*t];
  };
  await ground.load(...point(0));
  for (const side of [-1,1]) {
    for (const [l,rise] of [[7.6,0],[20.3,.14],[22.3,.152]]) {
      const [x,z]=point(side*l);
      assert.ok(ground.ready(x,z));
      const road=bridgeSurfaceAt(x,z,0);
      assert.ok(Number.isFinite(road));
      const deck=deckHeightAt(x,z,road,1.2);
      assert.ok(Math.abs(deck-road-rise)<1e-5);
      const pc=ground.surfaceAt(x,z,road,1.2);
      assert.ok(Math.abs(pc-deck)<1e-5,`Mapo ${side*l} m, PC ${pc}, web ${deck}`);
      assert.ok(ground.surfaceAt(x,z,0,1.2)<road-5,'Do not pull boats onto the deck');
    }
  }
  assert.ok(ground.surfaceAt(...point(0),0,1.2)<4,'Centre slot stays open');

  // Mapo's footways sit above the ground. Elsewhere the path itself
  // follows the metre survey. Check fractional samples on the riverbank,
  // the slope east of the centre and the top of Naksan's south steps.
  // The new entrance paving crosses the original sample at 2566. Keep that
  // contact and a bare point on the same landing, 1.5 m to its west.
  for (const [x,z,paved] of [[-3711.75,4774.11],[3743,2533.61],[2564.5,-1505.5],[2566,-1505.5,true]]) {
    await ground.load(x,z);
    const tile=ground.tiles.get(Math.floor(x/1000)+','+Math.floor(z/1000));
    const y=fineHeight(tile,x,z);
    assert.ok(Number.isFinite(y),'the route must hit a surveyed patch');
    assert.ok(Math.abs(ground.heightAt(x,z)-y)<.001,'detailed terrain at '+[x,z]);
    const top=paved ? ground.collider.roadAt(x,z,y+.9,y) : y;
    if(paved) assert.ok(Math.abs(top-y-.05934)<.001,'Naksan entrance paving');
    assert.ok(Math.abs(ground.surfaceAt(x,z,y,.9)-top)<.001,'walking surface at '+[x,z]);
    assert.ok(Math.abs(ground.collider.surfaceAt(x,z,y,.9)-top)<.001,'citizen at '+[x,z]);
  }

  // Direct mode has no visual palace scene. Compare it with the actual
  // rendered matrices, including the slopes of both outer walks and the
  // clearance cut-off below the deck. Dropping a tile must drop its query.
  const row=landmarks.find(r=>r.id==='palace-deoksugung');
  const spec=heritageSites[row.id].find(([key])=>key==='deoksu-bridge');
  const base=new T.Group(),bridge=placeHeritage(T,new T.Group(),spec);
  base.position.set(row.x,row.y+row.yOff,row.z);
  base.rotation.y=row.ry;
  base.add(bridge);
  await ground.load(row.x,row.z);
  connect(T,bridge,spec[0],ground.heightAt);
  const local=new T.Vector3(),at=(x,z)=>bridge.localToWorld(new T.Vector3(x,0,z));
  function compareDeck() {
    for (const u of [-12.42,-8.97,-5,-3.501,-3,0,1.7,3.6,6.83,11,12.4]) {
      for (const v of [-2.65,-1.8,-1.7,0,1.31,2.19,3]) {
        const {x,z}=at(u,v);
        const y=Math.max(bridgeFloor(bridge,local,x,z,Infinity),pavingHeight(x,z,Infinity));
        const bed=ground.heightAt(x,z);
        assert.ok(y>bed,`burying the walkway at ${u},${v}`);
        for (const surface of [ground,ground.collider]) {
          assert.ok(Math.abs(surface.surfaceAt(x,z,y,.9)-y)<1e-6,'direct contact at '+[u,v]);
          assert.ok(surface.surfaceAt(x,z,y-1,.9)<y-.001,'clearance under deck');
        }
      }
    }
    for (const [u,v] of [[0,3.04],[-19.61,0],[19.61,2]]) {
      const {x,z}=at(u,v);
      assert.equal(bridgeFloor(bridge,local,x,z,Infinity),-Infinity);
      assert.equal(ground.surfaceAt(x,z),ground.heightAt(x,z));
    }
  }
  compareDeck();
  // Step off the last joint onto the adjoining paving in both directions.
  const rim=at(14,0),marker=at(3.5,4.225);
  marker.y=ground.heightAt(marker.x,marker.z);
  const obstacle=marker.clone();
  avoidPalaceProps(obstacle);
  assert.ok(marker.distanceTo(obstacle)>.3,'guard the channel');
  assert.ok(Number.isFinite(pavingHeight(rim.x,rim.z,Infinity)));
  for (const sign of [-1,1]) for (const lane of [-2.4,0,2.4]) {
    let prev;
    for (let i=120;i<=200;++i) {
      const p=at(sign*i*.1,lane),h=ground.surfaceAt(p.x,p.z);
      if (prev!=null) assert.ok(Math.abs(prev-h)<.035,'approach joint at '+[i,sign,lane]);
      prev=h;
    }
  }
  const {x,z}=at(0,0),deck=ground.surfaceAt(x,z);
  await ground.load(...point(0));
  assert.ok(!ground.ready(x,z));
  assert.equal(pavingHeight(rim.x,rim.z,Infinity),-Infinity);
  const away=marker.clone();
  avoidPalaceProps(away);
  assert.ok(away.equals(marker),'discard channel obstacles on departure');
  assert.ok(Math.abs(ground.collider.surfaceAt(x,z)-deck)>.001,'unloaded deck');
  await ground.load(x,z);
  compareDeck();

  // Okcheongyo and the palace backdrop have two different anchors.
  // Sample each slope with the live height of the Honghwamun frame.
  const gate=landmarks.find(r=>r.id==='changgyeonggung');
  await ground.load(gate.x,gate.z);
  const cy=ground.heightAt(gate.x,gate.z);
  for (const [v,offset] of [[28,-.715],[39,-1.78],[51.5,-3.44]]) {
    const x=gate.x+Math.sin(gate.ry)*v,z=gate.z+Math.cos(gate.ry)*v,y=cy+offset;
    assert.ok(Math.abs(ground.surfaceAt(x,z,y,1.2)-Math.max(ground.heightAt(x,z),y,pavingHeight(x,z,y+1.2)))<.001,
      'Okcheongyo approach at '+v);
  }

  // Compare the crowns and half spans against the source slopes. The
  // stone crossings have two planes each, the wood arch has twelve.
  for (const p of PONDS.filter(p=>p.bridges.length)) {
    await ground.load(p.x,p.z);
    for (const b of p.bridges) {
      const n=b.stone ? 2 : 12;
      const [ax,az]=world(p,b.a),[bx,bz]=world(p,b.b);
      for (let i=0;i<n;++i) {
        const t=(i+.5)/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t;
        const y=(deckY(p,b,i/n)+deckY(p,b,(i+1)/n))/2;
        for (const surface of [ground,ground.collider]) {
          assert.ok(Math.abs(surface.surfaceAt(x,z,y,1.2)-y)<1e-5,p.id+' span '+i);
          assert.ok(surface.surfaceAt(x,z,y-1.4,1.2)<y-.1,'below '+p.id);
        }
      }
    }
    const [ix,iz]=world(p,[0,0]);
    assert.ok(Math.abs(ground.surfaceAt(ix,iz)-p.islands[0].top)<1e-5,p.id+' island');
  }
} finally {
  ground.close();
}
console.log('PC contact matches Mapo, the palace bridges, islands and surveyed paths');
