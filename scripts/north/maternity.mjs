// Pyongyang Maternity Hospital. Local +Z runs out from the front doors.
// The mapped parts give 13 levels at centre and 3 or 4 on the side wings.
// Storey heights and the two profiles around the basins are estimates.
import { PI, TAU, sin, cos, hypot, abs, tint } from './model-kit.mjs';
import { white, brass, pair, panel, patch, door, sconce, border } from './sport-kit.mjs';

const stone=0xe4d9c2, ivory=0xfff7e6, joint=0x928b80, steel=0x899497;
const roof=0xbd9672, green=0x7a9850, vermilion=0xb42f2a;
const cx=-15.8,axis=39.8,rise=3.4,top=46.46;
function block(m,x,z,w,d,y,h,c=stone,t=roof){
  m.box(x,z,w,d,y,h,c,m.near?3:0,.94,.89,t);
}
function slab(m,x,z,w,d,h,low=-1.02){
  m.box(x,z,w,d,low,h,stone,0,1,1,roof);
  m.loft(x,z,w,d,h,low);
}
function row(m,x,z,w,y,t,bays,n=1,c=white){
  patch(m,x,z,w,y,t,c,1,bays,n);
}
function lattice(m,x,z,w,y,t,n){
  patch(m,x,z,w,y,t,white,6,n*2,8);
}

// Nine narrow gallery fronts below the last row and a cornice above it.
// Window shades sit behind the projecting lip on both long elevations.
function wardFront(m,w,bays){
  if(!m.near){
    panel(m,0,.064,w,3.36,12.04,0x998c77);
    patch(m,0,.62,w,12.23,45.33,white,11,bays,10);
    return;
  }
  row(m,0,.062,w,.24,3.16,bays);
  patch(m,0,.061,w,3.38,10.05,white,2,bays,8);
  lattice(m,0,.061,w,10.19,12.32,bays);
  for(let i=0;i<=bays;i++){
    const x=w*(i/bays-.5);
    block(m,x,.39,.47,.85,-.78,12.54,ivory,ivory);
    m.rect(x,.42,.47,.86,12.54);
    m.box(x,.86,.19,.1,3.52,10.11,0xbeb3a2);
  }
  for(const h of [3.23,10.14,12.29])m.box(0,.52,w+.83,1.13,h-.15,h+.16,stone);
  row(m,0,.065,w,12.23,45.33,bays,10);
  for(let j=0;j<10;j++){
    const y=12.21+3.31*j;
    // Extrude a single open floor and sill profile across the whole row.
    const edge=w/2+.27;
    const section=[[0,-.17],[1.531,-.17],[1.531,.94],[1.59,.94],
      [1.59,1.053],[1.32,1.053],[1.32,.12],[0,.12]];
    const colors=[joint,stone,joint,ivory,ivory,stone,joint];
    for(let i=0;i<colors.length;i++){
      const [z,a]=section[i],[v,b]=section[i+1];
      m.face([-edge,y+a,z],[edge,y+a,z],[edge,y+b,v],[-edge,y+b,v],colors[i]);
    }
    for(const s of pair){
      const side=s*edge;
      m.face([side,y-.17,0],[side,y-.17,1.531],[side,y+.12,1.531],[side,y+.12,0],joint);
      m.face([side,y+.12,1.32],[side,y+.12,1.531],[side,y+1.053,1.59],[side,y+1.053,1.32],stone);
    }
    m.loft(0,.74,w+.5,1.57,y+.12,y-.17);
    m.rect(0,1.44,w+.57,.23,y+1.06,y+.09);
    for(let i=0;i<=bays;i+=2){
      const x=w*(i/bays-.5);
      m.face([x,y+.12,0],[x,y+.12,1.29],[x,y+3.14,1.29],[x,y+3.14,0],0xbdb19c);
      panel(m,x,1.29,.17,y+.14,y+3.14,0xc8bda9);
      panel(m,x,1.554,.093,y+.16,y+.94,0xb4a790);
    }
  }
  m.box(0,.64,w+.68,1.46,45.08,45.45,ivory);
  lattice(m,0,.68,w,45.43,46.23,bays);
  m.box(0,.74,w+.68,1.61,46.23,top,ivory);
  m.loft(0,.77,w+.68,1.55,top,45.07);
}

