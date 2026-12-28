// Cheongju retail centre, Biha-dong, along 2sunhwan-ro.
// OpenStreetMap contributors (ODbL), way 469010187. Metres in the east wall frame.
import {edges} from './lib/residential-shell.mjs';
import {retailShell} from './lib/retail-shell.mjs';
import {addPolyFrustum} from './lib/heritage-park-kit.mjs';

const id='cheongju-biha-outlet',x=39141,z=102232,axis=Math.atan2(7.4,146.6);
const plan=[[-45.46,-73.4],[44.66,-73.34],[44.66,73.44],[-44.86,73.35],
  [-44.87,31.5],[-33.45,31.53],[-33.48,-28.55],[-45.4,-28.65]];
const cream=0xefe6d1,buff=0xe3c798,gold=0xc49767,terracotta=0xb57945,bronze=0x806345,
  chalk=0xf1f1e9,pewter=0x878783,alloy=0xb1b9bd,slate=0x4e555d,charcoal=0x282832,
  glass=0x456580,nightBlue=0x283f54,blue=0x2f5b9e,green=0x53734a,roof=0xaba599;
const tau=2*Math.PI,floor=-7.62,terrace=16.32,balcony=17.06,cinema=26.78,top=35.3;
const rect=(l,r,f,t)=>[[l,f],[r,f],[r,t],[l,t]];
const ring=(a,d,r,n=24)=>Array.from({length:n},(_,j)=>[a+r*Math.cos(tau*j/n),d+r*Math.sin(tau*j/n)]);

// The two backlit advertising strips carry original abstract prints of a
// theatre curtain and an autumn sunset. No store or movie graphics.
function printAt(x,y){
  const left=x<128,u=(x%128+.5)/128,v=(y+.5)/96;
  let color;
  if(left){
    const fold=22*Math.cos(u*37.4)**2;
    const inner=Math.abs(u-.5)<.16+.19*v;
    color=inner?[36,49,75]:[111+2*fold,34+fold,49+fold];
    const film=Math.abs(Math.hypot((u-.5)*1.09,v-.421)-.13);
    if(film<.012||Math.abs(u-.5)<.04&&Math.abs(v-.422)<.063-(u-.5)*.68)color=[242,201,140];
    if(Math.abs(v-.83)<.064&&Math.abs(u-.5)<.21){
      const k=(u-.29)*40%3;
      color=k<.54&&Math.abs(v-.83)>.036?[85,47,40]:[219,175,122];
    }
  }else{
    color=[237,182-58*v,98-24*v];
    if(Math.hypot((u-.61)*1.08,v-.34)<.18)color=[250,223,171];
    for(let i=0;i<4;i++){
      const hill=.42+.119*i+.14*Math.sin(u*5.41+i*1.83);
      if(v>hill)color=[[178,87,68],[91,84,102],[64,102,99],[38,63,76]][i];
    }
    if(Math.abs(v-.21+.19*(u-.18)-.7*Math.abs(u-.22))<.009&&Math.abs(u-.22)<.078)color=[82,64,65];
  }
  const glow=.64+.22*Math.sin(u*Math.PI);
  return [color,color.map(j=>j*glow)];
}
function paint(a,d){
  if(d>=96&&d<192)return printAt(a,d-96);
  if(d<96||d>=288&&d<352){
    const honey=d>96,v=honey?d-288:d;
    const grout=a%16===0||v%8===0;
    const seed=(Math.floor(a/16)*7+Math.floor(v/8)*13)%11;
    const gain=seed-5-(grout?18:0)+(v%8===1?4:0);
    const wash=17+31*(v/(honey?64:96))**2+26*Math.cos(a*Math.PI/32)**6;
    const hue=honey?[210,151,88]:[236,222,192];
    return [hue.map(c=>c+gain),hue.map(c=>wash*c/255)];
  }
  // Half of the last strip goes to the turf, with a dim pool
  // of cool light below each of the six heads around the pitch.
  if(d>=352&&a>=128){
    const u=(a-127.5)/128,v=(d-351.5)/32;
    const grass=(((a*7+d*17)^(d*3+a*5))%13-6)+12*(Math.floor(u*12)%2);
    const near=Math.min(Math.abs(u-.1),Math.abs(u-.5),Math.abs(u-.9));
    const glow=Math.exp(-19*(4*near**2+Math.min(v,1-v)**2));
    const tone=28+58*glow+.37*grass;
    return [[39+grass,104+grass,69+grass],[tone*.44,tone,tone*.79]];
  }
  if(d>=352&&a>=64){
    const u=((a%32)+.5)/32,v=(d-351.5)/32;
    // Light on the sloping stone follows the actual entrances. The
    // second patch is centred nearer the projecting glass drum.
    const lamp=a<96?.09:.32;
    const pool=Math.exp(-6*((u-lamp)**2+3*(v-.5)**2));
    const fleck=(a*12+d*17+a*d*3)%9-4;
    const amber=9+56*pool+2*Math.cos(d*.43)**2;
    return [[179+fleck,166+fleck,151+fleck],[amber,amber*.803,amber*.512]];
  }
  if(d>=352){
    const t=(d-352)%16,u=a%16;
    const cut=u<1||t<1,light=t>4&&t<9&&u>2;
    return [cut?[66,79,81]:[154+t*3,168+t*3,178+t*3],
      cut?[14,14,18]:light?[173,195,223]:[78,97,121]];
  }
  const j=d-192,t=j%16,u=a%16;
  const lintel=t===0||u===0||t===14||t===15;
  if(lintel)return [[49,65,78],[9,14,18]];
  const bay=a>>4,row=j>>4,glint=31*Math.cos(tau*(a+j*.47)/97)**2;
  const tone=glint+18*(t<5?1:0)+(u>11?9:0)-12*(u===1?1:0);
  const amber=(bay*29+row*11+bay*row*7)%23<8;
  const lit=t<4?.86:t===4?.26:t>11?.33:.51;
  const level=lit*(u===1||u===8?.3:.77+.22*Math.cos(a*.21)**2);
  return [[35+tone,74+tone,102+tone],(amber?[245,183,108]:[121,185,235]).map(c=>c*level)];
}
const {b,box,beam,quad,flat,panel,face,litQuad,hit,farBox,planter,write}=retailShell({x,z,axis,paint});
const strip=(p,l,r,y,h,d,c)=>quad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
const light=(p,l,r,y,h,d,c)=>litQuad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
function ledge(p,l,r,y,h,f,t,c){
  strip(p,l,r,y,h,t,c);
  for(const a of [l,r])quad(p(a,y,t),p(a,y,f),p(a,h,f),p(a,h,t),c);
  for(const v of [y,h])quad(p(l,v,f),p(r,v,f),p(r,v,t),p(l,v,t),v===y?slate:c);
}
const tile=(p,l,r,y,h,d,k)=>panel((u,v,w)=>p(l+u*(r-l),v,w),0,1,y,h,d,k,r-l);
const plat=[];
function land(points,y){
  const c=Math.cos(axis),s=Math.sin(axis);
  plat.push({pts:points.map(([a,d])=>[+(a*c-d*s).toFixed(3),+(a*s+d*c).toFixed(3)]),slope:[y,0,0]});
}

