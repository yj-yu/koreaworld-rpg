// Hungnam passenger station. The street facade follows the photograph.
// The two lower ends, depth of the lantern and track elevation are estimates.
// Only the pair on the street side uses the existing fixed picture.
import {PI,TAU,cos,sin,hypot,tint} from './model-kit.mjs';

const white=0xf4f3ed,pearl=0xd5dddd,ash=0xb9c3c3,iron=0x5f747f;
const oxide=0xa23629,warm=0xcbb896,stone=0xbcb4a3,shadow=0x505652;
const signs=[-1,1],shear=.03308,faceZ=6.61;
const paper={
  stucco:[10,4,4,144,86],metal:[10,150,4,252,95],base:[10,3,93,144,165],
  path:[10,3,172,144,252],tile:[10,152,104,252,176],leaf:[10,153,185,252,252],
  sash:[11,4,4,84,124],drape:[11,88,4,168,124],ajar:[11,172,4,252,124],
  sky:[11,4,130,84,250],cloth:[11,88,130,168,250],lit:[11,172,130,252,250],
  pair:[12,4,4,160,108],wood:[12,168,3,252,108],name:[12,4,115,252,179],
  lobby:[12,4,187,110,253],rear:[12,118,186,184,253],grate:[12,191,187,254,252]
};
const uv=([x,y])=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
const ink=Object.fromEntries(Object.entries(paper).map(([k,[n,x,y,u,v]])=>
  [k,[n,[[x,v],[u,v],[u,y],[x,y]].map(uv)]]));
const random=k=>{const a=sin(12.113*k+7.68)*13463.817;return a-Math.floor(a);};
function panel(m,key,a,b,c,d,col=0xffffff){
  if(key)m.face(a,b,c,d,col,...ink[key]);
  else m.face(a,b,c,d,col);
}
function band(m,x,z,w,y,t,col,key,n=1){
  for(let i=0;i<n;i++){
    const a=x+w*(i/n-.5),b=x+w*((i+1)/n-.5);
    panel(m,key,[a,y,z],[b,y,z],[b,t,z],[a,t,z],col);
  }
}
function surface(m,x,z,w,d,y,col,key,n=1,k=1){
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const a=x+w*(i/n-.5),b=x+w*((i+1)/n-.5),u=z+d*(j/k-.5),v=z+d*((j+1)/k-.5);
    panel(m,key,[a,y,v],[b,y,v],[b,y,u],[a,y,u],col);
  }
}
// Facing, returns and cornice of a slab attached to a wall.
function relief(m,x,z,w,d,y,t,col,top=col){
  const a=x-w/2,b=x+w/2,r=z-d;
  band(m,x,z,w,y,t,col);
  m.face([a,y,r],[a,y,z],[a,t,z],[a,t,r],tint(col,.89));
  m.face([b,y,z],[b,y,r],[b,t,r],[b,t,z],tint(col,.93));
  surface(m,x,z-d/2,w,d,t,top);
  if(y>.05)m.face([a,y,r],[b,y,r],[b,y,z],[a,y,z],tint(col,.71));
}
function reveal(m,x,z,w,y,t,k,col=0xffffff,frame=white){
  const depth=m.near?.041:.079;
  band(m,x,z+depth,w,y,t,col,k);
  if(!m.near)return;
  const a=x-w/2,b=x+w/2;
  const contour=(p,q)=>[[a-p,y-p,z+q],[b+p,y-p,z+q],[b+p,t+p,z+q],[a-p,t+p,z+q]];
  const inner=contour(0,depth),rim=contour(.041,.135),wall=contour(.097,-.004);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(inner[i],inner[j],rim[j],rim[i],tint(frame,[.96,.63,.56,.78][i]));
    m.face(rim[i],rim[j],wall[j],wall[i],tint(frame,[.77,.92,1,.89][i]));
  }
  if(y>2.11)relief(m,x,z+.192,w+.238,.214,y-.125,y-.036,ash,white);
}
function basement(m,w,x,z){
  const n=m.near?Math.max(1,Math.round(w/2.46)):1;
  band(m,x,z,w,-.62,1.31,m.near?0xf5f2eb:0xa79e8f,m.near?'base':null,n);
  if(m.near)relief(m,x,z+.086,w,.105,1.193,1.368,shadow,stone);
}
function plaster(m,x,z,w,y,t){
  band(m,x,z,w,y,t,m.near?0xf9ffff:0xcbd2d2,m.near?'stucco':null,m.near?Math.ceil(w/5.82):1);
}

