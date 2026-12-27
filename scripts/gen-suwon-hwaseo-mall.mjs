// Starfield Suwon. The long sides follow Suseong-ro.
// OpenStreetMap contributors (ODbL), way 916917808. Local axes in metres.
import {ShapeUtils,Vector2} from 'three';
import {addBox,addQuad,addStrut,addPolyFrustum,mulberry32} from './lib/heritage-park-kit.mjs';
import {edges,shadow,silver} from './lib/residential-shell.mjs';
import {highriseAtlas} from './lib/highrise-atlas.mjs';

const id='suwon-hwaseo-mall',x=1194,z=30963,top=49.8;
const stone=0xd5c8b6,lintel=0xb0a9a1,brown=0x796858,blue=0x3b596a,tin=0xa0abae,ice=0xb9d4d9;
const grass=0x7a9652,foliage=0x567339,wood=0x845e47;
const random=mulberry32(x+z);
const axis=Math.atan2(-.4925,1),c=Math.cos(axis),s=Math.sin(axis);
const world=([a,d])=>[+(c*a-s*d).toFixed(2),+(s*a+c*d).toFixed(2)];
const plan=[
  [-96.55,-51.56],[-92.26,-51.9],[109.04,-50.97],[116.06,-50.97],[119.6,-50.67],[122.38,-49.3],
  [124.27,-47.04],[125.27,-44.09],[125.78,-41.05],[133.73,31.53],[133.45,37.3],[132.48,39.72],
  [130.62,41.7],[127.23,43.82],[122.05,45.06],[112.48,45.48],[-21.64,46.19],[-80.44,46.55],
  [-87.38,45.47],[-94.46,43.1],[-99.13,40.13],[-102.82,36.08],[-106.44,29.62],[-108.26,24.71],
  [-109.37,18.37],[-108.59,5.93],[-107.14,-5.39],[-107.41,-13.22],[-109.42,-26.8],
  [-108.99,-37.18],[-106.8,-44.35],[-102.71,-49.02],
];
const off=[0,0,0],warm=[226,190,132];
// The first strip holds a staggered metal rainscreen. The two lower strips
// model reflections and the difference between the shop windows and the lobby.
function paint(x,y){
  if(y<96){
    const row=y>>3,p=(x+row*11)%256,glint=((row+11)*13+(p>>5)*5)%7===1;
    const base=glint?[160,172,177]:[206,199,187];
    const d=((row*13+(p>>5)*7)%9)-5;
    const seam=y%8===0||p%32===0;
    const strength=(1+Math.cos(y*.065))*9;
    return [base.map(q=>q+d-(seam?22:0)),[9+strength,9+strength,9+strength*.85]];
  }
  if(y<160){
    const u=x%32,v=y-96;
    const bright=x>=128,bias=(x>>5)%4;
    const color=bright?[156,193,209]:[36,83,119];
    const seam=u===0||u===31||v%13===0;
    const edge=bright?31-u:u;
    const day=color.map(q=>Math.max(0,q+Math.round(12*Math.cos(v*.05)+edge*.54+bias*3)-(seam?34:0)));
    const glow=(bright?11:6)+(bright?40:16)*(v/63)**3;
    return [day,seam?off:[glow*.59,glow*.88,glow*1.1]];
  }
  const upper=y<256,u=x%16,v=(y-128)%32,j=x>>4,k=(y-128)>>5;
  if(u===0||v===0)return [[51,69,77],off];
  const beam=v===6||v===27,tint=(j*31+k*17)%26;
  const sky=(upper?3-k:7-k)*14+Math.round(17*Math.sin(.052*x+v*.056));
  const tinted=[71,113,136].map(q=>q+tint+sky+(u>12?6:0)-(beam?27:0));
  const lit=upper?(j<5||j>8||k===3):true;
  const base=(j<5&&upper)||k===4?[153,187,198]:warm;
  const light=v>=2&&v<5&&u>1&&u<15;
  const inside=v>11&&v<26&&((j%3===0&&u<6)||(v>19&&u>9));
  const row=[0,.29,.47,.69,.37,.46,.58,.79][k];
  const ratio=(lit?1:.45)*(beam?.18:inside?.39:light?1:1-v*.013)*(light?.97:row);
  return [tinted,base.map(q=>Math.round(ratio*q))];
}
const kit=highriseAtlas(x,{paint,trim:[238,205,149]});
const {b,lamp,face,litQuad}=kit;
const coll=[];
const hit=(pts,low,h)=>coll.push({pts:pts.map(world),low,h});
const beam=(l,r,radius=.12,col=silver)=>addStrut(b,l,r,radius,col);
const box=(...args)=>addBox(b,...args);
const rod=(u,d,y,h,r,hex,n=10)=>addPolyFrustum(b,{cx:u,cz:d,y0:y,y1:h,r0:r,r1:r,sides:n,hex});
const quad=(...args)=>addQuad(b,...args);
function flat(path,y,color,up=true){
  for(const indices of ShapeUtils.triangulateShape(path.map(p=>new Vector2(...p)),[])){
    if(up)indices.reverse();
    b.pushTri(0,...indices.map(i=>[path[i][0],y,path[i][1]]),color);
  }
}
function floor(path,y,h,col){
  edges(b,path,(i,l,p,band)=>band(0,1,y,h,0,col));
  flat(path,h,col);
  flat(path,y,lintel,false);
  hit(path,y,h);
}
function panel(p,t,u,y,h,d,strip,span){
  const width=Math.min(256,span*(strip===0?32:16));
  const a=Math.floor(random()*(257-width));
  const left=strip?Math.floor(a/16)*16:a;
  face([p(t,y,d),p(t,h,d),p(u,h,d),p(u,y,d)],left,[0,160,256][strip],width,[96,96,128][strip]);
}
function cladding(p,length,y,h,depth,kind=0){
  const n=Math.ceil(length/(kind?30:42));
  for(let j=0;j<n;j++){
    panel(p,j/n,(j+1)/n,y,h,depth,kind,Math.max(1,Math.round(length/n/(kind?2:5.3))));
  }
}