// The site falls by almost six metres from the south corner to the road
// along the north. Fit the storefronts and the landing of each gate to it.
const grade=(a,d)=>.00505*a+.0379*d;
function showcase(p,l,r,y,h,key){
  const width=r-l,m=(l+r)*.5;
  strip(p,l,r,y-.96,h,.012,bronze);
  tile(p,l+.17,r-.17,y+.25,h-.39,.062,2);
  for(let i=0;i<=3;i++){
    const a=l+.205+i*(width-.41)/3;
    strip(p,a-.072,a+.072,y+.19,h-.22,.14,alloy);
    strip(p,a-.093,a-.072,y+.19,h-.22,.178,slate);
  }
  strip(p,l+.12,r-.12,y+2.89,y+3.07,.158,bronze);
  ledge(p,l,r,y+.051,y+.33,.05,.32,pewter);
  if(key%4===0){
    // Backlit display cases stand in front of the main glazing.
    const a=m-1.03,d=m+1.03;
    strip(p,a-.12,d+.12,y+.51,y+2.83,.247,slate);
    face([p(a,y+.64,.26),p(a,y+2.71,.26),p(d,y+2.71,.26),p(d,y+.64,.26)],key%8?128:0,96,128,96);
  }
  strip(p,l,r,h-.41,h-.22,.238,charcoal);
  light(p,l+.37,r-.37,h-.316,h-.247,.257,'trim');
}
function gateAt(p,m,y,side){
  const l=m-6.46,r=m+6.46,h=y+5.24;
  ledge(p,l,r,y-1.16,h,.02,.52,bronze);
  strip(p,l+.34,r-.34,y-.29,h-.11,.578,charcoal);
  for(let j=0;j<8;j++){
    const a=m+(j-4)*1.46,door=j>1&&j<6;
    light(p,a+.045,a+1.414,y-.21,y+3.18,.604,door?'lobby':'glass');
    light(p,a+.045,a+1.414,y+3.28,h-.64,.621,'shop');
    if(door){
      const s=a+(j%2?.14:1.32);
      strip(p,s-.071,s+.071,y+.76,y+1.84,.754,bronze);
      strip(p,a+.056,a+1.4,y+1.41,y+1.49,.654,cream);
    }
    strip(p,a-.077,a+.077,y-.51,h-.58,.687,alloy);
  }
  for(const s of [-1,1]){
    const x=m+6.06*s;
    ledge(p,x-.18,x+.18,y-.63,h,.54,.88,pewter);
    light(p,x-.07,x+.07,y+.52,h-.59,.919,'trim');
    beam(p(x,y+7.36,.57),p(x-.38*s,h+.22,4.57),.091,slate);
    beam(p(x,y+7.36,.57),p(x+1.71*s,h+.22,4.57),.062,pewter);
    strip(p,m+s*1.46-.4,m+s*1.46+.4,y+2.76,y+3.03,.698,charcoal);
    light(p,m+s*1.46-.1,m+s*1.46+.1,y+2.79,y+2.96,.736,'red');
  }
  const t=side?4.83:5.72;
  ledge(p,l-2.07,r+2.07,h-.16,h+.25,.08,t,slate);
  strip(p,l-2.07,r+2.07,h-.14,h+.13,t+.026,alloy);
  light(p,l-2,r+2,h+.029,h+.114,t+.046,side?'steel':'trim');
  for(let i=-4;i<=4;i++){
    const a=m+1.85*i;
    quad(p(a-.14,h-.184,1.02),p(a+.14,h-.184,1.02),
      p(a+.14,h-.184,t-.39),p(a-.14,h-.184,t-.39),bronze);
    for(let j=0;j<2;j++){
      const z=1.61+j*2.02;
      litQuad(p(a-.095,h-.205,z-.27),p(a+.095,h-.205,z-.27),
        p(a+.095,h-.205,z+.27),p(a-.095,h-.205,z+.27),'trim');
    }
  }
  // The inlaid directional panels are deliberately free of brand marks.
  strip(p,m-3.85,m+3.85,h+.31,h+1.67,.306,side?terracotta:nightBlue);
  for(let i=-2;i<=2;i++){
    const a=m+i*1.15;
    light(p,a-.45,a+.456,h+.58,h+1.41,.339,i===0?'lobby':'steel');
    strip(p,a-.24,a+.24,h+.69,h+1.27,.377,side?terracotta:nightBlue);
  }
}
function shutter(p,l,r,y,h){
  const m=(l+r)/2;
  strip(p,l,r,y-.7,h,.029,slate);
  for(let j=0;j<18;j++){
    const a=y+(h-y)*j/18;
    strip(p,l+.15,r-.15,a,a+.152,.112,alloy);
  }
  for(const a of [l+.06,m,r-.06])strip(p,a-.11,a+.11,y-.31,h,.21,bronze);
  light(p,l+.54,r-.54,h-.13,h+.03,.233,'steel');
}
function street(){
  hit(plan,floor,terrace);
  flat(plan,terrace,roof);
  edges(b,plan,(i,len,point)=>{
    const p=(s,y,d=0)=>point(s/len,y,d);
    const at=s=>{
      const [u,,v]=p(s,0);
      return grade(u,v);
    };
    const east=i===1,west=i===5,north=i===0,south=i===2;
    const base=at(len*.5);
    strip(p,0,len,floor,6.93,0,terracotta);
    tile(p,0,len,base-1.58,terrace,.003,0);
    ledge(p,0,len,terrace-.61,terrace+.39,-.117,.319,cream);
    strip(p,0,len,terrace-.94,terrace-.64,.138,bronze);
    // West loading recess, the southeast corner and parking portals
    // each get a different pattern of lower panels.
    if(!east){
      const height=north?4.4:west?6.08:7.77;
      tile(p,0,len,base-1.48,height,.028,3);
      if(west){
        gateAt(p,len*.5,at(len*.5),false);
        for(const m of [7.9,51.97])shutter(p,m-5.86,m+5.86,at(m),at(m)+4.6);
        for(const m of [17.76,42.37])showcase(p,m-3.37,m+3.37,at(m),height,m>30?8:4);
      }else if(i===7){
        gateAt(p,len*.53,at(len*.53),true);
        for(let j=0;j<2;j++)showcase(p,3+7*j,9.91+7*j,at(6.5+j*7),4.86,j);
        shutter(p,len-10.78,len-2.14,at(len-6.46),at(len-6.46)+5.78);
      }else if(north||south){
        const h=north?3.76:7.28;
        for(let j=0;j<7;j++){
          const r=5.19+j*(len-10.38)/6;
          const l=r-2.99;
          if(j===1||j===5){
            shutter(p,l,r+3.11,at(r),h-.17);
          }else{
            tile(p,l,r+3.11,at(r)+1.24,h-.71,.109,2);
            for(let k=0;k<4;k++)strip(p,l+1.53*k,l+.17+1.53*k,at(r)+1.14,h-.53,.203,bronze);
          }
        }
      }else if(i===3){
        gateAt(p,len*.43,at(len*.43),false);
        for(const m of [5.93,30.32,37.54])showcase(p,m-3.14,m+3.14,at(m),height,m<10?4:3);
      }
      const h=north?5.48:south?8.08:6.89;
      ledge(p,0,len,h,h+.33,0,.36,cream);
      if(len>16){
        const n=Math.floor(len/8);
        for(let j=0;j<n;j++){
          const m=(j+.5)*len/n;
          if((j+i)%4===1){
            tile(p,m-2.75,m+2.75,h+1.13,terrace-2.08,.083,2);
            for(const a of [-.93,.93])strip(p,m+a-.076,m+a+.076,h+1,terrace-1.97,.161,cream);
          }else{
            strip(p,m-1.66,m+1.66,h+2.1,h+3.3,.072,bronze);
            for(let k=0;k<4;k++)strip(p,m-1.54,m+1.54,h+2.22+k*.26,h+2.32+k*.26,.146,slate);
          }
        }
      }
    }else{
      // A central drum interrupts the street wall. The two shopping
      // galleries meet it on different levels of the pavement.
      for(const [l,r,m] of [[0,53.4,31.64],[76.52,len,103.5]]){
        gateAt(p,m,at(m),m<60);
        for(const [a,d] of [[l+.48,m-7.11],[m+7.11,r-.48]]){
          const n=Math.max(1,Math.round((d-a)/6.23));
          for(let j=0;j<n;j++){
            const u=a+(d-a)*j/n,v=a+(d-a)*(j+1)/n;
            showcase(p,u+.11,v-.11,at((u+v)*.5),at(m)+5.71,j);
          }
        }
        const h=at(m)+5.85;
        ledge(p,l,r,h,h+.48,.038,.89,cream);
        const n=Math.round((r-l)/8.27);
        for(let j=0;j<n;j++){
          const u=l+j*(r-l)/n,q=(r-l)/n;
          tile(p,u+.14,u+q-.14,h+.57,terrace-1.14,.12,j%3===1?3:2);
          ledge(p,u,u+.38,h+.43,terrace-.39,.07,.63,gold);
          if(j%3===1)continue;
          for(let k=1;k<6;k++){
            const a=u+q*k/6;
            strip(p,a-.089,a+.089,h+.48,terrace-1.1,.21,alloy);
          }
          strip(p,u+.19,u+q-.16,11.14,11.51,.25,alloy);
        }
      }
    }
  });
  farBox(5.6,0,floor,78.16,terrace-floor,146.6,buff,1);
  farBox(-39.4,-51,floor,11.9,terrace-floor,44.6,terracotta,0);
  farBox(-39.27,52.42,floor,11.28,terrace-floor,41.82,terracotta,0);
}

