// Run after scripts/gen-seosomun-ena-center.mjs --write.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {roofStop} from '../public/interact/city-interact.js';
import {signMount} from '../src/signs.js';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';
import {checkRoofStairs} from './helpers/roof-stairs.mjs';

const id='seosomun-ena-center';
const site={
  tile:'-1_0',index:187,center:[-287.72778,397.33334],address:[-288,397],pinName:'ENA Center',
  detail:true,surveyHeight:95.1,floors:20,landing:[-9.91,1.83,95.1],podium:10.6,
  inward:[.00384963431,.99999259013],porch:[-286.529,387.65,3.66],canopyHeight:5.51,
};
const read=f=>readFileSync('public/'+f);
assert.ok(gzipSync(read('models/heroes/'+id+'.glb')).length<196*1024);

const up=new Vector3(0,1,0),down=new Vector3(0,-1,0),bands=[];
await checkFittedTowers(new Map([[id,site]]),'-1_0',ctx=>{
  const {coll,point,roof,ray,close,dest,checkProbes}=ctx;
  const [,,,,X,Z]=site.pin;
  assert.deepEqual(site.pin,[-288,397,95,site.pinName,...site.porch.slice(0,2)]);
  const walk=heightAt(X,Z);
  const inward=point(...site.inward).sub(point(0,0)).normalize();
  const side=new Vector3(inward.z,0,-inward.x);
  const at=(a,d,y)=>new Vector3(X,y,Z).addScaledVector(inward,d).addScaledVector(side,a);
  const grade=p=>heightAt(p.x,p.z);

  // Preserve all eleven shops, the building plaque and both levels
  // of projecting signs. Walk up to the same three walls as before.
  for(const slots of [site.signs,site.brandedSigns]){
    assert.equal(slots.length,19);
    for(const [label,edge,floor,t,w] of [
      ['한중약국',12,1,12.859,1.35],['스타벅스',12,1,9.809,1.35],
      ['차이797',12,1,16.109,1.55],['창고43',12,1,6.759,1.35],
      ['연세원이비인후과의원',12,1,20.409,2.4],['현명신경외과의원',12,1,2.909,2.15],
      ['고래카레',0,1,21.7,1.35],['소중한나의원',0,1,10.597,1.75],
      ['연세 원',0,1,7.147,1.35],['결이고은',0,1,16.443,1.35],
      ['해피메디의원',13,1,2.05,1.75],['ENA센터빌딩',0,7,2.15,1.65],
      ['한중약국',12,5,14.709,.3],['스타벅스',12,5,14.709,.3],
      ['창고43',12,5,8.609,.3],['고래카레',0,5,23.55,.3],
      ['소중한나의원',0,5,12.847,.3],['결이고은',0,5,12.847,.3],
      ['해피메디의원',13,5,4.3,.3],
    ]){
      const it=slots.find(r=>r[6]===floor && r[8]===label);
      assert.ok(it,label);
      const [f,u,width,,lo,hi]=it;
      close(f[0],f[11].pts[edge*2]);
      close(f[1],f[11].pts[edge*2+1]);
      close(u,t);
      close(width,w);
      close(signMount(it),floor===5 ? .06 : .09);
      if(floor===5)assert.ok(hi<point(0,0,9.94).y-.3,label+' lintel');
      // The ordinary 5 m shop interaction takes priority over a lift.
      // Measure to the whole approach of all four leaves, including
      // the outermost edge of the western pair. Blades have no shop E.
      if(floor<5){
        const delta=new Vector3(f[0]+f[8]*u-X,0,f[1]+f[9]*u-Z);
        const across=Math.max(0,Math.abs(delta.dot(side))-2.402);
        const d=delta.dot(inward),along=Math.max(0,d-.5,-.56-d);
        assert.ok(Math.hypot(across,along)>5.1,label+' intercepts the door');
      }
      const x=f[0]+f[8]*u+f[6]*1.27,z=f[1]+f[9]*u+f[7]*1.27,y=heightAt(x,z);
      assert.ok(lo-y>(floor===7?1:1.8) && lo-y<8,label);
      assert.ok(!coll.push({x,z},.34,y+.6),label);
    }
  }

  // Four leaves follow the local slope. The handles and the main
  // visibility stripe must still be present on the low setting.
  const sill=grade(at(0,.827,0)),marks=[];
  const depth=(s,y)=>{
    const p=at(s,0,y);
    return ray(p,inward).distanceTo(p);
  };
  for(let i=-2;i<2;i++){
    const a=(i+.5)*1.201;
    for(let j=-20;j<=2;j++){
      const p=at(a,j*.25,walk);
      assert.ok(!coll.push(p,.35,grade(p)+.6),'door '+i);
    }
    const step=at(a,.827,sill+.44);
    close(ray(step,down).y,grade(step)+.062,.016);
    const glass=depth(a,sill+1.5);
    close(glass,.878,.009);
    close(glass-depth(a,sill+1.27),.018,.008);
    const handle=i*1.201+(i%2 ? .166 : 1.035);
    close(depth(handle+.008,sill+1.424),.714,.009);
    marks.push(glass-depth(a,sill+1.348));
  }
  bands.push(marks);
  const low=walk+5.51-.653;
  for(const a of [-1.43,0,1.43]){
    close(depth(a,sill+3.10),.772,.009);
    const p=at(a,0,walk+2);
    close(ray(p,up).y,low+.043,.013);
    assert.ok(!coll.push(p,.31,low-.08));
    assert.ok(coll.push(p,.31,low+.08));
  }
  const lip=at(.293,-2.369,low+.019);
  close(ray(lip,inward.clone().multiplyScalar(-1)).distanceTo(lip),.24,.009);
  for(const a of [-3.19,3.19])close(depth(a,sill+2.019),.559,.009);

  // The lift and landing remain usable even if the street tile unloads.
  const tile=coll.byChunk.get('-1,0');
  assert.ok(tile?.length);
  coll.setChunk('-1,0',null);
  try {
    roof(-9.91,1.83,95.1);
    for(const a of [-1.5,0,1.5]){
      const p=at(a,0,walk+1.55);
      assert.ok(!coll.push(p,.35,p.y));
      const ride=roofStop(coll,p.x,p.z,p.y);
      assert.equal(ride?.n,20);
      close(ride.x,dest.x);
      close(ride.z,dest.z);
      close(ride.top,dest.y);
      checkProbes(coll,p,inward,ride);
    }
  } finally {
    coll.setChunk('-1,0',tile);
  }

  // Measure both skins, the return of the sill and all 17 divisions
  // between the eighteen office levels above the two shop floors.
  const front=(x,y)=>{
    const p=point(x,-16,y);
    return ray(p,point(x,-15,y).sub(p).normalize()).distanceTo(p);
  };
  for(let j=1;j<18;j++){
    const y=11.68+j*(85.86-11.68)/18,x=-24.72+.38+6.25*34.8/14;
    const pane=front(x,y+.98);
    close(pane,7.84,.009);
    close(pane-front(x,y),.221,.009);
    close(pane-front(x,y+.43),.289,.009);
    close(pane-front(13.11,y+.98),2.31,.009);
  }
  checkRoofStairs(ctx,[-2.62,1.83],[1,0],88.65);
  for(const x of [-20.78,-14.45])roof(x,10.55,90.33);
  roof(14,1.83,88.65);
  // No gap on either recessed corner of the guard. Walk all the way
  // behind and in front of the equipment without brushing the wall.
  roof(10.93,-8.22,89.45);
  roof(10.73,8.89,89.45);
  for(const z of [9.055,12.09])for(let x=-23.83;x<=-11.24;x+=.17){
    const p=point(x,z,88.65);
    assert.ok(!coll.push(p,.35,p.y+.6));
    close(coll.roofAt(p.x,p.z,p.y),p.y);
  }
  // The two guide strips share the landing elevation.
  for(const z of [.72,1.83,2.94])for(let x=-16.32;x<-2.62;x+=.85){
    const p=point(x,z,95.1);
    close(ray(point(x,z,96),down).y,p.y,.008);
    close(coll.roofAt(p.x,p.z,p.y),p.y);
  }
  for(const x of [0,2,4])for(let z=-1;z<=4;z+=.25){
    const p=point(x,z,88.65+1.55);
    assert.ok(!coll.push(p,.35,p.y));
    close(coll.roofAt(p.x,p.z,p.y),p.y-1.55);
    if(Math.abs(z-1.83)<1)close(ray(p,up).y,p.y+.97,.016);
  }
});
assert.ok(bands.some(row=>row.every(n=>Math.abs(n)<.004)));
assert.ok(bands.some(row=>row.every(n=>Math.abs(n-.019)<.009)));
console.log('[PASS] ENA Center, three shop walls, north entrance and two walkable roofs');
