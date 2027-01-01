// The postern in the riverside wall and the lookout on Jangsu Peak.
// Local +z faces the lower approach at each site.
import { leaflessWood } from './leafless-wood.mjs';
import { PI, TAU, TEX, add, cos, sin, abs, min, max, sqrt, hypot, round, mix, tint } from './model-kit.mjs';

const pair=[-1,1];
const along=(a,b,k)=>a+(b-a)*k;
const uv=(x,y)=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
const patch=(x,y,u,v)=>[uv(x,v),uv(u,v),uv(u,y),uv(x,y)];
const ash=patch(4,4,252,108), lotus=patch(198.5,195.5,251.5,248.5);
const celadon=patch(4,192,196,225),wave=patch(4,227,196,251);
const bark=0x615044,granite=0xbab4a2,soil=0xa39374;
const grey=[0xbcb9ac,0x9f9d93,0xb9b5ad,0xb2b1a7,0xa2a597,0xc2bcae,0xaba392,0xa7aaa1];
const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const pick=(list,dice)=>list[Math.floor(dice()*list.length)];

// One repeat of the stone drawing has seven blocks in each of eight rows.
// Use real distances on the tapered faces, including the sloping wall returns.
function courses(m,a,b,c,d,color=0xffffff,depth=1.55){
  const w=hypot(b[0]-a[0],b[2]-a[2]),h=(c[1]+d[1]-b[1]-a[1])/2;
  const nx=max(1,round(w/4.25)),ny=max(1,round(h/depth));
  const p=(i,j)=>mix(mix(a,b,i/nx),mix(d,c,i/nx),j/ny);
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)
    m.face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),color,TEX.arch,ash);
}

function crown(m,x,y,z,r,h,c,seed,n=7){
  const dice=random(seed);
  const levels=[[],[]],phase=dice()*5;
  for(let k=0;k<n;k++){
    const a=k*TAU/n+phase,t=.88+.27*dice();
    const u=cos(a)*t*r,v=sin(a)*t*r;
    levels[0].push([x+u,y+h*(.21+.12*dice()),z+v]);
    levels[1].push([x+.75*u,y+h*(.57+.15*dice()),z+.75*v]);
  }
  for(let k=0;k<n;k++){
    const j=(k+1)%n;
    const a=levels[0][k],b=levels[0][j],u=levels[1][k],v=levels[1][j];
    if(!m.near&&n===6){
      const mid=([x0,y0,z0],p)=>[x+(x0-x)*1.079,y0+(p[1]-y0)*.29,z+(z0-z)*1.079];
      const r=mid(a,u),s=mid(b,v);
      m.tri([x,y,z],r,s,tint(c,.73));
      m.tri([x,y+h,z],s,r,tint(c,1.01));
      continue;
    }
    m.tri([x,y,z],a,b,tint(c,.68));
    m.face(b,a,u,v,tint(c,.9+.12*dice()));
    m.tri([x+r*.08,y+h,z],v,u,tint(c,1.025+.13*dice()));
  }
}

function boulder(m,x,y,z,r,h,c,seed,solid=true){
  const dice=random(seed);
  const edge=[],top=[],n=m.near?7:5;
  for(let i=0;i<n;i++){
    const a=i*TAU/n+seed,d=(.86+dice()*.25)*r;
    const l=(.58+.25*dice())*d;
    edge.push([x+cos(a)*d,y-h*.73-.18,z+sin(a)*d*.83]);
    top.push([x+cos(a)*l,y+(.51+dice()*.38)*h,z+sin(a)*l*.83]);
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    m.face(edge[j],edge[i],top[i],top[j],tint(c,.75+dice()*.24));
    m.tri([x+.07*r,y+h,z-.06*r],top[j],top[i],tint(c,1.02+dice()*.21));
  }
  if(solid)m.rect(x,z,r*1.41,r*1.24,y+.9*h);
}

// Keep winter trunks and the conifers in the main stream. Deciduous
// crowns and low herbs share the existing seasonal draw range.
function grove(m,rows){
  for(const [i,[x,y,z,h,r,c,pine]] of rows.entries()){
    const seed=6109+821*i,dice=random(seed);
    const top=[x+(dice()-.5)*r*.44,y+h*.71,z+(dice()-.5)*r*.34];
    const d=min(.57,.04*h);
    if(pine)m.beam([x,y-.84,z],top,d,bark,m.near?7:4);
    else leaflessWood(m,[x,y-.84,z],top,h,r,i,d,bark);
    m.rect(x,z,d*.98,d*.98,top[1]);
    if(pine){
      for(let j=0;j<3;j++){
        const radius=r*(1-.23*j),a=j*.19+.26;
        const u=along(x,top[0],a),v=along(z,top[2],a);
        const col=tint(c,.85+.09*j);
        const p=[u,y+h*(a+.36),v];
        const reach=m.near?radius:radius*1.112;
        const edge=k=>[u+reach*cos(k),y+h*(a+.04*cos(3*k)-(m.near?0:.023)),v+reach*sin(k)];
        const n=m.near?11:7;
        for(let k=0;k<n;k++){
          const v0=edge(k*TAU/n+j),v1=edge((k+1)*TAU/n+j);
          const rgb=tint(col,.91+.18*dice());
          if(m.near){
            const base=[u,y+h*(a-.04),v];
            const t=edge((k+.49)*TAU/n+j);
            const tip=[along(u,t[0],1.14),t[1]-.037*h,along(v,t[2],1.14)];
            const b=mix(t,p,.36);
            m.tri(v1,v0,p,tint(rgb,.83));
            m.tri(v0,tip,b,tint(rgb,1.21));
            m.tri(tip,v1,b,tint(rgb,1.07));
            m.tri(base,v0,tip,tint(rgb,.57));
            m.tri(base,tip,v1,tint(rgb,.59));
          }else m.tri(v1,v0,p,rgb);
        }
      }
    }else{
      const base=y+h*.47;
      for(let j=0;j<4;j++){
        const a=j*PI/2+i,b=base+.06*h*j,tx=x+.71*r*cos(a),tz=z+.71*r*sin(a);
        m.foliage(()=>crown(m,tx,b-h*.14,tz,r*.63,h*.33,tint(c,.92+.14*dice()),seed+172*j,6));
      }
      m.foliage(()=>crown(m,top[0],base,top[2],r*.95,.53*h,c,seed+1681,9));
    }
  }
}

function tuft(m,x,y,z,h,r,seed){
  const dice=random(seed),c=[0x657142,0x8d954b,0x747e50,0x99954f,0xb39e6c];
  for(let i=0;i<7;i++){
    const a=(i+.12+.76*dice())*TAU/7,d=r*(.44+dice()*.55),u=cos(a)*d,v=sin(a)*d;
    const s=.13*d;
    m.tri([x+u*.18-s,y-.09,z+v*.18],[x+u*.18+s,y-.09,z+v*.18+.036],
      [x+u,y+h*(.53+dice()*.53),z+v],pick(c,dice));
  }
}

// Tongam. The original postern has an exposed stone arch with no timber
// pavilion overhead. The side facing the river is lower than the inner path.
const inner=1.22,outer=1.56,spring=1.62,faceZ=3.68,walkY=3.94;
const archPoint=(r,a,z)=>[r*sin(a),spring+r*cos(a),z];