// Cinema floors 4 and 5 rise above the south end. A square lantern at
// the southeast corner sits across a deep shadow gap above the ochre pier.
function picture(p,l,r,y,h,d,half){
  ledge(p,l-.31,r+.31,y-.34,h+.34,d,d+.44,bronze);
  strip(p,l-.16,r+.16,y-.19,h+.19,d+.49,cream);
  face([p(l,y,d+.541),p(l,h,d+.541),p(r,h,d+.541),p(r,y,d+.541)],half*128,96,128,96);
  light(p,l+.14,r-.14,y-.249,y-.124,d+.553,'shop');
  for(let j=0;j<3;j++){
    const a=l+(j+.5)*(r-l)/3;
    beam(p(a,h+.24,d+.32),p(a,h+.93,d+1.21),.068,slate);
    strip(p,a-.67,a+.67,h+.68,h+1.04,d+1.23,slate);
    light(p,a-.56,a+.56,h+.716,h+.817,d+1.259,'trim');
  }
}
function masonry(p,l,r,y,h){
  tile(p,l,r,y,h,.033,3);
  for(const a of [5.56,10.51,15.49,20.66,25.48]){
    if(a>=h-.11||a<=y+.19)continue;
    strip(p,l,r,a-.108,a+.108,.101,cream);
    strip(p,l,r,a+.108,a+.17,.092,alloy);
  }
}
function pier(l,r,f,t,h,slot=false){
  const plan=rect(l,r,f,t);
  hit(plan,floor,h);
  flat(plan,h,cream);
  edges(b,plan,(i,len,P)=>{
    const p=(x,y,d)=>P(x/len,y,d);
    masonry(p,0,len,floor,h);
    ledge(p,-.11,len+.11,h-.24,h+.17,-.09,.18,gold);
    if(slot&&(i===1||i===2)){
      const v=len*.5;
      strip(p,v-1.19,v+1.19,6.58,18.92,.133,nightBlue);
      tile(p,v-1.01,v+1.01,6.76,18.75,.175,2);
      for(let k=0;k<6;k++){
        const a=6.84+k*2.31;
        strip(p,v-1.17,v+1.17,a,a+.14,.25,alloy);
      }
      for(const s of [-1,1]){
        const u=v+s*1.185;
        ledge(p,u-.085,u+.085,6.44,19.06,.078,.28,buff);
        light(p,u-.053,u+.053,6.64,18.93,.313,'shop');
      }
    }
  });
  farBox((l+r)*.5,(f+t)*.5,floor,r-l,h-floor,t-f,gold,0);
}
function lantern(){
  const y=27.28,f=64.72,t=74.41,l=33.83,r=43.72;
  box(l+.57,r-.57,26.13,y+.22,f+.55,t-.61,charcoal);
  const shell=rect(l,r,f,t);
  hit(shell,26.16,top);
  flat(shell,top,chalk);
  edges(b,shell,(i,len,P)=>{
    const p=(x,v,d=0)=>P(x/len,v,d);
    face([p(0,y,.03),p(0,top-.12,.03),p(len,top-.12,.03),p(len,y,.03)],0,352,64,32);
    for(let j=0;j<8;j++){
      const u=len*j/8;
      strip(p,u-.045,u+.045,y,top,.086,pewter);
    }
    for(let k=0;k<=6;k++){
      const a=y+(top-y-.19)*k/6;
      strip(p,-.08,len+.08,a,a+.19,.107,alloy);
    }
    light(p,.13,len-.13,y+.17,y+.28,.123,'steel');
    quad(p(0,y),p(0,y,-.65),p(len,y,-.65),p(len,y),charcoal);
  });
  farBox((l+r)/2,(f+t)/2,26.63,r-l,top-26.63,t-f,alloy,0);
}
function south(){
  const theatre=[[-27,-6.38],[8.3,-6.38],[8.3,14.46],[32.43,14.46],
    [32.43,58.61],[25.8,58.61],[25.8,73.36],[-24.2,73.36],
    [-24.2,61.4],[-37.4,61.4],[-37.4,48.4],[-28.5,48.4]];
  hit(theatre,terrace,cinema);
  flat(theatre,cinema,roof);
  land(theatre,cinema);
  edges(b,theatre,(i,len,P)=>{
    const p=(x,y,d=0)=>P(x/len,y,d);
    tile(p,0,len,terrace,cinema,.013,0);
    ledge(p,-.06,len+.06,cinema-.31,cinema+.41,-.37,.14,cream);
    if(i===6){
      picture(p,6.2,14.69,14.91,25.27,.46,0);
    }else if(i===3){
      picture(p,5.66,16.93,17.46,25.21,.294,1);
      picture(p,20.02,32.76,17.46,25.21,.294,0);
    }else if(len>10){
      const n=Math.floor(len/6.84);
      for(let k=0;k<n;k++){
        const u=(k+.5)*len/n;
        strip(p,u-2.07,u+2.07,18.15,21.47,.132,pewter);
        for(let j=0;j<8;j++)strip(p,u-1.88,u+1.88,18.38+j*.38,18.55+j*.38,.238,slate);
        light(p,u-1.71,u+1.71,21.62,21.74,.126,'shop');
      }
    }
    for(let j=0;j<len/7.36;j++){
      const u=Math.min(len-1.22,1.33+7.36*j);
      strip(p,u-.15,u+.15,terrace+.23,cinema-.43,.033,buff);
    }
  });
  // Three boxy rises break the rhythm of the south wall.
  pier(32.44,45.17,63.04,74.34,26.28,true);
  pier(-5.6,.14,71.32,74.21,20.82);
  pier(-45.51,-37.88,63.65,74.03,19.07);
  lantern();
  farBox(-9.35,4.04,terrace,35.3,cinema-terrace,20.84,cream,0);
  farBox(1.96,36.54,terrace,60.93,cinema-terrace,44.15,cream,0);
  farBox(.8,65.99,terrace,50,cinema-terrace,14.75,cream,0);
  // Faint expansion joints and perimeter vents on the flat theatre roof.
  for(let k=0;k<6;k++){
    const d=18.5+6.13*k;
    quad([-27,cinema+.026,d],[-27,cinema+.026,d+.094],[31,cinema+.026,d+.094],[31,cinema+.026,d],pewter);
  }
  for(const [a,d] of [[-21,4],[5,27],[1,46],[12,56],[-18,66]]){
    box(a-1.19,a+1.19,cinema,cinema+.51,d-.7,d+.7,slate);
    box(a-1.29,a+1.29,cinema+.5,cinema+.78,d-.82,d+.82,pewter);
    hit(rect(a-1.28,a+1.28,d-.8,d+.8),cinema,cinema+.78);
  }
}

