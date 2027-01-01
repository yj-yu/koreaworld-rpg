// Four buildings along Wonsan Bay. Metres in local frames.
// OpenStreetMap identifies the buildings. Elevations, openings, steps
// and furniture are interpretations of the photographs in NORTH_PHOTOS.
import { PI, TAU, cos, sin, tint } from './model-kit.mjs';
import { pair, edge, panel, patch, stairs, sconce, door, rail, shrub, strip,
  white, dark, chalk, brass, paving } from './sport-kit.mjs';

const ivory=0xfff9ec, milk=0xf4f0e2, shell=0xe4e4df, marble=0xb4b7b1, lead=0x555e62;
const silver=0x8d989e, roof=0x779094, windowBlue=0x65808b;
const breeze=0xb6d4e2, blue=0x719aab, jade=0x35786c, pine=0x455e49;
const cedar=0xb77f4e, teak=0x925130, rust=0xad462c, auburn=0x663f32;
// The lower half of cell 12 contains the same mullions as cell 4,
// without the light pass. Coaches, unoccupied bays and cupboards use it.
function unlit(m,x,z,w,y,h,c){
  const l=x-w/2,r=x+w/2;
  m.face([l,y,z],[r,y,z],[r,h,z],[l,h,z],c,12,[[0,0],[1,0],[1,.484],[0,.484]]);
}
function wing(m,x,z,w,d,h,c,cap=roof,y=-1.779){
  if(!m.near){
    m.box(x,z,w,d,y,h,c,0,3,3,cap);
    return;
  }
  m.box(x,z,w,d,y,h-.422,c,3,4.5,3.45);
  m.rect(x,z,w,d,h,y>0?y:undefined);
  m.box(x,z,w+.423,d+.423,h-.445,h-.113,shell);
  m.box(x,z,w+.638,d+.638,h-.126,h,tint(cap,.83),0,3,3,cap);
  m.loft(x,z,w+.638,d+.638,h,h-.456);
  for(const s of pair){
    m.box(x+s*(w/2+.084),z,.159,d+.342,h-.046,h+.094,tint(cap,.72));
    m.box(x,z+s*(d/2+.084),w+.342,.159,h-.046,h+.094,tint(cap,.72));
  }
}
function wall(m,x,z,a,w,b,h,c,cell,n,rows){
  m.frame(x,z,a,()=>patch(m,0,.096,w,b,h,c,cell,n,rows));
}
function tread(m,quad,height){
  // These are trapezoids. The shared ramp sampler respects both edges.
  m.incline(quad.map(([x,,z])=>[x,z]),height,height);
}
function canopy(m,x,z,w,d,y,h,c){
  m.box(x,z,w,d,y,h-.107,c);
  m.box(x,z,w+.236,d+.182,h-.129,h,lead,0,3,3,roof);
  m.loft(x,z,w+.236,d+.182,h,y);
}


// A fan of stepped seating climbs the bank in front of the stage.
// Two broad transverse walks break the climb. A single tread spans
// each radial aisle, so walking in either direction hits the same risers.
const fan=(a,r,y=0)=>[r*sin(a),y,r*cos(a)-16];
const sector=.256, margin=.026, rake=.862;
function rowBand(m,a,b,r,d,y,c,walk,back=false){
  const p=fan(a,r,y),q=fan(b,r,y),s=fan(a,r+d,y),t=fan(b,r+d,y);
  const bottom=back?-.685:y-.236;
  m.face(s,t,q,p,c);
  m.face(q,p,fan(a,r,bottom),fan(b,r,bottom),tint(c,.768));
  if(walk)tread(m,[s,t,q,p],y);
  if(back)m.face(s,t,fan(b,r+d,bottom),fan(a,r+d,bottom),tint(c,.755));
}
function audience(m){
  const first=43.4,end=first+34*rake+5.4;
  if(!m.near){
    for(let j=-3;j<3;j++){
      const a=j*sector,b=a+sector;
      for(const [r,d,y,h,c] of [[first,11*rake,0,1.98,rust],[first+11*rake,2.7,1.98,1.98,chalk],
        [first+11*rake+2.7,12*rake,1.98,4.14,rust],[first+23*rake+2.7,2.7,4.14,4.14,chalk],
        [first+23*rake+5.4,11*rake,4.14,6.12,blue]]){
        m.face(fan(a,r+d,h),fan(b,r+d,h),fan(b,r,y),fan(a,r,y),c,12,[[0,.52],[1,.52],[1,1],[0,1]]);
      }
      m.face(fan(a,end,6.12),fan(b,end,6.12),fan(b,end,-.7),fan(a,end,-.7),paving);
    }
    return;
  }
  for(let j=-3;j<=3;j++){
    const a=j*sector;
    let r=first;
    for(let row=0;row<34;row++){
      const y=.18*(row+1);
      if(row===11||row===23){
        rowBand(m,a-margin,a+margin,r,2.7,y-.18,chalk,true);
        if(Math.abs(j)===3){
          const u=a+(j>0?margin:-margin);
          m.face(fan(u,r,-.536),fan(u,r+2.7,-.536),fan(u,r+2.7,y-.18),fan(u,r,y-.18),paving);
        }
        if(j<3)for(let q=0;q<2;q++){
          const u=a+margin+.102*q;
          rowBand(m,u,u+.102,r,2.7,y-.18,chalk,true);
        }
        r+=2.7;
      }
      rowBand(m,a-margin,a+margin,r,rake,y,row%2?marble:chalk,true,row===33);
      if(Math.abs(j)===3){
        const s=j>0?1:-1;
        const u=a+s*margin;
        m.face(fan(u,r,-.536),fan(u,r+rake,-.536),fan(u,r+rake,y),fan(u,r,y),paving);
      }
      if(j<3){
        // Keep each bank solid and both aisles open. Near seats have
        // a shallow pan and a raised, contrasting back edge.
        const c=row<23?0xcb4b30:0x5185a8;
        const count=Math.floor((r+rake*.5)*.204/.5);
        for(let i=0;i<2;i++){
          const u=a+margin+.102*i,v=u+.102;
          rowBand(m,u,v,r,rake,y,marble,false,row===33);
          m.block([fan(u,r),fan(v,r),fan(v,r+rake),fan(u,r+rake)].map(([x,,z])=>[x,z]),y+.514);
        }
        for(let i=0;i<count;i++){
          const u=a+margin+.204*(i+.5)/count,v=.211/(r+.44);
          const p=fan(u-v,r+.197,y+.12),q=fan(u+v,r+.197,y+.12);
          const b=fan(u-v,r+.606,y+.087),d=fan(u+v,r+.606,y+.087);
          m.face(b,d,q,p,c);
          m.face(b,d,fan(u+v*.82,r+.694,y+.286),fan(u-v*.82,r+.694,y+.286),tint(c,.875));
        }
      }
      r+=rake;
    }
    // A continuous landing at the top of the seven aisles.
    const lip=(u,v)=>{
      rowBand(m,u,v,end,2.92,6.12,shell,true,true);
      const q=fan(u,end+2.827,6.12),p=fan(v,end+2.827,6.12);
      edge(m,[q[0],q[2]],[p[0],p[2]],w=>{
        m.box(0,0,w+.036,.238,5.922,7.276,0x9fbbc9);
        m.box(0,0,w+.055,.298,7.267,7.401,milk);
        m.rect(0,0,w+.036,.238,7.414,5.912);
      });
    };
    lip(a-margin,a+margin);
    if(j<3)for(let i=0;i<2;i++)lip(a+margin+.102*i,a+margin+.102*(i+1));
  }
}