function portal(m,outside){
  const dice=random(outside?5923:583);
  const n=m.near?15:9,zz=faceZ;
  const brick=(gray,a,b,c,d)=>{
    const z=zz+.105+dice()*.04;
    const front=[a,b,c,d].map(([x,y])=>[x,y,z]);
    const cut=front.map(([x,y])=>[x,y,zz-.035]);
    const center=mix(mix(...front.slice(0,2),.5),mix(...front.slice(2),.5),.5);
    const inset=front.map(q=>add(mix(q,center,.088),[0,0,.022]));
    const shade=tint(gray,.54);
    for(let k=0;k<4;k++){
      const j=(k+1)%4;
      m.face(cut[k],cut[j],front[j],front[k],shade);
      m.face(front[k],front[j],inset[j],inset[k],tint(gray,k===2?1.13:.77));
    }
    m.face(...inset,gray);
  };
  // Dark contact joints are visible between alternate tapered voussoirs.
  const graniteTint=outside?0xb4b4a9:0xb6afa0;
  for(let i=0;i<n;i++){
    const a=PI*(i/n-.5),b=PI*((i+1)/n-.5);
    const p=archPoint(outer,a,zz),q=archPoint(outer,b,zz);
    const A=archPoint(inner,a,zz),B=archPoint(inner,b,zz);
    m.face(A,B,q,p,m.near?0x4b4842:tint(graniteTint,i%3===1?.9:1));
    const tex=v=>uv(4+248*(v[0]+outer)/(2*outer),4+(walkY-v[1])*48);
    const u=[q[0],3.69,zz],v=[p[0],3.69,zz];
    if(outside&&m.near)m.face(p,q,u,v,0x514d48);
    else m.face(p,q,u,v,0xf4f2e8,TEX.arch,[p,q,u,v].map(tex));
    if(m.near){
      const key=i===(n-1)/2,r=outer+(key?.056:.008);
      brick(key?0xc7c2ad:pick(grey,dice),archPoint(inner-.018,a+.006,zz),archPoint(inner-.018,b-.006,zz),
        archPoint(r,b-.009,zz),archPoint(r,a+.009,zz));
    }
  }
  for(const sign of pair){
    const x=sign*inner,u=sign*outer;
    m.face([x,-.07,zz],[u,-.07,zz],[u,spring,zz],[x,spring,zz],m.near?0x4b4944:graniteTint);
    if(m.near)for(let j=0;j<8;j++){
      const b=j*spring/8+.007,t=(j+1)*spring/8-.008;
      const l=sign*(inner-.018),d=sign*(outer+dice()*.077);
      brick(j===7?0xbdb8a8:pick(grey,dice),[l,b],[d,b],[d,t],[l,t]);
    }
  }
}

function barrel(m){
  const n=m.near?15:9;
  const z=faceZ+.03;
  for(const s of pair){
    const x=inner*s;
    if(!m.near)m.face([x,0,-z],[x,0,z],[x,spring,z],[x,spring,-z],0x716e61,TEX.arch,ash);
    else for(const b of [-z,0]){
      m.face([x,0,b],[x,0,b+z],[x,spring,b+z],[x,spring,b],0x88847b,TEX.arch,ash);
    }
  }
  for(let i=0;i<n;i++){
    const a=PI*(i/n-.5),b=PI*((i+1)/n-.5);
    const p=t=>archPoint(inner,a,t),q=t=>archPoint(inner,b,t);
    if(!m.near)m.face(p(-z),p(z),q(z),q(-z),tint(0x77746a,1-(i%2)*.12));
    else{
      for(let j=0;j<3;j++){
        const v=-z+j*2*z/3,u=v+2*z/3;
        const y=4+13*((i*5+j*3)%8);
        m.face(p(v),p(u),q(u),q(v),j===1?0x605f59:0x949188,TEX.arch,patch(4,y,171,y+13));
      }
      // Two slightly proud ribs divide the vault into short masonry bays.
      for(const v of [-z/3,z/3]){
        const t=archPoint(inner-.046,a,v-.086),u=archPoint(inner-.046,b,v-.086);
        const r=add(t,[0,0,.172]),s=add(u,[0,0,.172]);
        m.face(t,r,s,u,tint(0x655f57,.96+.05*(i%3)));
        m.face(p(v-.09),t,u,q(v-.09),0x544f46);
        m.face(r,p(v+.09),q(v+.09),s,0x645f54);
      }
    }
  }
  // Independent surfaces above and below the tunnel. Short strips let
  // the follow camera find the low ceiling when the player enters at a tilt.
  const zones=14;
  for(let i=0;i<zones;i++)
    m.loft(0,(-1+(i+.5)*2/zones)*faceZ,2*inner,2*faceZ/zones,walkY,2.69);
  m.frame(0,0,PI,()=>portal(m,false));
  portal(m,true);
}

// At arm's length the masonry has recessed beds and irregular broken corners.
// Farther out the same staggered bond is drawn in the texture.
function closeBlocks(m,lo,hi,z){
  const dice=random(927);
  function row(a,b,u,v,y,Y){
    let x=a;
    for(let k=0;x<b-.01;k++){
      const w=!k?.3+dice()*.35:.42+dice()*.35;
      const e=b-x-w<.31?b:x+w;
      const A=k?x:u,B=e===b?v:e;
      const l=x+.009,r=e-.009,depth=.05+dice()*.041;
      const wet=y<.52+.45*sin(x*.68)+.21*(dice()-.5);
      let col=pick(grey,dice);
      if(wet)col=tint(col,.62+dice()*.23);
      const tilt=dice()*.014;
      const p=[l,y+.011,z+depth],q=[r,y+.01+tilt,z+depth*.88];
      const h=[B-.021,Y-.038-tilt,z+depth],t=[A+.036,Y-.021,z+depth*1.05];
      const f=[B-.048,Y-.012,z+.031],g=[A+.052,Y-.006,z+.035];
      m.face(p,q,h,t,col);
      m.face(t,h,f,g,tint(col,1.12));
      m.face(q,[r,y,z],[B-.01,Y,z],h,tint(col,.67));
      m.face([l,y,z],p,t,[A+.01,Y-.02,z],tint(col,.81));
      if(dice()<.43){
        const a=mix(t,h,.24+.19*dice()),b=mix(t,h,.73);
        m.tri(add(a,[0,-.037,.026]),add(b,[0,-.063,.026]),add(b,[.06,-.016,.026]),wet?0x68704b:tint(col,.88));
      }
      x=e;
    }
  }
  const offset=y=>sqrt(max(0,(outer-.024)**2-max(0,y-spring)**2));
  // Continue the courses around the outside of the ring and across
  // the keystone, keeping both faces of the stepped spandrels intact.
  for(let j=-15;j<8;j++){
    const floor=t=>spring+t*(t<0?.20:.191);
    const y=floor(j),t=floor(j+1),a=offset(y),b=offset(t);
    row(lo,-a,lo,-b,y,t);
    row(a,hi,b,hi,y,t);
  }
  for(let k=0;k<3;k++)row(lo,hi,lo,hi,3.148+k*.18,3.328+k*.18);
}
function vaultWall(m){
  const left=-2.76,right=5.48;
  barrel(m);
  const lo=-1.48;
  for(const [a,b] of [[left,-outer],[outer,right]]){
    if(m.near)m.face([a,lo,faceZ],[b,lo,faceZ],[b,3.69,faceZ],[a,3.69,faceZ],0x514d48);
    else courses(m,[a,lo,faceZ],[b,lo,faceZ],[b,3.69,faceZ],[a,3.69,faceZ]);
    courses(m,[b,lo,-faceZ],[a,lo,-faceZ],[a,3.69,-faceZ],[b,3.69,-faceZ],0xe0ded6);
  }
  if(m.near)closeBlocks(m,left,right,faceZ);
  for(const [a,b] of [[left,-inner],[inner,right]])m.loft((a+b)/2,0,b-a,2*faceZ,walkY,-1.48);
  m.face([-inner,-.08,faceZ],[inner,-.08,faceZ],[inner,-.08,-faceZ],[-inner,-.08,-faceZ],0x5a5144);
  m.face([left,walkY,faceZ],[right,walkY,faceZ],[right,walkY,-faceZ],[left,walkY,-faceZ],
    soil);
  coping(m,left,right,faceZ,faceZ,walkY,walkY,1);
  coping(m,left,right,-faceZ,-faceZ,walkY,walkY,-1);
}

