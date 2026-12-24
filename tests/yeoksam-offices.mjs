// Test the street shells on either side of the terrain seam together.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Raycaster,Vector3} from 'three';
import {landmarkMeshes} from './helpers/landmark-meshes.mjs';
import {parseTransitPoints,TRANSIT_KIND} from '../src/transit-points.js';
import {heightAt} from '../scripts/bake-props.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['posco-tower-yeoksam',{
    tile:'9_14',index:335,center:[4924.783,7442.833],address:[4925,7443],
    landing:[-17.46,-8.94,132.6],inward:[0,1],floors:27,detail:true,
  }],
  ['arc-place',{
    tile:'10_14',index:231,center:[5024.611,7406.315],address:[5025,7406],
    landing:[26.87,2.11,102.6],inward:[0,1],floors:24,detail:true,
  }],
]);
let standard=0;
for(const id of sites.keys()){
  const raw=readFileSync('public/models/heroes/'+id+'.glb');
  assert.ok(raw.length<=440000 && gzipSync(raw).length<194*1024);
  const doc=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)).toString());
  assert.equal(doc.nodes.length,2);

  // Sample just inside the shop coping and the upper screen. A first
  // hit alone would miss the second face flickering through the lid.
  const meshes=await landmarkMeshes({id,glb:'models/heroes/'+id+'.glb'});
  const probes=id==='posco-tower-yeoksam' ?
    [[3.52,9.16,10.75],[4.57,128.14,-6.34]] :
    [[1.50,8.29,-14.12],[27.18,100.94,-10.50]];
  for(const [x,y,z] of probes){
    const down=new Raycaster(new Vector3(x,y+.1,z),new Vector3(0,-1,0),.094,.106);
    assert.equal(down.intersectObjects(meshes).length,1,id+' coping at '+[x,y,z]);
  }

  for(const node of doc.nodes){
    const primitive=doc.meshes[node.mesh].primitives[0];
    standard+=(node.extras?.standardCount??doc.accessors[primitive.indices].count)/3;
  }
}
assert.ok(standard<=17000);
const labels=JSON.parse(readFileSync('public/data/tower-names.json'));
assert.ok(!labels.some(([x,z,,,,,,label])=>label==='포스코피엔에스타워'&&Math.hypot(x-4921.9,z-7440.3)<.2));