// Curved fluting at the ends of all four diagonal wings. The two
// narrow blades catch the sunlight on either side of each recessed bay.
function flute(m,x){
  if(!m.near){
    m.box(x,.84,4.27,2.1,-.78,47.02,ivory);
    return;
  }
  m.box(x,.91,4.34,2.07,-.76,46.92,stone);
  m.loft(x,.91,4.34,2.07,46.92,-.76);
  for(const s of pair){
    block(m,x+2.014*s,1.67,.352,2.1,-.52,47.44,ivory,ivory);
    m.loft(x+2.014*s,1.67,.38,2.1,47.44,-.52);
    m.box(x+1.51*s,2.16,.19,.5,.07,46.92,0xbfb7a6);
  }
  for(let i=0;i<10;i++){
    const p=i=>{
      const a=(i-5)*.185;
      return [x+1.82*sin(a),4.04-1.94*cos(a)];
    };
    const [u,v]=p(i),[a,b]=p(i+1);
    m.face([u,-.63,v],[a,-.63,b],[a,47.06,b],[u,47.06,v],ivory);
    m.face([u,47.06,v],[a,47.06,b],[a,47.06,1.92],[u,47.06,1.92],stone);
  }
  m.rect(x,2.05,4.04,1.2,47.04);
}

function wards(m){
  slab(m,-17.33,2.09,72.24,29.72,top);
  m.frame(-17.33,16.95,0,()=>wardFront(m,65.83,22));
  m.frame(-17.33,-12.77,PI,()=>wardFront(m,65.83,22));
  for(const s of pair){
    const west=s<0;
    slab(m,west?-56.43:21.72,1.83,17.76,14.46,top);
    for(const end of pair){
      const x=west?-60.44:25.75,z=(west?1.59:2.71)+end*29.56;
      const a=end<0?PI+s*.195:-s*.195;
      m.frame(x,z,a,()=>{
        slab(m,0,-12.6,16.56,25.2,top);
        for(const t of pair)m.frame(8.28*t,-12.6,-t*PI/2,()=>{
          if(t===s*end)wardFront(m,25.18,8);
          else wardFront(m,16.81,6);
        });
        if(m.near)row(m,0,.061,15.37,.26,45.59,5,13);
        flute(m,0);
        if(m.near){
          for(const i of pair){
            block(m,i*6.55,.32,3.34,.77,-.7,46.85,ivory,stone);
            m.loft(i*6.55,.32,3.34,.77,46.85,-.7);
          }
        }
      });
    }
  }
  slab(m,-18.68,-23.11,23.52,20.85,25.37);
  m.frame(-18.68,-33.55,PI,()=>{
    row(m,0,.066,22.94,.27,24.74,8,7);
    if(!m.near)return;
    for(let i=-2;i<=2;i++)block(m,i*4.57,.29,.55,.76,-.47,25.34);
  });
}

