import {panes} from './north-unbong-print.js';

const chalk=0xf7f2e6,lip=0xd9d4c5,shadow=0x615955;
const rail=0x7e8681,iron=0x55565a;

// A painted window sits back from its casing. Two shallow returns
// catch the light from either end of the lane.
export function windowBay(k,x,y,z,w,h,variant){
  const a=x-w*.5,b=x+w*.5,l=y-h*.5,r=y+h*.5;
  k.front(x,y,z+.012,w+.182,h+.181,0xeee9da);
  k.front(x,y,z+.025,w,h,0xffffff,panes[variant%3]);
  for(const u of [a,b]){
    const c=u+(u<x?-.039:.039);
    k.face([c,l,z+.112],[u,l,z+.016],[u,r,z+.016],[c,r,z+.112],lip,null,.854);
    k.face([c-.025,l,z+.113],[c+.025,l,z+.113],[c+.025,r,z+.113],[c-.025,r,z+.113],chalk);
  }
  k.face([a,l,z+.021],[b,l,z+.021],[b,l,z+.228],[a,l,z+.228],0xb9b4a8);
  k.front(x,l-.032,z+.226,w+.201,.069,lip);
  k.face([a,r,z+.005],[b,r,z+.005],[b,r,z+.112],[a,r,z+.112],shadow);
}

function pot(k,u,y,z,i){
  const clay=i%2?0xad5939:0x6d7e77;
  k.barrel(u,z,[[y,.086,clay],[y+.147,.105,0xdba67c],
    [y+.181,.116,0x4f3e33],[y+.183,.085]],7);
  for(let a=0;a<9;a++){
    const b=a*2.395,t=.182*Math.cos(b),d=.182*Math.sin(b);
    const h=y+.385+.083*Math.sin(a*4.96);
    k.face([u,y+.158,z],[u+t*.56+d*.164,h-.042,z+d*.56-t*.164],
      [u+t,h,z+d],[u+t*.56-d*.164,h-.046,z+d*.56+t*.164],a%2?0x678355:0x54724d);
  }
}

function throwover(k,u,v,y,col){
  for(let n=0;n<7;n++){
    const p=(j,t)=>{
      const x=u+j*.108,fold=.023*Math.sin(4.83*j);
      return [x,y-.595*t+.018*Math.cos(j*2.65)*t,v+.053+fold*(.24+t)];
    };
    k.face(p(n,1),p(n+1,1),p(n+1,0),p(n,0),col,null,.818);
    k.face(p(n,0),p(n+1,0),[u+(n+1)*.108,y-.061,v-.098],
      [u+n*.108,y-.061,v-.098],col);
  }
}

export function balcony(k,x,y,width,colour,i,j){
  const z=4.764,a=x-width/2,b=x+width/2;
  const floor=y+.046,h=floor+.989;
  const low=4.786,front=5.251;
  windowBay(k,x,y+1.546,z,width-.47,1.674,i+j+2);
  k.box(x,floor-.072,4.966,width+.076,.182,.716,chalk);
  k.box(x,floor+.335,front,width,.636,.097,colour);
  k.box(x,floor+.665,front,width+.043,.074,.159,lip);
  k.box(x,h,front,width+.035,.047,.043,iron);
  for(const u of [a,b]){
    k.box(u,floor+.344,(front+low)/2,.104,.691,front-low,colour);
    k.box(u,h,(front+low)/2,.046,.044,front-low,rail);
  }
  for(let j=0;j<=14;j++){
    const u=a+j*width/14;
    k.face([u-.016,h-.297,front],[u+.016,h-.297,front],
      [u+.016,h,front],[u-.016,h,front],rail,null,.728);
  }
  if(j===0&&(i===0||i===2)){
    for(let a=0;a<3;a++)pot(k,x-.756+a*.398,floor+.703,front-.029,i+a);
  }
  if(j===1&&i%4===1||j===2&&i===3)throwover(k,x-.429,front,h+.043,i===1?0xa04239:0x477993);
}