// The projecting drip course carries three shallow rows of coping blocks
// on the river side and a single flush border on the walking side.
function coping(m,x0,x1,z0,z1,y0,y1,side){
  const out=side===1;
  const point=(u,h,q)=>[along(x0,x1,u),along(y0,y1,u)+h,along(z0,z1,u)+q*side];
  const crown=out?.4:0,ledge=out?.49:.28;
  const p=point(0,-.25,.01),q=point(1,-.25,.01);
  const a=point(0,crown,.01),b=point(1,crown,.01);
  m.face(p,q,b,a,0xc5c5bc,TEX.arch,patch(4,4,252,4+(out?46:15)));
  if(!m.near){
    if(out){
      m.face(a,b,point(1,crown,-ledge),point(0,crown,-ledge),0x8d8c82);
      m.face(point(0,crown,-ledge),point(1,crown,-ledge),point(1,0,-ledge),point(0,0,-ledge),0x9b9a91);
    }
    return;
  }
  const n=max(1,round(hypot(x1-x0,z1-z0)/.75)),dice=random(round(375+x0*382+side*278));
  for(let i=0;i<n;i++){
    const t=i/n,r=(i+1)/n,shade=pick(grey,dice);
    const d=.064+dice()*.025;
    const u=point(t,-.234,.085),v=point(r,-.234,.085);
    const e=point(t,-.045,d),f=point(r,-.045,d);
    m.face(u,v,f,e,shade);
    m.face(point(t,-.246,-.024),point(r,-.246,-.024),v,u,tint(shade,.54));
    if(!out){
      m.face(e,f,point(r,.02,-ledge),point(t,.02,-ledge),tint(shade,.93));
      continue;
    }
    const c=tint(pick(grey,dice),.79+dice()*.12),rise=crown+dice()*.043;
    const left=t+.006/n,right=r-.007/n;
    const p=point(left,.207,.065),q=point(right,.207,.065);
    const l=point(left,rise,.026),s=point(right,rise,.026);
    const a=point(left,rise,-ledge),b=point(right,rise,-ledge);
    m.face(p,q,s,l,c);
    m.face(l,s,b,a,tint(c,1.11));
    m.face(b,a,point(left,.003,-ledge),point(right,.003,-ledge),tint(shade,.84));
    m.face(a,l,p,point(left,.18,-ledge),tint(c,.75));
    const k=point(t,0,d+.018),j=point(r,0,d+.018);
    m.face(e,f,j,k,tint(c,.83));
    m.face(k,j,point(r,.04,.004),point(t,.04,.004),tint(shade,.76));
  }
}

// A visible bend just left of the arch. The built section stops under the
// trees on either side, well before any neighbouring mapped structure.
const banks=[
  [-34.8,-2.1,-4.88,.32],[-31.4,-1.82,-5.06,1.22],[-27.3,-1.21,-5.32,2.38],
  [-23,-.52,-5.69,3.3],[-18.1,1.08,-5.61,3.94],[-10.6,1.76,-4.46,3.94],
  [-5.48,2.57,-faceZ,3.94],[-2.76,faceZ,-faceZ,3.94],
  [5.48,faceZ,-faceZ,3.94],[11.65,3.52,-2.24,3.94],[17.64,3.44,-1.2,3.94],
  [23.68,3.32,-.97,3.46],[29.24,3.1,-.85,2.52],[33.42,2.81,-.64,.96],[36.42,2.42,-.62,-.94]
];

function ramparts(m){
  for(let i=0;i<banks.length-1;i++){
    const [x,a,b,h]=banks[i],[u,c,d,t]=banks[i+1];
    if(x===-2.76)continue;
    const bottom=-3.18;
    // Only level tops can be walked. Mark the exact trapezoid so a player
    // landing on the crest cannot fall through the arch or its abutments.
    if(m.near&&h===t)(m.lofts??=[]).push(m.obstacles.length);
    m.block([[x,b],[u,d],[u,c],[x,a]],(h+t)*.5,-3.18);
    for(const sign of pair){
      const back=sign<0,z=back?b:a,v=back?d:c;
      const r=[x,h-.25,z],s=[u,t-.25,v],l=[x,bottom,z],f=[u,bottom,v];
      const damp=back?0xcdcbc0:0xa4a290;
      // Divide at the weather line. The lowest courses darken around
      // vegetation and the upper faces receive the pale exposed bond.
      const p=mix(l,r,.57),q=mix(f,s,.57);
      courses(m,l,f,q,p,damp);
      courses(m,p,q,s,r,back?0xe3e1d4:0xf9f9f4);
      coping(m,x,u,z,v,h,t,sign);
      if(!m.near||back||abs(x)>20)continue;
      const dice=random(257+i),length=u-x;
      for(let j=0;j<round(length*6);j++){
        const k=.055+dice()*.87,w=.175+.38*dice(),q=k+w/length;
        const h=-.67+round(dice()*19)*.206;
        const li=along(x,u,k),ri=along(x,u,q),A=along(z,v,k),B=along(z,v,q);
        const col=h<.52?pick([0x776f58,0x787963,0x797964],dice):pick(grey,dice);
        m.face([li,h,A+.04],[ri,h,B+.034],[ri,h+.15,B+.07],[li+.023,h+.161,A+.092],col);
        m.face([li+.023,h+.161,A+.092],[ri,h+.15,B+.07],[ri,h+.18,B-.024],[li+.038,h+.184,A-.024],tint(col,1.08));
      }
    }
    m.face([x,h,a],[u,t,c],[u,t,d],[x,h,b],tint(soil,i%3===1?.97:1));
  }
  for(const [x,a,b,h] of [banks[0],banks.at(-1)])
    courses(m,[x,-3.18,a],[x,-3.18,b],[x,h,b],[x,h,a],0xaaab91);
}