// Three-storey court wings linked across two through roads. The
// four-storey block on the north end returns into a short rear arm.
function outbuildings(m){
  function low(x,z,w,d,n,doorX,floor){
    const h=3.64*n+.46;
    slab(m,x,z,w,d,h,-.89);
    for(let i=0;i<4;i++){
      const side=i%2;
      const v=side?w:d,a=side?d:w,sg=i<2?1:-1;
      m.frame(x+(side?v*sg/2:0),z+(side?0:v*sg/2),-i*PI/2,()=>{
        row(m,0,.072,a-.35,.62,h-.22,Math.round(a/3.39),n);
        if(!m.near)return;
        m.box(0,.144,a+.3,.59,h-.21,h+.03,ivory);
        panel(m,0,.2,a+.14,-.47,.67,joint);
        for(let j=1;j<n;j++){
          const t=3.64*j+.42;
          panel(m,0,.319,a+.15,t-.14,t+.17,stone);
        }
        const count=Math.max(2,Math.round(a/6.41));
        for(let j=0;j<=count;j++){
          const u=(a-.39)*(j/count-.5);
          panel(m,u,.41,.312,.62,h-.19,ivory);
          for(const e of pair){
            const q=u+e*.156;
            m.face([q,.62,.07],[q,.62,.41],[q,h-.19,.41],[q,h-.19,.07],stone);
          }
        }
      });
    }
    if(doorX==null||!m.near)return;
    const a=x+doorX,b=z+d/2;
    block(m,a,b+.32,4.81,.68,-.45,4.39);
    m.rect(a,b+.32,4.81,.68,4.39);
    door(m,a,b+.73,2.91,floor,2.8);
    m.box(a,b+1.49,5.23,2.97,floor+2.95,floor+3.32,joint);
    m.loft(a,b+1.49,5.23,2.97,floor+3.32,floor+2.95);
  }
  low(-104.09,-30.43,30.12,15.77,3);
  low(-103.75,34.01,30.13,16.31,3,-2.11,1.19);
  low(-110.33,1.43,17.73,17.62,3);
  low(-96.8,1.59,10.13,48.32,3);
  for(const z of [-30.37,33.99])slab(m,-121.83,z,6,15.82,11.34);
  low(62.44,.02,10.11,48.29,3);
  low(68.95,-31.54,30.06,15.48,3);
  low(69.47,32.31,30.23,16.66,3,3.47,1.27);
  low(91.84,.28,43.38,32.03,4,-2.76,1.42);
  low(68.91,0,3.28,21.82,3);
  low(114.39,.22,1.83,18.72,4);
  low(100.18,-28.29,22.21,25.59,3);
  for(const [x,z] of [[-78.44,1.68],[43.87,2.64]]){
    slab(m,x,z,27.88,6.34,10.71,5.23);
    for(const s of pair)m.frame(x,z+3.17*s,s>0?0:PI,()=>{
      row(m,0,.064,27.66,5.93,10.11,9,1);
      if(!m.near)return;
      for(let j=-4;j<=4;j++)m.box(j*3.18,.16,.28,.35,5.29,10.65,ivory);
      m.box(0,.25,27.83,.51,5.31,5.79,joint);
    });
    if(m.near)for(const s of pair)for(const t of pair){
      const a=x+s*9.49,b=z+t*2.61;
      m.box(a,b,.8,.84,-.81,5.34,0xb9b09b);
      m.rect(a,b,.84,.87,5.33);
    }
  }
}

