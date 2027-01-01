// Two glazed drums on the river side of Mirae Scientists Street. The
// caps and gallery follow the building parts of w1052236527 and w991831886.
// Local +X points along the avenue, +Z towards the Taedong River.
import { PI, TAU, sin, cos, mix, tint } from './model-kit.mjs';
const { hypot, atan2, round, min, max, abs }=Math;
const glass=10,edge=11,stone=12, sides=[-1,1];
const white=0xffffff, pearl=0xf5efe6, sand=0xe2d7c8, clay=0xcdbca9;
const shade=0x968779, granite=0xadada7, grey=0x6c7377, zinc=0x9ba3a7, lead=0x4a505c;
const midnight=0x243440, blue=0x3969a4, iron=0x283138, brass=0xa57b4b;
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(x,y,r,b)=>[uv(x,b),uv(r,b),uv(r,y),uv(x,y)];
const vent=patch(4,5,251,138),slats=patch(4,201,194,251);
const etched=patch(5,151,124,191),door=patch(133,150,251,193);
const light=patch(212,217,244,242), tile=patch(5,7,251,130);
function pane(i,j,n){
  const x=(i*3+j*7)%(9-n)*32,y=(i+j*3)%4*64;
  return patch(x+2,y+2,x+n*32-1,y+62);
}
function front(m,x,z,w,b,t,c,tex=0,cut){
  m.face([x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],c,tex,cut);
}
function polygon(m,x,z,r,h,n){
  const ring=Array.from({length:n},(_,i)=>[x+cos(TAU*i/n)*r,z+sin(TAU*i/n)*r]);
  m.block(ring,h);
}
// Keep the facade seams on the same meridians at each height. A pair
// of narrow black glazed risers interrupts the white concrete ribbons.
function drum(m,r,h,levels,west) {
  const n=m.near?48:24, ground=4.32, step=(h-2.89-ground)/levels;
  const paneRadius=r-.086;
  const point=(i,r,y)=>[r*sin(TAU*i/n),y,r*cos(TAU*i/n)];
  const band=(i,a,b,y,t,c,tex,cut)=>{
    m.face(point(i,a,y),point(i+1,a,y),point(i+1,b,t),point(i,b,t),c,tex,cut);
  };
  const block=(i,rad,lo,hi,deep,c)=>{
    band(i,rad,rad,lo,hi,c,stone,tile);
    if(m.near){
      band(i,rad-deep,rad,lo,lo,tint(c,.61));
      band(i,rad,rad-deep,hi,hi,tint(c,.91));
    }
  };
  for(let i=0;i<n;i++){
    const theta=(i+.5)*TAU/n;
    const riser=abs(Math.atan2(sin(theta+1.09),cos(theta+1.09)))<.141||
      abs(Math.atan2(sin(theta-2.23),cos(theta-2.23)))<.145;
    const frontPanel=i<4*n/48||i>=n-4*n/48;
    band(i,r-1.55,r-1.55,-1.52,ground,0xa3b7c4,edge,door);
    band(i,r-1.55,r,ground-.025,ground,tint(shade,.68));
    for(let j=0;j<levels;j++){
      const a=ground+step*j,b=a+step,d=a+(west?.998:.886);
      if(riser)band(i,paneRadius,paneRadius,a,d,0x58626e,glass,pane(i,j,2));
      else block(i,r,a,d,.16,pearl);
      band(i,paneRadius,paneRadius,d,b,riser?0x626d73:0xe6e8ed,glass,pane(i+3,j+1,m.near?1:3));
      if(!m.near)continue;
      const open=(3+i*37+j*17)%51;
      if(open<5&&!(frontPanel&&j===levels-1)){
        // Hinged lower sash. Dark cheeks on the open sides and a bright drip rail.
        const leaf=2*paneRadius*sin(PI/n)*.86;
        const foot=point(i+.5,paneRadius*cos(PI/n),0),z=.374+.016*open;
        m.frame(foot[0],foot[2],-theta,()=>{
          const a=[-leaf*.5,d+.069,z],b=[leaf*.5,d+.069,z];
          const c=[b[0],d+.692,.051],e=[a[0],c[1],c[2]];
          m.face(a,b,c,e,0x446278);
          for(const [p,q] of [[a,e],[b,c]])m.tri(p,q,[q[0],d+.09,.03],midnight);
          m.box(0,z,leaf+.067,.093,d+.026,d+.122,zinc);
          m.box(0,.056,leaf+.05,.069,c[1],c[1]+.05,grey);
        });
      }
    }
    const y=h-2.89;
    band(i,r-.08,r-.08,y,h-.852,0xe5e8ea,edge,vent);
    block(i,r+.03,h-.852,h,.23,pearl);
    if(m.near){
      // An open metal guard projects beyond the edge of the roof.
      m.beam(point(i,r,h-.169),point(i,r+.56,h+.154),.063,grey);
      m.beam(point(i,r+.56,h+.154),point(i+1,r+.56,h+.154),.078,zinc);
      if(i%2 && !frontPanel){
        const [x,,z]=point(i,r-1.087,0);
        m.frame(x,z,-TAU*i/n,()=>{
          m.box(0,0,.61,.66,-.13,ground+.071,clay);
          m.box(0,0,.702,.741,-.4,.386,granite);
          m.rect(0,0,.68,.71,ground);
        });
      }
    }
    m.tri([0,h,0],point(i,r+.03,h),point(i+1,r+.03,h),granite);
  }
  polygon(m,0,0,r-1.49,ground,32);
  if(m.near)m.block(Array.from({length:n},(_,i)=>[r*sin(TAU*i/n),r*cos(TAU*i/n)]),h,ground);
}