// A folded sheet roof with overhanging fascia. The blue planes remain
// visible on the low wings from eye level and from the hills behind.
function roof(m,x,w,d,y,e,r,raise,colour=pearl){
  m.box(x,0,w,d,y,e,colour,0,0,0,iron);
  if(!m.near) {
    m.box(x,0,w-.76,d-.72,e-.046,e+r,0x608da3);
    return;
  }
  const u=d/2,top=e+r;
  for(const s of signs)m.frame(x,0,s===1?0:PI,()=>{
    const k=Math.max(2,Math.round(w/3.69)),l=w-.068,t=w-.16;
    for(let i=0;i<k;i++){
      const p=i/k-.5,q=(i+1)/k-.5;
      panel(m,'metal',[l*p,e+.021,u-.047],[l*q,e+.021,u-.047],[t*q,top,u-raise],[t*p,top,u-raise]);
    }
    m.face([-l/2,e+.021,u-.047],[l/2,e+.021,u-.047],[l/2,e-.032,u-.047],[-l/2,e-.032,u-.047],iron);
    relief(m,0,u+.053,w+.038,.124,y+.028,y+.105,0xb5c5ca,white);
    relief(m,0,u+.075,w+.047,.113,e-.121,e-.024,white);
    m.frame(w/2,0,-PI/2,()=>{
      const h=d/2-raise;
      panel(m,'metal',[-u+.047,e+.021,-.034],[u-.047,e+.021,-.034],[h,top,-.08],[-h,top,-.08]);
    });
  });
  surface(m,x,0,w-.16,d-2*raise,top,0x83979e,'metal',Math.ceil(w/4.62),2);
  for(const s of signs)relief(m,x,(u-raise)*s+.06,w-.25,.12,top-.016,top+.079,iron,ash);
}
function sideTurret(m,x){
  const z=6.916;
  m.rect(x,6.132,3.87,1.668,10.63);
  m.rect(x,6.145,1.57,1.689,11.4);
  m.box(x,6.124,3.81,1.584,1.253,10.566,0xced6d7);
  m.box(x,6.17,1.506,1.612,10.49,11.4,pearl);
  for(const s of signs){
    const p=x+s*1.816;
    m.box(p,6.15,.333,1.656,10.42,10.953,white);
    if(!m.near)continue;
    relief(m,p,7.027,.295,.154,1.324,10.51,0xe0e4e1);
    relief(m,p-s*.226,6.953,.065,.086,8.068,10.483,0xa4b2b6);
    m.box(p,6.148,.385,1.692,10.871,11.012,0xe1e5e2);
  }
  if(m.near){
    relief(m,x,7.051,1.55,.145,11.263,11.41,white);
    relief(m,x,7.034,3.979,.2,1.183,1.39,0xa3afaf,white);
    for(let i=0;i<2;i++)relief(m,x,6.957,.915,.099,9.89+i*.222,10.028+i*.222,0xdee3df);
    for(const s of signs)relief(m,x+s*1.47,6.952,.113,.113,1.484,7.66,0xc4cecc);
    m.rect(x,6.45,3.95,1.24,7.814);
  }
  reveal(m,x,z,1.462,2.47,4.123,'sash');
  reveal(m,x,z,1.462,5.706,7.36,'ajar');
}
function lightwell(m) {
  // Clerestory beneath the broad centre cap, with deep side returns.
  m.box(0,0,17.08,12.31,8.372,12.297,0xbacfd9);
  m.rect(0,0,17.18,12.39,12.31,8.42);
  for(const s of signs){
    m.frame(0,0,s===1?0:PI,()=>{
      for(const x of [-6.34,6.34])reveal(m,x,6.155,1.611,9.55,11.794,'sky');
      if(m.near)for(const x of [-8.315,-4.74,4.74,8.315]){
        relief(m,x,6.277,.132,.162,9.181,12.2,0xcad8dc,white);
      }
      m.frame(8.54,0,-PI/2,()=>{
        for(const x of [-4.463,-2.186,.06,2.39,4.619])reveal(m,x,0,1.448,9.294,11.89,'sky');
        if(m.near)relief(m,0,.185,12.401,.25,9.033,9.132,ash,white);
      });
    });
    m.box(s*6.611,0,5.13,14.761,12.024,12.866,0xdce6e8,0,0,0,0x79909c);
    m.rect(s*6.611,0,5.13,14.761,12.866,12.024);
    if(m.near){
      relief(m,s*6.611,7.463,5.174,.16,12.038,12.172,iron,white);
      relief(m,s*6.611,7.46,5.204,.141,12.69,12.807,white);
      m.box(s*6.64,.21,4.904,13.86,12.824,12.981,iron,0,0,0,0x8e9fa3);
    }
  }
  m.box(0,0,10.27,12.862,8.541,13.762,0xc4d1d7);
  m.rect(0,0,10.364,12.961,13.762,8.482);
  for(const s of signs)m.frame(0,0,s===1?0:PI,()=>{
    for(const x of [-3.221,3.221])reveal(m,x,6.431,1.471,9.532,11.762,'sky');
    if(s===-1)reveal(m,0,6.431,1.529,9.531,11.762,'sky');
    if(!m.near)return;
    for(const x of [-4.79,4.79])relief(m,x,6.601,.202,.281,8.894,13.657,pearl);
    relief(m,0,6.574,10.347,.252,13.317,13.687,iron);
    relief(m,0,6.526,10.474,.187,13.019,13.171,0xb3c4cb);
  });
  m.box(0,0,12.04,14.02,13.608,14.4,0xe2e8ea,0,0,0,0x94a3a6);
  m.rect(0,0,12.04,14.02,14.4,13.608);
  if(m.near){
    for(const s of signs)m.frame(0,0,s===1?0:PI,()=>{
      relief(m,0,7.069,12.132,.146,13.626,13.748,0xb0bec4);
      relief(m,0,7.045,12.133,.095,14.244,14.336,white);
    });
    surface(m,0,0,11.586,13.562,14.439,0xabb7be,'metal',4,2);
  }
  relief(m,0,6.71,4.527,.415,9.263,12.311,white);
  band(m,0,6.753,4.145,9.485,12.101,0xffffff,'pair');
  if(m.near){
    relief(m,0,6.939,4.646,.376,9.151,9.351,ash,white);
    relief(m,0,6.914,4.627,.327,12.223,12.385,pearl,white);
    for(const s of signs){
      relief(m,s*2.172,6.79,.142,.118,9.337,12.235,0xf4f3ea);
      relief(m,s*2.089,6.811,.043,.164,9.487,12.1,iron);
      relief(m,0,6.819,4.15,.128,s===1?9.416:12.099,s===1?9.475:12.153,0x9aa7aa);
    }
    relief(m,0,6.81,.069,.104,9.48,12.1,white);
  }
}

