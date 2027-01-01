import {rod} from './north-moorings.js';

export const black=0x282526,steel=0xa1a3a2,paint=0x254247;
const tan=0x7c5238,{sin,cos,PI}=Math;
const both=[-1,1];
export function wheel(k){
  const n=28;
  const p=(i,r,z)=>[r*cos(i*2*PI/n),r*sin(i*2*PI/n),z];
  const profile=[[.291,-.017,steel],[.302,-.021,0x777d80],
    [.307,-.023,0x4d423b],[.334,-.018,black],[.341,0,black],
    [.334,.018,0x4d423b],[.307,.023,0x777d80],[.302,.021,steel],
    [.291,.017,0x575b59],[.291,-.017]];
  for(let i=0;i<n;i++){
    for(let j=0;j<profile.length-1;j++){
      const [r,d,col]=profile[j],[q,t]=profile[j+1];
      k.face(p(i,r,d),p(i+1,r,d),p(i+1,q,t),p(i,q,t),col,null,.83);
    }
    for(const s of both){
      const a=i+s*2;
      k.face(p(i,.29,0),p(i+.054,.29,0),p(a+.921,.015,s*.032),p(a,.015,s*.032),steel);
    }
  }
  k.box(0,0,0,.041,.042,.113,0x939784);
  k.box(.249,0,0,.025,.062,.017,0xdf8c2c);
  k.box(-.249,0,0,.025,.062,.017,0xe8d49e);
  k.box(0,.278,0,.008,.036,.012,steel);
}
function mudguard(k,x,y,start){
  const p=(t,w,r)=>[x+r*cos(t),y+r*sin(t),w];
  for(let i=0;i<15;i++){
    const a=start+i*.184,b=a+.184;
    k.face(p(a,-.034,.371),p(a,.034,.371),p(b,.034,.371),p(b,-.034,.371),paint);
    for(const d of both){
      const z=d*.034;
      k.face(p(a,z,.371),p(a,z,.348),p(b,z,.348),p(b,z,.371),0x536466);
    }
  }
}
export function roadster(k){
  const top=[-.185,.808,0],hub=[-.033,.286,0],bar=[.383,.805,0];
  const low=[.431,.682,0];
  for(const end of [top,low])rod(k,hub,end,.021,paint);
  rod(k,top,bar,.017,paint);
  rod(k,low,bar,.024,paint);
  for(const d of both){
    const p=[-.536,.341,.047*d];
    rod(k,p,[-.03,.286,.035*d],.012,paint);
    rod(k,p,top,.01,paint);
    rod(k,p,[-.689,.762,.073*d],.008,paint);
    rod(k,p,[-.897,.409,.038*d],.005,steel);
    rod(k,[-.716,.764,.073*d],[-.319,.764,.073*d],.008,black);
    rod(k,[-.319,.764,.073*d],top,.008,black);
  }
  mudguard(k,-.536,.341,.337);
  rod(k,top,[-.213,.879,0],.013,steel);
  k.box(-.233,.884,0,.184,.062,.177,tan);
  k.box(-.111,.89,0,.115,.036,.089,tan);
  k.box(-.887,.49,0,.026,.082,.069,0xa32621);
  k.box(-.274,.316,.068,.592,.106,.032,0x304548);
  k.box(-.278,.339,.086,.509,.008,.004,steel);
  k.box(-.044,.287,.064,.185,.214,.042,paint);
  k.box(-.536,.79,0,.42,.043,.263,0x6b5136);
  k.box(-.539,.901,0,.383,.204,.288,0xb68b61);
  k.box(-.539,.993,0,.395,.041,.301,0xb98951);
  for(const d of both)k.box(-.532+.115*d,.89,0,.019,.262,.313,0x554637);
}

export function crank(k){
  rod(k,[0,0,-.128],[0,0,.128],.016,black);
  for(const d of both){
    rod(k,[0,0,.12*d],[.156*d,0,.12*d],.011,steel);
    rod(k,[.156*d,0,.12*d],[.156*d,0,.196*d],.012,black);
  }
}

export const grips=[-.338,.735,.24];
export function steering(k){
  const post=[-.226,.677,0];
  rod(k,[-.112,.37,0],post,.014,steel);
  mudguard(k,0,0,-.042);
  k.box(-.043,.541,0,.153,.123,.094,steel);
  k.box(.042,.541,0,.031,.109,.081,0xe1d99a);
  for(const s of both){
    const z=.059*s;
    rod(k,[0,0,z],[-.061,.148,z],.014,paint);
    rod(k,[-.061,.148,z],[-.133,.385,.019*s],.016,paint);
    rod(k,[0,0,z],[-.337,.113,.038*s],.005,steel);
    const p=[-.24,.752,.171*s];
    rod(k,post,p,.013,steel);
    rod(k,p,[grips[0]-.038,grips[1]-.008,.267*s],.017,black);
    rod(k,[-.302,.712,.203*s],[-.171,.715,.174*s],.007,steel);
    rod(k,[-.171,.715,.174*s],[-.059,.387,.016*s],.004,black);
  }
  k.box(-.24,.776,-.143,.061,.033,.061,steel);
}
