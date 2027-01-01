// The address faces Toegye-ro. Lift access and the canopy are around
// the corner on the west. Exercise both in the real streamed block.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {signMount} from '../src/signs.js';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';
import {checkRoofStairs} from './helpers/roof-stairs.mjs';

const id='lescape-hotel';
const site={
  tile:'0_1',index:366,address:[130,753],center:[129.52856,753.31427],
  surveyHeight:101,detail:true,inward:[.99990808,.01355832],
  landing:[-10.25,3.1,101],floors:25,
};
const read=f=>readFileSync('public/'+f);
assert.equal(JSON.parse(read('i18n/en.json'))['레스케이프 호텔'],"L'Escape Hotel");
assert.ok(gzipSync(read('models/heroes/'+id+'.glb')).length<196*1024);

const up=new Vector3(0,1,0),down=new Vector3(0,-1,0);
await checkFittedTowers(new Map([[id,site]]),'0_0',ctx=>{
  const {point,coll,roof,close,ray}=ctx;
  const [,,,name,X,Z]=site.pin;
  assert.deepEqual([name,X,Z],['레스케이프 호텔',111.02,761.341]);
  const walk=heightAt(X,Z);
  close(walk,48.26149,.008);
  close(point(0,0).y,47.49,.008);
  for(const slots of [site.signs,site.brandedSigns]){
    assert.equal(slots.length,1);
    const [[f,t,hw,,bottom,top,floor,cat,label]]=slots;
    assert.deepEqual([label,cat,floor],['레스케이프호텔',5,7]);
    assert.deepEqual(f[11].porch,[X,Z,3.2]);
    close(f[0],115.5);
    close(f[1],771.1);
    close(t,15.527);
    close(hw,1.65);
    close(signMount(slots[0]),.11);
    close(bottom,50.818,.012);
    close(top,51.318,.012);
    const x=f[0]+f[8]*t+f[6],z=f[1]+f[9]*t+f[7];
    assert.ok(!coll.push({x,z},.34,heightAt(x,z)+.5));
  }

  const dir=point(...site.inward).sub(point(0,0)).normalize();
  const side=new Vector3(dir.z,0,-dir.x);
  const at=(a,d,h)=>new Vector3(X,walk+h,Z).addScaledVector(side,a).addScaledVector(dir,d);
  // Walk up the lane past the potted shrubs and turn under the sign.
  for(let i=0;i<=48;i++){
    const p=at(-.25*i,-3.31,0);
    assert.ok(!coll.push(p,.35,heightAt(p.x,p.z)+.55),'obstructed alley');
  }
  function projection(a,h=1.36){
    const p=at(a,-3.75,h);
    return 4.95-ray(p,dir).distanceTo(p);
  }
  for(const s of [-1,1]){
    for(const a of [.19,.56,.97]){
      const p=at(s*a,.817,.45);
      close(ray(p,down).y,heightAt(p.x,p.z)+.081,.012);
    }
    for(const d of [-1,-.48,0,.48]){
      const p=at(s*.73,d,.42);
      close(ray(p,down).y,heightAt(p.x,p.z)+.027,.014);
    }
    close(projection(s*.57),.26,.012);
    close(projection(s*.19),.401,.012);
    close(projection(s*4.67),.43,.012);
    close(ray(at(s*.57,-.66,1.67),up).y,walk+3.977,.018);
    // The sign must stay in front of the fabric when seen from below.
    close(projection(s*2.18,4.84),3.79,.048);
    close(projection(s*3.38,4.84),3.695,.014);
    close(projection(2.92+s*.4),1.2,.032);
  }
  close(projection(2.92),.5,.022);

  // The avenue has box glazing at retail level and seventeen courses
  // of inset glass between stone piers above the lounges.
  const north=point(0,-1).sub(point(0,0)).normalize();
  const front=(x,h,z)=>{
    const p=point(x,25,h);
    return 25-z-ray(p,north).distanceTo(p);
  };
  // At the tight southeast corner a normal projecting window frame
  // would cut the remaining gap to the adjacent low building in half.
  close(front(10.23,3.15,12.386),.081,.012);
  close(front(-14.6,14.1,12.386),1.12,.015);
  close(front(-2,14.1,12.386),0,.015);
  for(let i=1;i<9;i++){
    const x=-18.7+29.5*i/9;
    close(front(x,50,11.6),.431,.013);
    close(front(x+.81,50,11.6),0,.013);
  }
  for(let i=1;i<17;i++)
    close(front(-11.39,30.9+3.55*i,11.6),.321,.014);

  const deck=96.3;
  checkRoofStairs(ctx,[-4.53,3.1],[1,0],deck);
  for(const z of [-2.54,8.82]){
    roof(2.23,z,deck+1.53);
    roof(6.81,z,deck+.29);
  }
  // Return from the foot of the stairs via the narrowest section
  // behind the lift. Neither condenser bank can block this circuit.
  const path=[[6.74,3.1],[8.94,3.1],[8.94,.18],[-3.29,.18],[-3.29,-3.87],
    [-17.26,-3.87],[-17.26,10.19],[-3.29,10.19],[-3.29,6.1],[8.94,6.1],[8.94,3.1]];
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[x,z]=path[i],n=Math.ceil(Math.hypot(x-a,z-b)/.28);
    for(let j=0;j<=n;j++){
      const p=point(a+(x-a)*j/n,b+(z-b)*j/n,deck);
      close(coll.roofAt(p.x,p.z,Infinity),p.y);
      assert.ok(!coll.push(p,.35,p.y+.5),'blocked roof walk');
    }
    roof(x,z,deck);
  }
});
