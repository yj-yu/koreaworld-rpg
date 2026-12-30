// Starfield Anseong. Local +z faces the fountain, +x the parking annex.
// OpenStreetMap contributors (ODbL) 817325682, 1416115293 and 975026514.
import {edges} from './lib/residential-shell.mjs';
import {addPolyFrustum} from './lib/heritage-park-kit.mjs';
import {retailShell,shopCladding} from './lib/retail-shell.mjs';

const id='anseong-gongdo-mall',x=14918,z=63457,axis=Math.atan2(108.4,112.3);
const main=[
  [126.28,-122.31],[125.90,-80.94],[136.58,-80.83],[135.25,-25.76],[149.25,-25.65],
  [149.73,3.07],[174.88,5.07],[176.26,82.96],[104.08,77.44],[105.59,64.17],
  [-50.50,64.17],[-50.64,88.36],[-54.38,91.97],[-119.49,90.46],[-122.98,87.71],
  [-124.85,29.48],[-121.02,25.09],[-120.67,-14.72],[-130.50,-14.82],[-130.11,-57.18],
  [-126.01,-57.11],[-125.59,-108.66],[-100.55,-125.19],
];
const garage=[
  [149.25,-26.58],[149.25,-25.65],[149.73,3.07],[174.88,5.07],[176.26,82.96],
  [296.62,84.14],[303.15,80.28],[307.52,74.17],[307.33,68.66],[304.1,63.37],
  [299.91,58.46],[278.85,40.56],[190.38,-33.75],[158.73,-34.37],[158.49,-27.91],
];
const pool=[
  [16.43,98.95],[13.39,98.58],[10.65,97.22],[8.49,95.02],[7.19,92.26],
  [6.87,89.22],[7.59,86.25],[9.16,83.77],[11.44,81.92],[14.20,80.91],
  [17.14,80.83],[19.96,81.69],[22.35,83.40],[24.08,85.79],[24.96,88.60],
  [24.91,91.53],[23.92,94.29],[22.00,96.68],[19.41,98.29],
];
const steel=0x8e9fa1,charcoal=0x37474d,dark=0x202f38,pearl=0xf1eadc;
const ochre=0x896044,bronze=0xb48b5f,tile=0xb6ad9e,slate=0x717e87;
const teal=0x477576,glass=0x80a6a4,white=0xe6efed,straw=0xd0b883;
function paint(x,y){
  if(y<96){
    // The south and west walls catch pools of light from below.
    const r=y/96,u=Math.PI*x/16;
    const joint=x%16===0||y%9===0;
    const variation=((x>>4)*17+Math.floor(y/9)*13)%11-6+(joint?-9:0);
    const value=34+105*r*r+45*r*(1-Math.cos(u))*.5;
    return [[210,207,197].map(c=>c+variation),[value,value*.91,value*.746]];
  }
  if(y>=288&&y<352&&x>=128){
    // Soft reflected light in the pond, broken up by shallow ripples.
    const v=(y-319.5)/31,u=(x-191.5)/63;
    const wave=.03*Math.sin(x*.29+y*1.67)+.013*Math.cos(x*.56-y*2.32);
    const rx=u+wave+.056*Math.cos(12*v+u*.47);
    const shore=Math.max(0,1-u*u-v*v);
    const bay=3.8*rx,post=Math.abs(bay-Math.round(bay));
    const lintel=Math.abs(Math.sin(6.48*v+wave));
    const glow=shore**.84*(.51+.48*Math.cos(v*41+rx)+.56*Math.sin(v*75+rx*8)**2);
    const warmth=post<.088||lintel<.15 ? .21 : .76-.26*Math.sin(bay*2);
    const light=Math.max(0,Math.min(1,glow*warmth));
    const sun=27*light+9*wave*shore;
    return [[36+sun,64+sun,77+sun],[203*light,154*light,91*light]];
  }
  if(y<192||y>=288&&y<352)return shopCladding(x,y);
  if(y<288){
    const u=x%8,v=(y-192)%32,i=Math.floor((y-192)/32),j=x>>3;
    const frame=!(x%16)||v===0,r=(y-192)/96;
    const highlight=v===4||i===1&&v>20&&v<24;
    const lamp=(j*3+i*7)%15;
    const panel=lane=>lane+(2-i)*8+(u<2?-11:0)+((i+1)*j*17)%21-11;
    const reflection=x<143 ? 1 : .64;
    const light=reflection*(highlight ? 1 : v>25 ? .36 : .49+.27*r+.17*(lamp<7));
    const tint=lamp<14?[255,194,109]:[203,222,233];
    return [frame?[46,65,69]:[93,144,150].map(panel),frame?[3,7,9]:tint.map(q=>q*light)];
  }
  // Brick for the north observation tower and two original print panels.
  if(x<128){
    const seam=y%2===0||(x+3*Math.floor(y/2))%6===0;
    const v=(Math.floor(x/6)*17+(y>>1)*11)%13+(seam?-16:0);
    const t=Math.cos(Math.PI*x/64);
    const light=24+26*(.55+.45*t)+3*Math.sin(y*.77);
    return [[158+v,133+v,105+v],[light,light*.75,light*.49]];
  }
  const u=(x%64-32)/31,v=(y-368)/14;
  const ink=x<192 ? [88,120,91] : [182,58,49];
  const rgb=ink.map(q=>q-34*v+7*Math.sin(u*5.31+v));
  return [rgb,rgb.map(q=>q*.82)];
}
const kit=retailShell({x,z,axis,paint,trim:[246,208,149]});
const {b,beam,box,quad,hit,flat,face,panel,block,gate,farBox,lamp,litQuad,write}=kit;
const roof=23.45;
const rect=(a,d,w,l)=>[[a-w/2,d-l/2],[a+w/2,d-l/2],[a+w/2,d+l/2],[a-w/2,d+l/2]];
const post=(a,d,y,h,r,hex,n=8)=>addPolyFrustum(b,{cx:a,cz:d,y0:y,y1:h,r0:r,r1:r,sides:n,hex});

