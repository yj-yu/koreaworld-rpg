// The walk from the five gardens to the circular bed in Chongjin.
// Axes from OSM w1230298835 through w1230298839 and w1362702605.
// The six large patterns follow the September 2023 overhead view.
// Low borders, colours, benches and lights are estimates (NORTH_PHOTOS).
import { PI, TAU, cos, sin } from './model-kit.mjs';

const garden=[[-206,38,0],[-119.6,30,1],[-46.1,30,2],[61.5,30,2],[134,30,1]];
const pale=0xebe6d8,rust=0xa55843,cream=0xf6f4e7,moss=0x668648,
  ink=0x314c50,rose=0xb76476,leaf=0x47714b,pine=0x315f4d;
const signs=[-1,1];
function slab(m,x,z,w,d,h,col,art=0){
  const point=(u,v)=>[x+u*w*.5,h,z+v*d*.5];
  m.face(point(-1,1),point(1,1),point(1,-1),point(-1,-1),col,art);
}

function band(m,x,z,r,R,y,c,n=32,a=0,b=TAU){
  const point=(t,h)=>[x+h*cos(t),y,z+h*sin(t)];
  for(let i=0;i<n;i++){
    const t=a+(b-a)*i/n,v=a+(b-a)*(i+1)/n;
    m.face(point(t,r),point(v,r),point(v,R),point(t,R),c);
  }
}

function floor(m){
  // Leave all four transverse walks and both road margins intact.
  const n=m.near?80:5,bays=m.near?8:1,d=481/n,w=48/bays;
  for(let i=0;i<n;i++)for(let j=0;j<bays;j++)
    slab(m,-24+w*(j+.5),-245+(i+.5)*d,w,d,.024,pale,2);
  for(const f of signs){
    slab(m,f*22.03,-4.5,.33,481,.043,rust);
    slab(m,f*21.58,-4.5,.12,481,.043,ink);
    if(m.near)for(let i=0;i<80;i++)
      slab(m,f*22.031,-242+i*6,.35,.654,.056,cream);
  }
  for(const z of [-161,-85,4,96,171]){
    for(const f of signs){
      slab(m,0,z+f*3.52,43,.23,.048,rust);
      slab(m,0,z+f*3.97,43,.103,.048,ink);
    }
  }
}

// The top of each shallow planting bed coincides with the step up.
// Hedges stay in both seasons. Each flower bed uses a single strip
// folded along its long axis, with shorter repeats to keep the blooms round.
function lawn(m,x,z,w,d){
  m.box(x,z,w,d,0,.12,pale);
  m.turf(()=>slab(m,x,z,w-.438,d-.438,.14,moss,1));
  m.tread(x,z,w,d,.14);
}
function hedge(m,x,z,w,d,c){
  const a=x-w*.5,b=x+w*.5,u=z-d*.5,v=z+d*.5;
  const foot=[[a,.12,u],[a,.12,v],[b,.12,v],[b,.12,u]];
  const cap=foot.map(([s,,t])=>[s+(x-s)*.08,.64,t+(z-t)*.012]);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(foot[i],foot[j],cap[j],cap[i],leaf,4);
  }
  m.turf(()=>m.face(...cap,c,4));
  m.rect(x,z,w,d,.66);
}
function blossoms(m,x,z,d,colour){
  const n=Math.ceil(d/4.7),l=d/n;
  for(let j=0;j<n;j++){
    const a=z-d*.5+j*l,b=a+l;
    for(const f of signs){
      const u=x+f*.525;
      m.face([u,.145,b],[x,.414,b],[x,.414,a],[u,.145,a],colour,5);
    }
  }
}
function sideBeds(m,z,d,kind){
  for(const f of signs){
    const pieces=kind?3:4,l=2*d/pieces;
    for(let j=0;j<pieces;j++){
      const v=z-d+l*(j+.5),x=f*16.744;
      lawn(m,x,v,7.32,l-2.353);
      const h=l*.5-2.219;
      hedge(m,x+f*1.502,v,1.329,2*h,pine);
      if(m.near){
        m.foliage(()=>{
          for(const side of signs){
            const u=x-f*.928+side*.723;
            blossoms(m,u,v,2*h-.25,side===f?0xf1b047:0xe77382);
          }
        });
        for(const t of signs){
          const y=1.416+t*f*.27;
          m.ring(x+f*1.494,v+t*h*.617,.711,.717,0,.354,.361,y,t>0?0x51774b:pine,5,leaf);
        }
      }
    }
  }
}