// Four raised red letters over the central cornice, with open counters.
// Coordinates run down from the cap line. Each outline has a metal return.
function rooftop(m){
  const z=15.41,cap=51.58,r=.315;
  const p=(x,y)=>[x,cap-y,z];
  function stroke(x,y,u,v){
    if(m.near)m.beam(p(x,y),p(u,v),r,vermilion);
    else{
      const scale=r*.58/hypot(u-x,v-y),a=(y-v)*scale,b=(u-x)*scale;
      m.face(p(x+a,y+b),p(u+a,v+b),p(u-a,v-b),p(x-a,y-b),vermilion);
    }
  }
  function hoop(x,y,w,h){
    const n=m.near?20:10,at=i=>[x+w*cos(i*TAU/n),y+h*sin(i*TAU/n)];
    for(let j=0;j<n;j++)stroke(...at(j),...at(j+1));
  }
  function letter(i,draw){
    const x=cx+(i-1.5)*6.73;
    m.frame(x-2,0,0,()=>{
      draw();
      if(!m.near)return;
      for(const u of [.62,3.14]){
        m.box(u,z-.32,.14,.136,top-.04,cap-.24,steel);
        m.beam([u,top,z-2.87],[u,cap-.74,z-.36],.15,joint);
        m.box(u,z-2.87,.57,.62,top,top+.18,joint);
      }
      for(const v of [.53,3.74])m.box(2,z-.27,4.37,.156,cap-v,cap-v+.091,joint);
      m.rect(2,z-.17,4.4,.6,cap+.22,top-.01);
      for(const u of [.62,3.14])m.rect(u,z-1.53,.16,2.78,cap-.7,top-.04);
    });
  }
  const foot=()=>{stroke(.63,2.88,.63,4.02);stroke(.49,3.97,3.63,3.97);};
  const prop=(x,s)=>{
    stroke(x,.04,x,2.39);
    for(const y of [.73,1.56])stroke(x,y,x+s,y);
  };
  letter(0,()=>{
    for(const y of [.28,1.94])stroke(.02,y,2.21,y);
    for(const x of [.48,1.74])stroke(x,.24,x,1.98);
    prop(3.57,-1.09);
    hoop(2.05,3.27,1.29,.74);
  });
  letter(1,()=>{
    hoop(1.13,1.14,.993,.9);
    prop(2.91,1.06);
    hoop(1.93,3.27,1.29,.74);
  });
  letter(2,()=>{
    stroke(1.28,.18,.97,1.22);stroke(1.01,1.14,.03,2.22);
    stroke(.96,.99,2.21,2.14);
    stroke(2.91,.02,2.91,2.91);stroke(2.91,1.4,3.97,1.4);
    foot();
  });
  letter(3,()=>{
    hoop(1.43,.81,.91,.615);
    stroke(.04,1.99,2.87,1.99);stroke(1.42,1.96,1.42,2.91);
    stroke(3.52,.03,3.52,3.12);stroke(2.21,2.58,3.56,2.58);
    foot();
  });
  if(m.near){
    m.box(cx,z-.49,27.13,.48,top,top+.31,stone);
    m.box(cx,z-.28,26,.18,47.05,47.22,joint);
    for(let j=0;j<12;j++)m.box(cx+(j-5.5)*2.25,z-.42,.15,.14,top,47.15,steel);
    m.rect(cx,z-.42,27,.57,47.16,top);
  }
}

