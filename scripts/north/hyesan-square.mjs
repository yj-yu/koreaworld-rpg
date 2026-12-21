// The store, the hall and the octagonal roof around Hyesan's square.
// The library is farther east. The mapped footprints set the scale.
// All heights, reverse elevations and movable goods are estimates.
import { PI, TAU, cos, sin, tint } from './model-kit.mjs';
import { pair, edge, panel, patch, stairs, door, sconce, roundel,
  white, dark, shrub, strip } from './sport-kit.mjs';

const ivory=0xf6f2e5, milk=0xebe9de, chalk=0xdddcd4, ash=0xb5aca1;
const copper=0xb58954, gild=0xe2b664, bronze=0x885939, graphite=0x35434b;
const teal=0x458e88, pine=0x406a61, sky=0x7bb9ce, red=0x9c3b32, slate=0x65747c;

function volume(m,x,z,w,d,top,c,roof,y=-1.56){
  m.box(x,z,w,d,y,top-.58,c,m.near?3:0,5.3,4);
  m.rect(x,z,w,d,top,y<0?undefined:y);
  m.box(x,z,w+.37,d+.37,top-.85,top-.56,tint(c,.78));
  m.box(x,z,w+.78,d+.78,top-.56,top-.13,ivory);
  m.box(x,z,w+.91,d+.91,top-.13,top,tint(roof,.74),0,4,4,roof);
  m.loft(x,z,w+.91,d+.91,top,top-.56);
  if(!m.near)return;
  m.box(x,z,w+.84,d+.84,top-.341,top-.251,chalk);
  for(const s of pair){
    m.box(x,z+s*(d/2+.243),w+.63,.16,top-.02,top+.069,tint(roof,.72));
    m.box(x+s*(w/2+.243),z,.16,d+.63,top-.02,top+.069,tint(roof,.72));
  }
}

function wall(m,x,z,angle,w,y,h,c,cell,n,rows){
  m.frame(x,z,angle,()=>patch(m,0,.054,w,y,h,c,cell,n,rows));
}
function sill(m,x,z,w,y,h,c,cell=15){
  panel(m,x,z,w,y,h,white,cell);
  if(!m.near)return;
  m.box(x,z+.018,w+.24,.158,y-.108,y+.019,c);
  m.box(x,z+.009,w+.159,.118,h-.069,h+.088,c);
  for(const s of pair)m.box(x+s*(w+.073)/2,z+.021,.103,.137,y,h,c);
}
function shrubs(m,x,z,n,dx,r){
  strip(m,x,z,n*dx,2.136,.137,0x859f5b);
  m.tread(x,z,n*dx,2.136,.137);
  if(!m.near)return;
  for(let i=0;i<n;i++){
    const a=x+(i-(n-1)*.5)*dx;
    m.foliage(()=>shrub(m,a,z,.146,r+.11*cos(i*7),i));
    m.disc(a,z,.089,.128,.746,0x634934,6);
  }
}
// The front photograph shows matching trios of windows on the ends,
// intervening bays with tall white piers and three double doors.
function libraryBays(m,x,z,w,count){
  m.box(x,z-.039,w,.34,-.96,4.051,0xb8b0a1,5,4,3.8);
  m.box(x,z+.064,w+.11,.391,.01,.459,slate);
  m.box(x,z+.098,w+.24,.431,3.952,4.248,ivory);
  m.box(x,z+.12,w+.18,.41,12.885,13.15,ash);
  m.box(x,z+.18,w+.42,.58,13.09,13.432,ivory);
  if(!m.near){
    patch(m,x,z+.196,w,.5,3.98,0xcfc9bc,1,count,1);
    patch(m,x,z+.071,w,4.3,12.86,ivory,1,count,2);
    return;
  }
  const dx=w/count;
  for(let i=0;i<count;i++){
    const a=x+(i-(count-1)*.5)*dx;
    m.box(a,z+.028,dx-.512,.27,4.61,12.821,0xdad9d2);
    for(const y of [1.005,5.305,9.458])sill(m,a,z+.205,1.381,y,y+2.391,ivory);
    m.box(a,z+.219,1.49,.235,11.906,12.192,milk);
    for(let k=-2;k<3;k++)m.box(a+k*.34,z+.353,.2,.261,12.726,12.99,milk);
  }
  for(let i=0;i<=count;i++){
    const u=x+(i-count/2)*dx;
    m.box(u,z+.218,.564,.713,4.17,12.949,ivory);
    m.box(u,z+.231,.805,.829,12.372,12.691,ivory);
  }
}
function atom(m,x,z,y){
  m.disc(x,z,.148,y-.18,y+.18,gild,10);
  for(let j=0;j<3;j++){
    const a=(j+.5)*PI/3;
    const orbit=i=>{
      const u=1.262*cos(i*TAU/24),v=.506*sin(i*TAU/24);
      return [x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),z+.051*j];
    };
    for(let i=0;i<24;i++)m.beam(orbit(i),orbit(i+1),.069,gild);
    const [u,v,b]=orbit(8+j*3);
    roundel(m,u,b+.12,v,.137,.198,copper,0,8);
  }
}