function parterre(m,z,d,k){
  sideBeds(m,z,d,k);
  lawn(m,0,z,19.991,2*d);
  if(k===0){
    slab(m,0,z,1.949,2*d,.16,cream);
    for(const f of signs)for(const g of signs){
      const u=5.424*f,v=z+g*18.8;
      hedge(m,u,v,2.34,28.432,leaf);
      m.foliage(()=>blossoms(m,u-f*2.27,v,28.4,0xd39874));
    }
    return;
  }
  const n=m.near?12:6;
  if(k===1){
    // Two open links in the lawn. The middle strip meets the long
    // walks, leaving four broad scallops tucked inside the border.
    slab(m,0,z,20,3.263,.16,cream);
    for(const f of signs){
      const v=z+f*14.88;
      band(m,0,v,2.18,5.39,.16,cream,2*n);
      m.ring(0,v,1.922,1.922,0,1.64,1.64,.679,leaf,n,leaf);
      m.rect(0,v,3.25,3.25,.71);
      m.foliage(()=>band(m,0,v,.328,1.49,.697,rose,n));
      for(const side of signs){
        slab(m,side*3.819,z+f*7.374,3.142,14.779,.18,cream);
        hedge(m,side*7.526,z+f*10.174,1.53,14.364,leaf);
      }
      slab(m,0,z+f*21.897,18.94,1.23,.16,pale);
    }
    slab(m,0,z,3.246,23.73,.18,leaf);
  }else{
    // White central court, with four curved corners drawn into the
    // lawn and narrower spurs at its ends. Keep the paving open.
    slab(m,0,z,10.54,23.74,.16,cream,2);
    for(const f of signs){
      slab(m,0,z+f*12.036,19.88,2.864,.20,cream);
      slab(m,0,z+f*15.84,1.92,6,.16,cream);
      for(const g of signs){
        const x=9.8*g,v=z+f*7;
        const p=t=>[x-g*5.301*cos(t),.18,v+f*4.91*sin(t)];
        for(let i=0;i<7;i++)m.tri([x-g*5.301,.18,v+f*4.9],p(i*PI/14),p((i+1)*PI/14),cream);
        hedge(m,5.1*g,z+f*21.199,5.266,9.738,leaf);
        m.foliage(()=>slab(m,5.1*g,z+f*21.199,2.317,6.91,.673,f>0?rose:0xedd37d,5));
      }
    }
    if(m.near){
      band(m,0,z,3.745,4.031,.18,rust,28);
      band(m,0,z,3.131,3.263,.18,ink,28);
      rosette(m,z,3,.18);
    }
  }
}

