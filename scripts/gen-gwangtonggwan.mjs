// Gwangtonggwan, west facade on Namdaemun-ro. The measured parcel and
// its original height stay in c_0_-1. See the asset manifest for photos
// and the extent of the reconstruction. All finishes here are original.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {decodeChunk} from '../src/chunk-format.js';
import {heightAt} from './bake-props.mjs';
import {displayAtlas,retailMesh} from './lib/myeong-retail.mjs';
import {installRetail} from './lib/retail-install.mjs';
import {splitPalette} from './lib/split-palette.mjs';

const id='gwangtonggwan',name='광통관',index=237;
const {sin,cos,PI,hypot,floor,round,min,max}=Math;
const read=file=>readFileSync('public/'+file);
const lot=decodeChunk(read('chunks/c_0_-1.bin')).buildings[index];
assert.equal(createHash('sha256').update(JSON.stringify(lot)).digest('hex'),
  'bbaed8401925816349afe21939e0a90f1ee144bdf9be5e6dc482854cb457cfec','review the parcel');
const x=456.47727,z=-135.70909,dem=heightAt(x,z);
const fixed=v=>+v.toFixed(4);
// Work in metres from the midpoint of the recessed west wall. The GLB
// and collision polygons share the parcel centre as their origin.
const X=441.95,Z=-132.85,ry=-Math.atan2(.5,18.9),c=cos(ry),s=sin(ry);
const here=(a,b)=>[(a-X)*c-(b-Z)*s,(a-X)*s+(b-Z)*c];
const world=(a,b)=>[fixed(X+c*a+s*b),fixed(Z+c*b-s*a)];
const [cx,cz]=here(x,z);
const ring=Array.from({length:22},(_,i)=>here(lot.pts[2*i],lot.pts[2*i+1]).map(fixed));
const porch=[...world(-1.15,0),2.7];
const grade=heightAt(porch[0],porch[1])-dem;
const main=ring.slice(0,9).filter((_,i)=>i!==6); // Collinear on the north pavilion.
const back=[ring[0],...ring.slice(9)];
const eaves=11.23,ridge=14.03,apex=17.05;
const rectangle=(l,r,a,b)=>[[l,a],[r,a],[r,b],[l,b]];
const coll=[],far=[];
function volume(plan,low,h,fall){
  const pts=plan.map(([a,b])=>[fixed(a-cx),fixed(b-cz)]);
  coll.push({pts,low:fixed(low),h:fixed(h),...fall&&{fall:fall.map(fixed)}});
}
function silhouette(l,r,a,b,y,h,tint){
  const u=(l+r)/2-cx,v=(a+b)/2-cz;
  far.push(['b',fixed(c*u+s*v),y,fixed(c*v-s*u),fixed(r-l),fixed(h-y),fixed(b-a),ry,tint]);
}