// The circular canopy stands on the two outer columns and rear wall.
// A lower chord joins successive triangular webs. The outer ring carries
// downlights, independent of the sky material or current weather.
function rig(m){
  const n=m.near?28:16, height=15.724;
  const node=(j,r,h)=>[r*sin(j*TAU/n),h,3.025+r*cos(j*TAU/n)];
  for(let j=0;j<n;j++){
    const k=j+1;
    for(const [r,u,t,v] of [[.615,height,10.25,15.119],[10.25,15.119,20.422,13.916]]){
      m.face(node(j,r,u),node(k,r,u),node(k,t,v),node(j,t,v),j%2?milk:chalk);
    }
    m.face(node(j,20.422,13.916),node(k,20.422,13.916),node(k,20.422,13.426),node(j,20.422,13.426),ivory);
    if(!m.near)continue;
    for(const [r,h] of [[6.191,12.944],[13.399,12.31],[20.147,12.758]]){
      m.beam(node(j,r,h),node(k,r,h),.114,ivory);
      m.beam(node(j,r,h),node(j+.5,r-3.71,h+1.421),.087,ivory);
      m.beam(node(k,r,h),node(j+.5,r-3.71,h+1.421),.087,ivory);
    }
    const p=node(j,20.211,13.479),q=node(j,20.147,12.758);
    m.beam(p,q,.124,ivory);
    m.beam(q,node(j,13.399,12.31),.11,ivory);
    if(j%2)continue;
    m.beam(node(j,13.399,12.31),node(j,6.191,12.944),.095,ivory);
    m.beam(node(j,6.191,12.944),[0,14.539,3.025],.095,chalk);
    const [x,y,z]=node(j,12.615,12.39);
    m.disc(x,z,.165,y-.425,y,dark,6);
    m.disc(x,z,.149,y-.465,y-.396,ivory,6);
    m.frame(x,z,-j*TAU/n,()=>panel(m,0,.17,.187,y-.411,y-.186,white,7));
  }
  // Amber bulbs along the visible lower chord, and upright spots at
  // each side of the proscenium. No extra scene lights or timers.
  if(m.near){
    for(let i=0;i<n;i++){
      m.beam(node(i,20.304,13.129),node(i+1,20.304,13.129),.088,dark);
      for(let j=0;j<3;j++){
        const [x,h,z]=node(i+j/3,20.287,13.08);
        m.frame(x,z,-(i+j/3)*TAU/n,()=>{
          panel(m,0,.011,.154,h-.157,h+.014,white,7);
          m.face([-.079,h-.127,.053],[.079,h-.127,.053],[.079,h-.127,-.095],[-.079,h-.127,-.095],white,7);
        });
      }
    }
    for(const s of pair){
      m.box(13.613*s,.455,2.189,.273,9.521,9.612,lead);
      for(const t of [-1,0,1]){
        const x=13.613*s+t*.676;
        m.box(x,.47,.373,.427,9.123,9.612,lead);
        panel(m,x,.706,.319,9.179,9.417,white,7);
      }
    }
  }
  m.disc(0,3.025,.704,14.621,height,ivory,n);
  for(const s of pair){
    const x=19.447*s;
    m.disc(x,6.567,.658,-.74,12.867,ivory,14);
    m.disc(x,6.567,.91,12.654,13.627,shell,14);
    m.rect(x,6.567,1.301,1.316,12.895);
  }
  // Approximate the sloping skin with four narrow landing bands.
  if(!m.near)return;
  m.loft(0,3.025,1.436,1.436,height,13.946);
  for(let j=0;j<n;j++){
    for(const [a,b,h] of [[.55,4.742,15.637],[4.742,10.25,15.322],[10.25,15.31,14.875],[15.31,20.422,14.191]]){
      (m.lofts??=[]).push(m.obstacles.length);
      m.block([node(j,a,h),node(j+1,a,h),node(j+1,b,h),node(j,b,h)].map(([x,,z])=>[x,z]),h,12.294);
    }
  }
}

