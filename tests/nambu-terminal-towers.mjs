// Keep the six addresses and their individual roof stops on both street tiles.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkSills} from './helpers/door-sills.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['seocho-kukje-electronics',{
    detail:true,tile:'7_18',index:165,center:[3516.063,9048.695],address:[3516,9049],
    landing:[2.21,26,116.2],inward:[-1,0.002],floors:26,
  }],
  ['seocho-univill',{
    detail:true,tile:'6_18',index:1,center:[3441.562,9067.024],address:[3442,9067],
    landing:[-6.1,27.3,81.1],inward:[1,0.003],floors:24,
  }],
  ['seocho-platinum',{
    detail:true,tile:'6_18',index:2,center:[3465.558,9141.125],address:[3466,9141],
    landing:[1,8,83.1],inward:[1,0.002],floors:21,
  }],
  ['seocho-the-sharp-west',{
    detail:true,tile:'7_18',index:169,center:[3510.95,9133.409],address:[3511,9133],
    landing:[6.4,-1.35,102],inward:[-0.001,-1],floors:31,
  }],
  ['seocho-the-sharp-north',{
    detail:true,tile:'7_18',index:170,center:[3560.179,9116.429],address:[3560,9116],
    landing:[3.4,2.44,97.5],inward:[-0.997,0.08],floors:32,
  }],
  ['seocho-the-sharp-east',{
    detail:true,tile:'7_18',index:171,center:[3576.126,9162.192],address:[3576,9162],
    landing:[-1.2,0.15,91.5],inward:[-0.967,-0.254],floors:30,
  }],
]);
const data=JSON.parse(readFileSync('public/chunks/manifest.json'));
for(const [name,x,z,h] of [
  ['국제전자센터',3516,9049,116],
  ['래미안 서초유니빌',3442,9067,81],
  ['쌍용플래티넘',3466,9141,83],
  ['더샵서초 서관',3511,9133,102],
  ['더샵서초 북관',3560,9116,98],
  ['더샵서초 동관',3576,9162,92],
]){
  const pins=data.namedBuildings.filter(row=>row[0]===x&&row[1]===z);
  assert.equal(pins.length,1);
  assert.deepEqual(pins[0].slice(0,4),[x,z,h,name]);
}
const skyline=JSON.parse(readFileSync('public/data/landmarks-meta.json'));
for(const [id,{landing:[,,h]}] of sites){
  const parts=skyline.farShapes[id];
  assert.ok(parts.some(p=>p[2]<0));
  assert.ok(parts.every(p=>p[2]<0||p[2]>h*.35));
}

// Read the name from the street side of the delivered mesh. Check raised
// strokes and the dark gaps in between, including both ㄹ finals.
function checkNameplate({point,ray,close},id,label){
  const {coll}=skyline.meta.find(m=>m.id===id);
  const {pts,low}=coll.find(c=>c.lift===0&&c.h-c.low<1&&c.pts?.length===4);
  const [back,,left,right]=pts.map(([x,z])=>point(x,z,low));
  const centre=left.clone().lerp(right,.5);
  const inward=back.sub(right).normalize(),across=right.sub(left).normalize();
  const samples={
    유:[[5,7],[7,9]],니:[[1,5],[4,8]],빌:[[3,2],[8,3]],
    플:[[3,1],[5,4]],래:[[2,5],[7,5]],티:[[3,5],[8,3]],넘:[[6,3],[5,10]],
  };
  for(const [i,letter] of [...label].entries()){
    function probe(u,v,lit){
      const x=(11*i+u-(label.length*11-1)/2)*.739/11;
      const wall=centre.clone().addScaledVector(across,x);
      wall.y+=.549-v*.739/11;
      const hit=ray(wall.clone().addScaledVector(inward,-1),inward);
      close(wall.sub(hit).dot(inward),lit?.152:.116,.009);
    }
    for(const [u,v] of samples[letter])probe(u,v,true);
    probe(letter==='유'?5:2,3,false);
    if(letter==='빌'||letter==='플')for(let v=6;v<=10;v++)probe(4,v,v%2===0);
  }
}
// A wall sample uses the outward normal of the surveyed segment. The
// principal features must survive a switch to the standard draw range.
function facade({site,h,point,ray,close}){
  function depth(a,b,t,y,expected){
    const x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1]);
    const origin=point(x,z,y);
    const normal=point(x+b[1]-a[1],z+a[0]-b[0],y).sub(origin).normalize();
    const hit=ray(origin.clone().addScaledVector(normal,2.56),normal.clone().negate());
    close(hit.sub(origin).dot(normal),expected,.017);
  }
  if(site.index===165){
    // A blue shaft, the projecting head beside it and the top drum.
    const a=[22.54,12.27],b=[22.54,39.86];
    depth(a,b,.301,60,.049);
    depth(a,b,.301,103,.265);
    const t=Math.PI/12;
    depth([22.09,-8.03],[15.13+6.96*Math.cos(t),-8.03+6.96*Math.sin(t)],.5,49.5,.081);
  }else if(site.index===1){
    const pitch=(h-5.18-.644-8.46)/22;
    for(const t of [.358,.614])depth([4.68,34.78],[-18.41,34.78],t,8.46+pitch*2+.166,.597);
  }else if(site.index===2){
    const garden=9.4+9*(h-4.42-.644-9.4)/19;
    depth([-10.37,30.27],[-10.37,-14.12],.39,garden-.42,1.703);
  }else if(site.index===169)depth([21.48,10.61],[-12.41,10.61],.5,h-5.67-.34,.648);
  else if(site.index===170)depth([9.92,20.25],[-1.67,21.16],.47,h-5.22-.34,.648);
  else if(site.index===171)depth([-5.68,9.07],[-30.02,13.55],.41,h-5.47-.34,.648);
}

await checkFittedTowers(sites,'3_9',ctx=>{
  const {site,roof,h}=ctx;
  checkSills(sites,site,ctx.point,ctx.ray,1,site.index===165?[-2.22,0,2.22]:[0]);
  if(site.index===1)checkNameplate(ctx,'seocho-univill','유니빌');
  if(site.index===2)checkNameplate(ctx,'seocho-platinum','플래티넘');
  facade(ctx);
  if(site.index===165){
    roof(-17.21,25.09,h-6.04);
    roof(15.13,-8.03,51.9);
    roof(-16,45,44.28);
    roof(-8.12,6,44.28);
  }
  if(site.index===170)roof(5,18,h-5.22);
  if(site.index===171)roof(20,3,h-3.21);
});
console.log('[PASS] Nambu Terminal, six distinct addresses, the shopping centre court and the three apartment roofs');