export function ryanggangLibrary(m){
  const cx=-.327;
  volume(m,-.695,7.003,53.53,9.069,15.231,ivory,teal);
  volume(m,2.76,-.919,9.667,6.841,12.945,milk,teal);
  volume(m,cx,7.051,11.222,10.677,15.64,ivory,teal);
  volume(m,-31.682,-2.722,9.476,32.412,15.527,ivory,teal);
  volume(m,32.134,-2.915,9.395,32.767,15.527,ivory,teal);
  for(const [x,z,w,d] of [[-27.75,-13.887,15.573,10.295],[30.265,-13.974,14.481,10.59]]){
    volume(m,x,z,w,d,11.958,milk,teal);
    wall(m,x,z-d/2,PI,w-.63,.525,11.012,chalk,1,6,3);
  }
  for(const sign of pair){
    wall(m,sign<0?-36.421:36.839,-2.908,-sign*PI/2,31.22,.607,12.927,ivory,1,10,3);
    wall(m,cx+sign*15.615,2.46,PI,21.206,.502,12.927,milk,2,8,3);
    wall(m,sign<0?-26.928:27.408,-3.169,sign*PI/2,10.42,.602,12.915,milk,2,4,3);
  }
  wall(m,2.76,-4.36,PI,8.74,1.913,12.02,milk,1,3,3);
  for(const [x,z,w,n] of [[-31.682,13.5,9.46,3],[32.134,13.485,9.38,3],
    [-16.52,11.56,21.098,8],[16.399,11.56,21.64,8]])libraryBays(m,x,z,w,n);

  m.frame(cx,0,0,()=>{
    const porch=stairs(m,0,12.36,11.01,1.846,5,.365,.147);
    m.box(0,13.238,11.081,1.698,porch-.184,porch+.004,red);
    for(let i=0;i<5;i++){
      const h=porch-i*.147;
      m.box(0,14.385+i*.365,8.972,.34,h-.015,h+.015,0x9d5142);
    }
    for(const x of [-3.492,0,3.492]){
      panel(m,x,12.446,2.051,porch,porch+2.989,bronze);
      door(m,x,12.51,1.836,porch,2.8,copper);
      if(m.near){
        m.box(x,12.595,1.867,.097,porch,porch+.507,gild);
        m.box(x,12.591,1.872,.1,porch+2.517,porch+2.821,gild);
      }
      panel(m,x,12.501,2.956,5.357,12.928,white,13);
      if(m.near)for(const s of pair)m.box(x+1.483*s,12.56,.089,.144,5.42,12.97,slate);
    }
    for(const x of [-5.225,-1.748,1.748,5.225]){
      m.box(x,12.592,.425,.493,4.082,13.94,ivory);
      m.box(x,13.94,.613,.758,.027,4.216,ivory);
      m.box(x,13.94,.703,.867,.092,.855,chalk);
      m.rect(x,13.94,.686,.82,4.216);
      if(m.near)sconce(m,x,12.537,2.293);
    }
    m.box(0,13.344,11.613,2.383,4.115,5.393,milk);
    m.box(0,13.321,11.924,2.564,5.392,5.465,teal);
    m.loft(0,13.35,11.924,2.564,5.465,4.1);
    panel(m,0,14.574,10.838,4.147,5.338,white,10);
    m.box(0,11.899,38.908,1.206,13.36,15.281,ivory);
    panel(m,0,12.538,20.88,13.424,15.213,white,11);
    if(m.near)atom(m,0,12.844,9.143);
  });
  for(const s of pair){
    shrubs(m,cx+s*19.128,14.13,3,6.686,.91);
    shrubs(m,cx+s*21.679,29.03,4,7.941,.754);
  }
}