const eave=44.8,belt=30.6,corner=21.25;
const cornerPoint=(u,d)=>[-97.4+.758*u-.652*d,41.6+.652*u+.758*d];
const mouth=[cornerPoint(8.9,-4.33),cornerPoint(7.25,-10),cornerPoint(-7.25,-10),cornerPoint(-9.3,-3.42)];
const lower=[...plan.slice(0,19),...mouth,...plan.slice(22)];
hit(lower,-7,corner);
hit(plan,corner,eave);
flat(plan,eave,0xb3b6ae);
flat(plan,corner,0xa69b8e,false);
function upper(){
  edges(b,plan,(i,len,p,band)=>{
    band(0,1,corner,belt,0,lintel);
    cladding(p,len,corner+.15,belt-.42,.04);
    band(0,1,belt-.51,belt,.13,shadow);
    if(i>8){
      lamp(band,0,1,corner+.095,corner+.29,.12,'shop');
      lamp(band,0,1,belt-.46,belt-.27,.21,'glass');
    }
    const back=i<8||i>=28;
    const n=Math.max(1,Math.round(len/(back?4.4:3.47)));
    // Opposite tapers on either side of each fold in the upper blue ribbon.
    for(let k=0;k<n;k++){
      const l=k/n,r=(k+1)/n;
      const lo=.79;
      const a=l+lo/n,d=l+(1-lo)/n;
      const crease=.34+Math.min(.44,len/n*.097);
      const h=belt-.04;
      const j=32*((3*i+k)%4);
      face([p(l,h),p(l,eave),p(d,eave,crease),p(a,h,crease)],j,96,32,64);
      face([p(a,h,crease),p(d,eave,crease),p(r,eave),p(r,h)],128+j,96,32,64);
      b.pushTri(0,p(l,h),p(a,h,crease),p(r,h),shadow);
      b.pushTri(0,p(l,eave),p(r,eave),p(d,eave,crease),silver);
      band(l,l+.08/len,belt,eave,.085,0x294258);
      const cap=(t,h)=>p(t,h,crease+.021);
      quad(cap(a,h),cap(d,eave),cap(d+.069/len,eave),cap(a+.069/len,h),ice);
      if(!back){
        litQuad(p(l,h,.02),p(l,h+.14,.02),p(a,h+.14,crease+.03),p(a,h,crease+.03),'steel');
        litQuad(p(a,h,crease+.03),p(a,h+.14,crease+.03),p(r,h+.14,.02),p(r,h,.02),'glass');
      }
    }
    band(0,1,eave-.12,eave+.26,.1,ice);
    band(0,1,eave,eave+.26,-.64,blue);
    quad(p(0,eave+.26,.1),p(1,eave+.26,.1),p(1,eave+.26,-.64),p(0,eave+.26,-.64),silver);
  });
}
function entrance(p,band,len,t,y,width){
  const l=t-width/(2*len),r=t+width/(2*len),n=Math.round(width/1.56);
  band(l,r,y-1,y+5.52,.32,shadow);
  for(let j=0;j<n;j++){
    const a=l+(r-l)*j/n,d=l+(r-l)*(j+1)/n;
    lamp(band,a,d,y-.2,y+3.41,.38,j===0||j===n-1?'glass':'lobby');
    band(a,d,y+3.55,y+5.38,.39,blue);
    band(a,a+.15/len,y-.34,y+5.38,.57,tin);
    band(a,d,y+.07,y+.25,.51,tin);
    band(a,d,y+1.12,y+1.26,.52,ice);
    band(a,d,y+3.29,y+3.51,.62,lintel);
    const u=j%2? a+.21/len : d-.21/len;
    beam(p(u,y+.76,.71),p(u,y+1.92,.71),.047,shadow);
    for(const h of [.84,1.86])beam(p(u,y+h,.4),p(u,y+h,.71),.032,shadow);
  }
  band(r-.11/len,r,y-.2,y+5.52,.56,tin);
  const a=l-.9/len,d=r+.9/len;
  quad(p(a,y+4.78,3.14),p(d,y+4.78,3.14),p(d,y+4.78),p(a,y+4.78),stone);
  quad(p(a,y+4.46),p(d,y+4.46),p(d,y+4.46,3.14),p(a,y+4.46,3.14),lintel);
  band(a,d,y+4.46,y+4.79,3.14,tin);
  lamp(band,a,d,y+4.44,y+4.54,3.17);
  for(const u of [a,d]){
    beam(p(u,y+4.67,.31),p(u,y+4.67,3.14),.19,stone);
    beam(p(u,y+6.38,.14),p(u,y+4.78,2.99),.085,tin);
  }
}
function lowerFloors(){
  edges(b,lower,(i,len,p,band)=>{
    const main=i===20,show=i>=14&&i<=27,street=i===15||i===16,east=i===8;
    const rear=i===1||i===0||i>28;
    band(0,1,-7,corner,0,blue);
    const h=street||east?15.14:corner;
    if(show||east){
      cladding(p,len,-.52,h,.08,i>=17&&i<=23?2:1);
      if(street||east)cladding(p,len,h,corner,.13);
      const n=Math.ceil(len/2.28);
      for(let k=0;k<n;k++){
        const u=k/n;
        band(u,u+.099/len,-.54,h,.16,blue);
        if(k%12===0&&(street||east)){
          const [a,,d]=p(u,0,.24);
          rod(a,d,-1,corner,.64,lintel);
          for(const y of [5.94,h-.37])rod(a,d,y,y+.18,.72,silver);
        }
      }
      for(let y=2.97;y<h;y+=3.08){
        band(0,1,y-.09,y+.09,.19,blue);
        if(y<6&&len>21)lamp(band,0,1,y+.09,y+.17,.21,'shop');
      }
      if(street||east)band(0,1,h-.37,h,.28,tin);
    }else{
      cladding(p,len,4.3,corner,.07);
      band(0,1,-1.1,4.3,.09,shadow);
      const n=Math.ceil(len/4.38);
      for(let k=0;k<n;k++){
        const u=k/n;
        if(k%6===1)lamp(band,u,(k+1)/n,.26,4.1,.13,'shop');
        else band(u,(k+1)/n,.1,4.12,.13,blue);
        band(u,u+.16/len,-.6,4.3,.23,tin);
      }
      for(const high of [4.34,11.87,18.46])band(0,1,high-.28,high,.27,stone);
      if(rear&&len>27){
        for(let k=1;k<Math.floor(len/11);k+=2){
          const l=k*11/len,r=l+7/len;
          band(l,r,8.71,11.59,.29,shadow);
          for(let f=0;f<10;f++){
            const y=8.8+f*.27;
            band(l,r,y,y+.09,.38,tin);
          }
        }
      }
    }
    if(i===1){
      // The two parking access lanes face away from Suseong-ro.
      for(const u of [.47,.609]){
        const l=u-6.53/len,r=u+6.53/len;
        band(l,r,-.5,5.31,.39,shadow);
        for(const v of [l,u,r]){
          band(v-.21/len,v+.21/len,-.5,5.45,.56,stone);
          for(let j=0;j<4;j++)band(v-.21/len,v+.21/len,.43+j*.54,.66+j*.54,.59,0xe3b247);
        }
        band(l,r,4.66,5.42,.63,blue);
        lamp(band,l,r,4.44,4.6,.63);
        for(const v of [l+3.1/len,r-3.1/len]){
          lamp(band,v-.46/len,v+.46/len,4.87,5.08,.73,'red');
        }
      }
    }
    if(i===15){
      // The central glass bay cuts up through the silver courses.
      const u=.71,l=u-12.5/len,r=u+12.5/len;
      panel(p,l,r,.14,belt-.47,.87,2,14);
      for(let j=0;j<=14;j++){
        const t=l+(r-l)*j/14;
        beam(p(t,-.38,.99),p(t,belt-.45,.99),j%7===0?.4:.092,tin);
      }
      for(let j=1;j<10;j++)band(l,r,j*3.01-.13,j*3.01,1.02,blue);
      for(const t of [l,r])quad(p(t,0,.89),p(t,belt,.89),p(t,belt),p(t,0),blue);
      entrance((a,h,d=0)=>p(a,h,d+1.03),(a,b,y,h,d,...args)=>band(a,b,y,h,d+1.03,...args),len,u,-.12,14.6);
    }
    if(main){
      entrance(p,band,len,.5,.15,11.8);
      for(const y of [6.9,10.32,13.41,16.44]){
        band(0,1,y-.31,y,.29,ice);
        lamp(band,0,1,y,y+.11,.33,'glass');
      }
    }
    if(east)entrance(p,band,len,.69,-.19,13.8);
    if(i===16)entrance(p,band,len,.31,.07,12.91);
  });
}

