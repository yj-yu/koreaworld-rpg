// Station Square. Upper glazing runs continuously around the two
// short facets between the straight shopfront and Changgwang Street.
import { PI, hypot, tint } from './model-kit.mjs';
import { pair, panel, patch, sconce, stairs, shrub, white } from './sport-kit.mjs';

const ice=0xf0f2ed, cement=0xd2d3ce, grout=0xb9bdb6, ash=0x817d77;
const steel=0x858c90, slate=0x4b5356, blue=0x325a71, iron=0x263a42;
const garnet=0x983134, pearl=0xf5eddb, bronze=0xab773a, graphite=0x242930;
const tile=.61, soffit=4.57, roof=16.49, pitch=58.4/12, shop=29.8;
const bay=i=>-32.6+(i+.5)*pitch;
const front=[[-32.6,29.8],[-7.56,29.8],[25.8,29.8],[34.2,27.5],[41.1,22.3],[61.8,-7.6]];
const back=[[-32.94,12.9],[-7.9,12.9],[21.4,12.9],[23.4,11.95],[25.4,11],[46.3,-18.4]];
const heel=[[-34.2,-47.2],[-9.1,-47.2]];
function edge(m,[x,z],[u,v],draw){
  m.frame((u+x)/2,(v+z)/2,Math.atan2(v-z,u-x),()=>draw(hypot(u-x,v-z)));
}
function mass(m,p,y,t,c,top,low){
  const xy=h=>p.map(([x,z])=>[x,h,z]);
  m.face(...xy(t),top);
  if(y>0)m.face(...xy(y).reverse(),tint(c,.84));
  const a=xy(y),b=xy(t);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(a[i],a[j],b[j],b[i],c);
  }
  if(!m.near)return;
  if(low!=null)(m.lofts??=[]).push(m.obstacles.length);
  // Both floor slabs are trapezoids. Use the same diagonal as the mesh.
  if(t===tile)return m.incline([...p].reverse(),t,t);
  m.block([...p].reverse(),t,low);
}
function shell(m){
  for(let i=0;i<5;i++){
    const p=[front[i],front[i+1],back[i+1],back[i]];
    if(i<2){
      mass(m,p,-.96,tile,grout,0xdddcd4);
      mass(m,p,soffit,roof,ice,0xb3b7b4,soffit);
    }else{
      mass(m,p,-.96,roof,cement,0xb3b7b4);
      if(m.near){
        (m.lofts??=[]).push(m.obstacles.length);
        m.block([...p].reverse(),roof,roof-.31);
      }
    }
  }
  const west=[...back.slice(0,2),heel[1],heel[0]];
  mass(m,west,-.96,roof,ice,0xb3b7b4);
  if(m.near){
    (m.lofts??=[]).push(m.obstacles.length);
    m.block([...west].reverse(),roof,roof-.31);
  }
}

// Three banks of four-light windows above the display cases. The vertical
// ribs continue along the outside curve. A few of the sashes hold coolers.
function exterior(m,a,b,n,direction){
  edge(m,a,b,w=>{
    const bay=w/n;
    m.box(0,.04,w+.09,.32,roof-.46,roof-.19,cement);
    if(m.near){
      m.box(0,.02,w+.21,.49,roof-.26,roof+.056,ice);
      m.box(0,.046,w+.06,.21,4.51,4.83,grout);
      patch(m,0,.028,w,4.85,roof-.48,white,3,w/1.2,6);
      for(let i=0;i<=n;i++){
        const x=(i-n/2)*bay;
        m.box(x,.078,.209,.206,4.47,roof-.34,grout);
        m.box(x,.148,.156,.147,4.62,roof-.35,ice);
      }
    }
    for(let i=0;i<n;i++){
      const x=bay*(i-(n-1)/2);
      const span=bay*(direction<2?.746:.68);
      for(let floor=0;floor<3;floor++){
        const y=5.22+3.617*floor;
        if(direction===3&&(i===0||i===n-1))continue;
        const k=(i*7+floor*11+direction*9);
        panel(m,x,.062,span,y,y+2.356,white,m.near&&k%7===2?2:1);
        if(!m.near)continue;
        m.box(x,.088,span+.25,.207,y-.112,y+.042,cement);
        if(direction>1)continue;
        m.box(x,.066,span+.12,.132,y+2.347,y+2.445,grout);
        m.box(x,.095,.058,.105,y,y+2.344,steel);
        if(k%13===5||k%19===0){
          const u=x+span*.29;
          m.box(u,.281,.754,.564,y-.068,y+.628,0xe8e5d9);
          panel(m,u,.573,.684,y+.025,y+.56,white,13);
          m.box(u+.294,.292,.052,.51,y-.178,y-.072,slate);
        }
      }
    }
  });
}
function elevations(m){
  exterior(m,front[0],front[2],12,0);
  for(let i=2;i<5;i++)exterior(m,front[i],front[i+1],i===4?7:2,1);
  exterior(m,front[5],back[5],4,2);
  exterior(m,back[5],back[4],7,3);
  exterior(m,back[2],back[1],6,2);
  exterior(m,back[1],heel[1],11,3);
  exterior(m,heel[1],heel[0],5,3);
  exterior(m,heel[0],front[0],15,2);
}

