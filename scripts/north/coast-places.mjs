// Four civic and visitor buildings. Mapped footprints and dated public
// photographs constrain the frontage. Hidden elevations, roof sections,
// courtyard grades and landscape details are estimates.
import { lobby, gabledPorch } from './masikryong-hall.mjs';
import { aviary } from './aviary.mjs';
import { waterCrossings } from './songdowon-bridges.mjs';
import { shoreGarden } from './songdowon-park.mjs';
import { PI, TAU, DEG, cos, sin, abs, min, max, round, hypot, mix, tint, TEX } from './model-kit.mjs';

const both=[-1,1], ivory=0xf0eee4, pearl=0xe4e5e0, stone=0xb5b2a8, coal=0x4b5354;
const grey=0x888e8e, copper=0xaf5740, wood=0x774832;
const at=(m,x,z,degrees,draw)=>m.frame(x,z,degrees*DEG,draw);
const uv=(x,y,w,h)=>{
  const pt=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [pt(x,y+h),pt(x+w,y+h),pt(x+w,y),pt(x,y)];
};
const rajin=uv(3,3,123,30),masik=uv(131,3,122,30),mirror=uv(3,38,106,72);
const door=uv(114,38,68,72),grille=uv(187,38,66,72),room=uv(3,115,76,71);
const amber=uv(84,115,80,71),logs=uv(170,115,82,71),sky=uv(3,191,101,61);
const bronze=uv(109,191,73,61),brick=uv(187,191,65,61);
function pane(m,x,z,w,y,h,tex,c=0xffffff){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,TEX.screen,tex);
}
// Opaque inner wall and one uninterrupted plane behind every transom.
// The texture supplies mullions and reflections, never an alpha cutout.
function glazing(m,x,z,w,y,h,n,tex,color=0xffffff){
  if(m.near)m.box(x,z,w+.12,.22,y-.067,y+h+.055,coal);
  else {
    const l=x-w/2-.06,r=x+w/2+.06,u=y-.067,v=y+h+.055,d=z+.10;
    m.face([l,u,d],[r,u,d],[r,v,d],[l,v,d],coal);
  }
  const count=m.near?n:min(n,3);
  for(let i=0;i<count;i++)pane(m,x+w*((i+.5)/count-.5),z+.14,w/count,y,h,tex,
    i%3===0?tint(color,.94):color);
}
function paving(m,x,z,w,d,h,c=0xd1ccc2){
  if(!m.near)return;
  const l=x-w/2,r=x+w/2,u=z-d/2,v=z+d/2;
  m.wall([l,h,v],[r,h,v],[l,h,u],[r,h,u],c,TEX.paving,w/1.89,d/1.22);
}
function platform(m,x,z,w,d,b,h,c=stone) {
  m.box(x,z,w,d,b,h,tint(c,.89),m.near?TEX.stone:0,1.2,.48,c);
  m.tread(x,z,w,d,h);
  paving(m,x,z,w,d,h+.027,tint(c,1.09));
}
function stair(m,x,z,w,n,run,b,h,c=stone,steps=m.near) {
  const l=x-w/2,r=x+w/2,e=z+n*run;
  if(!steps){
    m.face([l,b,e],[r,b,e],[r,h,z],[l,h,z],c);
    for(const k of [l,r])m.tri([k,h,z],[k,b,e],[k,b,z],tint(c,.78));
    return;
  }
  const rise=(h-b)/n;
  for(let i=0;i<n;i++){
    const a=z+run*i,t=a+run,y=h-i*rise;
    m.face([l,y,t],[r,y,t],[r,y,a],[l,y,a],tint(c,1-.018*(i%3)));
    m.face([l,y-rise,t],[r,y-rise,t],[r,y,t],[l,y,t],tint(c,.76),TEX.stone);
    for(const k of [l,r])m.face([k,b-.04,a],[k,b-.04,t],[k,y,t],[k,y,a],tint(c,.86));
    m.tread(x,(a+t)/2,w,run,y);
  }
}
function crown(m,x,z,y,w,h,c,phase) {
  const edge=i=>[x+w*cos(i*TAU/7+phase),y+h*(.38+.06*(i%3)),z+.89*w*sin(i*TAU/7+phase)];
  for(let i=0;i<7;i++){
    const p=edge(i),q=edge((i+1)%7);
    m.tri(p,q,[x,y,z],tint(c,.78));
    m.tri(q,p,[x+.06*w,y+h,z],tint(c,1.05-.03*(i%4)));
  }
}
function spruce(m,x,z,b,h,phase) {
  m.rect(x,z,.46,.46,b+h);
  m.ring(x,z,.16,.16,b-.79,.092,.092,b+.75*h,0x63513e,5);
  for(let i=0;i<(m.near?6:2);i++){
    const t=i/(m.near?5:1);
    const y=b+h*(.095+t*.55),r=h*(.24-t*.135),c=i%2?0x3f624e:0x344f3d;
    const n=m.near?8:5;
    const edge=k=>[x+r*cos(k*TAU/n+phase+i),y+.07*r*(k%3),z+r*sin(k*TAU/n+phase+i)];
    for(let j=0;j<n;j++){
      const q=edge(j),v=edge((j+1)%n);
      m.tri(v,q,[x,y+h*(.56-.205*t),z],tint(c,.92+.07*(j%3)));
      if(m.near)m.tri(q,v,[x,y+.058*h,z],0x253d32);
    }
  }
}
function tree(m,x,z,h,seed) {
  const p=[x,0,z],q=[x+.22*cos(seed),h*.69,z+.24*sin(seed)];
  m.rect(x,z,.54,.54,h);
  m.beam(p,q,h*.049,0x644736,5);
  if(!m.near){
    m.foliage(()=>crown(m,x,z,.34*h,h*.31,h*.66,0x527442,seed));
    return;
  }
  for(let i=0;i<8;i++){
    const a=seed+i*2.4,r=h*(.24-.03*i);
    const u=q[0]+r*cos(a),v=q[2]+r*sin(a),y=h*(.52+.045*i);
    m.beam(mix(p,q,.39+i*.083),[u,y,v],h*.025,0x72533d);
    m.beam([u,y,v],[u+.51*cos(a),y+.67,v+.58*sin(a)],.093,0x694b38);
    m.foliage(()=>{
      crown(m,u,v,y-h*.127,h*.217,h*.33,i%3?0x51753e:0x689047,a);
      crown(m,u+.59*cos(a),v+.54*sin(a),y+.18,h*.151,h*.18,0x79944c,a+.41);
    });
  }
}
function bed(m,x,z,w) {
  if(!m.near)return;
  m.box(x,z,w,1.68,-.05,.31,0xb3aca0,TEX.stone,1,.31,0x64523e);
  m.rect(x,z,w,1.68,1.03);
  const n=round(w/1.3);
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5);
    m.ring(u,z,.62,.51,.27,.79,.66,.84+.06*cos(i),0x486342,7,0x61784d,i*.52);
  }
}