// Covered plaza and the curved flight up to the projecting first terrace.
function plaza(){
  const W=(u,y,d)=>{
    const [a,v]=cornerPoint(u,d);
    return [a,y,v];
  };
  const platform=[[-29,-17],[-20,-11],[-10,-5],[0,-10],[11,-4],[20,-11],[26,-13],
    [27,-9],[14,2],[7,4.5],[2,5],[2,13],[-5,13],[-9,12],[-12,10],[-15,6],[-17,.2],[-26,-9],[-30,-14]];
  floor(platform.map(q=>cornerPoint(...q)),5.54,6.51,stone);
  for(const [u,d] of [[-24,-11],[-15,-1],[-9,6.9],[-3.1,8.6],[9,1],[21,-8]]){
    const [a,v]=cornerPoint(u,d);
    rod(a,v,-1,5.62,.74,lintel,16);
    rod(a,v,.11,.62,.83,brown);
    rod(a,v,5.29,5.54,.92,stone);
    hit(Array.from({length:8},(_,i)=>[a+.74*Math.cos(i*Math.PI/4),v+.74*Math.sin(i*Math.PI/4)]),-1,5.56);
  }
  for(let k=7;k<platform.length-1;k++){
    if(k===10)continue;
    const [u,d]=platform[k],[v,f]=platform[k+1];
    for(const h of [6.61,7.69])beam(W(u,h,d),W(v,h,f),.076,tin);
    const n=Math.ceil(Math.hypot(u-v,d-f)/1.6);
    for(let j=0;j<=n;j++){
      const a=u+j/n*(v-u),z=d+j/n*(f-d);
      beam(W(a,6.48,z),W(a,7.71,z),.052,blue);
    }
  }
  // Glass lift beside the curved entrance, linked to the upper terrace.
  const shaft=[[-25,-3.1],[-20.5,-3.1],[-20.5,1.3],[-25,1.3]].map(q=>cornerPoint(...q));
  hit(shaft,-1,12.09);
  edges(b,shaft,(i,len,p,band)=>{
    panel(p,0,1,-.32,11.61,0,1,3);
    for(let j=0;j<=4;j++){
      const u=j/4;
      beam(p(u,-.6,.08),p(u,11.78,.08),j===0||j===4?.19:.073,tin);
    }
    for(const h of [3.49,6.3,9.47,11.62]){
      band(0,1,h-.15,h+.16,.13,ice);
      if(h===6.3||h===11.62)lamp(band,0,1,h+.17,h+.28,.17);
    }
    band(0,1,11.72,12.09,0,tin);
    if(i===2){
      band(.21,.79,.15,3.21,.15,shadow);
      for(const l of [.23,.51])lamp(band,l,l+.26,.19,3.08,.18,'shop');
      band(.81,.89,1.19,1.52,.19,brown);
      lamp(band,.82,.88,1.28,1.39,.21);
    }
  });
  flat(shaft,12.09,stone);
  floor([[-25,-10.2],[-20.5,-5.78],[-20.5,-3.1],[-25,-3.1]].map(q=>cornerPoint(...q)),5.89,6.51,stone);
  for(const [u,d] of [[-25,-10],[-20.5,-5.9]]){
    for(const h of [7.16,7.73])beam(W(u,h,d),W(u,h,-3.1),.075,tin);
    beam(W(u,6.51,-4.34),W(u,7.73,-4.34),.08,tin);
  }
  for(const h of [5.68,6.47]){
    for(let j=7;j<platform.length-1;j++){
      if(j===10)continue;
      const [a,d]=platform[j],[v,f]=platform[j+1];
      const glow=(u,y,d)=>W(u,y,d+.06);
      litQuad(glow(a,h-.095,d),glow(a,h,d),glow(v,h,f),glow(v,h-.095,f),h>6?'glass':'shop');
    }
  }
  // Pools of light under the overhang. These faces point down.
  for(let j=0;j<3;j++)for(let i=0;i<=7;i++){
    const u=-12.25+i*3.5,d=-3+j*3.24;
    if(Math.abs(u)>9&&d>0)continue;
    const r=.29,y=5.508;
    litQuad(W(u-r,y,d-r),W(u+r,y,d-r),W(u+r,y,d+r),W(u-r,y,d+r),'lobby');
    for(const angle of [0,Math.PI/2]){
      const line=t=>W(u+t*Math.cos(angle),y+.014,d+t*Math.sin(angle));
      beam(line(-.47),line(.47),.056,brown);
    }
  }
  for(const [a,d] of [[-14,3.2],[-6,6.4],[1,3.4],[8,.1]]){
    const t=(x,v)=>W(x,5.526,v);
    litQuad(t(a-1,d-.09),t(a+1,d-.09),t(a+1,d+.09),t(a-1,d+.09),'shop');
  }
  const count=36,run=(i,r)=>cornerPoint(2+r*Math.sin(i*.0335),-7+r*Math.cos(i*.0335));
  for(let k=0;k<count;k++){
    const y=.14+(6.51-.14)*(count-k)/count;
    const step=[run(k,14),run(k+1,14),run(k+1,20),run(k,20)];
    const drop=(6.51-.14)/count;
    flat(step,y,k%2===0?stone:lintel);
    hit(step,y-.86,y);
    const stair=(j,h)=>[step[j][0],h,step[j][1]];
    quad(stair(1,y),stair(2,y),stair(2,y-drop),stair(1,y-drop),lintel);
    quad(stair(0,y-.86),stair(3,y-.86),stair(2,y-.86-drop),stair(1,y-.86-drop),stone);
    for(const i of [0,3]){
      const [a,d]=step[i],[v,f]=step[i===0?1:2];
      const ph=y+1.05,eh=y+.87;
      beam([a,ph,d],[v,eh,f],.071,brown);
      if(k%2===0)beam([a,y-.15,d],[a,ph,d],.065,tin);
      const atTop=(x,h,z,r)=>[x,h+r,z];
      const wall=(u,h,v)=>[u,h-.86,v];
      quad(wall(a,y,d),[a,y,d],[v,y,f],wall(v,y-drop,f),stone);
      const trim=(u,h,v,t)=>[u,h+t,v+.037];
      litQuad(trim(a,y,d,-.68),trim(a,y,d,-.54),trim(v,y-drop,f,-.54),trim(v,y-drop,f,-.68),'shop');
      quad(atTop(a,ph,d,-1.36),atTop(a,ph,d,-.4),atTop(v,eh,f,-.4),atTop(v,eh,f,-1.36),stone);
      if(k%3===0)litQuad([a,y+.35,d],[a,y+.46,d],[v,y+.26,f],[v,y+.15,f],'shop');
    }
  }
}

