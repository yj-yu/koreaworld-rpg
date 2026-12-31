import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {terracePads} from '../src/korea-stream.js';
import {checkCivic} from './helpers/civic-landmark.mjs';

// On the detailed tile the square sinks east of the doors. The
// faster tile already puts both places at the same lower elevation.
const pads=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
const size=105,point=(i,j)=>j*size+i;
for(const [base,offline]of [[0,false],[2.6,false],[4.1,true]]){
  const height=new Float64Array(size*size).fill(base);
  if(base===2.6)for(let j=44;j<=49;j++)height.fill(0,point(30,j),point(39,j));
  const cover=new Uint8Array(height.length);
  const blank=new Uint8Array(height.length).fill(offline?1:0);
  terracePads(-35,179,height,cover,blank,pads);
  for(let j=44;j<=49;j++){
    for(let i=22;i<=33;i++)assert.equal(height[point(i,j)],base,'continuous approach');
    for(let i=34;i<=37;i++){
      const y=height[point(i,j)];
      assert.ok(y>=0&&y<=height[point(i-1,j)],'car park grade');
      if(offline)assert.equal(y,base);
    }
  }
  if(!offline)assert.ok(height[point(37,46)]<=.6,'ease down to the car park');
}

const deck=.584,stage=.831,plaza=.218;
const reach=3.633,steps=4,rise=(stage-plaza)/steps;
const len=Math.hypot(1.085,90.741);
function hall(s,t,h){
  return [56.497+(1.085*s-90.741*t)/len,102.663-(90.741*s+1.085*t)/len,h];
}
await checkCivic({
  id:'gunsan-saemangeum-convention-center',x:-34800,z:179432,ry:1.644492653589793,
  h:19.774,dem:2.6,fallback:4.1,hidden:[4,4],clearance:17,pathClearance:10,
  meshClearance:10,excludeYards:true,
  clearWalk:[[-7.416,38.547,'본관 현관'],[48.278,14.614,'연결 통로'],[50.611,55.874,'전시관 현관']],
  check({wall,walk,roof,sight,nightBelow,nightImage}){
    wall(-11.038,45.393,plaza+.519,true);
    wall(-7.416,45.393,plaza+.519,false);
    wall(-45.438,13.71,2.478,false);
    wall(-45.438,13.71,4.036,true);
    sight?.(-46.165,13.181,1.832,-44.94,13.181);
    roof?.(-45.675,13.71,17.603,.031);
    roof?.(-45.675,13.71,4.132,.017,5.45);
    walk([[-46.811,13.717,deck],[-45.292,13.717,deck]]);
    wall(12.365,33.816,deck+.631,true);
    wall(14.237,35.246,deck+.318,true);
    wall(12.365,35.246,deck+.231,false);
    wall(-34.177,101.167,plaza+.661,true);
    wall(27.183,101.167,plaza+.572,false);
    wall(28.864,101.167,plaza+.572,true);
    walk([[27.183,104.719,.118],[27.183,98.209,plaza],[27.183,71.177,plaza]]);
    wall(9.117,45.393,plaza+.361,true);
    wall(-7.416,35.183,2.283,true);
    wall(-7.416,36.421,2.283,false);
    wall(41.725,14.614,2.122,false);
    wall(41.725,14.614,3.923,true);
    wall(77.131,72.456,4.199,true);
    for(const u of [-14.797,-7.416,-.013]){
      walk([[u,56.529,plaza],[u,44.691,plaza],[u,39.217,deck],[u,36.523,deck]]);
    }
    walk([[39.733,14.614,deck],[59.424,14.614,deck]]);
    // The sloping route follows the tilted exhibition hall instead
    // of the square. Cross its landing on the way to both door sets.
    const begin=55,run=12.843;
    for(const s of [44.163,49.263]){
      walk([hall(begin+run+2,2.193,plaza),hall(begin+run,2.193,plaza),
        hall(begin,2.193,stage),hall(s,2.193,stage),hall(s,1.513,stage)]);
      const line=[hall(s,8.271,plaza)];
      for(let i=steps;i>0;i--){
        const z=reach+i*.519;
        line.push(hall(s,z+.039,stage-i*rise),hall(s,z-.037,stage-(i-1)*rise));
        if(roof)roof(...hall(s,z-.157,stage-(i-1)*rise),.013,2);
      }
      walk([...line,hall(s,1.549,stage)]);
      if(nightBelow){
        const [r,g,b]=nightBelow(...hall(s,1.843,stage),.028,1.563);
        const [,,edge]=nightBelow(...hall(s,4.512,stage-rise),.028,1.563);
        assert.ok(r>g&&g>b&&b>43&&edge>12&&edge<b,'spill fades down the exhibition steps');
      }
      if(sight){
        const [x,z]=hall(s+.613,.713);
        sight(...hall(s+.613,4.321,1.478),x,z);
      }
    }
    if(nightBelow)for(let i=-6;i<=6;i++){
      const [r,g,b]=nightBelow(-7.416+i*1.619,37.271,deck,.012,1.19);
      assert.ok(r>g&&g>b&&b>23,'light on the apron below lamp '+i);
    }
    if(nightBelow){
      // The plaza is seen at a grazing angle from the car park.
      // Check both sides of the paving joints. A dark centre pixel
      // can still pick up a window from a neighbouring mip texel.
      const {data,width,height}=nightImage;
      for(const u of [-18.73,-18.66,3.83,3.91])for(const v of [45.61,57.69,71.14,71.22]){
        const {uv}=roof(u,v,plaza,.018,1.613);
        for(const size of [1,2,4,8,16]){
          // Each bilinear tap covers a block of source pixels.
          // Check all four blocks at this level.
          const x=Math.floor(uv.x*width/size-.5)*size;
          const y=Math.floor(uv.y*height/size-.5)*size;
          assert.ok(x>=0&&y>=0&&x+2*size<=width&&y+2*size<=height);
          let peak=0;
          for(let j=y;j<y+size*2;j++)for(let i=x;i<x+size*2;i++){
            const p=4*(j*width+i);
            peak=Math.max(peak,data[p],data[p+1],data[p+2]);
          }
          assert.ok(peak<=3,'light on unlit brick at '+[u,v]+' scale '+size);
        }
      }
      const [a,,c]=nightBelow(-45.665,13.717,deck,.013,1.613);
      assert.ok(a>c&&c>41,'light under the side door');
      for(const u of [40.847,45.56,50.273,54.986]){
        const [r,,b]=nightBelow(u,14.614,deck,.013,1.613);
        assert.ok(b>r&&r>38,'cool light in the covered link');
      }
    }
    roof?.(5.431,-10.693,19.774,.027);
    roof?.(46.611,14.614,4.105,.084);
  }
});