// The Wonsan square faces a grey stone proscenium. An opaque blue mirror
// wall turns each corner behind the colonnade and a shallow lifted cornice.
function cornice(m,w,z0,z1,y,h,c) {
  const n=m.near?16:6;
  const p=(k,z,t)=>{
    const u=2*k/n-1;
    return [w*u*.5,y+t+.91*u**6,z];
  };
  for(let i=0;i<n;i++){
    const a=p(i,z1,h),b=p(i+1,z1,h),u=p(i,z0,h),v=p(i+1,z0,h);
    const e=p(i,z1,0),f=p(i+1,z1,0),s=p(i,z0,0),t=p(i+1,z0,0);
    m.face(a,b,v,u,c);
    m.face(e,s,t,f,0xbdbab0);
    for(const z of [z0,z1]){
      const q=p(i,z,.72*h),r=p(i+1,z,.72*h);
      m.face(p(i,z,0),p(i+1,z,0),r,q,ivory);
      m.face(q,r,p(i+1,z,h),p(i,z,h),c);
    }
    if(!i)m.face(e,a,u,s,c);
    if(i===n-1)m.face(f,b,v,t,c);
  }
}
function lyre(m) {
  const gold=0xdbac67,brown=0x966438,z=34.08;
  for(let i=-2;i<=2;i++)m.box(i*.66,z-.21,.24,.31,5.87,15.98,coal);
  for(let i=0;i<18;i++){
    const p=j=>[1.06*cos(j*TAU/18),9.47+1.15*sin(j*TAU/18),z];
    m.beam(p(i),p(i+1),.17,i%3?gold:brown);
  }
  for(const s of both){
    m.beam([.72*s,10.25,z],[1.04*s,11.84,z],.19,gold);
    m.beam([1.04*s,11.84,z],[.74*s,12.12,z],.16,gold);
  }
  for(let j=-3;j<=3;j++)m.box(.224*j,z,.079,.08,8.84+.077*j*j,11.51,0xe0b873);
  m.box(0,z,1.94,.14,10.99,11.16,gold);
}
export function kangwonTheatre(m) {
  // The south-west service face stops before the back street. Keep the
  // neighbouring department store forecourt and the public square free.
  const stonework=0x888a88,green=0x548076;
  m.box(-.47,1.36,102.84,62.06,-1.7,14.72,stonework);
  m.rect(-.47,1.37,103.1,62.61,14.77);
  m.box(2.25,-33.22,39.62,11.64,-1.41,14.04,0x959896);
  m.rect(2.25,-33.23,39.74,11.78,14.07);
  m.box(2.32,-16.31,30.89,29.16,14.49,19.42,0x9faba8);
  m.box(2.32,-16.31,31.58,29.96,19.36,19.78,green);
  m.box(-.49,1.33,103.31,62.45,14.53,14.93,green);
  m.box(0,31.39,48.22,4.15,.79,15.59,grey);
  m.rect(0,31.42,48.4,4.6,15.59);
  m.box(0,16.18,47.17,32.39,14.75,17.72,pearl);
  cornice(m,54.61,-.44,36.16,17.05,1.08,green);
  for(const s of both){
    const x=34.62*s;
    m.box(47.91*s,30.28,7.98,5.26,-.7,15.38,stonework,m.near?TEX.stone:0,1.49,1.27);
    m.box(x,32.31,20.42,.54,.12,1.84,0xa09e97);
    glazing(m,x,32.54,20.17,2.06,2.95,4,mirror,0xcad9df);
    glazing(m,x,32.49,20.71,6.26,7.22,4,mirror);
    for(let i=0;i<4;i++){
      const q=s*(26.44+4.95*i);
      m.box(q,32.76,2.44,.38,6.37,12.58,0xbcafa0);
      if(!m.near)continue;
      pane(m,q,32.99,2.28,6.47,5.99,grille);
      m.box(q+.81*s,32.73,.23,.34,1.69,5.38,0xaaa79a);
    }
    m.box(x,32.56,20.67,.74,5.27,5.77,grey);
    m.box(x,32.46,19.4,.58,13.28,14.42,0x8f938e);
    at(m,s>0?50.95:-51.89,1.1,-90*s,()=>{
      glazing(m,0,.11,52.55,1.13,3.61,9,sky);
      glazing(m,0,.12,52.83,6.48,6.44,11,mirror,0xe1e7e5);
      if(!m.near)return;
      for(let i=-6;i<=6;i++)
        m.box(4.22*i,.2,.57,.81,.48,13.86,0xb9b7a9);
      m.box(.2,.25,53.59,.88,5.05,5.62,stonework);
    });
  }
  glazing(m,0,33.63,47.38,6.11,8.41,9,mirror);
  glazing(m,0,33.65,25.47,1.22,3.54,10,door);
  for(const s of both){
    glazing(m,s*18.45,33.59,9.76,1.49,3.52,2,mirror);
    m.box(s*13.16,33.91,.74,1.16,1.14,5.61,pearl);
    m.rect(s*13.16,33.91,.74,1.16,5.61);
    m.box(s*13.72,33.66,20.88,.47,13.42,15.61,0x858e8f);
    m.box(s*13.68,33.78,20.94,.56,12.91,13.47,green);
    m.box(s*15.95,33.86,12.42,.52,6.06,6.44,grey);
    if(m.near)for(let k=0;k<3;k++)
      pane(m,s*(13.26+k*3.81),33.87,2.27,6.6,5.08,grille,0xddd7cc);
  }
  m.box(0,34.67,28.17,4.74,4.83,5.17,0x8ca1a2);
  m.box(0,36.98,28.43,.26,4.65,5.09,pearl);
  m.box(0,33.81,48.76,.44,5.36,5.94,0x737978);
  platform(m,0,35.46,55.94,8.51,-.12,1.12,0xb9baba);
  stair(m,0,39.715,53.36,7,.51,0,1.12,0xc5c5bf);
  if(!m.near)return;
  lyre(m);
  for(let i=-4;i<=4;i++){
    if(i)m.box(5.37*i,33.7,.33,.58,15.29,17.26,grey);
    m.box(i*3.08,34.77,.089,4.22,4.69,4.88,coal);
    m.beam([i*3.08,4.74,36.82],[i*3.08,5.79,34.02],.072,coal);
  }
  for(let i=-5;i<=5;i++)m.box(2.55*i,33.85,.093,.21,1.12,4.74,ivory);
  for(const s of both){
    m.box(s*23.66,33.41,.61,1.23,.9,5.44,stone);
    m.rect(s*23.66,33.41,.65,1.25,5.5);
    for(let k=0;k<2;k++){
      const x=s*(30.6+1.32*k);
      m.box(x,33.19,1.06,.79,.89,1.73,0xc5c7bf);
      pane(m,x,33.626,.85,1.01,.58,grille,0x707779);
    }
  }
  at(m,2.31,-39.1,180,()=>{
    glazing(m,0,0,6.23,.56,3.09,3,door);
    glazing(m,0,0,29.71,7.61,4.06,7,sky,0x94a4a9);
  });
  // The pale paving ends at the edge of the theatre apron.
  paving(m,0,52.19,108,39.28,.022,0xc0bfba);
  for(const z of [46.1,62.55])m.box(0,z,107.96,.34,-.05,.053,0x999e9b);
  for(const x of [-33.91,33.91])m.box(x,54.33,.38,32.59,-.044,.058,0x969e9f);
}

