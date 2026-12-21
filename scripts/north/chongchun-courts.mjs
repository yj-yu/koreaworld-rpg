// Models along the southern approach to Chongchun Street and the sports
// equipment works. All measurements in local metres. The entrances face +Z.
import { PI, sin, cos, TAU, tint } from './model-kit.mjs';
import { white, chalk, rim, dark, brass, steel, pair, panel, patch, band,
  roundel, door, sconce, stairs, rail, strip, border, shrub } from './sport-kit.mjs';

const claret=0x77383a,almond=0xece4d8,concrete=0xb4b0a4;
function slab(m,x,z,w,d,y,h,c,roof=concrete){
  m.box(x,z,w,d,y,h,c,0,1,1,roof);
  m.loft(x,z,w,d,h,y);
}
function glass(m,x,z,w,y,h,n,cell){
  const bay=w/n;
  if(!m.near)return panel(m,x,z,w,y,h,white,cell);
  for(let i=0;i<n;i++){
    panel(m,x-w/2+bay*(i+.5),z,bay,y,h,white,cell);
    if(i)m.box(x-w/2+bay*i,z+.043,.122,.139,y,h,0x384345);
  }
}
function bed(m,x,z,w,d){
  strip(m,x,z,w,d,.11,0x788943);
  m.rect(x,z,w,d,.58);
}
function lantern(m,x,z){
  m.disc(x,z,.19,-.33,.48,0x575552,7);
  m.disc(x,z,.085,.45,2.92,dark,6);
  m.beam([x-.62,2.42,z],[x+.62,2.42,z],.075,dark);
  for(const s of pair){
    const a=x+s*.54;
    m.ring(a,z,.06,.06,2.43,.167,.167,2.69,dark,8);
    m.ring(a,z,.113,.113,2.67,.273,.273,2.94,white,9,null,0,7);
    m.ring(a,z,.273,.273,2.94,.101,.101,3.18,white,9,rim,0,7);
  }
  m.rect(x,z,.33,.33,3.17);
}

// The front is suspended between four tall fins. The outer two reach
// the ground well behind the doors. A narrow diagonal cuts each flank.
function fin(m,x,outer){
  const s=x<0?-1:1,w=outer?.98:.72;
  const base=outer?9.1:17.06,low=outer?11.98:10.67;
  const a=outer?-35.71:-24.14,end=36.02,h=outer?27.34:26.83;
  const v=(t,p)=>[x+t*w*.5,p[1],p[0]];
  const A=[a,-.68],B=[base,-.68],C=[end,low],D=[end,h],E=[a,outer?17.02:18.13];
  const corners=[A,B,C,D,E];
  for(const t of pair){
    m.face(v(t,A),v(t,B),v(t,C),v(t,D),almond);
    m.tri(v(t,A),v(t,D),v(t,E),almond);
  }
  for(let i=0;i<5;i++){
    const p=corners[i],q=corners[(i+1)%5];
    m.face(v(-1,p),v(-1,q),v(1,q),v(1,p),i===1?claret:i===3?0x957c73:almond);
  }
  if(!m.near)return;
  // Approximate the rake of the undercroft in the collision rings too.
  m.rect(x,(base+a)*.5,w,base-a,21.24);
  const n=12,d=(end-base)/n;
  for(let i=0;i<n;i++)m.loft(x,base+(i+.5)*d,w,d+.012,
    h-(h-E[1])*(end-base-(i+.5)*d)/(end-a),-.68+(low+.68)*i/n);
  for(const t of pair){
    const u=x+t*(w/2+.031);
    m.face([u,-.63,base],[u,low,end],[u,low+2.14,end],[u,-.63,base-4.6],claret);
  }
  if(!outer)return;
  const u=x+s*(w/2+.063);
  m.face([u,2.49,-19.25],[u,21.38,32.91],[u,21.98,32.91],[u,3.09,-19.25],dark);
  for(let i=0;i<9;i++){
    const z=-31.17+7.41*i,y=17.02+(h-17.02)*(z-a)/(end-a);
    m.beam([u,Math.max(.12,(z-base)*.47+1.91),z],[u,y,z],.052,0xbab2a2);
  }
  m.frame(u,24.11,-s*PI/2,()=>roundel(m,0,.325,18.51,1.73,.37,0x795839,9,26));
}