// All the stone treads are horizontal in the same coordinate frame as the
// visible slab tops. Narrow joints remain part of the walking surface.
function stair(m,x,z,w,d,top,base,n,c,seed){
  const l=x-w/2,r=x+w/2,u=z-d/2,v=z+d/2;
  m.tread(x,z,w,d,top);
  m.face([r,base,u],[l,base,u],[l,top,u],[r,top,u],tint(c,.8));
  for(const a of [l,r]){
    const texture=m.near&&top-base>.57?TEX.stone:0;
    m.wall([a,base,u],[a,base,v],[a,top,u],[a,top,v],tint(c,.78),texture,d/.66,(top-base)/.272);
  }
  const dice=random(seed);
  const blocks=m.near?n:1;
  let a=l;
  for(let i=0;i<blocks;i++){
    const b=i===blocks-1?r:along(l,r,(i+.81+dice()*.37)/blocks);
    const color=m.near?tint(c,.92+dice()*.16):c;
    const p=[a,top,v],q=[b,top,v];
    m.face([a,base,v],[b,base,v],q,p,tint(color,.79));
    const tile=[p,q,[b,top,u],[a,top,u]];
    if(d>.91&&b-a>.39)m.face(...tile,color,TEX.paving,[[0,0],[(b-a)*.24,0],[(b-a)*.24,min(1,d*.24)],[0,min(1,d*.24)]]);
    else m.face(...tile,color);
    if(m.near){
      m.face([a,top-.081,v+.024],[b-.018,top-.081,v+.024],[b-.018,top-.01,v+.034],[a,top-.01,v+.034],tint(color,1.04));
      if(i>0){
        const t=top+.021;
        m.face([a-.014,t,v],[a+.011,t,v],[a+.011,t,u],[a-.014,t,u],tint(color,.65));
      }
    }
    a=b;
  }
}

function approach(m){
  stair(m,0,-.52,2.44,9.2,0,-1.36,3,0xada692,44);
  stair(m,.24,-5.68,3.74,1.12,0,-.68,4,granite,42);
  for(let i=1;i<=4;i++)
    stair(m,0,4.08+(i-.5)*.42,3.32,.42,-.16*i,-1.5,i%2?4:5,granite,282+i);
  stair(m,0,6.15,3.32,.78,-.64,-1.63,5,0xa39c8b,17);
  for(let i=1;i<=5;i++)
    stair(m,.04,6.54+(i-.5)*.48,2.34,.48,-.64-.14*i,-1.91,i%2?3:4,0xada595,382+i);
  for(const s of pair){
    const x=s*1.23+.04;
    m.beam([x,-1.44,9.23],[x,-.56,6.49],.27,0x989688,m.near?9:4);
    m.beam([s*1.66,-.72,5.96],[s*1.66,-.01,3.82],.215,0x978d79,m.near?7:4);
    for(let j=0;j<3;j++)m.rect(x,6.48+(j+.5)*.91,.25,.91,-.49-.32*j);
    for(let j=0;j<2;j++)m.rect(s*1.66,3.77+(j+.5)*1.13,.23,1.13,-.06-.3*j);
    if(m.near){
      boulder(m,s*1.82,-.51,4.18,.47,.48,0x7f7c69,661+27*s);
      boulder(m,s*1.52,-.86,6.77,.42,.37,0x968e79,666+39*s);
    }
  }
}

function riverbank(m){
  const dice=random(3923);
  // Sloping soil shoulders run into the dressed portal and a lower
  // boulder-lined flight. No ground triangle crosses the walking line.
  for(const s of pair){
    const edge=[
      [1.61,3.71,-.16,3.1,3.38,-.22],
      [1.62,5.48,-.57,4.15,5.51,-.65],
      [1.33,6.53,-.68,4.41,6.72,-.92],
      [1.27,8.51,-1.33,5.12,8.49,-1.32],
      [1.4,9.78,-1.65,5.4,9.66,-1.72]
    ];
    const strips=edge.map(([x,z,y,u,v,h])=>[[x*s,y-.32,z],[x*s,y,z],[u*s,h,v],[(u+2.65)*s,h-1.27,v]]);
    for(let i=0;i<strips.length-1;i++)for(let j=0;j<3;j++){
      const p=strips[i],q=strips[i+1],c=pick([0x797944,0x7c7648,0x73794b,0x687341,0x636a42],dice);
      m.face(p[j],p[j+1],q[j+1],q[j],j===0?0x67654b:c);
      if(m.near&&j>0)m.foliage(()=>{
        for(let k=0;k<9;k++){
          const r=dice();
          const [x,y,z]=mix(mix(p[j],q[j],r),mix(p[j+1],q[j+1],r),dice());
          tuft(m,x,y,z,.16+.25*dice(),.26+.19*dice(),round(10000*dice()));
        }
      });
    }
    for(const [i,[x,z,y,r,h]] of [[2.83,5.24,-.9,.64,.52],[3.42,7.56,-1.14,.61,.45],[2.26,8.31,-1.35,.55,.48],[5.06,4.91,-1.29,.77,.65],[7.13,6.1,-1.33,.84,.76]].entries()){
      boulder(m,x*s,z>7?y:y+.056,z+dice()*.27,r,h,pick([0x747568,0x72664e,0x757263,0x929385],dice),303*i+s*421);
    }
  }
  if(m.near){
    for(const [i,[x,z,y]] of [[-9,2.2,-.84],[-12.5,2.9,-.96],[-15.5,3,-.65],[-17.4,2.61,-.55],[9,4.75,-1.05],[12.4,5.1,-1.25],[17.52,5.77,-1.67],[19.8,5.66,-1.85],[27.7,4.01,-2.16],[-28.6,-6.6,.61]].entries()){
      boulder(m,x,y,z,.41+.53*dice(),.46+.42*dice(),0x8f8671,642*i+3);
      m.foliage(()=>{
        for(let p=0;p<8;p++)tuft(m,x+2.2*dice()-1.1,y-.07,z+dice(),.33+.28*dice(),.42,p+i*312);
      });
    }
  }
}

// Narrow scuffed paths feather below the hill. The sampled terrain itself
// remains the walking surface, so neither end creates a false flat step.
function pathEarth(m,points,seed,mapped=false){
  const dice=random(seed);
  const v=([x,y,z,w],r)=>[x+r*w,y-.124*max(0,abs(r)-.58),z];
  for(let i=1;i<points.length;i++){
    const p=points[i-1],q=points[i];
    const strips=[-1.31,-.79,-.46,.48,.77,1.34];
    for(let j=1;j<strips.length;j++){
      if(mapped&&j!==1&&j!==5)continue;
      const a=strips[j-1],b=strips[j];
      const c=j===1||j===5?0x83824f:j===3?0xae9b78:0x9f916c;
      m.face(v(p,a),v(p,b),v(q,b),v(q,a),tint(c,.97+.047*dice()));
      if(!m.near||i===1||i===points.length-1)continue;
      for(let k=0;k<4;k++){
        const r=along(a,b,dice()),[x,y,z]=mix(v(p,r),v(q,r),dice()),d=.027+.078*dice();
        const h=y+.021;
        if(abs(r)>.93&&k%2===0){
          m.foliage(()=>tuft(m,x,y,z,.16+dice()*.1,.15,dice()*900|0));
          continue;
        }
        m.face([x-d,h,z],[x+.006,h,z-d*.63],[x+d,h,z],[x-d*.26,h,z+.56*d],pick([0x94866b,0xb5ab8f,0x87795d],dice));
      }
    }
  }
}