// The lodge is built on a slope. Its short gabled wing and the long
// stepped wing share a joined lower level and have separate roof profiles.
function pitched(m,x,z,w,d,y,h,c=copper) {
  const l=x-w*.5,r=x+w*.5,a=z-d*.5,b=z+d*.5;
  for(const p of [l,r]){
    m.face([p,y,b],[p,y,a],[x,y+h,a],[x,y+h,b],c);
    m.face([p,y-.21,b],[p,y-.21,a],[p,y,a],[p,y,b],tint(c,.68));
  }
  for(const t of [a,b]){
    m.tri([l,y-.21,t],[r,y-.21,t],[x,y+h,t],tint(c,.91));
    if(m.near)for(const p of [l,r])m.beam([p,y,t],[x,y+h,t],.21,0xe4b682);
  }
  m.face([l,y-.21,a],[r,y-.21,a],[r,y-.21,b],[l,y-.21,b],wood);
}
function logSign(m,x,z) {
  at(m,x,z,-9,()=>{
    for(const d of both){
      m.disc(2.16*d,0,.177,-.18,2.51,0xae723c,8);
      m.disc(2.16*d,0,.21,2.47,2.58,0xe0b371,8);
    }
    for(const h of [.36,2.01])m.beam([-2.54,h,0],[2.54,h,0],.28,0xb07036,8);
    m.box(0,0,4.24,.19,.38,2.01,0xa26434);
    for(let i=-6;i<=6;i++)m.disc(i*.314,0,.16,1.76,2.16,0xc88446,7);
    pane(m,0,.15,3.96,.77,.98,masik);
    m.rect(0,0,4.89,.43,2.58);
    m.box(0,0,6.66,2.53,-.18,.12,stone);
    m.box(0,0,6.43,2.3,.1,.17,0x53743c);
    for(const s of both){
      m.box(s*1.29,.91,.27,.18,.16,.39,coal);
      m.box(s*1.29,.88,.32,.28,.36,.45,0xb0a491);
    }
  });
}
// Low roofs follow the angled ends of the mapped foundation. The
// west-facing walls look back over the court between the two blocks.
function wingReturn(m,plan,mid,b,h,exposed){
  m.block(plan,h);
  const p=([x,z],y)=>[x,y,z];
  for(let i=0;i<plan.length;i++){
    const a=plan[i],v=plan[(i+1)%plan.length];
    m.tri(p(a,h),p(v,h),p(mid,h),0x9f503b);
    m.face(p(a,b),p(v,b),p(v,h),p(a,h),0x895646);
    if(!exposed.includes(i))continue;
    const dx=v[0]-a[0],dz=v[1]-a[1],len=hypot(dx,dz);
    at(m,(a[0]+v[0])/2,(a[1]+v[1])/2,Math.atan2(dz,dx)/DEG,()=>{
      if(!m.near){
        m.face([-len/2,h-.32,.16],[len/2,h-.32,.16],[len/2,h,.16],[-len/2,h,.16],copper);
        pane(m,0,.08,len-1.33,h-3.14,2.06,bronze);
        return;
      }
      m.box(0,.35,len+.13,.91,h-.32,h+.09,copper);
      glazing(m,0,.064,len-1.33,h-3.14,2.06,round(len/4.36),bronze);
      for(let t=h-6.33;t>b+2;t-=3.34)
        glazing(m,0,.05,len-1.84,t,2.13,round(len/4.61),amber);
    });
  }
}
function guestWing(m) {
  at(m,26.65,2.18,90,()=>{
    m.box(0,0,69.61,25.4,-12.2,3.97,0x865343,m.near?TEX.stone:0,2.16,.69);
    m.rect(0,0,69.81,25.7,32);
    m.box(0,0,72.72,27.9,3.85,4.37,copper);
    // One end steps back at each level, over a broad ground floor.
    for(let j=0;j<8;j++){
      const h=4.34+3.34*j,w=65.4-j*1.41,x=-2.1-j*.705;
      m.box(x,0,w,21.14,h, h+3.32,j%2?0x955b47:0x9c614e);
      m.box(x,0,w+3.06,24.32,h-.1,h+.27,copper);
      if(m.near)m.box(x,0,w+3.15,24.41,h+.17,h+.36,0xe1bd91);
      for(const s of both){
        at(m,x,s*10.63,s>0?0:180,()=>{
          const n=round(w/5.2);
          if(!m.near){
            pane(m,0,.06,w-.45,h+.63,2.11,bronze);
            return;
          }
          for(let i=0;i<n;i++){
            const p=w*((i+.5)/n-.5),a=w/n;
            pane(m,p,.04,a,h+.31,2.93,logs);
            pane(m,p,.08,a*.79,h+.61,2.24,i%3===2?amber:bronze);
            m.box(p-a*.47,.49,.16,1.01,h+.21,h+3.29,0xc88464);
          }
          m.box(0,1.47,w+.12,.1,h+.42,h+1.09,0x976452);
          m.box(0,1.46,w+.24,.14,h+1.08,h+1.18,0xd89c74);
        });
      }
      at(m,x+w/2,0,-90,()=>{
        pane(m,0,.04,20.74,h+.53,2.58,logs);
        if(!m.near)return;
        for(const s of both)pane(m,s*6.09,.09,3.06,h+.82,1.59,amber);
        m.box(0,1.39,24.08,.19,h+.34,h+1.12,0x9e664e);
        m.box(0,1.38,24.17,.25,h+1.1,h+1.25,0xe1b494);
      });
    }
    m.box(-7.18,0,57.23,23.83,30.95,31.56,copper);
    at(m,-8.31,0,90,()=>pitched(m,0,0,18.8,51.45,31.37,2.96));
    // The high return rises behind the dormer row at the uphill end.
    m.box(-30.73,0,7.67,20.18,31.42,33.25,0x9c5a46);
    pitched(m,-30.77,0,9.64,21.22,33.17,3.77,0xa64e38);
    // Short triangular dormers break up the long red eave.
    if(m.near)for(const s of both)for(let i=0;i<9;i++){
      const x=-28.73+i*5.32;
      at(m,x,s*8.62,s>0?0:180,()=>{
        m.box(0,0,2.84,4.16,31.44,32.57,0xc58769);
        pitched(m,0,0,3.17,4.51,32.56,1.12,0xbd6950);
        pane(m,0,2.11,2.13,31.64,.8,bronze);
      });
    }
    for(const a of [0,180])at(m,0,0,a,()=>glazing(m,0,12.75,63.1,.72,2.7,15,bronze));
    at(m,34.84,0,-90,()=>glazing(m,0,0,21.07,.55,2.81,6,bronze));
  });
  wingReturn(m,[[23.48,-68.65],[28.23,-59.18],[20.06,-48.17],[15.94,-32.24],
    [27.6,-32.32],[55.2,-84.94]],[32,-53],-15.24,6.39,[0,1,2,5]);
  wingReturn(m,[[14.22,36.47],[14.4,43.57],[24.31,44.58],[39.41,36.73]],
    [24,40],-2.72,4.16,[1,2]);
  at(m,49.34,-58.64,117.9,()=>{
    m.box(0,0,68.5,14.5,-15.47,9.71,wood);
    m.rect(0,0,68.78,14.78,12.72);
    at(m,0,0,90,()=>pitched(m,0,0,16.91,70.16,9.68,3.04));
    for(const a of [0,180])at(m,0,0,a,()=>{
      for(let j=0;j<5;j++){
        const h=-8.2+j*3.6;
        glazing(m,0,7.3,63.36,h,2.37,12,j%2?amber:bronze);
        if(m.near)m.box(0,7.62,66.14,.94,h-.32,h-.17,0xc2835d);
      }
    });
    at(m,-34.29,0,90,()=>{
      for(let j=0;j<4;j++)glazing(m,0,0,10.36,-8.15+j*4.27,2.38,3,amber);
    });
  });
}
function lodge(m) {
  at(m,-31.53,25.48,0,()=>{
    lobby(m);
    at(m,0,0,90,()=>pitched(m,0,0,37.82,60.77,11.41,2.21));
    for(const a of [0,180])at(m,0,0,a,()=>{
      for(const s of both)glazing(m,18.46*s,19.32,21.77,1.14,2.68,5,bronze);
      if(a)glazing(m,0,19.33,12.29,.92,2.94,6,door);
      else {
        for(const s of both)glazing(m,4.15*s,19.33,3.97,.92,2.94,2,door);
        m.box(0,19.41,4.36,.29,3.64,4.17,wood);
      }
      for(let j=0;j<2;j++){
        const y=4.46+j*3.51;
        for(const s of both){
          const x=s*16.41;
          glazing(m,x,17.37,23.55,y+.53,2.31,5,j?amber:bronze);
          if(!m.near){
            m.face([x-11.97,y+.28,18.53],[x+11.97,y+.28,18.53],
              [x+11.97,y+.97,18.53],[x-11.97,y+.97,18.53],0x88573b);
            continue;
          }
          m.box(x,18.46,23.94,.14,y+.28,y+.97,0x88573b);
          m.box(x,18.49,24.06,.22,y+.91,y+1.08,0xe4b488);
          for(let i=-2;i<=2;i++)m.box(x+i*4.72,18.34,.19,.18,y+.02,y+3.46,0xf2dfc2);
        }
      }
      if(m.near){
        for(const y of [4.39,8.03,11.48])m.box(0,18.46,60.21,.29,y,y+.21,0xd9b990);
      }
      m.box(0,18.38,8.7,3.68,4.18,12.1,0xb97758);
      glazing(m,0,20.25,6.67,4.64,6.46,3,bronze);
      pitched(m,0,16.76,10.8,9.86,11.98,3.21);
      if(!m.near){
        for(const s of both)m.box(6.75*s,19.69,.44,.93,.13,4.11,stone);
        return;
      }
      for(const s of both){
        m.box(4.04*s,20.27,.31,.48,4.47,12.21,ivory);
        m.box(6.75*s,19.69,.44,.93,.13,4.11,stone);
        m.rect(6.75*s,19.68,.47,.99,4.1);
        for(let i=0;i<5;i++)m.box(s*(8.2+i*4.3),19.64,.18,.62,.2,4.17,0xb07753);
      }
      m.box(0,20.32,8.4,.41,7.74,8.1,copper);
    });
    for(const s of both)at(m,s*28.94,0,-s*90,()=>{
      for(let i=0;i<2;i++)glazing(m,0,.06,33.5,5.13+i*3.42,2.23,6,amber);
    });
  });
  m.box(-80,30.23,39.82,19.17,-7.18,6.35,0x805443);
  m.rect(-80,30.21,39.96,19.62,6.45);
  m.box(-80,30.26,40.61,20.71,6.24,6.67,copper);
  m.box(6.8,18.62,17.88,10.73,-.82,3.77,0x9c6545);
  m.rect(6.8,18.62,18.17,10.88,3.78);
  m.box(6.74,18.62,18.52,11.31,3.68,4.1,copper);
  glazing(m,6.91,24.01,13.95,.75,2.66,4,bronze);
  // The small vermilion roof and green end panel sit below the link.
  at(m,6.68,33.58,0,()=>{
    m.box(0,0,7.24,21.18,-.78,2.54,0x3c826b);
    m.rect(0,0,7.43,21.27,2.6);
    pitched(m,0,0,7.96,22.05,2.53,1.67,0xbb5540);
    glazing(m,0,10.64,2.7,.33,1.91,1,door,0x9a8774);
    if(!m.near)return;
    for(const s of both)for(let j=0;j<5;j++){
      m.box(3.67*s,-8.33+j*4.16,.16,.21,.03,2.49,0xb3a36b);
      m.beam([0,4.23,j*4.33-8.89],[4*s,2.56,j*4.33-8.89],.066,0xd98b61);
    }
  });
  for(const s of both)at(m,-80,30.24+9.61*s,s>0?0:180,()=>{
    glazing(m,0,0,37.77,.63,4.21,7,bronze);
  });
}

