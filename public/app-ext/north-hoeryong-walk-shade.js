import { workshop } from './north-display-kit.js';
import { plain } from './north-hoeryong-walk-type.js';
import { trunk,branches } from './north-hoeryong-walk-willow.js';

export function frame(k,u,y,v){
  k.place(u,y,v,0);
  // Small rectangular blocks with an open bed inside. The trunk
  // reaches the earth through the frame, clear of the walking strip.
  for(const s of [-1,1]){
    k.box(s*.834,-.043,0,.157,.295,1.806,0xc9bca3);
    k.box(0,-.044,s*.827,1.52,.283,.145,0xb9af9f);
    for(const t of [-1,1]){
      k.box(.297*t,.103,.829*s,.023,.006,.142,0x857b6e);
      k.box(s*.834,.109,.342*t,.153,.007,.022,0x776d5d);
    }
  }
  k.box(0,-.073,0,1.519,.248,1.52,0x635843);
}

export function willows(T,map,roots){
  const k=workshop(T,160,plain);
  const crowns=trunk(k);
  const cut=k.count;
  branches(k,crowns);
  const geo=k.finish();
  const start=geo.index.array.findIndex(v=>v>=cut);
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map,alphaTest:.41});
  const mesh=new T.InstancedMesh(geo,material,roots.length);
  mesh.name='KP Hoeryong willows';
  const matrix=new T.Matrix4();
  for(let i=0;i<roots.length;i++){
    const [u,h,v]=roots[i],scale=.926+.094*Math.cos(i*1.43);
    matrix.makeRotationY(i*4.218);
    matrix.scale(new T.Vector3(scale,.981+.135*Math.sin(i*3.73),scale));
    matrix.setPosition(u,h,v);
    mesh.setMatrixAt(i,matrix);
  }
  let day,clock;
  function watch(season){
    if(!season)return;
    const ms=Date.now(),d=Math.floor((ms+32400000)/86400000);
    if(d===day&&season===clock)return;
    day=d;clock=season;
    const key=season(ms,42.44,244).k;
    geo.setDrawRange(0,key==='bare'?start:geo.index.count);
    material.color.setHex(key==='autumn'?0xffbf74:key==='spring'?0xe4ffc9:0xffffff);
  }
  return {mesh,watch};
}