// Circular apron with an inset row of small windows below the front lip.
// The two stair flights meet the straight half of the stage.
const floor=1.77;
function apron(m){
  const n=m.near?24:12,a=22.167;
  m.box(0,-3.002,69.8,17.604,-1.692,floor,shell,3,4.9,2.47,ivory);
  m.tread(0,-3.002,69.8,17.604,floor);
  const point=(i,height,r=1)=>{
    const t=(2*i/n-1)*.984;
    return [a*sin(t)/sin(.984)*r,height,5.8+.062+11.836*(cos(t)-cos(.984))/(1-cos(.984))-(1-r)*19.1];
  };
  for(let i=0;i<n;i++){
    const p=point(i,floor),q=point(i+1,floor);
    const u=[p[0],floor,5.793],v=[q[0],floor,5.793];
    m.face(p,q,v,u,ivory);
    tread(m,[p,q,v,u],floor);
    const t=point(i,1.394),b=point(i+1,1.394);
    m.face(p,q,b,t,milk);
    m.face(t,b,point(i+1,1.42,.974),point(i,1.42,.974),marble);
    m.face(point(i,1.42,.974),point(i+1,1.42,.974),point(i+1,-1.214,.974),point(i,-1.214,.974),chalk);
    if(!m.near||i%2||i===0)continue;
    const [x,,z]=point(i,0,.975);
    m.frame(x,z,-(2*i/n-1)*.984,()=>{
      m.box(0,0,1.623,.158,.478,1.212,milk);
      for(const k of pair)panel(m,.38*k,.096,.696,.56,1.146,lead,4);
    });
  }
  for(const s of pair){
    stairs(m,s*27.7,5.798,6.416,1.34,10,.429,.177);
    if(!m.near)continue;
    for(const k of pair){
      const x=s*27.7+k*3.142;
      rail(m,x,7.12,.162,1.763);
      m.beam([x,2.693,7.148],[x,.913,11.37],.091,lead);
      for(let i=0;i<=10;i+=2){
        const z=7.15+.423*i,y=1.77-.177*i;
        m.box(x,z,.086,.081,y-.09,y+.928,lead);
      }
      m.rect(x,9.238,.127,4.57,2.69);
    }
    for(const x of [3.658,12.866]){
      const z=x<4?19.191:15.621;
      m.frame(x*s,z,-s*(x<4?.142:.564),()=>{
        m.box(0,0,4.221,1.007,-.369,.397,shell,3,1.7,.542,teak);
        m.rect(0,0,4.221,1.007,.43);
        for(let i=0;i<8;i++){
          const q=i*.5-1.777;
          m.disc(q,0,.298,.28,.588,pine,6);
          m.ring(q,.011,.256,.265,.55,.117,.136,.751+.063*cos(i),i%3?0xdb8099:0xf2c990,6);
        }
      });
    }
  }
}

function backdrop(m){
  wing(m,.35,-12.264,17.128,1.67,7.837,milk);
  wing(m,0,-7.83,43.613,7.98,11.317,shell);
  m.box(0,-3.675,43.34,.435,1.734,10.167,cedar,6,2.53,8.5);
  m.rect(0,-3.675,43.34,.435,10.17);
  canopy(m,0,-3.305,44.813,3.735,10.161,10.796,ivory);
  for(const s of pair){
    wing(m,s*28.238,-6.141,13.226,11.341,9.232,milk);
    m.box(s*28.228,-.254,13.147,.53,1.723,8.574,cedar,6,2.68,7);
    m.rect(s*28.228,-.254,13.147,.53,8.578);
    canopy(m,s*28.228,-.128,13.333,2.024,8.463,9.033,ivory);
    m.box(s*14.455,-1.82,5.933,3.659,floor,10.428,teak,6,1.442,6);
    m.rect(s*14.455,-1.82,5.933,3.659,10.43);
    m.box(s*14.455,-1.79,6.565,4.375,10.384,10.794,milk);
    m.loft(s*14.455,-1.79,6.565,4.375,10.794,10.384);
    if(!m.near)continue;
    for(const x of [14.455,28.228]){
      const w=x<20?5.5:11.433;
      for(let j=-2;j<=2;j++){
        const a=x*s+.339*w*j/2;
        m.box(a,.13,.388,.364,floor,x<20?10.37:8.472,teak);
        m.box(a,.31,.105,.059,floor+.234,x<20?10.251:8.318,ivory);
      }
    }
    door(m,s*19.621,-3.442,2.15,floor,3.287,auburn);
    for(const x of [8.671,10.877]){
      m.box(x*s,-3.188,.346,.57,floor,9.618,teak);
      m.box(x*s,-2.929,.107,.118,2.249,9.349,brass);
    }
    sconce(m,s*17.898,-3.32,3.61);
    for(let i=0;i<3;i++){
      const x=s*(3.182+i*2.435);
      m.box(x,-3.36,.051,.222,floor,9.926,teak);
    }
    // Paired monitor speakers at the stage return.
    for(let j=0;j<2;j++){
      const x=s*(8.943+j*.645);
      m.box(x,10.177,.63,.655,floor,2.337,dark);
      panel(m,x,10.516,.517,1.831,2.265,lead);
      m.rect(x,10.177,.635,.652,2.337);
    }
  }
  for(const y of [2.085,9.756])m.box(0,-3.298,22.911,.317,y,y+.171,teak);
  if(!m.near)return;
  for(const x of [-5.1,0,5.1]){
    const z=x?12.46:13.65;
    m.disc(x,z,.23,floor,1.856,lead,10);
    m.box(x,z,.054,.054,1.828,3.026,dark);
    m.beam([x,2.937,z+.09],[x,3.208,z-.381],.047,silver);
    m.beam([x,3.175,z-.315],[x,3.286,z-.469],.095,dark,6);
    m.rect(x,z,.34,.33,3.224);
  }
}
function gallery(m){
  const n=m.near?16:8;
  for(let i=0;i<n;i++){
    const a=-.794+i*1.588/n,b=a+1.588/n;
    const p=fan(a,81.341),q=fan(b,81.341);
    edge(m,[p[0],p[2]],[q[0],q[2]],w=>{
      m.box(0,0,w+.37,.685,-1.226,9.821,0xa4c6d6,3,5,3);
      m.rect(0,0,w+.091,.675,9.824);
      m.box(0,0,w+.611,1.73,9.704,10.168,ivory);
      m.loft(0,0,w+.519,1.73,10.169,9.697);
      if(!m.near)return;
      for(const s of pair)m.box(s*(w/2-.45),-.38,.479,.324,6.112,9.742,ivory);
      if(i%3===0)m.frame(0,0,PI,()=>panel(m,0,.379,2.383,6.357,8.543,lead,4));
    });
  }
  m.frame(0,64.877,PI,()=>{
    m.box(0,0,18.953,.532,10.033,11.976,milk);
    m.loft(0,0,18.944,.533,11.976,10.044);
    panel(m,0,.281,18.689,10.122,11.883,white,11);
  });
}
export function songdowonStage(m){
  apron(m);backdrop(m);rig(m);audience(m);gallery(m);
}