function rosette(m,z,r,y){
  const p=(a,t,h)=>[r*cos(a)*t,y+h,z+r*sin(a)*t];
  for(let i=0;i<8;i++){
    const a=TAU*i/8;
    m.face(p(a,.119,0),p(a-.314,.53,0),p(a,1,0),p(a+.314,.53,0),i%2?0xc88b55:0xb8634f);
    m.tri(p(a,.169,.017),p(a,.94,.017),p(a+.229,.55,.017),pale);
  }
}
function gardenCircle(m){
  const z=197.22,n=m.near?40:20;
  m.ring(0,z,14.83,14.83,0,14.83,14.83,.12,pale,n,pale);
  m.turf(()=>band(m,0,z,.06,14.4,.14,moss,n));
  // Nested chords leave the rim free and follow the round planting bed.
  for(let i=1;i<12;i++){
    const a=i*PI/24;
    m.tread(0,z,29.56*cos(a),29.56*sin(a),.14);
  }
  band(m,0,z,8.4,8.88,.16,pale,n);
  band(m,0,z,13.14,13.53,.16,pale,n);
  for(let i=0;i<8;i++){
    const a=TAU*i/8;
    m.frame(0,z,a,()=>{
      slab(m,10.95,0,5.36,.533,.18,pale);
      if(m.near)for(const f of signs){
        const c=f>0?rose:0xf0ac5d;
        m.foliage(()=>slab(m,10.619,f*1.424,3.496,.808,.313,c,5));
      }
    });
    m.frame(0,z,a+PI/8,()=>{
      const v=5.39;
      m.ring(v,0,2.4,1.72,0,2.17,1.46,.693,leaf,m.near?10:5,leaf);
      m.rect(v,0,3.895,2.541,.705);
      m.foliage(()=>slab(m,v,0,2.73,1.59,.717,i%2?rose:0xeebc68,5));
    });
  }
  m.ring(0,z,2.53,2.53,0,2.34,2.34,1.22,pine,n/2,moss);
  m.rect(0,z,4.519,4.519,1.279);
  m.foliage(()=>rosette(m,z,2.13,1.243));
}

function bench(m,x,z,f){
  m.frame(x,z,f*PI/2,()=>{
    m.rect(0,0,2.323,.614,.972);
    if(!m.near){
      slab(m,0,0,2.31,.58,.45,rust);
      return;
    }
    for(const t of signs){
      const u=t*.854;
      m.face([u,.034,-.262],[u,.034,.258],[u,.412,.258],[u,.412,-.262],ink);
      m.beam([u,.031,-.25],[u,1,-.25],.093,ink);
    }
    function board(z,y,h,d){
      const a=-1.156,b=1.156,p=[a,y,z],q=[b,y,z];
      m.face([a,y-h,z],[b,y-h,z],q,p,0xaa684a);
      m.face(p,q,[b,y,z-d],[a,y,z-d],0xbc8052);
    }
    for(const t of signs){
      const u=t*.854;
      m.beam([u,.634,-.206],[u,.634,.236],.065,ink);
      m.beam([u,.449,.198],[u,.636,.198],.066,ink);
    }
    for(const y of [.648,.827,.996])board(-.17,y,.138,.044);
    for(const z of [-.066,.115,.296])board(z,.459,.067,.153);
  });
}

function lantern(m,x,z){
  m.rect(x,z,.413,.413,4.96);
  if(!m.near){
    m.beam([x,.027,z],[x,4.743,z],.18,ink);
    return;
  }
  m.ring(x,z,.085,.085,.027,.064,.064,4.446,ink,6,null);
  m.ring(x,z,.215,.215,.027,.115,.115,.896,ink,6,null);
  for(const y of [.786,3.84])
    m.ring(x,z,.138,.138,y,.138,.138,y+.082,0xd8ac63,6,null);
  for(const t of signs){
    const a=z+.637*t;
    m.beam([x,3.91,z],[x,4.438,a],.134,ink);
    m.ring(x,a,.125,.125,4.413,.321,.32,4.65,cream,5,null,0,7);
    m.ring(x,a,.321,.32,4.65,.171,.17,4.936,cream,5,null,0,7);
    m.ring(x,a,.178,.178,4.939,.02,.02,5.043,ink,5,null);
  }
}
function seats(m){
  for(const f of signs)for(const z of [-208,-120,-46,62,134,197]){
    lantern(m,f*22.728,z);
    bench(m,f*21.121,z-3.063,f);
    bench(m,f*21.121,z+3.063,f);
  }
}

function plots(m){
  for(const [z,d,type] of garden)parterre(m,z,d,type);
}
export function chongjinWalk(m){
  floor(m);
  plots(m);
  gardenCircle(m);
  seats(m);
}