export function masikryongHotel(m) {
  lodge(m);
  guestWing(m);
  platform(m,-31.53,46.84,29.8,5.15,-.47,.85);
  stair(m,-31.53,49.415,16.31,5,.47,0,.85,stone,true);
  paving(m,-22.89,55.49,128.4,13.52,.03,0xc9beb0);
  for(const p of [[-86.14,48.6,0,9.7,1.31],[-72,49,0,6.5,.52],[-68.4,48.3,0,7.19,2.2],
    [33,49.4,0,6.77,.82],[38.4,46.71,0,8.28,.07],[31,45.6,0,7.22,3.33]])
    spruce(m,...p);
  if(!m.near){
    at(m,-55.38,49.54,-9,()=>{
      m.box(0,0,4.89,.43,.11,2.58,wood);
      pane(m,0,.24,3.96,.77,.98,masik);
    });
    for(const [x,w] of [[-44.15,6.27],[-18.96,6.12]])m.box(x,50.86,w,1.68,-.05,.87,0x486342);
    return at(m,-31.53,0,0,()=>gabledPorch(m));
  }
  logSign(m,-55.38,49.54);
  bed(m,-44.15,50.86,6.27);
  bed(m,-18.96,50.86,6.12);
  at(m,-31.53,0,0,()=>gabledPorch(m));
}

