import {source} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {pine} from './north-phungdok-plants.js';
import {branch} from './north-phungdok-paint.js';
import {gates} from './north-phungdok-walls.js';

const {sin,cos}=Math;
const poplars=[[-79.4,-21,6.99],[-75.3,-10.1,5.87],[-58.9,-10.22,5.74],
  [-34.4,-7.355,6.81],[-18.343,-6.881,5.416],[11.069,-6.14,5.771],
  [20.18,-14.281,7.14],[31.428,-14.779,7.416],[31.24,-21.68,6.058],
  [-73,-70.737,8.2],[-55.46,-70.21,7.42],[-43.47,-69.5,8.617],
  [-23.858,-68.17,7.25],[-8.273,-67.633,7.08],[9.555,-67.184,6.718],
  [43.447,-71.943,7.427],[66.26,-72.502,8.438],[82.1,-64.713,7.426],
  [-81.73,-45.915,6.17],[-39.437,-41.523,5.419],[-1.755,-38.948,6.333],
  [31.849,-39.181,5.68],[48.91,-35.288,6.17],[87.414,-40.26,6.673]];
const bark=0x6b5b47;

// At each tip, let three tilted sprays meet the actual end of the branch.
function spray(k,x,y,z,theta,w,h,flat,shade){
  for(let i=0;i<3;i++){
    const a=theta+i*2.078,c=cos(a),s=sin(a);
    const pt=(u,b,d)=>[x+w*(c*u-s*d),y+h*b,z+w*(s*u+c*d)];
    const p=i===1?.833:.566,t=i===2?.144:.671;
    k.face(pt(-.9,-p,-.554),pt(.911,-p,-.554),
      pt(.77,t,.388),pt(-.757,t,.388),shade,flat,.65);
  }
}

function crown(k,x,y,z,h,r,fine){
  const n=fine?7:10;
  const width=fine?h*.028:h*.021;
  const pale=fine?0xd5d1b9:0xdad5cb;
  k.barrel(x,z,[[y-.161,width*1.5,pale],[y+h*.166,width,bark],
    [y+h*.455,width*.811,bark],[y+h*.887,width*.252]],6);
  const tips=[];
  for(let i=0;i<n;i++){
    const t=i*2.394+r()*.124,q=i/(n-1);
    const d=(fine?.338:.196)*h*(1-.78*q)*(.813+r()*.215);
    const u=x+cos(t)*d,v=z+sin(t)*d;
    const b=y+h*((fine?.577:.483)+q*(fine?.361:.479)+r()*.086);
    rod(k,[x,y+h*(.287+q*.536),z],[u,b,v],width*(.338-.18*q),bark);
    if(i%2===0){
      const bend=[x+(u-x)*.67,b-h*.049,z+(v-z)*.67];
      const rise=h*(fine?.093:.116);
      rod(k,[u,b,v],[u+sin(t)*rise*.644,b+rise,v+cos(t)*rise*.603],width*.121,bark);
      rod(k,[u,b,v],[bend[0],b+rise*.704,bend[2]],width*.084,bark);
    }
    tips.push([u,b,v,t,h*(fine?.313:.189),h*(fine?.369:.271)]);
  }
  return tips;
}

function evergreen(k,x,y,z,h,r){
  k.barrel(x,z,[[y-.21,.084,bark],[y+h*.877,.021]],6);
  for(let i=0;i<8;i++){
    const t=i*2.4+r()*.392,d=h*(.241-.027*i),b=y+h*(.245+i*.097);
    const u=x+d*cos(t),v=z+d*sin(t);
    rod(k,[x,b-.371,z],[u,b,v],.024,bark);
    spray(k,u,b,v,t,h*.199,h*.219,pine,0xfffced);
  }
}

export function* orchard(k,read,block,homes){
  const r=source(173659),buds=[];
  k.place(0,0,0,0);
  for(const [x,z,h]of poplars){
    const y=read(x,z);
    buds.push(crown(k,x,y,z,h,r,false));
    block(x,y-.189,z,.354,.354,h*.907);
    yield;
  }
  for(const [i,[x,z,,h]]of homes.entries()){
    const u=x+(gates[i]>0?-1:1)*(4.58+1.134*r());
    const v=z+7.443;
    if(i%4===0)evergreen(k,u,h-.113,v,2.864+r()*.493,r);
    else buds.push(crown(k,u,h-.113,v,3.587+1.105*r(),r,true));
    block(u,h-.142,v,.314,.313,2.946);
    yield;
  }
  return buds;
}
export function* foliage(k,all){
  k.place(0,0,0,0);
  for(const crown of all){
    for(const [i,p]of crown.entries()){
      spray(k,...p,branch,[0xe2e8d9,0xf9f1c8,0xe2e0ce,0xf0efd7][i%4]);
    }
    yield;
  }
}