// The mapped service ways meet under the transverse part of the canopy.
// Use shared edge vertices for the driving surface, rails and foot height.
// The central stair meets the short mapped footway between both ramps.
function drive(m){
  const left=[[-23.4,39.8],[-32.5,40.1],[-37.9,41.6],[-41.2,44.2],
    [-42.7,47.1],[-43.4,51.4],[-42.6,55.9],[-40.1,61.2],[-41.6,73.3]];
  const right=[[-8.2,39.8],[1.9,39.8],[5.9,40.4],[9.8,42.7],[12.3,45.8],
    [13.6,48.7],[14,52.6],[13.2,56.9],[11.7,62.1],[10.4,72.5]];
  function ramp(path){
    // Interpolate the centreline through every bend. The straight ends
    // meet the level drive at right angles, without a grade break.
    const points=[];
    for(let i=0;i<path.length-1;i++){
      const a=path[i],b=path[i+1],l=path[i-1]||[2*a[0]-b[0],b[1]],r=path[i+2]||b;
      const n=m.near?Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/1.61):1;
      for(let j=0;j<n;j++){
        const t=j/n,t2=t*t,t3=t2*t;
        const p=a.map((v,k)=>v+(3*t2-2*t3)*(b[k]-v)
          +.5*(t-2*t2+t3)*(b[k]-l[k])+.5*(t3-t2)*(r[k]-v));
        points.push(p);
      }
    }
    points.push(path.at(-1));
    const lengths=[0];
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i],p=points[i-1];
      lengths.push(lengths.at(-1)+hypot(x-p[0],z-p[1]));
    }
    const edge=points.map(([x,z],i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
      const angle=i?Math.atan2(b[1]-a[1],b[0]-a[0]):x<cx?PI:0;
      const t=lengths[i]/lengths.at(-1),h=rise*(1-t*t*(3-2*t))+.06*t;
      return (w,r=0)=>[x-w*sin(angle),h+r,z+w*cos(angle)];
    });
    for(let i=1;i<edge.length;i++){
      const a=edge[i-1],b=edge[i];
      const p=[a(-3.27),a(3.27),b(3.27),b(-3.27)];
      m.face(...p,0x878480);
      m.incline(p.map(([x,,z])=>[x,z]),p[0][1],p[2][1]);
      for(const s of pair){
        const outside=s*3.27,inside=s*3,post=3.14*s;
        const floor=[a(outside),b(outside)].map(([x,,z])=>[x,-.53,z]);
        m.face(a(outside,.32),b(outside,.32),floor[1],floor[0],0xd3cdbd);
        if(!m.near)continue;
        m.face(a(outside,.32),b(outside,.32),b(inside,.32),a(inside,.32),ivory);
        m.face(a(inside),b(inside),b(inside,.32),a(inside,.32),stone);
        m.face(a(s*1.92,.033),b(s*1.92,.033),b(inside,.033),a(inside,.033),0xcac1ae);
        m.beam(a(post,1.01),b(post,1.01),.112,green);
        m.face(a(post,.59),b(post,.59),b(post,.66),a(post,.66),steel);
        m.beam(a(post,.31),a(post,1.03),.074,steel,3);
        if(i===edge.length-1)m.beam(b(post,.31),b(post,1.03),.064,steel);
        m.block([a(inside),a(outside),b(outside),b(inside)].map(([x,,z])=>[x,z]),p[0][1]+1.06);
      }
    }
  }
  ramp(left);ramp(right);
  block(m,cx,32,15.2,30,-.75,rise,stone,0xb8afa2);
  m.tread(cx,32,15.2,30,rise);
  if(m.near){
    panel(m,cx,47.02,14.96,.24,rise-.12,stone,3);
    m.face([cx-7.6,rise+.026,axis-1.93],[cx+7.6,rise+.026,axis-1.93],
      [cx+7.6,rise+.026,axis+1.93],[cx-7.6,rise+.026,axis+1.93],0x83827c);
    // Tile the two pedestrian landings and leave the road surface
    // continuous between the curve ends. Guard the raised edges.
    for(const [a,b] of [[19.38,36.50],[43.10,47]]){
      const u=cx-7.6,v=cx+7.6,h=rise+.014;
      const p=(x,z)=>[x,h,z];
      m.wall(p(u,a),p(v,a),p(u,b),p(v,b),0xf7f4ed,5,16,b-a);
      for(const s of pair){
        const x=cx+s*7.43,z=(a+b)/2;
        m.box(x,z,.32,b-a,rise,rise+.25,ivory);
        m.rect(x,z,.32,b-a,rise+1.04);
        for(const y of [.65,1])m.beam([x,rise+y,a],[x,rise+y,b],y===1?.106:.061,y===1?green:steel);
        const count=Math.ceil((b-a)/1.72);
        for(let i=0;i<=count;i++){
          const v=a+(b-a)*i/count;
          m.beam([x,rise+.23,v],[x,rise+1,v],.073,steel);
        }
      }
    }
    const n=20,run=.412,r=rise/n;
    for(let i=0;i<n;i++){
      const u=-15.69+.26*i/n,v=47+i*run,h=rise-i*r;
      const a=u-5.44,b=u+5.44,t=v+run;
      m.face([a,h,v],[b,h,v],[b,h,t],[a,h,t],i%2?0xbfb8af:0xb3ab9e);
      m.face([a,h,t],[b,h,t],[b,h-r,t],[a,h-r,t],0x90877d);
      m.face([a,h+.007,t-.071],[b,h+.007,t-.071],[b,h+.007,t],[a,h+.007,t],0xe7ddca);
      m.tread(u,v+run/2,10.88,run+.016,h);
    }
    for(const s of pair){
      // The stair stringers follow the slight shift in the stair axis.
      const x=-15.69+5.81*s,v=47,t=55.26;
      const p=(side,end,y)=>[x+.26*end+.418*side,y,end?t:v];
      const a=rise+.76,b=.76;
      for(const side of pair){
        m.face(p(side,0,-.51),p(side,1,-.51),p(side,1,b),p(side,0,a),0xc8bfab);
        m.face(p(side*1.022,0,a),p(side*1.022,1,b),p(side*1.022,1,b-.18),p(side*1.022,0,a-.18),ivory);
      }
      m.face(p(-1,0,a),p(1,0,a),p(1,1,b),p(-1,1,b),ivory);
      m.face(p(-1,1,b),p(1,1,b),p(1,1,-.51),p(-1,1,-.51),stone);
      for(let i=0;i<10;i++){
        const z=v+(t-v)*(i+.5)/10;
        m.rect(x+.026*(i+.5),z,.83,.856,a-i*r*2);
      }
      const q=(cx+s*7.6+x-s*.418)/2,w=2*abs(cx+s*7.6-q);
      m.box(q,46.60,w,.81,rise,rise+.77,stone);
      m.rect(q,46.60,w,.81,rise+.79);
    }
  }else m.box(cx,51.12,11.87,8.24,-.36,rise,0xbdb4a4);
}

