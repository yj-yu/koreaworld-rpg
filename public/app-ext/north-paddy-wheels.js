import { pair,iron,alloy,nut,rust,soil,wet,edge } from './north-paddy-forge.js';

const {PI,cos,sin}=Math;
const upper=0x957c5c,band=0x584d42,red=0x9e3933;
export const rearY=.862,rearZ=-.857,frontY=.369,frontZ=1.094;

// Three slim rings leave gaps through to the field. Each blade spans
// the full width and presents a flat face to the water.
function cage(k,s){
  const {spindle,strut,pipe}=k;
  const y=rearY,z=rearZ,x=s*.919;
  for(const offset of [-.177,.142,.189]){
    const t=offset===.189?.81:.779;
    spindle(x+offset*s,y,z,s,[
      [-.014,t,upper],[.014,t,edge],[.014,t-.032,wet],[-.014,t-.032,soil],[-.014,t]],32);
  }
  spindle(x,y,z,s,[
    [-.25,0,wet],[-.25,.152,soil],[.15,.152,upper],[.16,.267,band],
    [.208,.267,soil],[.219,.246,upper],[.22,.157,wet],
    [.241,.138,soil],[.246,.087,edge],[.26,.086,wet],[.26,0]],16);
  const at=(a,r,u)=>[x+u*s,y+r*cos(a),z+r*sin(a)];
  for(let i=0;i<10;i++){
    const a=(i+.18)*.2*PI;
    const p=(r,u,d=0)=>at(a+d,r,u);
    strut(p(.182,.174),p(.783,.184),.067,.034,i%3?soil:upper);
    strut(p(.145,-.083),p(.771,-.18),.053,.038,wet);
    strut(p(.744,.007,-.036),p(.914,.007,.049),.027,.419,i%2?soil:upper);
    strut(p(.902,.007,.044),p(.916,.007,.051),.046,.417,i%3?wet:edge);
    strut(p(.754,-.119,-.172),p(.816,.115),.033,.03,band,[1,0,0]);
    pipe(p(.194,.217),p(.194,.24),.017,i%2?wet:alloy,6,nut);
  }
}

function tyre(k,s){
  const {spindle,strut,pipe}=k;
  const x=.726*s,y=frontY,z=frontZ;
  spindle(x,y,z,s,[
    [-.09,0,iron],[-.09,.249,wet],[-.103,.295,0x443d38],[-.078,.351,0x554a40],
    [-.045,.374,0x423b33],[.047,.374,wet],[.087,.35,0x463e3a],
    [.107,.302,0x574e44],[.096,.256,soil],[.097,.226,edge],
    [.119,.222,upper],[.119,.196,band],[.085,.176,red],[.09,.112,rust],
    [.125,.088,red],[.139,.067,0x85362d],[.139,0]],22);
  const point=(i,r,t=0,a=i*PI/9)=>[x+s*t,y+r*cos(a),z+r*sin(a)];
  for(let i=0;i<18;i++){
    const a=i*PI/9;
    strut(point(i,.373,-.072),point(i,.373,.072,a+.087),.051,.025,i%3?wet:soil,[0,cos(a),sin(a)]);
    if(i%3===0)pipe(point(i,.12,.089),point(i,.12,.116),.014,alloy,6,nut);
  }
}

export function wheels(k){
  for(const s of pair){
    cage(k,s);
    tyre(k,s);
    k.strut([s*.282,.611,.89],[s*.64,.45,1.078],.071,.079,alloy);
  }
  k.pipe([-.84,rearY,rearZ],[.84,rearY,rearZ],.113,iron,10);
  k.pipe([-.71,frontY,frontZ],[.71,frontY,frontZ],.062,wet);
  k.pipe([-.58,.431,1.217],[.58,.431,1.217],.017,rust);
}