// The two-storey entrance range meets an eleven-level slab at a right
// angle. Fold the end of each balcony around the corner of the tower.
function rooms(m){
  const x=11.276,z=46.69,w=14.142,d=54.456,b=4.718,r=3.216;
  wing(m,x,z,w,d,34.173,0xb7cbce);
  wing(m,10.155,8.436,14.473,21.669,11.475,breeze);
  wing(m,11.9,50.755,10.782,22.038,38.142,shell,roof,34.115);
  wall(m,6.509,50.755,PI/2,21.913,34.186,37.742,marble,2,6,1);
  wall(m,17.291,50.755,-PI/2,21.913,34.186,37.742,marble,2,6,1);
  for(const s of pair){
    m.frame(x+s*w/2,z,-s*PI/2,()=>{
      patch(m,0,.043,d-.084,b-.106,33.751,0x8fb3b7,m.near?13:1,13,9);
      patch(m,0,.079,d-.117,.133,4.372,blue,13,13,1);
      if(!m.near)return;
      // A metre-deep parapet and a separate white edge catch the light
      // even when the sun is nearly parallel to this side of the hotel.
      for(let f=0;f<9;f++){
        const h=b+r*f;
        m.box(0,.896,d+.953,1.909,h-.267,h,marble,0,3,3,breeze);
        m.loft(0,.896,d+.953,1.909,h,h-.267);
        m.box(0,1.765,d+.968,.161,h-.071,h+.916,0x9fbdbb);
        m.box(0,1.761,d+1.016,.23,h+.89,h+.976,shell);
        m.rect(0,1.775,d+.949,.165,h+.976,h-.192);
        for(const k of pair){
          m.box(k*(d/2+.389),.917,.171,1.835,h,h+.965,0x9ebbbb);
          m.rect(k*(d/2+.389),.917,.171,1.835,h+.959,h-.176);
        }
      }
      m.box(0,1.756,d+.98,.263,32.648,34.255,shell);
      m.box(0,.913,d+.979,1.829,33.783,34.213,0xa0b7b4);
      m.loft(0,.913,d+.979,1.829,34.213,32.648);
      for(let j=-5;j<=5;j++){
        const u=j*d/13;
        m.box(u,.826,.136,1.732,b-.216,33.947,0xbad5d4);
        m.box(u,1.927,.181,.166,b-.545,34.265,milk);
        m.rect(u,1.019,.168,1.935,34.237,b-.541);
      }
    });
    const front=z+s*d/2;
    m.frame(x,front,s>0?0:PI,()=>{
      patch(m,0,.057,8.561,b,33.628,marble,2,4,9);
      patch(m,0,.073,12.234,.388,b-.272,jade,13,5,1);
      if(!m.near)return;
      for(let j=-2;j<=2;j++)m.box(j*2.652,.151,.243,.46,-.062,b,milk);
      m.box(0,.302,w+.488,1.316,b-.23,b+.026,marble);
      m.loft(0,.302,w+.488,1.316,b+.024,b-.23);
      for(let j=0;j<9;j++){
        const h=b+r*j;
        for(const side of pair){
          m.box(4.712*side,.161,.29,.215,h+1.925,h+2.336,shell);
          m.box(5.336*side,.148,.25,.269,h+1.847,h+2.286,milk);
        }
      }
    });
  }
}

// Windows alternate between a dark transom and a reflective lower pane.
// The lettered name is over the glass doors, facing the drop-off.
function reception(m){
  const x=-29.775,z=66.2,w=57.456;
  wing(m,-26.429,58.088,w,16.224,10.911,milk);
  m.box(-26.429,z+.138,w,.492,4.33,4.742,shell);
  m.box(-26.429,z+.215,w,.573,9.794,10.629,0xabc1be);
  for(let i=0;i<16;i++){
    const a=-26.429+(i-7.5)*w/16;
    m.box(a,z+.092,3.292,.272,4.703,9.874,lead);
    if(i%4)unlit(m,a,z+.241,2.951,4.859,9.706,0x83c4c3);
    else panel(m,a,z+.241,2.951,4.859,9.706,0x83c4c3,4);
    if(m.near){
      for(const s of pair){
        m.box(a+s*1.594,z+.281,.08,.172,4.729,9.802,shell);
        m.box(a+s*1.594,z+.378,.083,.087,8.971,9.508,ivory);
      }
      m.box(a,z+.205,3.23,.173,8.529,8.661,lead);
    }
    if(Math.abs(a-x)>5.82)panel(m,a,z+.093,3.017,.661,4.284,windowBlue,4);
  }
  m.frame(x,z,0,()=>{
    const y=stairs(m,0,.091,11.867,9.36,2,.461,.179);
    m.box(0,.096,11.26,.299,.132,4.746,0xe0d3b7,3);
    // Two overlapping flights of concrete, on four paired piers.
    canopy(m,0,3.456,12.943,6.83,4.864,5.429,0xc6ceca);
    canopy(m,0,8.106,12.04,4.498,5.727,6.38,0xa9bbb6);
    for(const s of pair){
      for(const u of [3.884,4.935]){
        m.box(u*s,5.471,.584,8.407,5.31,5.864,shell);
        m.loft(u*s,5.471,.584,8.407,5.865,5.32);
        const b=u*s;
        m.box(b,6.442,.616,1.811,.194,5.113,0x9a9f9a);
        m.rect(b,6.442,.652,1.861,5.12);
        if(!m.near)continue;
        for(const a of pair)m.box(b+a*.31,6.442,.075,1.946,y-.042,4.901,ivory);
        sconce(m,b,7.391,3.535);
      }
      m.box(4.684*s,.248,.858,.481,y,4.815,ivory);
      if(m.near){
        m.box(4.684*s,.493,.628,.058,y+.191,4.647,0xd6c6af,3,1.3,1.328);
        sconce(m,4.684*s,.627,2.645);
      }
    }
    panel(m,0,.278,8.222,y,4.432,silver,4);
    for(const u of [-1.966,1.966])door(m,u,.284,3.826,y,3.631,brass);
    m.box(0,.421,3.889,.248,3.945,4.833,teak);
    panel(m,0,.562,3.744,4.031,4.765,white,8);
    if(!m.near)return;
    for(const s of pair){
      for(const k of [1.966,3.756]){
        const u=k*s;
        for(let j=0;j<12;j++){
          const pt=i=>[u+.227*cos(i*TAU/12),1.943+.227*sin(i*TAU/12),.544];
          m.beam(pt(j),pt(j+1),.041,brass);
        }
        for(const t of pair)m.beam([u+.142*t,1.794,.545],[u-.142*t,2.092,.545],.037,brass);
      }
      for(const z of [2.447,5.821])m.disc(s*2.77,z,.301,4.773,4.896,milk,8);
    }
  });
  if(!m.near)return;
  // The planted screens stop short of the forecourt and do not run
  // across the path from the coach to the two shallow steps.
  for(const [a,n] of [[-53.529,9],[-22.048,13]]){
    strip(m,a+n*.843,68.65,n*1.686,3.366,.163,pine);
    for(let i=0;i<n;i++)shrub(m,a+.883+i*1.686,68.66,.162,1.503+.581*(.5+.5*sin(i*2.15)),i);
  }
  for(const u of [-6.103,6.103]){
    m.box(x+u,75.166,1.731,1.974,-.173,.714,paving,3,1,1,teak);
    m.rect(x+u,75.166,1.731,1.974,.712);
    shrub(m,x+u,75.166,.728,1.011,u);
  }
}