function bench(m,x,z,a){
  m.frame(x,z,a,()=>{
    m.rect(0,0,2.12,.59,.942);
    m.box(0,0,2.089,.548,.39,.488,copper);
    m.box(0,-.238,2.075,.091,.663,.914,bronze);
    if(!m.near)return;
    for(const s of pair){
      m.box(s*.836,-.232,.073,.084,-.04,.942,graphite);
      m.box(s*.836,.22,.077,.081,-.051,.647,graphite);
      m.box(s*.836,0,.089,.55,.601,.682,graphite);
    }
    for(const u of [-.123,0,.123])m.box(0,u,2.1,.031,.482,.501,bronze);
  });
}

// OSM r6332801 is a multipolygon. Leave the inner ring open and
// raise the centre of the shorter wing so the yard can be explored.
export function hyesanHall(m){
  volume(m,-9.22,-.32,29.107,42.281,13.494,0xe7d6a8,teal);
  volume(m,-10.358,13.615,19.485,14.981,15.273,milk,teal);
  volume(m,-9.316,-6.28,23.735,24.48,16.14,0xe8dcc7,teal,13.267);
  volume(m,-24.639,12.88,3.304,15.956,11.67,milk,teal);
  volume(m,23.309,-1.483,10.738,39.692,11.543,0xeadcbf,teal);
  volume(m,11.644,-15.376,12.76,12.169,10.738,chalk,teal);
  for(const x of [7.238,16.199]){
    volume(m,x,12.102,3.944,9.524,11.063,0xf2dfb3,teal);
    wall(m,x,16.89,0,3.681,.26,10.31,milk,1,1,3);
  }
  volume(m,11.717,12.084,5.036,9.37,11.063,milk,teal,4.081);
  for(const [z,a] of [[16.817,0],[7.322,PI]])wall(m,11.717,z,a,4.88,4.55,10.27,ivory,1,2,2);
  wall(m,23.338,18.366,0,10.038,.137,10.73,ivory,1,4,3);
  wall(m,28.694,-1.54,-PI/2,38.581,.29,10.714,ivory,2,12,3);
  wall(m,-23.812,-7.902,PI/2,26.257,.52,12.451,0xe9d5b5,1,9,3);
  wall(m,-9.22,-21.484,PI,28.17,.243,12.562,chalk,2,10,3);
  wall(m,23.359,-21.359,PI,10.27,.265,10.69,ivory,2,4,3);
  wall(m,11.68,-21.479,PI,12.11,.335,9.97,ivory,1,4,3);
  wall(m,5.417,-.938,-PI/2,16.064,.434,12.579,ivory,2,6,3);
  wall(m,17.878,-.838,PI/2,15.84,.436,10.616,ivory,2,5,3);
  wall(m,11.583,-9.252,0,12.361,3.652,9.884,ivory,1,4,2);
  door(m,11.731,-9.172,2.348,.003,2.744,bronze);
  for(const s of pair){
    const x=11.73+s*3.644;
    sill(m,x,-9.161,2.196,.793,2.647,ivory);
    bench(m,x,-5.644,-s*PI*.13);
    for(const y of [.688,3.875,7.087])m.box(11.716+s*4.526,16.909,3.831,.188,y,y+.124,ivory);
    m.box(11.726+s*2.43,12.076,.419,9.685,-.383,4.12,chalk,5);
    m.rect(11.726+s*2.43,12.076,.419,9.685,4.12);
    if(m.near){
      sconce(m,11.726+s*2.381,17.055,2.332);
      for(const z of [9.531,14.571])m.frame(11.726+s*2.214,z,s*PI/2,()=>{
        m.box(0,.053,1.638,.163,.897,2.758,bronze);
        panel(m,0,.153,1.513,.974,2.699,white,12);
      });
    }
  }
  // The high opening has no sill. Do not bridge the passage with trim.
  m.box(11.719,12.118,4.47,9.281,4.039,4.158,ash);
  for(const z of [9.572,14.585]){
    m.box(11.719,z,1.17,.329,3.915,4.062,ivory);
    if(m.near)panel(m,11.719,z+.191,1.065,3.937,4.028,white,7);
  }
  // Central portico with five doors and fluted pylons.
  const x=-10.374;
  const porch=stairs(m,x,21.054,19.124,3.245,7,.424,.158);
  for(const dx of [-7.524,-3.762,0,3.762,7.524]){
    door(m,x+dx,21.17,2.409,porch,2.967,bronze);
    panel(m,x+dx,21.19,2.461,4.311,11.746,white,13);
    if(m.near){
      for(let i=0;i<3;i++)m.box(x+dx,21.285,2.71,.238,4.168+2.584*i,4.421+2.584*i,ivory);
      for(const s of pair)m.box(x+dx+1.296*s,21.239,.141,.254,porch,11.987,ivory);
    }
  }
  for(const dx of [-9.405,-5.643,-1.881,1.881,5.643,9.405]){
    const a=x+dx;
    m.box(a,23.573,1.108,1.199,.041,2.028,ash,5);
    m.box(a,23.573,.944,.992,1.928,11.921,ivory);
    m.box(a,23.573,1.256,1.348,11.36,11.919,chalk);
    m.rect(a,23.573,1.087,1.181,11.921);
    if(!m.near)continue;
    sconce(m,a,24.133,2.598);
    for(const shift of [-.283,0,.283])m.box(a+shift,24.065,.106,.116,3.842,11.361,chalk);
    m.box(a,23.593,1.429,1.438,11.643,11.913,ivory);
  }
  m.box(x,22.648,20.243,3.873,11.82,13.729,milk,3);
  m.box(x,22.654,20.796,4.023,13.712,14.074,ivory);
  m.box(x,22.714,21.12,4.107,14.064,14.269,pine,0,4,4,teal);
  m.loft(x,22.714,21.12,4.107,14.269,11.82);
  panel(m,x,24.651,16.247,11.97,13.655,white,9);
  // Illustrative river mosaic on the blind wall beside the steps.
  m.box(2.366,20.983,5.849,.582,-.39,12.523,chalk);
  m.box(2.366,21.267,5.22,.259,1.17,8.307,bronze);
  panel(m,2.366,21.431,4.879,1.344,8.141,white,12);
  m.rect(2.366,21.167,5.872,.503,12.523);
  wall(m,-23.419,20.899,0,5.904,.607,10.826,ivory,1,2,3);
  if(m.near){
    for(let j=0;j<8;j++)m.box(x-8.392+j*2.402,22.41,.92,.47,11.67,11.863,ivory);
    for(const s of pair)bench(m,11.853+s*4.632,1.642,s*PI/2);
  }
  shrubs(m,-23.68,25.64,2,2.139,.734);
  shrubs(m,23.845,23.82,3,3.37,.827);
}

