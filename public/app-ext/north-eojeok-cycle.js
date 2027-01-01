// A roadster stands across the bay, with its rear valve facing the pump.
// Both the steel coupling and the rubber tube meet this wheel even
// when the animation is paused.
import {bicycle} from './north-parked-bike.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
const {cos,sin,PI}=Math;

export const yard={x:10.44,z:-8.892,angle:-27,floor:.123};
export const valve=[-.189,.106,.824];
const tie=0x715848,grey=0x687776,rail=0x425457,wood=0x996045;
const sides=[-1,1];

function parcel(k){
  // Pull a hemp cord tight around the gathered mouth of the bag.
  rings(k,[[0,.018,0,.119,.111],[0,.037,0,.24,.179,0x988468],
    [.033,.142,.009,.209,.18,0xdfd3ac],[0,.23,-.031,.18,.122,0xe1d7b8],
    [.041,.296,.008,.075,.061,0xd5c4a0],[.038,.322,.005,.049,.04,tie],
    [.058,.386,.01,.124,.077,0xd8cca2]],10);
  for(let i=0;i<6;i++){
    const a=i*1.047;
    rod(k,[.041,.318,.006],[.058+.1*cos(a),.39+.017*sin(i*7),.067*sin(a)],.014,0xbdb18f);
  }
}

function fenders(k){
  for(const s of sides){
    const x=.35+s*.539,z=valve[2];
    const point=(i,r,d)=>{
      const t=PI*(.315+i*.065);
      return [x-s*r*cos(t),.365+r*sin(t),z+d];
    };
    for(let i=0;i<11;i++){
      k.face(point(i,.392,-.043),point(i+1,.392,-.043),
        point(i+1,.392,.043),point(i,.392,.043),0x637678);
      for(const d of [-.043,.043])
        k.face(point(i,.392,d),point(i+1,.392,d),point(i+1,.373,d),point(i,.373,d),rail);
    }
    for(const d of [-.047,.047])rod(k,[x,.365,z+d],point(10,.376,d),.008,grey);
  }
  k.box(1.015,.922,.824,.128,.115,.124,rail);
  k.box(1.087,.922,.824,.022,.088,.096,0xe0d9b3);
}

function pack(k){
  k.place(yard.x,yard.floor,yard.z,yard.angle);
  bicycle(k,()=>0,.35,valve[2],0x889793);
  fenders(k);
  rod(k,valve,[-.189,.054,valve[2]],.009,0xb7a473);
  // The carrier has a folded olive rain cover with two straps.
  k.box(-.179,.855,.824,.412,.126,.242,0x51624a);
  k.box(-.185,.916,.824,.391,.097,.229,0x75805b);
  for(const x of [-.294,-.08]){
    k.box(x,.897,.824,.038,.16,.253,tie);
    k.box(x,.927,.692,.041,.033,.013,0xc1ad8a);
  }
  k.box(-.374,.783,.823,.019,.072,.079,0x932f22);
  // Spare tube, enamel tin and the keys under the saddle.
  const x=-.874,z=.812;
  k.box(x,.164,z,.61,.295,.431,0x805237);
  for(let j=0;j<3;j++){
    const u=z-.156+j*.156;
    k.box(x,.316,u,.666,.035,.148,0xb27c53);
  }
  for(const s of sides)for(let i=0;i<3;i++){
    k.box(x,.072+i*.095,z+s*.218,.612,.076,.034,wood);
  }
  k.barrel(x-.148,z,[[.334,.093,grey],[.367,.097,0xc4b292],
    [.451,.097,0xc0583f],[.471,.097,grey],[.481,.092]],11);
  for(let i=0;i<12;i++){
    const q=a=>[x+.093+.137*cos(a*PI/6),.355,z+.141*sin(a*PI/6)];
    rod(k,q(i),q(i+1),.022,0x303239);
  }
  rod(k,[x+.037,.379,z-.117],[x+.206,.379,z+.111],.011,grey);
}

function bench(k){
  for(const s of sides){
    const x=s*.811;
    k.box(x,.178,0,.216,.379,.423,0x8f948f);
    rod(k,[x,.24,-.177],[x,.835,-.264],.032,rail);
    k.box(x,.344,0,.106,.081,.499,rail);
  }
  for(let j=0;j<4;j++)k.box(0,.414,j*.126-.189,2.13,.064,.114,wood);
  for(let j=0;j<2;j++)k.box(0,.627+j*.145,-.203-j*.024,2.13,.13,.047,wood);
  for(const x of [-.812,.812])for(const y of [.634,.766]){
    k.box(x,y,-.18-(y-.634)*.181,.026,.026,.017,0xb4a891);
  }
}

export function* arcade(k,block,houses){
  pack(k);
  const {x,z,angle,floor}=yard;
  const a=angle*PI/180,c=cos(a),s=sin(a);
  const prop=(u,v,w,d,h)=>block(x+c*u-s*v,z+s*u+c*v,w,d,h+floor,angle);
  prop(.35,.824,1.812,.576,1.12);
  prop(-.874,.81,.647,.49,.48);
  k.place(x-.895*c-.29*s,floor,z-.895*s+.29*c,angle);
  parcel(k);
  prop(-.895,.29,.487,.382,.358);
  yield;
  for(const h of houses){
    // No seat narrows the path through the columns.
    const slot=(h.index%2?-1:1)*h.a*.858;
    for(const side of sides){
      const u=slot*side,v=side*(h.b-.908);
      const a=h.yaw*PI/180,C=cos(a),S=sin(a);
      k.place(h.u+C*u-S*v,.122,h.v+S*u+C*v,h.yaw+(side<0?180:0));
      bench(k);
      h.touch(u,v,2.134,.511,.967);
    }
    yield;
  }
}