function crest(m){
  if(!m.near)return;
  const dice=random(5168);
  for(let i=4;i<=9;i++){
    const [x,a,b]=banks[i],[u,c,d]=banks[i+1];
    for(const side of pair){
      const inset=side===1?.51:.26;
      const q=k=>along(side===1?a:b,side===1?c:d,k)-side*inset;
      const n=round((u-x)*.78);
      for(let j=0;j<n;j++){
        const r=j/n,t=(j+1)/n,s=along(x,u,r),v=along(x,u,t),z=q(r),w=q(t);
        const h=walkY+.025;
        const reedy=.52+.27*dice();
        m.face([s,h,z],[v,h,w],[v,h,w-.47*side],[s,h,z-side*reedy],pick([0x7a7847,0x918c59,0x81834d],dice));
        m.foliage(()=>tuft(m,(s+v)*.5,h,z-.17*side,.16+dice()*.15,.24,2351+j*i));
      }
    }
  }
  for(let j=0;j<76;j++){
    const x=along(-15.2,15.6,dice()),z=along(-.82,.06,dice()),d=.045+dice()*.106,h=walkY+.023;
    m.face([x-d,h,z],[x,h,z-d*.6],[x+d,h,z],[x,h,z+d*.45],pick([0x908466,0xb1a485,0x9c8b67],dice));
  }
}

export function tongam(m){
  vaultWall(m);
  ramparts(m);
  crest(m);
  approach(m);
  pathEarth(m,[[.78,-.08,-6.22,1.32],[.68,.073,-8,1.27],[.57,.237,-10,1.24],
    [.46,.36,-12,1.3],[.34,.48,-14,1.27],[.23,.61,-16,1.26],[.07,.943,-19,1.23],
    [-.1,1.25,-22,1.28],[-.29,1.4,-25.55,1.04]],642,true);
  pathEarth(m,[[.04,-1.46,8.96,1.18],[.04,-1.493,10.01,1.23],[.01,-1.66,12,1.3],
    [-.15,-1.795,14,1.32],[-.14,-1.901,16,1.27],[.06,-2.13,17.8,1.25],[.46,-2.69,20.1,1.02]],681);
  riverbank(m);
  grove(m,[
    [-6.23,-1.07,5.27,11.6,3.13,0x676f3e],[-16.48,.04,-6.26,10.82,3.13,0x5c723c],
    [-6.13,.82,-17.91,12.5,3.30,0x6e823d],[6.33,.72,-16.32,13.35,3.23,0x73853e],
    [9.14,-.42,-4.57,12.02,2.68,0x718742],[19.26,-1.66,5.87,11.02,1.85,0x3b5944,true],
    [24.23,-2.38,9.65,12.7,3.89,0x627944],[31.24,-2.28,4.33,8.65,3.52,0x344e37,true],
    [34.22,-1.79,-2.43,10.62,4.45,0x4c6538],[-32.32,-.02,.76,10.21,4.42,0x5e693b],
    [-28.43,.76,-7.57,9.83,3.72,0x476136,true],[-20.5,.02,3.77,7.23,3.2,0x68763d]
  ]);
}


// Jangsu Peak. Only the tiled silhouette is visible from the south gate.
// The open bays, rail and painted brackets are interpretations of local
// pavilions. The platform and stairs follow ways 398052446 and 1418528434.
const deck=2.88,stone=0xd8d3c5,milk=0xe8e3d4,cream=0xf6eacf;
const lac=0x96432e,wood=0x724131,pine=0x275452,jade=0x447469,azure=0x355a66;
const copper=0x9f533c,dark=0x66362b,clay=0xbe6c53;

function baseWall(m){
  // The top of the stone apron meets the first riser along z=4.
  m.tread(0,0,12.24,8,deck);
  m.box(0,0,12.46,8.12,-.59,.36,0x9d988e,TEX.stone,.98,.25);
  m.box(0,0,12.31,8.08,.36,.485,stone);
  m.box(0,0,12.02,7.82,.48,deck-.28,0xb8b5aa,TEX.stone,.76,.33);
  m.box(0,0,12.13,7.93,deck-.31,deck-.18,0x959284);
  m.box(0,0,12.24,8,deck-.18,deck,0xcac7be);
  if(!m.near)return;
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    const x=i%2?3.91:6.01,z=i%2?6.01:3.91;
    for(const s of pair){
      for(let k=0;k<7;k++){
        const a=k%2?.53:.81,y=.49+k*.30;
        m.box(s*(x-a/2),z,a,.125,y,y+.285,k%2?0xbfb9a9:0xd1cbbb);
      }
    }
    const n=round(x*1.42);
    for(let j=0;j<n;j++){
      const a=x*(2*j/n-1),b=x*(2*(j+1)/n-1),v=z+.115;
      m.face([a,deck-.15,v],[b-.02,deck-.15,v],[b-.02,deck-.024,v],[a,deck-.024,v],j%3?milk:stone);
    }
  });
  // Trapezoidal perimeter stones frame the central paving.
  const r=.026;
  for(const s of pair){
    m.face([-6,deck+r,s*3.9],[6,deck+r,s*3.9],[5.44,deck+r,s*3.35],[-5.44,deck+r,s*3.35],stone);
    m.face([6*s,deck+r,-3.9],[6*s,deck+r,3.9],[5.44*s,deck+r,3.35],[5.44*s,deck+r,-3.35],stone);
  }
  for(let i=0;i<3;i++){
    const x=10.9*(i/3-.5);
    m.face([x,deck+r,3.36],[x+3.633,deck+r,3.36],[x+3.633,deck+r,-3.36],[x,deck+r,-3.36],0xc8c3b5,TEX.paving);
  }
}

function railPost(m,x,y,z,c=stone){
  if(!m.near){
    m.box(x,z,.145,.145,y,y+.99,c);
    return;
  }
  m.box(x,z,.236,.236,y,y+.182,0xb4b2ab);
  m.box(x,z,.167,.167,y+.162,y+.964,c);
  m.box(x,z,.222,.222,y+.94,y+1.043,milk);
  m.ring(x,z,.118,.118,y+1.043,.05,.05,y+1.157,stone,4,cream,PI/4);
}