// The street entrance curls around the east wall. Two fans of warm
// glazing sit below the blue curtain wall and an open ring of columns.
const drum=[43.44,-7.23],glassR=10.24;
function rotunda(){
  const [a,d]=drum,N=36;
  const point=(j,r,y)=>{
    const t=tau*j/N;
    return [a+r*Math.cos(t),y,d+r*Math.sin(t)];
  };
  const R=(r,y)=>Array.from({length:N},(_,i)=>point(i,r,y));
  const disc=(r,y,c)=>flat(R(r,y).map(([x,,z])=>[x,z]),y,c);
  function rim(j,r,s,y,h,c,lit=false){
    const args=[point(j,r,y),point(j,s,h),point(j+1,s,h),point(j+1,r,y)];
    if(lit)litQuad(...args,c);else quad(...args,c);
  }
  const grade=-.01;
  for(let j=-9;j<27;j++){
    const k=j+1;
    if(j>=-9&&j<9){
      rim(j,glassR,glassR,floor,grade+.11,terracotta);
      const opening=Math.abs(j+.5)<2;
      if(opening){
        rim(j,glassR,glassR,grade-.59,3.46,'lobby',true);
        rim(j,glassR,glassR,3.52,5.19,'glass',true);
        rim(j,glassR+.17,glassR+.17,1.17,1.27,cream);
        const u=j+(j%2===0?.91:.09);
        beam(point(u,glassR+.23,.74),point(u,glassR+.23,1.83),.053,bronze);
      }else{
        face([point(j,glassR,.03),point(j,glassR,5.23),
          point(k,glassR,5.23),point(k,glassR,.03)],((j+21)*13)%14*16,192,32,16);
      }
      // A blue glass band wraps three floors of the public stair.
      face([point(j,glassR,5.23),point(j,glassR,18.82),point(k,glassR,18.82),
        point(k,glassR,5.23)],((j+15)*7)%16*16,192,16,48);
      if(j%3===1||j%3===-1){
        rim(j,glassR+.08,glassR+.08,5.39,17.97,blue);
        rim(j,glassR+.12,glassR+.12,10.55,15.12,'steel',true);
      }
      beam(point(j,glassR+.17,grade-.65),point(j,glassR+.17,18.91),.109,alloy);
      for(const h of [3.49,5.15,7.52,10.26,12.57,14.95,17.68]){
        rim(j,glassR+.28,glassR+.28,h-.087,h+.087,alloy);
      }
      if(Math.abs(j+.5)<5){
        rim(j,glassR,14.5,5.37,5.51,glass);
        rim(j,14.5,14.5,5.48,5.87,bronze);
        rim(j,14.54,14.54,5.64,5.78,'trim',true);
        rim(j,glassR,14.51,5.86,5.85,pewter);
        beam(point(j,glassR,7.83),point(j,14.29,5.86),.058,alloy);
        rim(j,12.63,12.83,5.396,5.399,'lobby',true);
      }
    }
    if(j>=9)rim(j,glassR,glassR,terrace-.41,17.72,glass);
    rim(j,glassR,glassR,17.72,18.91,alloy);
    rim(j,glassR,11.18,18.88,19.43,buff);
    rim(j,11.18,11.18,19.43,22.23,gold);
    rim(j,11.23,11.23,20.08,20.21,cream);
    rim(j,11.23,11.23,21.81,22.03,'shop',true);
    rim(j,11.18,11.62,22.23,22.61,buff);
    rim(j,11.62,11.62,22.6,22.85,bronze);
    rim(j,6.83,11.64,22.78,22.85,alloy);
    rim(j,6.83,6.83,22.82,26.42,'glass',true);
    if(j%3===0){
      beam(point(j,9.81,22.75),point(j,10.71,26.48),.306,slate);
      beam(point(j,9.76,23.34),point(j+1,10.73,26.37),.113,alloy);
      beam(point(j,9.86,23.66),point(j-1,10.73,26.37),.123,alloy);
    }
    rim(j,6.76,12.94,26.21,26.53,slate);
    rim(j,12.94,12.94,26.51,27.1,alloy);
    rim(j,12.98,12.98,26.73,26.84,'steel',true);
    rim(j,7.2,12.95,27.26,27.1,pewter);
    rim(j,7.2,7.2,26.22,27.26,alloy);
  }
  // One half of the round skylight is a cobalt shade, the other
  // half is ribbed glass above three tubular cross members.
  disc(7.21,26.43,nightBlue);
  for(let i=-9;i<9;i++){
    b.pushTri(0,[a,27.14,d],point(i+1,7.18,26.99),point(i,7.18,26.99),blue);
  }
  for(const f of [-3,-1.5,0,1.5,3]){
    const x=a-6.62*Math.cos(tau*f/N);
    beam([x,27.41,d-6.62*Math.sin(tau*f/N)],[a,27.41,d-6.62*Math.sin(tau*f/N)],.14,alloy);
  }
  beam([a,27.5,d-7.23],[a,27.5,d+7.23],.162,alloy);
  hit(ring(a,d,glassR,N),floor,22.83);
  hit(ring(a,d,6.83,N),22.83,27.29);
  farBox(a,d,floor,20.42,22.82-floor,20.42,glass,1);
  farBox(a,d,22.82,14.3,3.63,14.3,nightBlue,0);
  farBox(a,d,26.45,24.48,.86,24.48,alloy,0);
}

