// The axis of the esplanade, grass beds, museum edges and first flight of
// stairs follow the mapped polygons. Sculpture depth and rear walls are estimates.
import { TEX, PI, TAU, sin, cos, max, min, abs, tint, add } from './model-kit.mjs';
import { figure, burnish } from './bronze.mjs';
import { groupEnd } from './mansu-groups.mjs';
const sides=[-1,1];
const silver=0xdddcd6, concrete=0xbfbdb9, shade=0x817e7a, ivory=0xf1eee7, edge=0xd0cdc4;
const lawn=0x79814a, stone=0xaba9a5, hedge=0x46542d;

function museum(m){
  // The two setbacks and the L-shaped wing are different heights. Leave
  // the outside corners open all the way into the recesses of the footprint.
  const block=(a,b,c,d,h,tex=TEX.stone)=>{
    const w=b-a,z=(c+d)/2,x=(a+b)/2;
    m.box(x,z,w,d-c,-12,h-.36,silver,tex,3.2,2.1,0xa7a59d);
    m.box(x,z,w+.58,d-c+.48,h-.38,h,ivory,0,4,4,stone);
    m.rect(x,z,w,d-c,h);
  };
  block(-92.3,86.8,-108.5,-44.72,21.3);
  block(-130.45,-92.29,-108.5,-68.62,21.3);
  block(-130.46,75.4,-141,-108.49,21.3);
  block(-130.33,-54,-163,-140.99,21.3);
  block(-40.2,64.7,-104.1,-61.4,27.5);
  block(-144.86,-97,-68.67,-38.76,7.85);
  block(-97.04,-92.23,-68.72,-45,7.85);
  block(-145,-130.32,-89.7,-68.66,7.85);
  for(const side of sides) {
    if(side===1)continue;
    const z=-68.42;
    for(const [i,y] of [3.2,8.2,13.2].entries()) {
      m.box(-111.65,z,36,1.14,y,y+2.1,0x7c7973,TEX.office,2.4,2.1);
      if(m.near)m.box(-111.65,z+.44,36.6,.39,y-.21,y+.04,ivory);
    }
  }
  // Upper ventilation band under the oversailing coping.
  for(const [x,z,w,y] of [[-2.8,-44.32,179.5,21.3],[12.35,-61.09,105,27.5]]){
    m.box(x,z,w,.95,y-4.06,y-1.15,0xadafab,TEX.panel,2.32,2.9);
    m.box(x,z+.65,w+1.74,3.5,y-1.96,y-.19,ivory,TEX.stone,2.5,2.4);
    m.box(x,z+.76,w+2.04,3.62,y-.24,y+.27,silver);
    m.box(x,z+.64,w+1.72,1.92,y-4.29,y-3.77,edge);
    if(m.near)for(let i=0,n=Math.floor(w/10);i<n;i++){
      const u=x+w*((i+.5)/n-.5);
      for(let k=0;k<4;k++)m.box(u,z+.53,w/n-1.6,.36,y-3.26+.29*k,y-3.085+.29*k,0x636363);
      m.box(u+w/(2*n)-.28,z+.52,.26,.57,y-3.93,y-1.75,concrete);
    }
  }
  for(const s of sides){
    for(let i=0;i<8;i++){
      const x=(36.25+i*6.66)*s;
      m.box(x,-44.01,.65,1.48,1.65,16.78,edge);
      m.box(x+.03,-43.31,.68,.2,1.86,16.41,ivory);
      if(m.near && i<7) {
        m.box(x+3.26*s,-44.45,5.51,.64,2.35,15.99,0xe8e8e4,TEX.stone,2.87,1.69);
        m.box(x+3.31*s,-44.07,.99,.182,12.68,13.91,ivory);
      }
    }
    const u=69.52*s;
    m.box(u,-43.57,14.39,2.15,.65,6.055,silver,TEX.stone,2.6,1.3);
    m.box(u,-42.56,11.8,.55,1.32,5.54,0x594b3d);
    for(let k=-2;k<=2;k++){
      m.box(u+2.177*k,-42.18,2.038,.27,1.38,5.18,0xa47c57,TEX.panel,2.2,3.95);
      if(m.near)m.box(u+2.177*k+.81,-42, .095,.18,2.68,3.48,0xffd8a7);
    }
    for(let i=0;i<8;i++){
      const z=-41.85+i*.412,h=1.35-i*.17;
      m.box(u,z,13.88,.425,-.56,h,silver);
      m.tread(u,z,13.88,.42,h);
    }
    m.box(u,-43.47,14.91,4.62,5.98,6.53,ivory);
  }
  // The mural spans three UV strips in the shared atlas.
  m.box(0,-44.18,71,1.75,.66,17.01,edge,TEX.stone,2.77,1.13);
  m.box(0,-43.19,69.32,.47,1.71,16.17,shade);
  for(let i=0;i<3;i++){
    const x=(i-1.5)*22.91,u=x+22.91,top=1-(3+60*i)/256,bottom=top-58/256;
    m.face([x,2,-42.92],[u,2,-42.92],[u,15.88,-42.92],[x,15.88,-42.92],
      0xffffff,TEX.screen,[[.004,bottom],[.996,bottom],[.996,top],[.004,top]]);
  }
  for(const y of [1.74,15.88])m.box(0,-42.85,69.61,.53,y,y+.3,concrete);
  for(const s of sides)m.box(34.56*s,-42.85,.42,.524,1.92,15.95,silver);
  if(!m.near)return;
  // Evidence for the side and back is less complete. Keep the roof lights
  // and rows of shaded bays within the actual recessed service facades.
  for(let i=0;i<6;i++){
    m.box(-31+16.64*i,-85.7,7.1,32.1,27.51,28.4,0xc8c9c0,TEX.glass,1.85,3);
    m.box(-31+16.64*i,-85.7,7.6,32.6,28.39,28.64,ivory,0,4,4,concrete);
  }
  for(const [x,z,w] of [[-92,-163.15,72],[10.74,-141.21,126]])for(let i=0;i<4;i++)
    m.box(x,z,w,.476,2.1+4*i,5.07+4*i,0xaeaca9,TEX.office,3.44,3);
  for(let i=0;i<6;i++){
    m.box(86.84,-52-9.91*i,.78,7.349,2.2,15.91,0xb3b0a3,TEX.office,2,3.51);
    m.box(87.2,-47.2-9.91*i,1.14,.64,1,16.3,ivory);
  }
}
function places(m) {
  // The control levels are placed slightly below the stone, also at LOD
  // boundaries. No coplanar repeat of the paving over the main court.
  m.box(0,25.68,120.42,81.85,-4,.06,0xe1dace,TEX.paving,3.85,1.6,0xbdb7ad);
  m.tread(0,25.68,120.42,81.85,.06);
  m.box(0,-30.06,122.3,29.7,-5,.045,lawn);
  m.tread(0,-30.06,122.3,29.7,.045);
  const surface=(a,b,x,z,h,material,bx,bz)=>{
    const point=(u,v)=>[a+u,h,b-v];
    m.wall(point(0,0),point(x,0),point(0,z),point(x,z),material,TEX.paving,x/bx,z/bz);
  };
  if(m.near)surface(-60.12,66.53,120.2,81.69,.088,0xd9d5cd,2.31,1.62);
  for(const s of sides) {
    m.box(34.2*s,-10.43,32.3,9.57,.1,.22,lawn);
    m.tread(34.2*s,-10.43,32.3,9.57,.22);
    m.box(45.15*s,31.66,13,53.61,.094,.22,lawn);
    m.tread(45.15*s,31.66,13,53.61,.22);
    if(m.near)for(const t of sides){
      m.box(45.15*s+6.58*t,31.66,.21,54.08,.111,.275,concrete);
      m.box(45.15*s,31.66+t*26.93,13.33,.21,.111,.275,concrete);
    }
    const row=22;
    for(let j=0;j<row;j++){
      const x=s*(j+.5)*2.253;
      m.box(x,-29.99,2.261,2.72,-.48,1.277+.065*cos(x*.3),tint(hedge,.971+.074*sin(x*2)),TEX.ivy,1.27,1.15);
    }
    m.rect(s*24.8,-29.99,49.6,2.72,1.31);
  }
  // Across the mouth are two pale flights with a wide central landing.
  for(const [z,count,base,depth] of [[66.59,7,.06,.416],[73.55,7,-1.13,.416]]){
    for(let i=0;i<count;i++){
      const y=base-(i+1)*.17,cz=z+(i+.5)*depth;
      m.box(0,cz,120.12,depth+.022,-3.9,y,i%2?silver:edge);
      m.tread(0,cz,120.12,depth+.011,y);
      if(m.near)m.box(0,cz+.183,120.15,.128,y-.079,y+.006,ivory);
    }
  }
  for(const [z,d,h] of [[71.51,4.1,-1.13],[84.28,15.737,-2.32]]) {
    m.box(0,z,116.55,d,-5.7,h,concrete);
    m.tread(0,z,116.55,d,h);
    if(m.near)surface(-58.12,z+d/2,116.24,d-.06,h+.04,0xe2dfd6,3,1.82);
  }
  // A shallow approach follows the hillside below the main stairs.
  const path=[[92.12,-2.32],[112,-4.01],[124,-4.05],[141,-7.14]];
  for(let i=1;i<path.length;i++){
    const [z,a]=path[i-1],[v,b]=path[i];
    const n=Math.ceil(abs(a-b)/.147),d=(v-z)/n;
    for(let j=0;j<n;j++){
      const y=a+(b-a)*(j+1)/n,q=z+d*(j+.5);
      m.box(0,q,108.5,d+.027,-10,y,j%3?0xc1bdb6:0xbeb9b0);
      m.tread(0,q,108.5,d+.01,y);
    }
  }
}
// The narrow flower bed is near the centre of the coping in the 2018
// view. Clusters and two ribboned stands suggest a quiet visiting day.
function flowers(m){
  const palette=[0xdb4251,0xf8eada,0xc92e39,0xe56687,0xb1406c,0xf0b8c5,0xffe9b3];
  let seed=201803;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const blossom=(u,y,v,r,c)=>{
    for(let i=0;i<5;i++){
      const a=TAU*i/5,b=a+.69;
      const outer=t=>[u+r*cos(t),y+r*.79*sin(t),v-r*.64*sin(t)];
      m.tri([u,y-.048,v-.045],outer(a-.175),outer(b+.186),tint(c,.87+random()*.22));
    }
  };
  m.box(0,15.18,9.14,.986,1.144,1.234,0xbcbdb0);
  for(let j=0;j<29;j++){
    const u=(j-14)*.303,v=15.179+random()*.341,y=1.289+random()*.123;
    const c=palette[Math.floor(random()*palette.length)];
    m.ring(u,v,.21,.34,1.23,.157,.213,y,0x335242,5,0x486b40);
    if(!m.near){m.box(u,v,.28,.39,y,y+.098,c);continue;}
    for(let k=0;k<6;k++){
      const a=k*TAU/6,x=u+.23*cos(a),z=v+.306*sin(a);
      m.tri([u-.06,y-.093,v],[u+.055,y-.093,v],[x,y+.16+random()*.065,z],k%2?0x517b3c:0x365a33);
      blossom(x,y+.083+random()*.05,z,.125,k%3?c:palette[(j+k)%7]);
    }
    blossom(u,y+.159,v,.159,0xffece4);
  }
  if(!m.near)return;
  for(const s of sides){
    const x=s*7.54,z=16.305;
    for(const k of [-1,0,1])m.beam([x+k*.327,.084,z+(k?.22:-.31)],[x,1.16,z],.044,0x796143);
    m.rect(x,z,.662,.55,1.434);
    for(let i=0;i<18;i++){
      const a=i*TAU/18,p=[x+.393*cos(a),.906+.452*sin(a),z+.016*cos(a)];
      m.tri([x-.144,.922,z-.08],[x+.151,.914,z-.078],
        [x+.57*cos(a),.912+.603*sin(a),z-.017],i%2?0x345130:0x507638);
      blossom(...p,.158,i%4?0xce2836:0xf0c363);
    }
    for(const k of sides)m.face([x+k*.064,1.412,z+.054],[x+k*.213,1.37,z+.054],
      [x+k*.316,.309,z+.237],[x+k*.16,.358,z+.246],k>0?0xe6b966:0xb21f34);
    blossom(x,1.003,z+.213,.207,0xee5934);
  }
}
function plinth(m) {
  m.box(0,0,36.4,31.75,.081,1.052,silver,TEX.stone,2.47,1.12);
  m.box(0,0,36.485,31.84,1.03,1.159,ivory);
  m.rect(0,0,36.4,31.75,1.158);
  m.box(0,0,32.219,27.84,1.151,1.203,0xd0cbc0);
  if(m.near){
    for(let i=-7;i<=7;i++){
      const x=36.4*i/15;
      m.face([x-1.196,.095,15.907],[x+1.196,.095,15.907],[x+1.196,1.032,15.907],
        [x-1.196,1.032,15.907],tint(ivory,1-.018*(i*i%3)));
    }
  }
  for(const s of sides){
    const x=s*6.883;
    m.box(x,-3.485,13.588,13.15,1.184,1.487,silver,TEX.stone,3.33,1.9);
    m.box(x,-3.485,12.98,12.61,1.479,2.957,ivory,TEX.stone,3.27,1.42);
    m.box(x,-3.485,12.677,12.33,2.958,3.15,silver);
    m.box(x,-3.485,9.868,9.431,3.15,3.91,0xb8734d,TEX.stone,2.747,2.77,0xa36043);
    m.rect(x,-3.485,13.57,13.16,3.91);
    if(m.near){
      m.box(x,-3.485,9.906,9.483,3.152,3.224,0x7e4838);
      for(let j=-2;j<=2;j++)m.box(x+j*1.953,1.238,.032,.035,3.258,3.879,0x914d37);
    }
  }
  flowers(m);
}