function building(){
  hit(main,-7,roof);
  flat(main,roof,slate);
  edges(b,main,(i,L,p,band)=>{
    const fins=i>=10&&i<=14,sports=i===6||i===7;
    const floor=i<=2||i>=17 ? .6 : -.44;
    panel(p,0,1,-7,roof,0,0,L);
    if(fins||sports)panel(p,0,1,floor-.76,roof-.32,.04,1,L);
    else panel(p,0,1,floor-.76,6.71,.04,1,L);
    band(0,1,roof-.46,roof,.16,pearl);
    if(fins||sports||i===9)return;
    if(i===19||i===2)gate(p,band,L,.59,floor,.079);
    const n=Math.max(1,Math.round(L/4.9));
    for(let j=0;j<n;j++){
      const u=j/n,v=(j+1)/n,dist=.12+.15*(j%3);
      band(u,v,6.79,22.71,dist,[tile,pearl,0xc3bdae,0xd5d9d6][(j+2*i)%4]);
      if(i===22||i===2)lamp(band,u,v,6.72,6.88,dist+.048,j%3===1 ? 'shop' : 'lobby');
      if(j%7===1){
        face([p(u,9.77,.47),p(u,17.59,.47),p(v,17.59,.47),p(v,9.77,.47)],0,288,48,64);
        for(let k=0;k<7;k++)band(u,v,10.25+k*1.06,10.42+k*1.06,.51,steel);
      }
    }
  });
  farBox(0,-29,-7,250,roof+7,185,tile);
  farBox(-86.62,76.8,-7,70.8,roof+7,25.62,steel,2);
  farBox(140.7,41.38,-7,70.21,roof+7,75,glass,2);
  farBox(134.6,-39.2,-7,16.9,roof+7,81.7,tile);
}