export function handballHall(m){
  slab(m,-.54,-4.79,75.2,59.51,-1.27,21.79,claret,0xc87158);
  slab(m,-.54,.29,76.13,68.33,21.77,22.84,almond,0xd07159);
  for(const s of pair){
    fin(m,-.54+37.71*s,true);
    fin(m,-.54+25.1*s,false);
    const x=-.54+s*31.4;
    glass(m,x,25.05,11.92,.48,19.54,2,1);
    m.box(x,25.35,12.02,.74,6.07,7.37,almond);
    m.box(x,30.2,11.98,10.61,19.43,22.81,almond,0,1,1,0xb85b47);
    if(!m.near)continue;
    m.loft(x,30.2,11.98,10.61,22.81,19.43);
    m.box(x,25.71,11.98,.178,6.98,7.25,claret);
    for(const dx of [-2.94,0,2.94])door(m,x+dx,25.21,2.69,.48,3.39,dark);
    for(const t of pair)sconce(m,x+t*5.07,25.24,2.18);
    stairs(m,x,25.06,11.84,8.19,3,.43,.16);
    const foot=-.54+s*23.94;
    m.box(foot,27.11,2.41,4.96,-.54,6.43,claret);
    m.rect(foot,27.11,2.41,4.96,6.43);
    for(let j=0;j<3;j++){
      const z=28.14+2.64*j;
      m.box(x,z,1.07,.71,19.27,19.48,dark);
      m.face([x-.42,19.24,z-.26],[x+.42,19.24,z-.26],
        [x+.42,19.24,z+.26],[x-.42,19.24,z+.26],white,7);
    }
  }
  // The two rows of glass doors are set back from the central bay. Its
  // lower face slopes outward, above a line of small square windows.
  const c=-.54;
  slab(m,c,29.57,49.52,9.43,11.33,19.96,almond);
  for(const t of pair){
    const x=c+t*24.75;
    m.tri([x,6.17,24.82],[x,11.37,34.29],[x,11.37,24.82],claret);
  }
  m.face([c-24.74,6.17,24.84],[c+24.74,6.17,24.84],
    [c+24.74,11.36,34.34],[c-24.74,11.36,34.34],0xc4b39d);
  panel(m,c,34.34,48.26,14.73,17.23,0x642d2c);
  patch(m,c,25.07,43,2.04,4.83,white,11,16,8);
  if(!m.near)return;
  for(let j=0;j<8;j++)m.rect(c,25.62+j*1.163,49.48,1.18,11.51,6.28+.641*j);
  for(const h of [11.38,12.1,12.84,13.56,14.33,17.56,19.12,22.45]){
    const z=h>20?34.63:34.43;
    m.box(c,z,49.61,.22,h,h+.147,0xb09987);
    m.box(c,z+.08,49.62,.24,h+.11,h+.254,rim);
  }
  for(let j=0;j<9;j++){
    const x=c+(j-4)*5.37;
    m.box(x,34.49,.21,.32,14.57,17.62,almond);
    if(j<8)for(let b=1;b<6;b++)panel(m,x+2.54,34.402,4.92,
      14.73+b*.367,14.77+b*.367,0x46272a);
  }
  for(const x of [-25.49,24.42]){
    m.beam([x,10.86,35.93],[x,-.24,17.7],.41,claret);
    m.disc(x,35.91,.087,26.5,27.29,steel,5);
  }
  m.box(c,-34.83,74.41,.51,19.04,20.12,almond);
  m.frame(c,-34.54,PI,()=>{
    panel(m,0,.093,66.18,6.37,14.25,white,1);
    for(let j=-7;j<=7;j++)band(m,4.56*j,.13,.44,.71,1.37,18.83,almond);
    for(const j of [-1,0,1])door(m,j*4.37,.21,3.86,3.048+j*.08,3.19);
  });
  for(let j=-9;j<=9;j++){
    const x=c+j*3.89;
    m.box(x,0,.153,66.52,22.81,22.94,0xad5747);
  }
  // Low planting and twin globes along the two paved side approaches.
  bed(m,c,48.18,47.82,17.75);
  blooms(m,c,43.21,33.69,true);
  for(let i=-4;i<=4;i++)shrub(m,c+4.21*i,44.7,.14,1.18+.49*cos(3.5*i),i);
  for(const s of pair){
    planeTree(m,c+s*19.56,43.71,4.69,false);
    planeTree(m,c+s*9.53,40.57,4.13,false);
    border(m,c+s*16.91,39.92,12.23,1.74,.145);
    border(m,c+s*20.45,56.22,6.41,1.52,.145);
    lantern(m,c+s*23.36,52.61);
    lantern(m,c+s*23.36,41.93);
  }
}

