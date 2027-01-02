import {reach} from './north-pedestrian.js';

function curve(t,start,duration){
  const p=Math.max(0,Math.min(1,(t-start)/duration));
  return p*p*(3-2*p);
}

// Pick one persimmon per visit. The fruit stays in the basket
// while the player watches. Distances and bones are in metres.
export function picking(T,mesh,at,first,local){
  const p=mesh.geometry.attributes.position;
  const {x:sx,y:sy,z:sz}=mesh.scale;
  const {c,s,u,v,y,target:[x,h,z]}=at;
  const offsets=at.moving;
  const bones=Array.from({length:5},()=>new T.Object3D());
  const [upper,lower,palm,head,fruit]=bones;
  const solve=reach(T),a=new T.Vector3();
  upper.position.set(.181,1.309,.011);
  return t=>{
    const up=curve(t,.641,1.484),turn=curve(t,2.164,.761);
    const down=curve(t,2.932,1.783),rest=curve(t,5.09,.818);
    const release=Math.min(.194,4.905*Math.max(0,t-4.716)**2);
    const hold=up-down;
    const lift=h-.073*turn;
    const tx=x-.178*down+.057*Math.sin(down*Math.PI);
    const ty=lift+(1.082-lift)*down;
    const tz=z-.09*down+.068*Math.sin(down*Math.PI);
    fruit.position.set(tx,ty-release,tz);
    palm.position.set(.289+up*(tx-.289)+.236*rest,
      1.114+up*(ty-.08-1.114)+.088*rest,.238+up*(tz-.049-.238)+.061*rest);
    palm.rotation.set(.131*hold,-.579*(turn-down),-.07*up);
    solve(upper,lower,palm.position,.318,.313,1,-.642,-.524);
    head.position.set(0,1.563,.042);
    head.rotation.set(.474-.658*curve(t,.11,1.538)+.646*down,-.114+.326*hold,.085);
    for(let j=0;j<bones.length;j++){
      const bone=bones[j];
      const [begin,end]=j===4?at.fruit:[offsets[j],offsets[j+1]];
      for(let i=begin;i<end;i++){
        a.fromArray(local,i*3).applyQuaternion(bone.quaternion).add(bone.position);
        p.setXYZ(first+i,(u+c*a.x-s*a.z)/sx,(y+a.y)/sy,(v+s*a.x+c*a.z)/sz);
      }
    }
  };
}
