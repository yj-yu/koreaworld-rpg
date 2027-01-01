// Daenong-ro, Cheongju. The lower court opens towards the Gwell City malls.
// OpenStreetMap contributors (ODbL), way 469009862, metres in the east wall frame.
import {edges} from './lib/residential-shell.mjs';
import {retailShell,shopCladding} from './lib/retail-shell.mjs';
import {addPolyFrustum,mulberry32} from './lib/heritage-park-kit.mjs';

const id='cheongju-bokdae-store',x=39588,z=102265,axis=Math.atan2(3.4,135.4);
const plan=[[-39.46,-65.63],[40.31,-67.83],[40.31,67.61],[-41.73,67.17]];
const upper=[plan[0],plan[1],[40.31,2.85],[-40.63,2.85]];
const patio=15.72,dining=28.7,sky=34.46,cap=43.32,top=46.28;
const cream=0xdad3bf,grey=0x9c9890,ash=0x716f6a,black=0x232935,glass=0x516771;
const brass=0xbe9c67,bronze=0x735844,oak=0x966d55,steel=0xb1babe,green=0x608e3e;
const tau=2*Math.PI,random=mulberry32(469009862);
const rect=(l,r,s,t)=>[[l,s],[r,s],[r,t],[l,t]];

// Original illuminated paper cutouts in the two types of recessed frame.
// The same curved stems and folded leaves recur in the garden paving.
function print(x,y){
  const long=x>191,u=long?(x-224)/32:(x%96)/48-1,v=y/40-1;
  if(x>=96&&!long){
    // Heron over ripples, an independent design for the corner return.
    const t=Math.atan2(v-.28,u+.02),r=Math.hypot((v-.28)*1.81,u+.02);
    let c=[30,65,82];
    if(Math.hypot(u-.44,v+.51)<.32)c=[231,138,79];
    if(v>.34&&Math.abs(Math.sin(38*v-3*Math.cos(8*u)))<.39)c=[75,137,149];
    if(r<.79&&Math.sin(t*4+r*2)>.3)c=[203,160,87];
    if(u>-.79&&u<.33&&Math.abs(v-.016+.44*Math.cos((u+.28)*5))<.083)c=[234,220,186];
    if(Math.hypot(u-.36,v-.312)<.093)c=[230,213,181];
    if(v>.28&&v<.362&&u>.42&&u<.67)c=[211,130,62];
    return [c,c.map(k=>k*.71)];
  }
  const fine=3*Math.sin(7*x+2*y)+2*Math.cos(3*x-y);
  let col=long?[35,76,79]:[231,220,200];
  for(let j=0;j<2;j++){
    const a=j?-1:1,px=a*u,py=a*v;
    const stem=.43*Math.sin(3.2*px-.07)+.14*px;
    if(Math.abs(py-stem-.28)<.024&&px<.72)col=long?[225,164,104]:[87,85,83];
    for(let k=0;k<6;k++){
      const p=-.81+k*.28;
      const dx=px-p,dz=py-(.43*Math.sin(3.2*p-.07)+.14*p+.28);
      const sign=k%2?-1:1;
      if(Math.hypot((dx+dz*sign-.2)*4.8,(dx-dz*sign)*10)<1)
        col=long?[77+k*19,174,137]:[50,116+k*5,120];
      if(k%2&&Math.hypot(dx-.097,dz+.074)<.077)col=[201,88,55];
    }
  }
  if(Math.hypot(u-.56,v+.61)<.194)col=[235,166,80];
  const gain=.77-.14*(u**4+v**4);
  return [col.map(c=>c+fine),col.map(c=>c*gain)];
}
function paint(x,y){
  if(y<96){
    const k=Math.floor(y/5),u=x%15;
    const grain=((x*17+y*23)%11-5)*.72+1.9*Math.sin(y*.44+x*.72);
    const tint=grain+((Math.floor(x/15)+3*k)%7)-3-(y%5===0||!u?8:0);
    const q=y/96;
    const level=26+38*(1-q)**6+27*q**4+9*Math.cos(x*.14)**2;
    return [[184,164,141].map(c=>c+tint),[level,level*.83,level*.72]];
  }
  if(y<160)return shopCladding(x,y);
  if(y<208){
    // Dark tinted panes alternate with tables, a pendant and a warm ceiling.
    const v=y-160,u=x%32,i=x>>5,shade=8*Math.sin(.48*x)+17*(1-v/48);
    const lit=i!==1&&i!==6;
    const glass=[56,79,96].map(c=>c+shade+(u<4?-18:0));
    if(u<2||v<2||v>44)return [[38,43,48],[7,9,11]];
    const drop=11+(i*3)%9,offset=11+(i*7)%12;
    const pendant=lit&&i!==2&&(u===offset&&v<drop||Math.hypot(u-offset,v-drop)<2.23);
    const ceiling=v<7,table=v===32&&u>4&&u<25||v>32&&Math.abs(u-14)<2;
    const chair=v>25&&(u===7||u===25)||v>31&&v<34&&(u<10||u>22);
    const level=pendant?1:(table||chair)?.12:ceiling?.63:.19+.21*(1-Math.abs(u-16)/16);
    return [pendant?[202,186,145]:glass,lit?[254,198,121].map(q=>q*level):[27,36,51]];
  }
  if(y<288)return print(x,y-208);
  if(y<352){
    if(x>=128){
      const u=(x-192)/64,v=(y-320)/32;
      const r=(u**8+v**8)**.125;
      const f=Math.exp(-((r-.71)**2)*32)*(1.23-.43*v);
      const stone=174+(x%9&&y%4?3:-6)+5*Math.sin((x+y)*.3);
      return [[stone+9,stone-11,stone-33],[30+77*f,26+55*f,20+22*f]];
    }
    // A bronze mesh behind the real climbing plants.
    const a=(y-288)/64;
    const joint=x%4===0||y%4===0;
    const growth=Math.sin(x*.32+y*.16)+Math.cos(y*.51-x*.11)+Math.sin(x*.08+2*a);
    if(growth>1.3+2*a||x<9||x>119){
      const t=38*growth+15*Math.cos(5*x-y*2);
      return [[55+t*.31,109+t*.57,40+t*.19],[27+growth*4,45+growth*7,18]];
    }
    const gain=joint?.34:.66;
    return [joint?[135,110,84]:[65,70,59],[61,52,32].map(c=>gain*c*(.6+a))];
  }
  // Recessed warm lights illuminate folded canvas and timber separately.
  if(x>=182&&x<192){
    if(y<362)return [[218,210,181],[131,98,65]];
    if(y<372)return [[150,109,85],[83,58,38]];
    return [[201,190,160],[83,65,42]];
  }
  if(x<192){
    const k=Math.floor((y-352)/4);
    const a=(x+7*k)%14;
    const tone=(k*8+Math.floor(x/14)*13)%13-7+Math.sin(x+y*.7)*3-(a===0||y%4===0?12:0);
    const level=22+3*Math.sin((y-356)*tau/23)+2*Math.sin(x*tau/16);
    return [[118,73,66].map(c=>c+tone),[level,level*.74,level*.71]];
  }
  {
    const r=Math.hypot((x%32-15.5)/13,(y-367.5)/13);
    const a=Math.max(0,1-r*r)**3;
    return [x<224?[150,109,85]:[218,211,191],[158*a,112*a,65*a]];
  }
}
const {b,box,quad,beam,hit,flat,face,panel,block,lamp,litQuad,farBox,write}
  =retailShell({x,z,axis,paint,trim:[255,213,162]});
