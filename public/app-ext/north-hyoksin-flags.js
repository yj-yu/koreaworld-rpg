import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';

const vermilion=0xe52731,trim=0xf67c66;
export function flags(k,part,joins,skin){
  for(const d of [-1,1]){
    const base=part('wand'+d);
    rod(k,[-.128,0,0],[.693,0,0],.016,0x9d4b36);
    k.box(.678,0,0,.031,.034,.03,0xf6b358);
    rings(k,[[0,-.048,0,.037,.031],[0,-.015,0,.058,.049,skin],
      [0,.027,0,.057,.044,skin],[0,.046,0,.036,.031,skin]],7);
    rod(k,[-.019,.039,0],[.058,.015,.037*d],.019,skin);
    const middle=part('fold'+d),edge=part('edge'+d);
    const start=k.count;
    const p=(i,j)=>[.123+i*.133-.017*j,-j*.318,
      j*(.012*Math.sin(i*3+.56)+.011*Math.cos(i*2.33+j))];
    for(let j=0;j<2;j++)for(let i=0;i<4;i++){
      k.face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),
        i%2?vermilion:0xd72232,null,.919);
    }
    k.box(.401,0,0,.552,.023,.022,trim);
    joins.push([start,k.count,(x,y)=>y<-.48?edge:y<-.16?middle:base]);
  }
}

// Assign both copies of each fold to the same hinge before welding.
// The skirt uses the same treatment at its waist and hem.
export function stitch(mesh,joins){
  const {position,skinIndex}=mesh.geometry.attributes;
  for(const [begin,end,select]of joins){
    for(let i=begin;i<end;i++)
      skinIndex.setX(i,select(position.getX(i),position.getY(i)));
  }
}

export function flutter(T,j,d){
  const wand=j['wand'+d],fold=j['fold'+d],edge=j['edge'+d];
  const x=new T.Vector3(),y=x.clone(),z=x.clone(),axis=new T.Vector3(1,0,0);
  const m=new T.Matrix4(),q=new T.Quaternion();
  function bend(p,angle){
    p.position.copy(wand.position);
    p.quaternion.copy(wand.quaternion).multiply(q.setFromAxisAngle(axis,angle));
  }
  return (pitch,out,roll,wave)=>{
    const c=Math.cos(pitch),s=Math.sin(pitch);
    const u=Math.cos(out),v=d*Math.sin(out);
    x.set(c*u,s,c*v);y.set(-s*u,c,-s*v);z.crossVectors(x,y);
    wand.quaternion.setFromRotationMatrix(m.makeBasis(x,y,z));
    wand.quaternion.multiply(q.setFromAxisAngle(axis,roll));
    bend(fold,.41*Math.sin(wave)+.196*Math.cos(wave*1.143));
    bend(edge,.733*Math.sin(wave-1.213)+.203*Math.cos(wave*.71));
    // Rotate the free edge about the fold, not the pole.
    edge.position.add(y.set(0,-.318,0).applyQuaternion(fold.quaternion));
    edge.position.sub(y.set(0,-.318,0).applyQuaternion(edge.quaternion));
  };
}