function texture(){
  const {cell,uv,png}=displayAtlas(256,256);
  const black=[0,0,0];
  const tint=(rgb,f)=>rgb.map(n=>min(255,max(0,round(n*f))));
  const grain=(i,j)=>((Math.imul(i+17,295075153)^Math.imul(j+53,521663717))>>>0)/4294967296;
  // Sixteen stretchers, thirty two courses. A thin lime joint, a dark
  // bed and a lighter arris keep the courses visible at walking distance.
  cell('brick',0,0,196,164,(u,v,i,j)=>{
    const row=floor(j/5),a=i+6*(row%2),col=floor(a/12)%16;
    const seed=grain(col,row),mortar=a%12===0 || j%5===0;
    const k=(.92+.16*grain(i,j))*(mortar?1:j%5===1?.83:j%5===4?1.06:1);
    return [tint(mortar?[137,99,89]:[101+33*seed,45+10*seed,42+12*seed],k),black];
  });
  // Glass and its warm night channel share muntin locations. Deep reveals
  // mask the upper corners of the arched panes in both lighting states.
  for(const [i,label] of ['lit','shaded','entry'].entries()){
    cell(label,196,i*84,60,84,(u,v,a,b)=>{
      const bright=i===2,dusk=i===1,sky=max(0,min(1,1.04-1.18*v-.061*floor(u*3)));
      const stripe=a%14===0 || (b%15===0 && v<.4);
      const light=.54+.31*(1-v)+.15*sin(3.2*u);
      const day=[40+27*sky,42+39*sky,41+47*sky];
      const glint=Math.exp(-(((u+.16*v-.37)/.087)**2));
      const k=(stripe?.81:1)*(bright?1.21:1)*(.84+.21*glint+.21*(1-v));
      const wash=dusk?.06:bright?1:.77;
      const night=bright?[244,200,130]:[227,181,124];
      return [tint(day,k),tint(night,wash*light*(stripe?.81:1)*(b>53 && a%29<13?.61:1))];
    });
  }
  cell('metal',0,164,116,92,(u,v,i,j)=>{
    const seam=j%4===0?.64:j%4===1?1.23:1;
    return [tint([82,76,74],seam*(.98+.09*grain(i,j)-.13*v)),black];
  });
  const palette={
    stone:[226,216,196],lip:[237,229,212],soffit:[158,145,124],ash:[193,181,163],
    granite:[139,135,124],base:[107,105,101],shade:[83,54,48],brickedge:[119,51,47],
    wood:[54,42,37],dark:[38,34,31],brass:[181,140,79],bronze:[87,70,51],
    hip:[123,115,107],seam:[76,72,68],cap:[55,54,54],iron:[82,84,84],
    roofing:[119,128,126],oculus:[31,37,41],trim:[195,189,168],glint:[175,184,180],
  };
  for(const [i,[key,color]] of Object.entries(palette).entries()){
    cell(key,116+16*(i%5),164+22*floor(i/5),16,22,(u,v,a,b)=>
      [tint(color,.973+.04*grain(a,b)+.014*(1-v)),black]);
  }
  return {uv,png};
}

const {uv,png}=texture();
const kit=retailMesh(id,cx,cz,{single:true,meshopt:false,receiveShadow:true,
  roughness:.61,metallic:.065,unitsPerMetre:800,detailWithin:190});
const {strip,face,roof,detail}=kit;
// Constant UVs on curved mouldings let adjacent triangles reuse the
// same pivot and prevent a repeated radial pattern around the oculi.
const fill=(pts,style)=>face(pts,uv(style,.5,.5,.5,.5));
const closed=plan=>plan.map((p,i)=>strip(p,plan[(i+1)%plan.length]));
const section=(w,l,r,d,D)=>[[r,D],[l,D],[l,d],[r,d]].map(([u,v])=>{
  const [a,,b]=w.p(u,0,v);
  return [a,b];
});
function band(w,l,r,y,Y,d,D,color='stone',top='lip',under='soffit'){
  w.extrusion(l,r,y,Y,d,D,uv(color),uv(top),uv(under));
}
function panel(w,l,r,y,Y,d,color){
  w.surface(l,r,y,Y,d,uv(color));
}
function masonry(w,l,r,y,Y,d=.151){
  if(r-l<.002 || Y-y<.002)return;
  // Align vertical joints on a fixed grid even across unequal sills.
  const dx=3.36,dy=2.4;
  for(let i=floor(l/dx);i*dx<r;i++)for(let j=floor(y/dy);j*dy<Y;j++){
    const a=max(i*dx,l),b=min((i+1)*dx,r),lo=max(j*dy,y),hi=min((j+1)*dy,Y);
    if(b-a>.001 && hi-lo>.001)w.surface(a,b,lo,hi,d,uv('brick',a/dx-i,b/dx-i,1+j-lo/dy,1+j-hi/dy));
  }
}

// Radii are horizontal and vertical. Each voussoir has a front, an
// outer edge and a soffit, so the arch has depth from both approaches.
function arch(w,mid,y,r,h,t,d,D,style='stone',n=12,roundel=false){
  const count=roundel?2*n:n;
  const at=(i,dr,z)=>w.p(mid+(r+dr)*cos(i*PI/n),y+(h+dr)*sin(i*PI/n),z);
  for(let i=0;i<count;i++){
    const j=i+1;
    fill([at(i,0,D),at(j,0,D),at(j,t,D),at(i,t,D)],style);
    fill([at(i,0,d),at(j,0,d),at(j,0,D),at(i,0,D)],'soffit');
    fill([at(i,t,D),at(j,t,D),at(j,t,d),at(i,t,d)],style);
  }
}
function fan(w,mid,y,r,h,d,style,n=12,roundel=false,v=1){
  const p=w.p(mid,y,d);
  for(let i=0;i<n*(roundel?2:1);i++){
    const at=j=>w.p(mid+r*cos(j*PI/n),y+h*sin(j*PI/n),d);
    const sample=j=>uv(style,.5+.5*cos(j*PI/n),0,v*(1-sin(j*PI/n)),0)[0];
    if(v===1)fill([p,at(i+1),at(i)],style);
    else face([p,at(i+1),at(i)],[uv(style,.5,0,v,0)[0],sample(i+1),sample(i)]);
  }
}
function stroke(w,a,y,b,Y,width,d,style){
  const scale=width/2/hypot(b-a,Y-y),u=scale*(Y-y),v=scale*(a-b);
  fill([[a-u,y-v],[b-u,Y-v],[b+u,Y+v],[a+u,y+v]].map(([x,h])=>w.p(x,h,d)),style);
}
function key(w,mid,y,wide,h,d,style='stone'){
  fill([[-.51,0],[-1,h],[1,h],[.51,0]].map(([u,v])=>w.p(mid+wide*u,y+v,d)),style);
}