// Two 40 m by 20 m futsal pitches share a divider on the north roof.
// A little over a metre beyond the goal line is left for the net.
const turf=terrace+.14,mid=15.2,pitches=[-56.8,-33.9],post=0x355356;
function court(d){
  const left=mid-20,right=mid+20;
  const pad=rect(mid-22.98,mid+22.98,d-11.4,d+11.4);
  const y=turf+.018,mark=(a,z)=>[a,y,z];
  land(pad,turf);
  face([[mid-22.98,turf,d+11.4],[mid-22.98,turf,d-11.4],
    [mid+22.98,turf,d-11.4],[mid+22.98,turf,d+11.4]],128,352,128,32);
  function line(x,z,u,v){
    const w=.045/Math.hypot(x-u,z-v),a=w*(z-v),b=w*(u-x);
    litQuad(mark(x+a,z+b),mark(x-a,z-b),mark(u-a,v-b),mark(u+a,v+b),'glass');
  }
  function arc(x,z,r,angle,span,n){
    for(let j=0;j<n;j++){
      const t=angle+span*j/n,s=angle+span*(j+1)/n;
      line(x+r*Math.cos(t),z+r*Math.sin(t),x+r*Math.cos(s),z+r*Math.sin(s));
    }
  }
  function spot(x,z){
    litQuad(mark(x-.09,z-.09),mark(x-.09,z+.09),mark(x+.09,z+.09),mark(x+.09,z-.09),'glass');
  }
  arc(mid,d,3,0,tau,32);
  spot(mid,d);
  for(const x of [left,mid,right])line(x,d-10,x,d+10);
  for(const s of [-1,1]){
    const g=mid+s*20,h=g-s*6;
    line(left,d+10*s,right,d+10*s);
    line(h,d-1.5,h,d+1.5);
    spot(h,d);
    spot(g-10*s,d);
    for(const k of [-1,1]){
      // Each quarter circle begins at the point on the goal line
      // and ends six metres infield, perpendicular to the goal.
      arc(g,d+1.5*k,6,k*tau/4,s*k*tau/4,14);
      arc(g,d+10*k,.25,-k*tau/4,-s*k*tau/4,5);
    }
    goal(g,d,s);
  }
}
function goal(x,d,s){
  const y=turf,z=d-1.54,t=d+1.54;
  const p=(k,h,r=0)=>[x+r*s,y+h,k];
  for(const a of [z,t]){
    beam(p(a,0),p(a,2.05),.062,chalk);
    // Reflected light on the face of the white goal frame.
    litQuad(p(a-.036,0,-.066),p(a+.036,0,-.066),
      p(a+.036,2.08,-.066),p(a-.036,2.08,-.066),'glass');
    beam(p(a,2.05),p(a,2.05,.83),.047,alloy);
    beam(p(a,2.05,.83),p(a,.035,1.24),.047,alloy);
    beam(p(a,.037),p(a,.037,1.24),.047,alloy);
    for(let j=0;j<5;j++){
      const u=.23+j*.388;
      quad(p(a,u),p(a,u+.024),p(a,u+.024,1.24-u*.2),p(a,u,1.24-u*.2),chalk);
    }
  }
  beam(p(z,2.05),p(t,2.05),.062,chalk);
  litQuad(p(z,2.014,-.066),p(z,2.086,-.066),p(t,2.086,-.066),p(t,2.014,-.066),'glass');
  beam(p(z,2.05,.83),p(t,2.05,.83),.049,alloy);
  beam(p(z,.035,1.24),p(t,.035,1.24),.04,pewter);
  for(let j=1;j<15;j++){
    const a=z+(t-z)*j/15;
    litQuad(p(a,0,1.24),p(a+.018,0,1.24),p(a+.018,2.05,.83),p(a,2.05,.83),'steel');
    quad(p(a,2.05,.83),p(a+.018,2.05,.83),p(a+.018,2.05),p(a,2.05),chalk);
  }
  for(let j=1;j<=9;j++){
    const u=j*.205;
    litQuad(p(z,u,1.24-.2*u),p(z,u+.021,1.24-.2*u),p(t,u+.021,1.24-.2*u),p(t,u,1.24-.2*u),'steel');
  }
  hit(rect(Math.min(x,x+s*1.24)-.048,Math.max(x,x+s*1.24)+.048,z-.047,t+.047),turf,turf+2.09);
}
// Fence runs on both sides of the four access gates. Thin wire ribbons
// avoid making the enclosure read like a wall from above.
function fence(l,r,f,t){
  const n=Math.hypot(r-l,t-f),dx=(r-l)/n,dz=(t-f)/n;
  const p=(q,h)=>[l+q*dx,turf+h,f+q*dz];
  const count=Math.ceil(n/5.84);
  for(let j=0;j<=count;j++){
    const a=j*n/count;
    beam(p(a,-.11),p(a,5.02),.081,post);
  }
  for(const h of [.08,1.11,4.96])beam(p(0,h),p(n,h),.054,post);
  for(let j=1;j<8;j++){
    const h=.62*j;
    quad(p(0,h),p(n,h),p(n,h+.021),p(0,h+.021),pewter);
  }
  const wires=Math.ceil(n/.67);
  for(let j=1;j<wires;j++){
    const a=j*n/wires;
    quad(p(a,.14),p(a+.019,.14),p(a+.019,4.93),p(a,4.93),pewter);
  }
  quad(p(0,-.15),p(n,-.15),p(n,.09),p(0,.09),post);
  hit(rect(l-.082,r+.082,f-.082,t+.082),terrace,turf+5.03);
}
function floods(a,d,signs){
  const y=turf+6.06;
  beam([a,turf-.1,d],[a,y,d],.134,slate);
  beam([a-1.24,y,d],[a+1.24,y,d],.086,slate);
  for(const s of signs){
    const p=(x,h,r)=>[a+x,y+h,d+s*r];
    quad(p(-1.16,.39,.14),p(1.16,.39,.14),p(1.16,-.36,.41),p(-1.16,-.36,.41),charcoal);
    for(let j=0;j<4;j++){
      const x=-1.08+.55*j;
      litQuad(p(x,.30,.215),p(x+.456,.30,.215),p(x+.456,-.28,.419),p(x,-.28,.419),'trim');
    }
  }
}
function fields(){
  for(const d of pitches){
    court(d);
    for(const [u,v] of [[-11.45,-9.38],[-7,7],[9.38,11.45]])fence(mid-23,mid-23,d+u,d+v);
    for(const s of [-1,1]){
      const t=d+8.19*s;
      light((x,y,h)=>[mid-23-h,y,t+x],-1.23,1.23,turf+2.57,turf+2.72,.13,'steel');
      beam([mid-23,turf+2.64,t-1.19],[mid-23,turf+2.64,t+1.19],.101,slate);
    }
  }
  fence(mid+23,mid+23,-68.25,-22.45);
  for(const [d,s] of [[-68.25,[1]],[-45.35,[-1,1]],[-22.45,[-1]]]){
    fence(mid-23,mid+23,d,d);
    for(const a of [mid-18.4,mid,mid+18.4])floods(a,d,s);
  }
  farBox(mid,-45.35,terrace,46,.22,45.8,0x396f4b);
}