// Relief figures occupy both sides and the head of the two flag walls.
// The arrangement is a reconstruction of the grouped silhouettes, not an
// identification of individuals. Rows behind the leading figures use less detail.
const cast=0x545348, gold=0xe0bb73, granite=0x93443f;
export function relief(m,seed,isFront,scale=1,hero=false,offset=0) {
  let r=seed*9721+983;
  const rnd=()=>((r=Math.imul(r,1664525)+1013904223>>>0)/4294967296);
  const n=hero?8:5, s=scale, c=tint(cast,.8+.39*rnd()),cap=tint(c,.81);
  const tilt=(rnd()-.5)*.55,k=offset;
  const p=(x,y,z)=>[s*(x+tilt*y*.21),s*y+k,s*z];
  const bar=(a,b,w,color=c,j=4)=>m.beam(p(...a),p(...b),s*w,color,j);
  const ring=(a,b,h,w,d,W,D,color,top=null)=>{
    const [x,y,z]=p(0,a,h);
    m.ring(x,z,s*w,s*d,y,s*W,s*D,k+b*s,color,n,top);
  };
  const youth=seed%9===3, long=seed%6===5;
  const face=seed%2?1:-1;
  const head=(x,y,z,w,h,d)=>{
    const [u,v,t]=p(x,y,z);
    m.ring(u,t,w*.71*s,d*.65*s,v-.51*h*s,w*s,d*s,v+.084*s,c,n,null);
    m.ring(u,t,w*s,d*s,v+.084*s,w*.68*s,d*.682*s,v+.447*h*s,cap,n,cap);
  };
  if(!m.near){
    bar([0,0,0],[0,3.82,.08],1.11,c,4);
    bar([0,3.65,.04],[0,4.69,.16],.67,cap,4);
    return;
  }
  if(isFront){
    for(const u of sides){
      const v=u*(.18+.57*rnd());
      bar([u*.34,2.47,0],[u*.43,1.24,v],.486,c);
      bar([u*.43,1.24,v],[u*.63,.18,-v*.31],.402,cap);
      bar([u*.63,.124,-v*.31],[u*.61,.161,.64-v*.31],.337,cap);
    }
  }
  ring(isFront?(long?.99:1.88):.14,2.99,-.056,.846,.52,.584,.414,c);
  ring(2.86,3.958,0,.594,.411,.719,.481,c,cap);
  if(isFront){
    ring(2.87,3.038,0,.667,.464,.653,.457,cap);
    bar([-.367,3.97,.312],[.401,2.857,.404],.101,tint(c,1.21));
    bar([-.17,3.966,.45],[.039,3.676,.501],.144,cap);
    bar([.18,3.966,.451],[.039,3.676,.501],.146,cap);
  }
  head(0,4.37,.118,.371,.936,.395);
  if(isFront) {
    bar([0,4.365,.434],[.02,4.231,.61],.146,tint(c,1.11));
    if(seed%3!==0) {
      ring(4.56,4.79,.114,.423,.447,.467,.464,cap,cap);
      bar([-.368,4.554,.475],[.35,4.554,.475],.18,cap);
    }
  }
  for(const u of sides){
    const up=(hero||seed%4===0)&&u===face;
    const elbow=[u*(up?.98:.876),up?4.67:3.152,rnd()*.44];
    const fist=up?[u*(hero?1.27:.968),hero?5.871:5.1+.7*rnd(),.477]:
      [u*(youth?.437:.313+rnd()*.763),youth?3.661:2.502+.874*rnd(),.742];
    bar([u*.468,3.766,.007],elbow,.449,c);
    bar(elbow,fist,.358,c);
    if(isFront || up)bar(fist,[fist[0],fist[1]+.225,fist[2]+.118],.376,tint(c,1.135));
    if(hero&&up){
      if(seed%2)bar([fist[0],4.84,.69],[fist[0]-.363,7.836,.69],.153,cap);
      else bar([fist[0]-.21,6.28,.52],[fist[0]+.307,6.28,.59],.726,cap);
    }
  }
  if(youth && isFront) {
    head(.08,3.731,.798,.282,.637,.277);
    bar([.051,3.45,.797],[-.034,2.424,.819],.55);
  }
}
function star(m,cx,cy,z,r,c) {
  const p=i=>[cx+sin(i*PI/5)*r*(i%2?.437:1),cy+cos(i*PI/5)*r*(i%2?.437:1),z];
  for(let i=0;i<10;i++)m.tri([cx,cy,z+.064],p(i+1),p(i),c);
}
function flag(m,side) {
  const x=side*45.12,z=32.13;
  m.frame(x,z,side*PI/2,()=>{
    m.box(0,0,48.77,6.18,.25,2.55,ivory,TEX.stone,1.59,2.75);
    m.box(0,0,48.97,6.32,2.52,2.719,silver);
    m.box(0,0,47.42,5.91,2.723,3.48,cast);
    m.rect(0,0,48.86,6.19,8.324);
    // Discrete setbacks at the shoulders, with a low, curved trailing
    // edge and a raised narrow end. Keep the steps on both LODs.
    const line=[[0,9.23],[.197,10.19],[.218,10.36],[.226,11.2],[.347,11.71],
      [.495,13.81],[.51,15.72],[.613,16.56],[.764,19.13],[.824,19.71],
      [.83,20.02],[.906,20.26],[.912,20.6],[.987,20.786],[1,21.656]];
    const top=t=>{
      const i=line.findIndex(([x])=>x>=t);
      if(i<1)return line[i===0?0:line.length-1][1];
      const [u,a]=line[i-1],[v,b]=line[i];
      return a+(b-a)*(t-u)/(v-u);
    };
    const p=(t,h,k)=>[side*(t*44.14-22.1+.66*h*t),3.36+(top(t)-3.36)*h,
      k*(.345+.14*h)+.439*sin(t*8.871)+.057*sin(h*TAU)];
    const cuts=line.map(q=>q[0]);
    if(m.near)for(let i=1;i<34;i++){
      const t=i/34;
      if(cuts.every(v=>abs(v-t)>.01))cuts.push(t);
    }
    cuts.sort((a,b)=>a-b);
    const g=m.near?15:1;
    for(let i=1;i<cuts.length;i++){
      const u=cuts[i-1],v=cuts[i];
      for(const k of sides)for(let j=0;j<g;j++){
        const a=j/g,b=(j+1)/g,c=tint(granite,.96+.056*sin(i*12.3+j*3+k));
        m.face(p(u,a,k),p(v,a,k),p(v,b,k),p(u,b,k),c);
      }
      m.face(p(u,1,1),p(v,1,1),p(v,1,-1),p(u,1,-1),0x753825);
    }
    for(const u of [0,1]){
      m.face(p(u,0,-1),p(u,0,1),p(u,1,1),p(u,1,-1),granite);
      for(const k of sides)
        m.beam(p(u,0,k),add(p(u,1,k),[side*.134,u*.631,0]),.354,granite);
    }
    if(m.near){
      // Shallow, tapering diagonal ridges cast shadows across the
      // polished slabs. Follow the undulating face on both sides.
      for(const [a,b,y,t] of [[.16,.45,7.55,10.74],[.42,.812,9.96,18.45],[.631,.711,8.29,15.45],[.707,.886,8.86,13.57]]){
        const pt=(j,dy,k)=>add(p(a+(b-a)*j/10,(y+(t-y)*j/10+dy-3.36)/
          (top(a+(b-a)*j/10)-3.36),k),[0,0,k*.062]);
        for(let j=0;j<10;j++)for(const k of sides){
          m.face(pt(j,0,k),pt(j+1,0,k),pt(j+1,(9-j)*.045,k),pt(j,(10-j)*.045,k),0x7c3935);
        }
      }
    }
    if(side===1){
      const y=12.348,d=.87;
      const tool=(a,b,w)=>m.beam([a[0]+5.087,a[1]+y,d],[b[0]+5.087,b[1]+y,d],w,gold,6);
      tool([.05,-1.15],[.05,1.48],.156);
      tool([-.992,-1.004],[.997,.789],.191);
      tool([-.825,.853],[.835,-1.059],.154);
      tool([.578,1.022],[1.265,.311],.386);
      for(let i=0;i<9;i++){
        const a=i=>[-.854+.787*cos(.74+i*.327),.243+.682*sin(.74+i*.327)];
        tool(a(i),a(i+1),.158);
      }
      // The disc and pale stripe are on the lawn face of the *same*
      // wall as the gold emblem, hidden from the central approach.
      const center=[1.57,11.313,-1.22];
      const circle=i=>[center[0]+2.395*sin(i*TAU/24),center[1]+2.395*cos(i*TAU/24),center[2]];
      for(let i=0;i<24;i++)m.tri(center,circle(i+1),circle(i),0xe1d7c0);
      star(m,center[0],center[1],-1.292,2.269,0x914336);
      const stripe=(t,dz)=>{
        const a=.067+.66*t,h=.776+.047*t+dz/(top(a)-3.36);
        return add(p(a,h,-1),[0,0,-.171]);
      };
      for(let i=0;i<32;i++){
        const u=i/32,v=(i+1)/32;
        for(const [a,b,c] of [[0,.19,0xe4ddcc],[.19,1.59,0x748083],[1.59,1.764,0xbcb298]]){
          m.face(stripe(u,a),stripe(v,a),stripe(v,b),stripe(u,b),c);
        }
      }
    }
    // Two leading figures face the stairs. Light and dark clusters
    // of walkers behind them overlap in depth around a low cast ledge.
    const count=side===1?112:111;
    for(let i=0;i<(m.near?count:25);i++){
      const front=i<29||i>=86,outer=i>=58;
      const row=i<29?0:i<58?1:i<86?2:3;
      const j=i-[0,29,58,86][row],q=m.near?j/([28,28,27,count-87][row]):i/24;
      const u=-22.304+q*43.1+.33*sin(j*1.21+side);
      const v=[2.061,1.122,-1.101,-2.011][row]+.214*sin(i*2.616);
      const lift=max(0,q-.715)*2.574+.19*(1+sin(j*1.32))+.09*cos(j*3.4);
      const off=3.369+(front?0:1.052)+lift;
      const h=(front&&j%9===3?.79:1)+.074*sin(j*12.98);
      if(front)m.box(u*side,v*.955,1.941,1.703,3.169,off+.126,tint(cast,.768+.12*cos(i)));
      m.frame(u*side,v,(outer?PI:0)-side*(.33+q*.52+.314*sin(i*7.6)),()=>{
        relief(m,i+(side===1?4:21),front,h,false,off);
      });
    }
  });
  groupEnd(m,x,side);
}
export function mansu(m) {
  places(m);
  museum(m);
  plinth(m);
  for(const s of sides)flag(m,s);
  const start=m.data.length;
  for(const s of sides)m.frame(6.883*s,-3.46,s===1?.043:.058,()=>figure(m,s===1));
  for(let i=start+1;i<m.data.length;i+=6)m.data[i]+=3.91;
  burnish(m,start);
}