// A row is cut into the masonry, including the curved heads. Glass
// stays clear of the generic worker wall at depth zero.
function course(w,bays,lo,hi){
  let prev=0;
  for(const [m,width,y,Y,bow=0,style='lit',sash='normal'] of bays){
    const r=width/2,l=m-r,b=m+r,head=Y-bow;
    assert.ok(prev<=l && b<=w.length && y>lo && Y<hi);
    masonry(w,prev,l,lo,hi);
    masonry(w,l,b,lo,y);
    masonry(w,l,b,Y,hi);
    prev=b;
    const v=bow/(Y-y);
    w.surface(l,b,y,head,.054,uv(style,0,1,1,v));
    w.end(l,y,head,.151,.054,uv('shade'));
    w.end(b,y,head,.054,.151,uv('shade'));
    w.cap(l,b,y,.054,.151,uv('ash'));
    if(bow){
      const n=sash==='side'?6:10;
      // Fill the spandrels up to the next horizontal course.
      const at=i=>w.p(m+r*cos(i*PI/n),head+bow*sin(i*PI/n),.151);
      for(let i=0;i<n;i++){
        const p=at(i),q=at(i+1);
        const upper=a=>[a[0],Y,a[2]];
        fill([p,q,...(i+1===n/2?[]:[upper(q)]),...(i===n/2?[]:[upper(p)])],'brickedge');
      }
      fan(w,m,head,r,bow,.054,style,n,false,v);
      arch(w,m,head,r,bow,sash==='arch'?.14:.115,.054,.201,sash==='arch'?'brickedge':'stone',n);
    }else w.cap(l,b,Y,.151,.054,uv('soffit'));
    if(sash==='door')continue;
    for(const t of [l,b])panel(w,t-.045,t+.045,y,head,.078,'wood');
    panel(w,l,b,y+.55,y+.635,.089,'wood');
    if(sash!=='arch')panel(w,m-.03,m+.03,y,head,.083,'wood');
    if(sash==='flank'){
      for(const a of [l,b]){
        panel(w,a-.074,a+.074,y-.04,Y+.06,.209,'stone');
        w.end(a+(a===l?.074:-.074),y,Y,a===l?.209:.051,a===l?.051:.209,uv('ash'));
      }
      band(w,l-.149,b+.149,Y-.04,Y+.118,.114,.246);
      band(w,l-.157,b+.157,y-.106,y+.03,.114,.279,'ash');
    }else if(sash==='square' || sash==='wide'){
      const t=sash==='wide'?.19:.145;
      for(const a of [l,b])band(w,a-t/2,a+t/2,y-.08,Y+.09,.121,.256);
      band(w,l-.18,b+.18,Y-.07,Y+.13,.12,.271);
      band(w,l-.19,b+.19,y-.12,y+.05,.112,.321);
      detail(()=>{
        band(w,l-.05,b+.05,Y+.13,Y+.195,.18,.314,'lip');
        band(w,m-.265,m+.265,y-.217,y-.09,.15,.266,'ash');
      });
    }else if(sash!=='arch')band(w,l-.11,b+.11,y-.105,y+.03,.11,.279,'ash');
    if(sash==='wide'){
      for(const a of [m-r/2,m+r/2])panel(w,a-.039,a+.039,y,head,.081,'wood');
      panel(w,l,b,Y-.72,Y-.65,.096,'wood');
    }
  }
  masonry(w,prev,w.length,lo,hi);
}