// The retail street is three floors high. The glazed vestibule projects
// in front of the shops and rises one storey above their roof line.
function south(){
  const y=-.37,lo=6.56,high=28.68;
  const left=3.18,right=28.65,front=69.23;
  const vestibule=[[left,63.85],[right,63.85],[right,front],[left,front]];
  hit(vestibule,-7,high);
  flat(vestibule,high,white);
  const at=(u,h,d=0)=>[left+(right-left)*u,h,front+d];
  for(let j=0;j<9;j++){
    const l=j/9,r=l+1/9;
    face([at(l,y-.15),at(l,high),at(r,high),at(r,y-.15)],16*j,192,16,96);
    beam(at(l,y,.128),at(l,high,.128),.176,steel);
    for(let k=0;k<3;k++){
      const h=4.98+7.05*k;
      beam(at(l,h,.094),at(r,h,.094),.19,rimColour(k));
    }
  }
  function rimColour(k){return k===0 ? dark : pearl;}
  for(const u of [0,1]){
    face([at(u,-.71,-5.29),at(u,high,-5.29),at(u,high),at(u,-.71)],0,192,32,96);
    beam(at(u,y,.13),at(u,high,.13),.26,white);
    beam(at(u,high-.1,-5.18),at(u,high-.1),.36,white);
  }
  beam(at(0,high-.21,.15),at(1,high-.21,.15),.49,white);
  for(let j=0;j<14;j++){
    const l=.116+j*.055,r=l+.054;
    const tint=(j<2||j>11)?'glass':j%4<2?'trim':'lobby';
    litQuad(at(l,y,.32),at(l,3.84,.32),at(r,3.84,.32),at(r,y,.32),tint);
    beam(at(l,y,.38),at(l,3.94,.38),.084,charcoal);
    const u=j%2?l+.008:r-.008;
    beam(at(u,.72,.39),at(u,1.49,.39),.046,bronze);
  }
  for(const u of [.112,.886])beam(at(u,y,.36),at(u,4.19,.36),.21,steel);
  for(const h of [3.88,4.31])beam(at(.1,h,.38),at(.9,h,.38),.148,steel);
  quad(at(.095,4.37),at(.905,4.37),at(.905,4.37,2.87),at(.095,4.37,2.87),glass);
  for(let j=0;j<8;j++){
    const u=.098+.1146*j;
    beam(at(u,4.35,2.83),at(u,6.23,.08),.071,steel);
    beam(at(u,4.33,.22),at(u,4.33,2.84),.13,steel);
  }
  beam(at(.09,4.4,2.87),at(.91,4.4,2.87),.24,white);
  litQuad(at(.091,4.21,2.54),at(.091,4.21,2.81),at(.91,4.21,2.81),at(.91,4.21,2.54));
  for(const [l,r] of [[-10.66,left],[right,42.11]]){
    const p=(u,h,d=0)=>[u,h,64.49+d];
    face([p(l,y),p(l,roof),p(r,roof),p(r,y)],128,192,96,96);
    for(let i=0;i<17;i++){
      const u=l+(r-l)*i/17;
      beam(p(u,lo,.43),p(u,22.53,.43),.19,steel);
      quad(p(u,lo),p(u,22.53),p(u,22.53,.43),p(u,lo,.43),teal);
    }
  }
  for(const [a,k] of [[-20,0],[51.48,1]]){
    const p=(v,h,g=0)=>[a+v,h,65.48+g];
    const path=rect(a,64.6,18.65,1.77);
    block(path,lo,24.15,tile,0);
    flat(path,lo,steel,false);
    for(const u of [-7.24,7.24])beam(p(u,7.14,.11),p(u,23.29,.11),.34,charcoal);
    for(const h of [7.14,23.29])beam(p(-7.24,h,.11),p(7.24,h,.11),.34,charcoal);
    face([p(-6.98,7.4,.17),p(-6.98,23.02,.17),p(6.98,23.02,.17),p(6.98,7.4,.17)],132+k*64,354,56,28);
    // Original raised disks and waves replace the printed adverts.
    const at=(t,r)=>p(2.94*r*Math.cos(t*Math.PI/16),16.36+2.94*r*Math.sin(t*Math.PI/16),.22);
    for(let i=0;i<32;i++)litQuad(at(i,.82),at(i+1,.82),at(i+1,1),at(i,1),'trim');
    for(let j=0;j<4;j++){
      const wave=(u,r)=>p(u*.75-5.99,9.71+.72*j+.51*Math.sin(u*.48+j*.37)+r,.244);
      for(let i=0;i<16;i++)litQuad(wave(i,0),wave(i,.17),wave(i+1,.17),wave(i+1,0),'trim');
    }
    for(const u of [-4.54,0,4.54]){
      beam(p(u,lo,.03),p(u,lo,1.71),.142,charcoal);
      litQuad(p(u-.39,lo,1.43),p(u-.39,lo+.35,1.43),p(u+.39,lo+.35,1.43),p(u+.39,lo,1.43));
    }
  }
  for(const [l,r] of [[-50.45,-29.36],[60.81,105.59]]){
    const n=Math.ceil((r-l)/9);
    for(let i=0;i<n;i++){
      const a=l+(r-l)*i/n,q=l+(r-l)*(i+1)/n;
      const point=(u,h)=>[u,h,64.6+.248*(i%2)];
      face([point(a,lo),point(a,roof),point(q,roof),point(q,lo)],0,0,32,96);
      beam(point(a,lo),point(a,roof),.11,tile);
      beam(point(a,lo),point(q,lo),.177,pearl);
    }
  }
  farBox(15.91,66.7,-7,25.3,high+7,5.12,glass,2);
}