// Each of the six condensers has two fan wells, blades under a guard,
// side louvers, a junction box and a run of insulated pipes.
function services(){
  const y=terrace;
  function fan(a,d){
    const h=y+2.12;
    addPolyFrustum(b,{cx:a,cz:d,y0:h-.14,y1:h,r0:1.28,r1:1.17,sides:16,hex:pewter});
    flat(ring(a,d,1.03,16),h+.022,charcoal);
    const p=(t,r)=>[a+r*Math.cos(t),h+.043,d+r*Math.sin(t)];
    for(let k=0;k<6;k++){
      const t=tau*k/6;
      quad(p(t,.12),p(t+.43,.94),p(t+.96,.79),p(t+.56,.16),alloy);
    }
    for(let i=-4;i<=4;i++){
      const z=i*.22,r=Math.sqrt(1.07-z*z);
      quad([a-r,h+.09,d+z],[a+r,h+.09,d+z],[a+r,h+.09,d+z+.025],[a-r,h+.09,d+z+.025],slate);
    }
    flat(ring(a,d,.19,8),h+.125,cream);
  }
  for(const a of [-27.65,-16.91]){
    for(const d of [-55.8,-48.92,-42.04]){
      box(a-3.77,a+3.77,y,y+.29,d-2.31,d+2.31,pewter);
      box(a-3.52,a+3.52,y+.25,y+1.99,d-2.04,d+2.04,alloy);
      for(const s of [-1,1]){
        fan(a+s*1.71,d);
        const p=(u,v,r)=>[a+u,v,d+s*r];
        strip(p,-3.26,3.26,y+.49,y+1.67,2.07,slate);
        for(let j=0;j<7;j++)strip(p,-3.26,3.26,y+.51+j*.157,y+.57+j*.157,2.11,pewter);
      }
      box(a+3.52,a+3.94,y+.36,y+1.81,d-.64,d+.64,buff);
      hit(rect(a-3.72,a+3.94,d-2.22,d+2.22),y,y+2.25);
    }
    for(const h of [.51,.99]){
      beam([a+4.23,y+h,-58.33],[a+4.23,y+h,-39.66],.16,pewter);
      for(const d of [-55.8,-48.92,-42.04])beam([a+3.9,y+h,d],[a+4.24,y+h,d],.128,pewter);
    }
    farBox(a,-48.92,y,7.42,2,18.07,alloy);
  }
  for(let i=0;i<3;i++){
    const a=-41.17+i*11.32,d=-67.56;
    box(a-3.63,a+3.63,y,y+2.96,d-2.59,d+2.59,cream);
    box(a-3.8,a+3.8,y+2.96,y+3.21,d-2.82,d+2.82,alloy);
    const p=(u,v,w)=>[a+u,v,d+w];
    strip(p,-3.36,3.36,y+.39,y+2.59,2.64,slate);
    for(let j=0;j<9;j++)strip(p,-3.36,3.36,y+.61+j*.21,y+.72+j*.21,2.68,pewter);
    hit(rect(a-3.72,a+3.72,d-2.74,d+2.74),y,y+3.21);
  }
}