function shutters(m,w,n){
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*w/n;
    if(i%3===1||i===0){
      panel(m,x,.048,3.1,.29,3.38,white,15);
      m.box(x,.121,3.43,.319,3.35,3.63,slate);
    }else panel(m,x,.084,2.71,1.85,3.4,white,1);
  }
  m.box(0,.074,w,.21,-.92,.29,ash);
}
function base(m){
  if(!m.near)return;
  for(const [a,b,n] of [
    [front[5],back[5],4],[back[5],back[4],7],[back[1],heel[1],11],
    [heel[1],heel[0],5],[heel[0],back[0],11]
  ])edge(m,a,b,w=>shutters(m,w,n));
  // The turning shopfront continues as shallow vitrines. The metal
  // fascia sits just above the recessed top lights in the street views.
  for(let i=2;i<5;i++)edge(m,front[i],front[i+1],w=>{
    patch(m,0,.029,w,.11,4.46,grout,3,w/1.31,2);
    const n=i===4?7:2;
    for(let j=0;j<n;j++){
      const x=(j-(n-1)/2)*w/n;
      const glass=w/n-.67;
      const cell=[2,6,1,4,6,2,1][j%7];
      panel(m,x,.064,glass,1.24,3.95,white,cell);
      m.box(x,.105,glass+.09,.143,1.109,1.242,cement);
      m.box(x,.09,.062,.101,1.152,3.944,steel);
    }
    m.box(0,.276,w+.09,.56,4.142,4.746,ice);
  });
  edge(m,back[4],back[2],w=>shutters(m,w,1));
}
function roofline(m){
  // Set back from the square. No sign is projected above the front cornice.
  for(const [x,z,w,d,t] of [[-21.1,-21.1,17.55,30.32,20.55],[-21.11,10.92,6.18,5.64,19.41],[41.53,4,4.66,4.96,19.54]]){
    m.box(x,z,w,d,roof-.12,t,grout,0,1,1,steel);
    m.loft(x,z,w,d,t,roof-.12);
    if(!m.near)continue;
    for(const a of [0,PI])m.frame(x,z,a,()=>{
      m.box(0,d/2,w+.19,.21,t-.176,t+.04,ice);
      if(d<8)panel(m,0,d/2+.05,1.47,roof+.036,roof+2.42,white,15);
      else patch(m,0,d/2+.05,w-.68,roof+.42,roof+3.266,white,1,4,1);
    });
    for(const s of pair){
      m.box(x+w*s/2,z,.193,d,t-.17,t+.04,ice);
      if(d>8)m.frame(x+s*w/2,z,-s*PI/2,()=>patch(m,0,.024,d-.81,roof+.42,roof+3.266,white,1,7,1));
    }
  }
  if(!m.near)return;
  for(const x of [-16.37,-12.28,6.78,10.87]){
    m.box(x,18.6,2.64,3.36,roof-.09,17.74,grout,0,1,1,ice);
    m.loft(x,18.6,2.64,3.36,17.74,roof-.09);
    panel(m,x,20.31,2.36,16.84,17.54,white,15);
    for(const z of [17.87,19.33]){
      m.disc(x,z,.668,17.73,17.91,steel,10);
      m.disc(x,z,.56,17.9,17.93,slate,10);
    }
  }
}