// Brick observation tower at the north plaza. The stated 63 m includes
// the roof above a glazed lantern. The narrow vertical window faces north.
function northTower(){
  const a=32.15,d=-116.6,half=7.58;
  const tower=rect(a,d,2*half,2*half);
  hit(tower,-7,63);
  flat(tower,63,slate);
  edges(b,tower,(i,L,p,band)=>{
    const base=i===0 ? .53 : roof-.23;
    band(0,1,-7,base,0,charcoal);
    for(let k=0;k<4;k++){
      const y=base+k*(51.15-base)/4,h=base+(k+1)*(51.15-base)/4;
      face([p(0,y),p(0,h),p(1,h),p(1,y)],1,353,120,30);
    }
    // Paired projecting brick piers flank a vertical glass lightwell.
    const gap=i%2===0 ? .086 : .041;
    for(const [l,r] of [[0,.5-gap],[.5+gap,1]]){
      const n=i===0?10:6,step=(51.15-base)/n;
      for(let k=0;k<n;k++){
        const y=base+k*step,h=y+step;
        face([p(l,y,.43),p(l,h,.43),p(r,h,.43),p(r,y,.43)],6,353,38,30);
      }
      for(const u of [l,r])quad(p(u,base),p(u,51.15),p(u,51.15,.43),p(u,base,.43),ochre);
      quad(p(l,51.15),p(l,51.15,.45),p(r,51.15,.45),p(r,51.15),bronze);
      lamp(band,l+.004,r-.004,51.18,51.31,.11,'shop');
    }
    const l=.5-gap,r=.5+gap;
    band(l,r,base,51.15,.04,0x315068);
    for(let k=0;k<Math.floor((51.15-base)/2.58);k++){
      const h=base+k*2.58;
      band(l,r,h,h+.17,.085,steel);
      if((k+i)%4===1)lamp(band,l+.01,r-.01,h+.18,h+2.54,.06,'steel');
    }
    panel(p,0,1,51.15,61.58,0,1,L);
    for(let k=0;k<3;k++){
      const y=52.88+3.34*k;
      band(0,1,y,y+.095,.055,steel);
    }
    for(let j=0;j<=4;j++){
      const u=j/4;
      beam(p(u,51.14,.29),p(u,61.58,.29),.65,bronze);
    }
    band(0,1,55.43,55.72,.19,charcoal);
    band(0,1,61.53,62.78,.5,ochre);
    band(0,1,62.78,63,.55,slate);
    quad(p(0,63),p(0,63,.58),p(1,63,.58),p(1,63),pearl);
    quad(p(0,61.57),p(1,61.57),p(1,61.57,.54),p(0,61.57,.54),bronze);
    lamp(band,0,1,61.44,61.64,.63,'trim');
  });
  for(const i of [-1,1])for(const j of [-1,1]){
    const x=a+i*half,z=d+j*half;
    box(x-.46,x+.46,roof-.21,51.17,z-.46,z+.46,0x92795b);
    box(x-.57,x+.57,61.53,63,z-.57,z+.57,0xab8e6c);
  }
  const portal=rect(10.4,-124.38,25.7,5.33);
  block(portal,-7,15.16,glass,2);
  edges(b,portal,(i,L,p,band)=>{
    if(i===2)return;
    if(i===0)gate(p,band,L,.5,.63,.24);
    for(let j=0;j<L/2.8;j++){
      const t=j*2.8/L;
      beam(p(t,.57,.14),p(t,15.14,.14),.17,steel);
    }
    band(0,1,14.65,15.21,.26,pearl);
    lamp(band,0,1,14.51,14.67,.29,'glass');
  });
  farBox(a,d,-7,15.55,70,15.55,ochre);
  farBox(10.4,-124.36,-7,25.75,22.1,5.37,glass,2);
}