// Only the outline and segmented roof could be identified. Leave the
// building unnamed and keep the high central lantern distinct from
// the lower, walkable roof. All eight wall lengths follow w1027076267.
const corners=[[-19.08,8.76],[-12.01,17.35],[9.79,17.12],[17.72,10.12],
  [18.66,-9.93],[12.73,-17.14],[-9.72,-17.1],[-17.43,-10.62]];
function polygon(m,a,y,b,t,c,roof){
  const at=(i,k,h)=>[corners[i][0]*k,h,corners[i][1]*k];
  for(let i=0;i<8;i++){
    const j=(i+1)%8,p=at(i,a,y),q=at(j,a,y),r=at(j,b,t),s=at(i,b,t);
    m.face(p,q,r,s,tint(c,[.951,1,.926][i%3]));
    if(roof!=null){
      m.tri([0,t,0],s,r,roof);
      if(y>0)m.tri([0,y,0],q,p,tint(c,.68));
    }
  }
}
function deck(m,k,h,low){
  if(!m.near)return;
  for(const group of [[0,1,2,3],[0,3,4,7],[7,4,5,6]]){
    if(low!=null)(m.lofts??=[]).push(m.obstacles.length);
    m.block(group.map(i=>corners[i].map(v=>v*k)),h,low);
  }
}
export function hyesanOctagon(m){
  polygon(m,1,-1.1,1,12.331,0xe7d3ab,ash);
  deck(m,1,12.45);
  for(const y of [4.315,8.035,11.75]){
    polygon(m,1.02,y,1.02,y+.264,ivory,null);
    polygon(m,1.019,y+.267,1.019,y+.347,copper,null);
  }
  polygon(m,1.073,12.211,1.073,12.697,graphite,slate);
  polygon(m,1.073,12.692,1.01,13.284,slate,0x96a1a5);
  deck(m,1.049,13.284,12.213);
  polygon(m,.667,13.257,.667,17.865,0xa4977e,slate);
  deck(m,.667,17.878,13.257);
  polygon(m,.759,17.866,.759,18.139,graphite,slate);
  polygon(m,.759,18.136,.579,19.321,0x687886,0x90a1a6);
  deck(m,.697,19.321,17.863);
  polygon(m,.237,19.304,.237,20.431,ivory,graphite);
  polygon(m,.284,20.393,.284,20.8,slate,0x697982);
  deck(m,.265,20.8,19.31);

  for(let i=0;i<8;i++){
    const u=corners[i],v=corners[(i+1)%8];
    if(m.near){
      for(const [k,y,b,t] of [[1.076,12.68,1.013,13.301],[.763,18.14,.579,19.36]]){
        for(let j=0;j<6;j++){
          const x=u[0]+(v[0]-u[0])*j/6,z=u[1]+(v[1]-u[1])*j/6;
          m.beam([x*k,y,z*k],[x*b,t,z*b],j?.076:.224,j?0x95a3ac:milk);
        }
      }
      m.box(u[0],u[1],.493,.507,.219,12.219,ivory);
    }
    edge(m,u,v,w=>{
      const n=i%2?6:3;
      for(let j=0;j<n;j++){
        const x=w*((j+.5)/n-.5);
        for(const b of [4.842,8.572]){
          if(!m.near)continue;
          sill(m,x,.125,w/n-.742,b,b+2.385,ivory,13);
          m.box(x,.091,w/n-.533,.298,b+2.504,b+2.642,pine);
        }
        if(m.near)m.box(x+w/n*.5,.088,.263,.442,4.672,11.609,milk);
      }
      if(!m.near)patch(m,0,.084,w-.151,4.672,11.669,milk,2,n,2);
      const entry=i===1||i===5;
      if(entry){
        const h=stairs(m,0,.013,10.111,2.368,4,.462,.154);
        for(const x of [-2.834,0,2.834])door(m,x,.106,2.244,h,2.937,bronze);
        m.box(0,1.354,10.429,2.814,3.876,4.235,pine,0,3,3,teal);
        m.loft(0,1.354,10.429,2.814,4.235,3.876);
        for(const s of pair){
          m.disc(s*4.677,1.941,.302,.191,3.887,ivory,10);
          m.rect(s*4.677,1.941,.589,.612,3.87);
          sill(m,s*7.64,.099,3.895,1.456,3.815,milk,13);
          if(m.near)sconce(m,s*4.677,2.302,2.172);
        }
      }else{
        for(let j=0;j<n;j++)sill(m,w*((j+.5)/n-.5),.126,w/n-.751,1.426,3.856,milk,13);
        if(m.near&&!(i%2))bench(m,0,1.212,0);
      }
    });
    edge(m,u.map(a=>a*.667),v.map(a=>a*.667),w=>{
      const n=i%2?5:3;
      for(let j=0;j<n;j++){
        const x=w*((j+.5)/n-.5);
        panel(m,x,.11,w/n-.237,13.95,17.46,white,13);
        if(m.near)m.box(x-w/n*.5,.075,.223,.407,13.615,17.855,ivory);
      }
      if(m.near)m.box(0,.114,w+.176,.379,13.775,13.967,ivory);
    });
  }
}


