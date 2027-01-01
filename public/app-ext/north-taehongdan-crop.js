import { potato } from './north-taehongdan-hand.js';
import { randomSource } from './north-taehongdan-paint.js';
import { length, pitch, speed, flight, heapAt } from './north-taehongdan-belt.js';

const {PI,min,max}=Math;
const colors=[0xd1a463,0xc59761,0xc49d69,0xf0c488,0xe6c893,0xcea06f,0xcda969];
const rows=26;

// A few tubers break the outline of the original textured load.
// Leave the landing strip open, including the short second bounce.
export function* crop(T,kit,inverse,load){
  const roll=randomSource(17767),p=new T.Vector3();
  for(let j=0;j<16;j++){
    for(let i=0;i<8;i++){
      const x=-5.053+i*.203+.085*roll(),z=1.625+.216*j+.129*roll();
      if(z>3.161&&z<4.962&&x< -4.432)continue;
      const y=heapAt(load,x,z);
      if(y===undefined)continue;
      const r=.059+.033*roll();
      p.set(x,y+.33*r,z).applyMatrix4(inverse);
      potato(kit,p.x,p.y,p.z,r,roll()*PI,colors[(2*i+3*j)%7]);
    }
    if(j%4===3)yield;
  }
}

export function* spill(kit,group,m,load){
  const roll=randomSource(42713),pieces=[];
  for(let i=0;i<rows;i++){
    for(let j=0;j<4;j++){
      if(roll()<.17)continue;
      const lane=(j-1.5)*.276+.085*(roll()-.5);
      const r=.05+.021*roll(),angle=roll()*PI;
      const id='crop'+i+'/'+j;
      group(id);
      potato(kit,0,0,0,r,angle,colors[Math.floor(roll()*colors.length)]);
      const {a,b}=flight(m,load,lane,r);
      pieces.push({id,lane,r,a,b,start:i*pitch+.113+.068*roll(),spin:(roll()-.5)*20});
    }
    if(i%5===4)yield;
  }
  return pieces;
}

// Each group climbs in front of its own cleat, then separates at the
// end roller. The time of flight comes from the actual two axle planes.
export function carry(joints,pieces,travel,moving){
  for(const f of pieces){
    const {id,a,b,r,lane,start,spin}=f;
    const p=joints[id],d=(start+travel)%(rows*pitch),t=(d-length)/speed;
    if(t<=0){
      p.position.set(d,.816*r,lane);
      p.rotation.set(0,0,0);
    }else if(moving&&t<a.t+b.t+.154){
      const rest=max(0,(t-a.t-b.t)/.154);
      if(t<a.t)a.at(t,0,p.position);
      else b.at(min(b.t,t-a.t),2.1*r*rest,p.position);
      p.rotation.set(spin*t*.369,0,spin*t);
    }else{
      // Inactive pieces rest inside the opaque lower feed housing.
      p.position.set(.157,.224,0);
    }
  }
}
