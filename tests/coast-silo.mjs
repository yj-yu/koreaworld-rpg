import assert from 'node:assert/strict';
import * as THREE from '../src/props/scenery-kit.js';
import { Raycaster, Vector3 } from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { surfaces } from '../public/coast/assemble.js';
import { build, samples } from '../public/coast/silo.js';

const xz=(lat,lon)=>[(lon-126.978)*88237.38064104556,(37.5665-lat)*110950];
const [x,z]=xz(37.4764053,126.6079051), c=.935621696, s=.353004308;
const at=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
const points=samples({xz});
assert.ok(points.length<=24);

for(const ground of [()=>0,(X,Z)=>8.9-.012*(X-x)+.019*(Z-z)]){
  const readings=new Map(points.map(q=>[String(q),ground(...q)]));
  const height=(X,Z)=>readings.get(String([X,Z]));
  const {mesh,solids}=build({THREE,x,z,height});
  const g=mesh.geometry, y=mesh.position.y;
  assert.ok(mesh.isMesh && !mesh.children.length && mesh.material.vertexColors && !mesh.material.map);
  assert.equal(mesh.material.side,THREE.DoubleSide);
  assert.equal(mesh.material.roughness,.76);
  assert.ok(g.index.count/3 <= 1390 && solids.length<=40);
  assert.ok(g.attributes.position.array.every(Number.isFinite) && Number.isFinite(g.boundingSphere.radius));
  assert.ok(!g.attributes.uv && g.attributes.normal.normalized && g.attributes.color.normalized);
  const {walls,floors}=surfaces({x,z},solids);
  const coll=new ChunkCollider(), decks=coll.solids=createSolids(), deck=decks.add(floors);
  coll.addExtra(walls);
  decks.move(deck,x,0,z,0,1);
  mesh.updateMatrixWorld();
  const blocked=(u,v,h)=>{
    const [X,Z]=at(u,v);
    return !!coll.push({x:X,z:Z},.35,y+h);
  };
  // 세 동의 굴곡진 책등과 옥상에 실제로 닿고, 그 아래 청크 창고의 지붕에는 들어가지 않는다.
  for(const [a,b,n,h] of [[-92.1,-29.7,6,8],[-26.9,35.5,6,10.5],[49.2,92.1,4,9.5]]){
    for(let j=0;j<n;j++){
      const u=a+(j+.5)*(b-a)/n,[X,Z]=at(u,0);
      const down=new Raycaster(new Vector3(X,y+60,Z),new Vector3(0,-1,0));
      assert.ok(Math.abs(down.intersectObject(mesh)[0].distance-12)<.001);
      assert.equal(decks.top(X,Z,Infinity),y+48);
      for(const d of [-1,1]){
        const [U,V]=at(u,25*d);
        const ray=new Raycaster(new Vector3(U,y+34,V),new Vector3(-s*d,0,-c*d));
        assert.ok(Math.abs(ray.intersectObject(mesh)[0].distance-9.2)<.11);
      }
      assert.ok(blocked(u,0,.5) && blocked(u,0,h+.5) && blocked(u,15,32));
      assert.ok(!blocked(u,0,48.5));
    }
  }
  // 두 동 사이의 통로는 지상에서 열려 있고 이송 설비는 위로 지난다.
  for(const u of [-28.3,42.3]){
    for(let v=-26;v<=26;v+=.5)assert.ok(!blocked(u,v,ground(...at(u,v))-y+.5));
    assert.ok(!blocked(u,0,28));
    assert.equal(decks.top(...at(u,6.5),y+52),y+51.5);
  }
  decks.remove(deck);
  coll.removeExtra(walls);
  assert.ok(!blocked(0,0,20) && decks.top(x,z,Infinity)===-Infinity);
  g.dispose();mesh.material.dispose();
}
console.log('Incheon silo geometry, passages and rooftop decks passed');