// The curved sides of the portico spring above the sloping roads.
// Leave the opening below each arch clear for the transverse drive.
function arch(m,s){
  const x=cx+s*7.27;
  const point=(j,n,h=0)=>{
    const a=j*PI/16;
    return [x+n*s,5.36+(3.06+h)*sin(a),39.32+(3.88+h)*cos(a)];
  };
  for(let i=0;i<16;i++){
    const a=point(i,.29),b=point(i+1,.29),c=point(i,-.29),d=point(i+1,-.29);
    for(const [p,q] of [[a,b],[c,d]])
      m.face(p,q,[q[0],8.87,q[2]],[p[0],8.87,p[2]],stone);
    m.face(c,d,b,a,0xb7aea4);
    m.face(point(i,.319),point(i+1,.319),point(i+1,.319,.257),point(i,.319,.257),
      i%2?ivory:0xf3eddb);
    m.rect(x,(a[2]+b[2])/2,.58,a[2]-b[2],8.87,Math.min(a[1],b[1]));
  }
  for(const z of [35.11,43.53]){
    block(m,x,z,.58,.72,rise,8.86,stone);
    m.rect(x,z,.58,.72,8.86,rise);
  }
}

// Portico over the vehicle crossing, with tall fins at the two front
// corners, round piers behind them and a repeated filigree band.
function porch(m){
  block(m,cx,30.61,15.19,27.74,8.85,10.23,ivory);
  m.loft(cx,30.61,15.2,27.74,10.23,8.85);
  for(const s of pair){
    const x=cx+s*6.62;
    block(m,x,43.86,1.26,1.29,rise,12.27);
    m.rect(x,43.86,1.26,1.29,12.27);
    for(const v of [21,27.95,34.52]){
      if(m.near)m.disc(x,v,.479,rise,8.96,0xc7bda8,16);
      else m.box(x,v,.869,.85,rise,8.96,stone);
      m.rect(x,v,.96,.96,8.96,rise-.1);
    }
    if(!m.near)continue;
    arch(m,s);
    for(const t of pair){
      const u=x+t*.56;
      block(m,u,43.97,.31,2.04,rise,12.78,ivory,ivory);
      m.loft(u,43.97,.31,2.04,12.78,rise);
    }
    m.box(x,44.54,.58,.26,rise,12.26,steel);
    for(const v of [21,27.95,34.52]){
      for(let i=0;i<12;i++){
        const a=i*PI/6;
        m.face([x+.491*cos(a),rise,v+.491*sin(a)],[x+.491*cos(a+.17),rise,v+.491*sin(a+.17)],
          [x+.491*cos(a+.17),8.85,v+.491*sin(a+.17)],[x+.491*cos(a),8.85,v+.491*sin(a)],ivory);
      }
      for(const t of [rise,8.6])m.disc(x,v,.614,t,t+.238,0xb6b2ac,16);
    }
    m.frame(cx+s*7.604,30.5,-s*PI/2,()=>lattice(m,0,.033,25.2,9.032,9.49,46));
  }
  if(!m.near)return;
  lattice(m,cx,44.54,11.91,9.042,9.47,25);
  m.box(cx,44.53,12.13,.16,8.83,8.99,0xb3a894);
  m.box(cx,44.47,12.12,.33,10.12,10.31,ivory);
  for(const u of [-3.35,3.35])for(const z of [22.1,29.21,36.32,41.84]){
    const x=cx+u;
    m.box(x,z,1.46,1.46,8.71,8.88,0x756e64);
    m.face([x-.56,8.68,z-.56],[x+.56,8.68,z-.56],[x+.56,8.68,z+.56],[x-.56,8.68,z+.56],white,7);
  }
  // Set the vestibule just in front of the line of marble piers.
  block(m,cx,18.21,13.15,2.32,rise,8.83);
  m.rect(cx,18.21,13.15,2.32,8.83);
  for(const x of [-3.69,0,3.69]){
    door(m,cx+x,19.46,3.33,rise,3.66,brass);
    panel(m,cx+x,19.48,3.38,7.18,7.92,white,10);
  }
  for(const u of pair)sconce(m,cx+u*5.88,19.51,5.14);
  m.box(cx,19.57,8.21,.29,7.93,8.71,brass);
  panel(m,cx,19.76,7.97,8.02,8.63,white,8);
}