// Small flower beds behind the paths, based on the July view. Mature
// trees have trunk paint and the young ones have three wooden braces.
function planeTree(m,x,z,size,braced){
  const h=size*.54,r=size*.026;
  m.ring(x,z,r*1.32,r*1.32,-.37,r,r,h,0x60513d,7);
  m.disc(x,z,r*1.37,.047,1.16,0xcac7b4,7);
  for(let i=0;i<3;i++){
    const a=i*TAU/3+z*.031,c=cos(a),s=sin(a);
    const u=x+h*.32*c,v=z+h*.32*s;
    m.beam([x,h*.49,z],[u,h*1.14,v],r*.94,0x5f503b);
    if(braced)m.beam([x+c*.69,.06,z+s*.69],[x+c*.05,1.6,z+s*.05],.074,0x958365);
    m.foliage(()=>{
      const b=size*(.213+.02*i),w=b*1.07,y=h+i*.21;
      m.ring(u,v,b*.54,b*.57,y-b*.43,w,b,y,0x405832,7,null,a);
      m.ring(u,v,w,b,y,b*.77,b*.74,y+b*.72,0x57723d,7,null,a);
      m.ring(u,v,b*.77,b*.74,y+b*.72,b*.34,b*.31,y+b*1.1,0x71944b,7,0x87a353,a);
    });
  }
  m.rect(x,z,r*2.4,r*2.4,h);
}
// Yellow flowers with angled leaves, heads turned towards both walks.
function blooms(m,x,z,w,red=false){
  m.box(x,z,w,1.18,.13,.225,0x66533d);
  m.foliage(()=>{
    const n=Math.ceil(w/.38);
    for(let i=0;i<n;i++){
      const u=x+w*((i+.5)/n-.5),v=z+.354*cos(i*13.82);
      const h=.91+.12*sin(i*2.21+z)+.116*cos(i*11.57);
      const petal=red?(i%3?0xcc4236:0xff907a):(i%4?0xffbf29:0xffde67);
      m.face([u-.12,.21,v-.14],[u+.12,.21,v-.03],[u+.034,h-.05,v],[u-.034,h+.05,v],0x617436);
      for(const t of pair){
        m.tri([u-.14*t,.22,v-.16],[u+.17*t,.25,v+.18],
          [u+.37*t,h-.163,v-.24*t],t>0?0x879843:0x506533);
        m.tri([u,h-.094,v],[u+.22*t,h+.017,v-.022],
          [u,h+.15,v+.051*t],petal);
        m.tri([u,h-.094,v],[u-.038*t,h+.018,v+.18*t],
          [u,h+.15,v+.051*t],t>0?petal:tint(petal,.84));
      }
    }
  });
}
// The August photograph shows two lines of young pines at the entrance.
function pine(m,x,z,h,k){
  m.ring(x,z,.082,.082,-.48,.036,.036,h*.91,0x71513c,6);
  for(let i=0;i<5;i++){
    const a=i*2.4+k,b=h*(.325-.036*i),r=b*.59;
    const u=x+b*.8*cos(a),v=z+b*.8*sin(a),y=h*(.34+i*.158);
    m.beam([x,y-h*.121,z],[u,y,v],.047,0x614534);
    m.ring(u,v,r*.41,b*.25,y-.21,r,b*.54,y,0x314a2b,6,null,a);
    m.ring(u,v,r,b*.54,y,r*.55,b*.247,y+.26,0x466038,6,0x556f39,a);
  }
  m.rect(x,z,.22,.22,h*.87);
}