function garden(){
  // The open-air garden is on 8F. Keep the route between the reading
  // room and the dog runs clear. Its exact layout is an estimate.
  const r=eave;
  function block(a,d,u,v,y,h,color){
    box(a,u,y,h,d,v,color);
    hit([[a,d],[u,d],[u,v],[a,v]],y,h);
  }
  function tree(a,d,size){
    const y=r+.31;
    rod(a,d,y,y+size*.67,.135,wood,6);
    for(const [dx,dz,h,radius] of [[0,0,.68,.38],[.16,.16,.82,.21],[-.21,-.13,.76,.27]]){
      const color=random()<.5?0x61813b:0x74914e;
      const ox=a+dx*size,oz=d+dz*size;
      addPolyFrustum(b,{cx:ox,cz:oz,y0:y+size*(h-.25),y1:y+size*h,r0:.28,r1:size*radius,hex:color,sides:5,capTop:false});
      addPolyFrustum(b,{cx:ox,cz:oz,y0:y+size*h,y1:y+size*(h+.19),r0:size*radius,r1:.19,hex:color,sides:5});
    }
  }
  block(-94,-41,90,-9,r,48.16,0x939b9f);
  for(const a of [-92,-57,48]){
    box(a,a+30,48.16,48.69,-37,-17,0x717d85);
    for(let i=0;i<3;i++){
      const u=a+1+10*i;
      box(u,u+8,48.69,49.51,-34,-20,0x8c9799);
      for(const d of [-31,-24]){
        rod(u+4,d,49.51,top-.19,2.65,shadow,8);
        rod(u+4,d,top-.19,top,.73,tin,6);
        for(let j=0;j<4;j++){
          const q=j*Math.PI/4;
          const off=(t,w)=>[u+4+Math.cos(q)*t-w*Math.sin(q),top-.12,d+Math.sin(q)*t+w*Math.cos(q)];
          quad(off(-2.48,-.1),off(-2.48,.1),off(2.48,.1),off(2.48,-.1),silver);
        }
      }
    }
  }
  // The tall library atrium draws daylight from a glazed roof.
  const light=(a,d)=>[a,48.35+1.24*Math.cos((d+24)*Math.PI/54),d];
  const glass=(a,d)=>[a,light(a,d)[1]+.069,d];
  for(let k=0;k<9;k++){
    const d=-37.5+3*k;
    for(let j=0;j<18;j++){
      const a=-22+3.5*j;
      litQuad(light(a,d),light(a,d+3),light(a+3.5,d+3),light(a+3.5,d),j%7===0?'glass':'shop');
      quad(glass(a,d),glass(a,d+3),glass(a+.105,d+3),glass(a+.105,d),ice);
    }
    beam(glass(-22,d),glass(41,d),.14,tin);
  }
  for(const u of [-22,41])for(let k=0;k<9;k++){
    const d=-37.5+3*k;
    quad([u,48.14,d],light(u,d),light(u,d+3),[u,48.14,d+3],silver);
  }
  for(const d of [-37.5,-10.5])quad([-22,48.14,d],light(-22,d),light(41,d),[41,48.14,d],blue);
  for(let j=0;j<66;j++){
    const a=-93+j*2.74;
    box(a,a+.22,r,48.15,-8.99,-8.64,stone);
  }
  const lawn=[[-86,-4,-52,37],[-43,10,4,36],[18,-3,42,24],[49,7,98,33]];
  for(const [a,d,u,v] of lawn){
    box(a,u,r,r+.21,d,v,foliage);
    box(a+.8,u-.8,r+.2,r+.29,d+.8,v-.8,grass);
    for(const z of [d+.54,v-.54]){
      litQuad([a+.54,r+.23,z],[a+.54,r+.23,z+.19],[u-.54,r+.23,z+.19],[u-.54,r+.23,z],'shop');
    }
    for(let k=0;k<5;k++)tree(a+3+k*(u-a-6)/4,v-3,3.33+.76*random());
    for(let k=0;k<2;k++)tree(a+3,d+3+8*k,3.64);
    for(const z of [d,v]){
      for(let k=0;k<6;k++){
        const x=a+(u-a)*k/5;
        beam([x,r,z],[x,r+1.35,z],.077,tin);
      }
      for(const h of [.72,1.35])beam([a,r+h,z],[u,r+h,z],.07,tin);
    }
  }
  // A winding timber walk around the reading garden. A warm strip
  // follows the outside edge between low clumps of foliage.
  for(const [a,d,rx,rz] of [[-69,21,13.7,10.8],[-19.5,23,19.6,10],[72,19,21,10.6]]){
    const point=(i,j,y=r+.345)=>{
      const t=i*Math.PI/20;
      return [a+(rx+j)*Math.cos(t)+.57*Math.sin(t*3),y,d+(rz+j)*Math.sin(t)];
    };
    for(let i=0;i<40;i++){
      quad(point(i,-1),point(i+1,-1),point(i+1,1),point(i,1),i%2?0xc09d78:0xb49572);
      if(i%2===0){
        litQuad(point(i,.77,r+.358),point(i+.71,.77,r+.358),
          point(i+.71,.91,r+.358),point(i,.91,r+.358),'lobby');
      }
      if(i%4===1){
        const [u,,v]=point(i,-2.42);
        const color=[0xa7ad7b,0x85a450,0xb8a2a1][i%3];
        addPolyFrustum(b,{cx:u,cz:v,y0:r+.27,y1:r+.84,r0:1.1,r1:.78,hex:color,sides:6});
      }
    }
  }
  // Reading room with vertical timber fins, broad windows and a low bench.
  block(-86,-1.9,-55,9.6,r+.29,48.47,wood);
  box(-86.4,-54.6,48.47,48.73,-2.23,10.08,brown);
  for(let j=0;j<25;j++){
    const u=-85.4+j*1.22;
    litQuad([u,r+.34,9.62],[u,48,9.62],[u+1.17,48,9.62],[u+1.17,r+.34,9.62],j%5===0?'glass':'shop');
    box(u,u+.13,r+.29,48.39,9.68,10.04,brown);
  }
  for(const a of [-77,-61,31]){
    rod(a,19,r+.24,r+3.75,.16,brown,8);
    addPolyFrustum(b,{cx:a,cz:19,y0:r+3.35,y1:r+3.89,r0:5.17,r1:.23,sides:20,hex:0xc44b41,altHex:0xbb423d,capBot:true});
    for(const d of [15,22]){
      box(a-2.17,a+2.17,r+.27,r+.66,d,d+.63,wood);
    }
  }
  // Pergolas with open roofs and amber lights under the crosspieces.
  for(const a of [-31,63]){
    for(const u of [a,a+18])for(const d of [11,22])
      box(u,u+.31,r+.22,r+3.8,d,d+.43,stone);
    for(const d of [11,22])box(a,a+18.33,r+3.49,r+3.86,d,d+.5,stone);
    for(let k=0;k<=11;k++){
      const u=a+1.61*k;
      box(u,u+.35,r+3.84,r+4.02,10.6,23,stone);
      if(k%2===0)litQuad([u,r+3.83,11.6],[u+.35,r+3.83,11.6],[u+.35,r+3.83,21.8],[u,r+3.83,21.8],'lobby');
    }
  }
  for(const a of [-47,10,45,100])for(const d of [1,15,29]){
    rod(a,d,r,r+3.1,.09,tin,6);
    rod(a,d,r+3.1,r+3.19,.55,stone,8);
    for(let j=0;j<8;j++){
      const P=(k,y)=>[a+.32*Math.cos(k*Math.PI/4),r+y,d+.32*Math.sin(k*Math.PI/4)];
      litQuad(P(j,2.74),P(j,3.1),P(j+1,3.1),P(j+1,2.74),'lobby');
    }
  }
}