// Excursion coach on the forecourt. Rubber and wheel centres turn
// around the same axle, the narrow mirror stays inside the body bounds.
function coach(m,x,z,a){
  if(!m.near)return;
  const cream=0xf7efdd, ocean=0x3382a7, tyre=0x262825,glass=0x314655;
  m.frame(x,z,a,()=>{
    m.box(0,0,2.476,11.592,.487,1.508,cream);
    m.box(0,-.042,2.422,11.34,1.5,3.109,glass);
    m.box(0,-.068,2.498,11.359,3.089,3.373,cream);
    m.box(0,-1.473,1.813,4.433,3.321,3.658,milk);
    m.rect(0,0,2.544,11.591,3.384);
    m.rect(0,-1.473,1.813,4.433,3.661);
    for(let j=-5;j<=5;j++)m.box(0,-1.47+j*.322,1.272,.167,3.608,3.693,silver);
    for(const s of pair){
      m.frame(s*1.218,0,-s*PI/2,()=>{
        m.box(0,0,11.34,.074,1.464,1.834,ocean);
        m.box(0,.013,11.27,.078,2.891,3.185,cream);
        m.box(0,.013,11.52,.075,.768,.921,0x6baabd);
        for(let j=0;j<9;j++){
          const u=(4-j)*1.22;
          m.box(u,.012,1.155,.053,1.86,2.83,lead);
          unlit(m,u,.049,1.111,1.919,2.781,blue);
        }
        for(let j=-2;j<=2;j++){
          m.box(j*1.118,.027,1.065,.053,1.03,1.391,shell);
          m.box(j*1.118,.068,.273,.034,1.288,1.335,lead);
        }
        if(s>0){
          for(const u of [4.218,4.849]){
            m.box(u,.063,.612,.071,.565,2.916,cream);
            for(const y of [.722,1.793])panel(m,u,.115,.488,y,y+.984,dark);
          }
        }
      });
      for(const p of [-3.711,3.356]){
        const axle=(u,v)=>[s*u,.502,p+v];
        m.beam(axle(.923,0),axle(1.309,0),.993,tyre,12);
        for(let j=0;j<12;j++){
          const point=(k,u,r)=>[s*u,.502+r*cos(k*TAU/12),p+r*sin(k*TAU/12)];
          const b=point(j,1.31,.504),d=point(j+1,1.31,.504);
          m.face(b,d,point(j+1,1.31,.318),point(j,1.31,.318),tyre);
          m.tri(point(j,1.321,0),point(j,1.321,.322),point(j+1,1.321,.322),marble);
          m.tri(point(j,1.328,0),point(j,1.328,.178),point(j+1,1.328,.178),lead);
        }
      }
      m.frame(0,0,s>0?0:PI,()=>{
        unlit(m,0,5.668,2.314,1.518,3.054,blue);
        m.box(0,5.735,2.504,.21,.498,.764,silver);
        m.box(0,5.801,1.147,.106,.835,1.244,dark);
        for(let i=0;i<3;i++)m.box(0,5.864,1.071,.069,.913+i*.106,.944+i*.106,marble);
        for(const d of pair){
          m.box(d*.934,5.797,.489,.088,.884,1.172,s>0?ivory:rust);
          m.box(d*1.125,5.844,.093,.045,.88,1.136,brass);
        }
      });
      m.beam([s*1.121,2.978,5.408],[s*1.268,2.891,5.722],.063,lead);
      m.box(s*1.269,5.733,.162,.129,2.543,2.939,dark);
    }
    m.beam([-.988,1.657,5.735],[-.267,1.917,5.734],.045,dark);
    m.beam([.231,1.664,5.733],[.945,1.919,5.734],.045,dark);
  });
}