function wall(m,x,z,w,d,y=tile,h=soffit){
  m.box(x,z,w,d,y,h,cement,3,1.31,1.86);
  if(y<=tile)m.rect(x,z,w,d,h);
}
function sign(m,x,z,w,y,t,cell,back=false){
  m.box(x,z,w,.128,y,t,steel);
  panel(m,x,z+.119,w-.048,y+.044,t-.05,white,cell);
  if(back)m.frame(x,z,PI,()=>panel(m,0,.119,w-.048,y+.044,t-.05,white,cell));
}
function doors(m,i){
  const x=bay(i);
  const n=i===2?4:3, rise=i===2?.171:.133;
  stairs(m,x,shop,5.71,1.34,n,.392,rise,tile-n*rise);
  for(const s of pair){
    const a=x+s*1.827;
    m.box(a,shop-.32,.722,.118,tile,3.46,blue);
    panel(m,a,shop-.237,.648,tile+.24,3.38,white,1);
    m.rect(a,shop-.32,.722,.118,3.46);
    for(const b of pair)m.box(a+b*.366,shop-.298,.093,.127,tile,3.46,steel);
    // One leaf rests against the return on either side of the opening.
    m.frame(x+s*1.409,shop-.91,-s*PI/2,()=>{
      m.box(0,0,1.177,.093,tile,3.35,ice);
      panel(m,0,.058,1.048,tile+.25,3.23,white,1);
      m.box(s*.416,.116,.062,.078,1.59,2.06,bronze);
      m.rect(0,0,1.177,.093,3.35);
    });
  }
  wall(m,x,shop-.23,pitch-.37,.48,3.43,soffit);
  m.box(x,shop-.036,4.311,.154,3.237,3.53,blue);
  panel(m,x,shop+.058,4.25,3.26,3.48,white,7);
  m.box(x,shop+.61,5.52,1.463,3.6,3.876,steel);
  m.loft(x,shop+.61,5.52,1.463,3.876,3.6);
  sign(m,x,shop+1.386,5.67,3.601,4.583,8);
}
function shopfront(m){
  if(!m.near){
    m.box(-3.4,shop-.24,58.4,.481,-.57,soffit,grout);
    for(let i=0;i<12;i++){
      const door=i===2||i===7;
      panel(m,bay(i),shop+.03,4.16,door?.48:1.24,3.66,door?iron:blue);
    }
    return;
  }
  // Wide snack displays are visible through fixed transoms from both sides.
  for(let i=0;i<=12;i++){
    const x=bay(i-.5);
    wall(m,x,shop-.24,.54,.488);
    if(i===12)break;
    const w=pitch-.54,c=bay(i);
    if(i===2||i===7){
      doors(m,i);
      continue;
    }
    wall(m,c,shop-.24,w,.469,tile,1.316);
    wall(m,c,shop-.24,w,.469,3.923,soffit);
    m.box(c,shop-.349,w,.116,1.25,3.95,steel);
    m.rect(c,shop-.299,w,.284,3.952);
    const cell=[6,4,0,4,1,6,4,0,6,2,4,1][i];
    panel(m,c,shop-.274,w-.05,1.29,3.923,white,cell);
    m.frame(c,shop-.436,PI,()=>panel(m,0,.008,w-.051,1.32,3.92,white,i%3?6:4));
    for(const k of [-1,0,1])m.box(c+k*w/2,shop-.145,.081,.204,1.26,3.967,cement);
    for(const y of [1.3,3.344,3.92])m.box(c,shop-.148,w,.19,y-.043,y+.049,ice);
    if(cell===4)for(const y of [1.64,2.05,2.44])m.box(c,shop-.216,w,.14,y-.03,y+.03,steel);
    if(i===0||i===3||i===8)panel(m,c+.83,shop-.027,.61,2.103,3.068,white,14);
  }
  m.box(-3.4,shop+.207,58.4,.524,4.142,4.746,ice,3,1.31,1.86);
  m.box(-3.4,shop+.312,58.42,.354,4.098,4.156,grout);
  for(const x of [-22.93,-17.98,1.52,6.33])sconce(m,x,shop+.041,2.27);
}