function rail(m,a,b,z,n){
  const len=b-a,y=deck;
  m.rect((a+b)/2,z,len,.241,y+1.153);
  m.box((a+b)/2,z,len,.207,y+.789,y+.942,milk);
  if(m.near){
    m.box((a+b)/2,z,len,.161,y+.137,y+.245,stone);
    m.box((a+b)/2,z,len,.135,y+.538,y+.603,0xc9c9ba);
    m.box((a+b)/2,z+.083,len,.03,y+.806,y+.832,0x9e9a8e);
  }
  for(let i=0;i<n;i++){
    const x=along(a,b,i/n),u=along(a,b,(i+1)/n);
    if(m.near){
      for(const fx of [.323,.677]){
        const v=along(x,u,fx);
        m.box(v,z,.082,.108,y+.177,y+.814,milk);
        m.box(v,z,.136,.114,y+.211,y+.303,stone);
      }
      const v=(x+u)*.5,h=y+.396,w=(u-x)*.115;
      m.face([v-w,h,z+.024],[v,h-.134,z+.024],[v+w,h,z+.024],[v,h+.134,z+.024],milk);
    }
    if(!i||m.near||i%2===0)railPost(m,x,y,z,i%2?milk:stone);
  }
}

function descent(m){
  const at=z=>-.09+(z-4)*1.41/14.42;
  const levels=[4,4.94,5.54,6.14,6.74,7.34,7.94,9.94,10.54,11.14,11.74,12.34,12.94,14.94,15.54,16.14,16.74,17.34,18.42];
  const landing=i=>[0,6,12,17].includes(i);
  const railHeight=i=>deck-.16*i+.08;
  const widths=3.74;
  for(let i=0;i<levels.length-1;i++){
    const a=levels[i],b=levels[i+1],y=deck-.16*i;
    const z=(a+b)/2,x=at(z);
    stair(m,x,z,widths,b-a,y,-.36,i%2?4:5,landing(i)?0xc9c4b6:0xbab6ab,4729+i);
    for(const s of pair){
      if(!m.near)continue;
      const v=x+s*1.81;
      m.box(v,z,.236,b-a,y-.31,y+.072,0xaba99c);
      m.box(v,z,.265,b-a,y+.074,y+.173,stone);
    }
  }
  for(const side of pair){
    const v=side*1.787;
    const edge=(i,h)=>[at(levels[i])+v,railHeight(i)+h,levels[i]];
    const posts=[0,1,3,6,7,9,12,13,15,18];
    for(let i=0;i<posts.length;i++){
      const k=posts[i],[x,y,z]=edge(k,0);
      if(m.near||!i||k===18||k===6||k===12)railPost(m,x,y,z);
      if(!i)continue;
      const j=posts[i-1],p=edge(j,.865),q=edge(k,.865);
      m.beam(p,q,.138,milk);
      if(m.near){
        const a=edge(j,.203),b=edge(k,.203);
        m.beam(a,b,.112,stone);
        const n=max(1,round((b[2]-a[2])/.49));
        for(let k=1;k<n;k++)m.beam(mix(a,b,k/n),mix(p,q,k/n),.091,milk);
      }
      m.block([[p[0]-.1,p[2]],[p[0]+.1,p[2]],[q[0]+.1,q[2]],[q[0]-.1,q[2]]],p[1]+.092);
    }
  }
}

function terrace(m){
  baseWall(m);
  descent(m);
  // One post at each turn. The southern aperture stays clear on foot.
  for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
    if(j===0){
      rail(m,-5.91,-1.86,3.78,3);
      railPost(m,-1.86,deck,3.78);
      rail(m,1.7,5.91,3.78,3);
    }else{
      const x=j%2?3.78:5.91,z=j%2?5.91:3.78;
      rail(m,-x,x,z,j%2?5:8);
    }
  });
}

// Four timber bents. The stone-coloured shafts and low open rail are
// based on the nearby pond shelter, with the stair left fully open.
const columns=[-4.78,-1.76,1.76,4.78],returnZ=2.65;
const lift=(p,y)=>[p[0],p[1]+y,p[2]];
const place=(p,x,z)=>[p[0]+x,p[1],p[2]+z];

function band(m,x,z,width,depth,y,h,color,uvs=celadon){
  const a=x-width*.5,b=x+width*.5,l=z-depth*.5,r=z+depth*.5;
  m.box(x,z,width,depth,y,y+h,color);
  if(!m.near)return;
  for(const v of [l-.028,r+.028])
    m.face([a,y,v],[b,y,v],[b,y+h,v],[a,y+h,v],0xffffff,TEX.arch,uvs);
}

function shaft(m,x,z){
  const corner=abs(x)>4&&z!==0;
  const r=corner?.224:.203;
  const base=deck+.31,y=5.57;
  m.rect(x,z,.46,.46,6.11);
  if(!m.near){
    m.box(x,z,r*1.68,r*1.68,deck,y+.23,0xc7d0bf);
    m.box(x,z,r*2.67,r*2.67,y,6.21,wood);
    return;
  }
  m.box(x,z,.627,.627,deck+.03,deck+.124,0x8e9088);
  m.ring(x,z,.337,.337,deck+.124,.262,.262,base,0xbab7a6,8,stone,PI/8);
  m.ring(x,z,r,r,base,r*.89,r*.89,y,0xc9d2c2,10,null);
  for(const [h,d,w,c] of [[base,.069,1.05,wood],[base+.07,.055,1.04,jade],[y-.287,.095,.934,pine],[y-.203,.041,.95,0xb88d56],[y-.175,.189,.967,lac]])
    m.ring(x,z,r*w,r*w,h,r*w,r*w,h+d,c,10,null);
  m.box(x,z,.49,.49,y,y+.211,0x753d32);
  m.box(x,z,.578,.578,y+.21,y+.324,jade);
  m.box(x,z,.793,.725,y+.319,y+.44,wood);
  for(let j=0;j<4;j++)m.frame(x,z,j*PI/2,()=>{
    const v=.248;
    m.face([-.099,y+.008,v],[.099,y+.008,v],[.099,y+.206,v],[-.099,y+.206,v],0xffffff,TEX.arch,lotus);
  });
}

function arm(m,x,z,angle,corner=false){
  m.frame(x,z,angle,()=>{
    // The cantilever narrows near the column and flares towards the eaves.
    const span=corner?1.66:1.13;
    if(!m.near){
      m.beam([0,5.972,.1],[0,6.427,span],.27,jade);
      return;
    }
    for(let j=0;j<3;j++){
      const end=span*(.53+.223*j),h=5.985+j*.211,w=.26-j*.028;
      const shoulder=end-.228,start=j?.16:-.216;
      const A=[start,h],B=[shoulder-.063,h],C=[end,h+.094],D=[end+.042,h+.204],E=[shoulder,h+.16],F=[start,h+.16];
      const P=(v,[z,y])=>[v*w*.5,y,z];
      const col=[0x22615c,0x3f7e69,0x2d5f63][j];
      for(const s of pair){
        const p=u=>P(s,u);
        m.face(p(A),p(B),p(E),p(F),col);
        m.face(p(B),p(C),p(D),p(E),0x9e462b);
      }
      for(const [p,q,c] of [[A,B,pine],[B,C,0x995642],[C,D,0x803624],[D,E,milk],[E,F,jade]])
        m.face(P(-1,p),P(1,p),P(1,q),P(-1,q),c);
      m.face([-w*.42,h+.099,end+.023],[w*.42,h+.1,end+.023],[w*.42,h+.209,end+.06],[-w*.42,h+.209,end+.06],0xffffed,TEX.arch,lotus);
      const k=end-.209;
      m.box(0,k,.38,.27,h+.133,h+.228,j?0xb4543a:0x709276);
      if(j!==1)band(m,0,k,.63-.053*j,.163,h+.211,.122,jade,wave);
    }
  });
}