function medallion(m){
  m.frame(0,17.29,0,()=>{
    const n=m.near?28:10;
    for(let j=0;j<n;j++){
      const arc=(i,r,z)=>[r*cos(i*TAU/n),23.106+r*sin(i*TAU/n),z];
      const a=arc(j,1.044,.136),b=arc(j+1,1.044,.136);
      const emblem=([x,y])=>uv(228+23*x,228-23*(y-23.106));
      m.tri([0,23.106,.136],a,b,white,edge,[uv(228,228),emblem(a),emblem(b)]);
      m.face(a,arc(j,1.082,-.177),arc(j+1,1.082,-.177),b,brass);
    }
  });
}
// The mapped roof has a narrow drum between 28 and 32 m. A flared
// underside carries the round canopy and a short frame above the centre.
function saucer(m){
  const n=m.near?48:24;
  m.ring(0,0,9.34,9.34,27.84,9.34,9.34,32.18,sand,n,granite);
  if(m.near){
    for(let j=0;j<28;j++){
      const a=j*TAU/28;
      m.frame(9.37*sin(a),9.37*cos(a),-a,()=>{
        m.box(0,0,.086,.106,27.94,32.18,grey);
        if(j%7===0)front(m,.72,.055,.89,28.23,30.12,0x31465b);
      });
    }
    m.ring(0,0,9.46,9.46,28.33,9.46,9.46,28.518,zinc,n,null);
  }
  m.ring(0,0,9.26,9.26,31.742,13.49,13.49,34.142,0x807a76,n,null);
  m.ring(0,0,13.49,13.49,34.142,13.69,13.69,34.82,shade,n,null);
  m.ring(0,0,13.69,13.69,34.82,13.66,13.66,35,pearl,n,granite);
  if(m.near)for(let i=0;i<24;i++){
    const a=i*TAU/24;
    m.beam([9.23*cos(a),31.65,9.23*sin(a)],[13.61*cos(a),34.27,13.61*sin(a)],.097,grey);
  }
  for(const x of sides)for(const z of sides)m.box(1.302*x,1.12*z,.311,.317,34.91,36.94,granite);
  m.box(0,0,3.08,2.652,36.27,36.808,sand);
  m.disc(0,0,.143,36.69,39.9,grey,8);
  m.disc(0,0,.072,39.87,42.84,lead,6);
}

