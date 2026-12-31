import {frame} from './north-kimchaek-kit.js';

const ivory=0xeee7d6,stone=0xb3a995;
const curtains=[0xa3b9af,0xb29379,0xb7a69a,0xc0beb2,0xa3adb6];
function casing(k,x,y,w,h,wide=false,offset=0){
  // Thin faces let the original window and its room light show through.
  function front(a,b,c,d,col,v=.074){
    k.face([a,b,v],[c,b,v],[c,d,v],[a,d,v],col);
  }
  const a=x-w/2,b=x+w/2,t=y+h;
  const seed=Math.floor(Math.abs(x*15+y*13+offset));
  const shade=curtains[seed%5];
  front(a-.101,y-.092,b+.101,y+.023,stone);
  front(a-.091,t-.089,b+.091,t+.097,ivory);
  front(a-.071,y,a+.061,t,ivory);
  front(b-.061,y,b+.071,t,ivory);
  front(a+.061,t-.33,b-.061,t-.275,stone);
  for(let i=1,n=wide?4:3;i<n;i++){
    const u=a+i*w/n;
    front(u-.031,y,u+.031,t-.089,ivory,.089);
  }
  if(!wide&&seed%4!==1){
    for(const s of [-1,1]){
      const u=x+s*(w*.5-.071),v=u-s*(.249+.074*(seed%3));
      k.face([u,y,.053],[u-s*.169,y,.053],[v,t-.1,.053],[u,t-.1,.053],shade,null,.62);
    }
  }
  if(y<4.73)k.box(x,y-.063,.049,w+.264,.105,.297,ivory);
}
function run(k,u,v,angle,paint){
  const f=frame(k,[u,0,v],angle);
  paint(f);
}
export function* openings(k){
  for(const s of [-1,1]){
    run(k,-16.128+20.054*s,49.376,-s*90,f=>{
      for(let j=0;j<4;j++)for(const x of [-3.936,3.936]){
        casing(f,x,1.712+3.016*j,1.759,1.623);
      }
    });
    yield;
    run(k,23.653+10.186*s,50.604,-s*90,f=>{
      for(const x of [-4.531,0,4.531]){
        casing(f,x,.378,2.698,2.043,true);
        casing(f,x,3.498,2.187,1.517);
      }
    });
    for(const x of [-34.09,-30.23,-21.988,-18.08,-14.047,-10.036,-1.987,1.845]){
      run(k,x,49.376+s*8.042,s>0?0:180,f=>{
        for(let j=0;j<4;j++)casing(f,0,1.712+3.016*j,2.233,1.634,false,x*19);
      });
      yield;
    }
    run(k,23.653,50.604+s*7.152,s>0?0:180,f=>{
      casing(f,0,3.509,2.951,1.522);
    });
    for(const x of [-7.664,-3.958,3.958,7.664]){
      run(k,23.653+x,50.604+s*7.152,s>0?0:180,f=>{
        casing(f,0,.416,2.844,1.942,true);
        casing(f,0,3.578,2.151,1.45);
      });
    }
    yield;
  }
}