// The stepped parapets sit slightly in front of the two-storey elevation.
// A darker, narrower bay appears at the west end, behind the main eave.
function concourse(m){
  const bays=[-21.97,-18.97,-12.92,-9.69,-6.46,-3.23,3.23,6.46,9.69,12.92,19.4];
  const glass=['cloth','sash','ajar','sash','lit','sash','drape','sash','sash','lit','cloth'];
  for(const [i,x]of bays.entries()){
    const w=i===0||i===1?1.383:1.472;
    if(Math.abs(x)>4)reveal(m,x,faceZ,w,2.458,4.143,glass[i],0xfaf5ee);
    reveal(m,x,faceZ,w,5.686,7.346,glass[(i+4)%glass.length]);
    if(m.near&&Math.abs(x)>8){
      reveal(m,x,faceZ,.68,.714,1.105,'grate',0xada695,stone);
    }
  }
  for(const s of signs){
    sideTurret(m,s*16.1);
    // Unlettered light fascias on the wings.
    relief(m,s*8.459,7.842,8.664,.22,8.154,9.237,0xe5e7e1,white);
    if(!m.near)continue;
    relief(m,s*8.459,7.908,8.692,.101,8.18,8.281,0xb4a496,white);
    relief(m,s*8.459,7.883,8.613,.095,9.157,9.214,0xa97767);
    for(const q of signs){
      const x=s*8.459+q*3.663;
      m.beam([x,9.069,7.73],[x,8.756,6.177],.075,iron);
    }
  }
  // Three small groups of red lettering between the upper sashes.
  band(m,0,6.749,4.724,5.927,7.21,0xffffff,'name');
  for(const [i,x]of [-3.228,0,3.228].entries()){
    const wooden=i===2;
    reveal(m,x,faceZ,wooden?2.26:2.49,wooden?1.532:1.964,3.892,wooden?'wood':'lobby');
    band(m,x,6.676,2.48,3.977,4.405,0x878f91,'lobby');
    if(!m.near)continue;
    for(const s of signs)relief(m,x+s*.411,6.765,.067,.107,4.008,4.375,white);
    relief(m,x,6.907,2.651,.33,3.872,4.01,white);
    relief(m,x,6.924,2.667,.353,4.366,4.531,pearl,white);
    for(const s of signs){
      relief(m,x+s*1.268,6.879,.177,.342,1.486,4.413,white);
      if(wooden){
        const hx=x+s*.158;
        relief(m,hx,6.724,.097,.092,2.366,2.902,0x846335);
        for(const y of [2.465,2.842]){
          m.beam([hx,y,6.697],[hx,y,6.837],.052,0xd2ad68);
        }
        m.beam([hx,2.428,6.824],[hx,2.886,6.824],.05,0xe0bc76);
      }else{
        relief(m,x+s*.386,6.767,.066,.122,2.008,3.853,0xe6e6dc);
      }
    }
    if(wooden){
      // Narrow meeting stiles, two inset lower panels and upper glazing.
      const walnut=0x694534;
      for(const u of [-1.058,0,1.058])relief(m,x+u,6.724,.086,.097,1.547,3.859,walnut);
      for(const s of signs){
        const a=x+s*.532;
        for(const h of [1.641,2.287,3.037,3.739])relief(m,a,6.717,.99,.082,h,h+.069,walnut);
        for(const h of [1.796,2.966])relief(m,x+s*1.108,6.785,.081,.112,h,h+.162,0x6e685c);
      }
    }else{
      relief(m,x,6.864,2.524,.302,1.424,1.965,ash);
      band(m,x,6.915,2.409,1.546,1.911,0xe8e7dd,'tile');
      relief(m,x,6.966,2.631,.355,1.912,2.004,white);
    }
  }
  for(const x of [-4.867,-1.614,1.614,4.867]){
    relief(m,x,6.908,.371,.383,1.462,4.579,pearl);
    m.rect(x,6.684,.45,.64,4.59);
    if(!m.near)continue;
    relief(m,x,6.951,.472,.428,1.332,1.881,stone,white);
    relief(m,x,6.993,.544,.505,4.204,4.5,ash,pearl);
  }
}
function rainPipe(m,x,z,top){
  if(!m.near)return;
  const v=z+.22,col=0x819599;
  m.disc(x,v,.076,.667,top-.361,col,7);
  for(const y of [1.185,3.433,top-.88])relief(m,x,v+.081,.218,.317,y,y+.088,shadow,iron);
  m.beam([x,.721,v],[x,.375,v+.228],.15,col,6);
  m.beam([x,top-.395,v],[x,top+.052,v+.312],.162,col,6);
  m.rect(x,v+.048,.185,.587,top);
}
function rearFace(m){
  const lower=[-24.81,25.709],set=['sash','lit','sash','cloth','ajar','drape'];
  for(let i=-6;i<=7;i++){
    const x=i*3.204-.316;
    reveal(m,x,faceZ,1.408,5.652,7.314,set[(i+10)%6]);
    if(i>-2&&i<2)continue;
    reveal(m,x,faceZ,1.393,2.389,4.088,set[(i+7)%6],0xd9e7ec);
    if(m.near&&i%2)reveal(m,x,faceZ,.72,.618,1.041,'grate',0xccc6ba,ash);
  }
  for(const x of lower)reveal(m,x,faceZ,1.468,2.367,3.929,'cloth');
  for(const x of [-2.354,0,2.354]){
    reveal(m,x,faceZ,1.839,1.429,3.741,'rear');
    band(m,x,6.681,1.813,3.864,4.242,0xdbe1dc,'lobby');
    if(m.near){
      relief(m,x,6.842,1.991,.295,3.719,3.884,white);
      for(const s of signs)relief(m,x+s*.978,6.815,.169,.263,1.407,4.236,0xe0e5e1);
    }
  }
  for(const x of [-14.414,14.414])rainPipe(m,x,faceZ,7.856);
}
function stationBody(m){
  const start=m.data.length,mark=m.obstacles.length;
  const x=-.895,w=44.83;
  // Projecting sills and the returns around both lobbies are included.
  m.rect(0,0,56.51,13.64,4.694);
  m.rect(x,0,w+.315,13.627,8.505);
  m.rect(0,0,30.36,13.22,9.521,8.328);
  m.rect(0,6.72,10.52,.494,4.605);
  m.rect(0,-6.657,7.431,.392,4.315);
  for(const s of signs)m.frame(0,0,s===1?0:PI,()=>{
    basement(m,56.1,0,faceZ);
    plaster(m,0,faceZ,56.1,1.31,4.369);
    plaster(m,s*x,faceZ,w,4.369,7.98);
    if(m.near){
      relief(m,s*x,6.839,w+.026,.289,7.495,7.907,0xa2b3b9);
      relief(m,s*x,6.743,w+.024,.192,4.917,5.027,pearl,white);
      for(const side of signs){
        const edge=s*x+side*(w/2-.17);
        relief(m,edge,6.812,.312,.218,1.296,7.722,pearl);
      }
    }
    m.frame(28.05,0,-PI/2,()=>{
      basement(m,13.22,0,0);
      plaster(m,0,0,13.22,1.31,4.235);
      for(const [i,u]of [-4.75,-1.69,1.69,4.75].entries()){
        reveal(m,u,0,1.341,2.414,3.811,['sash','drape','lit','ajar'][i]);
      }
      if(m.near){
        for(const u of [-4.75,1.69])reveal(m,u,0,.728,.662,1.112,'grate',0xa8ada7,stone);
        for(const u of [-6.412,6.412])relief(m,u,.146,.312,.174,1.274,4.236,pearl);
        rainPipe(m,0,0,4.218);
      }
    });
    const flank=s*x+w/2;
    m.frame(flank,0,-PI/2,()=>{
      plaster(m,0,0,13.22,4.178,7.977);
      for(const u of [-4.213,-1.417,1.417,4.213])reveal(m,u,0,1.396,5.731,7.348,'sash');
    });
    const span=28.05-flank;
    roof(m,flank+span*.5,span+1.45,14.54,4.179,4.836,.426,1.64);
    m.rect(flank+span*.5,0,span+1.58,14.799,5.33,4.122);
  });
  roof(m,x,w+1.866,14.899,7.774,8.525,.687,2.373);
  m.rect(x,0,w+1.866,14.899,9.31,7.774);
  roof(m,0,30.555,15.425,7.918,8.928,.812,2.917,0xc8d7dd);
  m.rect(0,0,30.555,15.425,9.855,7.918);
  reveal(m,-24.427,faceZ,1.196,2.541,3.944,'cloth');
  reveal(m,-26.508,faceZ,1.337,2.514,3.925,'sash');
  for(const x of [23.619,26.461])reveal(m,x,faceZ,1.407,2.532,3.921,'sash');
  for(const x of [-22.771,20.912])rainPipe(m,x,faceZ,7.801);
  concourse(m);
  m.frame(0,0,PI,()=>rearFace(m));
  lightwell(m);
  // Follow all four OSM corners rather than their axis-aligned envelope.
  // Steps on the square have a level front edge and do not share this skew.
  for(let i=start;i<m.data.length;i+=6)m.data[i]-=m.data[i+2]*shear;
  for(let i=mark;i<m.obstacles.length;i++){
    const row=m.obstacles[i];
    for(let k=2;k<row.length;k+=2)row[k]=Math.round(100*(row[k]-row[k+1]*shear))/100;
  }
}