function dome(m){
  // The east roof is tagged as glass and domed. Its ribs and equipment
  // are inferred. Leave a narrow promenade inside the outer roof lip.
  const n=m.near?36:18;
  m.ring(0,0,14.78,14.78,21.79,14.78,14.78,23.09,shade,n,sand);
  m.ring(0,0,11.36,11.36,22.992,11.31,11.31,24.226,0x7c868e,n,null);
  const k=m.near?6:3;
  function at(i,j){
    const a=i*TAU/n,b=j*1.31/k;
    return [11.31*cos(a)*cos(b),24.226+2.392*sin(b),11.31*sin(a)*cos(b)];
  }
  for(let i=0;i<n;i++){
    for(let j=0;j<k;j++){
      const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);
      m.face(b,a,d,c,0x9daeba,glass,pane(i+2,1,2));
      if(m.near&&!(i%2))m.beam(a,d,.122,zinc);
    }
    m.tri([0,26.571,0],at(i+1,k),at(i,k),zinc);
  }
}

function lobby(m,z,pairs){
  const w=pairs*2.1;
  m.box(0,z-.537,w+.32,1.06,-.71,3.96,midnight);
  m.rect(0,z-.527,w+.32,1.06,3.96);
  for(let i=0;i<pairs;i++){
    const x=2.1*(i-(pairs-1)*.5);
    for(const s of sides){
      front(m,x+.515*s,z,1.012,.083,2.591,0x989294,edge,door);
      if(!m.near)continue;
      m.box(x+1.012*s,z,.071,.14,.05,2.77,grey);
      m.box(x+.029*s,z,.039,.067,.05,2.58,zinc);
      m.box(x+.514*s,z+.012,1.016,.056,.05,.292,zinc);
      m.box(x+.123*s,z+.114,.052,.039,1.01,1.77,brass);
      for(const y of [1.052,1.726])m.box(x+.123*s,z+.06,.049,.112,y,y+.05,brass);
    }
    front(m,x,z,2.069,2.61,3.71,sand,edge,door);
  }
  if(m.near){
    m.box(0,z,w+.22,.198,2.56,2.68,grey);
    m.box(0,z,w+.38,.31,3.71,3.96,zinc);
    m.box(0,z+.35,w+.39,.89,-.34,.076,granite);
  }
}

function portico(m,west){
  const z=west?16.121:15.64,w=west?12.04:11.56;
  lobby(m,z,4);
  for(const s of sides){
    m.box(s*(w/2-.59),z-.56,1.19,2.54,-.56,4.58,pearl);
    m.rect(s*(w/2-.59),z-.56,1.19,2.54,4.58);
    if(m.near){
      m.box(s*(w/2-.59),z-.56,1.32,2.69,-.5,.45,granite);
      m.box(s*(w/2-.7),z+4.88,.388,.416,-.46,3.695,clay);
      m.box(s*(w/2-.7),z+4.88,.51,.532,-.48,.412,granite);
      m.rect(s*(w/2-.7),z+4.88,.5,.53,3.695);
      m.beam([s*(w/2-.7),2.864,z+4.88],[s*(w/2-.7),3.62,z+5.684],.123,grey);
      m.beam([s*(w/2-.7),2.864,z+4.88],[s*(w/2-.7),3.62,z+3.903],.123,grey);
    }
    m.box(s*(w/2-.29),z+.138,1.147,2.696,4.12,8.45,pearl);
  }
  m.box(0,z+2.576,w,6.88,3.492,3.943,0x386462,0,3,3,0x58817e);
  m.rect(0,z+2.576,w,6.88,3.943,3.492);
  m.box(0,z+.818,w+.54,1.28,8.276,9.186,sand);
  m.box(0,z+1.036,w-1.78,1.011,9.08,10.116,pearl);
  if(!m.near)return;
  m.box(0,z+1.428,w-1.714,.12,9.06,9.137,shade);
  m.box(0,z+1.514,w-1.643,.17,9.973,10.116,sand);
  for(let j=-6;j<=6;j++){
    const x=j*.906;
    m.box(x,z+2.606,.091,6.8,3.92,4.133,brass);
    if(!(j%3)){
      m.box(x,z+3.55,.31,1.37,3.39,3.497,zinc);
      lightPanel(m,x,z+3.55,.274,1.303,3.377);
    }
  }
  front(m,0,z+6.037,w-.045,3.553,3.94,0xa9c7b5,edge,etched);
  for(const y of [3.489,3.921])m.box(0,z+6,w+.157,.16,y,y+.081,brass);
  for(const s of sides){
    m.box(s*w/2,z+2.65,.089,6.89,3.4,4.056,brass);
    m.box(s*(w/2-1),z+.628,.66,.181,1.44,2.61,brass);
    front(m,s*(w/2-1),z+.728,.619,1.486,2.564,0xa57e45,edge,slats);
  }
}