// Continuous, mitred stone mouldings, including the re-entrant corners.
function mould(plan,profile){
  const walls=closed(plan);
  const joints=plan.map(([a,b],i)=>{
    const l=walls[(i+plan.length-1)%plan.length],r=walls[i];
    const k=1/(1+l.dx*r.dx+l.dz*r.dz);
    return ([y,d])=>[a+k*(l.dz+r.dz)*d,y,b-k*(l.dx+r.dx)*d];
  });
  for(let i=0;i<plan.length;i++){
    const p=joints[i],q=joints[(i+1)%plan.length];
    for(let j=1;j<profile.length;j++){
      const a=profile[j-1],b=profile[j];
      fill([p(a),p(b),q(b),q(a)],b[2]);
    }
  }
}
function entrance(w,sill,central){
  const m=w.length/2,r=central?1.046:.9,head=sill+(central?2.68:2.46);
  const top=head+.56,span=r+.48;
  for(const sign of [-1,1]){
    const a=m+sign*(r+.165);
    band(w,a-.173,a+.173,sill-.52,head+.31,.131,.506);
    band(w,a-.21,a+.21,sill-.52,sill+.37,.15,.55,'ash');
    band(w,a-.244,a+.244,head+.15,head+.33,.16,.586);
    const left=sign===-1?m-r:m;
    panel(w,left,left+r,sill-.14,head,.081,'entry');
    for(const p of [left,left+r-.068])band(w,p,p+.068,sill-.13,head,.072,.125,'bronze','brass','wood');
    panel(w,left,left+r,sill+.08,sill+.211,.132,'bronze');
    panel(w,left,left+r,sill+1.04,sill+1.08,.13,'trim');
    const h=m+sign*.177;
    band(w,h-.024,h+.024,sill+.75,sill+1.54,.081,.176,'brass','brass','bronze');
    // The stop line sits at the stone jamb, outside the original wall.
    volume(section(w,a-.208,a+.208,0,.546),-1,head+.32);
  }
  band(w,m-r,m+r,sill-.173,sill+.051,.021,.409,'granite','ash','base');
  band(w,m-r-.13,m+r+.13,head-.06,head+.15,.062,.412,'wood');
  band(w,m-span,m+span,head+.32,top+.16,.117,.684);
  band(w,m-span-.132,m+span+.132,top+.141,top+.235,.193,.783,'lip');
  band(w,m-.56,m+.56,top-.091,top+.193,.53,.73,'ash');
  volume(section(w,m-span,m+span,0,.77),head+.31,top+.235);
  volume(section(w,m-r,m+r,0,.094),-1,head+.31);
}
function pilaster(w,m){
  band(w,m-.38,m+.38,.65,9.39,.143,.397);
  band(w,m-.449,m+.449,.264,1.41,.143,.484,'ash');
  band(w,m-.479,m+.479,1.39,1.55,.36,.546);
  band(w,m-.451,m+.451,9.24,9.46,.219,.52);
  volume(section(w,m-.394,m+.394,0,.422),-1,9.46);
  detail(()=>{
    for(let j=2;j<=9;j++)panel(w,m-.37,m+.37,j*.752+.41,j*.752+.428,.414,'ash');
    // Oval escutcheon under the abacus, drop and paired scrolls.
    fan(w,m,8.756,.204,.351,.513,'lip',6,true);
    arch(w,m,8.756,.211,.357,.059,.404,.492,'ash',6,true);
    for(const side of [-1,1]){
      fan(w,m+side*.246,9.12,.093,.104,.439,'ash',4,true);
    }
    key(w,m,8.094,.149,.337,.442);
  });
}

function corbel(w,t){
  const l=t-.093,r=t+.093,y=10.604,Y=10.811;
  panel(w,l,r,y,Y,.563,'stone');
  w.cap(l,r,y,.563,.29,uv('soffit'));
  w.end(l,y,Y,.29,.563,uv('ash'));
  w.end(r,y,Y,.563,.29,uv('ash'));
}