// The mall skylight fills the inside corner between the drum and the two
// cinema volumes. Shallow pitched glazing is lower than the poster wall.
function arcade(){
  const l=9.34,r=30.16,f=-4.73,t=13.53,y=terrace+.96;
  const roof=(x,z,h=0)=>[x,y+.159*Math.min(x-l,r-x)+h,z];
  const border=rect(l,r,f,t);
  hit(border,terrace,y+1.67);
  edges(b,border,(i,n,p)=>{
    quad(p(0,terrace),p(0,y),p(1,y),p(1,terrace),buff);
    if(i%2===0)b.pushTri(0,p(0,y),p(.5,y+.159*(r-l)/2),p(1,y),pewter);
    beam(p(0,y),p(1,y),.16,cream);
  });
  for(let i=0;i<=8;i++){
    const x=l+(r-l)*i/8;
    beam(roof(x,f,.084),roof(x,t,.084),i%4?.083:.186,alloy);
    if(i===8)break;
    const u=x+(r-l)/8;
    for(let j=0;j<5;j++){
      const a=f+(t-f)*j/5,d=a+(t-f)/5;
      litQuad(roof(x,d),roof(x,a),roof(u,a),roof(u,d),i%4===0?'shop':'steel');
      beam(roof(x,a,.071),roof(u,a,.071),.097,cream);
      if(j===4)beam(roof(x,d,.071),roof(u,d,.071),.097,cream);
    }
  }
  // Planted strip seen from the east, leaving a full passage between
  // the cinema side wall and the parapet.
  for(let j=0;j<4;j++){
    const d=10.63+10.91*j;
    planter(38.27,d,terrace,4.14,9.66,2);
    hit(rect(38.27,42.41,d,d+9.66),terrace,terrace+.78);
    for(const z of [d+1.45,d+8.21]){
      box(37.33,38.23,terrace,terrace+.46,z-1.27,z+1.27,bronze);
      for(let k=0;k<4;k++){
        const x=37.35+k*.223;
        box(x,x+.178,terrace+.45,terrace+.51,z-1.27,z+1.27,gold);
      }
      light((u,h,w)=>[37.34-w,h,u],z-1.14,z+1.14,terrace+.22,terrace+.29,.033,'trim');
      hit(rect(37.33,38.23,z-1.27,z+1.27),terrace,terrace+.51);
    }
  }
  for(const z of [5.4,15.1,24.7,34.3,43.9,53.5,63.1]){
    beam([43.55,terrace,z],[43.55,terrace+1.31,z],.092,slate);
  }
  for(const h of [.34,.65,.96,1.27])beam([43.55,terrace+h,5.4],[43.55,terrace+h,63.1],.063,slate);
  hit(rect(43.46,43.64,5.4,63.1),terrace,terrace+1.32);
  farBox((l+r)/2,(f+t)/2,terrace,r-l,2.06,t-f,glass);
}

// The paved strips follow the same inclined plane as their walking surfaces.
// Convert the gradient into east and south directions for the game.
const rise=.1062,sx=.005285,sz=.037477;
const pathAt=(x,z,h=0)=>[x,rise+sx*x+sz*z+h,z];
function stone(l,r,f,t,h,c){
  quad(pathAt(l,t,h),pathAt(l,f,h),pathAt(r,f,h),pathAt(r,t,h),c);
}
function walk(l,r,f,t,guide,doors){
  const c=Math.cos(axis),s=Math.sin(axis);
  land(rect(l,r,f,t),rise);
  plat.at(-1).slope=[rise,sx*s+sz*c,0,sx*c-sz*s,0];
  const near=l>0?l:r,far=l>0?r:l;
  let prev=f;
  for(const [z,half,offset] of doors){
    if(prev<z-half)stone(l,r,prev,z-half,0,0xb6a898);
    face([pathAt(near,z+half),pathAt(near,z-half),pathAt(far,z-half),pathAt(far,z+half)],
      offset,352,32,32);
    prev=z+half;
  }
  if(prev<t)stone(l,r,prev,t,0,0xb6a898);
  for(const [a,d] of [[l,l+.33],[r-.33,r]]){
    stone(a,d,f,t,.008,cream);
    const x=a===l?l:r;
    quad(pathAt(x,f),pathAt(x,t),pathAt(x,t,-.27),pathAt(x,f,-.27),pewter);
  }
  for(const z of [f,t])quad(pathAt(l,z),pathAt(r,z),pathAt(r,z,-.27),pathAt(l,z,-.27),pewter);
  const n=Math.ceil((r-l)/3.2);
  for(let j=1;j<n;j++){
    const x=l+j*(r-l)/n;
    stone(x-.019,x+.019,f,t,.011,pewter);
  }
  for(let z=f+1.26;z<t-.16;z+=2.61)stone(l,r,z,z+.052,.015,0x947963);
  for(let j=0;j<3;j++)stone(guide-.21+j*.16,guide-.11+j*.16,f+.13,t-.13,.027,0xd6ad4a);
}
function arrow(a,z,sign){
  const p=(u,v)=>pathAt(a+sign*u,z+v,.04);
  for(const k of [-1,1]){
    quad(p(.15,0),p(-.46,k*.51),p(-.22,k*.51),p(.41,0),cream);
  }
}
function warning(z,near,far){
  const l=Math.min(near,far),r=Math.max(near,far);
  for(let j=-1;j<2;j++){
    const d=z+.17*j;
    stone(l,r,d-.053,d+.053,.034,0xd6ad4a);
  }
  for(const a of [near,far])for(let j=-2;j<=2;j++){
    const x=a+j*.108;
    for(let k=-2;k<=2;k++)stone(x-.038,x+.038,z+.11*k-.038,z+.11*k+.038,.046,gold);
  }
  for(let i=0;i<3;i++)arrow(l+(i+.5)*(r-l)/3,z+1.28,near<far?-1:1);
}
function marker(a,d){
  const y=pathAt(a,d)[1];
  box(a-.157,a+.157,y-.13,y+.77,d-.157,d+.157,slate);
  box(a-.17,a+.17,y+.76,y+.84,d-.17,d+.17,alloy);
  for(const s of [-1,1]){
    light((u,v,w)=>[a+w*s,v,d+u],-.12,.12,y+.56,y+.69,.18,'trim');
    light((u,v,w)=>[a+u,v,d+w*s],-.12,.12,y+.56,y+.69,.18,'trim');
  }
  hit(rect(a-.16,a+.16,d-.16,d+.16),y-.18,y+.84);
}
// A separate white roof lines the east approach, clear of the circular
// stair and the door canopy. The columns stand to either side of the guide.
function shelter(){
  const l=55.86,r=65.41,f=14.28,t=38.86,h=7.11;
  box(l,r,h-.33,h,f,t,chalk);
  hit(rect(l,r,f,t),h-.33,h);
  for(const a of [l+.61,r-.61]){
    beam([a,h-.34,f],[a,h-.34,t],.12,pewter);
    for(const d of [f+.81,f+8.11,t-6.88,t-.81]){
      const y=pathAt(a,d)[1];
      box(a-.23,a+.23,y-.15,h-.29,d-.23,d+.23,pewter);
      box(a-.41,a+.41,y-.18,y+.47,d-.41,d+.41,slate);
      for(const s of [-1,1])beam([a,h-1.39,d],[a+.09,h-.41,d+s*.74],.098,slate);
      hit(rect(a-.35,a+.35,d-.35,d+.35),y-.21,h);
    }
    for(let j=0;j<6;j++){
      const z=f+1.07+4.17*j;
      litQuad([a+.29,h-.37,z],[a+.29,h-.37,z+1.05],[a+.49,h-.37,z+1.05],[a+.49,h-.37,z],'trim');
    }
  }
  for(let j=0;j<12;j++){
    const d=f+1.04+2.05*j;
    box(l+.09,r-.09,h,h+.08,d-.06,d+.06,alloy);
    box(l+.18,r-.18,h-.47,h-.31,d-.11,d+.11,alloy);
    for(const a of [l+2.53,r-2.53]){
      quad([a-.53,h+.022,d+.16],[a+.53,h+.022,d+.16],[a+.53,h+.022,d+.79],[a-.53,h+.022,d+.79],glass);
      litQuad([a-.48,h-.357,d+.18],[a+.48,h-.357,d+.18],[a+.48,h-.357,d+.77],[a-.48,h-.357,d+.77],'lobby');
    }
  }
  farBox((l+r)/2,(f+t)/2,h-.48,r-l,.54,t-f,chalk);
}
function square(){
  walk(44.59,67.8,-71.87,72.13,60.08,[[-41.7,16,64],[-7.23,17,96],[30.16,18,64]]);
  walk(-59.91,-44.81,-66.55,67.98,-52.9,[[-52.35,14,64],[55.36,12.5,64]]);
  walk(-44.81,-33.36,-28.47,31.36,-41.35,[[1.47,14.7,64]]);
  for(const [d,a] of [[-41.7,45.9],[-7.23,54.63],[30.16,45.9]])warning(d,a,60.08);
  for(const [d,a] of [[-52.35,-46.63],[1.47,-34.7],[55.36,-46.06]])warning(d,a,-52.9);
  for(const a of [-58.92,66.9]){
    const ds=a<0?[-52.35,1.47,55.36]:[-41.7,-7.23,30.16];
    for(const d of ds)for(const i of [-2,-1,1,2])marker(a,d+2.7*i);
  }
  shelter();
}