function gallery(m){
  // Two footprints meet on an almost continuous coping. Smaller links
  // below their roofline lead to the glass rotunda at either end.
  const box=(x,z,w,d,h)=>{
    m.box(x,z,w,d,-1.11,h,0x958e88,0,3.5,3.4,zinc);
    m.rect(x,z,w,d,h);
    const levels=h>12?4:3;
    for(let j=0;j<levels;j++){
      const y=h*(j/levels),b=h*((j+1)/levels);
      m.box(x,z,w+.261,d+.261,j?y-.147:-.998,y+.34,pearl);
      m.box(x,z,w+.362,d+.362,b-.46,b-.098,sand);
      const faces=(c,f,len,angle)=>{
        m.frame(c,f,angle,()=>{
          const panels=max(2,round(len/4.216)),u=len/panels;
          for(let k=0;k<panels;k++){
            const p=u*(k+.5)-len/2;
            front(m,p,.061,u,y+.33,b-.461,0xbbc1c4,glass,pane(k,j,3));
            if(m.near){
              m.box(k*u-.5*len,.126,.154,.163,y+.307,b-.413,pearl);
              m.box(p,.103,u-.085,.142,y+.89,y+1.082,zinc);
              if(j===levels-1&&k%4===2)front(m,p,.15,u*.8,b-1.39,b-.49,pearl,edge,vent);
            }
          }
        });
      };
      for(const s of sides){
        faces(x,z+s*d/2,w,s<0?PI:0);
        if(w>10)faces(x+s*w/2,z,d,-s*PI/2);
      }
    }
    m.box(x,z,w+.717,d+.717,h,h+.274,sand,0,1,1,granite);
    if(w<20||!m.near)return;
    for(const s of sides){
      m.box(x,z+s*(d/2+.108),w+.22,.221,h+.252,h+.884,pearl);
      m.box(x+s*(w/2+.108),z,.221,d+.44,h+.252,h+.884,pearl);
      for(let i=0;i<3;i++){
        const a=x+s*(4.849+4.32*i);
        m.box(a,z,3.358,4.809,h+.199,h+1.572,zinc);
        m.box(a,z,3.557,5.04,h+1.479,h+1.649,clay);
        m.box(a,z,3.31,4.511,h+1.623,h+1.672,grey);
        for(let j=0;j<2;j++){
          const b=z+2.15*(j-.5);
          m.disc(a,b,.97,h+1.639,h+1.744,lead,12);
          m.disc(a,b,.185,h+1.731,h+1.814,grey,8);
        }
        front(m,a,z+2.426,3.11,h+.481,h+1.29,clay,edge,vent);
      }
    }
  };
  box(33.07,-.512,42.085,19.904,15);
  box(8.053,-1.041,8.05,11.244,10);
  box(56.51,-.322,5.118,7.416,10);
  for(const s of sides)m.frame(33.06,-.512+s*9.94,s<0?PI:0,()=>{
    lobby(m,.631,3);
    m.box(0,1.71,9.425,3.53,3.531,3.891,shade,0,3,3,sand);
    m.rect(0,1.71,9.425,3.53,3.891,3.531);
    for(const k of sides){
      m.box(k*3.944,1.049,.73,2.604,-.51,4.18,pearl);
      m.rect(k*3.944,1.049,.73,2.604,4.18);
      if(m.near)for(let j=0;j<3;j++){
        m.box(k*(6.04+j*3.963),.286,.704,.812,-.344,3.787,clay);
        m.rect(k*(6.04+j*3.963),.286,.704,.812,3.787);
      }
    }
    if(m.near)front(m,0,3.49,9.236,3.57,3.793,white,edge,etched);
  });
}

