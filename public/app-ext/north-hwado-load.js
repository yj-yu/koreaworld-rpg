// Filled sacks settle against each other. The pinched ends
// spread a little wider than the crown where the cloth folds over.
import {beam,salt,random} from './north-hwado-paint.js';

const canvas=[230,260,275,54],fabric=[[5,260,103,54],[117,260,103,54]];
const grain=[0xf1eada,0xebe2d3,0xe2d5be,0xe7dfd1,0xf6eee0];
const edge=[[-.72,1],[.72,1],[1,.67],[1,-.66],[.691,-1],[-.73,-1],[-1,-.68],[-1,.693]];
const board=0x876143,cut=0xad845b,iron=0x55493a;

function sack(k,x,y,z,seed){
  const r=random(seed*917),c=grain[seed%5],print=fabric[seed%2];
  const w=.397+.018*r(),d=.221+.013*r();
  const drift=(r()-.5)*.097,yaw=(r()-.5)*.151;
  const p=(i,a,h)=>{
    const [b,l]=edge[i%8];
    const u=w*a*b,v=d*a*l;
    return [x+u-v*yaw+drift*h,y+h,z+v+u*yaw];
  };
  const cap=i=>p(i,.815,.247);
  for(let i=0;i<8;i++){
    const j=i+1,a=p(i,1,.112),b=p(j,1,.112);
    k.face(p(i,.833,0),p(j,.833,0),b,a,c,salt,.66);
    k.face(a,b,cap(j),cap(i),c,i%4?salt:print,.831);
  }
  k.face(cap(0),cap(1),cap(4),cap(5),c,print);
  for(const [a,b,c,d] of [[1,2,3,4],[5,6,7,0]]){
    k.face(cap(a),cap(b),cap(c),cap(d),0xe5dcc6,salt);
    const f=i=>p(i,1.055,.163);
    k.face(p(b,1,.114),p(c,1,.114),f(c),f(b),0xdacaaa,salt);
  }
}

// The back racks carry spare boards for the sluices. At the
// loading end two skids carry a short stack of filled sacks.
function pile(k,x,z,n){
  for(const a of [-1,0,1])
    k.box(x+a*1.286,.188,z,.115,.154,1.621,board);
  for(let j=0;j<7;j++){
    k.box(x,.287,z+(j-3)*.23,3.546,.064,.204,j%2?cut:board,beam);
  }
  let seed=n<0?21:54;
  for(let i=0;i<(n<0?3:4);i++){
    for(let j=0;j<3;j++){
      const last=i===(n<0?2:3);
      const count=(last?3:4)-(last&&j===2&&n<0?1:0);
      for(let a=0;a<count;a++){
        const u=x+(a-(count-1)*.5)*.849+(i%2?.025:-.017);
        sack(k,u,.318+i*.236,z+(j-1)*.467,seed++);
      }
    }
  }
}

function rack(k,x,z,id,turn){
  const y=id===3?.705:id%2?.977:1.415;
  for(const i of [-1,1])k.box(x+1.762*i,.201,z,.239,.195,1.425,board,beam);
  const shade=id%2?0x8e7455:0xb59a71;
  k.box(x,.298+y*.5,z,4.64,y,1.289,shade,beam,.764);
  for(const i of [-1,1]){
    const u=x+i*2.331;
    for(let j=1;j<5;j++){
      const a=.294+j*y/5;
      k.face([u,a,z+.64],[u,a,z-.64],[u,a+.021,z-.64],[u,a+.021,z+.64],iron);
    }
    const a=x+i*1.784;
    for(const m of [-1,1]){
      k.front(a,.301+y*.5,z+m*.659,.069,y+.013,iron);
      k.front(a+i*.094,.301+y*.5,z+m*.659,.028,y+.013,cut);
    }
    const b=y+.307;
    k.face([a-.034,b,z+.659],[a+.034,b,z+.659],
      [a+.034,b,z-.659],[a-.034,b,z-.659],iron);
  }
  if((id===2)!==turn)return;
  const c=id===3?0x6b8683:id?0x849476:0xaeada3;
  const n=turn?-1:1;
  const point=(i,j)=>{
    const u=j===0?.748:.695;
    const h=j===0?.072+.12*i*i:.522-.13*i*i;
    return [x+i*2.385,y+h,z+u*n];
  };
  for(const i of [-1,1]){
    const a=point(i,0),b=point(i,1);
    k.face(a,b,[a[0],b[1]-.042,z-.699*n],[a[0],y+.141,z-.622*n],c,canvas,.753);
  }
  for(const i of [-1,0]){
    k.face(point(i,0),point(i+1,0),point(i+1,1),point(i,1),c,canvas);
    const a=point(i,1),b=point(i+1,1);
    k.face(a,b,[b[0],b[1]-.042,z-.699*n],[a[0],a[1]-.042,z-.699*n],c,canvas,.847);
  }
}

export function* stacks(k,at,n,v,near){
  for(let j=0;j<4;j++){
    const w=v+(j-1.5)*1.757;
    if(near&&j===3){
      const u=n*3.144;
      pile(k,u,w,n);
      at(u,w,3.548,1.647,n<0?1.052:1.304);
    }else{
      rack(k,3.691*n,w,j,n===1?v<0:v===0);
      at(3.691*n,w,4.773,1.453,j===3?1.214:j%2?1.491:1.923);
    }
    if(j%2===1)yield;
  }
}