// Courtyard edges come from the two voids in the mapped perimeter.
// The low range ends in a round bay. Its top uses short, flat chords
// rather than a large rectangular hit box over the two outside corners.
function serviceRanges(m){
  function range(x0,z0,x1,z1,h,c=0xc9d7da){
    const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0;
    wing(m,x,z,w,d,h,c);
    for(const s of pair){
      wall(m,x,z+s*d/2,s>0?0:PI,w-.413,.551,h-.761,c,2,Math.round(w/3.872),2);
      wall(m,x+s*w/2,z,-s*PI/2,d-.332,.532,h-.775,c,13,Math.round(d/4.071),2);
    }
  }
  range(-124.093,.127,-110.963,17.998,6.847);
  range(-110.966,1.613,-87.288,21.352,7.114,milk);
  range(-87.291,1.629,-54.311,15.832,7.483);
  range(-79.672,15.836,-67.633,20.594,6.872,milk);
  range(-54.318,-21.169,-37.425,16.112,9.04);
  range(-37.439,-16.959,27.665,2.317,10.352);
  range(-54.509,15.949,-39.031,49.979,9.861);
  range(-58.921,36.189,-54.463,56.417,8.672,milk);
  range(-39.043,2.188,-26.482,27.091,9.218);
  range(-28.288,26.991,-13.163,50.015,10.139);
  range(-26.636,8.424,-12.591,27.091,10.318);
  range(.307,2.293,2.966,49.997,10.024);
  range(27.663,-50.797,78.412,-2.456,8.968,0xc3cfca);
  range(38.788,-2.509,65.931,1.547,8.263);
  const n=m.near?20:10,x=54.249,z=-72.394,r=18.768;
  range(35.483,z,73.015,-50.674,9.288,milk);
  const p=(j,y,R=r)=>[x-R*cos(j*PI/n),y,z-R*sin(j*PI/n)];
  for(let j=0;j<n;j++){
    const u=p(j,9.526),v=p(j+1,9.526);
    m.face(p(j,-1.664),p(j+1,-1.664),v,u,0xa6bdba);
    m.wall(p(j,.58,r+.079),p(j+1,.58,r+.079),p(j,8.764,r+.079),p(j+1,8.764,r+.079),breeze,13,m.near?1:2,2);
    m.face(p(j,9.013,r+.113),p(j+1,9.013,r+.113),p(j+1,9.584,r+.113),p(j,9.584,r+.113),milk);
    m.tri([x,9.526,z],u,v,roof);
    if(m.near)(m.lofts??=[]).push(m.obstacles.length);
    m.block([[u[0],z+.064],[v[0],z+.064],[v[0],v[2]],[u[0],u[2]]],9.534,-1.648);
    if(m.near){
      m.beam(p(j,-.122,r+.136),p(j,9.161,r+.136),.213,ivory);
      m.beam(p(j,4.631,r+.175),p(j+1,4.631,r+.175),.342,milk);
    }
  }
  if(!m.near)return;
  for(const [u,v,h] of [[-106,10,7.114],[-73.568,10.019,7.483],[-45.737,8,9.04],
    [-16.651,-6.861,10.352],[38.155,-31.622,8.968],[64.967,-27.242,8.968]]){
    for(const k of pair){
      m.box(u+k*1.645,v,2.462,4.686,h-.045,h+1.063,marble);
      m.box(u+k*1.645,v,2.568,4.759,h+1.049,h+1.216,milk);
      m.rect(u+k*1.645,v,2.588,4.749,h+1.221,h-.057);
      for(let i=-3;i<=3;i++)m.box(u+k*1.645,v+i*.541,1.95,.347,h+1.157,h+1.264,lead);
    }
  }
}
export function songdowonHotel(m){
  rooms(m);reception(m);serviceRanges(m);
  coach(m,-1.623,80.123,PI/2+.015);
}
// The central stair bay splits two darker lines of amber windows.
// On the flanks the green spandrels continue around open balconies.
const green=0x639789,foam=0x9abeb0,bottle=0x336b5e;
const honey=0xc89969,smoke=0x6d5542,bronze=0x654431;
function glassBand(m,x,z,w,y,h,n){
  m.box(x,z,w,.195,y,h,smoke);
  if(!m.near){
    panel(m,x,z+.113,w,y+.088,h-.095,honey,4);
    return;
  }
  const d=w/n;
  for(let i=0;i<n;i++){
    const u=x-w/2+(i+.5)*d;
    const lit=(i*7+Math.round(y*5))%13<(y<6?7:3);
    if(lit)panel(m,u,z+.128,d-.119,y+.094,h-.079,honey,4);
    else unlit(m,u,z+.128,d-.119,y+.094,h-.079,i%3?honey:0xeab185);
    m.box(u-d/2,z+.128,.099,.178,y,h,bronze);
    if(i%4===2)m.box(u+.244*d,z+.166,.171,.111,y+.129,h-.166,0xe4c49d);
  }
  m.box(x,z+.116,w,.173,y-.119,y+.117,bronze);
  m.box(x,z+.126,w,.158,h-.046,h+.099,teak);
}
function harbourTower(m){
  const a=-11.943,b=-9.034,w=20.946;
  m.frame(a,b,PI/4,()=>{
    wing(m,0,0,w,w,32.448,green);
    for(const turn of [0,PI/2,PI,-PI/2]){
      m.frame(0,0,turn,()=>{
        for(let j=0;j<7;j++){
          const y=7.903+3.436*j;
          const tip=j===6;
          glassBand(m,0,w/2+.106,w-.233,y+.66,y+3.035,7);
          const d=tip?2.108:1.411;
          m.box(0,w/2+d/2,w+2*d,d,y-.183,y+.917,tip?bottle:foam);
          m.rect(0,w/2+d/2,w+2*d,d,y+.919,y-.173);
          if(!m.near)continue;
          m.box(0,w/2+d-.022,w+2*d+.162,.183,y+.857,y+1.014,milk);
          m.box(0,w/2+d-.031,w+2*d+.089,.179,y-.255,y-.098,green);
          for(const s of pair)m.box(s*(w/2-.039),w/2+.199,.21,.322,y-.114,y+3.482,bottle);
        }
        m.box(0,w/2+.668,w+3.424,1.774,31.221,32.293,foam);
        m.loft(0,w/2+.668,w+3.424,1.774,32.295,31.219);
      });
    }
  });
  // The projecting corner is seen head-on from the entrance drive.
  for(const s of pair){
    const x=a+s*4.027,z=b+13.656;
    m.frame(x,z,0,()=>{
      m.box(0,0,5.296,4.918,7.952,33.287,green,3);
      m.rect(0,0,5.296,4.918,33.292,7.961);
      m.box(0,2.531,5.399,.396,8.013,33.194,green);
      for(const side of pair)m.box(side*2.558,2.768,.118,.192,8.093,33.169,shell);
    });
  }
  const z=b+14.895;
  m.box(a,z,3.842,4.076,8.015,34.307,bottle);
  m.rect(a,z,3.842,4.076,34.315,8.024);
  for(let f=0;f<7;f++){
    const y=8.267+3.397*f;
    panel(m,a,z+2.053,3.518,y,y+3.161,smoke,4);
  }
  m.box(a,z+1.954,4.311,.672,32.109,34.718,ivory);
  m.box(a,z+2.331,3.856,.183,32.328,34.518,green);
  m.loft(a,z+2.011,4.311,.686,34.718,32.116);
  wing(m,a-1.084,b-1.289,9.372,8.154,34.994,foam,roof,32.397);
}
function podium(m){
  const cx=2.064;
  wing(m,-4.03,2.003,49.469,25.593,8.486,foam);
  wing(m,-34.605,3.009,11.846,13.612,7.473,green);
  wing(m,25.178,2.807,9.047,28.817,8.112,green);
  wing(m,35.035,-.134,13.867,14.106,7.926,foam);
  m.frame(30.13,5.556,PI/6,()=>wing(m,0,0,6.014,20.913,8.166,green));
  glassBand(m,-4.029,14.916,49.443,4.784,7.816,16);
  glassBand(m,24.933,17.319,8.559,4.781,7.596,3);
  glassBand(m,-34.674,9.881,11.447,4.006,6.875,4);
  m.box(-4.032,15.069,49.547,.575,4.116,4.817,green);
  m.box(-4.029,15.155,49.637,.702,7.659,8.479,foam);
  wall(m,42.003,-.143,-PI/2,13.68,.733,7.124,honey,13,5,2);
  wall(m,-40.536,2.993,PI/2,13.407,.683,6.978,honey,13,4,2);
  wall(m,7.921,-10.791,PI,16.763,.737,7.775,honey,13,6,2);
  wall(m,22.649,-11.608,PI,12.528,.735,7.545,honey,2,4,2);
  if(m.near){
    for(let i=-7;i<5;i++){
      const x=cx+i*3.656;
      if(Math.abs(i)<2)continue;
      if(i%3)unlit(m,x,14.878,2.92,.562,3.694,honey);
      else panel(m,x,14.878,2.92,.562,3.694,honey,4);
      m.box(x+1.741,15.078,.624,.752,-.494,4.364,green);
      m.box(x+1.741,15.079,.772,.846,-.315,.583,lead);
    }
    for(const x of [-37.267,-32.217,22.715,26.875]){
      panel(m,x,x<0?9.887:17.384,3.347,.839,3.796,windowBlue,4);
    }
  }
  // A pair of warm lights and an outer fascia frame the drop-off.
  m.frame(cx,14.805,0,()=>{
    const y=stairs(m,0,.081,12.082,3.103,3,.433,.167);
    canopy(m,0,3.115,13.842,6.108,4.192,4.913,foam);
    m.box(0,6.137,13.967,.192,4.028,4.914,green);
    m.box(0,6.269,6.011,.322,4.164,5.451,milk);
    panel(m,0,6.466,5.846,4.215,5.37,white,9);
    door(m,0,.135,3.274,y,3.527,bronze);
    for(const s of pair){
      door(m,s*3.313,.114,3.111,y,3.514,bronze);
      m.box(5.522*s,2.683,.783,1.331,y-.324,4.263,marble,3,1,.65);
      m.rect(5.522*s,2.683,.786,1.343,4.276);
      m.box(5.522*s,2.672,1.064,1.791,3.921,4.312,foam);
      if(!m.near)continue;
      sconce(m,5.522*s,3.457,2.934);
      sconce(m,5.311*s,.214,2.761);
      m.box(s*2.614,3.386,2.151,1.111,4.063,4.287,ivory);
    }
  });
}
export function tongmyongHotel(m){
  podium(m);harbourTower(m);
}


