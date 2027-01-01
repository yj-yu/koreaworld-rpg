import {shaft} from './north-pegae-tube.js';

const needles=[
  [0x244537,0x325845,0x476547,0x557956],
  [0x203f37,0x315447,0x38664e,0x457a5d],
  [0x2e4939,0x406048,0x526e4a,0x6c8250]
];
const trees=[
  [-11.938,-19.052,4.18],[-10.873,-23.937,5.356],[-9.328,-25.095,3.45],
  [5.469,-25.961,4.176],[16.447,-15.63,4.923],[27.489,-18.913,5.561],
  [29.855,-19.538,3.051],[32.749,-26.33,5.726],[48.011,-18.596,3.662],
  [49.885,-19.563,4.992],[48.581,-7.441,4.445],[61.782,-35.964,3.332],
  [-19.831,4.841,4.752],[-24.451,6.882,4.881],[-29.118,4.515,5.713],
  [-781.946,7.49,5.339],[-779.307,9.367,4.134],[-775.982,8.717,6.461],
  [-792.24,-7.43,4.841],[-797.206,-6.43,5.341]
];

// New plantings on the cleared strip. The trees outside the yard
// are the regional forest, so only the path-side firs go in this mesh.
export function fir(k,H,id){
  const dye=needles[id%3],r=.055+H*.012;
  shaft(k,[0,-.236,0],[0,H*.92,0],r,0x543d2d,6,.04);
  for(let row=0;row<7;row++){
    const level=row/7,theta=1.197*row+id*.429;
    const h=H*(.238+.706*level),radius=H*(.229-.177*level);
    const n=8-row%3;
    const p=(angle,f,y)=>[radius*f*Math.cos(angle),h+y*H,-radius*f*Math.sin(angle)];
    const peak=[0,Math.min(h+.197*H,H),0],dark=[0,h-.023*H,0];
    for(let i=0;i<n;i++){
      const a=theta+(i+.5)*2*Math.PI/n;
      const length=1+.166*Math.sin(id+i*5.381+row);
      const u=p(a-Math.PI/n,.622,.005);
      const v=p(a+Math.PI/n,.622,.005);
      const mid=p(a,.836,.025);
      const tip=p(a+.048,length,-.056);
      const l=p(a-1.86/n,.983,-.047),b=p(a+1.86/n,.894,-.039);
      const c=dye[1+Math.min(2,Math.floor((row+i%2)/3))];
      k.face(u,mid,peak,null,c);
      k.face(mid,v,peak,null,dye[(row+4)%3+1]);
      k.face(u,l,mid,null,dye[1]);
      k.face(l,tip,mid,null,c);
      k.face(tip,b,mid,null,c);
      k.face(b,v,mid,null,dye[2]);
      k.face(tip,u,dark,null,dye[0]);
      k.face(v,tip,dark,null,dye[0]);
    }
  }
}
export function* firs(k,ground,block){
  for(const [i,[u,v,H]]of trees.entries()){
    const h=ground(u,v);
    k.place(u,h,v,0);fir(k,H,i);
    block(u,h-.167,v,.319,.332,H);
    yield;
  }
}