const colors=[0x35302b,0x713723,0x202f42,0x282422,0xefe7d9,0xae4d39,0x222121,0x664633];
function shoe(m,x,z,h,kind){
  // Three profiles follow the heel, opening and toe. A different strip
  // around the bottom gives each pair an independent sole.
  const body=colors[kind%8],sole=kind%4===0?ice:graphite;
  const thick=kind%4===0?.034:.022;
  const heel=kind%3===2?.161:.105;
  const shape=[[-.163,heel,.066],[-.053,heel+.007,.072],[.049,.078,.085],[.159,.051,.063],[.198,.039,.039]];
  const side=(i,s,layer)=>{
    const [dx,y,w]=shape[i];
    return [x+dx,h+(layer===2?y:layer*thick),z+s*w];
  };
  for(let i=0;i<4;i++){
    for(const s of pair){
      const j=s===1?i:i+1;
      const k=s===1?i+1:i;
      m.face(side(j,s,0),side(k,s,0),side(k,s,1),side(j,s,1),sole);
      m.face(side(j,s,1),side(k,s,1),side(k,s,2),side(j,s,2),body);
    }
    m.face(side(i,1,2),side(i+1,1,2),side(i+1,-1,2),side(i,-1,2),i===0?graphite:body);
  }
  for(const i of [0,4]){
    const s=i===0?-1:1;
    m.face(side(i,s,0),side(i,-s,0),side(i,-s,2),side(i,s,2),body);
  }
}
function shoeStand(m,x,z,k){
  const w=5.112;
  m.box(x,z,w,.71,tile,.866,bronze);
  m.rect(x,z,w,.71,2.995);
  for(const s of pair){
    m.box(x+w*s/2,z,.064,.643,tile,3.07,ice);
    m.box(x+w*s/2,z+.292,.079,.069,tile,3.07,steel);
  }
  m.box(x,z-.284,w-.056,.085,.83,2.991,0xdad6c8);
  for(let i=0;i<4;i++){
    const h=1.014+i*.463;
    m.box(x,z,w,.605,h-.061,h,steel,0,1,1,ice);
    m.box(x,z+.296,w,.038,h-.068,h,bronze);
    for(let j=0;j<8;j++){
      const a=x+(j-3.5)*.608,n=(i*8+j+k)%8;
      shoe(m,a,z+.093,h,n);
      panel(m,a,z+.357,.219,h-.052,h-.008,pearl);
    }
  }
  m.box(x,z,w,.722,2.744,2.896,ice);
  sign(m,x,z+.265,w-.452,2.748,3.32,10+k%2);
}
function showcase(m,x,z,k){
  m.box(x,z,4.456,1.104,tile,1.234,0xe4cf96,0,1,1,bronze);
  m.rect(x,z,4.456,1.104,1.714);
  for(const s of pair)m.box(x,z+s*.534,4.5,.067,1.672,1.714,bronze);
  for(const dx of [-2.22,0,2.22]){
    for(const s of pair)m.box(x+dx,z+s*.534,.047,.065,1.213,1.68,bronze);
    m.box(x+dx,z,.045,1.098,1.677,1.713,bronze);
  }
  m.box(x,z,4.339,1.005,1.227,1.252,0xcab78e);
  panel(m,x,z+.599,4.36,.734,.782,bronze);
  for(let i=0;i<7;i++){
    const u=x+(i-3)*.585,n=(i+k*3)%8;
    m.box(u,z-.16,.426,.294,1.252,1.389,tint(colors[n],1.412),0,1,1,grout);
    shoe(m,u,z-.14,1.389,n);
    shoe(m,u,z+.197,1.252,n);
    m.box(u,z+.527,.239,.09,1.069,1.172,bronze);
    panel(m,u,z+.616,.194,1.085,1.148,pearl);
  }
}