// For Songdowon Restaurant the plan is mapped. The tiled wings, fretwork
// and outdoor grill tables are a local interpretation. The roof turns up at
// the four corners and the upper gable sits on a short sloping hip.
const tile=0x4a606c,lapis=0x337274,vermilion=0x9d4137,paper=0xeace9f;
function tiled(m,w,d,base,top){
  const a=w/2+1.021,b=d/2+1.113,c=a-b*.732;
  const n=m.near?12:4;
  const p=(u,v,s)=>{
    const low=Math.max(0,1-v/.552);
    return [u*(c+(a-c)*low),base+(top-base)*v*(.634+.366*v)+.595*u**4*low**2,s*b*(1-v)];
  };
  const lower=([x,y,z],h)=>[x,y-h,z];
  for(const s of pair){
    const tiers=m.near?[0,.235,.552,.778,1]:[0,.552,1];
    for(let j=0;j<n;j++){
      const i=j*2/n-1,k=(j+1)*2/n-1;
      for(let t=1;t<tiers.length;t++){
        const u=tiers[t-1],v=tiers[t];
        const A=p(i,u,s),B=p(k,u,s),C=p(k,v,s),D=p(i,v,s);
        m.face(A,B,C,D,tint(tile,1-.085*s),14);
        if(m.near&&j%2)m.beam(A,D,.109,0x6c8287);
      }
      const A=p(i,0,s),B=p(k,0,s);
      m.face(A,B,lower(B,.26),lower(A,.26),0x263d45);
      if(!m.near)continue;
      m.beam(lower(A,.175),lower(B,.175),.118,ivory);
      m.beam(lower(A,.331),lower(B,.331),.167,lapis);
      m.beam(lower(A,.448),lower(B,.448),.109,vermilion);
      for(const u of [i,(i+k)/2]){
        const A=p(u,0,s);
        m.beam(lower(A,.344),[A[0]*.868,base-.711,s*(b-1.32)],.119,teak);
      }
    }
    const u=p(s,0,-1),v=p(s,0,1),l=p(s,.552,-1),r=p(s,.552,1),peak=p(s,1,1);
    m.face(u,v,r,l,tint(tile,.94),14);
    m.tri(l,r,peak,vermilion);
    m.beam(peak,l,.21,milk);m.beam(peak,r,.21,milk);
    m.beam(l,r,.224,jade);
    for(const j of pair){
      const q=p(s,0,j),k=p(s,.552,j);
      m.beam(q,k,.278,tile);
      if(!m.near)continue;
      m.beam([q[0]-.068*s,q[1]-.031,q[2]], [q[0]+s*.226,q[1]+.304,q[2]+.236*j],.181,lead);
    }
    if(!m.near)continue;
    for(let j=-2;j<=2;j++){
      const t=j*.14;
      m.box(s*(c+.064),t*b,.139,.116,l[1]-.02,top-.114-Math.abs(t)*(top-l[1])/.448,ivory);
    }
    m.box(0,s*(b-.321),w+1.519,.799,base-.717,base-.486,jade);
    m.box(0,s*(b-.364),w+1.703,.867,base-.487,base-.39,teak);
    m.loft(0,s*(b-.387),w+1.492,.834,base+.189,base-.749);
  }
  m.beam([-c-.281,top-.037,0],[c+.281,top-.037,0],.371,tile);
  if(!m.near)return;
  for(const s of pair){
    m.beam([s*c,top,0],[s*(c+.381),top+.21,0],.212,tile);
    m.disc(s*c,0,.154,top+.052,top+.281,marble,7);
  }
  for(const v of [.118,.285,.461,.639,.822,.951]){
    const [x,y,z]=p(1,v,1);
    m.loft(0,0,2*x+.24,2*z+.883,y,base-.689);
  }
  m.loft(0,0,c*2+.49,.714,top+.097,base-.577);
}