// Park a small sample at the edges. The vehicle count in the June 2024
// image describes a gathering, not everyday traffic or a census.
function lorry(m,x,z,a,h,c,covered){
  m.frame(x,z,a,()=>{
    const w=2.393,d=8.98,r=.518;
    const cab=3.329,b=1.837,y=h+r*.982;
    m.box(0,0,w-.32,d-.16,y-.198,y+.218,graphite);
    m.rect(0,0,w,d,h+(covered?3.18:2.721));
    for(const s of pair){
      for(const t of [3.053,-1.995,-3.234]){
        m.frame(s*(w/2-.212),t,-s*PI/2,()=>{
          roundel(m,0,.19,y,r,.321,0x29292a,0,12);
          if(!m.near)return;
          roundel(m,0,.23,y,r*.594,.075,0x858486,0,10);
          roundel(m,0,.262,y,r*.348,.069,slate,0,8);
        });
      }
    }
    const u=1.742;
    m.box(0,cab,w,2.129,y+.198,h+u,c);
    m.box(0,cab,w-.175,b+.271,h+u-.01,h+u+.812,0x314a59);
    m.box(0,cab,w-.086,b+.393,h+u+.805,h+u+.929,c);
    m.box(0,-1.327,w+.063,6.285,h+1.073,h+1.856,tint(c,.682));
    if(covered){
      m.box(0,-1.281,w,6.291,h+1.841,h+2.986,0x8c8c6f,14,6,3);
      m.box(0,-1.281,w-.44,6.055,h+2.961,h+3.18,0xb8b19a);
    }else{
      m.box(0,-1.317,w-.21,6.098,h+1.856,h+1.896,0x604634);
      for(let j=0;j<3;j++)m.box(.135,-3.37+1.86*j,1.576,1.634,h+1.887,h+2.721,0xb68852,14);
    }
    const f=d*.5;
    m.box(0,f,w,.131,y+.061,y+.308,slate);
    m.box(0,f,.87,.111,y+.336,y+.659,graphite);
    for(let k=0;k<3;k++)m.box(0,f+.061,.767,.065,y+.351+.119*k,y+.394+.119*k,ash);
    for(const s of pair){
      const l=w*.356,bx=(w-.14)*.5*s;
      m.box(s*l,f,.372,.122,y+.345,y+.573,ivory);
      m.box(s*l,-f,.373,.134,y+.4,y+.629,red);
      m.box(bx,cab,.157,.136,h+u,h+u+.812,c);
      m.box(bx,cab+b*.529,.14,.137,h+u,h+u+.812,c);
      m.box(bx,cab-b*.529,.14,.137,h+u,h+u+.812,c);
      m.box(bx,cab-.541,.223,.206,h+u-.229,h+u-.15,ash);
      m.box(s*(w/2+.156),cab+.79,.263,.124,h+u+.099,h+u+.589,dark);
      m.box(s*(w/2+.044),cab+.71,.377,.09,h+u+.141,h+u+.215,slate);
      m.box(s*(w/2-.144),cab,.671,1.981,h+.914,h+1.041,slate);
      for(let k=0;k<6;k++)m.box(s*(w/2+.069),-4.379+k*1.206,.121,.119,h+1.186,h+1.957,ash);
      m.box(s*(w/2+.03),-1.363,.117,6.274,h+1.821,h+1.919,c);
    }
    m.box(0,cab+b*.5+.152,.102,.127,h+u,h+u+.825,c);
    m.box(0,cab+b*.5+.149,w-.037,.105,h+u+.605,h+u+.69,tint(c,.812));
  });
}