// The entry corner has a continuous wave of closely spaced metal fins.
// Its lower hem lifts above the glass where the escalator meets the bend.
function flutes(){
  const bend=main.slice(10,16);
  edges(b,main,(i,L,p,band)=>{
    if(i<10||i>14)return;
    const n=Math.max(3,Math.round(L/1.19));
    const hem=u=>{
      const [a,,d]=p(u,0);
      return 6.51+7.96*Math.exp(-(((a+117)/23)**2+((d-89)/17)**2))
        +1.19*Math.sin(a*.083+d*.127);
    };
    const depth=(u,h)=>{
      const [a,,d]=p(u,h);
      return .91+1.18*(.5+.5*Math.sin(.113*a+.135*d+.117*h));
    };
    const glowPoint=(u,y,r)=>p(u,y,depth(u,y)+r);
    const back=(u,y)=>p(u,y,Math.max(.81,depth(u,y)-.81));
    for(let j=0;j<n;j++){
      const u=j/n,v=(j+1)/n,low=hem(u);
      const upper=27.65,offset=depth(u,upper);
      const foot=p(u,low,depth(u,low)),head=p(u,upper,offset);
      const h=hem(v),next=p(v,h,depth(v,h)),cap=p(v,upper,depth(v,upper));
      quad(back(u,low),back(u,upper),back(v,upper),back(v,h),charcoal);
      quad(p(u,low,.05),foot,next,p(v,h,.05),steel);
      quad(p(u,upper,.02),p(v,upper,.02),cap,head,steel);
      quad(back(u,low),back(u,upper),head,foot,j%3 ? 0x60696a : 0x7c8588);
      const stripe=.224/L;
      quad(foot,head,p(u+stripe,upper,offset),p(u+stripe,low,depth(u,low)),j%4 ? tile : pearl);
      if(j%3===0){
        litQuad(foot,glowPoint(u,low+.12,.03),glowPoint(v,h+.12,.03),next,'shop');
        litQuad(glowPoint(u,low,.034),glowPoint(u,upper,.034),
          p(u+.117/L,upper,offset+.03),p(u+.117/L,low,depth(u,low)+.03),'steel');
      }
    }
    if(i===12){
      // The diagonal visible behind the corner glass.
      const step=u=>p(.694+.272*u,4.82+6.22*u,.108);
      const hand=u=>p(.694+.272*u,6.53+6.22*u,.124);
      beam(step(0),step(1),.107,steel);
      beam(hand(0),hand(1),.053,pearl);
      for(let j=0;j<17;j++)beam(step(j/16),hand(j/16),.043,teal);
      // Oval opening in the screen, illuminated from behind after dusk.
      const centre=.25;
      const at=(j,a,h)=>p(centre+a*Math.cos(j*Math.PI/20)/L,16.71+h*Math.sin(j*Math.PI/20),2.22);
      for(let j=0;j<40;j++){
        const a=at(j,11.27,4.66),c=at(j+1,11.27,4.66);
        litQuad(a,c,at(j+1,10.69,4.11),at(j,10.69,4.11),'trim');
        litQuad(at(j,10.69,4.11),at(j+1,10.69,4.11),at(j+1,.63,.37),at(j,.63,.37),'lobby');
        beam(a,c,.14,bronze);
      }
      band(.238,.262,16.22,17.21,2.19,glass);
      // Thin dark ribs pass over the lit recess.
      for(let j=-8;j<=8;j++){
        const y=Math.sqrt(1-(j/9)**2)*4.49;
        const u=centre+1.21*j/L;
        beam(p(u,16.71-y,2.34),p(u,16.71+y,2.34),.081,bronze);
      }
    }
    if(i===12||i===14)gate(p,band,L,i===12 ? .69 : .43,-.17,.29);
  });
  const [a,d]=bend.at(-1),[v,r]=bend[0];
  quad([a,roof,d],[a,27.65,d],[v,27.65,r],[v,roof,r],steel);
  hit(bend,roof,27.65);
  flat(bend,27.65,steel);
  farBox(-87.12,63.21,roof,70.1,4.2,51.09,steel);
}