function lattice(m,x,z,w,y,h,light){
  if(light)panel(m,x,z,w,y,h,paper,4);
  else unlit(m,x,z,w,y,h,windowBlue);
  if(!m.near)return;
  for(let j=-2;j<=2;j++)m.box(x+j*w*.2,z+.068,.063,.073,y,h,teak);
  for(const t of [.103,.359,.814,.904]){
    const k=y+t*(h-y);
    m.box(x,z+.105,w,.079,k,k+.072,teak);
  }
  m.box(x,z,w+.172,.347,h-.036,h+.163,vermilion);
  m.box(x,z,w+.227,.436,y-.176,y+.071,marble);
}
function diningWing(m,x,z,angle,w,d,h,peak,n){
  m.frame(x,z,angle,()=>{
    m.box(0,0,w,d,-1.446,h-.27,ivory,3);
    m.rect(0,0,w,d,h-.234);
    m.box(0,0,w+.18,d+.175,-.61,.536,marble,3);
    m.box(0,0,w+.281,d+.266,h-.768,h-.432,lapis);
    for(const s of pair){
      m.frame(0,0,s>0?0:PI,()=>{
        for(let i=0;i<n;i++){
          const u=(i+.5-n/2)*w/n;
          lattice(m,u,d/2+.104,w/n-.629,1.014,3.356,i%2);
          if(h>6)lattice(m,u,d/2+.117,w/n-.628,4.319,6.315,i%3);
        }
        if(!m.near)return;
        for(let i=0;i<=n;i++){
          const u=(i-n/2)*w/n;
          m.disc(u,d/2+.127,.203,.518,h-.547,vermilion,6);
          m.box(u,d/2+.155,.549,.65,.234,.716,paving);
          m.box(u,d/2+.113,.652,.789,h-1.061,h-.793,lapis);
          m.box(u,d/2+.226,.828,.829,h-.819,h-.682,cedar);
          m.box(u,d/2+.23,.992,1.027,h-.675,h-.554,jade);
          m.rect(u,d/2+.161,.456,.475,h-.523);
        }
      });
    }
    tiled(m,w,d,h,peak);
  });
}

// Small items are part of the same mesh. Only the table and stools
// need collision. The grate, side dishes and tongs keep their positions
// relative to the top even where the courtyard turns.
function barbecue(m,x,z,turn){
  if(!m.near)return;
  m.frame(x,z,turn,()=>{
    m.disc(0,0,.464,-.167,.115,dark,10);
    m.disc(0,0,.155,.064,.864,lead,8);
    m.disc(0,0,.861,.756,.926,cedar,12);
    m.disc(0,0,.421,.894,.979,silver,12);
    m.disc(0,0,.356,.958,.992,dark,10);
    m.rect(0,0,1.451,1.451,.979);
    for(let j=-3;j<=3;j++){
      const w=Math.sqrt(.336**2-(j*.086)**2);
      m.box(j*.086,0,.022,w*2,.992,1.023,silver);
    }
    for(const s of pair){
      m.box(-.119,s*.096,.24,.121,1.021,1.066,s>0?0xcc7c40:0xc59474);
      m.disc(.555*s,.131,.155,.92,.982,ivory,8);
      m.disc(.555*s,.131,.115,.98,1.023,s>0?0xb74a2a:pine,6);
      m.disc(.469*s,-.306,.09,.92,1.149,milk,9);
      m.disc(.469*s,-.306,.066,1.139,1.154,teak,9);
      for(let k=0;k<3;k++)m.disc(.151,s*.174+k*.041,.066,1.017,1.083,k?paper:rust,7);
      m.beam([-.029,.968,-.481],[.39,.968,-.447+s*.038],.024,dark);
    }
    for(const side of pair)for(const end of pair){
      const x=side*.885,z=end*.888;
      m.disc(x,z,.11,-.063,.48,lead,6);
      m.disc(x,z,.31,.422,.551,teak,8);
      m.rect(x,z,.574,.572,.557);
    }
  });
}
export function songdowonPavilion(m){
  diningWing(m,-6.851,-3.675,0,24.326,8.338,5.293,8.194,7);
  diningWing(m,-4.948,7.719,PI/2,14.668,8.171,7.384,10.842,4);
  diningWing(m,9.982,-.857,PI/2,21.178,9.447,5.238,8.873,6);
  m.frame(-4.948,15.052,0,()=>{
    const y=stairs(m,0,.047,6.396,1.416,4,.391,.173);
    for(const s of pair){
      door(m,s*1.158,.073,2.177,y,2.938,teak);
      m.disc(s*3.121,.948,.19,y-.241,4.329,vermilion,8);
      m.rect(s*3.121,.948,.448,.487,4.323);
      lattice(m,s*1.736,.106,2.937,5.179,6.40,s>0);
      if(!m.near)continue;
      m.box(s*3.121,.948,.603,.623,.469,.939,marble);
      m.box(s*3.121,.948,.671,.622,3.741,4.282,jade);
      sconce(m,s*2.649,.238,2.361);
    }
    m.box(0,.961,7.536,1.948,3.982,4.337,jade);
    m.box(0,.928,7.882,2.131,4.328,4.713,tile,14);
    m.loft(0,.928,7.882,2.131,4.714,3.983);
    m.box(0,2.058,4.575,.411,3.624,4.865,auburn);
    panel(m,0,2.281,4.441,3.683,4.781,white,10);
  });
  panel(m,9.982,9.842,6.742,1.113,4.097,white,15);
  for(const s of pair){
    m.box(9.982+s*3.42,9.912,.166,.244,1.015,4.22,teak);
    m.box(9.982,9.915,6.871,.236,2.634+s*1.517,2.743+s*1.517,jade);
  }
  barbecue(m,3.866,14.654,.23);
  barbecue(m,9.917,14.141,-.157);
  barbecue(m,10.032,19.734,.116);
  if(!m.near)return;
  strip(m,15.969,15.347,1.766,8.139,.243,pine);
  for(let i=0;i<4;i++)shrub(m,16.059,12.473+i*1.936,.236,1.14+.227*cos(i),i);
  for(const s of pair){
    const x=-4.948+s*4.93;
    m.disc(x,17.687,.628,-.55,.591,paving,8);
    m.rect(x,17.687,1.026,1.025,.603);
    shrub(m,x,17.687,.612,.941,x);
  }
}
