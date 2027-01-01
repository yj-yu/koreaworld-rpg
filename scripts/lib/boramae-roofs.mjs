// Both circular decks stand above the roof on exposed steel work.
// The lift lands on the disk, never on the hollow rim or the lower shed.
import { soffit } from './yeouido-facades.mjs';

const steel=0x606e73,cap=0xe5e0d5,light=0xfaf7df,base=0x858989;
const {sin,cos,PI}=Math;

export function fan(k,x,z,w,d,y=k.site.roof,h=1.93){
  k.plant(x,z,w,d,y,h);
  k.volume(k.rect(x-w/2,x+w/2,z-d/2,z+d/2),y,y+h+.082);
}

export function landing(k,w,d,color,turn=false){
  const {h,roof,landing:[x,z]}=k.site;
  const core=[x-w*.4,x+w*.4,z-d*.42,z+d*.42];
  k.shed(core,roof,h-1.3);
  k.proxy(core,roof,h,cap,0);
  const pad=k.helipad(x,z,w,d,h-1.3,h,color,{turn});
  k.volume(k.rect(...pad.slice(0,4)),h-1.3,h,0);
}

function whiteMark(k,x,z,r,h){
  const pair=t=>k.circle(x,z,t,40),a=pair(r),b=pair(r-.28);
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    k.face([a[i],b[i],b[j],a[j]].map(([u,v])=>[u,h,v]),light);
  }
  const len=r*.44,gap=r*.265;
  for(const t of [x-gap,x+gap])k.roof(k.rect(t-.26,t+.26,z-len,z+len),h,light);
  k.roof(k.rect(x-gap+.26,x+gap-.26,z-.24,z+.24),h,light);
}

export function disk(k,r,shade,braces){
  const {h,roof,landing:[x,z]}=k.site;
  const low=h-.61,metal=k.circle(x,z,r,40);
  const core=[x-4.22,x+4.22,z-4.31,z+4.31];
  k.shed(core,roof,low-.044);
  k.proxy([x-r,x+r,z-r,z+r],low,h,cap,0);
  k.proxy(core,roof,low,base,0);
  k.roof(metal,h-.029,shade);
  soffit(k,metal,low,steel);
  k.volume(metal,low,h,0);
  whiteMark(k,x,z,r*.797,h);
  for(const [i,w] of k.sides(metal).entries()){
    w.surface(0,w.length,low,h,0,cap);
    w.cap(0,w.length,h,-.26,.022,light);
    if(i%5===0)w.surface(.19,w.length-.19,low+.11,low+.25,.049,k.uv('light'));
  }
  // A second rim is visible below the circular landing. Leave the
  // space between the rim and the deck open to views from the lawn.
  const ring=k.circle(x,z,r-.97,braces);
  for(const w of k.sides(ring)){
    const {length:l,extrusion:rib,p}=w;
    const y=low-2.17;
    rib(0,l,y,y+.24,-.18,.06,base,cap,steel);
    w.surface(l,0,y,y+.24,-.18,steel);
    const plan=[[0,-.18],[l,-.18],[l,.06],[0,.06]].map(([u,d])=>{
      const [X,,Z]=p(u,y,d);
      return [X,Z];
    });
    k.volume(plan,y,y+.24);
    // Angled sides of a supporting triangle with visible returns.
    for(const u of [.14,l-.14]){
      const v=l/2;
      const f=off=>[p(u-.11,y+.21,off),p(v-.11,low,off),
        p(v+.11,low,off),p(u+.11,y+.21,off)];
      const a=f(.029),b=f(-.17);
      k.face(a,cap);
      k.face([...b].reverse(),steel);
      k.face([a[0],b[0],b[1],a[1]],steel);
      k.face([a[2],b[2],b[3],a[3]],steel);
    }
  }
  for(let j=0;j<braces;j++){
    const a=j*PI*2/braces,c=cos(a),s=sin(a);
    const u=x+(r-1.06)*c,v=z+(r-1.06)*s;
    k.box([u-.24,u+.24,v-.24,v+.24],roof,low,steel);
    const w=k.strip([x+4*c,z+4*s],[x+r*c,z+r*s]);
    for(let i=1;i<5;i++){
      const y=roof+(low-roof)*i/5;
      w.extrusion(.09,w.length-.12,y-.081,y+.052,-.092,.092,base);
    }
  }
}