// The white hotel in Rajin has a fan-shaped upper block, shallow faceted
// bays and an octagonal lookout. Keep the bulk of the mapped low wings
// behind the entry and clear the service drive in front of its steps.
function lantern(m,x,z,r,y,h) {
  const p=(i,t,w=1)=>[x+r*w*cos(i*PI/4+PI/8),t,z+r*w*sin(i*PI/4+PI/8)];
  m.disc(x,z,r*.68,y-.69,y+.76,pearl,8);
  m.ring(x,z,r*.81,r*.81,y+.62,r,r,y+1.21,ivory,8,pearl,PI/8);
  m.ring(x,z,.95*r,.95*r,y+1.12,.95*r,.95*r,y+h-.64,pearl,8,grey,PI/8);
  m.ring(x,z,1.015*r,1.015*r,y+h-.73,r,r,y+h,ivory,8,0xabaea8,PI/8);
  for(let i=0;i<8;i++){
    const a=p(i,y+1.64,.958),b=p(i+1,y+1.64,.958);
    const u=p(i,y+h-.86,.958),v=p(i+1,y+h-.86,.958);
    m.face(a,b,v,u,0xb1c4cc,TEX.screen,sky);
    if(m.near)m.beam(a,u,.16,ivory);
  }
}
function suites(m,x,w,z,y,count,levels){
  const step=w/count;
  for(let j=0;j<levels;j++){
    const h=y+3.11*j;
    for(let i=0;i<count;i++){
      const p=x+step*(i+.5)-w/2;
      if(m.near){
        pane(m,p,z+.044,step*.61,h,1.56,room,(j+i*3)%5?0xd2dadc:0xeff1ee);
        m.box(p,z+.069,step*.63,.23,h+1.58,h+1.68,0xd1d5d4);
      }else pane(m,p,z+.062,step*.6,h,1.54,room,0xc3c3bd);
    }
  }
}
function fanWing(m,s) {
  at(m,s*9.01,.037,s*18.4,()=>{
    const x=7.88*s;
    m.box(x,-7.53,15.89,15.06,-3.23,23.64,0xe7e8e3);
    m.rect(x,-7.53,15.91,15.1,23.66);
    m.box(x,-7.5,16.36,15.41,23.47,23.84,0xe8ece8);
    m.box(x,-7.57,16.05,15.37,7.61,7.95,pearl);
    suites(m,x,15.71,0,8.52,4,5);
    for(let i=0;i<=4;i++){
      const q=i*3.924*s;
      m.box(q,.23,i===4?.48:.36,.68,7.92,23.92,ivory);
    }
    at(m,s*15.85,-7.46,-s*90,()=>{
      suites(m,.22,13.39,0,8.54,3,5);
      m.box(0,.04,15.64,.56,7.59,7.91,pearl);
      m.box(-6.71*s,.12,1.28,.51,7.74,22.98,pearl);
    });
    at(m,x,-15.09,180,()=>suites(m,0,14.75,0,8.61,4,5));
    if(!m.near)return;
    for(let i=0;i<4;i++){
      const u=s*(i+.5)*3.93;
      m.box(u,.04,3.63,.19,22.98,23.53,pearl);
    }
  });
}
function reception(m){
  m.box(0,1.04,48.68,15.93,-.79,5.84,ivory);
  m.rect(0,1.08,48.82,16.06,5.9);
  m.box(0,5.15,13.72,8.39,.23,10.74,pearl);
  m.rect(0,5.25,13.8,8.67,10.81);
  glazing(m,0,9.44,10.32,1.04,3.21,4,door,0xb3b5b3);
  glazing(m,0,9.43,10.5,6.87,2.52,2,sky,0x8b9da4);
  m.box(0,10.06,14.75,4.35,5.92,6.5,ivory);
  m.box(0,9.14,14.64,1.18,10.29,10.82,ivory);
  m.box(0,9.21,9.14,.35,11.32,13.38,ivory);
  pane(m,0,9.43,8.91,11.39,1.91,rajin);
  for(const s of both){
    const x=s*7.23;
    m.box(x,9.76,1.33,2.34,1,12.81,ivory);
    m.rect(x,9.83,1.38,2.41,12.86);
    m.box(s*3.14,9.22,.099,.127,10.75,11.55,grey);
    if(m.near){
      m.box(x,9.77,1.54,2.45,.58,1.39,stone,TEX.stone);
      m.box(x,10.94,1.14,.073,4.16,5.81,pearl);
    }
    const a=[7.73*s,12.79,10.95],b=[20.62*s,6.46,9.47];
    const c=[20.62*s,6.46,7.58],d=[7.73*s,12.79,8.05];
    m.face(a,b,c,d,ivory);
    m.tri(a,b,[a[0],6.46,a[2]],pearl);
    m.tri(d,c,[d[0],6.46,d[2]],stone);
    m.box(16.59*s,9.13,17.73,4.14,5.04,6.66,ivory);
    for(let i=0;i<3;i++){
      const q=s*(10.94+5.23*i);
      at(m,q,9.89,(i%2?1:-1)*s*12,()=>{
        m.box(0,-.83,5.48,2.04,.01,5.24,pearl);
        m.rect(0,-.75,5.55,2.02,5.26);
        glazing(m,0,.22,4.71,.89,3.52,2,sky,0xb2cbd3);
      });
    }
  }
  platform(m,0,9.905,16.01,3.03,-.17,.96);
  stair(m,0,11.42,11.76,6,.39,0,.96,0xa5a7a8);
  for(const s of both) {
    const p=s*8.93;
    spruce(m,p,12.75,0,4.06,2.12*s);
    if(!m.near)continue;
    m.box(6.58*s,12.26,1.07,2.01,-.07,.78,0xbdbaaf,TEX.stone);
    m.box(6.58*s,11.89,1.11,1.22,.77,1.34,0xc3c4bf);
    m.rect(6.58*s,12.28,1.12,2.04,1.35);
    for(let j=0;j<3;j++)crown(m,p+cos(2*j),12.91+.52*sin(j),.03,.74,.99,0x426037,j);
  }
}
export function rajinHotel(m) {
  at(m,-11.69,0,0,()=>{
    m.box(0,-8.32,18.51,16.64,-3.25,22.83,ivory);
    m.box(0,-10.34,27.48,12.32,-3.38,22.46,pearl);
    m.rect(0,-8.02,29,17.11,22.84);
    suites(m,0,18.11,0,8.14,5,5);
    for(const s of both)fanWing(m,s);
    m.box(0,-8.39,18.83,16.98,22.75,23.13,ivory);
    for(const s of both)m.box(9.55*s,-3.33,2.35,7.11,21.63,24.26,pearl);
    lantern(m,0,-7.56,6.18,22.78,4.91);
    reception(m);
    if(m.near){
      at(m,0,-16.71,180,()=>suites(m,0,17.52,0,6.75,5,5));
      for(let i=0;i<4;i++)m.box(0,.074,18.34,.24,10.11+i*3.11,10.23+i*3.11,pearl);
    }
  });
  for(const [x,z,w,d,h] of [[-51.53,3.74,33.6,16.13,7.38],[-51.55,13.22,17.43,5.77,5.74],
    [27.49,-.56,32.18,22.53,9.26],[49.71,4.54,18.88,12.61,6.52]]){
    m.box(x,z,w,d,-3,h,0xdeddd5);
    m.rect(x,z,w,d,h);
    m.box(x,z,w+.61,d+.56,h-.21,h+.18,ivory,0,1,1,stone);
    glazing(m,x,z+d/2+.071,w-.84,1.07,3.35,round(w/4),sky);
    if(m.near)at(m,x,z,180,()=>suites(m,0,w-1.23,d/2,1.8,round(w/3.82),h>6?2:1));
  }
  for(const s of both)at(m,25.1+s*12.48,-10.24,s*42,()=>{
    m.box(0,0,24.26,11.67,-2.97,7.07,pearl);
    m.rect(0,0,24.31,11.81,7.11);
    m.box(0,0,24.78,12.03,6.92,7.33,stone);
    if(m.near)at(m,0,0,180,()=>suites(m,0,22.59,5.86,1.25,5,2));
  });
  m.disc(34.78,12.83,9.5,-3.18,9.92,ivory,8);
  m.disc(34.78,12.83,9.84,9.76,10.16,stone,8);
  m.rect(34.78,12.83,17.69,17.31,10.15);
  for(let i=0;i<4;i++)at(m,34.78,12.83,i*45-67.5,()=>{
    glazing(m,0,8.84,6.11,1.04,3.21,2,sky);
    if(m.near)glazing(m,0,8.84,6.31,5.36,3.05,2,room);
  });
  for(const p of [[-42.91,26.46,7.31,.77],[23.74,19.87,6.42,1.03],[50.38,22.39,7.48,4.23]])
    tree(m,...p);
  if(!m.near)return;
  bed(m,-52.2,20.44,15.21);
  bed(m,13.7,13.87,8.89);
  paving(m,-12.21,13.06,39.67,4.01,.023,0xc4c2bb);
}