function lightPanel(m,x,z,w,d,y){
  m.face([x-w/2,y,z+d/2],[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],0xfff6d9,edge,light);
}
// Slim pairs of ivory lamps. The stars sit inside the open curved arm
// facing traffic. The shorter head lights the footway behind each pole.
function lamp(m,x,z,y,s){
  const at=(u,h,v=0)=>[x+v,y+h,z-s*u];
  const pole=(u,h,top,width,c)=>m.beam(at(u,h),at(u,top),width,c);
  pole(0,-1.91,10.12,.183,pearl);
  m.rect(x,z,.362,.362,y+10.12);
  pole(0,-1.67,1.44,.317,blue);
  const arm=(a,b,w,c=pearl)=>m.beam(at(...a),at(...b),w,c);
  const arc=m.near?[[0,9.3],[.953,9.83],[2.77,10.32],[4.33,10.529],[5.48,10.55]]:
    [[0,9.3],[2.77,10.32],[5.48,10.55]];
  for(let i=1;i<arc.length;i++)arm(arc[i-1],arc[i],.134);
  arm([-1.34,7.14],[0,6.34],.104);
  m.box(x,z-5.45*s,.312,1.335,y+10.213,y+10.54,pearl);
  m.box(x,z+1.393*s,.329,.714,y+6.951,y+7.239,pearl);
  if(!m.near)return;
  m.box(x,z,.576,.574,y-.823,y+.242,granite);
  for(const [r,b,t,c]of [[.205,.263,.497,lead],[.193,1.31,1.652,sand],[.182,1.71,2.251,blue],
    [.166,2.401,2.586,blue],[.169,5.868,6.444,blue],[.156,7.565,7.913,zinc],[.15,8.672,9.098,blue]]){
    m.ring(x,z,r,r,y+b,r*.942,r*.942,y+t,c,6,null);
  }
  m.ring(x,z,.084,.084,y+10.054,.241,.241,y+10.268,grey,8,null);
  m.ring(x,z,.241,.241,y+10.268,.076,.076,y+10.528,pearl,8,zinc);
  pole(-1.128,6.296,7.053,.096,pearl);
  const loops=[[0,4.68],[1.467,6.989],[1.882,8.044],[1.867,8.726],[1.537,9.376],[.971,9.831]];
  for(let j=1;j<loops.length;j++)arm(loops[j-1],loops[j],.084);
  arm([0,8.93],[3.846,10.479],.063);
  arm([0,6.359],[-1.128,6.431],.088);
  for(const [a,b]of [
    [[0,6.504],[.172,6.512]],[[.46,6.55],[.545,7.114]],
    [[.68,7.585],[.743,8.029]],[[1.001,8.836],[1.076,9.405]]
  ])arm(a,b,.036,zinc);
  for(const [u,b,r] of [[.386,6.436,.238],[.68,7.278,.332],[1.002,8.337,.506]]){
    const corner=(i,k)=>{
      const a=TAU*i/10,rad=(i%2?.432:1)*k*r;
      return at(u+rad*sin(a),b+rad*cos(a));
    };
    for(let i=0;i<10;i++){
      const a=corner(i,1),b=corner(i+1,1),c=corner(i+1,.61),d=corner(i,.61);
      m.face(a,b,c,d,blue);
      m.face(a,b,[b[0]+.047,b[1],b[2]],[a[0]+.047,a[1],a[2]],0x7498c0);
    }
  }
  lightPanel(m,x,z-5.45*s,.272,1.213,y+10.197);
  lightPanel(m,x,z+1.384*s,.265,.598,y+6.929);
}
function avenue(m){
  const spans=[
    [-182,-44.15,-.19],[-150,-44.34,-.149],[-120,-43.9,-.104],[-88,-43.46,-.045],
    [-64,-43.22,.218],[-27,-43.12,.573],[5,-43.11,.831],[52,-43.08,.94],[90,-43.04,.971],
    [130,-43.049,.946],[164,-43.21,.824]
  ];
  const span=(x,z,y)=>[x,y+6.06,z];
  spans.forEach(([x,z,y],i)=>{
    for(const s of sides)lamp(m,x,z+s*13.77,y,s);
    if(!m.near)return;
    const a=span(x,z,y);
    m.beam([x,a[1]+1.554,z-13.77],[x,a[1]+.524,z-5.13],.05,lead);
    m.beam([x,a[1]+1.554,z+13.77],[x,a[1]+.524,z+5.13],.05,lead);
    m.beam([x,a[1]+.524,z-5.16],[x,a[1]+.524,z+5.16],.046,lead);
    // A static pair of parallel contact wires in each direction. Follow
    // the changing carriageway grade and keep the stops on route 8 separate.
    for(const s of sides)for(const k of [-.312,.312]){
      const point=([x,y,z])=>[x,y,z+s*4.732+k];
      const b=point(a);
      m.beam(b,[x,a[1]+.567,b[2]],.057,lead);
      m.beam([x,a[1]+.241,b[2]],[x,a[1]+.425,b[2]],.122,0x576254);
      if(i===0)continue;
      const p=point(span(...spans[i-1])),mid=p.map((v,j)=>(v+b[j])/2-(j===1?.234:0));
      m.beam(p,mid,.046,iron);
      m.beam(mid,b,.046,iron);
    }
  });
}
export function miraeScience(m){
  m.frame(-11.55,-.57,PI/2,()=>{
    drum(m,17.18,28,6,true);
    saucer(m);
    medallion(m);
    portico(m,true);
  });
  m.frame(74.38,.72,.066,()=>{
    drum(m,16.71,22,4,false);
    dome(m);
    portico(m,false);
  });
  gallery(m);
  avenue(m);
  gardens(m);
}