// A two-storey blue glass front under a white metal roof with gently
// lifted ends. The central stair follows the mapped path and doorway.
export function basketballHall(m){
  const x=-1.46,wall=32.19;
  slab(m,-.51,-.18,80.41,64.74,-1.43,14.06,0xb39068,0xaea69a);
  slab(m,-.51,0,86.92,70.66,13.73,18.71,0xe4dfd2,0xf8f6ec);
  for(const s of pair){
    const u=x+s*21.1;
    glass(m,u,wall+.064,29.32,.61,5.26,5,2);
    glass(m,u,wall+.064,29.32,7.63,12.07,5,2);
    if(!m.near)continue;
    for(let i=0;i<=5;i++){
      const a=u+(i-2.5)*5.82;
      band(m,a,wall+.27,.8,.68,-.89,13.77,0xb09370);
      m.rect(a,wall+.27,.8,.68,13.77);
    }
    for(const h of [.56,5.43,7.41,12.19])m.box(u,wall+.17,29.4,.49,h-.104,h+.12,concrete);
    for(let j=-2;j<=2;j++)m.box(u+j*5.82,wall+.28,4.62,.52,5.53,7.24,0xb28c65);
    m.frame(-.51+s*40.205,-.18,-s*PI/2,()=>{
      glass(m,0,.082,57.51,7.64,11.98,9,2);
      for(let i=0;i<10;i++)band(m,(i-4.5)*6.39,.124,.76,.34,1.28,13.65,0xc4a17b);
      glass(m,0,.093,12.14,2.87,6.98,2,1);
      // The two side paths reach different elevations on the hill.
      for(const j of pair)door(m,j*1.55,.16,2.86,(s>0?1.02:.91)+.034*s*j,2.96);
      m.box(0,1.18,11.41,2.43,5.02,5.46,almond);
      m.loft(0,1.18,11.41,2.43,5.46,5.02);
    });
  }
  const y=stairs(m,x,wall+.22,13,3.37,4,.394,.162);
  glass(m,x,wall+.111,12,7.63,12.07,2,2);
  glass(m,x,wall+.118,12,y,5.16,2,1);
  band(m,x,wall+1.96,14.39,4.05,5.33,6.49,almond);
  m.loft(x,wall+1.96,14.39,4.05,6.49,5.33);
  for(const end of pair){
    m.frame(-.51,end*35.31,end<0?PI:0,()=>{
      for(const s of pair){
        const a=40.95*s,b=43.46*s;
        m.face([a,18.65,0],[b,18.65,0],[b,19.62,0],[a,18.9,0],chalk);
      }
      m.box(0,.116,83.47,.212,18.41,18.96,0x9a958a);
      m.box(0,.097,86.95,.21,13.63,14.14,0x8e8d87);
    });
  }
  if(!m.near)return;
  for(const s of pair){
    const a=-.51+42.32*s;
    m.box(a,0,2.17,70.59,18.63,19.61,almond);
    m.loft(a,0,2.17,70.59,19.61,18.63);
    for(const z of [-33.82,33.82])m.box(a,z,2.42,.41,13.82,19.42,0x9d998f);
    sconce(m,x+s*5.34,wall+.31,2.66);
    m.box(x+s*5.94,wall+2.78,.74,.74,y,5.39,0xb3a289);
    m.rect(x+s*5.94,wall+2.78,.74,.74,5.39);
  }
  for(const u of [-3.03,0,3.03])door(m,x+u,wall+.3,2.7,y,3.3);
  for(let j=-14;j<=14;j++){
    m.box(-.51+j*2.85,0,.065,70.39,18.64,18.758,0xcac5bb);
    m.box(-.51+j*2.85,35.39,.043,.117,14.11,18.48,0xd1ccc3);
  }
  m.frame(-.51,-32.58,PI,()=>{
    glass(m,0,.068,71.91,6.7,11.49,12,2);
    for(const t of pair){
      band(m,t*15.73,.14,14.4,.52,.69,7.26,concrete);
      for(const j of pair)door(m,t*15.73+1.76*j,.46,3,1.56,3.48);
    }
  });
  for(const s of pair){
    const a=x+s*26.96;
    bed(m,a,48.92,31.91,22.64);
    blooms(m,a,42.31,29.38);
    blooms(m,a,44.42,29.38);
    for(let i=0;i<4;i++)planeTree(m,a+(i-1.5)*8.52,54.77,4.66+.61*cos(i+3*s),i%2===0);
    border(m,a,58.88,24,1.16,.17);
    lantern(m,x+s*8.17,46.94);
  }
}