// Long planters separate the paved way and the pull-up lane. The trunks
// and lamps sit on the raised beds, rather than in the walking channel.
function garden(a,d,s,i){
  const y=pathAt(a,d)[1],x=a+s*.35;
  const h=y+.57;
  const leaf=[0x4e6d46,0x799048,0x668149,0x849053];
  const wood=0x614c34;
  box(a-1.53,a+1.53,y-.29,h,d-4.21,d+4.21,pewter);
  box(a-1.61,a+1.61,h-.08,h+.099,d-4.29,d+4.29,buff);
  box(a-1.39,a+1.39,h+.08,h+.23,d-4.06,d+4.06,green);
  hit(rect(a-1.61,a+1.61,d-4.29,d+4.29),y-.35,h+.24);
  const p=(u,v,w)=>[a-s*w,v,d+u];
  strip(p,-4,4,h-.29,h-.18,1.564,bronze);
  light(p,-3.92,3.92,h-.27,h-.22,1.585,'trim');
  // Slatted coping on the inward side allows a short rest.
  for(let j=0;j<3;j++){
    const u=a-s*(1.29+.146*j);
    box(u-.061,u+.061,h+.11,h+.187,d+.86,d+3.69,gold);
  }
  const t=d+1.63,r=1.44+(i%3)*.21;
  beam([x,h,t],[x,h+3.61,t],.176,wood);
  for(let k=0;k<3;k++){
    const u=k*tau/3+i*.68;
    beam([x,h+2,t],[x+.92*Math.cos(u),h+3.52,t+.92*Math.sin(u)],.068,wood);
  }
  for(const [lo,hi,r0,r1,k] of [[2.62,3.81,.54,1,0],[3.81,4.91,1,.83,1],[4.91,5.76,.83,.21,2]]){
    addPolyFrustum(b,{cx:x,cz:t,y0:h+lo,y1:h+hi,r0:r*r0,r1:r*r1,sides:7,
      hex:leaf[(i+k)%4],altHex:leaf[(i+k+1)%4],capTop:k===2,capBot:k===0});
  }
  for(let j=0;j<3;j++){
    const z=d-3.22+j*.94;
    addPolyFrustum(b,{cx:a-s*.4,cz:z,y0:h+.21,y1:h+.88+(j%2)*.22,r0:.83,r1:.48,sides:6,
      hex:j===1?0x9a573a:leaf[(i+j)%4],altHex:j===1?0x904d43:leaf[(i+j+1)%4]});
  }
  const q=(u,v,w)=>[a-s*w,h+v,d-3.14+u];
  beam(q(0,0,-.65),q(0,4.65,-.65),.122,slate);
  beam(q(0,3.84,-.65),q(0,4.65,.96),.085,slate);
  beam(q(0,4.66,-.71),q(0,4.66,1.74),.102,pewter);
  for(const [v,c] of [[4.75,slate],[4.59,'trim']]){
    const points=[q(-.23,v,.91),q(.23,v,.91),q(.23,v,2.02),q(-.23,v,2.02)];
    if(typeof c==='string')litQuad(...points,c);
    else quad(...points,c);
  }
  strip(q,-.23,.23,4.575,4.748,2.03,pewter);
  light(q,-.19,.19,4.603,4.684,2.057,'trim');
}
function gardenWalk(){
  for(const [i,d] of [-60,-26.6,5.42,47.39,62.5].entries())garden(64.37,d,1,i);
  for(const [i,d] of [-37,-17.66,17.3,38.27].entries())garden(-56.77,d,-1,i+2);
}

street();
south();
rotunda();
fields();
services();
arcade();
square();
gardenWalk();
await write({id,x,z,top,plan,radius:102,treeRadius:23,plat,dem:56.19,gu:'충북 청주시',
  assetName:'Retail centre in Biha-dong, Cheongju (청주 비하동 복합쇼핑몰)',
  name:'롯데아울렛 청주점',title:'Lotte Outlet Cheongju',
  notes:'Original exterior by scripts/gen-cheongju-biha-outlet.mjs. Footprint by OpenStreetMap contributors (ODbL), way 469010187. Height, facade details, roof equipment and lighting estimated. See audit/regional-landmarks/cheongju-biha-outlet.md.'});