function front(w){
  const m=w.length/2;
  const below=[-8.01,-4.979,-1.943,0,1.943,4.979,8.01].map((t,j)=>
    t===0?[m,2.092,grade-.17,grade+2.99,0,'entry','door']:
      [m+t,Math.abs(t)<2?1.09:2.105,1.245,4.407,.232,j%3===2?'shaded':'lit']);
  const above=[-8.01,-4.979,-1.659,0,1.659,4.979,8.01].map((t,j)=>
    Math.abs(t)<2 ? [m+t,1.235,6.19,8.875,.635,'lit','arch']:
      [m+t,1.298,6.117,8.615,0,j%3?'lit':'shaded','square']);
  course(w,below,-1.82,5.47);
  course(w,above,5.47,9.64);
  entrance(w,grade,true);
  for(const t of [-9.157,-6.518,-3.147,3.147,6.518,9.157])pilaster(w,m+t);
  for(const [a,width] of below)if(a!==m){
    key(w,a,4.296,.238,.738,.226);
    for(const side of [-1,1]){
      const b=a+side*width/2;
      panel(w,b-.071,b+.071,1.284,4.219,.178,'stone');
    }
  }
  for(const t of [-1.659,0,1.659])key(w,m+t,8.791,.15,.693,.229);
  for(const t of [-2.487,-.829,.829,2.487]){
    band(w,m+t-.199,m+t+.199,8.084,8.288,.15,.216);
    band(w,m+t-.21,m+t+.21,8.277,8.354,.161,.282,'lip');
  }
  band(w,m-2.738,m+2.738,5.36,6.198,.122,.226);
  band(w,m-2.738,m+2.738,6.021,6.195,.219,.396);
  for(const t of [-1.66,0,1.66])band(w,m+t-.463,m+t+.463,5.55,5.979,.186,.305,'ash');
  band(w,m-2.7,m+2.7,5.249,5.486,.121,.342,'lip');
  // Small modillions cast individual shadows below the broad cornice.
  detail(()=>{
    const n=41;
    for(let i=0;i<n;i++){
      const t=(i+.5)*w.length/n;
      corbel(w,t);
    }
  });
}

function wing(w){
  const m=w.length/2;
  const [a,,b]=w.p(m,0,.285),sill=heightAt(...world(a,b))-dem;
  course(w,[[m,1.8,sill-.16,sill+2.77,0,'entry','door']],-1.82,5.47);
  course(w,[[m,2.61,6.298,8.908,0,'shaded','wide']],5.47,9.64);
  entrance(w,sill,false);
  for(const t of [m-1.738,m+1.738])band(w,t-.376,t+.376,5.715,9.635,.133,.276);
  band(w,m-2.112,m+2.112,5.716,6.149,.149,.274);
  band(w,m-2.112,m+2.112,8.994,9.599,.147,.274);
  detail(()=>{
    for(let i=0;i<14;i++){
      const t=(i+.5)*w.length/14;
      corbel(w,t);
    }
  });
}
function flank(w){
  const n=5;
  const bays=Array.from({length:n},(_,i)=>(i+.5)*w.length/n);
  course(w,bays.map((a,j)=>[a,1.415,1.31,4.41,.359,j%2?'lit':'shaded','side']),-1.82,5.47);
  course(w,bays.map((a,j)=>[a,1.276,6.133,8.679,0,j%3?'shaded':'lit','flank']),5.47,9.64);
}

