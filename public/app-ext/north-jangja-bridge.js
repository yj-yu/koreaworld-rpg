// The end elevations are inferred. The longer forward deck gets a
// shallow bowed wheelhouse and the stern gets a narrow balcony.
import {pivot,upper,roof,side} from './north-jangja-berth.js';
import {rod} from './north-moorings.js';
import {gold,white,glass,red} from './north-jangja-paint.js';

const zinc=0xe5e1d2,green=0x234341,slate=0x2d393d;
const arc=[[29.59,-4.16],[30.543,-4.162],[31.404,-3.956],
  [31.812,-3.237],[32.096,-2.152],[32.332,-1.087],[32.38,0]];
const line=[...arc,...arc.slice(0,-1).reverse().map(([x,z])=>[x,-z])];
function* forward(k){
  for(let j=0;j<line.length-1;j++){
    function p(i,y,d=0){
      const [x,z]=line[j+i];
      return [x+d*Math.max(0,(x-29.59)*.358),upper+y,pivot+z*(1+d*.171)];
    }
    function panel(y,h,d,q,c,t){
      k.face(p(1,y,d),p(0,y,d),p(0,h,q),p(1,h,q),c,t);
    }
    panel(-.28,-.177,-.077,.037,slate);
    panel(-.177,-.044,.037,.049,zinc,white);
    panel(-.044,1.042,.049,0,zinc);
    panel(1.042,1.19,0,.032,green);
    panel(1.19,2.419,.032,.298,0x91aaad,glass);
    panel(2.419,2.538,.298,.296,slate);
    panel(2.538,2.699,.296,.302,zinc,white);
    panel(2.699,2.997,.302,.279,zinc);
    rod(k,p(0,1.16,.038),p(0,2.484,.301),.045,green);
    k.face(p(0,2.997,.279),[29.59,upper+2.997,pivot],p(1,2.997,.279),null,zinc);
    k.face(p(1,-.28,-.077),[29.59,upper-.28,pivot],p(0,-.28,-.077),null,slate);
    if(j%4===3)yield;
  }
}

function aft(k){
  for(let i=0;i<6;i++){
    const z=pivot-4.151+1.384*i;
    k.box(-7.609,upper+1.269,z+.694,.22,2.918,1.397,green);
    k.box(-7.733,upper+1.459,z+.698,.074,1.939,1.218,0xb5cdce,glass);
    k.box(-7.782,upper+2.054,z+.691,.069,.081,1.216,zinc,gold);
    k.box(-9.126,upper+.36,z+.702,.066,1.026,.057,slate);
  }
  for(const h of [.12,.468,.835]){
    k.box(-9.128,upper+h,pivot,.066,.073,9.66,zinc);
    for(const s of side)k.box(-8.423,upper+h,pivot+4.807*s,1.436,.078,.074,zinc);
  }
}

export function* bridge(k){
  yield* forward(k);
  aft(k);
  yield;
  const x=29.248;
  k.barrel(x,pivot,[[roof,.445,green],[roof+.637,.337,zinc],
    [roof+.789,.138,zinc],[roof+2.226,.052,slate]],10);
  for(const s of side){
    rod(k,[x,roof+.117,pivot+s*1.453],[x,roof+1.426,pivot],.042,slate);
    k.box(x,roof+1.551,pivot+s*.497,.128,.099,1.061,zinc);
    k.box(x,roof+1.721,pivot+s*.96,.148,.288,.153,zinc,white);
  }
  k.box(x,roof+2.297,pivot,.129,.167,.129,0xf16142,red);
}