// A small trolley by the equipment works. The ball panels are made by
// cutting one third off each edge of an icosahedron. Each cut vertex
// becomes a pentagon, each old triangle becomes a hexagon.
function football(m,x,y,z,r){
  const phi=(1+Math.sqrt(5))*.5,v=[];
  for(const s of pair)for(const t of pair)v.push([0,s,t*phi],[s,t*phi,0],[t*phi,0,s]);
  const unit=([a,b,c])=>Math.hypot(a,b,c);
  const add=(a,b,t=1)=>a.map((u,i)=>u+t*b[i]);
  const norm=r/Math.hypot(1/3,phi);
  const place=p=>add([x,y,z],p,norm);
  const adjacent=v.map(a=>v.flatMap((b,i)=>Math.abs(unit(add(a,b,-1))-2)<.01?[i]:[]));
  const point=(a,b)=>place(v[a].map((t,i)=>(t*2+v[b][i])/3));
  for(let i=0;i<12;i++)for(const j of adjacent[i])for(const k of adjacent[i]){
    if(j>=k||!adjacent[j].includes(k))continue;
    const u=point(i,j),a=point(i,k);
    m.tri(u,a,place(v[i].map(t=>t*(2+1/Math.sqrt(5))/3)),0x263441);
    if(i>j)continue;
    const p=[u,point(j,i),point(j,k),point(k,j),point(k,i),a];
    for(let n=1;n<5;n++)m.tri(u,p[n],p[n+1],0xf4eee0);
  }
}
function basket(m,x,y,z,r){
  function point(i,j){
    const a=i*PI/6,b=(j-3)*PI/6;
    return [x+r*cos(a)*cos(b),y+r*sin(b),z+r*sin(a)*cos(b)];
  }
  for(let i=0;i<12;i++)for(let j=0;j<6;j++){
    const u=i/12,v=j/6,a=(i+1)/12,b=(j+1)/6;
    const p=point(i,j),q=point(i+1,j),s=point(i+1,j+1),t=point(i,j+1);
    if(j>0)m.tri(p,q,t,white,12,[[u,v],[a,v],[u,b]]);
    if(j<5)m.tri(q,s,t,white,12,[[a,v],[a,b],[u,b]]);
  }
}
function cart(m){
  const paint=0x517065;
  for(const s of pair)for(const t of pair){
    const u=s*.86,v=t*.377;
    m.frame(u,v,t>0?0:PI,()=>{
      roundel(m,0,.06,.134,.117,.12,dark,0,10);
      roundel(m,0,.074,.134,.041,.03,steel,0,7);
    });
    m.beam([u,.216,v],[u,1.08,v],.034,paint);
  }
  for(const h of [.243,.697]){
    m.box(0,0,1.91,.89,h,h+.052,paint);
    for(const s of pair){
      m.beam([-.93,h+.141,.406*s],[.93,h+.141,.406*s],.027,steel);
      m.beam([.9*s,h+.141,-.426],[.9*s,h+.141,.426],.03,paint);
    }
  }
  for(const s of pair)m.beam([-.86,.86,.38*s],[-1.16,1.152,.38*s],.038,paint);
  m.beam([-1.16,1.152,-.38],[-1.16,1.152,.38],.057,dark);
  for(let i=-2;i<=2;i++){
    football(m,.32*i,.417,.207,.129);
    basket(m,.32*i,.876,.205,.122);
    football(m,.32*i,.874,-.132,.129);
  }
  m.rect(-.08,0,2.09,.9,1.16);
}

