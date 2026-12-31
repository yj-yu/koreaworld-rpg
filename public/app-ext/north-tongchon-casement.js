import {backDoor,bays,floor,half,inset,row,slot,width} from './north-tongchon-row.js';
import {balcony} from './north-tongchon-balcony.js';

const cream=0xe7e6dc;
function pane(k,x,y,z,i,j){
  const w=1.146;
  const paint=(i+j)%4===1?0x71978e:0xc9cac1;
  k.box(x,y-.053,z+.144,w+.282,.123,.309,0xc1beb1);
  k.box(x,y+1.976,z+.123,w+.232,.134,.277,cream);
  for(const d of [-1,1])k.box(x+d*.607,y+.95,z+.111,.106,1.921,.219,cream);
  for(const h of [.48,1.802])k.box(x,y+h,z+.132,w,.071,.102,paint);
  k.box(x,y+.946,z+.119,.055,1.916,.083,paint);
  if((i*13+j*11)%7<2){
    const g=(u,h)=>[x+.544-.422*u,y+.511+1.24*h,z+.145+.362*u];
    k.face(g(1,0),g(0,0),g(0,1),g(1,1),0x64767a);
    for(let d=0;d<2;d++){
      const [b,h,p]=g(d,0);k.box(b,h+.624,p,.043,1.278,.048,paint);
      const [l,m,n]=g(1,d),[a,t,r]=g(0,d);
      k.face([l,m,n],[a,t,r],[a,t+.068,r],[l,m+.068,n],paint);
    }
  }
}
function back(k,x,j,i){
  const door=!j&&backDoor(i);
  const w=door?1.614:1.188,y=door?.304:1.061+j*floor,h=door?2.341:1.743;
  const z=-half-.104;
  for(let d=-1;d<=1;d++)k.front(x+d*w*.5,y+h*.5,z,.065,h,0xc9cdbe);
  k.box(x,y+h,z,w+.173,.069,door?1.049:.271,cream);
  if(door){
    k.box(x,y*.5,z,w+.36,y,.609,0x898478);
    k.box(x,.771,z,w,.846,.095,0x63796e);
  }else k.front(x,y+.491,z-.003,w,.065,0xb1b3a9);
}
export function* facing(k){
  k.place(row.x,row.y,row.z,row.angle);
  for(let i=0;i<bays;i++){
    const x=slot(i);
    for(let j=0;j<3;j++){
      const y=j*floor;
      if(inset(j,i))balcony(k,x,y,half,i,j);
      else pane(k,x,y+1.037,half,i,j);
      back(k,x,j,i);
    }
    yield;
  }
  for(const d of [-1,1]){
    k.box(d*(width*.5-.317),5,half+.15,.092,9.066,.104,0x878b88);
    for(let i=0;i<7;i++)k.box(d*(width*.5-.317),.871+i*1.369,half+.104,.133,.068,.238,0x585e60);
  }
  k.place(0,0,0,0);
}
