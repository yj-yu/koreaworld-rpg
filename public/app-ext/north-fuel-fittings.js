import {rod} from './north-moorings.js';
import {lip} from './north-fuel-apron.js';

const black=0x32362d,steel=0xa3a699,coat=0x436654;
const {sin,cos,PI}=Math;

// Coordinates relative to the midpoint between axles of the roadster.
export function* fittings(k,x,z){
  const p=(a,y,b=0)=>[x+a,lip+.365+y,z+b];
  const bar=(a,b,r,c)=>rod(k,p(...a),p(...b),r,c);
  for(const d of [-1,1]){
    const u=d*.539;
    bar([u,0,-.074],[u,0,.074],.032,steel);
    const arc=(i,t=0)=>[u+.395*d*cos(i*PI/20),.395*sin(i*PI/20),t];
    for(let i=d===1?6:1;i<18;i++){
      bar(arc(i),arc(i+1),.012,steel);
      for(const v of [-.029,.029])bar(arc(i,v),arc(i+1,v),.017,coat);
      if(i%4===1)yield;
    }
    for(const t of [-.053,.053])bar([u,0,t],arc(d===1?16:3,t*.6),.008,steel);
    yield;
  }
  bar([-.074,-.049,-.073],[.005,.069,-.082],.016,steel);
  k.box(...p(.005,.082,-.144),.089,.035,.137,black);
  k.box(...p(-.919,.128),.041,.116,.069,black);
  k.box(...p(-.944,.143),.016,.061,.062,0xba1c16);
  for(const t of [-.137,.137]){
    bar([.539,0,.046*Math.sign(t)],[.594,.386,t],.008,black);
    bar([.413,.388,t],[.611,.388,t],.015,black);
  }
  yield;
  for(const t of [-.11,-.054,0,.054,.11])bar([.631,.399,t],[.631,.629,t],.005,black);
  for(const y of [.437,.481,.539,.58]){
    bar([.637,y,-.167],[.637,y,.167],.005,black);
    for(const t of [-.167,.167])bar([.395,y,t],[.637,y,t],.005,black);
  }
  yield;
  bar([.607,.409],[.66,.343],.014,steel);
  k.box(...p(.673,.352),.092,.079,.085,black);
  k.box(...p(.723,.352),.019,.065,.069,0xe5dcb0);
  bar([.224,.71,-.2],[.108,.682,-.147],.009,steel);
  bar([.194,.692,-.182],[.427,.565,-.221],.005,black);
  bar([.427,.565,-.221],[.374,.328,-.069],.005,black);
  yield;
}