function raftersFrame(m){
  for(const x of columns)for(const s of pair){
    shaft(m,x,s*returnZ);
    arm(m,x,s*returnZ,s>0?0:PI);
    if(abs(x)>4){
      const a=x>0?-PI/2:PI/2;
      arm(m,x,s*returnZ,a);
      arm(m,x,s*returnZ,a*(s>0?.5:1.5),true);
    }
  }
  for(const s of pair){
    shaft(m,4.78*s,0);
    arm(m,4.78*s,0,-s*PI/2);
  }
  for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
    const d=j%2?4.78:returnZ;
    const axes=j%2?[-returnZ,0,returnZ]:columns;
    const span=axes.at(-1)-axes[0];
    if(m.near){
      for(let i=1;i<axes.length;i++){
        const a=axes[i-1],b=axes[i],x=(a+b)/2;
        band(m,x,d,b-a-.25,.34,5.613,.254,jade);
        m.box(x,d,b-a-.3,.356,5.581,5.632,wood);
        band(m,x,d+.261,b-a-.12,.217,6.092,.194,wood,wave);
        arm(m,x,d+.07,0);
      }
      m.box(0,d,span+.65,.31,5.865,6.025,wood);
      m.box(0,d+.74,span+1.61,.208,6.38,6.558,lac);
      m.box(0,d+.84,span+1.78,.212,6.55,6.741,pine);
      m.box(0,d+.849,span+1.81,.232,6.555,6.605,0xe1bf85);
      m.box(0,d+.04,span+.29,.214,6.272,6.594,azure);
    }else{
      m.box(0,d,span+.51,.41,5.65,6.011,lac);
      m.box(0,d+.46,span+1.41,.68,6.013,6.714,jade);
    }
  });
  // Recessed coffers face down into the open viewing bay.
  const y=6.392;
  m.face([-4.82,y,-2.68],[4.82,y,-2.68],[4.82,y,2.68],[-4.82,y,2.68],pine);
  for(const s of pair){
    m.rect(0,s*returnZ,10.43,.54,6.58,5.51);
    m.rect(s*4.78,0,.54,5.82,6.58,5.51);
  }
  if(!m.near)return;
  for(const x of columns){
    m.box(x,0,.277,6.22,5.992,6.38,lac);
    m.box(x,0,.315,5.47,6.059,6.142,jade);
  }
  for(const z of [-1.34,0,1.34]){
    m.box(0,z,9.61,.183,6.163,6.362,wood);
    m.box(0,z,9.59,.204,6.127,6.174,0x946d45);
  }
  for(let i=1;i<columns.length;i++){
    const mid=(columns[i-1]+columns[i])/2;
    m.box(mid,0,.141,5.39,6.263,6.391,wood);
    for(const x of [(mid+columns[i-1])/2,(mid+columns[i])/2])for(const z of [-1.99,-.67,.67,1.99]){
      const h=y-.024;
      m.face([x-.6,h,z-.543],[x+.6,h,z-.543],[x+.6,h,z+.543],[x-.6,h,z+.543],0xfcf2d7,TEX.arch,lotus);
    }
  }
}

// The ridge runs parallel to the long side of the mapped rectangle.
// A common profile for the hip, lower side and gable closes each return.
const X=7.13,Z=5.06,hip=.48,G=4.63,eave=6.83;
const roofY=(u,t)=>eave+3.08*t*(.423+.577*t)+.753*(1-.674*t)*abs(u)**3;
const width=t=>along(X,G,min(1,t/hip));
const half=t=>Z*(1-t);

function ridge(m,a,b,d,tile=copper){
  if(m.near){
    m.beam(lift(a,d*.34),lift(b,d*.34),d,0xd5af90);
    m.beam(lift(a,d*.81),lift(b,d*.81),d*.64,tile,6);
  }else m.beam(lift(a,d*.55),lift(b,d*.55),d,tile);
}

function tileEnd(m,[x,y,z],color,i){
  const r=.091,u=z+.052;
  const at=a=>[x+r*cos(a),y+r*sin(a),u];
  for(let j=0;j<6;j++)m.tri([x,y,u+.018],at(TAU*j/6),at(TAU*(j+1)/6),tint(color,j===4?.72:1));
  if(i%2===0){
    const h=.054;
    m.face([x-h,y-h,u+.031],[x+h,y-h,u+.031],[x+h,y+h,u+.031],[x-h,y+h,u+.031],
      0xfef3dc,TEX.arch,lotus);
  }
}

function gable(m){
  const n=m.near?14:4;
  const v=G+.025;
  for(let i=0;i<n;i++){
    const u=2*i/n-1,t=2*(i+1)/n-1;
    const bottom=r=>[r*half(hip),roofY(r,hip)-.098,v];
    const top=r=>[r*half(hip),roofY(1,1-(1-hip)*abs(r))-.098,v];
    const p=bottom(u),q=bottom(t),a=top(t),b=top(u);
    const col=m.near?0xf0ddbd:0xe5d1b8;
    if(!i)m.tri(p,q,a,col);
    else if(i===n-1)m.tri(p,q,b,col);
    else m.face(p,q,a,b,col);
    if(m.near){
      m.beam(place(p,0,.024),place(q,0,.024),.18,jade);
      m.beam(place(a,0,.072),place(b,0,.072),.211,lac);
      m.beam(place(lift(a,-.15),0,.06),place(lift(b,-.15),0,.06),.083,azure);
      if(i&&i<n-1&&i%2===1)m.beam(place(p,0,.032),place(b,0,.032),.072,wood);
    }
  }
  if(!m.near)return;
  const y=roofY(0,hip);
  m.box(0,v+.037,.164,.136,y-.041,9.95,lac);
  band(m,0,v+.079,2.83,.152,y+.267,.176,pine,wave);
  const z=v+.232;
  m.face([-.335,8.56,z],[.335,8.56,z],[.335,9.23,z],[-.335,9.23,z],0xf7e4c9,TEX.arch,lotus);
}