// Long perforated screen above the glazed eastern corner. Separate the
// hexagonal insets and raised joints so the side returns remain visible.
function sports(){
  edges(b,main,(i,L,p,band)=>{
    if(i!==6&&i!==7)return;
    const end=1,start=i===7?0:.43;
    if(i===6){
      band(0,.434,6,roof,.19,steel);
      gate(p,band,L,.286,-.51,.17);
    }else gate(p,band,L,.61,-.51,.17);
    panel(p,start,1,7.27,18.16,.59,2,L*(1-start));
    for(let j=0;j<(1-start)*L/2;j++){
      const u=start+j*2/L;
      beam(p(u,7.19,.73),p(u,18.2,.73),.16,teal);
    }
    for(const h of [6.89,17.86,26.56]){
      band(start,1,h,h+.45,1.49,pearl);
      quad(p(start,h),p(1,h),p(1,h,1.55),p(start,h,1.55),tile);
      lamp(band,start,1,h-.16,h,1.5,'glass');
    }
    // Cap the inset over the cornice as well as its outer lip.
    quad(p(start,27.02,-.12),p(start,27.02,1.56),p(1,27.02,1.56),p(1,27.02,-.12),tile);
    band(start,1,18.16,26.75,.88,teal);
    const n=Math.floor(L*(1-start)/3.97),w=(1-start)/n;
    for(let j=0;j<3;j++){
      for(let k=0;k<n-j%2;k++){
        const centre=start+w*(k+.5+.5*(j%2)),y=19.94+j*2.57;
        const at=(m,r,d)=>{
          const t=(m+.5)*Math.PI/3;
          return p(centre+w*.518*r*Math.cos(t),y+1.58*r*Math.sin(t),d);
        };
        for(let m=0;m<6;m++){
          const hex=(m===2||m===3)?steel:pearl;
          quad(at(m,1,1.29),at(m+1,1,1.29),at(m+1,.82,1.36),at(m,.82,1.36),hex);
          if(m%2===0){
            const q=[at(m,.819,1.33),at(m+1,.819,1.33),at(m+2,.819,1.33),p(centre,y,1.33)];
            if((j+k)%5===2)litQuad(...q,'glass');
            else quad(...q,white);
          }
        }
      }
    }
    for(const u of [start,end]){
      quad(p(u,7),p(u,26.77),p(u,26.77,1.54),p(u,7,1.54),steel);
    }
  });
  const wing=[[136,38.56],[175.47,38.56],[176.26,82.96],[104.08,77.44],[105,61],[136,61]];
  hit(wing,roof,27.02);
  flat(wing,27.02,steel);
  edges(b,wing,(i,L,p,band)=>{
    band(0,1,roof,27.02,-.05,i===1||i===2?teal:tile);
  });
  farBox(140.43,66.11,roof,70,3.57,26.18,pearl);
}

function sky(){
  // Service ducts follow the gaps between the two rooflight rows.
  for(const [a,d,w,l] of [[-85,-48,68,2.1],[-91,-56,2,15],[-3,-56,100,1.8],[45,-67,2.1,23],
    [5,3,169,2],[-76,12,2.16,17],[119,-49,1.92,28],[62,-4,4.7,12]]){
    box(a-w/2,a+w/2,roof,roof+1.47,d-l/2,d+l/2,steel);
    for(let j=0;j<Math.max(w,l);j+=3.83){
      const x=a-w/2+(w>l?j+.12:0),z=d-l/2+(l>w?j+.12:0);
      box(x,x+(l>w?w:.21),roof+1.45,roof+1.58,z,z+(w>l?l:.21),tile);
    }
  }
  for(const [a,d] of [[-60,-10],[-11,-14],[34,13],[77,13],[106,-43],[-116,-56]]){
    box(a-4.3,a+4.3,roof,roof+1.82,d-2.25,d+2.25,pearl);
    for(let j=0;j<4;j++){
      const x=a-3.55+1.97*j;
      box(x,x+1.29,roof+1.81,roof+2.1,d-1.74,d+1.74,charcoal);
      for(let i=0;i<5;i++){
        const z=d-1.36+.56*i;
        quad([x,roof+2.12,z],[x,roof+2.12,z+.26],[x+1.31,roof+2.12,z+.26],[x+1.31,roof+2.12,z],steel);
      }
    }
  }
  // Two rows of five rooflights and one at the end of the
  // shopping gallery, with a dark reveal at the base of each vault.
  for(const [a,d,w,l] of [[-92,-28,28,15],[-51,-28,32,15],[-4,-29,46,19],[43,-28,32,15],
    [82,-29,28,17],[-85,34,25,15],[-38,34,34,15],[9,34,46,16],[54,34,29,14],[87,35,24,14],[-99,5,14,29]]){
    const at=(i,f,h)=>{
      const t=i*Math.PI/8,scale=1+.12*Math.sin(3*t+a);
      return [a+w*.5*scale*f*Math.cos(t),h,d+l*.5*f*Math.sin(t)];
    };
    for(let i=0;i<16;i++){
      const foot=at(i,1,roof+.69),edge=at(i+1,1,roof+.69),peak=[a,roof+3.44,d];
      quad(at(i,1,roof),foot,edge,at(i+1,1,roof),charcoal);
      quad(foot,at(i,.57,roof+2.67),at(i+1,.57,roof+2.67),edge,glass);
      b.pushTri(0,at(i,.57,roof+2.67),peak,at(i+1,.57,roof+2.67),0x9fb9bd);
      if(i%2===0){
        beam(foot,at(i,.57,roof+2.67),.14,pearl);
        beam(at(i,.57,roof+2.67),peak,.14,pearl);
      }
      if(i%4===0)litQuad(at(i,1.01,roof+.25),at(i,1.01,roof+.57),
        at(i+1,1.01,roof+.57),at(i+1,1.01,roof+.25),'shop');
    }
    const path=Array.from({length:10},(_,i)=>{
      const [x,,z]=at(i*1.6,1,0);
      return [x,z];
    });
    hit(path,roof,roof+2.67);
  }
  for(const [a,d,w,l] of [[-75,-84,66,41],[-16,-96,48,22],[78,-95,63,26],[121,27,36,56]]){
    const house=rect(a,d,w,l);
    hit(house,roof,28.83);
    flat(house,28.83,tile);
    edges(b,house,(i,L,p)=>{
      const n=Math.ceil(L/25);
      for(let j=0;j<n;j++){
        const u=j/n,v=(j+1)/n;
        face([p(u,roof),p(u,28.83),p(v,28.83),p(v,roof)],1,288,110,64);
      }
    });
    for(const k of [-1,0,1]){
      const x=a+k*(w/3.42);
      post(x,d,28.82,29.62,4.61,steel,10);
      post(x,d,29.62,29.81,3.84,charcoal,10);
      for(let j=0;j<4;j++){
        const t=j*Math.PI/2;
        beam([x,29.94,d],[x+3.68*Math.cos(t),29.94,d+3.68*Math.sin(t)],.24,slate);
      }
    }
    farBox(a,d,roof,w,5.4,l,tile);
  }
}