const stops=parseTransitPoints(readFileSync('public/data/seoul-transit-points.bin'));
await checkFittedTowers(sites,'4_7',({site,roof,ray,point,coll,close})=>{
  // The bus stop and bicycle stand near no. 134 also accept input.
  // Keep their interaction areas away from the lift approach.
  const [px,pz]=site.pin.slice(4);
  for(let i=0;i<stops.count;i++){
    if(stops.kinds[i]!==TRANSIT_KIND.BUS&&stops.kinds[i]!==TRANSIT_KIND.BIKE)continue;
    assert.ok(Math.hypot(px-stops.xs[i],pz-stops.zs[i])>11,stops.nameOf(i));
  }
  const posco=site.index===335;
  if(posco){
    // Check the glazing, the trim and the existing 50 cm top margin.
    const blades=site.signs.filter(it=>it[6]===5 && it[0][21]);
    assert.equal(blades.length,4);
    for(const [f,t,,,lo,hi,,,label] of blades){
      const shop=site.signs.find(it=>it[0]===f && it[6]===1 && it[8]===label);
      assert.ok(shop,label);
      close(t-shop[1]-shop[2],.5);
      close(f[19],.1);
      assert.ok(hi+.5<=f[5]+f[21] && f[5]+f[21]<point(0,0,9.16).y);
      const dir=new Vector3(-f[6],0,-f[7]);
      for(const y of [lo,hi,hi+.5]){
        const p=new Vector3(f[0]+f[8]*t,y,f[1]+f[9]*t).sub(dir);
        const depth=1-ray(p,dir).distanceTo(p);
        assert.ok(depth>.03 && depth<.12,label);
      }
    }
    roof(-7.1,-1.2,125.51);
    roof(-19.99,5.67,127.67);
    roof(4.27,-11.23,128.14);
  }else{
    roof(-25.14,1.19,101.13);
    roof(-31.37,.43,100.94);
    roof(.21,1.35,96.28);
    roof(8.64,6.88,98.65);
  }
  // Cast into the edge from the road. No. 142 bows towards the road,
  // while no. 134 has a straight edge above the outer columns.
  const [x,z]=posco?[-11.55,-18.06]:[-.52,-14.48];
  const inward=point(0,1).sub(point(0,0)).normalize();
  // Test the fittings from the pavement in both quality tiers. Use
  // local metres so rotation and terrain come from the installed site.
  const front=(u,y,z,tolerance=.013)=>{
    const p=point(u,-22,y);
    close(ray(p,inward).distanceTo(p),22+z,tolerance);
  };
  const deck=(u,v,h,skin)=>{
    roof(u,v,h);
    const p=point(u,v,h+1);
    close(ray(p,new Vector3(0,-1,0)).y,p.y-1+skin,.009);
  };
  if(posco){
    // The two partial shop bays end at the actual jambs of no. 134.
    for(const u of [-18.77,-4.37]){
      front(u,6.023,-18.397,.027);
      front(u,6.26,-18.044,.03);
    }
    // The roof cross-member follows the raked face of the tower.
    deck(.1,-11.143,128.14,.102);
  }else{
    // A continuous spandrel and white base around the middle joint.
    for(const u of [.252,.298]){
      front(u,36.367,-14.522);
      front(u,8.09,-15.45);
    }
    // Reveal and pane on the east core sit at different depths.
    front(21.573,25.91,-10.641,.008);
    front(22.04,25.91,-10.667,.008);
    deck(1.32,-13.42,96.28,.031);
  }
  // Shoot along the facade in the space behind the four plates. The
  // post and the back of the plate each need a continuous return.
  const across=point(0,0).sub(point(1,0)).normalize();
  if(posco){
    // Look across the fold, then down the sloping mullion from the roof.
    for(const [u,z,t] of [[9.255,-17.91,.085],[9.04,-18.524,.14]]){
      const p=point(u,z,67.335);
      close(ray(p,across).distanceTo(p),t,.015);
    }
    const cap=point(-4.69,-18.415,126.62);
    close(ray(cap,new Vector3(0,-1,0)).distanceTo(cap),1.128,.012);
  }else{
    // The jamb must meet the stone and the pane at different depths.
    for(const [d,t] of [[.063,.221],[.094,.260]]){
      const p=point(21.33,-10.56-d,25.91);
      close(ray(p,across.clone().negate()).distanceTo(p),t,.016);
    }
  }
  const bracket=(u,y,depths)=>{
    for(const d of depths){
      const p=point(x+u+.16,z-d,y);
      close(ray(p,across).distanceTo(p),.122,.009);
    }
  };
  const leaf=point(x,z-.309);
  const sill=heightAt(leaf.x,leaf.z)-leaf.y;
  bracket(posco?0:-4.2,sill+(posco?3.334:2.125),posco?[.396,.406]:[.335,.4]);
  for(const u of [-2.8,2.8])
    bracket(u,posco?7.555:6.94,[posco?.26:.335,.434]);

  const top=heightAt(px,pz)+4.27,soffit=top-(posco?.235:.326);
  for(const t of [-.75,0,.75]){
    const p=point(x+5.38*t,z-4.8).setY(top-.15);
    const d=posco?3.61:3.12+.79*(1-t*t);
    close(ray(p,inward).distanceTo(p),4.8-d,.015);
    p.addScaledVector(inward,4.8-d+.27);
    close(coll.roofAt(p.x,p.z,top+.1),top,.012);
    close(ray(p.setY(top-1.92),new Vector3(0,1,0)).y,soffit,.035);
    close(ray(p.setY(top+.57),new Vector3(0,-1,0)).y,top,.012);
  }
  // Sample both ends of each paving strip on the rising sidewalk.
  for(const depth of [.51,.93])for(let i=-3;i<3;i++){
    const q=point(x+(i+.5)*11.2/12,z-depth);
    const y=heightAt(q.x,q.z);
    q.y=y+1.4;
    assert.ok(!coll.push(q.clone(),.09,q.y));
    close(ray(q,new Vector3(0,-1,0)).y,y+.032,.018);
  }
},['5_7']);
console.log('[PASS] Yeoksam offices, two independent lifts and sloping thresholds, standard triangles',standard);