// The ring around the small court and the long freestanding return are
// in the same OSM relation. The gap on the right stays open to the yard.
export function sportsFactory(m){
  function shop(x,z,w,d,top){
    slab(m,x,z,w,d,-2.73,top,0xcecabc,0x628989);
    for(let i=0;i<4;i++){
      const s=i>1?-1:1,side=i%2,t=side?w:d,u=side?d:w;
      m.frame(x+(side?s*t*.5:0),z+(side?0:s*t*.5),-i*PI/2,()=>{
        if(!m.near){
          panel(m,0,.074,u-.93,top-3.92,top-1.71,white,13);
          return;
        }
        const n=Math.max(1,Math.round(u/8.75));
        glass(m,0,.07,u-.88,top-3.99,top-1.74,n,13);
        m.box(0,.084,u+.13,.36,top-.45,top-.234,concrete);
        m.box(0,.119,u+.23,.47,top-.24,top+.049,0x527676);
        for(let j=0;j<=n;j++){
          const v=(u-.49)*(j/n-.5);
          m.box(v,.122,.327,.42,.83,top-.62,almond);
        }
      });
    }
  }
  shop(-20.31,-9.08,20.94,113.86,14.08);
  shop(14.04,24,6.27,55.86,12.46);
  shop(.49,7.56,20.68,22.73,12.38);
  shop(-8.73,28,2.67,17.93,12.38);
  shop(14.19,-33.18,48.48,14.06,11.74);
  shop(31.63,5.54,13.68,91.59,10.03);
  slab(m,-6.91,43.61,47.59,13.62,-1.76,13.96,almond,0x6a9293);
  const c=-6.9,doorX=-3.31;
  m.box(c,51.067,47.65,1.76,-.89,9.27,0xd28350);
  m.rect(c,51.067,47.65,1.76,9.27);
  patch(m,c,52.016,47.62,.31,9.24,white,15,58,10);
  glass(m,-6.19,50.53,38.52,10.26,12.97,5,13);
  glass(m,7.71,52.089,17.86,5.74,8.06,2,13);
  glass(m,-18.38,52.117,23.72,1.01,4.79,3,1);
  glass(m,8.73,52.135,15.15,.59,3.27,2,1);
  band(m,-18.74,53.14,25.93,2.35,4.84,6.7,almond);
  m.loft(-18.74,53.14,25.93,2.35,6.7,4.84);
  if(!m.near)return;
  for(let i=0;i<3;i++){
    const x=doorX+(i-1)*2.52;
    panel(m,x,52.12,1.18,5.43,7.86,white,13);
    door(m,x,52.18,2.44,.024,3.57,steel);
  }
  for(const s of pair){
    const x=doorX+s*4.16;
    band(m,x,52.95,.69,2.1,-.58,4.91,almond);
    m.rect(x,52.95,.69,2.1,4.91);
    sconce(m,x,54.08,2.16);
  }
  for(const x of [-28.04,-20.53,-12.41,4.53,9.74,15.23]){
    band(m,x,52.43,.51,.79,-.62,4.93,almond);
    m.rect(x,52.43,.51,.79,4.93);
  }
  band(m,doorX,53.18,9.16,2.29,3.68,4.93,chalk);
  m.loft(doorX,53.18,9.16,2.29,4.93,3.68);
  m.box(c,51.84,47.66,.68,9.19,9.38,0x8e5937);
  m.box(c,50.28,48.12,.86,13.67,13.98,0x658289);
  panel(m,8.54,52.165,12.96,3.58,4.62,white,10);
  band(m,6.54,59.01,3.19,1.61,-.71,2.42,almond);
  m.rect(6.54,59.01,3.19,1.61,2.42);
  panel(m,6.54,59.876,2.93,.55,2.26,white,8);
  m.box(6.54,59.01,3.24,1.67,2.4,2.48,concrete);
  for(const s of pair){
    const x=-3.55+s*6.88;
    rail(m,x,59.47,3.24,.01);
    strip(m,x+s*9.91,62.45,13.29,10.51,.117,0x749551);
    for(let i=0;i<4;i++){
      pine(m,x+s*(4.65+i*3.41),61.63,2.97+.35*sin(i*2+s),i);
      pine(m,x+s*(4.31+i*3.25),65.54,2.83+.4*cos(i*2+s),i+s);
    }
    // Leave the service road and a clear path through the gate.
    const a=x+s*.56;
    m.box(a,64.87,2.01,9.59,-.67,.091,concrete,5);
    m.rect(a,64.87,2.01,9.59,.091);
    m.box(a-s*1.014,64.87,.173,9.59,-.57,.142,0xbdb2a4);
    for(let i=0;i<8;i++)m.box(a,61.27+1.08*i,1.97,.023,.081,.101,0x9a9187);
    if(s>0)continue;
    m.box(a+.73,68.55,.384,.722,.094,.103,dark);
    for(let i=0;i<6;i++)m.box(a+.73,68.24+i*.12,.411,.037,.102,.118,steel);
  }
  m.frame(11.67,55.62,-.29,()=>cart(m));
  // The loading wing has its own doors and a louvred roll-up gate.
  for(const s of pair)door(m,31.62+s*4.56,51.61,2.11,.036,3.2);
  panel(m,31.63,51.7,6.18,.04,4.52,0x87908e,14);
  m.box(31.61,52.44,7.32,2.12,4.58,5.07,almond);
  m.loft(31.61,52.44,7.32,2.12,5.07,4.58);
}
