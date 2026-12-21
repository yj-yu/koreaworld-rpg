// A procedural double-width atlas in the existing landmark material.
// UV0 sees the curtain wall in daylight. UV1 sees circuits behind the same
// mullions and blinds. No photograph, logo or live shop name is in the image.
import { displayAtlas } from './myeong-retail.mjs';

const { min,max,floor,round,exp,sin }=Math;
const tint=(rgb,k)=>rgb.map(v=>min(255,max(0,round(v*k))));
const mix=(a,b,t)=>a.map((v,i)=>round(v+(b[i]-v)*t));
const peak=(u,c,r)=>exp(-(((u-c)/r)**2));
const dark=[0,0,0];

function hash(x,y) {
  let n=Math.imul(x+83,374761393)+Math.imul(y+19,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
}

export function officeGlass(gs,facade) {
  const {cell,uv,png}=displayAtlas(512,512);
  const rows=gs?37:34, bays=gs?42:32, pitch=gs?10:13;
  const blue=gs?[24,64,110]:[28,55,79];
  const sky=gs?[68,138,192]:[116,169,191];
  const ink=gs?[19,39,62]:[18,36,55];
  const silver=gs?[150,167,176]:[130,154,167];
  if(facade)facade(cell);
  else cell('office',0,0,bays*pitch+4,rows*11+4,(u,v,i,j)=>{
    const col=floor(i/pitch), row=floor(j/11), x=i%pitch, y=j%11;
    const group=hash(floor((col+row%3)/4),row);
    const panel=hash(col,row+200);
    const light=group>.52 && panel>.082 && row!==0;
    // One skyline reflection over several bays. A change of pane only
    // shifts the reflected edge a little. Anchors remain on the same floor.
    const a=u+(panel-.5)*.009;
    const low=v>(a<.12?.52:a<.27?.65:a<.33?.46:a<.49?.44:a<.74?.78:.58);
    const sheen=peak(a,.63,.21)+.17*peak(a,.14,.06);
    const close=peak(a,.67,.016);
    let day=mix(blue,sky,.17+.32*sheen+(.31-.27*v));
    day=mix(day,ink,low?.31:0);
    day=tint(day,.88+.16*panel+.18*close);
    const warm=group>.79;
    let night=light?tint(warm?[239,194,128]:[171,202,215],.68+.25*panel):[5,11,17];
    const blind=y<2+floor(6*panel**5);
    if(blind) {
      day=mix(day,[180,197,201],panel>.63?.24:.05);
      night=tint(night,.45);
    }
    if(x>1 && x<pitch-1 && (y===2 || y===3 && panel>.82))night=tint(night,1.33);
    if(y>6 && x>pitch*.57 && panel>.57)night=tint(night,.51);
    if(y===0 || y>=8) {
      day=mix(ink,blue,y===0?.12:y===8?.58:.34);
      night=tint(night,.055);
    }
    if(!gs && (y===4 || y===7)) {
      day=mix(day,silver,.33);
      night=tint(night,.5);
    }
    if(x===0) { day=tint(day,.53);night=tint(night,.23); }
    if(y===10)day=tint(silver,gs?.65:.76);
    return [day,night];
  });
  cell('lobby',0,412,376,100,(u,v,i,j)=>{
    const k=floor(i/31),x=i%31,y=j%48, lamp=peak(x,15.5,9)*peak(y,7,2.9);
    const frame=x===0||x===30||y===0||y===47;
    const wall=k%3===2 && x<7;
    const shadow=exp(-v*4.5);
    const beam=(y<5 || y>43) && v<.98;
    let day=mix(gs?[23,53,61]:[22,48,68],gs?[98,155,155]:[77,116,135],
      .22+.53*peak(u,.55,.2)+.24*shadow);
    let night=mix([83,56,37],[234,197,135],.41+.45*peak(y,10,10));
    if(v>.6 && (x<6||x>22) && k%2===1)night=tint(night,.36);
    if(wall){day=[46,58,64];night=[106,70,41];}
    if(beam){day=[31,45,58];night=tint(night,.35);}
    if(j>=48 && !frame) {
      // Backlit hall behind the outer glass, with a light stone floor,
      // reflected piers and a recessed row of lights under the balcony.
      const s=(i+(k%3)*2)%62, u0=s/62;
      const high=peak(y,10,1.35)+.49*peak(y,15,1.05);
      const wash=high*(.11+peak(s,31,15)), side=s<4 || s>=57;
      const floor=y>=36+Math.round(3*Math.abs(u0-.5));
      let hall=side?[54,70,76]:floor?[144,143,129]:y>14?[94,92,80]:[54,55,52];
      if(y>19 && y<36 && !side) {
        hall=(s<21 || s>=43)?[63,74,76]:[158,132,95];
        if(y>=25 && s>14 && s<48)hall=y===25?[205,172,133]:[72,58,46];
      }
      const lit=tint(hall,.87+.15*peak(x,18,6)+1.95*wash);
      day=mix(day,lit,side?.21:.51);
      night=mix(lit,night,.18+.29*peak(y,10,4));
    }
    if(frame)return [[43,59,74],[6,8,9]];
    const reflections=.13*peak(x,8,4)+.04*sin(i*.17);
    return [tint(day,1+reflections+.6*lamp),tint(night,.87+lamp)];
  });

  // A vertical gradient on the raked end cuts keeps their depth visible
  // in both orientations. The blade casts a dark return onto the glass.
  cell('reveal',424,0,88,370,(u,v,i,j)=>{
    const band=j%11;
    const m=(band===0?.42:band===8?.74:1)*(i%12===0?.6:1);
    return [tint(mix(ink,blue,u),m*(.54+.47*u)),tint([8,17,29],m)];
  });
  cell('light',424,370,88,42,(u,v)=>{
    const g=peak(v,.5,.28)*(.82+.18*peak(u,.5,.35));
    return [tint([197,190,159],.74+.23*g),tint([249,203,145],.38+.65*g)];
  });
  cell('liner',376,412,136,52,(u,v,i)=>{
    const glow=peak(v,.44,.45);
    return [tint([147,175,199],.5+.48*glow),tint([136,194,226],(.18+.7*glow)*(i%22===0?.42:1))];
  });
  cell('vent',376,464,136,48,(u,v,i,j)=>{
    const c=j%5===0?[128,147,157]:j%5<3?[32,48,60]:[65,86,103];
    return [tint(c,i%22===0?.36:.89+.11*v),dark];
  });
  return {uv,png};
}