function sedan(m,x,z,angle,h,c){
  m.frame(x,z,angle,()=>{
    const steel=0xadb3b3;
    const changes=[
      [-2.19,.728,.686,.765],[-2.037,.873,.774,.861],[-1.272,.904,.851,.92],
      [-.636,.754,1.426,1.486],[.475,.731,1.451,1.494],[1.174,.898,.819,.899],
      [2.034,.865,.73,.78],[2.226,.713,.663,.704]
    ];
    m.rect(0,0,1.816,4.42,h+1.494);
    for(let j=1;j<changes.length;j++){
      const [a,u,y,k]=changes[j-1],[b,v,t,l]=changes[j],glass=j===3||j===5;
      const trim=glass?(j===3?0x365267:0x41596a):c;
      for(const s of pair){
        m.face([s*u,h+y,a],[s*v,h+t,b],[0,h+l,b],[0,h+k,a],trim);
        if(glass){
          m.beam([s*u,h+y,a],[s*v,h+t,b],.058,c);
          m.beam([s*u,h+y,a],[0,h+k,a],.036,steel);
        }
      }
    }
    for(const s of pair){
      const profile=[[-2.19,.728,.686],[-2.037,.873,.774],[-1.272,.904,.851],[1.174,.898,.819],[2.034,.865,.73],[2.226,.713,.663]];
      for(let j=1;j<profile.length;j++){
        const [a,u,y]=profile[j-1],[b,v,t]=profile[j];
        m.face([s*u,h+y,a],[s*v,h+t,b],[s*v,h+.276,b],[s*u,h+.276,a],c);
        m.beam([s*u,h+y,a],[s*v,h+t,b],.043,steel);
      }
      const p=[s*.904,h+.851,-1.272],q=[s*.754,h+1.426,-.636];
      const r=[s*.731,h+1.451,.475],d=[s*.898,h+.819,1.174];
      m.face(p,q,r,d,0x253e50);
      m.beam([s*.93,h+.829,-.088],[s*.753,h+1.467,-.12],.087,c);
      m.beam(q,r,.051,c);
      m.box(s*.906,.754,.203,.097,h+.824,h+.917,slate);
      for(const dz of [-.954,.234])m.box(s*.911,dz,.048,.196,h+.66,h+.73,steel);
      for(const t of [-1.37,1.372]){
        m.frame(.823*s,t,-s*PI/2,()=>{
          roundel(m,0,.094,h+.33,.393,.134,graphite,0,12);
          roundel(m,0,.148,h+.319,.315,.184,0x232326,0,12);
          roundel(m,0,.172,h+.319,.198,.065,steel,0,10);
          roundel(m,0,.199,h+.319,.089,.037,slate,0,8);
        });
      }
    }
    for(const s of pair){
      const a=s>0?2.21:-2.18;
      m.box(0,a,1.456,.076,h+.284,h+.687,c);
      m.box(0,a,1.623,.169,h+.264,h+.395,slate);
      m.box(0,a,.617,.124,h+.421,h+.589,graphite);
      for(const sx of pair)m.box(sx*.556,a,.332,.136,h+.454,h+.636,s>0?ivory:red);
    }
    m.box(0,0,1.605,4.254,h+.264,h+.662,tint(c,.743));
  });
}