function gardens(m){
  // The street photographs show low clipped beds and light, trailing crowns
  // along the south footway. Leave the curving approaches to both doors open.
  const lawn=(x,z,r,i)=>{
    const n=m.near?12:6;
    m.ring(x,z,r,r,-.69,r,r,.273,0xb6ac9a,n,0x9f9583);
    m.turf(()=>m.disc(x,z,r-.143,.254,.322,0x75894a,n));
    polygon(m,x,z,r,.314,n);
    const k=i*1.983;
    const foot=[x,.24,z],fork=[x+sin(k)*.17,2.52,z+cos(k)*.21];
    m.beam(foot,fork,.298,0x554b40);
    polygon(m,x,z,.262,2.87,5);
    const lean=[fork[0]+sin(1+k)*.28,4.633+i%3*.21,fork[2]-.13];
    m.beam(fork,lean,.182,0x584c3f);
    const limbs=m.near?6:3;
    for(let j=0;j<limbs;j++){
      const a=k+j*TAU/limbs,w=1.423+.474*sin(a*8);
      const crown=[x+cos(a)*w,4.405+.779*sin(3*j+i),z+sin(a)*w];
      const end=[crown[0]+cos(a)*.627,crown[1]+.513,crown[2]+sin(a)*.627];
      m.beam(j%2?fork:lean,crown,.122,0x605142);
      if(m.near)m.beam(crown,end,.071,0x4d493a);
      m.foliage(()=>{
        const [u,h,v]=crown,b=tint(0x6d9040,.826+.149*sin(i+2*j));
        // Drooping sprays are hollow, with an asymmetric join to the bough.
        const p=(l,t,r,q)=>[u+cos(l)*r+cos(a)*q,h+t,v+sin(l)*r+sin(a)*q];
        const sides=m.near?7:4;
        const rad=l=>l*TAU/sides+a;
        const P=l=>p(rad(l),.096,1.312+.242*sin(l+k),.045);
        for(let l=0;l<sides;l++){
          const q=P(l),y=P(l+1);
          m.tri(q,y,p(a,1.406+.271*cos(a*7),0,-.468),tint(b,1.121));
          m.tri(q,p(a,-1.206,0,.482),y,tint(b,.83));
          if(m.near&&cos(rad(l)+PI/sides-a)>.15){
            const fringe=rad(l)+PI/sides;
            m.tri(q,y,p(fringe,-1.944+.676*cos(i+3*l+k),1.485,.212),tint(b,1+.21*sin(l)));
          }
        }
      });
    }
  };
  [[-36.5,-17.42,1.83],[-35.67,10.06,1.731],[-25,-20.01,1.919],
    [-6,-21.16,1.746],[18.55,-19.66,2.012],[58.5,-18.97,1.564],
    [88.58,-20.14,1.659],[95.098,13.17,2.19],[37.85,20.82,1.933],
  ].forEach(([x,z,r],i)=>lawn(x,z,r,i));
}