function facades(){
  const plan=main;
  const sides=closed(plan);
  front(sides[3]);
  for(const i of [1,5])wing(sides[i]);
  for(const i of [0,6])flank(sides[i]);
  for(const i of [2,4])masonry(sides[i],0,sides[i].length,-1.82,9.64);
  const rear=sides[7];
  masonry(rear,0,rear.length,6.95,9.64);
  const north=strip(ring[8],ring[9]);
  masonry(north,0,north.length,-1.82,6.95);
  for(let i=0;i<11;i++){
    const t=(i+.5)*rear.length/11;
    panel(rear,t-.634,t+.634,7.48,8.946,.195,i%3?'shaded':'lit');
    band(rear,t-.727,t+.727,7.37,7.536,.147,.239,'ash');
    panel(rear,t-.038,t+.038,7.518,8.977,.211,'wood');
  }
  // Close the exposed arrises between the offset masonry surfaces.
  for(const [i,w] of sides.entries()){
    const p=sides[(i+sides.length-1)%sides.length];
    const bottom=i===0?6.94:-1.82;
    const q=y=>p.p(p.length,y,.151),r=y=>w.p(0,y,.151);
    fill([q(bottom),q(9.64),r(9.64),r(bottom)],'brickedge');
  }
  mould(plan,[[4.947,.12],[4.947,.208,'soffit'],[5.089,.208,'stone'],[5.089,.125,'lip']]);
  mould(plan,[[5.457,.135],[5.457,.225,'soffit'],[5.65,.225,'stone'],[5.65,.125,'lip']]);
  mould(plan,[[9.425,.12],[9.448,.394,'soffit'],[9.558,.445,'stone'],[9.643,.483,'lip'],
    [9.737,.483,'ash'],[9.788,.281,'lip'],[10.532,.281,'stone'],[10.614,.362,'ash'],
    [10.75,.362,'stone'],[10.816,.619,'soffit'],[11.013,.657,'lip'],
    [11.059,.542,'ash'],[eaves,.605,'stone'],[eaves,-.059,'lip']]);
  roof(plan,eaves-.011,uv('hip'));
  volume(plan,6.95,eaves);
  // The granite plinth returns into the jambs, leaving all three
  // thresholds unobstructed on the sloping pavement.
  for(const [i,w] of closed(ring.filter((_,i)=>i!==6)).entries()){
    const m=w.length/2,k=i===3?1.164:i===1||i===5?1.024:0;
    const spans=k?[[0,m-k],[m+k,w.length]]:[[0,w.length]];
    for(const [l,r] of spans){
      panel(w,l,r,-1.831,.943,.194,'base');
      panel(w,l,r,.923,1.045,.241,'granite');
      w.cap(l,r,1.045,.076,.241,uv('ash'));
      w.cap(l,r,.923,.241,.194,uv('base'));
    }
  }
  volume(ring,-1.77,7);
}

// Concealed from the street, the low eastern wing follows the original
// steps in the surveyed parcel. Its roof and windows are estimates.
function annex(){
  const walls=closed(back);
  for(const [i,w] of walls.entries()){
    if(!i)continue;
    const L=w.length;
    masonry(w,0,L,-1.8,7,.077);
    const previous=walls[i-1];
    const p=y=>previous.p(previous.length,y,.077),q=y=>w.p(0,y,.077);
    fill([p(-1.82),p(6.815),q(6.815),q(-1.82)],'brickedge');
    if(L<2.2)continue;
    const n=max(1,floor(L/2.28));
    for(let j=0;j<n;j++){
      const m=(j+.5)*L/n;
      for(const h of [1.459,4.601]){
        panel(w,m-.641,m+.641,h,h+1.499,.098,'wood');
        panel(w,m-.568,m+.568,h+.08,h+1.421,.116,j%3?'shaded':'lit');
        panel(w,m-.026,m+.026,h+.05,h+1.46,.136,'wood');
        panel(w,m-.655,m+.655,h-.057,h+.057,.162,'ash');
      }
    }
  }
  roof(back,7,uv('roofing'));
  mould(back,[[6.739,.014],[6.739,.159,'base'],[7.011,.159,'ash'],[7.011,-.241,'stone']]);
  silhouette(12.65,17.71,-11.54,13.78,-1.82,7,0x87463c);
  silhouette(17.71,23.15,-11.54,4.31,-1.82,7,0x87463c);
  silhouette(23.15,33.63,-14.25,-2.68,-1.82,7,0x87463c);
}

function sheetRoof(){
  const a=6.381,r=6.569,b=16.096,q=10.45;
  const upper=[[a,ridge,-q],[a,ridge,q]];
  const lower=rectangle(a-r,a+r,-b,b).map(([u,v])=>[u,eaves,v]);
  const faces=[
    [upper[0],upper[1],lower[3],lower[0]],
    [upper[1],upper[0],lower[1],lower[2]],
    [upper[0],lower[0],lower[1]],
    [upper[1],lower[2],lower[3]],
  ];
  for(const row of faces)fill(row.toReversed(),'hip');
  for(const sign of [-1,1]){
    volume([[a,-q],[a,q],[a+sign*r,b],[a+sign*r,-b]],eaves-.04,ridge,[ridge-eaves,r,b-q]);
    volume([[a-.005,sign*q],[a+.005,sign*q],[a+r,sign*b],[a-r,sign*b]],eaves-.04,ridge,[ridge-eaves,b-q]);
    // Raised standing seams run across the slope rather than following
    // the world axes. Stop the shorter strips at each hip.
    detail(()=>{
      for(let i=-24;i<=24;i++){
        const v=i*.648,fac=max(0,(Math.abs(v)-q)/(b-q));
        const edge=(t,d)=>[a+sign*r*t,ridge+.023-t*(ridge-eaves),v+d];
        const seam=[edge(1,-.021),edge(1,.021),edge(fac,.021),edge(fac,-.021)];
        fill(sign>0?seam:seam.toReversed(),'seam');
      }
    });
  }
  kit.block(a-.096,a+.096,-q-.04,q+.04,ridge-.057,ridge+.046,uv('seam'));
  silhouette(-.041,12.806,-16.04,16.013,-1.82,eaves,0x834037);
  silhouette(2.08,10.63,-13.991,13.991,eaves,13.081,0x776f68);
}