function display(m,x,n){
  // Each showcase is recessed inside the casing behind a thin mullion.
  // Change the goods without adding a material for each window.
  const z=10.554;
  m.box(x,z-.482,4.341,.329,.312,3.825,graphite);
  panel(m,x,z-.292,4.13,.478,3.695,white,6);
  m.box(x,z+.036,4.342,.847,.263,.602,ash);
  m.box(x,z+.039,4.426,.826,3.59,3.813,milk);
  for(const s of pair)m.box(x+s*2.114,z+.013,.135,.861,.505,3.621,ivory);
  m.rect(x,z,4.331,.811,3.815);
  m.box(x,z+.422,.072,.076,.565,3.733,slate);
  m.box(x,z+.459,4.286,.117,3.058,3.174,slate);
  const colors=[0xd16258,0xf0ce91,0x70a6a3,0x7492b4,0xf1dece,0xb8a9c2];
  if(n%3===0){
    // Rolls of cloth, with a contrasting selvage at the top.
    for(let j=0;j<9;j++){
      const u=x-1.79+.445*j,y=1.88+.19*(j%4);
      m.disc(u,z+.108,.194,.596,y,colors[(j+n)%6],8);
      m.disc(u,z+.108,.199,y-.19,y-.125,ivory,8);
      m.disc(u,z+.108,.073,y-.027,y+.063,ash,6);
    }
  }else if(n%3===1){
    // Twinned clothes rails.
    for(const s of pair){
      m.box(x+s,z+.151,1.623,.067,2.943,3.006,copper);
      for(const d of pair){
        const a=x+s+d*.377,c=colors[(n+(s+d+2)*2)%6];
        m.beam([a,2.95,z+.14],[a,2.681,z+.138],.043,copper);
        m.box(a,z+.121,.42,.217,1.221,2.719,c);
        for(const r of pair)m.beam([a+r*.175,2.569,z+.118],[a+r*.309,1.861,z+.119],.15,c);
        m.box(a,z+.221,.106,.067,1.259,2.664,ivory);
        m.box(a,z+.234,.485,.078,1.812,1.906,bronze);
      }
    }
  }else{
    m.box(x,z+.107,4.176,.602,1.616,1.735,ash);
    for(let j=0;j<6;j++)for(const y of [.607,1.74]){
      const u=x+(j-2.5)*.643,c=y<1?0x557f73:ivory;
      m.ring(u,z+.051,.18,.18,y,.294,.265,y+.35,c,8,null);
      m.ring(u,z+.051,.294,.265,y+.35,.181,.179,y+.48,c,8,c);
      m.disc(u,z+.051,.213,y+.47,y+.577,y<1?pine:sky,8);
      m.disc(u,z+.051,.065,y+.56,y+.67,bronze,6);
    }
  }
}

