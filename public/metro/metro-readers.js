import { facilities } from './seoul-facilities.js';

// Fit a representative bank to the hall. Counts describe a whole station,
// not one entrance. Keep a wide passage at the left end of the bank.
export function readerTypes(station,line) {
  const counts=!station.regional && facilities[station.name]?.gate?.[line];
  const [arms=0,flaps=0,open=0,wide=0]=counts || [];
  const n=arms+flaps+open, types=[];
  for(let i=0;i<5;i++) {
    const sample=(i+.5)*n/5;
    types.push(sample<arms?'tripod':sample<arms+flaps || !n?'flap':'open');
  }
  if(wide) types[4]='wide';
  return types;
}
export const pitch=1.43;
export const laneAt=x=>Math.max(-2,Math.min(2,Math.round(x/pitch)));

export function createReaders({T,root,mesh,shell,lights,station,line,H,gate}) {
  const types=readerTypes(station,line.id);
  const ink=0x1a2227, alloy=0x8394a0, chrome=0xc2caca, seal=0x455159;
  const lanes=[];
  // Recessed readers, service panels, rubber kick plates and diagonal
  // arrow LEDs face both the entry and the exit approaches.
  for(let i=0;i<=5;i++) {
    const x=(i-2.5)*pitch;
    shell.push([.405,.035,1.595,x,H+.119,gate,seal],[.394,.085,1.62,x,H+.05,gate,ink],[.385,.845,1.51,x,H+.51,gate,alloy],
      [.411,.038,1.66,x,H+.933,gate,seal],[.412,.047,1.675,x,H+.972,gate,chrome],
      [.324,.013,1.51,x,H+1.002,gate,ink]);
    for(const s of [-1,1]) {
      shell.push([.012,.59,1.2,x+s*.195,H+.485,gate,seal],
        [.014,.572,1.174,x+s*.196,H+.485,gate,alloy],
        [.044,.045,.47,x+s*.196,H+.68,gate,ink],
        [.356,.765,.053,x,H+.513,gate+s*.779,chrome],
        [.348,.306,.037,x,H+.774,gate+s*.819,ink],
        [.212,.042,.025,x,H+.316,gate+s*.816,seal],
        [.31,.051,.398,x,H+1.028,gate+s*.554,seal,s*.09],
        [.287,.029,.38,x,H+1.06,gate+s*.554,ink,s*.09],
        [.215,.012,.185,x,H+1.084,gate+s*.604,0x2764a5,s*.09],
        [.108,.01,.07,x,H+1.096,gate+s*.604,0xdcebf4,s*.09],
        [.236,.09,.135,x,H+1.09,gate+s*.366,ink,s*.28]);
      lights.push([.17,.046,.009,x,H+1.096,gate+s*.438,0x74c9e5,s*.28]);
      if ((s<0 && i===5) || (s>0 && i===0)) {
        for(const d of [-1,1]) lights.push([.033,.214,.012,x,H+.774,gate+s*.84,0xff4239,0,0,d*.785]);
      } else {
        lights.push([.035,.171,.012,x,H+.759,gate+s*.84,0x47ff89]);
        for(const d of [-1,1]) lights.push([.039,.111,.012,x+d*.037,H+.81,gate+s*.84,0x47ff89,0,0,d*.785]);
      }
    }
  }
  for(const side of [-1,1]) {
    const x=side*4.12;
    shell.push([.725,.063,.076,x,H+.97,gate,chrome],[.725,.063,.076,x,H+.21,gate,chrome]);
    for(let j=-2;j<=2;j++) shell.push([.031,.76,.038,x+j*.135,H+.59,gate,alloy]);
  }
  for(const [i,type] of types.entries()) {
    const x=(i-2)*pitch, group=new T.Group();
    group.position.set(x,H,gate);
    group.name='metro-reader-'+type;
    root.add(group);
    if(type==='tripod') {
      const axle=new T.Group();
      axle.position.set(-.48,.78,0);
      axle.rotation.z=-Math.PI/4;
      group.add(axle);
      const rotor=new T.Group();
      axle.add(rotor);
      shell.push([.194,.253,.326,x-.473,H+.789,gate,seal,0,0,-.36]);
      for(let j=0;j<3;j++) {
        const arm=new T.Group();
        arm.rotation.x=j*Math.PI*2/3;
        rotor.add(arm);
        mesh(arm,[[.88,.049,.049,.311,.311,0,chrome,0,0,Math.PI/4],
          [.067,.051,.051,.578,.578,0,0xf0b129,0,0,Math.PI/4]]);
      }
      lanes.push((v,d)=>{rotor.rotation.x=v*d*2*Math.PI/3;});
    } else if(type==='open') lanes.push(()=>{});
    else {
      const leaves=[];
      for(const s of [-1,1]) {
        const leaf=mesh(group,[[.467,.485,.055,-s*.245,0,0,0x23699b],
          [.048,.414,.067,-s*.491,0,0,0x19435b],
          [.47,.03,.061,-s*.24,.208,0,0x68b7d4]]);
        leaf.position.set(s*.527,.624,0);
        leaves.push(leaf);
      }
      lanes.push(v=>{for(const leaf of leaves) leaf.scale.x=1-.983*v;});
    }
  }
  return {types,update(lane,amount,z,direction) {
    for(let i=0;i<5;i++) {
      const progress=types[i]==='tripod'?Math.max(0,Math.min(1,.5+direction*z/.94)):amount;
      lanes[i](i===lane+2 && amount>0?progress:0,direction);
    }
  }};
}