const band=(p,l,r,y,h,d,c)=>quad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
const glow=(p,l,r,y,h,d,c='trim')=>litQuad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
const cm=(p,l,r,y,h,d,a,v,w,t)=>face([p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d)],a,v,w,t);
const wall=(a,d,dx,dz)=>(u,y,k=0)=>[a+dx*u+dz*k,y,d+dz*u-dx*k];
function sill(p,l,r,h,a,d,hex){
  quad(p(l,h,a),p(l,h,d),p(r,h,d),p(r,h,a),hex);
}
function jambs(p,l,r,y,h,a,d,hex){
  for(const u of [l,r])quad(p(u,y,a),p(u,h,a),p(u,h,d),p(u,y,d),hex);
}
function umber(p,l,r,y,h,d=.034){
  const n=Math.ceil((r-l)/22),m=Math.ceil((h-y)/9);
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    cm(p,l+(r-l)*i/n,l+(r-l)*(i+1)/n,y+(h-y)*j/m,y+(h-y)*(j+1)/m,
      d,4+(i+j)%2*32,356,136,24);
  }
}
function courses(p,l,r,y,h,d=.01){
  panel(p,l,r,y,h,d,0,r-l);
  for(let v=y+1.26;v<h-.05;v+=1.26)band(p,l,r,v,v+.032,d+.046,ash);
}
function strip(p,l,r,y,d=.12){
  band(p,l-.13,r+.13,y-.2,y+.2,d,bronze);
  glow(p,l,r,y-.107,y+.107,d+.05);
  sill(p,l-.13,r+.13,y+.2,d-.1,d+.15,brass);
}
// Two stone returns frame the recessed dining floor. Baked shadows are
// kept clear of the illuminated strips and of the dark bronze reveals.
function artFrame(p,c,y,w,h,tall){
  const l=c-w/2,r=c+w/2,d=.35;
  const pad=tall?.66:2.29;
  if(!tall)cm(p,l-pad,r+pad,y-pad,y+h+pad,.084,129,289,126,62);
  band(p,l-.23,r+.23,y-.23,y+h+.23,d,black);
  jambs(p,l-.23,r+.23,y-.23,y+h+.23,.025,d,bronze);
  for(const v of [y-.23,y+h+.23])sill(p,l-.23,r+.23,v,.026,d+.03,bronze);
  cm(p,l,r,y,y+h,d+.045,tall?193:c>60?97:1,209,tall?62:94,78);
  for(const k of [-1,1])beam(p(c+w*.5*k,y,d+.07),p(c+w*.5*k,y+h,d+.07),.049,brass);
  glow(p,l,r,y+h+.055,y+h+.133,d+.06,'lobby');
}
function restaurant(p,l,r){
  const n=Math.round((r-l)/2.69);
  band(p,l,r,dining,sky,.01,black);
  for(let j=0;j<n;j++){
    const a=l+j*(r-l)/n,u=l+(j+1)*(r-l)/n;
    const bay=(j+Math.floor(j/7)*3+(j%4===2?1:0))%8;
    cm(p,a,u,dining+.34,sky-.48,.058,bay*32,160,32,48);
    band(p,a,a+.092,dining,sky,.169,black);
    jambs(p,a,a+.092,dining,sky,.018,.169,ash);
    if(j%5===0){
      band(p,a,a+.22,dining,sky,.285,ash);
      jambs(p,a,a+.22,dining,sky,.059,.285,steel);
    }
  }
  for(const v of [dining+.66,sky-1.04])band(p,l,r,v,v+.083,.19,black);
  for(const v of [dining,sky-.37]){
    band(p,l,r,v,v+.37,.76,grey);
    sill(p,l,r,v+.37,.01,.76,cream);
    sill(p,l,r,v,.01,.76,ash);
    jambs(p,l,r,v,v+.37,.01,.76,ash);
  }
  for(const u of [l,r])band(p,u-.26,u+.26,dining,sky,.42,bronze);
}
function crown(p,l,r,lit=true){
  umber(p,l,r,sky,cap,.09);
  band(p,l,r,cap-.74,cap,.26,ash);
  if(lit){
    glow(p,l,r,cap-.67,cap-.39,.32);
    glow(p,l,r,cap-.77,cap-.715,.315,'lobby');
  }
  sill(p,l,r,cap,-.55,.42,cream);
  band(p,l,r,cap-.19,cap,.42,brass);
  band(p,l,r,sky-.16,cap,-.55,grey);
}
function frontage(){
  // The east side is the frame axis. Its upper edge meets the street
  // corner 70.68 metres from the plaster return over the third floor.
  edges(b,upper,(i,len,point)=>{
    const p=(u,y,d)=>point(u/len,y,d);
    if(i===2){
      panel(p,0,len,patio,dining,0,1,len);
      for(let j=0;j<4;j++){
        const v=patio+4.1*j;
        band(p,0,len,v,v+.48,.23,bronze);
        sill(p,0,len,v,.03,.23,ash);
      }
      for(let k=0;k<35;k++){
        const a=k*len/35;
        band(p,a,a+.114,patio,sky,.18,steel);
      }
      restaurant(p,0,len);
      crown(p,0,len,false);
      return;
    }
    const west=i===3;
    const left=i===0?18.6:0,right=west?len-10:i===1?len-19:len;
    courses(p,left,right,patio,dining);
    if(left)umber(p,0,left,-3.01,sky);
    if(right<len)umber(p,right,len,i===1?-2.61:patio,sky);
    restaurant(p,left,right);
    crown(p,0,len);
    if(west){
      for(let j=0;j<14;j++)for(const v of [18.4,23.94]){
        const l=3.87+4.54*j;
        band(p,l,l+2.97,v,v+1.53,.17,ash);
        glow(p,l+.12,l+2.85,v+.1,v+1.42,.24,j%5===1?'shop':'steel');
        band(p,l+1.41,l+1.53,v,v+1.5,.27,brass);
      }
      return;
    }
    const n=i===0;
    // Staggered reveals continue around the corner at the lowest level.
    for(const [l,r,v] of n?[
      [20.1,35.64,25.79],[42.1,58.01,25.79],[19.84,27.37,20.66],[45.1,59.3,20.66],
      [33.2,50,15.31],[20.1,27.74,12.41],[51.7,len,9.56],[27.8,37.3,9.56]
    ]:[
      [2.8,17.6,25.76],[40.1,49.62,25.76],[.74,11.02,20.36],[39.5,46.3,20.36],
      [8.04,18.31,14.96],[38.6,47.9,14.96],[0,7.9,9.56],[43.93,50.62,9.56]
    ])strip(p,l,r,v);
    if(n){
      artFrame(p,10.21,9.18,4.72,20.36,true);
      artFrame(p,67.13,14.47,9.8,10.16,false);
    }else{
      artFrame(p,28.93,11.43,12.62,14.5,false);
      artFrame(p,58.58,7.56,4.63,22.89,true);
    }
  });
}
function vestibule(p,u,y,span=16){
  const l=u-span*.5,r=l+span,n=8;
  band(p,l-.38,r+.38,y-.57,y+5.85,.25,black);
  for(let j=0;j<n;j++){
    const a=l+j*span/n,m=a+span/n;
    glow(p,a+.08,m-.08,y-.38,y+5.58,.315,j===2||j===5?'lobby':'shop');
    band(p,a,a+.092,y-.47,y+5.57,.428,brass);
    for(const v of [y+.31,y+3.22,y+4.68])band(p,a,m,v,v+.087,.47,black);
    if(j<2||j>5)continue;
    const door=a+span/n*(j%2?.124:.876);
    beam(p(door,y+1,.55),p(door,y+2,.55),.052,bronze);
    for(const k of [1,2])beam(p(door,y+k,.41),p(door,y+k,.55),.048,brass);
    glow(p,a+.31,m-.31,y+5,y+5.13,.53);
  }
  for(const a of [l-.18,r+.18]){
    band(p,a-.22,a+.22,y-.47,y+5.58,.57,bronze);
    jambs(p,a-.22,a+.22,y-.47,y+5.58,.09,.57,brass);
    beam(p(a,y+5.69,3.91),p(a,y+7.54,.094),.089,steel);
  }
  const h=y+5.22;
  sill(p,l-1,r+1,h,.14,4.36,black);
  sill(p,l-1,r+1,h+.44,.14,4.36,glass);
  jambs(p,l-1,r+1,h,h+.44,.14,4.36,bronze);
  band(p,l-1,r+1,h,h+.44,4.36,bronze);
  glow(p,l-.88,r+.88,h+.1,h+.164,4.421);
  for(let j=0;j<n;j++){
    const a=l+span/n*(j+.5);
    for(const v of [1.33,3.56])litQuad(p(a-.22,h-.038,v),p(a-.22,h-.038,v+.21),
      p(a+.22,h-.038,v+.21),p(a+.22,h-.038,v));
  }
}
function lower(){
  hit(plan,-8,patio);
  hit(upper,patio,sky);
  const court=[[-40.01,-40.1],[40.31,-40.1],[40.31,2.85],[-40.63,2.85]];
  hit(court,sky,cap);
  flat(court,cap,grey);
  const walk=[[-39.46,-65.63],[40.31,-67.83],[40.31,-40.1],[-40.01,-40.1]];
  flat(walk,sky,oak);
  platform(walk,sky);
  const lowerCourt=[upper[3],upper[2],plan[2],plan[3]];
  flat(lowerCourt,patio,cream);
  platform(lowerCourt,patio);
  edges(b,plan,(i,len,point)=>{
    const p=(u,y,d=0)=>point(u/len,y,d);
    const level=[-2.54,-2.48,2.53,-2.44][i],head=[3.45,5.61,8.43,7][i];
    const limit=[len,70.68,0,69.5][i];
    const l=i===3?len-limit:0,r=i===3?len:limit;
    band(p,0,len,-8,level-.26,0,ash);
    if(i===0||i===1){
      // The continuous display glass is confined to the lower shop wing.
      // On the two main elevations the stone runs right down to the kerb.
      const start=i===0?18.6:0,end=i===1?51.68:len;
      courses(p,start,end,level-.26,patio);
      if(i===1)courses(p,limit,len,level-.26,head);
      for(const a of i===0?[25.46,33.31,66.72,73.19]:[3.56,10.28,87.41,126.36]){
        const v=i===0?-1.18:-1+a*.037;
        band(p,a,a+4.79,v,v+2.91,.146,black);
        cm(p,a+.19,a+4.6,v+.13,v+2.77,.223,4+Math.floor(a)%4*32,96,48,16);
        sill(p,a,a+4.79,v,.04,.36,brass);
      }
    }else{
      band(p,0,len,level-.26,head,0,black);
      panel(p,0,len,level-.26,head,.047,1,len);
      const count=Math.round(len/2.41);
      for(let j=0;j<count;j++){
        const a=j*len/count;
        band(p,a,a+.123,level-.36,head,.13,bronze);
      }
      if(limit>0)courses(p,l,r,head,patio);
    }
    const a=i===3?0:limit,m=i===3?l:len;
    if(i===1){
      // Lower east elevation with its separate ribbon, open here to
      // the south. The bridge itself belongs to the mall across the road.
      courses(p,a,m,head,patio+3.72);
      band(p,a,m,patio,patio+3.72,-.49,ash);
      sill(p,a,m,patio+3.72,-.49,.21,cream);
      cm(p,78.75,97.63,12.61,15.14,.17,0,160,192,48);
      for(const u of [78.79,88.31,97.5])band(p,u,u+.112,12.6,15.19,.22,ash);
      for(const [l,r,h] of [[74,81,17.54],[102,111,16.84],[117,130,12.12],[105,110,9.52]]){
        strip(p,l,r,h);
      }
      band(p,91.71,106.82,1.2,10.21,.158,bronze);
      cm(p,92.56,105.91,1.32,9.78,.183,0,96,144,32);
      artFrame(p,122.71,3.94,16.91,7.11,false);
    }else if(m>a){
      // The lower wing has a continuous sunshade above its display bays.
      courses(p,a,m,head,patio);
      band(p,a,m,head-.37,head+.12,.78,bronze);
      sill(p,a,m,head+.12,.04,.78,ash);
      sill(p,a,m,head-.37,.04,.78,black);
      for(let k=a+.58;k+2.5<m;k+=2.99)glow(p,k,k+2.52,head-.17,head-.096,.83,'lobby');
      band(p,a,m,patio-.28,patio+1.16,.094,grey);
      sill(p,a,m,patio+1.16,-.53,.094,cream);
      band(p,a,m,patio,patio+1.16,-.53,ash);
      for(let k=a+1.52;k+1.38<m;k+=3.52){
        band(p,k,k+.12,head+.18,patio-.42,.23,brass);
        if((k-a)%14.08<6)strip(p,k+.3,k+1.33,patio-1.58);
      }
    }
    if(i===0)vestibule(p,53.64,-2.48,12.31);
    if(i===1){
      vestibule(p,30.01,-1.25,15.14);
      vestibule(p,99.26,1.39,12.63);
    }
    if(i===2){
      vestibule(p,29.85,2.58,21.08);
      // The south landing is on U-Plex 2F, one storey below the garden.
      // Its sill and roof meet the mall at 68.44 and 73.68 m respectively.
      const l=6.67,r=14.56;
      band(p,l,r,9.44,14.68,.42,ash);
      sill(p,l,r,14.68,.01,.62,steel);
      sill(p,l,r,9.44,.01,.62,grey);
      jambs(p,l,r,9.44,14.68,.01,.56,ash);
      cm(p,l+.22,r-.22,10.26,14.08,.52,0,160,96,48);
      for(const u of [l+.22,l+2.56,l+5.01,r-.28])band(p,u,u+.1,10.21,14.13,.59,bronze);
      glow(p,l+.19,r-.19,14.32,14.53,.59);
      hit(rect(25.74,33.68,67.36,68.14),9.44,14.68);
    }
    if(i===3){
      vestibule(p,39.9,.81);
      for(let j=0;j<4;j++){
        const a=len-12.57-10.9*j;
        const v=-2.13+j*.41;
        band(p,a,a+8,v-.36,head+.24,.23,black);
        for(let k=0;k<23;k++)band(p,a+.3,a+7.7,v+.26*k,v+.26*k+.236,.26,grey);
        glow(p,a+.67,a+7.33,v+6.3,v+6.49,.37,'lobby');
      }
    }
  });
}
const plat=[];
function platform(path,h){
  const c=Math.cos(axis),s=Math.sin(axis);
  plat.push({pts:path.map(([a,d])=>[+(a*c-d*s).toFixed(3),+(a*s+d*c).toFixed(3)]),slope:[h,0,0]});
}
function mechanical(){
  const wall=rect(-37.97,37.9,-39.96,-36.2);
  block(wall,sky,cap-.13,cream);
  const house=rect(-23.82,23.45,-32.31,-6.38);
  block(house,cap,top-1.61,ash);
  for(let i=0;i<3;i++){
    const a=-21.1+14.32*i;
    box(a,a+12.43,top-1.65,top-1.09,-28.8,-10.59,steel);
    for(let j=0;j<3;j++)for(let k=0;k<2;k++){
      const cx=a+3.26+5.86*k,cz=-25.66+5.9*j;
      for(const [y0,y1,r0,r1,hex] of [
        [top-1.1,top-.29,2.76,2.36,grey],[top-.31,top-.14,2.13,2.08,ash]
      ])addPolyFrustum(b,{cx,cz,y0,y1,r0,r1,hex,sides:12});
      for(let k=-2;k<=2;k++)box(cx-1.51,cx+1.51,top-.158,top,cz+.57*k-.08,cz+.57*k+.08,steel);
    }
  }
  for(const u of [-1,1]){
    const a=u*31.32;
    for(let j=0;j<3;j++){
      const d=-33.8+10*j;
      box(a-4.26,a+4.26,cap,cap+1.49,d,d+7.82,steel);
      box(a-4.14,a+4.14,cap+1.47,cap+1.67,d+.11,d+7.72,ash);
      for(let k=0;k<7;k++)box(a-3.65+k*1.08,a-3.4+k*1.08,cap+1.6,cap+1.81,d+.32,d+7.5,grey);
    }
  }
}
// Low bollards use a small pool of warm light in the otherwise neutral atlas.
function gardenLamp(a,d,y){
  box(a-.11,a+.11,y,y+.74,d-.11,d+.11,black);
  box(a-.17,a+.17,y+.71,y+.93,d-.17,d+.17,ash);
  edges(b,rect(a-.185,a+.185,d-.185,d+.185),(_i,_l,_p,strip)=>{
    lamp(strip,0,1,y+.72,y+.87,0);
  });
  pool(a,d,y+.055,y===sky?1.17:.98,y===sky);
}
function pool(a,d,y,w,wood=true){
  face([[a-w,y,d-w],[a-w,y,d+w],[a+w,y,d+w],[a+w,y,d-w]],wood?195:227,355,26,26);
}
function frustum(cx,cz,y0,y1,r0,r1,hex,sides=7,capBot=false,altHex){
  addPolyFrustum(b,{cx,cz,y0,y1,r0,r1,hex,sides,capBot,altHex});
}
function shrub(a,d,y,r,height){
  const h=y+.51*height,hex=[0x37643b,0x4d7639,0x638639,0x396b41][Math.floor(random()*4)];
  frustum(a,d,y,h,.26*r,r,hex,6,true);
  frustum(a,d,h,h+.49*height,r,.4*r,hex,6,false,0x56783b);
}
function birch(a,d,h){
  const y=patio,dx=(random()-.5)*1.54,dz=(random()-.5)*.75;
  const bark=0xe3decc,head=[a+dx,y+.78*h,d+dz];
  beam([a,y,d],head,.103,bark);
  beam([a+dx*.51,y+.39*h,d+dz*.51],[head[0]-.84,y+.73*h,head[2]-.21],.067,grey);
  shrub(head[0],head[2],y+h*.42,1.23+random()*.82,h*.62);
  if(random()>.4)shrub(head[0]-.91,head[2]-.21,y+h*.52,.83,h*.33);
}
function birchCourt(){
  const y=patio;
  // A clipped lawn on either side of a running bond in pale paving.
  for(const [l,r,s,t] of [[-37,-16,5.8,22],[-37,-16,29.66,41.1],
    [-37,-16,47.91,62.62],[-9,9,48.66,62.62],[-9,11,30.31,41.1]]){
    const path=[[l+2,s],[r-2,s],[r,s+2],[r,t-2],[r-2,t],[l+2,t],[l,t-2],[l,s+2]];
    flat(path,y+.047,green);
  }
  for(const [l,r,s,t] of [[-38.84,-36.62,4.84,64.34],[-36.71,13,62.64,64.34]]){
    flat(rect(l,r,s,t),y+.08,0x364c34);
    hit(rect(l,r,s,t),y,y+1.2);
  }
  for(let j=0;j<21;j++)birch(-37.35,6.4+j*2.72,5.02+random()*1.64);
  for(let j=0;j<18;j++)birch(-35.92+2.71*j,63.53,5.08+random()*1.67);
  for(let j=0;j<37;j++){
    const v=5.01+1.56*j;
    flat(rect(-16.13,-8.68,v,v+.048),y+.024,grey);
  }
  for(let j=0;j<33;j++){
    const a=-36.42+j*1.42;
    for(const v of [22.36,41.49])flat(rect(a,a+.035,v,v+6.1),y+.027,grey);
  }
  for(const a of [-14.94,-10.11])for(const v of [7,19.4,32.22,38.75,51.88,60.66]){
    gardenLamp(a,v,y);
  }
  // Three pairs of raised glazing pyramids share a dark steel curb.
  block(rect(-5.53,17.89,10.26,26.93),y,y+1.43,black,3);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    const l=-5.37+i*7.72,s=10.47+j*8.1;
    const apex=[l+3.79,y+5.11,s+3.99];
    const points=rect(l,l+7.59,s,s+7.95).map(([a,d])=>[a,y+1.43,d]);
    for(let k=0;k<4;k++){
      const a=points[k],m=points[(k+1)%4];
      b.pushTri(0,a,apex,m,k%2===0?glass:0x92a7ac);
      beam(a,apex,.114,cream);
      beam(a,m,.098,steel);
      const v=a.map((u,n)=>(u+m[n])*.5);
      beam(apex,v,.061,steel);
      const u=a.map((q,n)=>(q+apex[n])*.5),w=m.map((q,n)=>(q+apex[n])*.5);
      beam(u,w,.064,grey);
    }
  }
  const studio=rect(16.04,36.72,31.16,61.73);
  block(studio,y,y+4.76,grey,1);
  box(15.84,36.91,y+4.7,y+5.22,31,61.87,ash);
  box(16.11,36.68,y+5.18,y+5.29,31.34,61.61,steel);
  for(let j=0;j<11;j++){
    const d=31.22+3.03*j;
    box(15.88,16.14,y,y+4.83,d-.083,d+.083,black);
  }
  const p=wall(16.04,61.73,0,-1);
  for(const v of [1.35,3.72])band(p,0,30.57,y+v,y+v+.073,.107,grey);
  glow(p,0,30.57,y+4.54,y+4.67,.16);
  for(let j=0;j<3;j++){
    const u=20.91+j*5.61;
    box(u-2.02,u+2.02,y+5.22,y+6.04,34.51,48.61,ash);
    for(let k=0;k<3;k++)frustum(u,36.92+k*4.58,y+6.01,y+6.31,1.83,1.62,black,10);
  }
}
// A single folded sheet of foliage tapers from the lattice to the planter.
// The uneven silhouette changes on each post, with two smaller trailing vines.
function ivy(x,y){
  const tone=[0x386233,0x426f35,0x4d8236,0x68a042,0x637f33];
  function sprig(a,d,v,w,h,drift,rows,cols){
    let previous;
    for(let k=0;k<=rows;k++){
      const t=k/rows,centre=a+drift*t+Math.sin(8*t)*.34,points=[];
      const width=w*(.42+.52*t+.16*Math.sin(t*17));
      for(let n=0;n<=cols;n++){
        const u=n/cols*2-1;
        const z=d+.72*(1-u*u)+.62*random();
        points.push([centre+width*u*(.8+.45*random()),v+h*t+.32*random(),z]);
        if(k&&n){
          const light=Math.floor(random()*(t<.32?3:5));
          quad(previous[n-1],previous[n],points[n],points[n-1],tone[light]);
        }
      }
      previous=points;
    }
  }
  sprig(x,-61.96,y+.59,2.78,7.99,.54-random(),12,6);
  for(const q of [-1,1]){
    const v=3.1+random()*1.63;
    sprig(x+q*(1.17+random()*.62),-61.68,y+v,1.32,8.11-v,q*1.18,6,3);
  }
  for(let i=0;i<14;i++){
    const dx=random()-.5,v=y+.86+random()*7.27;
    const a=x+dx*(1.45+(v-y)*.31),d=-60.72-.66*Math.abs(dx);
    const s=.134+random()*.157;
    quad([a,v,d],[a+s,v+.45*s,d-.14],[a+.33*s,v+2*s,d-.11],[a-.54*s,v+.77*s,d],tone[i%5]);
  }
}
function cafe(a,d){
  const y=sky;
  frustum(a,d,y,y+.14,.36,.29,ash);
  beam([a,y+.12,d],[a,y+2.91,d],.064,bronze);
  // Two rings share each edge, so the lamp never flickers on the canvas.
  const at=(j,r,h)=>[a+Math.cos(j*tau/10)*r,y+h,d+Math.sin(j*tau/10)*r];
  frustum(a,d,y+.74,y+.88,.77,.77,oak,10,true);
  for(let j=0;j<10;j++){
    face([at(j,.14,2.26),at(j,1.72,2.26),at(j+1,1.72,2.26),at(j+1,.14,2.26)],186,356,1,1);
    face([at(j,1.72,2.26),at(j,1.71,2.41),at(j+1,1.71,2.41),at(j+1,1.72,2.26)],186,376,1,1);
    face([at(j,.09,.91),at(j+1,.09,.91),at(j+1,.77,.91),at(j,.77,.91)],186,366,1,1);
  }
  frustum(a,d,y+2.41,y+2.94,1.71,.11,cream,10,false,0xe6dfc7);
  for(const k of [-1,1]){
    const x=a+k*1.28;
    box(x-.34,x+.34,y+.41,y+.52,d-.32,d+.32,oak);
    face([[x-.33,y+.55,d-.31],[x-.33,y+.55,d+.31],
      [x+.33,y+.55,d+.31],[x+.33,y+.55,d-.31]],186,366,1,1);
    box(x+.31*k-.046,x+.31*k+.046,y+.5,y+1.12,d-.33,d+.33,bronze);
    box(x-.129,x+.129,y,y+.42,d-.17,d+.17,ash);
  }
  const p=wall(a,d+.092,-1,0);
  glow(p,-.093,.093,y+2.07,y+2.28,.01);
  pool(a,d,y+.033,1.89);
  hit(rect(a-1.6,a+1.6,d-.5,d+.5),y,y+1.11);
}
function trellis(){
  const y=sky,p=wall(0,-62.51,-1,0);
  const span=7.42,top=cap-.24;
  band(p,-34,34,y,top,0,bronze);
  for(let j=0;j<9;j++){
    const a=(j-4)*span;
    cm(p,a-span/2,a+span/2,y,top,.13,1,288,126,64);
    const arch=(i,d=0)=>p(a+span*.5*Math.cos(tau*i/24),y+5.72+2.52*Math.sin(tau*i/24)+d,.31);
    for(let i=0;i<12;i++)quad(arch(i),arch(i,.21),arch(i+1,.21),arch(i+1),brass);
    band(p,a-.078,a+.078,y,top,.23,bronze);
    glow(p,a-2.36,a+2.36,y+3.28,y+3.42,.44,'lobby');
    if(j===0||j===4||j===8)gardenLamp(-a,-56.42,y);
  }
  for(const sign of [-1,1])for(let i=0;i<5;i++)cafe(sign*(7.2+4.3*i),-57.88);
  for(const v of [y+3.6,top-.16]){
    sill(p,-34,34,v,.03,.86,oak);
    band(p,-34,34,v-.24,v,.86,bronze);
    sill(p,-34,34,v-.24,.03,.86,ash);
  }
  for(let j=0;j<10;j++){
    const a=(j-4.5)*span;
    beam(p(a,y,.35),p(a,top,.35),.16,brass);
    box(a-1.32,a+1.32,y,y+.53,-62.3,-60.04,bronze);
    box(a-1.21,a+1.21,y+.51,y+.63,-62.26,-60.22,ash);
    beam([a,y+.5,-61.05],[a+.18,top-.32,-61.47],.12,oak);
    ivy(a,y);
    hit(rect(a-1.33,a+1.33,-62.37,-60.04),y,top);
  }
  hit(rect(-38.1,39.3,-65.09,-62.28),y,top);
}
function skyPark(){
  const y=sky;
  trellis();
  const inner=wall(0,-40.09,1,0);
  panel(inner,-33,33,y,y+4.02,.052,1,66);
  for(let j=0;j<26;j++){
    const a=-33+j*2.63;
    band(inner,a,a+.1,y,y+4.12,.19,black);
  }
  for(const a of [-34.7,34.7]){
    block(rect(a-3.71,a+3.71,-57.4,-40),y,y+5.64,grey,1);
    box(a-3.78,a+3.78,y+5.54,y+6.14,-57.51,-39.96,ash);
    glow(inner,a-3.67,a+3.67,y+5.56,y+5.72,17.49);
  }
  for(const a of [-29.1,-10.02,10.02,29.1])for(const q of [-51.34,-44.23])gardenLamp(a,q,y);
  // Curving lawn islands, each with a separate flush stepping path.
  const centre=a=>-48.25+2.04*Math.sin(.24*a);
  for(const a of [-20,0,20]){
    const path=[];
    for(let i=0;i<48;i++){
      const t=i*tau/48;
      path.push([a+8.6*Math.cos(t),-48.37+5.17*Math.sin(t)]);
    }
    flat(path,y+.026,green);
    for(let j=-12;j<=12;j++){
      const u=a+.624*j;
      const t=Math.atan(.49*Math.cos(.24*u));
      const P=(x,z)=>[u+x*Math.cos(t)-z*Math.sin(t),centre(u)+z*Math.cos(t)+x*Math.sin(t)];
      const w=.92+.35*random();
      flat([P(-.173,-w),P(.173,-w),P(.173,w),P(-.173,w)],y+.056,cream);
    }
    for(let j=0;j<4;j++){
      const u=a-4.8+3.27*j,m=centre(u);
      const d=m>-48.62?-51.3:-45.17;
      frustum(u,d,y+.02,y+.28,1.06,.97,bronze,9);
      shrub(u,d,y+.27,.8+random()*.43,.87+random()*1.31);
    }
  }
}
function garden(){
  skyPark();
  birchCourt();
}
function distant(){
  farBox(-.68,0,-8,81.92,patio+8,134.3,grey);
  farBox(.2,-31.64,patio,80,cap-patio,69.5,0x83524c);
  farBox(0,-66.91,dining,78,sky-dining,1.43,glass,1);
  farBox(39.75,-33.41,dining,1.72,sky-dining,64.6,glass,1);
  farBox(-.4,-19.25,cap,46,top-cap,26.4,steel);
  farBox(.34,65.72,patio,79,1.16,1.89,cream);
  farBox(23.57,40.61,patio,26.3,4.73,46,ash);
  farBox(2,17.1,patio,21,5,21,glass);
  farBox(-17.13,49.2,patio,38,1.29,20,green);
  farBox(-36.86,35.61,patio,3.83,6.1,47.5,green);
}
lower();
frontage();
mechanical();
garden();
distant();
await write({id,gu:'충북 청주시',dem:59,top,plan,radius:89,treeRadius:26,plat,
  assetName:'Department store in Bokdae-dong, Cheongju (청주 복대동 백화점)',
  name:'현대백화점 충청점',title:'Hyundai Department Store Chungcheong',
  notes:'Original exterior by scripts/gen-cheongju-bokdae-store.mjs. OpenStreetMap contributors (ODbL), way 469009862. Estimated levels, service equipment, lighting and garden layout. Original prints. See audit/regional-landmarks/cheongju-bokdae-store.md.'});