function storeBuilding(m, setback){
  const roof=0xa7493e, half=setback/2;
  // Keep the rear wall fixed beside the neighbouring houses.
  volume(m,-.146,-.984+half,97.193,18.793-setback,14.013,0xe1d2bb,roof);
  volume(m,38.718,-.562+half,19.536,20.356-setback,11.939,0xb2d5d5,slate);
  volume(m,-7.648,-.176+half,15.711,20.86-setback,15.27,ivory,roof,3.917);
  wall(m,-.148,-10.431+setback,PI,96.82,.472,12.871,chalk,1,30,4);
  for(const s of pair)wall(m,-.145+s*48.662,-.96+half,-s*PI/2,18.415-setback,.567,12.924,milk,1,6,4);
  for(const [x,w,h,n] of [[-32.109,33.218,13.222,7],[14.573,28.776,13.179,6],[38.647,19.366,11.03,4]]){
    const annex=x>30,b=annex?3.738:4.139;
    m.box(x,9.004,w,2.424,-1.419,h,annex?0xc2dbdc:0xe2d6bd,3);
    m.rect(x,9.014,w,2.406,h);
    m.loft(x,9.001,w,2.429,h,h-.32);
    m.box(x,9.608,w+.122,2.968,b-.262,b+.157,ivory);
    m.box(x,9.622,w+.12,3.099,b+.13,b+.294,annex?slate:red);
    m.loft(x,9.608,w+.122,3.087,b+.294,b-.262);
    for(let j=0;j<n;j++){
      const u=x+w*((j+.5)/n-.5);
      for(let i=0;i<(annex?2:3);i++){
        const y=b+.656+i*(annex?3.208:2.72);
        if(m.near)sill(m,u,10.34,3.608,y,y+1.864,milk,13);
        else panel(m,u,10.308,3.721,y,y+1.817,white,13);
      }
      if(!m.near||annex){
        panel(m,u,10.291,4.177,.544,3.486,white,15);
      }else display(m,u,j+(x>0?7:0));
      if(m.near)m.box(u+w/n*.5,10.327,.309,.481,.311,h-.113,milk);
    }
    if(m.near&&annex)for(const dx of [-4.83,4.83]){
      door(m,x+dx,10.47,2.694,0,3.31,bronze);
      m.rect(x+dx,10.373,2.831,.472,3.311);
    }
  }
  const u=-7.648;
  const porch=stairs(m,u,8.371,14.847,2.052,3,.39,.16);
  for(let i=-2;i<=2;i++){
    const x=u+i*2.82;
    door(m,x,8.513,2.282,porch,3.09,copper);
    panel(m,x,10.321,2.492,4.668,12.441,white,13);
    if(m.near)for(const y of [7.146,9.883])m.box(x,10.394,2.59,.214,y,y+.212,ivory);
  }
  for(let i=-2.5;i<=2.5;i++){
    const x=u+i*2.82;
    m.box(x,10.069,.417,.482,.214,12.697,ivory);
    m.rect(x,10.069,.423,.492,12.709);
    if(m.near)sconce(m,x,10.354,2.106);
  }
  m.box(u,9.94,15.912,3.826,3.795,4.072,red);
  m.box(u,9.966,16.184,3.884,4.057,4.271,ivory);
  m.loft(u,9.966,16.184,3.884,4.271,3.792);
  m.box(u,10.193,15.281,.714,12.461,14.864,copper);
  panel(m,u,10.618,15.005,12.561,14.762,white,8);
}

export function kwangjangStore(m){
  // Clear the full 3 m pavement on the square side, including the steps
  // and display cases. The parked cars stay on their original pads.
  const setback=3.5;
  m.frame(0,-setback,0,()=>storeBuilding(m,setback));
  if(!m.near)return;
  lorry(m,28.913,76.247,.022,.34,0x637974,true);
  lorry(m,34.456,74.191,-.038,.34,0xb65945,false);
  sedan(m,-32.423,64.33,.041,1.09,0xd9d9cc);
  sedan(m,-27.008,63.921,-.014,1.09,0x3a605f);
  sedan(m,-21.365,64.394,3.234,1.09,0x898d94);
}
