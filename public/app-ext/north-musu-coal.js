// The dark circles are open flues. Both end faces share a triangulation.
// An estimate from the drying photograph in NORTH_PHOTOS.md#sinuiju-fuel.
import {workshop} from './north-display-kit.js';
import {white,flecks} from './north-musu-grain.js';

const {sin,cos,PI}=Math;

function mould(T){
  const k=workshop(T,64,white);
  const loop=(n,x,y,r,t)=>Array.from({length:n},(_,i)=>{
    const a=2*PI*i/n+t;
    return new T.Vector2(x+r*cos(a),y+r*sin(a));
  });
  const rim=loop(24,0,0,.096,0),holes=[];
  for(const m of [0,1,2]){
    const n=m?6*m:1;
    for(let i=0;i<n;i++){
      const a=2*PI*i/n;
      holes.push(loop(6,.036*m*cos(a),.036*m*sin(a),.0108,a+.153+.049*sin(i*9+m*13)));
    }
  }
  const ends=T.ShapeUtils.triangulateShape(rim,holes);
  const cap=rim.concat(...holes);
  for(const side of [1,-1]){
    const p=cap.map(({x,y})=>[x,y,side*.046]);
    for(const [a,b,c]of ends){
      if(side>0)k.face(p[a],p[b],p[c],null,0x544f4d);
      else k.face(p[c],p[b],p[a],null,0x544f4d);
    }
  }
  const end=k.count;
  function strip(points,a,b,inward){
    const edge=([r,z])=>points.map(({x,y})=>[x*r,y*r,z]);
    const back=edge(a),front=edge(b);
    for(let i=0;i<points.length;i++){
      const j=(i+1)%points.length;
      if(inward)k.face(front[i],front[j],back[j],back[i],a[2],flecks);
      else k.face(back[i],back[j],front[j],front[i],a[2],flecks);
    }
  }
  for(const ring of holes)strip(ring,[1,-.046,0x161312],[1,.046,0x161312],true);
  const a=[.104/.096,-.039,0x393639],b=[.104/.096,.039,0x3f3b3b];
  strip(rim,[1,-.046,0x605954],a);
  strip(rim,a,b);
  strip(rim,b,[1,.046,0x615b57]);
  const g=k.finish(),{position,uv}=g.attributes;
  // Keep the grain continuous across the holes on each end.
  for(let i=0;i<end;i++){
    uv.setXY(i,(220+253*position.getX(i))/512,1-(31-254*position.getY(i))/64);
  }
  return g;
}

// Four short rows under the eave. Another batch stands on edge on a
// reclaimed platform in autumn. The last two are flat, still near the mould.
export function briquettes(T,material){
  const m=new T.InstancedMesh(mould(T),material,61);
  m.name='KP Musu briquettes';
  const pose=new T.Object3D(),tone=new T.Color();
  let count=0;
  const lump=(x,y,z,turn,flat=false)=>{
    const i=count++,r=.997+.017*sin(13.76*i);
    pose.position.set(x,y+r*(flat?.046:.104),z);
    pose.rotation.set(flat?-PI/2:0,turn,flat?0:PI*(i%12)/12,'YXZ');
    pose.scale.set(r,r,r);
    pose.updateMatrix();
    m.setMatrixAt(i,pose.matrix);
    m.setColorAt(i,tone.setScalar(.84+.19*cos(25.64*i)));
  };
  for(let row=0;row<3;row++)for(let col=0;col<5;col++){
    lump(2.666+col*.244,.427,.525+row*.142,.075*sin(col*17+row));
  }
  const sheltered=count;
  for(let row=0;row<5;row++)for(let col=0;col<9;col++){
    if(row===4&&col===0)continue;
    const i=row*9+col;
    lump(-3.43+.263*col+.012*sin(5.1*i),.117,1.141+row*.242+.018*cos(7*i),
      -.21+.077*sin(13.4*i));
  }
  lump(-.887,.117,1.377,.5,true);
  lump(-.838,.117,1.722,.73,true);
  m.computeBoundingSphere();
  return {mesh:m,covered:sheltered,full:count};
}