// A narrow rack of boxed sets and bottles under a backlit name strip.
function scents(m,x,z){
  const colors=[0xe5b24f,0xe3ecec,0xf2d0ca,0xa8d4ba,0xc16e98,0x89abc4,0xe6a974];
  m.box(x,z,6.042,.824,tile,1.036,grout);
  m.rect(x,z,6.042,.824,3.185);
  m.box(x,z-.342,6.042,.084,1.013,3.162,ice);
  for(const s of pair)m.box(x+s*2.98,z,.089,.845,tile,3.167,steel);
  for(let i=0;i<3;i++){
    const h=1.127+.531*i;
    m.box(x,z,6.051,.796,h-.066,h,grout,0,1,1,ice);
    panel(m,x,z+.447,5.985,h-.043,h-.008,white,7);
    for(let j=0;j<25;j++){
      const u=x+(j-12)*.216;
      const c=colors[(Math.floor(j/5)+i)%7];
      if(j%5<2){
        m.box(u,z,.201,.148,h,h+.342,c);
        panel(m,u,z+.124,.118,h+.116,h+.218,white);
      }else{
        m.disc(u,z+.13,.079,h,h+.248,c,6);
        m.disc(u,z+.13,.061,h+.248,h+.302,bronze,6);
        m.disc(u,z+.13,.034,h+.302,h+.344,ice,6);
      }
    }
  }
  sign(m,x,z+.197,5.99,2.635,3.28,12);
  m.box(x,z+.124,6.062,.346,3.279,3.387,ice);
  m.box(x,z+3.298,4.862,.968,tile,1.532,ice,0,1,1,pearl);
  m.box(x,z+3.298,4.884,.99,1.532,1.565,bronze);
  m.rect(x,z+3.298,4.884,.99,1.565);
  for(const s of pair)for(let j=0;j<6;j++){
    const u=x+(j*.248+.54)*s,b=z+3.298;
    m.box(u,b-.078,.218,.156,1.565,1.914,colors[j],0,1,1,pearl);
    m.disc(u,b+.125,.105,1.565,1.685,ice,8);
    m.disc(u,b+.125,.106,1.685,1.728,bronze,8);
  }
}

