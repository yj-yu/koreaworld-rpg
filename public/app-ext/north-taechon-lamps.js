import {shaft} from './north-pegae-tube.js';
import {board,flag,globe,pedestrian} from './north-taechon-paint.js';

const white=0xeae8d9,steel=0x849693,bronze=0x425856,red=0xaa342b;
const {PI,sin,cos}=Math;
function glass(k,x,y,z,size){
  const p=(i,j)=>{
    const a=-i*PI/3,b=(j-2.5)*.58,r=size*cos(b);
    return [x+r*cos(a),y+size*sin(b),z+r*sin(a)];
  };
  for(let i=0;i<6;i++){
    for(let j=0;j<5;j++){
      k.face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),0xffeec7,globe,.91);
    }
    k.face(p(i+1,0),p(i,0),[x,y-size,z],null,white,globe);
    k.face(p(i,5),p(i+1,5),[x,y+size,z],null,white,globe);
  }
}

// Five opal globes in a shallow crown. The paired arms are swept
// back a little to put the centre globe above the white spindle.
export function lamp(k){
  k.barrel(0,0,[[-.199,.243,0x8c958c],[.271,.202,white],[.617,.141,steel],
    [.707,.148,white],[5.661,.077,bronze],[5.796,.132,white],[6.14,.041]],7);
  for(const u of [-1,1])for(const v of [-1,1]){
    const x=.621*u,z=.41*v;
    shaft(k,[0,5.39,0],[x,5.844,z],.061,steel,5,.043);
    shaft(k,[x,5.827,z],[x,6.012,z],.059,bronze);
    glass(k,x,6.163,z,.194);
  }
  glass(k,0,6.349,0,.258);
}
export function crossing(k){
  k.barrel(0,0,[[-.173,.149,white],[.21,.12,steel],[.32,.058,white],[2.992,.052]],6);
  k.box(0,2.567,.077,.793,.791,.068,steel);
  k.front(0,2.567,.116,.777,.779,0xffffff,pedestrian);
}

export function panel(k,index){
  k.box(0,.133,0,1.29,.473,.394,0x898981);
  for(const s of [-1,1]){
    k.box(s*.507,.507,0,.084,.631,.14,bronze);
    k.box(s*.615,1.714,0,.072,2.394,.184,white);
    const pt=(x,y)=>[s*x,y,0];
    shaft(k,pt(.609,2.834),pt(.524,3.053),.065,red,5);
    shaft(k,pt(.533,3.042),pt(.26,3.177),.064,red,5);
    k.face([-s*.599,.557,s*.091],[s*.599,.557,s*.091],
      [s*.599,2.93,s*.091],[-s*.599,2.93,s*.091],0xffffff,board[index]);
  }
  k.box(0,1.738,0,1.196,2.37,.163,red);
  k.box(0,3.177,0,.611,.126,.12,red);
  k.box(0,.492,0,1.29,.094,.238,white);
}
export function banner(k,j){
  k.barrel(0,0,[[-.154,.14,steel],[.17,.131,bronze],[.26,.04,white],[3.34,.034]],5);
  function edge(t,h){
    const a=t*6.93+j+.74*h;
    return [.032+.859*t,2.388+.89*h-.39*t*t+.041*t*sin(a),.161*t*sin(a)];
  }
  for(let i=0;i<7;i++){
    const a=i/7,b=(i+1)/7;
    k.face(edge(a,0),edge(b,0),edge(b,1),edge(a,1),0xfadedd,
      [flag[0]+a*flag[2],flag[1],flag[2]/7,flag[3]],.88);
  }
}
