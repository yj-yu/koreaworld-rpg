// Gwell City, Cheongju. Metres from the western building, with each asset
// retaining its own elevation above the original terrain. The three links
// are part of the west mall. No ground polygon spans a road.
// OpenStreetMap contributors, ways 892375859 and 892375858 (ODbL).
import {ShapeUtils,Vector2} from 'three';
import {edges} from './lib/residential-shell.mjs';
import {retailShell} from './lib/retail-shell.mjs';
import {addPolyFrustum} from './lib/heritage-park-kit.mjs';

const centre=[39600,102411],eastAnchor=[39696,102427];
const westPlan=[[-34.8,-31.5],[-18.7,-40],[6,-53.9],[28.2,-53.5],[26.7,32.3],[26.1,74.5],[-35.3,74.2]];
const eastPlan=[[69.9,-54.1],[113.4,-54.3],[113.7,-50],[121,-50],[121.3,85.3],[70.4,85.5]];
const westId='cheongju-gwell-city',eastId='cheongju-gwell-cinema';
const westGround=64.2,eastGround=61.22;
const rect=(l,r,s,t)=>[[l,s],[r,s],[r,t],[l,t]];
const stone=0xe1d3b8,ivory=0xece4d1,shadow=0x3a3638,bronze=0x8d6844,brass=0xb49664;
const teal=0x2b5556,ash=0x747376,tin=0xb1b9b5,dark=0x1f303d,red=0x934745;
const tile=0xad8168,blue=0x577886,lawn=0x618647;
const tau=2*Math.PI;
const credit={gu:'충북 청주시',notes:'Original exterior by scripts/gen-cheongju-gwell.mjs. OpenStreetMap contributors (ODbL), ways 892375858 and 892375859. Heights, lights and details estimated from map heights and the Daenong project photographs. Original screen graphics. See audit/regional-landmarks/cheongju-gwell.md.'};

// The advertising glazing has its own artwork. Shapes are abstract silhouettes
// of reeds, folded paper and a rising sun reflected in a lake.
function poster(x,y){
  const n=x>>6,u=(x%64)/32-1,v=y/48-1;
  const light=[[187,143,112],[134,191,170],[195,128,102],[110,149,181]][n];
  const back=[[48,85,99],[44,79,66],[54,45,71],[23,64,102]][n];
  let c=(v>.29?back:light);
  if(Math.hypot((u-.44+.3*n)*.69,v+.18)<.27)c=[233,199,142];
  const bow=.14*Math.cos(5*u+n*.4)+.26;
  if(v>bow)c=back;
  if(v>.4&&Math.sin(v*82+u*6)>.68&&Math.abs(u+.27*n-.3)<.38*(1+v))c=light;
  if((n&1)===0){
    const x=u+.32;
    if(Math.abs(v-.4*x+.15)<.33-.33*Math.abs(x*1.45))c=[233,216,195];
    if(Math.abs(v+.55*x+.15)<.24-.48*Math.abs(x))c=[128,46,40];
  }else for(let k=-2;k<=2;k++){
    const d=u-k*.32-.1*Math.sin(v*4);
    if(v>-.23*(k%3)-.18&&Math.abs(d)<.029)c=[101,126,87];
    if(Math.hypot(d*3,(v+.28+k*.23)*1.48)<.3)c=back;
  }
  const f=.81-.13*(u**6+v**6);
  return [c,c.map(i=>i*f)];
}
function paint(x,y){
  if(y<96){
    const seam=x%17===0||y%6===0;
    const tint=(seam?-9:0)+(Math.floor(x/17)*13+Math.floor(y/6)*7)%11+3*Math.sin(x*.58+y*2);
    const l=22+45*((y-48)/48)**4+7*Math.sin(x*.36)**2;
    return [[216,194,161].map(c=>c+tint),[l,l*.82,l*.61]];
  }
  if(y<192){
    const u=x%16,v=y%16,n=Math.floor(x/16),i=Math.floor((y-96)/16);
    const frame=u===0||u===15||v===0||v===15;
    const curtain=(n*7+i*13)%9;
    const lamp=(v===2&&u>2&&u<13)||(v===5&&u===6);
    const inside=v>=10&&(u>=8||curtain===0)||v>11;
    const h=lamp?.96:inside?.21:.51+.12*Math.sin(u*.23);
    const hue=(n+i)%5===0?[180,210,211]:[252,194,117];
    const amount=curtain===3||curtain===8?.15:h;
    const tint=(curtain*5)%28-8+(u<6?17:0)+Math.max(0,8-v)*2;
    const g=[[41,90,90],[33,97,84],[49,81,94],[70,88,96],[47,93,99]][(n+2*i)%5];
    const silver=u===8&&curtain%3===0||v===4&&curtain%4===1;
    const display=inside&&((u+4*n)%10<4)&&v<14&&curtain%3===1;
    return [frame?[34,44,45]:silver?[84,105,105]:display?[132,116,92]:g.map(k=>k+tint),frame?[9,13,14]:hue.map(k=>k*amount)];
  }
  if(y<288)return poster(x,y-192);
  if(y<352){
    const u=x%8,v=(y-288)%8,bay=x>>3,k=(y-288)>>3;
    const sill=v===7||u===7||!u||!v;
    const lit=((k*83+bay*37+bay*k)%29)<7;
    const net=v===4||u===4;
    const light=lit?[216,175,113]:[23,36,52];
    const shade=(k*5+bay*7)%29;
    return [sill?[201,204,193]:net?[61,68,71]:[90,128,147].map(q=>q-shade),
      sill?[13,13,13]:net?[19,22,24]:light];
  }
  if(y<368){
    const t=(y-352)/15,w=(x%32)/32;
    const glint=(4+9*Math.cos(53*t+Math.sin(w*5)))*(1.1-t);
    const fade=.38+.62*(1-t)**3;
    return [[70+glint,127+glint,146+glint],[47,101,129].map(q=>q*fade+glint*.32)];
  }
  // Individual awnings carry coloured inlays, without business lettering.
  const n=x>>5,u=x%32,v=y-368;
  const fabric=[[142,54,44],[55,87,74],[82,59,58],[36,67,99],
    [124,99,61],[97,58,86],[81,101,105],[65,69,63]][n];
  const motif=u>2&&u<11&&Math.abs(Math.hypot(u-6,v-8)-3.45)<1.72;
  const stripes=(v===5||v===6||v===10)&&u>12&&u<29&&u%6!==0;
  if(motif||stripes)return [[238,223,184],n%2?[215,157,103]:[160,186,201]];
  const rim=v<2||v>13;
  return [rim?[43,39,36]:fabric,fabric.map(c=>.41*c)];
}