function eaves(m,s){
  const side=s%2,n=m.near?(side?14:20):(side?4:6);
  const at=(u,t)=>side?[half(t)*u,roofY(u,t),width(t)]:[width(t)*u,roofY(u,t),half(t)];
  const rows=m.near?[0,.157,.311,hip]:[0,hip];
  if(!side){
    if(m.near)rows.push(.675,.849);
    rows.push(1);
  }
  for(let i=0;i<n;i++){
    const u=2*i/n-1,v=2*(i+1)/n-1;
    for(let j=1;j<rows.length;j++){
      const low=rows[j-1],top=rows[j];
      const p=at(u,low),q=at(v,low),a=at(u,top),b=at(v,top);
      const rgb=tint(0xfff8e9,j%2===0?.96:1);
      const l=8+i%4*60;
      if(m.near)m.face(p,q,b,a,rgb,TEX.arch,patch(l,117,l+60,185));
      else m.face(p,q,b,a,tint(copper,j===1?1.04:.94));
      if(top<=hip||m.near){
        const under=t=>lift(t,-.26);
        m.face(under(p),under(q),under(b),under(a),top>hip?0x42534a:m.near?0x9baf92:0x537164);
      }
      if(j===1){
        const a=lift(p,-.26),b=lift(q,-.26);
        m.face(a,b,q,p,dark);
        if(!m.near)continue;
        m.beam(lift(p,-.19),lift(q,-.19),.122,lac);
        m.beam(place(a,0,-.034),place(b,0,-.034),.086,0xe0c08b);
        for(let j=0;j<3;j++){
          const w=(j+.136)/3;
          const p0=mix(p,q,w);
          tileEnd(m,lift(p0,-.061),j===1?copper:clay,i+j);
        }
        // Exposed rafters converge towards the brackets. At the corners
        // the same construction fans out around the two hip timbers.
        for(const w of [.235,.736]){
          const U=along(u,v,w),x=at(U,0);
          const t=place(lift(x,-.326),0,-.069);
          const r=lift(at(U,.238),-.344),h=lift(at(U,hip),-.38);
          m.beam(t,r,.131,pine);
          m.beam(r,h,.156,wood);
          const [a,y,z]=t;
          m.face([a-.071,y-.063,z+.022],[a+.071,y-.063,z+.022],
            [a+.071,y+.068,z+.022],[a-.071,y+.068,z+.022],cream,TEX.arch,lotus);
        }
      }
    }
  }
  if(side)return gable(m);
  for(const sign of pair){
    for(let j=1;j<rows.length;j++){
      const a=at(sign,rows[j-1]),b=at(sign,rows[j]);
      ridge(m,a,b,.247,clay);
      if(m.near&&rows[j]<=hip)m.beam(lift(a,-.323),lift(b,-.342),.232,wood);
    }
    if(!m.near)continue;
    const tip=at(sign,0),a=place(lift(tip,.19),.047*sign,.038),b=place(lift(tip,.41),.144*sign,.151);
    m.beam(a,b,.145,copper,6);
    m.beam(lift(tip,-.417),place(lift(tip,-.232),-.15*sign,-.15),.19,jade);
  }
}

function lookoutRoof(m){
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>eaves(m,i));
  const n=m.near?14:6;
  const v=u=>[u*G,roofY(u,1),0];
  for(let i=0;i<n;i++)ridge(m,v(2*i/n-1),v(2*(i+1)/n-1),.341,clay);
  for(const s of pair){
    const p=v(s);
    m.beam(lift(p,.17),place(lift(p,.73),s*.18,0),.269,copper,6);
    if(m.near){
      m.beam(place(lift(p,.56),s*.09,0),place(lift(p,.7),s*.399,0),.151,clay);
      m.beam(place(lift(p,.566),s*.085,0),place(lift(p,.721),-s*.169,0),.133,0x873f30);
      m.disc(s*(G+.132),0,.126,p[1]+.689,p[1]+.796,copper,8);
    }
  }
  // The eave has no enclosing wall. Separate low ceiling panels keep
  // tilted third-person cameras under it as the player crosses a bay.
  for(let i=-6;i<=6;i++)m.rect(i*1.094,0,1.1,10.1,9.91,5.67);
  for(let j=-4;j<=4;j++)m.rect(0,j*1.124,14.25,1.126,9.91,5.67);
}

function summit(m){
  const dice=random(252193);
  // The survey marks forest immediately outside the pale approach.
  // Low areas beside the stair stay clear of the central landing.
  for(const s of pair){
    const row=[
      [1.24,4.08,9.21],[1.8,7.42,10.32],[2.37,10.7,9.86],
      [2.11,13.68,9.58],[2.52,16.13,10.69],[3.15,18.49,9.43]
    ];
    const plot=([a,z,w],j)=>{
      const sizes=[a,w*.48,w*.82,w];
      const d=sizes[j];
      const x=s*d-.09+(z-4)*.098;
      return [x,.002-.221*(j===3),z];
    };
    for(let i=1;i<row.length;i++)for(let j=0;j<3;j++){
      const p=row[i-1],q=row[i];
      const a=plot(p,j),b=plot(p,j+1),c=plot(q,j+1),d=plot(q,j);
      m.face(a,b,c,d,pick([0x828652,0x868954,0x7d864e,0x899256],dice));
      if(m.near&&j===0)m.foliage(()=>{
        for(let k=0;k<11;k++){
          const t=dice();
          const [x,y,z]=mix(mix(a,d,t),mix(b,c,t),.17+dice()*.78);
          tuft(m,x,y,z,.16+.19*dice(),.19+.15*dice(),round(9991*dice()));
        }
      });
    }
    for(const [k,[x,z,r,h]] of [[4.34,4.81,.97,1.35],[3.03,6.03,.79,.78],[3.42,8.5,1.04,1.29],
      [3.13,10.83,.78,.82],[3.45,13.31,.71,.85],[2.85,16.38,.61,.56]].entries()){
      const X=x*s-.09+(z-4)*.097;
      const y=-.05,v=z+.29*dice(),c=pick([0x546938,0x687a41,0x475a34,0x6b7d3e],dice);
      if(!m.near){
        if(h>1)crown(m,X,y,v,r,h,c,k+217,5);
        continue;
      }
      m.rect(X,v,r*1.21,r*1.22,h*.86);
      crown(m,X,y,v,r,h,c,k+41,8);
      crown(m,X+.24*s,y,v-r*.58,r*.72,.81*h,tint(c,1.23),k+367,6);
      boulder(m,X+s*r*.64,y,v+r*.68,r*.47,h*.43,0x8b826f,975+k);
    }
  }
  if(m.near){
    for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
      const l=i%2?4.11:6.21,r=i%2?6.21:4.11;
      if(i===0)return;
      for(let j=0;j<round(l*4);j++){
        const x=along(-l,l,dice()),z=r+.51*dice();
        const y=i===2?-.112:-.045;
        if(j%4===0)boulder(m,x,y,z,.31+dice()*.32,.21+.26*dice(),0x928b7a,j*711+53*i);
        m.foliage(()=>tuft(m,x,y,z+.22,.26+.19*dice(),.35,5773+i*301+j));
      }
    });
  }
  grove(m,[
    [-12.2,-.35,-10.4,9.7,2.67,0x3d5f3d,true],[-4.67,-1.27,-18.14,10.82,3.324,0x526e39],
    [5.89,-.67,-14.11,9.33,3.49,0x778b4a],[13.58,-.39,-11.85,8.64,3.1,0x455f3d,true],
    [14.32,.08,2.63,9.77,3.51,0x5a7439],[-14.91,.01,4.19,9.84,3.03,0x607940],
    [-15.91,.11,13.82,9.07,3.4,0x345736,true],[15.18,.12,14.41,8.76,2.95,0x365a43,true],
    [-9.27,-.11,22.76,8.15,2.85,0x738943],[11.23,-.05,22.24,8.96,2.78,0x637641],
    [-4.91,.09,26.18,8.16,2.85,0x345b43,true]
  ]);
}

export function jangsuPeak(m){
  terrace(m);
  raftersFrame(m);
  lookoutRoof(m);
  summit(m);
}