// The parking annex follows the pointed lot. A ramp and two service
// cores are visible on the roof. No underground circulation is modelled.
function parking(){
  const h=14.82;
  hit(garage,-7,h);
  flat(garage,h,slate);
  edges(b,garage,(i,L,p,band)=>{
    const [a,,d]=p(.5,0);
    if(a<175.98&&d>-25.6&&d<82.97)return;
    band(0,1,-7,h,0,dark);
    const n=Math.max(1,Math.round(L/6.6));
    for(let k=0;k<4;k++){
      const y=h-3.84*(k+1);
      band(0,1,y+2.69,y+3.84,.06,tile);
      for(let j=0;j<n;j++){
        const u=j/n,v=(j+1)/n;
        band(u,u+.43/L,y,y+3.52,.19,steel);
        if((k+j)%2===0)lamp(band,u+.12/n,v-.33/n,y+2.12,y+2.33,.21,(k+j)%6===0?'shop':'glass');
      }
      band(0,1,y+.9,y+1.04,.23,steel);
    }
    if(d>80&&L>74){
      band(.13,.28,-2.51,3.57,.31,charcoal);
      band(.196,.213,-2.51,3.57,.41,tile);
      lamp(band,.13,.28,3.54,3.82,.35,'trim');
    }
    for(let k=0;k<n;k++)beam(p(k/n,h),p(k/n,h+1.1),.091,charcoal);
    beam(p(0,h+1.12),p(1,h+1.12),.11,charcoal);
  });
  for(let k=0;k<6;k++){
    const d=k*15.11-11;
    const x1=k===0?178:182,x2=Math.min(285,209+17*k);
    const stripe=(a,b,c,e)=>quad([a,h+.037,c],[a,h+.037,e],[b,h+.037,e],[b,h+.037,c],pearl);
    stripe(x1,x2,d+5,d+5.11);
    for(let a=x1;a<x2;a+=3.11)stripe(a,a+.114,d,d+5);
  }
  for(const [a,d] of [[189,64.22],[236,29.52],[284,71.21]]){
    post(a,d,h,h+5.13,.098,steel,6);
    box(a-.61,a+.61,h+5.09,h+5.37,d-.44,d+.44,pearl);
    litQuad([a-.61,h+5.05,d-.44],[a+.61,h+5.05,d-.44],[a+.61,h+5.05,d+.44],[a-.61,h+5.05,d+.44]);
  }
  for(const [a,d] of [[166,-13],[210,67]])block(rect(a,d,13,11),h,19.13,tile,0);
  farBox(208.2,26.5,-7,66.1,h+7,114,steel);
  farBox(271.1,62.6,-7,62.3,h+7,40.13,steel);
}