function plaza(m,a,b,u,v,level=.08){
  const n=m.near?Math.ceil((b-a)/4.28):1,k=m.near?Math.ceil((v-u)/3.31):1;
  const x=(b+a)/2,z=(u+v)/2,w=b-a,d=v-u;
  surface(m,x,z,w,d,level,m.near?0xfcfdfd:0xbcb5aa,m.near?'path':null,n,k);
  m.tread(x,z,w,d,level);
}
function edge(m,x,z,w,a,level=.08){
  if(!m.near)return;
  m.frame(x,z,a,()=>{
    const n=Math.max(1,Math.round(w/1.38));
    for(let i=0;i<n;i++){
      const p=w*(i/n-.5),q=w*((i+1)/n-.5);
      const c=tint(0xc6c0b6,.931+.139*random(i));
      m.face([p,level,0],[q,level,0],[q,level+.036,-.146],[p,level+.036,-.146],c);
      m.face([p,level+.036,-.146],[q,level+.036,-.146],[q,level+.002,-.285],[p,level+.002,-.285],tint(c,.89));
    }
    m.face([-w/2,-.19,.102],[w/2,-.19,.102],[w/2,level,0],[-w/2,level,0],0xa19c93);
  });
}
function apron(m){
  // The gap on the left remains for the two mapped independent buildings.
  // No ground patch covers the narrow street approaching the station.
  // One extra 2 cm level covers the rising corner of the rear paving.
  plaza(m,-32.37,32.36,-13.66,-6.553,.10);
  for(const s of signs)band(m,s*30.047,-6.553,4.644,-.014,.10,stone);
  plaza(m,-32.37,-27.71,-6.553,6.545);
  plaza(m,27.71,32.36,-6.553,6.545);
  plaza(m,-32.37,32.36,6.545,10.797);
  plaza(m,-13.72,32.36,10.797,16.18);
  plaza(m,6.66,32.36,16.18,32.25);
  edge(m,-.005,-13.66,64.73,PI,.10);
  edge(m,-32.37,-1.4315,24.457,PI/2);
  edge(m,-23.045,10.797,18.65,0);
  edge(m,-13.72,13.4885,5.383,PI/2);
  edge(m,-10.19,16.18,7.06,0);
  edge(m,6.66,24.215,16.07,PI/2);
  edge(m,19.51,32.25,25.7,0);
  edge(m,32.36,9.295,45.91,-PI/2);
}
function cheek(m,x,w,start,end,top){
  const a=x-w*.5,b=x+w*.5,r=end+.184,u=.494,t=top+.499;
  function row(f,h,k,z0,z1,y0,y1,col){
    const at=(x,y,z)=>[x,y,z];
    m.face(at(f,k,z1),at(h,k,z1),at(h,y1,z1),at(f,y1,z1),col);
    m.face(at(f,y1,z1),at(h,y1,z1),at(h,y0,z0),at(f,y0,z0),tint(col,1.071));
    for(const q of [f,h]){
      const p=[at(q,k,z0),at(q,k,z1),at(q,y1,z1),at(q,y0,z0)];
      if(q===h)p.reverse();
      m.face(...p,tint(col,.88));
    }
  }
  m.box(x,(6.571+start)/2,w,start-6.571,-.21,t,stone);
  row(a,b,-.15,start,r,t,u,stone);
  if(m.near){
    const f=a-.047,h=b+.047;
    m.box(x,(6.614+start)/2,w+.094,start-6.494,t-.051,t+.066,ash,0,0,0,pearl);
    m.face([f,u+.067,r],[h,u+.067,r],[h,t+.066,start],[f,t+.066,start],pearl);
    for(const q of [f,h]){
      const p=[[q,t-.062,start],[q,u-.046,r],[q,u+.067,r],[q,t+.066,start]];
      if(q===h)p.reverse();
      m.face(...p,ash);
    }
    m.face([f,u-.046,r+.044],[h,u-.046,r+.044],[h,u+.067,r+.044],[f,u+.067,r+.044],ash);
    m.box(x,r,w+.133,.21,.047,.575,stone,0,0,0,white);
  }
  m.rect(x,(6.55+r+.115)/2,w+.104,r+.115-6.55,t+.067);
}
function entrySteps(m,front){
  const w=front?9.97:7.924,y=front?1.52:1.44;
  const a=front?8.481:8.051,r=front?.416:.407,run=a+7*r,dh=(y-.08)/8;
  const g=6.507;
  for(let j=0;j<8;j++){
    const u=j?a+(j-1)*r:g,v=a+j*r,h=y-j*dh;
    m.tread(0,(u+v)/2,w,v-u,h);
    // The upper risers stop a low, tilted shoulder camera beneath the steps.
    if(j<5)m.rect(0,(u+v)/2,w,v-u,h+.019,.104);
    surface(m,0,(u+v)/2,w,v-u,h,m.near?0xebe7dd:stone,m.near?(j?'tile':'path'):null,m.near?4:1);
    band(m,0,v,w,h-dh-.005,h,m.near?0xb5afa2:0x998d7c);
    if(m.near){
      band(m,0,v+.023,w-.03,h-.067,h-.002,0xded6c7);
      surface(m,0,v-.052,w-.041,.126,h+.021,0xd7d1c4);
    }
  }
  for(const s of signs)cheek(m,s*(w*.5+.226),.478,a,run,y);
}
function entrance(m,front){
  const width=front?12.43:10.52,edge=front?9.415:9.147;
  const t=front?5.523:5.077,y=front?4.512:4.297;
  const col=front?oxide:iron,r=front?5.211:4.188;
  m.box(0,(6.38+edge)/2,width,edge-6.38,y,t,pearl,0,0,0,0x889698);
  m.rect(0,(6.469+edge)/2,width+.146,edge-6.211,t+.087,y-.192);
  band(m,0,edge+.053,width-.236,y+.108,t-.172,col);
  for(const s of signs){
    m.box(s*r,8.251,.398,.658,1.592,y+.111,0xdce0df);
    m.rect(s*r,8.243,.538,.806,y+.111,1.49);
  }
  if(!m.near)return;
  // Thin seams and the drip underneath the canopy.
  for(const s of signs){
    band(m,s*3.254,edge+.079,.046,y+.151,t-.16,tint(col,.77));
  }
  relief(m,0,edge+.154,width+.159,.217,y+.041,y+.121,0xb5b7ac,white);
  relief(m,0,edge+.136,width+.167,.211,t-.125,t+.043,ash,white);
  for(const s of signs){
    const x=s*r;
    m.box(x,8.239,.536,.724,1.706,2.201,0xc3c6bd,0,0,0,white);
    m.box(x,8.233,.466,.716,2.182,2.287,white);
    m.box(x,8.231,.532,.814,y-.253,y+.064,ash);
    relief(m,x,8.606,.18,.099,2.341,y-.361,white);
    relief(m,s*(width*.5-.115),edge+.077,.074,.104,y+.143,t-.154,warm);
  }
  if(front){
    for(const h of [y+.15,t-.254])band(m,0,edge+.088,width-.369,h,h+.052,0xe5bb82);
  }
  surface(m,0,(6.7+edge)/2,width-.31,edge-6.976,t+.043,0xa4b0b8,'metal',5);
  for(const x of [-3.206,0,3.206]){
    m.box(x,7.683,1.276,.365,y-.112,y+.094,iron);
    surface(m,x,7.683,1.14,.237,y-.151,0xffedce);
  }
}
function planter(m,x,z,h,seed){
  const w=1.32*h;
  m.rect(x,z,w+.081,w+.071,h*2.601);
  m.box(x,z,w*.893,w*.891,.044,.862*h,0xd8d6ce);
  m.box(x,z,w,w,.767*h,.982*h,white);
  if(m.near){
    surface(m,x,z,w*.789,w*.789,.982*h+.036,0x64503b);
    for(const s of signs)m.frame(x,z,s===1?0:PI,()=>{
      for(const side of [false,true])m.frame(0,0,side?PI/2:0,()=>{
        band(m,0,w*.467,w*.77,.191*h,.743*h,0xecebe7,'tile');
        for(const q of signs)relief(m,q*w*.389,w*.532,w*.059,w*.121,.168*h,.733*h,white);
      });
    });
    m.disc(x,z,.071*h,.956*h,1.492*h,0x66523c,6);
  }
  // An evergreen cut into an irregular taper over the porcelain planter.
  const n=m.near?9:5,shade=seed%2?0x435d32:0x4d6037;
  const at=(t,r,i)=>{
    const u=i%n,a=TAU*u/n+seed+t*.283;
    const b=h*r*(.914+.168*random(seed*11+u));
    return [x+b*cos(a),h*(t+.087*random(u*5+seed)),z+b*sin(a)];
  };
  for(let i=0;i<n;i++){
    const a=at(1.138,.423,i),b=at(1.138,.423,i+1),p=[x-.046*h,2.511*h,z+.091*h];
    if(!m.near){
      m.tri(b,a,p,shade);
      continue;
    }
    const c=at(1.532,.554,i+1),d=at(1.532,.554,i);
    const e=at(2.092,.287,i+1),f=at(2.092,.287,i);
    m.tri(a,b,[x,1.069*h,z],tint(shade,.66));
    panel(m,'leaf',b,a,d,c,0x969c9a);
    panel(m,'leaf',c,d,f,e,i%3?0xabb4a7:0xc9c8ae);
    m.tri(e,f,p,tint(shade,1.063+.211*random(i+seed)));
  }
}