// The Songdowon facade is built from three stepped projections on both
// sides. Each wing drops a floor towards the adjoining entrance or end bay.
function bay(m,x,w,d,floors,entrance=false) {
  const z=d/2,deck=4.16,h=deck+3.14*floors;
  m.box(x,0,w,d,-.81,h,0x3f6a81);
  m.rect(x,0,w+.04,d+.27,h);
  for(const s of both)at(m,x,z*s,s>0?0:180,()=>{
    m.box(0,-.04,w,.17,.03,3.98,0x498298);
    if(entrance&&s>0)glazing(m,0,.14,w-.81,.55,3.3,3,door,0x91b4c2);
    else glazing(m,0,.12,w-.68,1.04,2.14,max(1,round(w/6.2)),sky,0x9eb5c6);
  });
  for(let j=0;j<floors;j++){
    const b=deck+j*3.14;
    if(!m.near){
      const l=x-w/2-.355,r=x+w/2+.355,a=b-.31,t=b+.81,k=z+1.115;
      for(const p of [-k,k])m.face([l,a,p],[r,a,p],[r,t,p],[l,t,p],pearl);
      if(floors>5||abs(x)>46)for(const u of [l,r]){
        if(abs(x)>46&&abs(u)<abs(x))continue;
        m.face([u,a,-k],[u,a,k],[u,t,k],[u,t,-k],pearl);
      }
    }else{
      m.box(x,0,w+.71,d+2.23,b-.31,b+.41,pearl);
      m.box(x,0,w+.78,d+2.29,b+.33,b+.56,0x43879b);
      m.box(x,0,w+.74,d+2.26,b+.51,b+.81,ivory);
    }
    for(const s of both){
      const n=m.near?max(1,round(w/7)):1;
      for(let i=0;i<n;i++){
        const u=x+w*((i+.5)/n-.5);
        pane(m,u,s*(z+.08),w/n-.24,b+.86,1.74,sky,(i+j)%3?0xb1c2ce:0x8babb9);
      }
    }
    if(!m.near)continue;
    for(const s of both)at(m,x+w*s*.5,0,-s*90,()=>{
      for(const end of both)pane(m,end*(z-1.83),.055,3.34,b+.83,1.78,sky,0xa2bdc8);
    });
  }
  m.box(x,0,w+.88,d+2.41,h-.26,h+.07,0x47899c);
  m.box(x,0,w+.96,d+2.52,h+.04,h+.94,ivory,0,1,1,0x9aa9aa);
  if(entrance){
    platform(m,x,z+1.09,w-.12,2.94,-.06,.51);
    stair(m,x,z+2.56,w-.74,3,.407,0,.51);
  }
}
function terraceCrown(m,x){
  m.box(x,0,8.01,13.82,26.31,28.21,0x618b9e);
  m.box(x,0,8.44,14.31,28.11,28.43,ivory);
  if(!m.near)return;
  m.disc(x,18.22,.071,26.31,31.54,grey,6);
  const p=i=>[x+.71*cos(i*PI/7),26.94+.71*sin(i*PI/7),21.67];
  for(let j=0;j<14;j++)m.beam(p(j),p(j+1),.091,0xbda562);
  m.beam([x,26.88,18.24],[x,26.88,21.73],.067,grey);
}
function willowy(m,x,z,h,seed) {
  const p=[x,-.34,z],q=[x+.65*cos(seed),.72*h,z+.63*sin(seed)];
  m.rect(x,z,.54,.54,h);
  m.beam(p,q,.41,0x6c5941,6);
  if(!m.near){
    m.foliage(()=>crown(m,x,z,.19*h,.43*h,h*.81,0x6f8d3a,seed));
    return;
  }
  for(let j=0;j<9;j++){
    const a=seed+j*2.38,r=(.18+.135*abs(sin(2*j)))*h;
    const u=x+r*cos(a),v=z+r*sin(a),b=h*(.62+.085*sin(a));
    m.beam(mix(p,q,.36+.057*j),[u,b,v],.17,0x685336);
    m.beam([u,b,v],[u+.47*cos(a),b+.26,v+.47*sin(a)],.085,wood);
    m.foliage(()=>{
      crown(m,u,v,b-.88,.24*h,.31*h,0x637d3c,a);
      for(let i=-1;i<=1;i++){
        const k=a+.57*i,dx=cos(k)*.185*h,dz=sin(k)*.185*h;
        crown(m,u+dx,v+dz,.73+.37*abs(sin(a*4+i)),.76,b+.19,0x6d873e,k);
      }
    });
  }
}
// The lakeside path follows the landward end of the mapped crossing.
// A separate retaining face reaches below the waterline so a low shore
// sample never exposes the bottom of the paved path.
function promenade(m) {
  at(m,63.007,49.998,-24,()=>{
    const w=48,d=6.48;
    m.box(w/2,0,w,d,-2.14,.074,0x918b7c,m.near?TEX.stone:0,1.31,.52,0xa46150);
    m.tread(w/2,0,w,d,.074);
    m.box(w+4.59,0,9.18,8.62,-2.03,.08,0x857f77,m.near?TEX.stone:0,1.26,.51,stone);
    m.tread(w+4.59,0,9.18,8.62,.08);
    if(!m.near)return;
    for(let i=0;i<29;i++)for(const s of both){
      const a=i*w/29,b=(i+1)*w/29,y=.10;
      m.face([a,y,s*d/2],[b,y,s*d/2],[b,y,0],[a,y,0],i%2?0xfcf5ef:0xf8f0ea,TEX.screen,brick);
    }
    for(const s of both){
      m.box(w/2,s*(d/2-.08),w,.29,.06,.17,0xb9b09f);
      m.box(w+4.59,s*4.17,9.18,.24,.07,.18,0xb8b0a6);
    }
    paving(m,w+4.59,0,8.7,8.11,.12,0xc1afa2);
    for(let i=0;i<6;i++){
      const z=(i-2.5)*1.365;
      m.box(w+9.08,z,.29,1.33,.07,.19,i%2?0xbcb8ac:0xaaa79d);
    }
    // A short stone balustrade only at the end of the lookout. The
    // adjoining brick path stays open on both sides, as in the panorama.
    at(m,w+9.02,0,-90,()=>{
      m.box(0,0,8.13,.23,.16,.28,0x94928d);
      m.box(0,0,8.24,.28,.92,1.07,0xc5c4bc);
      m.box(0,0,8.21,.19,.85,.93,0x868887);
      m.rect(0,0,8.23,.34,1.17);
      for(let i=-8;i<=8;i++){
        const x=i*.49;
        if(i%4){
          m.box(x,0,.137,.16,.23,.89,0xb4b6b2);
        }else{
          m.box(x,0,.35,.38,.17,1.14,0xaaa9a4);
          m.box(x,0,.44,.42,1.08,1.22,0xc7c6be);
          m.box(x,0,.38,.37,1.18,1.26,0xd3cfc6);
        }
      }
    });
    for(let i=0;i<7;i++){
      const x=3.82+i*7.13;
      m.box(x,3.25,.49,.32,-1.99,.047,0xa89d89);
    }
  });
}
export function songdowonLake(m) {
  const central=[[-32.54,14.42,40.05],[-1,15.86,40.53],[30.67,15.34,40.35]];
  for(const [x,w,d] of central){
    at(m,0,x>0?-.41:0,0,()=>{
      bay(m,x,w,d,7);
      terraceCrown(m,x);
    });
  }
  for(const [x,w,d]of [[-42.34,5.21,31.58],[-22.52,5.71,31.91],[-11.24,4.81,32.52],
    [9.71,5.66,32.66],[20.39,5.31,32.61],[41.84,7.19,30.16]])bay(m,x,w,d,6);
  bay(m,-16.65,6.14,27.57,5,true);
  bay(m,15.14,5.75,28.17,5,true);
  for(const s of both){
    const x=s*47.91;
    bay(m,x,6.14,23.04,5);
    at(m,s*51.03,0,-90*s,()=>{
      glazing(m,0,.10,19.81,1.04,2.17,3,sky);
      for(let j=0;j<5;j++)glazing(m,0,.13,21.36,5.02+3.14*j,1.84,4,sky);
    });
  }
  promenade(m);
  willowy(m,49.74,41.56,8.31,.97);
  willowy(m,47.33,62,7.78,2.13);
  willowy(m,108.56,23.3,6.61,1.88);
  tree(m,-43.55,30.79,6.98,.06);
  tree(m,-45.12,58.38,8.62,.92);
  tree(m,22.03,66.33,6.51,2.03);
  aviary(m);
  shoreGarden(m);
  waterCrossings(m);
  if(!m.near)return;
  paving(m,.3,38.69,103.45,43.11,.022,0xb4b6b4);
  for(const [x,z]of [[33.05,34.28],[34.43,68.03]]){
    m.disc(x,z,3.76,-.19,.21,0x8a948b,20);
    m.disc(x,z,3.52,.17,.29,0x597442,18);
    m.block(Array.from({length:12},(_,i)=>
      [x+3.75*cos(i*PI/6),z+3.75*sin(i*PI/6)]),1);
    for(let i=0;i<8;i++){
      const q=i*PI/4;
      crown(m,x+2.22*cos(q),z+2.22*sin(q),.21,1.03,.88,0x486137,q);
    }
    tree(m,x,z,5.6,x);
  }
  for(const x of [-37,-5.4,9.1])bed(m,x,26.94,8.32);
  for(const x of [-31,9.3])bed(m,x,58.18,11.12);
}