// Low granite lip, still basin and warm reflections. The introductory
// photographs also show the fountain at rest at night.
function court(){
  const edge=.085,water=.041;
  hit(pool,-1.21,edge);
  flat(pool,water,0x24404d);
  const atWater=(a,d)=>[15.98+a,water+.006,89.83+d];
  face([atWater(-6,-6),atWater(-6,6),atWater(6,6),atWater(6,-6)],129,289,126,62);
  const at=(i,r,y)=>{
    const a=i*Math.PI/27;
    return [15.98+r*Math.cos(a),y,89.83+r*Math.sin(a)];
  };
  edges(b,pool,(i,L,p,band)=>{
    band(0,1,-1.21,edge,0,dark);
    quad(p(0,edge),p(0,edge,-.26),p(1,edge,-.26),p(1,edge),charcoal);
    band(0,1,-.28,-.17,.06,steel);
  });
  for(let j=0;j<54;j++){
    const ring=(a,d,y,colour)=>quad(at(j,a,y),at(j+1,a,y),at(j+1,d,y),at(j,d,y),colour);
    ring(8.81,10.13,-.313,0x67784a);
    ring(10.13,10.69,-.305,pearl);
    quad(at(j,10.66,-.32),at(j+1,10.66,-.32),at(j+1,10.66,-.78),at(j,10.66,-.78),tile);
  }
  for(let j=0;j<27;j++){
    const a=j*2;
    quad(at(a,4.09,.054),at(a+2,4.09,.054),at(a+2,3.91,.054),at(a,3.91,.054),steel);
    const [x,,z]=at(a,4,.051);
    post(x,z,.05,.143,.131,charcoal,5);
    if(j%2===0)litQuad(at(a,5.11,.068),at(a+.77,5.11,.068),at(a+.77,4.83,.068),at(a,4.83,.068),'glass');
  }
  for(let j=0;j<30;j++){
    const a=11+Math.sin(j*8)*3.1+(j%7)*1.78;
    const d=83.71+(j%9)*1.47;
    if(Math.hypot(a-16,d-89.8)>8.56)continue;
    const y=water+.017;
    litQuad([a,y,d],[a+.24,y,d-.103],[a+.95,y,d-.03],[a+.42,y,d+.08],j%3?'shop':'lobby');
  }
  for(const [a,d,y,w,l] of [[-105,100,-.47,14,3.4],[-60,101,-.52,18,3.4],
    [-37,82,-.51,19,3.6],[51,88,-.61,12,3.3],[73,88,-.72,14,3.4],[-28,-138,.56,16,3.3],[42,-137,.51,11,3.3]]){
    box(a,a+w,y-.47,y+.6,d,d+l,tile);
    box(a+.1,a+w-.1,y+.58,y+.78,d+.1,d+l-.1,0x6b8448);
    for(let k=0;k<3;k++){
      const x=a+(.15+.35*k)*w,z=d+l*.5+.39*Math.sin(a*k);
      const h=y+3.56+.72*Math.sin(x),r=1.27+.17*Math.cos(5*x);
      post(x,z,y+.73,h+.49,.112,0x65533c,6);
      const leaf=(i,t)=>{
        const u=i*Math.PI/4+.36*t;
        const R=r*[.32,1.04,.87,.33][t]*(1+.15*Math.sin(x+i*2));
        return [x+R*Math.cos(u),h+t*.88+.29*Math.sin(u*3+x+t)-1.26,z+.84*R*Math.sin(u)];
      };
      for(let i=0;i<8;i++){
        for(let t=0;t<3;t++){
          const tint=[[0x395535,0x446238],[0x4b7844,0x5d8041],[0x7f9849,0x769251]][t][(k+i)%2];
          quad(leaf(i,t),leaf(i,t+1),leaf(i+1,t+1),leaf(i+1,t),tint);
        }
        b.pushTri(0,leaf(i,3),[x,h+1.62,z],leaf(i+1,3),0x91a353);
      }
    }
    hit(rect(a+w/2,d+l/2,w,l),y-.47,y+.78);
  }
  for(const a of [-9.42,41.61]){
    for(const d of [74.21,88.46]){
      post(a,d,-1,5.31,.121,charcoal,6);
      for(let j=0;j<3;j++){
        const u=a+j*.45-.45,h=4.87+j*.36;
        beam([a,h-.29,d],[u,h,d],.091,steel);
        box(u-.24,u+.24,h,h+.43,d-.29,d+.29,charcoal);
        litQuad([u-.19,h+.05,d+.31],[u-.19,h+.36,d+.31],[u+.19,h+.36,d+.31],[u+.19,h+.05,d+.31]);
      }
    }
  }
}

building();
south();
northTower();
flutes();
sports();
sky();
parking();
court();
await write({id,gu:'경기 안성시',top:63,plan:main,dem:23.4,radius:324,treeRadius:82,
  name:'스타필드 안성',title:'Starfield Anseong',
  notes:'Original geometry from scripts/gen-anseong-gongdo-mall.mjs. OpenStreetMap contributors (ODbL). Estimated gallery roof, fins and lights. See audit/regional-landmarks/anseong-gongdo-mall.md.'});
