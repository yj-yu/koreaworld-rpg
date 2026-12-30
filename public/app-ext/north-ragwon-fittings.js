// Low lighting on the esplanade. The pale cages use the same amber
// emitter as the porch lamps so no point lights survive a district hop.
import {rod,ring} from './north-moorings.js';
import {bend,beachY,quayY} from './north-ragwon-quay.js';
import {bulb,wood,pebble,lace,straw} from './north-ragwon-paint.js';
const dark=0x454a50,steel=0x777971;

function lamp(k,x,y,z,block){
  k.barrel(x,z,[[y-.23,.169,dark],[y+.248,.148,dark],[y+.36,.083,steel],[y+3.74,.042]],6);
  rod(k,[x,y+3.62,z],[x,y+4.01,z-.346],.044,dark);
  rod(k,[x,y+4.01,z-.346],[x,y+4.003,z-.865],.044,dark);
  k.box(x,y+3.93,z-.81,.33,.124,.546,steel);
  k.box(x,y+3.83,z-.81,.281,.101,.478,0xfffaea,bulb);
  block(x,y-.117,z,.318,.318,3.827);
}

function seat(k,block,x,y,z){
  const paint=0x986648;
  for(const a of [-.785,.785]){
    k.box(x+a,y+.108,z,.213,.643,.475,steel);
    k.box(x+a,y+.652,z-.223,.087,.604,.077,dark);
  }
  for(let i=0;i<3;i++){
    k.box(x,y+.452,z+.167-i*.159,2.13,.058,.143,paint,wood);
    k.box(x,y+.654+i*.129,z-.174,2.13,.111,.052,paint,wood);
  }
  block(x,y-.117,z,2.12,.544,1.051);
}

function lineBox(k,x,y,z){
  k.box(x,y+.061,z,.963,.14,.593,0x97673f);
  for(const t of [-1,1]){
    k.box(x,y+.235,z+.266*t,.965,.295,.052,0xf3f0e4,straw);
    k.box(x+.46*t,y+.235,z,.062,.295,.532,0xf3f0e4,straw);
  }
  for(let i=0;i<5;i++)k.barrel(x-.335+i*.17,z,[[y+.151,.101,0x274345],
    [y+.34,.1,0x2b5851],[y+.39,.071]],7);
}

export function* fittings(k,land,block){
  for(const x of [-51,-29,-14,7.41,26.86,51.88,69.5,94]){
    const v=bend(x)+6.68;
    lamp(k,x,land(x,v),v,block);
    yield;
  }
  for(const x of [-33,-15,27.7,60.8,86]){
    const v=bend(x)+16.13;
    seat(k,block,x,beachY(land,x),v);
    yield;
  }
  for(const x of [-39,-11,11,41,90]){
    const v=bend(x)+29.32,y=quayY(land,x);
    k.box(x,y+.071,v,.515,.152,.402,dark);
    k.barrel(x,v,[[y+.124,.164,dark],[y+.33,.128,steel],[y+.352,.216,dark],[y+.423,.214]],8);
    block(x,y,v,.512,.463,.521);
  }
  const x=6.85,z=bend(x)+26.43,y=quayY(land,x);
  k.box(x,y+.72,z,.09,1.452,.103,dark);
  k.box(x,y+.977,z,.798,.076,.149,dark);
  ring(k,x,y+.979,z-.163,.317,.097,true);
  block(x,y,z-.079,.813,.347,1.552);
  yield;
  for(const u of [-8.15,-7.09,8.53]){
    const v=bend(u)+26.61;
    lineBox(k,u,quayY(land,u),v);
    block(u,quayY(land,u),v,.992,.642,.492);
    yield;
  }
}

// One rack beside the landing, clear of both the central stairs and
// the path across them. The net sags between the two pegs.
export function gear(k,block,land){
  const y=quayY(land,13.16);
  for(const x of [11.62,14.71]){
    k.box(x,y+.674,84.58,.124,1.563,.111,0x8b6d53,wood);
    k.box(x,y+.044,84.58,.32,.138,.421,0xb1b7b0,pebble);
  }
  const p=(t,v)=>[11.621+t*3.09,y+1.346-1.11*t*(1-t)-v,84.58+v*.179];
  for(let j=0;j<5;j++){
    const a=j/5,b=(j+1)/5;
    k.face(p(a,.714),p(b,.714),p(b,0),p(a,0),0x7b917a,lace);
    rod(k,p(a,0),p(b,0),.017,dark);
    const [x,h,z]=p(a+.071,0);
    k.barrel(x,z,[[h-.11,.036,0xff9c4f],[h,.069,0xcd633b],[h+.098,.042]],6);
  }
  block(13.16,y,84.63,3.238,.295,1.631);
}