function fountain(m,x,z){
  if(!m.near)return m.disc(x,z,5.02,-.51,.56,0x8eabab,10);
  const n=36;
  m.disc(x,z,5.01,-.51,.583,0xb5ac9a,n);

  const v=(a,r)=>[x+r*cos(a),.59,z+r*sin(a)];
  const tex=a=>[.5+.5*cos(a),.5+.5*sin(a)];
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n;
    m.tri(v(a,0),v(a,4.56),v(b,4.56),white,9,[[.5,.5],tex(a),tex(b)]);
    m.face(v(a,4.57),v(a,5.02),v(b,5.02),v(b,4.57),ivory);
    if(i%3===0)for(const r of [.92,3.49])m.disc(x+r*cos(a),z+r*sin(a),.102,.534,.671,steel,4);
  }
  m.disc(x,z,.444,.571,.71,stone,16);
  const rx=2.065,rz=4.95;
  m.rect(x,z,2*rx,2*rz,.63);
  m.rect(x,z,2*rz,2*rx,.63);
  for(const s of pair)for(const t of pair)
    m.block([[x+s*rx,z+t*rx],[x+s*rz,z+t*rx],[x+s*3.57,z+t*3.57],[x+s*rx,z+t*rz]],.63);
}

// Small clipped shrubs against the retaining wall. Pointed evergreens
// mark the two ends of the facade. Spacing is illustrative.
function garden(m){
  function shrub(x,z,w,h){
    const g=tint(0x314c30,1.05+.126*sin(x*3.5+z));
    m.ring(x,z,w*.69,w*.61,.1,w,w*.86,h*.7,g,7,null,.39);
    m.ring(x,z,w,w*.86,h*.7,w*.59,w*.52,h,tint(g,1.25),7,tint(g,1.43),.39);
  }
  for(const s of pair){
    const x=cx+s*9.65;
    border(m,x,52.4,3.93,2.81,.04);
    border(m,cx+s*12.11,28.9,15.94,3.21,.05,PI/2);
    for(let i=-1;i<=1;i++)shrub(x+s*1.16*i,52.78,.79,1.18+.192*i);
    for(let i=0;i<6;i++)shrub(cx+s*(7.52+i*1.21),45.54,.89,1.54+.22*cos(i*4.16));
    m.rect(cx+10.55*s,45.54,7.41,1.61,1.5);
    const u=s<0?-61.58:26.6,v=s<0?37.25:38.42;
    m.disc(u,v,.23,-.3,2.7,0x554732,5);
    for(let i=0;i<3;i++){
      const r=1.53-i*.27,y=1.01+i*2.07;
      m.ring(u,v,r,r*.92,y,r*.23,r*.21,y+4.19,0x2b4530+i*0x030505,9,0x3b5737,i*.56);
    }
    m.rect(u,v,2.17,2.15,8.87);
  }
}

export function pyongyangMaternity(m){
  wards(m);
  outbuildings(m);
  rooftop(m);
  drive(m);
  porch(m);
  fountain(m,-33.8,51.3);
  fountain(m,2.5,50);
  if(m.near)garden(m);
}