function fittings(anchor){
  const k=retailShell({x:anchor[0],z:anchor[1],origin:centre,paint,trim:[243,199,139]});
  const {box,quad,litQuad,face}=k;
  const band=(p,l,r,y,h,d,c)=>quad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
  const light=(p,l,r,y,h,d,c='trim')=>litQuad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
  const glaze=(p,l,r,y,h,d,x,z,w,t)=>face([p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d)],x,z,w,t);
  function sill(p,l,r,y,a,d,c){
    quad(p(l,y,a),p(l,y,d),p(r,y,d),p(r,y,a),c);
  }
  function rib(p,l,r,y,h,a,d,c){
    band(p,l,r,y,h,d,c);
    sill(p,l,r,y,a,d,shadow);
    sill(p,l,r,h,a,d,c);
    for(const u of [l,r])quad(p(u,y,a),p(u,h,a),p(u,h,d),p(u,y,d),c);
  }
  function door(p,c,y,w=7.9){
    const l=c-w*.5,r=c+w*.5;
    band(p,l-.24,r+.24,y-.52,y+4.48,.38,dark);
    for(let j=0;j<4;j++){
      const a=l+w*.25*j,m=a+w*.25;
      light(p,a+.058,m-.058,y-.31,y+4.21,.47,j===0||j===3?'shop':'lobby');
      band(p,a,a+.087,y-.34,y+4.28,.55,brass);
      band(p,a,m,y+2.83,y+2.96,.61,bronze);
      const u=a+(j%2?.244:.756)*(m-a);
      band(p,u-.048,u+.048,y+.86,y+1.62,.64,dark);
    }
    rib(p,l-.54,r+.54,y+4.23,y+4.55,.11,2.74,bronze);
    light(p,l-.47,r+.47,y+4.32,y+4.41,2.798);
    for(const v of [1.14,2.42])litQuad(p(l,y+4.19,v),p(l,y+4.19,v+.09),p(r,y+4.19,v+.09),p(r,y+4.19,v));
  }
  function rail(p,l,r,y,d){
    band(p,l,r,y+.23,y+.96,d,teal);
    band(p,l,r,y+.93,y+1.04,d+.047,tin);
    const count=Math.ceil((r-l)/2.19);
    for(let n=0;n<=count;n++){
      const u=l+(r-l)*n/count;
      band(p,u-.052,u+.052,y,y+1.08,d+.072,dark);
    }
  }
  return {...k,band,light,glaze,sill,rib,door,rail};
}
const wall=(a,d,dx,dz)=>(u,h,r=0)=>[a+dx*u+dz*r,h,d+dz*u-dx*r];
// The lower end block sits diagonally on the shops. Connected stonework
// around the core reaches past the upper windows and frames the roof terrace.
function tower(k){
  const {b,box,band,glaze,light,rib,hit,flat,panel,quad,farBox}=k;
  const u=.789,v=-Math.sqrt(1-u*u);
  const focus=(a,d)=>[-9.33+a*u-d*v,-23.13+a*v+d*u];
  const path=[[-23,-8.71],[-8.5,-8.71],[-8.5,-10.8],[4.32,-10.8],
    [4.32,-8.71],[21.7,-8.71],[21.7,7.92],[17.6,7.92],[17.6,9.43],
    [2.53,9.43],[2.53,8.33],[-6.73,8.33],[-6.73,9.43],[-20.28,9.43],
    [-20.28,7.92],[-23,7.92]].map(q=>focus(...q));
  const base=14.02,first=23.73,h=65.76,roof=h+.72,rows=13;
  hit(path,base,roof);
  flat(path,roof,ash);
  edges(b,path,(i,len,point)=>{
    const p=(a,y,r=0)=>point(a/len,y,r);
    panel(p,0,len,base,roof,0,0,len);
    const blind=[1,2,3,7,9,11,13].includes(i);
    if(!blind&&len>5.2){
      const bays=Math.max(1,Math.floor(len/3.83)),pitch=(len-1.31)/bays;
      for(let j=0;j<2;j++){
        const y=base+.41+j*4.72;
        for(let n=0;n<bays;n++){
          const l=.655+n*pitch;
          glaze(p,l+.17,l+pitch-.17,y,y+3.37,.091,(n+j)%8*16,96,16,16);
          band(p,l+.27,l+pitch-.27,y+2.83,y+2.95,.14,bronze);
        }
      }
      for(let n=0;n<bays;n++){
        const l=.655+n*pitch;
        for(let row=0;row<rows;row++){
          const y=first+(h-first)*row/rows;
          const slot=(n*17+i+row*13)%32;
          glaze(p,l,l+pitch,y+.26,y+2.98,.082,slot*8,288+8*(row%8),8,8);
        }
        band(p,l-.14,l+.09,first,h,.15,ivory);
        if(n%3===0)rib(p,l-.2,l+.04,first-.39,h+.26,.08,.38,stone);
      }
      for(let j=0;j<=rows;j++){
        const y=first+(h-first)*j/rows;
        band(p,.18,len-.18,y-.1,y+.086,.143,ivory);
      }
      for(const y of [first-.4,h]){
        rib(p,0,len,y,y+.37,.018,.51,ivory);
        light(p,.31,len-.31,y-.064,y,.16,'shop');
      }
    }else if(i===2){
      for(let j=0;j<rows;j++){
        const y=first+(h-first)*j/rows;
        band(p,len-2.79,len-.91,y+.73,y+2.46,.12,ash);
        light(p,len-2.55,len-1.15,y+.92,y+2.27,.17,j%4===1?'shop':'steel');
      }
      for(const q of [1.4,3.71,6.02])band(p,q,q+.052,first,h,.07,bronze);
    }else if(i===10){
      for(let j=0;j<rows;j++){
        const y=first+(h-first)*j/rows;
        glaze(p,.21,len-.21,y+.62,y+2.54,.098,(j%6)*16,312,24,8);
      }
    }
    band(p,0,len,roof-.13,roof,.16,ivory);
  });
  function roofBlock(l,r,s,t,y,h,c){
    const path=rect(l,r,s,t).map(q=>focus(...q));
    flat(path,y,ash,false);
    flat(path,h,c);
    edges(b,path,(_i,_len,_p,band)=>band(0,1,y,h,0,c));
    hit(path,y,h);
  }
  roofBlock(-9.21,2.87,-9.04,4.32,roof,71.26,stone);
  roofBlock(-20.23,-16.29,2.42,7.28,roof,71.73,ivory);
  roofBlock(16.22,20.37,3.21,7.65,roof,71.73,stone);
  roofBlock(-20.38,20.67,2.29,7.83,71.52,72.5,ivory);
  roofBlock(14.37,20.67,-7.45,2.29,71.52,72.5,ivory);
  for(const a of [-13,-5,3,11,17]){
    const [x,z]=focus(a,5.36);
    box(x-.49,x+.49,71.33,71.55,z-.47,z+.47,ash);
    const A=focus(a-.45,7.86),B=focus(a+.45,7.86);
    k.litQuad([A[0],71.64,A[1]],[A[0],71.93,A[1]],[B[0],71.93,B[1]],[B[0],71.64,B[1]]);
  }
  for(const a of [-15,0,15]){
    const [x,z]=focus(a,0);
    farBox(x,z,base,20.51,roof-base,20.21,stone,1);
  }
  farBox(-7.31,-21.27,roof,24.1,72.5-roof,14.2,stone);
}
// Seen from across Daenong-ro, the shops enclose three sides of a sunken court.
// Keep the path at game grade. The stepped terraces rise on both sides of it.
const ledges=[-1.47,4.81,9.43,14.08,18.62,22.86];
const marketArc=(j,r=0)=>{
  const t=-1.55+j*(.921+1.55)/24;
  return [28.57-(34.2-r)*Math.cos(t),17+(31.3-r)*Math.sin(t)];
};
const roundEnd=(j,r=0)=>{
  const t=-2.37+j*2.37/12;
  return [16+(10.24+r)*Math.cos(t),49.26+(10.24+r)*Math.sin(t)];
};
function atrium(k,plat){
  const {b,hit,flat,band,glaze,rib,door,light,sill,rail,farBox,beam}=k;
  const arc=Array.from({length:25},(_,j)=>marketArc(j));
  const corner=Array.from({length:13},(_,j)=>roundEnd(j));
  const shell=[...westPlan.slice(0,4),...arc,...corner,...westPlan.slice(5)];
  const h=ledges[3];
  // A short straight section replaces the recessed rounded corner on the
  // upper outer wall. The bowl stays open all the way down to the paving.
  hit(shell,-8,h);
  flat(shell,h,tile);
  plat.push({pts:shell,slope:[h,0,0]});
  edges(b,shell,(i,len,point)=>{
    const p=(a,y,r)=>point(a/len,y,r);
    const inner=i>=4&&i<28,drum=i>=29&&i<41;
    const foot=inner?-1.04:i<4?-1.67:i===42?-.12:-1.23;
    const side=i===3||i===41;
    const rear=i>41;
    const first=drum||inner||side;
    const cap=drum?ledges[5]:h;
    band(p,0,len,-8,foot-.29,0,shadow);
    if(len<.89){
      band(p,0,len,foot-.31,cap,0,stone);
      return;
    }
    for(let j=0;j<(drum?5:3);j++){
      const lower=j===0?foot-.34:ledges[j],upper=ledges[j+1];
      const rim=j===0?.11:.37;
      band(p,0,len,lower,upper,0,stone);
      const n=Math.max(1,Math.round(len/(rear?5.69:5.07)));
      const pitch=len/n;
      const space=drum?.12:inner?.17:rear?.64:.37;
      for(let u=0;u<n;u++){
        const a=pitch*u,r=a+pitch,v=j===0?0:rear?1.16:.73;
        if(r-a<2*space+.16)continue;
        if(rear&&((u+j*2)%4===1||j===0&&u%2))continue;
        const s=rim+lower+v,t=upper-(j===0?.41:.57);
        const cells=Math.min(10,Math.ceil(pitch/1.41));
        const slot=(i*7+u*11+j*3)%(17-cells),row=(i+u+3*j)%6;
        glaze(p,a+space,r-space,s,t,.062,slot*16,96+row*16,cells*16,16);
        if(first){
          band(p,a+space,r-space,t-.55,t-.475,.13,dark);
          band(p,a+pitch*.5-.046,a+pitch*.5+.046,s,t,.115,teal);
          if(j===0||j===1){
            const slot=(i+u*3+j*7)%8;
            const w=(r-a)*(.63+.093*(slot%3));
            const m=(a+r)*.5;
            glaze(p,m-w*.5,m+w*.5,t-.72,t-.06,.19,slot*32,368,32,16);
            if(j===0&&(i+u)%3!==1&&pitch>2){
              const cloth=[red,teal,blue,bronze][(i+u)%4],l=a+.31,v=r-.31;
              const e=.68+(i%3)*.29;
              k.quad(p(l,t-1.09,e),p(l,t-.74,.09),p(v,t-.74,.09),p(v,t-1.09,e),cloth);
              band(p,l,v,t-1.25,t-1.09,e,cloth);
              light(p,l+.08,v-.08,t-1.24,t-1.19,e+.048,'shop');
              for(const u of [l,v])k.b.pushTri(0,p(u,t-.74,.09),p(u,t-1.12,e),p(u,t-1.12,.09),cloth);
            }
            if(!j&&pitch>2.4){
              band(p,m-.91,m+.91,lower+.031,t-.86,.15,bronze);
              for(const q of [-1,1]){
                const v=m+q*.436;
                glaze(p,v-.392,v+.392,lower+.119,t-.93,.191,slot*16,112,16,16);
                band(p,v-.264*q-.047,v-.264*q+.047,.77,1.37,.246,brass);
              }
            }
          }
        }
      }
      // The first two trading balconies project further than the upper one.
      const depth=inner?(j===0?3.42:j===1?2.36:.82):drum&&j===1?1.13:.48;
      // Interpolate the same radial sections for the visible deck, the
      // rails and the walk polygon. A parallel offset leaves wedges open.
      const curve=inner?marketArc:drum?roundEnd:null;
      const j0=i-(inner?4:29);
      const face=(u,y,r)=>{
        if(!curve)return p(u,y,r);
        const [x,z]=curve(j0,r),[a,d]=curve(j0+1,r);
        return [x+(a-x)*u/len,y,z+(d-z)*u/len];
      };
      band(face,0,len,upper-.32,upper,depth,ivory);
      sill(face,0,len,upper,0,depth,stone);
      sill(face,0,len,upper-.32,0,depth,bronze);
      if(curve&&[4,27,29,40].includes(i)){
        const v=i===4||i===29?0:len;
        k.quad(face(v,upper-.32,0),face(v,upper,0),face(v,upper,depth),face(v,upper-.32,depth),stone);
      }
      if(first){
        light(face,.03,len-.03,upper-.195,upper-.131,depth+.046,drum&&j===1?'red':'lobby');
        const head=j===0&&stairBays.includes(j0);
        if(inner&&j<2&&!head)rail(face,0,len,upper,depth-.142);
      }
    }
    if(rear||i<=2){
      const n=Math.max(1,Math.round(len/6.12));
      for(let j=0;j<n;j++){
        const a=j*len/n;
        band(p,a,a+.32,foot-.26,h,.18,ivory);
      }
      if(i===2)door(p,4.76,-1.67,5.87);
      if(i===42)door(p,len*.5,.19);
      if(i===43)door(p,len*.42,1.13);
    }
    if(side){
      const n=Math.ceil(len/5.19);
      for(let j=0;j<n;j++){
        const a=j*len/n;
        rib(p,a-.26,a+.26,foot-.29,h+.17,.06,.66,stone);
        light(p,a-.13,a+.13,foot+1.09,foot+1.64,.69);
      }
      if(i===3)door(p,8.92,-1.24);
      else door(p,len*.71,-.65);
    }
    if(inner&&i%2===0){
      const j=i-4;
      const [x,z]=marketArc(j,3.17);
      const column=rect(x-.32,x+.32,z-.32,z+.32);
      // Radial supports are separate from the shop. Keep the arcade walkable.
      k.box(x-.31,x+.31,-2.67,4.58,z-.31,z+.31,stone);
      hit(column,-2.67,4.57);
      const [a,d]=marketArc(j,2.03);
      k.box(a-.22,a+.22,4.81,9.24,d-.22,d+.22,ivory);
      hit(rect(a-.23,a+.23,d-.23,d+.23),4.81,9.24);
    }
  });
  for(const [y,r] of [[4.81,3.42],[9.43,2.36]]){
    const strip=Array.from({length:25},(_,j)=>marketArc(j,r));
    const path=arc.concat(strip.reverse());
    hit(path,y-.32,y);
    plat.push({pts:path,slope:[y,0,0]});
  }
  // Circular attic with pearl coping above the corner pavilion.
  const round=[...corner,...Array.from({length:19},(_,j)=>{
    const t=(j+1)*(tau-2.37)/20;
    return [16+10.24*Math.cos(t),49.26+10.24*Math.sin(t)];
  })];
  hit(round,h,22.93);
  flat(round,22.93,tin);
  edges(b,round,(_i,_len,_p,band)=>band(0,1,22.86,22.93,0,ivory));
  for(let j=0;j<16;j++){
    const p=t=>[16+10.34*Math.cos(t),23.28,49.26+10.34*Math.sin(t)];
    const a=p(j*tau/16),d=p((j+1)*tau/16);
    beam(a,d,.19,ivory);
    const mid=t=>[16+10.34*Math.cos(t),22.93,49.26+10.34*Math.sin(t)];
    k.quad(a,d,mid((j+1)*tau/16),mid(j*tau/16),stone);
  }

  // A stone drum above the curved shopfront has a deep parapet.
  // Bronze stars on the pale cap catch the entrance lighting after dark.
  for(let j=3;j<12;j++){
    const p=(u,y,d=0)=>{
      const [a,z]=roundEnd(j+u,d);
      return [a,y,z];
    };
    rib(p,0,1,21.31,22.91,.09,.41,ivory);
    light(p,.1,.9,21.44,21.52,.45,'shop');
    if(j>6&&j<11){
      const medallion=(n,r,d)=>p(.5+r*.37*Math.cos(tau*n/12),22.14+r*.56*Math.sin(tau*n/12),d);
      for(let n=0;n<12;n+=2)k.quad(medallion(n-1,.35,.5),medallion(n,1,.52),
        medallion(n+1,.35,.5),medallion(n,.074,.51),n%4===0?bronze:blue);
    }
  }
  const end=tau-2.37;
  for(let j=0;j<20;j++){
    const t=j*end/20,a=j+1;
    const P=(v,y,d)=>[16+(10.24+d)*Math.cos(v),y,49.26+(10.24+d)*Math.sin(v)];
    const m=a*end/20;
    const p=(u,y,d=0)=>P(t+(m-t)*u,y,d);
    band(p,0,1,h,22.86,0,stone);
    for(const v of [14.81,19.48])glaze(p,.081,.919,v,v+2.81,.083,(j%12)*16,144,16,16);
    for(const y of [18.41,22.59])band(p,0,1,y,y+.27,.112,ivory);
  }
  farBox(-17.66,17.34,-8,33.62,22.11,112,stone,1);
  farBox(9.34,-35,-8,36.46,22.11,39.45,stone,1);
  farBox(10,57.43,-8,32.18,22.11,32.62,stone,1);
  farBox(16,49.26,h,19.55,9.39,19.55,ivory,1);
}
// The walk plane follows the grade of the original court. A stair head
// takes exactly one bay of the circular balcony, including its two rails.
const stairBays=[4,22];
const courtY=(x,z)=>.094+.001*z-.031*x;
function stair(k,plat,bay){
  const {quad,litQuad,beam,hit}=k;
  const [x,z]=marketArc(bay,3.42),[u,v]=marketArc(bay+1,3.42);
  const width=Math.hypot(u-x,v-z),a=width/2,dx=-(v-z)/width,dz=(u-x)/width;
  const count=31,step=.36,run=count*step;
  const X=(x+u)*.5-dx*run,Z=(z+v)*.5-dz*run;
  const y=courtY(X,Z),h=ledges[1],rise=(h-y)/count;
  const p=(s,w,d)=>[X+dx*s+dz*d,w,Z+dz*s-dx*d];
  const foot=(s,d)=>{
    const [x,,z]=p(s,0,d);
    return [x,z];
  };
  const span=(l,r)=>[foot(0,l),foot(0,r),foot(run,r),foot(run,l)];
  plat.push({pts:span(-a,a),slope:[y+rise,dz*rise/step,-Z,dx*rise/step,-X,rise]});
  for(let j=0;j<count;j++){
    const s=j*step,r=s+step,top=y+(j+1)*rise,t=j?top-rise:y-.31;
    quad(p(s,t,-a),p(s,top,-a),p(s,top,a),p(s,t,a),tile);
    quad(p(s,top,-a),p(r,top,-a),p(r,top,a),p(s,top,a),j%4===0?ivory:stone);
    quad(p(s,top+.019,-a),p(s+.041,top+.019,-a),p(s+.041,top+.019,a),p(s,top+.019,a),bronze);
    if(j%3===0)litQuad(p(s-.024,top-.077,-a+.26),p(s-.024,top-.026,-a+.26),
      p(s-.024,top-.026,a-.26),p(s-.024,top-.077,a-.26),'lobby');
  }
  for(const side of [-1,1]){
    const b=side*a,d=b-side*.185;
    hit(span(b-side*.157,b+side*.016),y-.31,h+.89);
    quad(p(0,-1.38,b),p(0,y+.34,b),p(run,h+.23,b),p(run,-1.38,b),stone);
    quad(p(0,y+.34,b),p(0,y+.34,d),p(run,h+.23,d),p(run,h+.23,b),ivory);
    quad(p(0,y-.14,d),p(0,y+.34,d),p(run,h+.23,d),p(run,h-.19,d),ivory);
    const rim=b+side*.043;
    quad(p(0,y+.041,rim),p(0,y+.184,rim),p(run,h+.094,rim),p(run,h-.056,rim),brass);
    litQuad(p(0,y+.213,rim),p(0,y+.28,rim),p(run,h+.176,rim),p(run,h+.114,rim),'shop');
    beam(p(0,y+1.084,d),p(run,h+1.084,d),.063,bronze);
    for(let j=0;j<11;j++){
      const s=j*run/10,t=y+(h-y)*j/10;
      beam(p(s,t+.16,d),p(s,t+1.1,d),.038,dark);
    }
  }
}
function court(k,plat){
  const {b,box,quad,litQuad,hit,beam}=k;
  const bowl=Array.from({length:25},(_,i)=>marketArc(i));
  const rim=Array.from({length:13},(_,i)=>roundEnd(i));
  const line=[...bowl,...rim];
  const floor=([x,z],h=0)=>[x,courtY(x,z)+h,z];
  const outline=line.map(p=>new Vector2(...p));
  const tris=ShapeUtils.triangulateShape(outline,[]);
  for(const tri of tris)b.pushTri(0,...tri.map(i=>floor(line[i])),0xcbb397);
  plat.push({pts:line,slope:[.094,.001,0,-.031,0]});
  const a=rim.at(-1),d=bowl[0];
  quad(floor(a),floor(d),floor(d,-.41),floor(a,-.41),stone);
  // Inset bands in the paving repeat the curve of the arcade.
  for(let i=0;i<24;i++){
    const p=(j,r,h=.022)=>floor(marketArc(j,r),h);
    quad(p(i,0),p(i+1,0),p(i+1,2.77),p(i,2.77),0xb19d89);
    for(const r of [3.61,3.97,7.84,11.67]){
      const u=r===3.61?.21:.071;
      quad(p(i,r),p(i,r+u),p(i+1,r+u),p(i+1,r),r===3.61?tile:ash);
    }
    quad(p(i,2.83,.031),p(i,11.65,.031),p(i+.036,11.65,.031),p(i+.036,2.83,.031),brass);
    if(i%2===0)litQuad(p(i,4.29,.044),p(i,4.53,.044),p(i+.12,4.53,.044),p(i+.12,4.29,.044));
  }
  // A shallow reflecting basin with a raised stone lip. The water is static.
  const X=17.91,Z=16.3,rx=6.09,rz=8.39,sides=32;
  const level=courtY(X,Z)+.422;
  const oval=(i,r=0)=>[X+(rx+r)*Math.cos(i*tau/sides),Z+(rz+r)*Math.sin(i*tau/sides)];
  const p=(i,r,y=0)=>{
    const [x,z]=oval(i,r);
    return [x,level+y,z];
  };
  hit(Array.from({length:sides},(_,i)=>oval(i,.32)),-.72,level+.21);
  for(let i=0;i<sides;i++){
    const j=i+1;
    quad(p(i,.32,-1),p(i,.32,.19),p(j,.32,.19),p(j,.32,-1),0xb89a75);
    quad(p(i,-.15,.19),p(i,.32,.19),p(j,.32,.19),p(j,-.15,.19),ivory);
    quad(p(i,-.15,-.041),p(i,-.15,.19),p(j,-.15,.19),p(j,-.15,-.041),teal);
    litQuad(p(i,.349,.038),p(i,.349,.096),p(j,.349,.096),p(j,.349,.038),'shop');
    b.pushTri(0,[X,level,Z],p(j,-.13),p(i,-.13),[0x477c8e,0x517d89,0x42778a,0x548a96][i%4]);
    k.face([p(i,-4.99,.018),p(i,-.13,.018),p(j,-.13,.018),p(j,-4.99,.018)],(i%8)*32,352,32,16);
    for(const [r,q] of [[-1.13,-1.04],[-2.36,-2.31],[-4.63,-4.56]]){
      const t=i%3===0?litQuad:quad;
      t(p(i,r,.039),p(i,q,.039),p(j,q,.039),p(j,r,.039),i%3===0?'glass':0x81b0b7);
    }
    if(i%4===0){
      const [x,z]=oval(i,-.54);
      box(x-.11,x+.11,level,level+.19,z-.11,z+.11,brass);
      litQuad([x-.12,level+.202,z-.12],[x+.12,level+.202,z-.12],
        [x+.12,level+.202,z+.12],[x-.12,level+.202,z+.12],'glass');
    }
  }
  // The low walls and seats stop on either side of both flights.
  for(const [x,z] of [[22,-6.81],[21.77,33.2],[6.41,13.12],[6.31,20.24]]){
    const y=courtY(x,z);
    box(x-1.27,x+1.27,y-.23,y+.45,z-.81,z+.81,ivory);
    box(x-1.19,x+1.19,y+.43,y+.74,z-.74,z+.74,lawn);
    hit(rect(x-1.32,x+1.32,z-.86,z+.86),y-.23,y+.75);
    addPolyFrustum(b,{cx:x,cz:z,y0:y+.62,y1:y+1.69,r0:.079,r1:.062,sides:6,hex:bronze});
    for(const [u,v,r,c] of [[0,0,1.15,0x467041],[.34,.41,.76,0x608245],[-.53,-.16,.83,0x789249]]){
      addPolyFrustum(b,{cx:x+u,cz:z+v,y0:y+1.34,y1:y+2.11,r0:r*.46,r1:r,sides:7,hex:c,capTop:false,capBot:true});
      addPolyFrustum(b,{cx:x+u,cz:z+v,y0:y+2.11,y1:y+2.14+r,r0:r,r1:r*.25,sides:7,hex:c});
    }
    for(let i=0;i<4;i++)box(x-1.32,x+1.32,y+.38,y+.51,z+.78+.12*i,z+.87+.12*i,0x865537);
  }
  for(const [x,z] of [[22.38,1.49],[25.33,27.36],[2.66,7.63],[2.36,24.59]]){
    const y=courtY(x,z);
    beam([x,y,z],[x,y+3.1,z],.069,teal);
    beam([x-.45,y+3.04,z],[x+.45,y+3.04,z],.082,dark);
    for(const u of [-.367,.367]){
      box(x+u-.19,x+u+.19,y+3.56,y+3.66,z-.18,z+.18,bronze);
      const p=wall(x+u,z,1,0);
      for(const d of [-.147,.147])k.light(p,-.14,.14,y+3.08,y+3.58,d);
      const q=wall(x+u,z,0,1);
      for(const d of [-.147,.147])k.light(q,-.14,.14,y+3.08,y+3.58,d);
    }
  }
}
// The setback upper gallery has a tiled terrace on the tower side and
// covered blind arches facing into the bowl. Leave a full ring to walk on.
function upperCourt(k,plat){
  const {b,hit,box,quad,band,light,flat,glaze,rail,farBox}=k;
  const h=ledges[3],roof=h+5.4;
  const M=(i,r,y)=>{
    const [x,z]=marketArc(i,r);
    return [x,y,z];
  };
  function strip(l,r,start,end){
    const chain=d=>Array.from({length:end-start+1},(_,i)=>marketArc(start+i,d));
    return [...chain(l),...chain(r).reverse()];
  }
  const azimuths=[...Array(17).keys()];
  const bays=strip(-6.44,-10.81,0,17);
  hit(bays,h,roof);
  flat(bays,roof,tin);
  edges(b,bays,(i,len,p,bnd)=>{
    if(i>=17)bnd(0,1,h,roof,0,stone);
  });
  for(const i of azimuths){
    const f=(u,y,d=0)=>M(i+u,-6.44+d,y);
    const g=(u,y,d=0)=>M(i+u,d,y);
    // Both courses turn with the plan. The fine reveals are recessed
    // behind the string course and the tops of the stone pilasters.
    band(f,0,1,h,roof,0,ivory);
    band(f,0,1,roof-.47,roof-.17,.21,stone);
    light(f,.08,.92,roof-.69,roof-.615,.18,'lobby');
    band(f,0,.124,h,roof-.16,.24,stone);
    if(i<9){
      glaze(f,.139,.965,h+.48,roof-.89,.186,i%7*32,112,32,16);
      for(const u of [.46,.72])band(f,u,u+.036,h+.48,roof-.88,.28,teal);
      band(f,.139,.965,roof-2.03,roof-1.91,.3,bronze);
      for(let n=0;n<3;n++)for(let m=0;m<5;m++){
        const u=.16+n*.336,r=-5.84+m*1.22;
        const a=.138,w=.432;
        quad(M(i+u-a,r,h+.026),M(i+u,r-w,h+.026),
          M(i+u+a,r,h+.026),M(i+u,r+w,h+.026),m%2===1?0xdcc0a5:0xbd9b7a);
      }
    }else{
      const arch=(j,d)=>f(.535+.411*Math.cos(j*Math.PI/8),h+3.12+1.47*Math.sin(j*Math.PI/8),d);
      band(f,.125,.945,h+.38,h+3.1,.089,stone);
      for(let j=0;j<8;j++){
        b.pushTri(0,f(.535,h+3.08,.112),arch(j,.124),arch(j+1,.124),stone);
        quad(arch(j,.124),arch(j,.296),arch(j+1,.296),arch(j+1,.124),bronze);
      }
      light(f,.293,.774,h+.23,h+.32,.144,'shop');
    }
    rail(g,0,1,h,-.24);
  }
  // Glass over the west gallery, a low wall over the drum and a row of
  // clipped trees above the south arcade.
  const north=strip(-6.23,-17.4,13,20);
  flat(north,h+.078,0x778785);
  for(let i=13;i<20;i++){
    for(let j=0;j<3;j++){
      const u=i+j/3;
      quad(M(u,-6.29,h+.102),M(u,-17.37,h+.102),M(u+.04,-17.37,h+.102),M(u+.04,-6.29,h+.102),tin);
    }
    for(const r of [-6.23,-9.88,-13.55,-17.1])
      quad(M(i,r,h+.137),M(i+1,r,h+.137),M(i+1,r-.11,h+.137),M(i,r-.11,h+.137),ivory);
  }
  const pier=rect(.38,5.19,43.27,48.46);
  hit(pier,h,24.52);
  box(.38,5.19,h,24.52,43.27,48.46,stone);
  box(.19,5.38,23.73,24.26,43.09,48.66,ivory);
  edges(b,pier,(_i,len,pos)=>{
    const p=(u,y,r)=>pos(u/len,y,r);
    for(const y of [14.88,17.84,20.84]){
      band(p,len*.33,len*.67,y,y+2.36,.049,teal);
      light(p,len*.42,len*.58,y+.19,y+2.18,.095,'shop');
    }
    for(const y of [18.96,23.59])light(p,.29,len-.29,y,y+.076,.238);
  });
  farBox(2.8,45.83,h,4.83,24.52-h,5.24,stone);
  box(-31.42,6.18,h,16.84,49.47,62.25,ivory);
  hit(rect(-31.42,6.18,49.47,62.25),h,16.84);
  for(let i=0;i<3;i++){
    const x=-27.67+i*8.71;
    box(x,x+6.78,16.84,17.85,52.35,56.45,tin);
    for(let j=0;j<7;j++)flat(rect(x+.26+j*.91,x+.76+j*.91,52.58,56.24),17.883,ash);
  }
  for(const [x,z,w,t,count] of [[-32.65,66.41,53.72,5.63,10],[-33.44,6.41,6.07,34.2,5]]){
    k.planter(x,z,h,w,t,count);
    hit(rect(x,x+w,z,z+t),h,h+.79);
  }
  for(const [x,z,w,t] of [[-34.8,73.8,60.7,.42],[-35.12,2.4,.37,71.33],[25.65,51.29,.46,22.76]]){
    box(x,x+w,h,h+.97,z,z+t,stone);
    box(x-.08,x+w+.08,h+.97,h+1.11,z-.08,z+t+.08,ivory);
  }
}
function terrace(k,plat){
  court(k,plat);
  upperCourt(k,plat);
  for(const bay of stairBays)stair(k,plat,bay);
}
// A glass link from the U-Plex and two display bridges over Daenong-ro.
// The vertical values are relative to the west anchor. Each end lands
// inside a wall, including the sloping face of the department store.
const links=[
  {x:16.03,z:-77.65,dx:0,dz:1,len:24.41,w:6.52,low:4.24,h:9.48},
  {x:27.21,z:-23.55,dx:1,dz:0,len:43.24,w:6.24,low:4.94,h:9.89},
  {x:25.92,z:56.04,dx:1,dz:0,len:44.93,w:5.83,low:4.94,h:9.89},
];
function linksTo(k){
  const {hit,flat,farBox,band,light,sill,glaze,beam,litQuad}=k;
  for(const {x,z,dx,dz,len,w,low,h} of links){
    const at=wall(x,z,dx,dz),v=w*.5;
    const point=(u,d)=>[x+dx*u+dz*d,z+dz*u-dx*d];
    const path=[point(0,-v),point(0,v),point(len,v),point(len,-v)];
    hit(path,low,h);
    flat(path,h,tin);
    flat(path,low,ash,false);
    const n=Math.round(len/(dx?2.74:2.21));
    for(let j=1;j<n;j++){
      const u=j*len/n;
      const a=dx?.051:.112;
      k.quad(at(u,low-.026,-v),at(u+a,low-.026,-v),at(u+a,low-.026,v),at(u,low-.026,v),dark);
      if(j%3===0)litQuad(at(u-.47,low-.043,-v+.4),at(u-.31,low-.043,-v+.4),
        at(u-.31,low-.043,v-.4),at(u-.47,low-.043,v-.4),'lobby');
      k.quad(at(u,h+.028,-v),at(u+.072,h+.028,-v),at(u+.072,h+.028,v),at(u,h+.028,v),ivory);
    }
    for(const q of [-1,1]){
      const p=(u,y,d=0)=>at(u,y,q*(v+d));
      band(p,0,len,low,h,0,dark);
      band(p,0,len,low,low+.93,.09,tin);
      band(p,0,len,h-.92,h,.085,ivory);
      light(p,.31,len-.31,low+.201,low+.283,.148);
      band(p,0,len,low,low+.147,.156,bronze);
      for(let j=0;j<n;j++){
        const a=j*len/n,m=(j+1)*len/n;
        glaze(p,a,m,low+.99,h-.96,.077,j%8*16,96+16*((j+2)%6),16,16);
        band(p,a,a+.123,low+.93,h-.92,.193,teal);
        if(dx){
          if(j%4===0)beam(p(a,low+.94,.23),p(Math.min(m+1.18,len),h-.93,.23),.123,ash);
          if(j%4===1)beam(p(a+1.18,h-.93,.23),p(m,low+.94,.23),.123,ash);
        }else{
          band(p,a,a+.126,low+.28,h,.26,ivory);
          sill(p,a,a+.126,h,.04,.26,tin);
        }
      }
      for(const y of [low+.91,h-1.01])band(p,0,len,y,y+.12,.196,bronze);
      if(dx){
        // Blue ceramic wind rose over silver fascia at each landing.
        for(const a of [3.44,len-3.44]){
          const mid=h-.485;
          const P=(j,d)=>p(a+d*Math.cos(j*tau/16),mid+.4*d*Math.sin(j*tau/16),.18);
          for(let j=0;j<16;j+=2){
            k.quad(P(j-1,.16),P(j-1,.37),P(j,1.075),P(j+1,.31),blue);
          }
        }
      }
    }
    farBox(x+dx*len*.5,z+dz*len*.5,low,dx?len:w,h-low,dx?w:len,tin,1);
  }
}
async function first(){
  const kit=fittings(centre),plat=[];
  atrium(kit,plat);
  tower(kit);
  linksTo(kit);
  terrace(kit,plat);
  await kit.write({...credit,id:westId,name:'청주 지웰시티몰 1관',title:'Gwell City Mall I, Cheongju',
    plan:westPlan,plat,top:72.5,dem:westGround,radius:96,treeRadius:21});
}
// Two storeys of shop glazing below the cinema. The long upper lightbox
// is separated from the first row of windows by a course of honey stone.
const cinemaFace=(z,h,d=0)=>[69.9+.5*(z+54.1)/139.6-d,h,z+.5*d/139.6];
function shopfront(k){
  const {band,glaze,light,rib,door,hit,litQuad}=k;
  const p=cinemaFace;
  const foot=.85,bay=5.23,start=-52.06,end=start+26*bay;
  band(p,start,end,-2,13.12,.089,dark);
  for(let j=0;j<26;j++){
    const l=start+bay*j,r=l+bay;
    glaze(p,l+.09,r-.09,foot-.41,6.76,.182,j%14*16,96+16*(j%6),32,16);
    glaze(p,l,r,7.33,12.79,.49,(j+3)%13*16,96+16*(j%3),48,16);
    rib(p,l-.136,l+.136,-.17,6.99,.2,.74,bronze);
    for(const u of [l+.08,l+bay*.5]){
      band(p,u-.054,u+.054,.36,6.78,.291,teal);
      band(p,u-.068,u+.068,7.21,12.97,.56,dark);
    }
    for(const v of [4.16,5.94,8.51,11.71])band(p,l,r,v,v+.087,v<7?.38:.637,bronze);
    band(p,l+.46,r-.46,4.72,5.65,.35,shadow);
    for(let a=0;a<5;a++){
      const u=l+.99+.63*a;
      light(p,u,u+.44,4.92+(j+a)%2*.08,5.31,.429,j%5===0?'glass':'lobby');
    }
    // The set of short soffit lights stops at the main entrance.
    if(j!==13&&j!==14&&j!==15){
      for(let d=1;d<=2;d++)litQuad(p(l+.5,6.814,d*.65),p(l+.5,6.814,d*.65+.078),
        p(r-.5,6.814,d*.65+.078),p(r-.5,6.814,d*.65));
    }
  }
  rib(p,start,end,6.87,7.26,.06,1.81,ash);
  rib(p,start,end,12.89,13.24,.04,.81,stone);
  light(p,start+.31,end-.31,7.07,7.143,1.865,'glass');
  for(const z of [-42.46,18.57,27.89,71.46])door(p,z,.82,7.96);
  // A shallow paired portal on the axis of the crossing.
  for(const z of [13.81,23.22,32.61]){
    rib(p,z-.398,z+.398,-.21,6.82,.31,2.3,bronze);
    const [x,,d]=p(z,0,1.28);
    hit(rect(x-1.02,x+1.02,d-.398,d+.398),-.21,6.84);
    for(const a of [-.24,0,.24])light(p,z+a-.047,z+a+.047,1.61,6.34,2.39,'shop');
  }
  rib(p,12.77,33.5,6.26,6.81,.06,3.71,brass);
  for(const d of [1.14,2.08,3.01])litQuad(p(13.2,6.23,d),p(13.2,6.23,d+.11),
    p(33.17,6.23,d+.11),p(33.17,6.23,d),'trim');
  light(p,12.91,33.29,6.48,6.62,3.8);
  // The upper display case has two opaque frit bands outside the prints.
  const l=-47.26,r=57.41,pitch=(r-l)/24;
  rib(p,l,r,14.67,22.81,.039,.894,teal);
  for(let j=0;j<24;j++){
    const a=l+j*pitch,t=a+pitch;
    for(const y of [14.85,21.56])light(p,a,t,y,y+1.11,.959,'glass');
    glaze(p,a,t,16.03,21.49,.972,64*((j+(j>>2))%4),192,64,96);
    band(p,a-.086,a+.071,14.71,22.87,1.075,dark);
    for(const v of [16,21.46])band(p,a,t,v-.053,v+.072,1.11,bronze);
  }
  for(const y of [14.57,22.75])rib(p,l-.1,r+.1,y,y+.17,.69,1.19,brass);
  for(const t of [l,r])rib(p,t-.16,t+.16,14.56,22.87,.6,1.17,bronze);
  // Tenant directories flanking the southern bridge in the developer view.
  for(const z of [63.73,70.21]){
    for(let i=0;i<5;i++){
      const h=15.2+1.5*i;
      band(p,z-2.99,z+2.99,h,h+1.22,.09,dark);
      light(p,z-2.66,z-2.17,h+.29,h+.95,.17,i===2?'trim':'glass');
      for(let t=0;t<5;t++){
        const u=z-1.46+.74*t;
        light(p,u,u+.35,h+.411,h+.739,.22,i%2?'shop':'lobby');
      }
    }
  }
}
// Service entrances and the shorter ends have smaller display windows. An
// ochre case around the theatre wraps back to leave the loading side plain.
function cinemaWalls(k){
  const {b,flat,hit,band,rib,glaze,light,door,panel,farBox}=k;
  hit(eastPlan,-8,23.64);
  flat(eastPlan,23.64,ivory);
  edges(b,eastPlan,(i,len,point)=>{
    const p=(u,y,d)=>point(u/len,y,d);
    const back=i===3;
    const base=i===3?-1.13:-.69;
    band(p,0,len,-8,base,0,shadow);
    panel(p,0,len,base,23.64,0,0,len);
    for(const y of [13.47,22.96,23.44])rib(p,0,len,y,y+.165,.021,.23,y<23?brass:ivory);
    if(i===5||len<8)return;
    const n=back?20:Math.round(len/5.41);
    for(let j=0;j<n;j++){
      const w=len/n,l=w*j,r=l+w;
      rib(p,l-.16,l+.16,base,13.21,.028,.54,stone);
      for(const h of [6.16,12.9])band(p,l,r,h-.14,h+.12,.32,bronze);
      if(back&&j>3&&j<16){
        if(j===5||j===12)door(p,l+w*.5,-.93,w-1.62);
        if(j<=8&&j>=6){
          band(p,l+.33,r-.33,-1.28,4.76,.106,dark);
          for(let t=0;t<13;t++)band(p,l+.53,r-.53,.11+t*.34,.31+t*.34,.218,ash);
          light(p,l+.83,r-.83,5.07,5.19,.22,'lobby');
        }
        const y=10.54+(j%2)*.41;
        band(p,l+1,r-1,y-1.57,y+.52,.102,dark);
        for(let t=0;t<6;t++)band(p,l+1,r-1,y-1.28+t*.29,y-1.19+t*.29,.17,ash);
        continue;
      }
      if(!back&&j===2)door(p,l+w*.5,i===0?.16:.61,w-1.15);
      else glaze(p,l+.27,r-.27,base,5.61,.123,32*(j%7),144,32,16);
      glaze(p,l+.39,r-.39,6.93,12.14,.112,(j%8)*16,160,48,16);
      for(let t=1;t<3;t++){
        const u=l+w*t/3;
        band(p,u-.067,u+.067,6.94,12.09,.21,teal);
      }
      light(p,l+.58,r-.58,6.44,6.58,.263);
    }
    if(back){
      for(let t=0;t<10;t++){
        const v=2.96+t*len/10;
        band(p,v,v+.193,13.72,22.94,.069,brass);
        band(p,v+.69,v+3.21,18.13,20.36,.072,teal);
        for(let j=0;j<8;j++){
          const h=18.22+.27*j;
          band(p,v+.72,v+3.17,h,h+.09,.145,ash);
        }
      }
    }else{
      const l=i===4?2.43:len-27.6;
      rib(p,l,l+23.66,14.63,22.42,.06,.6,dark);
      for(let j=0;j<4;j++){
        const q=l+.41+j*5.75;
        glaze(p,q,q+5.59,14.97,22.06,.64,64*((i/4+j)%4),192,64,96);
      }
      light(p,l+.17,l+23.49,14.68,14.79,.73);
    }
  });
  farBox(95.62,15.65,-8,50.83,31.64,139.21,stone,1);
}
// Two different checker fields separated by a single ribbed skylight.
// On the north end the two banks of solar collectors run east to west.
function cinemaRoof(k){
  const {b,box,hit,quad,band,flat,farBox}=k;
  const ground=23.64;
  edges(b,eastPlan,(_i,len,at)=>{
    const p=(u,y,d)=>at(u/len,y,d);
    band(p,0,len,ground,24.11,0,ivory);
    band(p,0,len,ground,24.11,-.27,tin);
    k.sill(p,0,len,24.11,-.27,0,ash);
  });
  const granite=0x5a5549;
  for(const [l,num,miss] of [[-26.9,6,[10,21,24,28,37,42]],[22.84,10,[3,9,15,18,21,24,28,35]]]){
    for(let i=0;i<num;i++)for(let j=0;j<7;j++){
      if((i+j)%2!==0||miss.includes(i*7+j))continue;
      const x=73.98+5.19*j,d=l+5.73*i;
      flat(rect(x,x+5.13,d,d+5.68),ground+.032,granite);
    }
  }
  box(115.8,120.15,ground,23.98,-47.13,83.33,lawn);
  for(const z of [-36,-1,13,46,73]){
    box(116.42,119.8,23.92,24.91,z,z+6.36,tin);
    for(let a=0;a<8;a++)box(116.61,119.41,24.87,25,z+.46+.73*a,z+.72+.73*a,ash);
  }
  for(let j=0;j<5;j++)for(const x of [75.85,92.23]){
    const z=-48.22+4.01*j;
    const a=x+13.88;
    box(x+.91,a-.91,ground,24.21,z+.1,z+1.54,ash);
    const p=(u,v,d)=>[x+u,24.41-.22*v+d,z+v];
    quad(p(0,0,0),p(a-x,0,0),p(a-x,2.4,0),p(0,2.4,0),dark);
    for(let i=0;i<8;i++){
      const l=i*(a-x)/8,t=(i+1)*(a-x)/8;
      quad(p(l+.055,.12,.034),p(t-.055,.12,.034),p(t-.055,2.32,.034),p(l+.055,2.32,.034),0x3a505f);
      for(const v of [.87,1.64]){
        quad(p(l,v,.061),p(t,v,.061),p(t,v+.061,.061),p(l,v+.061,.061),ash);
      }
    }
  }
  box(70.87,114.59,ground,24.27,7.58,21.94,tin);
  const p=(x,z,d=0)=>[x,25.36-.00249*((x-92.5)**2)+d,z];
  for(const z of [7.61,21.91]){
    for(let j=0;j<14;j++){
      const x=71.5+3*j,t=x+3;
      quad([x,24.23,z],p(x,z),p(t,z),[t,24.23,z],ash);
    }
  }
  for(let j=0;j<14;j++){
    const x=71.5+3*j,t=x+3;
    for(let i=0;i<6;i++){
      const l=7.61+i*14.3/6,r=l+14.3/6;
      quad(p(x,l),p(t,l),p(t,r),p(x,r),j%4===1?0x84999d:0x788d9b);
      quad(p(x,l,.039),p(t,l,.039),p(t,l+.089,.039),p(x,l+.089,.039),tin);
      if(i%3===1)k.litQuad(p(x+.42,l+.1,.061),p(t-.42,l+.1,.061),
        p(t-.42,l+.23,.061),p(x+.42,l+.23,.061),'shop');
    }
    quad(p(x,7.55,.083),p(x+.167,7.55,.083),p(x+.167,21.99,.083),p(x,21.99,.083),ivory);
  }
  box(92.26,92.74,25.23,25.5,7.48,22.03,ash);
  hit(rect(70.87,114.59,7.58,21.94),ground,25.5);
  farBox(92.73,14.76,ground,43.7,1.86,14.36,tin);
}

async function second(){
  const kit=fittings(eastAnchor);
  cinemaWalls(kit);
  shopfront(kit);
  cinemaRoof(kit);
  await kit.write({...credit,id:eastId,name:'청주 지웰시티몰 2관',title:'Gwell City Mall II, Cheongju',
    plan:eastPlan,top:25.5,dem:eastGround,radius:81,treeRadius:19});
}
await first();
await second();