function tradeHall(m){
  wall(m,-5.787,13.069,53.885,.319);
  for(const [a,b] of [[back[0],front[0]],[front[2],back[2]]])
    edge(m,a,b,w=>wall(m,0,-.005,w,.41));
  edge(m,back[2],back[1],w=>shutters(m,w,5));
  // The square tile pattern and the dark ceiling grid stop at the turn.
  const x=-5.71;
  m.wall([-32.46,.628,29.38],[21.04,.628,29.38],[-32.46,.628,13.25],[21.04,.628,13.25],0xdbd1c0,5,67,20);
  m.box(x,21.33,53.49,16.193,4.38,4.58,iron);
  m.box(x,13.25,53.54,.154,tile,.796,slate);
  for(const z of [14.68,23.26,28.15])m.box(x,z,53.26,.113,tile,.646,0xb59a6f);
  for(const u of [-29.66,-17.74,-2.89,6.55,14.18,20.88]){
    m.box(u,21.28,.104,16.06,tile,.646,0xb59a6f);
  }
  for(let i=0;i<=37;i++)m.box(-32.38+i*1.44,21.31,.051,16.118,4.317,4.426,slate);
  for(let i=0;i<12;i++)m.box(x,13.412+i*1.435,53.4,.054,4.3,4.44,slate);
  for(const u of [-28.31,-11.0,-1.33,10.31,19.83]){
    wall(m,u,22.122,.583,.582);
    m.box(u,22.122,.719,.718,tile,.933,steel);
    m.box(u,22.122,.817,.817,3.79,4.163,ice);
    m.box(u,21.32,.733,16.13,3.955,4.419,ice);
  }
  for(const z of [15.47,20.03,25.93]){
    m.box(x,z,53.45,.334,4.086,4.46,cement);
    for(let j=0;j<11;j++){
      const u=bay(j);
      m.box(u,z,2.72,.421,3.986,4.094,ice);
      m.face([u-1.22,3.971,z-.144],[u+1.22,3.971,z-.144],
        [u+1.22,3.971,z+.144],[u-1.22,3.971,z+.144],white,7);
    }
  }
  for(const u of [bay(2),bay(7)]){
    sign(m,u,24.972,4.928,3.081,3.87,9,true);
    for(const s of pair)m.box(u+s*1.94,24.972,.044,.044,3.85,4.44,steel);
  }
  scents(m,-26.771,13.81);
  for(const [i,u] of [-14.56,-6.28,10.33,17.67].entries()){
    shoeStand(m,u,13.823,i);
    showcase(m,u,18.41,i);
  }
}
// The terrain climbs nearly a metre along the frontage. Scale the paving
// in short crossfalls, keeping the west end away from Sosong Street.
function forecourt(m){
  const xs=[-33,-27,-21,-15,-9,-3,3,9,15,21,25.8,30.6];
  const edgeXs=[-33,-27,-23.29,-17.57,-15,-9,-3,1.04,6.76,9,15,21,25.8];
  const rows=[
    [29.8,34,0,[-.205,-.138,-.09,-.009,.025,.12,.204,.253,.319,.344,.41,.477,.53]],
    [34,39.9,0,[-.209,-.147,-.074,.007,.097,.198,.287,.372,.444,.511,.564,.617]],
    [39.9,44,0,[-.223,-.167,-.101,-.026,.066,.167,.268,.369,.457,.534,.588,.641]],
    [44,48,1,[-.186,-.125,-.054,.044,.145,.246,.347,.448,.541,.609]],
    [48,50.3,2,[-.152,-.079,.022,.123,.224,.326,.427,.528]]
  ];
  for(const [rear,b,j,steps] of rows){
    const grid=rear===29.8?edgeXs:xs;
    for(let i=1;i<steps.length;i++){
      const x=grid[i+j-1],u=grid[i+j],p=steps[i-1],q=steps[i];
      // A stair tread and a ramp must never compete for the same feet.
      const a=grid===edgeXs&&i===3?32.71:grid===edgeXs&&i===8?32.32:rear;
      const v=[x,p,a],w=[x,p,b],s=[u,q,b],r=[u,q,a];
      m.incline([[x,a],[x,b],[u,b],[u,a]],p,q);
      m.wall(w,s,v,r,a===34?0xb5aa96:0xc9c2b8,5,(u-x)/.62,(b-a)/.61);
      m.face([x,p-.181,b],[u,q-.181,b],s,w,ash);
      m.face([u,q-.181,a],[x,p-.181,a],v,r,ash);
      if(i===1)m.face([x,p-.181,a],[x,p-.181,b],w,v,ash);
      if(i===steps.length-1)m.face([u,q-.181,b],[u,q-.181,a],r,s,ash);
      m.face([x,p+.006,b],[u,q+.006,b],[u,q+.006,b-.163],[x,p+.006,b-.163],0x968e81);
    }
  }
  for(const [x,z,h] of [[-21.54,43.5,-.08],[-13.12,43.5,.027],[15.72,43.5,.489],[23.8,43.5,.585]]){
    m.box(x,z,2.52,.71,h+.336,h+.435,grout,0,1,1,0xd9d6ce);
    for(const s of pair)m.box(x+s*.883,z,.281,.59,h-.28,h+.36,ash);
    // The walking probe is half a metre above the sloping pavement.
    m.rect(x,z,2.52,.71,h+.6);
  }
  for(const [x,y] of [[-24.2,-.107],[-10.37,.059],[13.1,.475],[26.4,.637]]){
    const z=43.5;
    m.box(x,z,1.522,1.471,y-.22,y+.63,cement,3,1.02,1.06,0x604532);
    m.rect(x,z,1.522,1.471,y+1.3);
    shrub(m,x,z,y+.562,.779,x);
  }
}
// Small display under a green canvas roof at the west end of the square.
function awning(m){
  // Leave the mapped footway between the stall and the shopfront clear.
  m.frame(-29.29,35.04,0,()=>{
    const teal=0x168564;
    for(const x of [-2.39,2.39])for(const z of [-1.11,1.11]){
      m.box(x,z,.083,.083,-.364,2.119,steel);
      m.rect(x,z,.083,.083,2.119);
    }
    m.box(0,.412,4.68,.774,-.332,.918,0x84948d,0,1,1,pearl);
    m.rect(0,.412,4.68,.774,.918);
    for(const s of pair){
      const a=1.388*s,b=2.746*s;
      m.face([-b,2.119,a],[b,2.119,a],[b,2.616,0],[-b,2.616,0],s>0?teal:0x186d54);
      m.tri([b,2.119,a],[b,2.119,-a],[b,2.616,0],teal);
    }
    m.loft(0,0,5.492,2.776,2.594,2.108);
    for(let i=0;i<14;i++){
      const x=(i-6.5)*.392;
      m.box(x,1.371,.392,.048,i%2?1.893:1.907,2.123,i%2?teal:0x1d9771);
      m.box(x,1.398,.392,.047,1.895,1.944,ice);
      const c=[0xb97f42,0xdbcaa1,0x9d433e,0xc79949][i%4];
      m.box(x,.293,.284,.429,.918,1.104,c);
      m.box(x,.22,.242,.212,1.104,1.182,tint(c,1.23));
    }
    m.box(0,.767,4.84,.11,.553,.779,teal);
  });
}

export function yokjonStore(m){
  shell(m);
  elevations(m);
  base(m);
  shopfront(m);
  roofline(m);
  if(m.near){
    forecourt(m);
    awning(m);
    tradeHall(m);
  }
}