function pediment(w){
  const m=w.length/2;
  band(w,0,w.length,eaves-.052,11.805,-.185,.263);
  band(w,0,w.length,11.772,11.907,-.255,.329,'lip');
  for(const sign of [-1,1]){
    const t=m+sign*6.347;
    // Flanking dormers, each with its own hood let into the pitch.
    band(w,t-.782,t+.782,11.291,12.376,-2.917,.024,'ash');
    panel(w,t-.508,t+.508,11.886,12.387,.035,'oculus');
    fan(w,t,12.387,.501,.674,.036,'oculus');
    arch(w,t,12.376,.513,.666,.183,-.108,.113,'stone',8);
    fan(w,t,12.381,.674,.826,-.047,'ash');
    panel(w,t-.034,t+.034,11.878,13.041,.131,'trim');
    band(w,t-.88,t+.88,11.823,11.954,-.21,.203,'lip');
    const a=m+sign*2.709;
    band(w,a-.391,a+.391,11.346,12.546,-.204,.404);
    band(w,a-.514,a+.514,12.481,12.677,-.243,.529,'lip');
    detail(()=>{
      for(let j=-2;j<=2;j++)panel(w,a+j*.127-.024,a+j*.127+.024,11.91,12.424,.425,'soffit');
      for(let j=0;j<9;j++){
        const b=m+sign*(3.457+.216*j);
        panel(w,b-.047,b+.047,11.414,11.718,.287,'soffit');
      }
    });
  }
  band(w,m-2.317,m+2.317,11.789,12.327,-.225,.337);
  band(w,m-1.776,m+1.776,12.253,12.705,-.21,.31);
  fan(w,m,12.582,1.645,1.51,.264,'stone',16);
  arch(w,m,12.578,1.392,1.287,.224,-.111,.554,'stone',12);
  arch(w,m,12.578,1.626,1.531,.131,-.086,.691,'lip',12);
  fan(w,m,12.571,.95,.901,.367,'oculus',14);
  arch(w,m,12.564,.951,.903,.115,.333,.478,'ash',14);
  for(const side of [-1,1])band(w,m+side*1.558-.32,m+side*1.558+.32,12.458,12.642,.147,.722);
  for(const theta of [.25,.5,.75]){
    stroke(w,m,12.587,m+.944*cos(PI*theta),12.578+.904*sin(PI*theta),.045,.464,'trim');
  }
  band(w,m-1.085,m+1.085,12.459,12.61,.14,.572,'lip');
  volume(section(w,m-1.688,m+1.688,-.211,.649),11.199,13.765);
  silhouette(-.405,.687,-1.668,1.668,eaves,14.158,0xdccfb9);
}
function dome(w){
  const m=w.length/2,r=m-.047;
  const [a,,b]=w.p(m,0,-r);
  const square=radius=>rectangle(a-radius,a+radius,b-radius,b+radius);
  const drum=square(r);
  mould(drum,[[11.134,.041],[12.307,.041,'stone'],[12.368,.192,'ash'],
    [12.485,.203,'lip'],[12.557,.006,'stone']]);
  function tier(radius,low,high){
    coll.push([fixed(a-radius-cx),fixed(a+radius-cx),fixed(b-radius-cz),fixed(b+radius-cz),
      fixed(high),null,fixed(low)]);
  }
  tier(r,11.084,12.557);
  const corners=closed(drum);
  for(const side of corners){
    const l=side.length;
    for(const u of [.549,l-.549])band(side,u-.355,u+.355,11.198,12.301,.019,.108,'stone');
  }
  // The dark metal cladding changes pitch rapidly just below the lantern.
  // Each tier shares the horizontal seam count with its neighbours.
  const profile=[[12.516,1],[13.134,.948],[13.714,.903],[14.27,.848],[14.812,.773],
    [15.311,.673],[15.721,.548],[16.013,.397],[16.202,.239]];
  for(let j=1;j<profile.length;j++){
    const [y,q]=profile[j-1],[Y,Q]=profile[j];
    const lo=square(q*r),hi=square(Q*r);
    for(let i=0;i<4;i++){
      const k=(i+1)%4;
      const row=(pts,i,H)=>[pts[i][0],H,pts[i][1]];
      face([row(lo,i,y),row(hi,i,Y),row(hi,k,Y),row(lo,k,y)],
        uv('metal',0,1,(16.202-y)/3.686,(16.202-Y)/3.686));
    }
    // Bound the support error to 10 cm over each curved face.
    const count=Math.ceil((Y-y)/.2);
    for(let i=0;i<count;i++){
      const radius=r*(q+(Q-q)*(i+.5)/count);
      tier(radius,y-.015,y+(Y-y)*(i+1)/count);
    }
  }
  const lantern=[[.641,16.113,16.396,'cap'],[.782,16.337,16.457,'seam'],
    [.479,16.429,16.58,'cap'],[.093,16.555,16.825,'bronze'],[.043,16.772,apex,'iron']];
  for(const [size,y,Y,color] of lantern){
    kit.block(a-size,a+size,b-size,b+size,y,Y,uv(color));
    tier(size,y,Y);
  }
  // Stepped oculus, arched outer hood and central keystone.
  const y=12.439;
  fan(w,m,y,.957,1.016,.129,'stone',14,true);
  fan(w,m,y,.482,.482,.214,'oculus',12,true);
  arch(w,m,y,.495,.495,.131,.198,.292,'lip',12,true);
  arch(w,m,y,.651,.651,.067,.157,.216,'soffit',8,true);
  arch(w,m,y,.831,.846,.195,-.181,.402,'stone',12);
  for(const sign of [-1,1])band(w,m+sign*.748-.09,m+sign*.748+.09,y-.812,y,.114,.224);
  key(w,m,y+.797,.181,.344,.432);
  detail(()=>{
    for(let i=0;i<=12;i++){
      const angle=i*PI/12;
      fan(w,m+.753*cos(angle),y+.759*sin(angle),.062,.07,.248,'lip',4,true);
    }
  });
  silhouette(a-r,a+r,b-r,b+r,-1.82,12.502,0x803e36);
  silhouette(a-r*.832,a+r*.832,b-r*.832,b+r*.832,12.502,15.456,0x544e4a);
  silhouette(a-r*.473,a+r*.473,b-r*.473,b+r*.473,15.456,16.514,0x473f3c);
}