upper();
lowerFloors();
plaza();
garden();
for(const bucket of b.buckets){
  for(const data of [bucket.pos,bucket.norm])for(let i=0;i<data.length;i+=3){
    const a=data[i],d=data[i+2];
    data[i]=c*a-s*d;
    data[i+2]=s*a+c*d;
  }
}
const far=[],walls=[];
function farBox(u,d,y,w,h,l,col,wall=2){
  const [a,v]=world([u,d]);
  far.push(['b',a,y,v,w,h,l,-axis,col]);walls.push(wall);
}
farBox(13,-3,-7,226,28.25,94,blue);
farBox(13,-3,corner,226,belt-corner,94,stone,0);
farBox(13,-3,belt,226,eave-belt,94,0x688da1,0);
farBox(-2,-25,eave,184,top-eave,32,tin,0);
await kit.write({id,x,z,top,plan:plan.map(world),coll,far,walls,radius:149,dem:55.4,treeRadius:39,
  name:'스타필드 수원',title:'Starfield Suwon',gu:'수원 장안구',
  notes:'Original geometry from scripts/gen-suwon-hwaseo-mall.mjs. OpenStreetMap contributors (ODbL). Estimated height, facade, roof garden and night lighting. See audit/regional-landmarks/suwon-hwaseo-mall.md.'});