// The pole and hedge in the foreground of the photograph are well away
// from the entrance. A short planted verge marks the eastern edge here.
function branch(m,p,q,r,b,c){
  const a=Math.atan2(q[2]-p[2],q[0]-p[0]);
  const t=Math.atan2(hypot(q[0]-p[0],q[2]-p[2]),q[1]-p[1]);
  const n=r>.13?7:r>.08?4:3;
  function point([x,y,z],u,i){
    const v=u*cos(i*TAU/n),w=u*sin(i*TAU/n);
    return [x+v*cos(t)*cos(a)-w*sin(a),y-v*sin(t),z+v*cos(t)*sin(a)+w*cos(a)];
  }
  for(let i=0;i<n;i++){
    const f=point(p,r,i+1),h=point(p,r,i);
    if(b)m.face(f,h,point(q,b,i),point(q,b,i+1),c);
    else m.tri(f,h,q,c);
  }
}
function leaves(m,x,y,z,w,h,seed){
  const n=m.near?7:5;
  const col=[0x6b803d,0x556d38,0x627641,0x758a4f,0x768447][seed%5];
  const at=(i,b)=>{
    const k=i%n,a=TAU*k/n+seed+(.392*b);
    const r=w*(.756+random(k+seed)*.294);
    return [x+r*cos(a),y+h*(b*.764-.451+.21*random(k+seed*4)),z+.87*r*sin(a)];
  };
  for(let i=0;i<n;i++){
    const a=at(i,0),b=at(i+1,0),p=[x+.052*w,y+h,z-.15*w];
    m.tri(a,b,[x-.11*w,y-h,z+.101*w],tint(col,.793));
    if(!m.near)m.tri(b,a,p,col);
    else{
      const c=at(i+1,1),d=at(i,1);
      m.face(b,a,d,c,tint(col,.831+.246*random(i+seed)));
      m.tri(c,d,p,tint(col,1+.176*random(seed-i)));
    }
  }
}
function tree(m,x,z,h,seed){
  const bark=0x725e4a,foot=[x,-.14,z],trunk=[x+.074,h*.131,z-.061],fork=[x-.012,h*.363,z+.128];
  if(!m.near){
    m.beam(foot,[x,h*.747,z],.244,bark,4);
    m.foliage(()=>leaves(m,x,h*.739,z,.215*h,.331*h,seed));
    return;
  }
  m.rect(x,z,.518,.553,h*.678);
  m.rect(x,z,h*.497,h*.49,h*1.083,h*.365);
  branch(m,foot,trunk,.242,.177,0xb9ab96);
  branch(m,trunk,fork,.177,.146,bark);
  for(let i=0;i<7;i++){
    const a=2.387*i+seed;
    const at=(r,t,d=0)=>[fork[0]+r*h*cos(a+d),t*h,fork[2]+r*h*sin(a+d)];
    const u=.941+.143*random(seed+i),k=.118+i*.033;
    const f=at(.083*u,.312+k),v=at(.125*u,.421+k,.101),q=at(.155*u,.526+k,-.087);
    const c=tint(bark,.842+.237*random(seed-i));
    branch(m,fork,f,.087,.073,c);branch(m,f,v,.067,.048,c);branch(m,v,q,.052,.033,c);
    const b=at(.166*u,.474+k,.574);
    branch(m,f,b,.049,.034,c);
    branch(m,b,at(.188,.562+k,.348),.035,0,c);
    branch(m,b,at(.218,.546+k,.744),.036,0,c);
    branch(m,q,at(.212,.581+k,-.205),.033,0,c);
    branch(m,q,at(.172,.644+k,.198),.037,0,c);
    branch(m,v,at(.209,.487+k,-.395),.033,0,c);
    m.foliage(()=>{
      leaves(m,...q,h*(.084+.027*random(i+20)),.162*h,seed+i);
      if(!(i%2))leaves(m,...b,h*.082,h*.105,seed+12+i);
    });
  }
  const head=[x+.16,h*.846,z-.31],half=[x-.174,h*.611,z-.204];
  branch(m,fork,half,.126,.086,bark);
  branch(m,half,head,.086,.051,bark);
  for(let i=0;i<4;i++){
    const a=1.571*i+seed,r=.082*h;
    const p=[head[0]+cos(a)*r,h*(.903+.047*random(seed+i)),head[2]+sin(a)*r];
    branch(m,head,p,.048,.037,bark);
    for(const s of signs)branch(m,p,[p[0]+s*.495,p[1]+.653,p[2]+s*.281],.035,0,bark);
    m.foliage(()=>leaves(m,...p,.088*h,.115*h,seed+i+3));
  }
}
function verge(m){
  const x=30.165,z=23.851,w=3.129,d=14.376;
  m.box(x,z,w,d,.021,.308,0xaaa291,0,0,0,0x8b8265);
  m.rect(x,z,w+.122,d+.149,1.763);
  for(const s of signs){
    if(m.near){
      m.box(x+s*(w/2-.064),z,.197,d+.073,.263,.427,stone,0,0,0,0xd6d0c5);
      m.box(x,z+s*(d/2-.051),w-.406,.188,.231,.468,stone);
    }
  }
  for(let i=0;i<11;i++){
    const p=z-d/2+.31+i*1.257;
    const r=.485+random(29-i)*.202;
    const at=(k,end)=>{
      const h=r*(end?.672:.88);
      return [x-1.068+k*(end?.264:.377),.784+h,p+end*1.422];
    };
    const col=i%2?0xb7bd99:0xa3ad99;
    const a=at(-1,0),b=at(1,0),c=at(1,1),f=at(-1,1);
    if(!m.near){
      m.face(a,f,c,b,0x5d773b);
      m.face([a[0],.284,p],[f[0],.284,f[2]],f,a,0x496333);
      continue;
    }
    const q=[x-1.004,1.057+r,p+.608];
    for(const [u,v]of [[a,f],[f,c],[c,b],[b,a]]){
      panel(m,'leaf',[u[0],.294,u[2]],[v[0],.294,v[2]],v,u,col);
      m.tri(u,v,q,tint(0x67813e,.913+.172*random(i+u[2])));
    }
  }
  tree(m,x+.312,19.75,10.735,23);
  tree(m,x+.124,27.422,9.738,12);
}

export function hungnamRail(m){
  apron(m);
  stationBody(m);
  for(const face of signs)m.frame(-shear*faceZ*face,0,face===1?0:PI,()=>{
    entrySteps(m,face===1);
    entrance(m,face===1);
    if(face===1)for(const s of signs){
      planter(m,6.286*s,10.607,1.025,s===1?12:7);
      if(m.near)planter(m,13.482*s,7.826,.612,s===1?31:16);
    }
  });
  verge(m);
}