facades();
annex();
sheetRoof();
const west=closed(main);
pediment(west[3]);
dome(west[1]);
dome(west[5]);
const asset=await kit.finish(await png(splitPalette));
assert.ok(asset.tris<=10000 && asset.buffer.length<480*1024,id+' model budget');
const manifest=JSON.parse(read('chunks/manifest.json'));
function fitHeight(updates){
  // Retain the surveyed worker parcel as the fallback, without adding
  // a high-rise lift or changing neighbouring shops and roads.
  assert.equal(JSON.stringify(manifest),read('chunks/manifest.json').toString());
  const tile=manifest.roofParts['0,-1']??={};
  const fitted={height:lot.h,fitted:true,deck:6.5,corners:ring.length,porch,glassLobby:true};
  if(tile[index])assert.deepEqual(tile[index],fitted);
  tile[index]=fitted;
  const pin=[x,z,round(apex),name,...porch.slice(0,2)];
  const existing=manifest.namedBuildings.filter(([u,v,,label])=>label===name||hypot(x-u,z-v)<15);
  if(existing.length)assert.deepEqual(existing,[pin]);
  else manifest.namedBuildings.push(pin);
  updates.set('chunks/manifest.json',Buffer.from(JSON.stringify(manifest)));
}
installRetail({x,z,dem,origin:manifest.origin,fitHeight},{
  id,name,h:apex,r:31,ry,near:850,pre:216,ev:485,emissiveNight:.83,coll,walkableRoof:true,keepShopFronts:true,
},asset,far,'Gwangtonggwan',far.map(()=>-14));
