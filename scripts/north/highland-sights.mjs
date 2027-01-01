// Surface landmarks in the Chonnae, Kujang and Phyongsong highlands.
// Site grades, rear elevations and individual rocks are estimated. Distances
// are in local metres. No camera or collision surface goes inside the cave.
import { DEG, PI, TAU, TEX, abs, cos, hypot, max, min, mix, round, sin, tint } from './model-kit.mjs';
import { templeCraft } from './temples.mjs';

const { at, brackets, panel, roof }=templeCraft;
const pair=[-1,1], faces=[0,90,180,270], axes=[0,180];
const range=n=>Array.from({length:n},(_,j)=>j);
const wave=k=>sin(13.774*k+17.731*cos(27.118*k+.411));
const up=([x,y,z],h)=>[x,y+h,z];
const shift=([x,y,z],dx,dy,dz)=>[x+dx,y+dy,z+dz];
const arch=TEX.arch, cream=0xe2d7be, granite=0xb3a999, shade=0x665f54;
const iron=0x4c514d, bark=0x5b4334, jade=0x356650, umber=0x87362a, pine=0x364e3a;
function patch(x,y,w,h) {
  const uv=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
}
const stone=patch(65,166,46,44), stream=patch(4,138,106,20), shutter=patch(5,166,53,84);
const rosette=patch(121,5,126,30), glyph=patch(119,176,132,25);
const lintel=patch(119,205,132,22), legend=patch(119,232,132,20);
const wall=k=>patch(5+14*(1+wave(k)),6+16*(1+wave(k+1)),76,88);

// Long dressed perimeters and separate top surfaces keep step lips and
// continuous paths aligned to the collision rectangles after quantisation.
function slab(m,x,z,w,d,b,y,c=granite,t=c) {
  m.box(x,z,w,d,b,y,c,TEX.stone,1.29,.49,t);
  m.tread(x,z,w,d,y);
}
function pave(m,x,z,w,d,y,n,k,c,grain=.047) {
  if(!m.near)return;
  for(let j=0;j<k;j++)for(let i=0;i<n;i++){
    const a=x-w/2+i*w/n+.016,b=z-d/2+j*d/k+.016;
    const u=a+w/n-.032,v=b+d/k-.032;
    m.face([a,y,v],[u,y,v],[u,y,b],[a,y,b],tint(c,1+grain*wave(23*i+5*j)),arch,stone);
  }
}
function steps(m,x,z,w,low,high,n,run,c,sides=false) {
  const r=(high-low)/n;
  if(!m.near){
    const d=n*run;
    m.face([x-w/2,low,z+d],[x+w/2,low,z+d],[x+w/2,high,z],[x-w/2,high,z],c);
    for(const s of pair)m.tri([x+s*w/2,low,z+d],[x+s*w/2,high,z],[x+s*w/2,low,z],tint(c,.79));
    return;
  }
  for(let i=0;i<n;i++){
    const t=high-i*r,v=z+(i+.5)*run;
    m.box(x,v,w,run,low-.366,t,tint(c,.812+.063*wave(i+.17)),0,1,1,tint(c,1+.058*wave(i)));
    m.tread(x,v,w,run,t);
    const a=[x-w/2,t-.061,v+run/2+.027],b=[x+w/2,t-.061,v+run/2+.027];
    m.face(a,b,up(b,.061),up(a,.061),tint(c,1.109));
    if(sides)for(const s of pair){
      const u=x+s*(w*.5+.103);
      const cap=t+(i+1===n?.048:.13);
      m.box(u,v,.213,run,low-.482,cap,tint(c,.93));
      m.rect(u,v,.22,run,cap);
    }
  }
}
function rail(m,a,b,n,c=iron,h=1.012,w=.082,stop=true) {
  const p=(j,v)=>up(mix(a,b,j/n),v);
  for(let i=0;i<=n;i++){
    m.beam(p(i,-.08),p(i,h+.038),w,c);
    if(m.near)m.beam(p(i,-.047),p(i,.125),1.51*w,tint(c,.748));
  }
  m.beam(p(0,h),p(n,h),1.146*w,c);
  if(m.near)m.beam(p(0,.46*h),p(n,.46*h),.713*w,c);
  if(!stop)return;
  const dx=b[0]-a[0],dz=b[2]-a[2];
  const len=hypot(dx,dz);
  m.frame((a[0]+b[0])*.5,(a[2]+b[2])*.5,Math.atan2(dz,dx),()=>{
    m.rect(0,0,len+w,w*1.36,max(a[1],b[1])+h);
  });
}

// Ledges have a common plan at different elevations. Retain the fault
// direction between courses, then chip the occasional corner beside it.
function outcrop(m,x,z,levels,k,c,n=12,block=-1) {
  const large=levels.length>3;
  if(!m.near)n=max(5,round(n*.443));
  if(block>=0){
    const [,u,v,w,d]=levels[block];
    m.block(range(9).map(i=>[x+u+w*.963*cos(i*TAU/9),z+v+d*.963*sin(i*TAU/9)]),levels.at(-1)[0]);
  }
  const section=(j,i)=>{
    const [h,u,v,w,d]=levels[j];
    const a=k*.294+i*TAU/n+.032*wave(i+k+4*j);
    const r=1+.139*wave(i*13+k)+.054*wave(k+i+j*3);
    const gap=min(j?h-levels[j-1][0]:d,j+1<levels.length?levels[j+1][0]-h:w);
    return [x+u+w*r*cos(a),h+min(.24*gap,.31*w)*wave(i+8*j+2*k),z+v+d*r*sin(a)];
  };
  let row=range(n).map(i=>section(0,i));
  for(let j=1;j<levels.length;j++){
    if(!m.near&&large&&j>1&&j<levels.length-2&&j%2===0)continue;
    const next=range(n).map(i=>section(j,i));
    for(let i=0;i<n;i++){
      const t=(i+1)%n,a=row[t],b=row[i],p=next[i],q=next[t];
      const color=tint(c,.925+.082*wave(k+7*i)+.078*wave(17*j+i));
      m.face(a,b,p,q,color,arch,large?wall(7*i+3*j+k):stone);
      if(!large||!m.near||j===1||j===levels.length-1||n<10)continue;
      if(wave(i+17*j+k)>.128){
        const lip=([u,y,v],s)=>[u+(u-x)*s,y+.065,v+(v-z)*s];
        const r=lip(p,.031),l=lip(q,.046);
        m.face(l,r,p,q,tint(color,1.124));
        m.face(up(l,-.21),up(r,-.126),r,l,tint(color,.57));
      }
    }
    row=next;
  }
  const [h,u,v,w,d]=levels.at(-1);
  for(let i=0;i<n;i++)m.tri([x+u,h+.169*min(w,d),z+v],row[(i+1)%n],row[i],tint(c,1.025+.087*wave(i+k)),arch,stone);
}
function boulder(m,x,z,y,w,d,h,k,c=granite,solid=false) {
  outcrop(m,x,z,[[y-max(1.451,.93*h),0,0,w*.86,d*.83],[y+.236*h,0,0,w,d],
    [y+.893*h,w*.28*wave(k),d*.229*wave(k+2),w*.662,d*.627]],k,c,w>1.06?7:6,solid?1:-1);
}

// A few off-centre leaf clusters per scaffold branch break up the crown.
// Distant trees use a single trunk with overlapping tiers instead.
function leaves(m,x,z,y,w,d,h,c,k,full=false) {
  const n=m.near&&full?7:5;
  const top=[x+.1*w,y+h,z-.12*d],base=[x,y-h*.46,z];
  const edge=range(n).map(i=>{
    const a=i*TAU/n+k,r=1+.185*wave(k+i);
    return [x+w*r*cos(a),y+h*.214*wave(2*i+k),z+d*r*sin(a)];
  });
  for(let j=0;j<n;j++){
    const a=edge[j],b=edge[(j+1)%n];
    const u=tint(c,.991+.127*wave(k+3*j));
    if(full&&m.near){
      const rim=p=>[x+.697*(p[0]-x),p[1]+h*.614,z+.753*(p[2]-z)];
      const e=rim(a),f=rim(b);
      m.face(b,a,e,f,u);
      m.tri(f,e,top,tint(u,1.073));
    }else m.tri(b,a,top,u);
    m.tri(a,b,base,tint(u,.694));
  }
}
const olive=[0x6c8e42,0x4a7839,0x719247,0x7d994a,0x42673f];
const spruce=[0x3b6247,0x36543b,0x345d47,0x446647,0x49704a];
function bush(m,x,z,y,w,k,c=olive) {
  leaves(m,x,z,y+w*.257,w,w*.899,w*.79,c[Math.abs(round(k))%5],k,true);
  if(m.near&&w>.87)for(const s of pair){
    const a=k+s*PI*.439;
    leaves(m,x+w*.537*cos(a),z+w*.533*sin(a),y+w*.268,w*.67,w*.572,w*.621,
      c[Math.abs(round(k+s))%5],a);
  }
}
function tree(m,x,z,y,h,k,needles=false,lean=0,ledge=false) {
  const root=[x,y-(ledge?1.182:5.24),z],peak=[x+lean,y+.914*h,z+.078*h*wave(k+1)];
  const w=max(.104,h*.0356);
  const axis=t=>mix(root,peak,(y+t*h-root[1])/(peak[1]-root[1]));
  const shade=needles?spruce:olive;
  const c=i=>shade[(Math.abs(round(k))+7*i)%5];
  if(!m.near||(ledge&&y>31)){
    m.beam(root,peak,w,bark,3);
    const n=needles&&m.near?3:2;
    for(let j=0;j<n;j++){
      const t=j/(n-1),r=h*(needles?.277-.15*t:.295-.058*t);
      const [u,v,q]=axis((needles?.354:.472)+(needles?.355:.271)*t);
      leaves(m,u,q,v,r,r*.91,h*(needles?.323:.345),c(j),k+j);
    }
    return;
  }
  const fork=axis(.318);
  m.beam(root,fork,w,bark,5);
  m.beam(up(fork,-.035),peak,w*.716,0x65412d);
  if(!ledge&&h>=3.6)m.rect(x+lean*.39,z,w*1.4,w*1.4,y+.512*h);
  const n=needles?7:5;
  for(let j=0;j<n;j++){
    const t=j/(n-1),p=axis(.312+t*.578),a=k+j*2.42;
    const r=h*(needles?.062:.156)*(1.07-.561*t),d=h*(needles?.228-.127*t:.197);
    const u=p[0]+r*cos(a),v=p[2]+r*sin(a),q=p[1]+h*(.079+.045*wave(k-j));
    m.beam(p,[u,q,v],w*(.434-.147*t),bark,3);
    leaves(m,u,v,q,d,d*.894,h*(needles?.138:.175),c(j),a,!needles);
    if(j%2===0){
      leaves(m,u+d*.678*cos(a),v+d*.779*sin(a),q-.027*h,.636*d,.647*d,
        h*(needles?.095:.139),tint(c(j),1.089),k-j);
    }
  }
}
function grove(m,rows,fir=false) {
  for(const [i,[x,z,y,h,n,r=4]] of rows.entries()){
    for(let j=0;j<(m.near?n:1);j++){
      const a=i+j*2.417,k=13*i+j,d=j===0?0:r*(.68+.324*wave(k));
      const u=x+cos(a)*d,v=z+sin(a)*d;
      tree(m,u,v,y,h*(1+.195*wave(k)),k,fir||j%3===1,wave(2*k));
      if(m.near&&j%2)bush(m,u+.667,v+.453,y-.157,min(2.6,h*.24),k);
    }
  }
}

// A half-round bead stands proud of a vertical surface. Used for the
// chased metal and relief, with the back half hidden inside the panel.
function boss(m,x,y,z,w,h,d,c,n=9) {
  const p=(j,t)=>[x+w*cos(t)*cos(TAU*j/n),y+h*cos(t)*sin(TAU*j/n),z+d*sin(t)];
  const top=[x,y,z+d];
  for(let j=0;j<n;j++){
    const a=p(j,.762),b=p(j+1,.762);
    m.face(p(j,0),p(j+1,0),b,a,c);
    m.tri(a,b,top,tint(c,1.077));
  }
}
function flourish(m,nodes,z,r,c) {
  const trace=[];
  for(let j=0;j<nodes.length-1;j++){
    const p=nodes[max(j-1,0)],q=nodes[j],u=nodes[j+1],v=nodes[min(j+2,nodes.length-1)];
    const count=max(1,min(3,round(hypot(u[0]-q[0],u[1]-q[1])/.143)));
    for(let k=0;k<count;k++){
      const t=k/count;
      trace.push(q.map((a,i)=>a+.5*t*(u[i]-p[i]+t*(2*p[i]-5*a+4*u[i]-v[i]+t*(3*a-3*u[i]+v[i]-p[i])))));
    }
  }
  trace.push(nodes.at(-1));
  let prev;
  for(let j=0;j<trace.length;j++){
    const a=trace[max(0,j-1)],b=trace[min(trace.length-1,j+1)];
    const t=Math.atan2(b[1]-a[1],b[0]-a[0]),[x,y]=trace[j];
    const w=r*(.327+.673*sin(PI*(j+.68)/(trace.length+.36))**.619);
    const p=s=>[x-s*w*sin(t),y+s*w*cos(t),z+.048*(1-s*s)+w*(1-abs(s))];
    const row=[p(-1),p(0),p(1)];
    if(j)for(let k=0;k<2;k++)m.face(prev[k],row[k],row[k+1],prev[k+1],tint(c,k?1:.833));
    prev=row;
  }
}

// Ryongmun. Opposed stone dragons grow out of the two arch spandrels.
// The eyes, curved whiskers, jaws, fins and pearl have their own relief.
function portalDragons(m,z,y) {
  const ivory=0xe3d2b9, buff=0xc6b69e, cut=0x948473;
  boss(m,0,y+4.796,z+.021,.271,.27,.142,ivory,12);
  for(const side of pair){
    const turn=a=>a.map(([x,v])=>[x*side,v+y]);
    const roundel=(a,b,w,h,t,d,c,n)=>boss(m,a*side,b+y,z+t,w,h,d,c,n);
    const carve=(points,h,r,c)=>flourish(m,turn(points),z+h,r,c);
    if(!m.near){
      roundel(1.043,4.864,.716,.395,.006,.228,buff,7);
      roundel(2.28,4.543,.51,.592,.011,.174,ivory,6);
      continue;
    }
    const neck=[[2.51,3.12],[2.078,3.68],[2.464,4.041],[2.32,4.522],[1.76,4.681],[1.356,4.89]];
    carve(neck,-.021,.315,buff);
    for(let i=0;i<=9;i++){
      const a=neck[Math.floor(i/2)],b=neck[Math.floor(i/2)+1];
      const [x,v]=mix(a,b,(i%2)*.5);
      const t=Math.atan2(b[1]-a[1],b[0]-a[0]);
      const p=(u,h)=>[x+u*cos(t)-h*sin(t),v+u*sin(t)+h*cos(t)];
      carve([p(0,-.25),p(-.083,-.16),p(-.147,0),p(-.083,.163),p(0,.27)],.109,.056,ivory);
    }
    // Layered crests fill the high corner of each spandrel.
    for(let i=0;i<4;i++){
      const a=5.139+i*.143,b=.184*i;
      carve([[.956,a-.074],[1.53-b*.6,a+.118],[2.204-b*.64,a-.015],
        [2.684-b*.38,5.689+.07*i]],.026,.092,ivory);
    }
    for(let j=0;j<3;j++)carve([[1.38,4.755],[1.784+.121*j,4.617+j*.106],
      [2.098+.163*j,4.794+j*.118],[2.46+.086*j,4.688+j*.14]],.148,.085,buff);
    roundel(1.158,4.891,.674,.368,.122,.197,buff,10);
    roundel(.611,4.814,.296,.214,.158,.095,ivory,8);
    roundel(.499,4.882,.084,.045,.243,.031,cut,7);
    roundel(1.055,5.02,.168,.118,.286,.056,cut,8);
    roundel(1.058,5.026,.124,.087,.314,.055,ivory,8);
    roundel(1.032,5.024,.05,.059,.362,.029,0x675748,6);
    carve([[.602,5.028],[.928,5.197],[1.296,5.157],[1.542,5.21],[1.947,5.292]],.272,.085,ivory);
    carve([[.46,4.693],[.681,4.65],[1.006,4.683],[1.288,4.788]],.262,.065,cut);
    carve([[.48,4.533],[.774,4.514],[1.186,4.536],[1.578,4.704]],.245,.084,ivory);
    for(let j=0;j<3;j++){
      const x=side*(.642+.155*j);
      m.tri([x-.059,y+4.704,z+.321],[x+.054,y+4.706,z+.321],[x-.026*side,y+4.584,z+.334],ivory);
    }
    carve([[.475,4.804],[.258,4.969],[.359,5.296],[.792,5.482],[1.099,5.53]],.145,.034,ivory);
    carve([[.78,4.512],[.648,4.423],[.819,4.328],[1.283,4.34],[1.652,4.081],[1.912,4.223]],.092,.047,ivory);
    // Winding tails and cloud-scrolls at shoulder height.
    for(let j=0;j<3;j++){
      const h=.63*j;
      carve([[2.57,.244+h],[2.373,.518+h],[2.217,.879+h],[2.291,1.176+h],
        [2.602,1.319+h],[2.739,1.213+h],[2.646,1.09+h]],.017,.094,buff);
      carve([[2.708,.26+h],[2.511,.498+h],[2.619,.801+h],[2.438,.921+h]],.056,.047,ivory);
    }
    carve([[2.29,2.261],[2.56,2.216],[2.771,2.649],[2.567,2.945],[2.058,3.282],[1.756,3.846]],.035,.121,ivory);
  }
}
function ryongmunDoor(m,y) {
  const z=6.328,r=2.12,h=1.766,n=m.near?22:10;
  m.box(0,z-.139,5.954,.277,y,y+6.073,0xc1b09b,0,1,1,0xe1cdb2);
  m.box(0,z+.041,2*r,.06,y,y+h,0x847569);
  const arc=(a,q,d)=>[q*cos(a),y+h+q*sin(a),z+d];
  for(let j=0;j<n;j++){
    const a=j*PI/n,b=(j+1)*PI/n;
    m.tri([0,y+h,z+.063],arc(a,r,.063),arc(b,r,.063),0x847569);
    m.face(arc(a,r,.203),arc(a,r+.202,.22),arc(b,r+.202,.22),arc(b,r,.203),j%2?0xe5d2b4:0xd4c3ac);
    m.face(arc(a,r,.072),arc(a,r,.203),arc(b,r,.203),arc(b,r,.072),0x9e8b76);
  }
  for(const s of pair){
    m.box(s*(r+.085),z+.103,.169,.225,y,y+h,0xc6b8a4);
    if(!m.near)continue;
    for(let j=0;j<2;j++)for(let k=0;k<4;k++){
      const x=.066+j*1.029,v=k*.922;
      const end=min(x+.997,Math.sqrt((r-.025)**2-max(0,v-h+.069)**2));
      const top=u=>y+min(v+(k===3?1.17:.89),h+Math.sqrt((r-.015)**2-u*u)-.016);
      const N=k<2?1:7;
      for(let i=0;i<N;i++){
        const a=s*(x+(end-x)*i/N),b=s*(x+(end-x)*(i+1)/N);
        m.face([a,y+v,z+.115],[b,y+v,z+.115],[b,top(b),z+.115],[a,top(a),z+.115],0xbba99e);
      }
    }
    const x=s*.222;
    boss(m,x,y+1.427,z+.112,.09,.101,.09,0x69583e,8);
    const p=t=>[x+.178*cos(t),y+1.222+.213*sin(t),z+.204+.065*cos(t)];
    for(let j=0;j<12;j++)m.beam(p(j*TAU/12),p((j+1)*TAU/12),.042,0x8e7142,5);
    m.beam([x,y+1.405,z+.124],p(PI*.5),.069,0x665337);
  }
  m.box(0,z+.112,.08,.074,y,y+h+r-.006,0x473e36);
  portalDragons(m,z+.009,y);
}
function ryongmunFront(m) {
  const w=25.81,d=14.18,f=6.376,y=.94;
  m.box(0,-.715,w+.514,d+.396,-1.61,y,0xb3a493,TEX.stone,1.269,1,0xd1c3b0);
  m.rect(0,-.715,w+.466,d+.318,y);
  m.box(0,-.896,w,d-.362,y,10.227,0xa79b8b,0,1,1,0x897c6d);
  m.rect(0,-.716,w,d,10.27);
  m.box(0,1.811,17.434,9.123,10.214,11.26,0xb3a999);
  m.box(0,1.812,17.537,9.247,11.177,11.266,0xd3c7b3);
  ryongmunDoor(m,y);
  // Four separate stone title blocks with raised red lettering.
  for(let j=0;j<4;j++){
    const x=(j-1.5)*1.621;
    m.box(x,f+.138,1.19,.21,7.971,8.964,0xcebfab);
    panel(m,x,f+.264,1.17,7.991,8.945,patch(119+34*j,137,30,34));
  }
  m.box(0,f-.197,6.362,.285,7.036,10.228,0xbab09f);
  for(const s of pair){
    m.box(3.072*s,f-.196,.208,.29,y,7.074,0xa69a86);
    const mullions=[3.177,4.055,5.41,6.782,8.13,9.475,10.815,12.905];
    for(let i=1;i<mullions.length;i++){
      const a=mullions[i-1],b=mullions[i],x=(a+b)*.5*s;
      if(i%2){
        m.box(x,f-.17,b-a,.352,y,7.304,0xc7baaa);
        continue;
      }
      const q=b-a;
      for(const [l,t] of [[y,1.685],[3.505,5.432]]){
        m.box(x,f-.247,q,.19,l,t,0xaea292);
        if(m.near)m.box(x,f-.112,q,.085,t-.113,t,0xeeead7);
      }
      for(const v of [1.685,5.432]){
        m.box(x,f-.24,q-.087,.108,v,v+1.82,0x334241);
        if(!m.near)continue;
        for(const j of pair){
          m.box(x+j*(q*.5-.055),f-.133,.097,.19,v,v+1.823,0xc5b8a4);
          m.box(x,f-.111,q-.172,.12,v+.901+j*.866,v+.97+j*.866,0xd1c4ac);
        }
        m.box(x,f-.158,.041,.058,v+.036,v+1.785,0x847b6b);
        for(let j=0;j<5;j++)m.box(x-.438+j*.223,f-.176,.04,.037,v+.074,v+1.77,0x627074);
      }
    }
    m.box(s*8.042,f-.167,9.722,.342,7.294,10.226,0xc3b6a6);
    if(!m.near)continue;
    // Plain flank returns, roof coping and a recessed service door.
    at(m,w*.5*s,-.718,s===1?-90:90,()=>{
      for(let i=0;i<8;i++){
        const x=-6.11+1.723*i;
        m.box(x,.02,.047,.036,1.02,10.081,0x8a8275);
      }
      m.box(1.46,.06,1.448,.139,.932,3.687,0x746b5e);
      m.box(1.46,.14,1.26,.044,.94,3.568,0x847966);
      m.box(1.46,.238,1.997,.52,3.663,3.758,0xc2b6a6);
      m.rect(1.46,.09,1.46,.21,3.684);
    });
  }
  m.box(0,-.712,w+.046,d+.038,10.146,10.244,0xd5c9b5);
  if(m.near){
    // The long upper strip shows worn pigment only.
    m.box(0,f+.02,16.714,.108,10.164,11.139,0xe3d5c5);
    for(let j=0;j<241;j++){
      const x=(j-120)*.0664+.022*wave(11*j),z=f+.102,y=10.666+.284*wave(j+2);
      const w=.11+.061*wave(73+j);
      m.tri([x-w,y-.041,z],[x+w,y,z],[x+w*.69,y+.075,z],j%3?0xc89e8e:0xd4b6a5);
    }
    for(let i=0;i<6;i++)for(const s of pair){
      const y=1.75+1.627*i;
      for(const x of [3.618,6.097,8.807,11.863])panel(m,x*s,f+.033,x>11?2.047:x<4?.828:1.192,y,y+.032,stone,0xc1b7ab);
    }
    for(let i=0;i<11;i++)m.box(0,-7.829,w-.024,.042,1.423+i*.775,1.455+i*.775,0x948776);
  }
  slab(m,0,7.469,6.361,1.769,-.81,y,0xb4a28e,0xd6c3ab);
  steps(m,0,8.3535,6.35,.06,y,5,.437,0xc1b4a2);
  for(const s of pair){
    m.box(s*3.705,7.414,1.01,1.713,-.368,y+.144,0xad9d89);
    m.rect(s*3.705,7.414,1.01,1.713,y+.144);
  }
}

// Random-bond retaining wall. Every other row starts with a half stone.
function rubble(m,x,z,w,b,y,n,c) {
  m.box(x,z,w,.663,b,y,0x665f53);
  m.rect(x,z,w,.708,y);
  if(!m.near)return;
  const h=(y-b)/n;
  for(let j=0;j<n;j++){
    const size=.767+.154*wave(3*j),count=max(1,round(w/size)),l=w/count;
    let a=x-w/2;
    for(let i=0;i<=count;i++){
      const r=x-w/2+min(w,l*(i+1-.384*(j%2))+.086*wave(3*j+7*i));
      const q=i===count?x+w/2:min(r,x+w/2),t=b+j*h,hue=tint(c,1+.161*wave(i+71*j));
      if(q-a>.178){
        const u=a+.019,v=q-.016,H=t+h-.026,Z=z+.39+.06*wave(i+j);
        const p=[u+.09,t+.013,Z],d=[v-.068,t+.013,Z],e=[v,H-.073,Z],f=[u+.036,H,Z];
        m.face(p,d,e,f,hue,arch,stone);
        m.face(f,e,shift(e,0,.014,-.18),shift(f,0,.014,-.18),tint(hue,1.124));
      }
      a=q;
    }
  }
}
function retaining(m,a,b,y,t) {
  const dx=b[0]-a[0],dz=b[1]-a[1],length=hypot(dx,dz);
  m.frame((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(dz,dx),()=>{
    rubble(m,0,0,length,y,t,round((t-y)/.384),0x8b8373);
    m.box(0,0,length+.111,.848,t-.026,t+.124,0xdcd3c0);
    if(m.near)for(const s of pair){
      m.box(s*(length/2-.168),0,.43,.802,y,t,0x999284);
      m.box(s*(length/2-.168),0,.586,.91,t,t+.194,cream);
    }
  });
}
export function ryongmun(m) {
  // The mapped entrance hall faces north, at the end of the road.
  // The two side strips follow the recesses in the OSM pedestrian area.
  slab(m,-.583,23.069,27.414,38.46,-1.203,.06,0x948875,0xb7a998);
  pave(m,-.583,23.069,27.41,38.45,.089,9,13,0xc6bbaa);
  for(const [x,z,w,d] of [[-17.874,12.862,7.168,25.724],[-16.749,30.987,4.917,10.526],
    [16.174,6.512,6.1,13.024],[13.52,22.736,.792,19.45],[14.882,34.571,3.515,4.278]]){
    slab(m,x,z,w,d,-1.772,.06,0x8b7d6d,0xb1a797);
    pave(m,x,z,w-.006,d-.01,.087,max(1,round(w/2.89)),max(1,round(d/3)),0xc5b8a3);
  }
  at(m,-.656,0,0,()=>ryongmunFront(m));
  // Return walls disappear into the limestone, leaving the entrance open.
  retaining(m,[-21.58,.33],[-13.625,.33],-.913,3.173);
  retaining(m,[-21.58,25.587],[-21.58,.33],-.673,2.688);
  retaining(m,[12.343,.299],[19.587,.299],-.847,2.934);
  retaining(m,[19.587,.299],[19.587,12.734],-.944,2.837);
  retaining(m,[19.587,12.734],[13.989,12.734],-.653,2.482);
  retaining(m,[13.986,12.732],[13.986,32.415],-.464,1.755);
  if(m.near){
    for(const s of pair){
      const x=s<0?-17.938:15.846;
      m.box(x,3.44,2.413,.512,.53,.619,0x76634e);
      for(let i=0;i<4;i++)m.box(x,3.24+i*.135,2.446,.113,.609,.668,0x935f42);
      for(const a of pair)m.box(x+a*.804,3.44,.246,.432,.041,.536,0x96867a);
      m.rect(x,3.44,2.43,.544,.68);
    }
  }

  for(const [i,[x,z,y,w,d,h]] of [
    [-16.17,-10.46,-1.04,6.6,6.944,14.7],[18.48,-8.891,-.84,8.021,7.49,15.023],
    [23.31,-4.449,1.79,6.422,5.884,12.13],[8.84,-13.91,2.087,8.163,5.61,10.521],
    [-2.417,-15.23,1.24,8.886,7.136,11.386],[-24.566,-7.14,-.449,6.76,7.88,9.408],
    [25.628,4.399,1.42,4.637,7.12,7.24],[-27.114,10.267,-1.87,4.041,4.866,4.229]
  ].entries()){
    outcrop(m,x,z,[[y-5,0,0,w*1.053,d],[y+2,0,0,w,d],[y+h*.619,.37,-.814,w*.863,d*.763],
      [y+h*.962,.526,-1.018,w*.58,d*.654],[y+h,.43,-1.31,w*.467,d*.324]],
      i+.18,i%2?0x817d6b:0x988a73,12,1);
    tree(m,x,z-1.486,y+h-.29,8.77+2.86*wave(i),i+8,true,.472*wave(i+1),true);
    if(m.near)bush(m,x-1.27,z-1.181,y+h-.67,2.412,i);
  }
  grove(m,[
    [-34,8,-2,13.6,6],[-29,23,-2.843,9.8,5],[-28,33,-3.216,11.37,6],[-23,42,-3.11,14.924,6],
    [-32,-14,3.768,13.97,5],[-27,-25,7.53,15.231,6],[-16,-26,9.123,16.422,6],
    [-3,-28,11.394,17.991,7],[11,-31,12.182,16.67,7],[21,-26,12.281,18.91,6],
    [30,-22,11.39,17.62,6],[36,-9,8.372,14.341,5],[32,5,3.043,15.328,5],
    [28,16,1.184,14.38,6],[23,24,.21,12.884,5],[22.994,36,-.21,11.173,5],[18,45,-.19,9.83,4]
  ],true);
  if(!m.near)return;
  for(const [i,[x,z,y,r]] of [
    [-23.78,6,.013,1.793],[-23.46,12,-.122,1.654],[-21.228,29,-.249,1.526],
    [16.68,18,.122,2.071],[18.711,24,.125,2.86],[21.724,17,.13,2.148],
    [21.3,37.69,.13,2.711],[16.445,40.228,-.13,1.681],[-19,40,-.46,1.842]
  ].entries())bush(m,x,z,y,r,i+2);
}

// Anguksa. The main hall has a continuous lower skirt roof and a smaller
// upper hall with a second set of brackets. The two end bays are narrower
// and the middle three pairs of doors are framed by green folding leaves.
function column(m,x,z,y,t,r,freestanding=false) {
  if(freestanding)m.rect(x,z,r*2.17,r*2.17,t);
  if(!m.near)return m.box(x,z,r*2,r*2,y,t,umber);
  m.ring(x,z,r*1.272,r*1.272,y-.033,r*1.243,r*1.243,y+.173,granite,8);
  const h=y+(t-y)*.271;
  m.ring(x,z,r,r,y+.165,r*1.063,r*1.063,h,0x923828,10,null);
  m.ring(x,z,r*1.063,r*1.063,h,r*.928,r*.928,t,umber,10,null);
  m.ring(x,z,r,r,t-.286,r,r,t-.135,jade,10,null);
  m.ring(x,z,r,r,t-.136,r,r,t,0xa34830,10,null);
}
function shutters(m,x,z,w,y,t,side) {
  const a=side?.1:.49,dark=0x5a2b24,mid=(w-2*a)/2;
  m.box(x,z,w,.173,y,t,0x2b3026);
  if(!m.near)return;
  for(const s of pair){
    const u=x+mid*.5*s;
    panel(m,u,z+.109,mid-.022,y+.102,t-.072,shutter);
    m.box(x+s*(w*.5+.037),z+.139,.13,.186,y-.052,t+.099,0xa64633);
    m.box(u+mid*.48*s,z+.129,.063,.103,y+.045,t-.023,dark);
    m.box(u-mid*.479*s,z+.128,.052,.098,y+.045,t-.053,dark);
    m.box(u,z+.133,mid-.067,.097,y+.478,y+.562,0x32594a);
    if(!side){
      const b=x+s*(w*.5-a*.5);
      m.box(b,z+.092,a-.026,.102,y+.076,t-.082,0x71936c);
      m.box(b,z+.156,a-.139,.043,y+.18,t-.192,0x53795f);
      m.box(b,z+.192,a-.186,.028,y+.226,t-.238,0x779669);
    }
    const u0=x+.158*s,v=y+1.386;
    boss(m,u0,v,z+.151,.089,.131,.051,0x876340,8);
    const p=k=>[u0+.076*cos(TAU*k/8),v-.108+.087*sin(TAU*k/8),z+.226-.027*sin(TAU*k/8)];
    for(let k=0;k<8;k++)m.beam(p(k),p(k+1),.031,0xa7804e,4);
  }
  for(const v of [y+.014,t-.011])m.box(x,z+.16,w+.116,.102,v-.063,v+.065,0x8a3727);
}
// The post-restoration close view shows painted bird carvings projecting
// from the eaves. Individual tapered feathers meet at the corbel nose.
function wingBracket(m,x,y,z) {
  const red=0xb74b40,teal=0x286253,buff=0xe5c9a2;
  const p=(a,b,c)=>[x+a,y+b,z+c];
  m.beam(p(0,-.179,-.577),p(0,.096,.078),.18,teal,5);
  m.beam(p(0,.079,.064),p(0,.287,.226),.117,red,5);
  boss(m,x,y+.313,z+.23,.114,.114,.123,buff,7);
  m.tri(p(-.082,.296,.321),p(.079,.296,.321),p(.008,.214,.531),0xbd812a);
  m.tri(p(0,.369,.323),p(.079,.296,.321),p(.008,.214,.531),0xe7ad46);
  for(const s of pair){
    boss(m,x+.057*s,y+.341,z+.319,.034,.03,.027,0x202127,5);
    const head=p(s*.078,.365,.226);
    m.beam(head,p(s*.128,.476,.118),.055,red,3);
    for(let j=0;j<5;j++){
      const w=.077+j*.058,top=.239+.055*j;
      const a=p(s*.072,w-.132,-.279+j*.077),b=p(s*.127,w-.065,-.168+j*.066);
      const u=p(s*(.396+.013*j),top-.028,-.285+j*.086);
      const v=shift(u,s*.015,.059,.047),end=shift(v,s*.092,.117,-.053);
      m.face(a,u,v,b,j%2?red:teal);
      m.tri(u,end,v,j%2?buff:0xd97961);
      m.face(shift(a,0,.024,.031),shift(u,-.027*s,.018,.039),
        shift(v,0,-.013,.026),shift(b,0,-.015,.026),j%2?0xe3ac8d:0x5b9476);
    }
  }
}

function angukHall(m) {
  const w=20.09,d=11.567,y=.092,head=3.851,eave=6.019;
  const posts=[-w/2,-6.52,-2.182,2.182,6.52,w/2];
  m.box(0,0,w-.192,d-.183,y,head+.136,0xd2c4ad);
  m.rect(0,0,w+.208,d+.22,12.413);
  for(const a of axes)at(m,0,0,a,()=>{
    const z=d/2;
    for(const x of posts)column(m,x,z,y,head,.237);
    for(let i=1;i<posts.length;i++){
      const x=(posts[i]+posts[i-1])*.5,b=posts[i]-posts[i-1];
      const side=i===1||i===5;
      m.box(x,z,b-.33,.341,y,y+.424,0x783428);
      if(!a||i===3)shutters(m,x,z+.044,b-(side?1.021:.764),y+.412,y+3.039,side);
      if(m.near){
        panel(m,x,z+.173,b-.37,y+3.146,head,rosette,0xd8cfbd);
        m.box(x,z+.136,b-.281,.197,y+3.025,y+3.143,umber);
      }
    }
    brackets(m,w,z,5,head,eave-.764,a===0);
    if(m.near&&a===0){
      for(const s of pair){
        m.box(0,z+.744+s*.312,4.13,.51,y+.049,y+.129,0xa8523e);
      }
      m.box(0,z+.443,2.134,.191,3.109,3.834,0x7c4f38);
      panel(m,0,z+.562,2.047,3.163,3.788,glyph);
    }
  });
  for(const a of [-90,90])at(m,0,0,a,()=>{
    const z=w/2;
    for(let j=-1;j<=1;j++)column(m,j*d/4,z,y,head,.219);
    m.box(0,z+.014,d-.385,.179,y+.221,y+.353,umber);
    m.box(0,z+.022,d-.362,.177,y+2.981,y+3.178,jade);
    brackets(m,d,z,4,head,eave-.631,false);
  });
  m.box(0,0,22.106,13.368,5.181,6.023,0x30574e);
  roof(m,26.074,17.508,eave,4.051,{fine:true,color:0x5c6163});
  const W=15.84,D=7.797,top=9.48;
  m.box(0,0,W-.184,D-.191,6.566,top-.296,0x3a5551);
  for(const a of faces)at(m,0,0,a,()=>{
    const z=a%180?W*.5:D*.5,l=a%180?D:W,n=a%180?3:5;
    for(let j=0;j<n;j++){
      const x=((j+.5)/n-.5)*l;
      if(m.near)panel(m,x,z+.034,l/n-.056,7.312,8.642,rosette,0xdfdfb9);
      if(a===0){
        m.box(x,z+.092,l/n*.493,.125,7.728,8.393,0x8f927d);
        if(m.near)for(let i=0;i<5;i++)m.box(x,z+.19,l/n*.494,.063,7.762+i*.132,7.802+i*.132,0x484e4e);
      }
    }
    for(let j=0;j<=n;j++)m.box((j/n-.5)*l,z,.259,.322,7.146,8.577,0x883528);
    brackets(m,l,z,n,8.408,top-.385,false);
  });
  roof(m,20.388,12.393,top,3.496,{fine:true,color:0x6e6e6b});
  if(!m.near)return;
  // Crowded red and ivory corbel noses follow the projecting front eave.
  for(let i=0;i<21;i++){
    const x=(i-10)*1.0046;
    for(let j=0;j<4;j++){
      const z=6.426+.299*j,y=4.106+.311*j;
      m.beam([x,y,z],[x,y+.344,z+.529],.125,j%2?0x72946b:0xa34037);
      m.box(x,z+.48,.262,.122,y+.234,y+.292,0xe9c29c);
    }
  }
  for(const s of pair)for(const i of [2,5,8])wingBracket(m,s*i*1.0046,4.614,7.106);
  for(const a of axes)at(m,0,0,a,()=>{
    for(let j=0;j<86;j++){
      const t=2*(j+.5)/86-1,x=t*13.037,y=eave+.891*t**4;
      boss(m,x,y-.18,8.769,.112,.103,.044,j%2?0x898378:0xb6ada1,6);
    }
  });
}

function taepyong(m,y) {
  const w=19.25,d=6.8,head=y+3.496,eave=y+4.934;
  // An open central passage runs between two raised wooden wings.
  for(const s of pair){
    const x=s*5.775;
    m.box(x,0,7.713,d-.126,y+.183,y+.41,0x653824);
    m.rect(x,0,7.72,d,head);
    m.box(x,0,7.706,d-.14,y-.071,y+.207,0x8a7560,TEX.stone,1.144,.47);
    for(const v of [s*9.528,s*2.033]){
      m.box(v,0,.18,d-.183,y+.36,head,0xddd8c2);
      m.box(v,0,.23,d-.15,y+1.723,y+1.819,0x772d27);
      column(m,v,0,y+.074,head,.174);
    }
    const f=d*.5;
    m.box(x,f-.069,7.544,.204,y+.384,y+1.442,0xece4d4);
    m.box(x,f-.047,7.582,.247,y+2.816,head,0xe3dccf);
    m.box(x,f+.033,7.543,.236,y+1.37,y+1.482,0x7f3726);
    for(const j of [1,2]){
      const u=s*3.85*j;
      for(const t of pair){
        const q=u+t*1.427;
        m.box(q,f-.077,1.017,.182,y+1.421,y+2.903,0xede6d3);
        m.box(u+t*.901,f+.082,.094,.156,y+1.427,y+2.903,umber);
        m.box(u+t*.851,f+.036,.182,.115,y+1.446,y+2.852,0x2e5144);
        if(m.near){
          m.box(u+t*1.279,f+.17,.773,.093,y+1.423,y+2.856,0x426b51);
          m.box(u+t*1.279,f+.231,.594,.034,y+1.555,y+2.735,0x34593f);
        }
      }
      m.box(u,f+.083,1.794,.148,y+2.817,y+2.921,0x6d3023);
      if(m.near)m.box(u,-f+.108,3.572,.218,y+.377,y+.489,0x955339);
    }
  }
  for(const a of axes)at(m,0,0,a,()=>{
    const z=d*.5;
    for(let i=0;i<6;i++)column(m,(i-2.5)*3.85,z,y,head,.201,true);
    m.box(0,z+.081,w+.169,.26,y+3.066,head,0x7a3926);
    brackets(m,w,z,5,head,eave-.479,false);
    if(!a){
      m.box(0,z+.42,2.475,.141,y+3.038,y+3.69,0x5f402e);
      panel(m,0,z+.509,2.386,y+3.091,y+3.632,lintel);
    }
  });
  for(const a of [-90,90])at(m,0,0,a,()=>brackets(m,d,w*.5,2,head,eave-.471,false));
  m.box(0,0,20.144,7.813,eave-.655,eave,0x4d4738);
  if(m.near)for(let j=-8;j<=8;j++){
    m.box(j*1.166,0,.159,d,eave-.847,eave-.677,0x7d432c);
    m.box(j*1.166,0,.083,d,eave-.913,eave-.843,0x446959);
  }
  roof(m,23.638,11.348,eave,3.415,{fine:true,color:0x65665f});
}
function quarters(m,y) {
  m.box(0,0,7.67,13.116,y-1.491,y+.301,0x877462,TEX.stone,1.01,.423);
  m.box(0,0,7.131,12.469,y+.3,y+3.213,0xe2dbca);
  m.rect(0,0,7.652,13.112,y+4.357);
  for(const a of axes)at(m,0,0,a,()=>{
    m.box(0,6.247,7.196,.194,y+1.119,y+1.207,0x72382a);
    m.box(0,6.254,1.584,.118,y+1.263,y+2.495,0x475a54);
    for(const s of pair)m.box(3.491*s,6.126,.191,.413,y+.296,y+3.243,umber);
  });
  at(m,0,0,90,()=>roof(m,14.726,9.591,y+3.172,2.268,{gable:true,color:0x686763}));
}

// The surviving pagoda has two plinths, eight complete storeys and a
// split jewel. Its name still counts the lost ninth tier.
function pagoda(m,y) {
  const sand=0xb8ab94,weather=0xa59783;
  function ashlar(a,b,r,s,c) {
    m.ring(0,0,r*Math.SQRT2,r*Math.SQRT2,y+a,s*Math.SQRT2,s*Math.SQRT2,y+b,c,4,null,PI/4);
  }
  ashlar(-.093,.059,1.085,1.083,weather);
  ashlar(.059,.101,1.083,.961,sand);
  ashlar(.101,.407,.961,.958,0xada493);
  ashlar(.407,.472,.958,1.025,weather);
  ashlar(.472,.626,1.025,.984,sand);
  ashlar(.626,.688,.984,.759,cream);
  ashlar(.688,1.254,.759,.738,sand);
  ashlar(1.254,1.297,.738,.887,shade);
  ashlar(1.297,1.446,.887,.924,0xb6aa9b);
  ashlar(1.446,1.507,.924,.384,0xd2c3ae);
  m.rect(0,0,2.128,2.128,y+6.23);
  if(m.near)for(const a of faces)at(m,0,0,a,()=>{
    for(const s of pair){
      m.box(s*.828,.973,.176,.052,y+.11,y+.392,weather);
      m.box(s*.648,.757,.134,.046,y+.698,y+1.25,weather);
      for(const t of pair){
        const x=.401*s;
        const p=(u,v)=>[x+t*u,y+v,.982];
        const c=[p(.006,.11),p(.015,.216),p(.068,.249),p(.108,.21),p(.082,.174),p(.06,.207)];
        for(let j=1;j<c.length;j++)m.beam(c[j-1],c[j],.026,0x8c7e6d,3);
      }
    }
    for(let j=0;j<8;j++){
      const x=(j-3.5)*.235;
      const q=(u,v)=>[x+.223*u,y+.577+.079*v,1.051];
      m.face(q(-.51,.22),q(0,-.941),q(.509,.212),q(0,.889),0xd3c6b5);
      const p=(u,v)=>[x+.215*u,y+1.382+.068*v,.934];
      m.face(p(-.476,-.24),p(0,-1.183),p(.447,-.25),p(0,.918),0xc4b8a3);
    }
  });
  const floors=[1.507,2.359,2.982,3.542,4.109,4.599,5.094,5.544,6.022];
  const corners=[.736,.616,.578,.554,.483,.424,.376,.336];
  for(let i=0;i<8;i++){
    const a=floors[i],b=floors[i+1],h=b-a,r=corners[i],w=r*.514,t=a+h*(i===0?.566:.449);
    ashlar(a,t,w,w*.98,i%3?weather:0xaf9e86);
    if(!i){
      m.box(0,w+.012,.179,.033,y+a+.231,y+t-.018,0x453525);
      if(m.near)m.box(0,w+.031,.138,.027,y+a+.276,y+t-.03,0x221e1a);
    }
    const n=i===7?2:3;
    let p=w*.98;
    for(let j=0;j<n;j++){
      const q=w+(r*.86-w)*(j+1)/n,step=(b-t)*.344/n;
      ashlar(t+j*step,t+(j+1)*step,p,q,j%2?0x988976:0xa99d8a);
      p=q;
    }
    const side=m.near?6:2;
    for(const dir of faces)at(m,0,0,dir,()=>{
      const point=(i,d,v,curl)=>{
        const s=i*2/side-1;
        return [s*d,y+t+(b-t)*v+curl*s**4,d];
      };
      const strips=[[p,.344,0],[r,.406,.052],[r,.637,.063],[r*.827,.687,.022],
        [w*.883,1,0]];
      for(let j=0;j<side;j++)for(let k=1;k<strips.length;k++){
        const l=strips[k-1],u=strips[k];
        m.face(point(j,...l),point(j+1,...l),point(j+1,...u),point(j,...u),
          k===1?0x807565:k===2?sand:0xc7b9a5,arch,stone);
      }
      if(m.near&&i<3){
        const v=y+t+(b-t)*.51+.046;
        for(const s of pair)boss(m,s*r*.879,v,r+.018,.04,.041,.036,0x514336,5);
      }
    });
  }
  m.ring(0,0,.097,.097,y+6.023,.116,.113,y+6.138,weather,10,null);
  m.ring(0,0,.116,.113,y+6.138,.041,.035,y+6.228,sand,10);
  if(!m.near)return;
  m.beam([-.057,y+6.101,.11],[.027,y+6.211,.05],.023,0x645e4f,3);
  // The red lettering on the short stone identifies the pagoda.
  const x=-1.375,z=1.275;
  m.box(x,z,.33,.356,y-.073,y+.073,0x847669);
  m.box(x,z,.236,.261,y+.047,y+1.08,0xdcd5c9);
  m.rect(x,z,.34,.37,y+1.093);
  for(let j=0;j<6;j++){
    const u=65+16*(j%3),v=j<3?216.5:233;
    panel(m,x,z+.149,.137,y+.86-j*.131,y+.981-j*.131,patch(u,v,14,15));
  }
}
function stele(m,y) {
  m.box(0,0,1.251,.598,y-.066,y+.12,0x877c6c);
  m.box(0,0,1.034,.37,y+.087,y+1.779,0xc9b89e);
  m.rect(0,0,1.237,.612,y+1.986);
  for(const a of axes)at(m,0,0,a,()=>{
    const p=i=>[.517*cos(PI*i/12),y+1.779+.207*sin(PI*i/12),.185];
    for(let j=0;j<12;j++){
      m.tri([0,y+1.773,.185],p(j),p(j+1),0xc3b399);
      if(!a)m.face(p(j),p(j+1),shift(p(j+1),0,0,-.37),shift(p(j),0,0,-.37),0xb3a697);
    }
  });
  if(m.near)for(let i=0;i<7;i++)for(let j=0;j<15;j++){
    const x=(i-3)*.108,h=y+1.714-j*.093;
    m.tri([x-.033,h,.206],[x+.021,h-.063,.206],[x+.013,h,.206],tint(0x91836e,1+.149*wave(i*7+j)));
  }
}

// Ancient ginkgo. The documented diameters are circumferences divided by
// pi. Three old scaffold limbs remain visible between the younger shoots.
function ginkgo(m,y) {
  const profile=[[-.793,0,0,1.732],[0,0,0,10/TAU],[1.29,.084,.037,9/TAU],
    [4.734,.346,.268,1.126],[8.436,.323,.728,.906],[12.131,.744,1.13,.669],
    [16.839,.48,1.472,.462],[21.213,-.32,1.664,.247],[24.961,.208,1.847,.12]];
  for(let j=1;j<profile.length;j++){
    const [u,x,z,a]=profile[j-1],[v,p,q,b]=profile[j];
    const n=m.near?17:7;
    const edge=(x,z,h,r,i)=>{
      const t=i*TAU/n,f=r*(1+(i%2?.082:-.053));
      return [x+f*cos(t),y+h,z+f*sin(t)];
    };
    for(let i=0;i<n;i++){
      m.face(edge(x,z,u,a,i+1),edge(x,z,u,a,i),edge(p,q,v,b,i),edge(p,q,v,b,i+1),
        i%3?0x645042:0x544437,arch,stone);
    }
  }
  m.block(range(12).map(i=>[1.517*cos(i*TAU/12),1.49*sin(i*TAU/12)]),y+6.24);
  m.block(range(12).map(i=>[2.437*cos(i*TAU/12),2.459*sin(i*TAU/12)]),y+.714);
  if(m.near)for(let i=0;i<12;i++){
    const t=i*TAU/12,l=2.263+.421*wave(i);
    const p=[l*cos(t),y-.213,l*sin(t)],a=[.108+cos(t),y+.863+wave(i+2)*.447,sin(t)];
    m.beam(a,p,.534+.104*wave(i+3),0x5e4e3e,5);
  }
  const lime=[0x92a445,0x75893c,0x67833b,0x839b43,0x54713d];
  for(let i=0;i<14;i++){
    const j=i<3?3:i<8?4:i<11?5:6;
    const [h,x,z]=profile[j],a=2.42*i+.236,b=[x,y+h,z],l=i<3?5.87:5.31;
    const k=[x+cos(a)*l*.45,y+h+2.698,z+sin(a)*l*.46];
    const t=[x+cos(a)*l,y+h+(i<3?10.32:4.637)+wave(i+4),z+sin(a)*l];
    const w=i<3?1.042:.571;
    m.beam(b,k,w,0x574035,m.near?6:3);
    m.beam(k,t,w*.567,bark,m.near?5:3);
    for(let r=0;r<(m.near?6:1);r++){
      const src=mix(k,t,(6-r)/6),angle=i+r*2.086;
      const u=src[0]+1.184*cos(angle),v=src[2]+1.184*sin(angle);
      const top=src[1]+(r%3===1?-1.879:1.817)+.539*wave(2*i+3*r);
      const size=m.near?2.194+.393*wave(i+r):3.984;
      if(m.near)m.beam(src,[u,top,v],.212,bark,4);
      leaves(m,u,v,top,size,.978*size,min(1.196*size,y+27-top),lime[(i+r)%5],i*7+r,true);
      if(m.near&&r%2)leaves(m,u+size*.48,v+size*.539,top-.8,size*.892,.789*size,
        size*.77,lime[(i+1)%5],i-r);
    }
  }
  leaves(m,.223,1.731,y+24.22,3.125,3.337,2.78,0x7c943a,6,true);
  if(m.near)for(let i=0;i<11;i++){
    const a=i*2.143;
    const p=[.635+3.651*cos(a),y+5.347+.897*wave(i),1.183+3.174*sin(a)];
    m.beam([.271,y+5.557,.499],p,.33,bark,5);
    leaves(m,p[0],p[2],p[1],1.926,1.915,2.231,lime[i%5],i*3.911,true);
  }
}

function angukGrounds(m) {
  const top=.092,court=-1.757,walk=-2.877,lawn=-4.113;
  slab(m,0,0,26.34,17,-2.538,top,0x978874,0xb4a488);
  slab(m,0,17.613,31.116,18.226,-3.923,court,0x9c8b6e,0xc4aa80);
  slab(m,0,30.768,27.552,8.084,-4.866,court,0xa99e8b,0xb3a083);
  steps(m,0,8.5,3.241,court,top,10,.412,0xb8ac96);
  steps(m,0,34.81,3.26,walk,court,6,.443,0xbdb198);
  slab(m,0,40.839,4.484,6.742,-4.491,walk,0x928369,0xc5ad85);
  steps(m,0,44.21,3.447,lawn,walk,7,.448,0xc6b99d,true);
  slab(m,0,55.448,21.936,16.204,-6.868,lawn,0x88795f,0x89954d);
  slab(m,-.021,53.415,6.444,7.227,lawn-.19,lawn+.055,0x928974,0x939450);
  steps(m,0,63.55,3.618,-6.084,lawn,11,.472,0xbcb198,true);
  slab(m,0,71.873,4.133,6.262,-7.732,-6.084,0x957858,0xb09a72);
  steps(m,0,75.004,3.715,-7.076,-6.084,6,.446,0xb4a791);
  slab(m,0,80.331,4.148,5.302,-8.821,-7.076,0x947f68,0xab967b);
  if(!m.near)return;
  for(const s of pair){
    const X=s*3.993;
    m.box(X,55.452,1.493,16.17,lawn+.002,lawn+.033,0xb7a486);
    m.box(X,55.456,1.422,16.142,lawn+.046,lawn+.079,0xcfb896);
    for(const v of pair)m.box(X+v*.791,55.45,.126,16.137,lawn-.014,lawn+.121,cream);
    for(const v of pair){
      const z=53.414+v*3.562;
      m.box(s*3.173,z,.156,7.139,lawn+.041,lawn+.178,0xbab4a4);
      if(s<0)m.box(0,z,6.202,.161,lawn+.04,lawn+.176,0xb1ab98);
    }
    for(const z of [48.582,59.031]){
      m.box(s*1.615,z,3.221,2.189,lawn-.01,lawn+.055,0xcab48d);
    }
    m.box(s*.949,61.82,1.892,3.638,lawn-.02,lawn+.067,0xc6ae88);
    for(let j=0;j<5;j++){
      const z=37.95+j*1.357;
      m.box(2.21*s,z,.14,1.335,walk-.04,walk+.099,cream);
    }
    // Planted ledges rise on both sides of the flight to the main hall.
    const x=7.358*s,w=11.213;
    m.box(x,9.966,w,2.932,court-.23,court+.562,0x827359,TEX.stone,1.29,.49,0x899143);
    m.rect(x,9.763,w+.08,3.62,court+2.512);
    for(let j=0;j<11;j++){
      const a=s*(2.46+.936*j),c=3*j+(s===1?0:1);
      boulder(m,a,11.489,court-.228,.656,.486,.64,c,0xa79c89);
      bush(m,a,10.498,court+.497,.829+.196*wave(j+2),c);
      if(j%2)bush(m,a,9.123,court+.461,1.514,c+2);
      if(j%3===1)bush(m,a,8.269,top-.12,.63,c+3);
    }
    for(let j=0;j<5;j++){
      const a=3.832+.479*j;
      bush(m,a*s,39.471+j*.844,-4.252,1.144+.132*wave(2*j),6*j+2);
    }
    for(let j=0;j<9;j++)bush(m,(11.379-.328*j)*s,34.861,-3.735,1.428,j+4);
  }
  for(let j=0;j<7;j++){
    const s=j%2?1:-1;
    const x=2.353*s,z=39.384+.59*j;
    boulder(m,x,z,walk-.728,.383,.598,.659,j+5,0x928565);
  }
  for(let j=0;j<14;j++){
    const z=8.5+j*.33;
    for(const s of pair){
      boulder(m,s*1.873,z,max(court,top-j*.149)-(j>=10?.602:.477),.334,.429,.496,j,0xb09f84);
    }
  }
  for(let i=0;i<188;i++){
    const x=10.8*wave(i+31),z=55+7.89*wave(i*2);
    if(abs(x)<4.91&&abs(z-53.4)<5.12||abs(abs(x)-3.99)<.91||abs(x)<2.147)continue;
    for(let j=0;j<5;j++){
      const h=lawn+.162+.074*wave(2*j+i);
      m.tri([x-.071,lawn-.022,z],[x+.062,lawn-.035,z+.063],[x+.172*cos(j*1.57),h,z+.215*sin(j*2.314)],0x75853e);
    }
  }
}
export function anguk(m) {
  angukGrounds(m);
  angukHall(m);
  at(m,0,30.721,0,()=>taepyong(m,-1.757));
  at(m,-20.67,22.89,1.493,()=>quarters(m,-1.841));
  at(m,19.781,8.621,-3.41,()=>quarters(m,-1.783));
  at(m,0,53.414,0,()=>pagoda(m,-4.058));
  at(m,-8.32,50.822,1.279,()=>stele(m,-4.113));
  at(m,-6.812,59.77,0,()=>ginkgo(m,-4.113));
  grove(m,[
    [-22.61,-7,-1.257,13.471,4],[-15.92,-17,-.654,12.245,4],[-4.955,-18,-.2,10.248,4],
    [8.31,-17,-.7,13.839,4],[19.03,-14,-.81,14.931,4],[27.978,-4,-1.264,10.844,3],
    [-30,17,-2.121,9.571,3],[29.821,25,-2.127,9.76,3],[-17.769,40,-4.43,8.61,3],
    [15.377,43.02,-4.328,9.16,3],[21.442,59.472,-4.941,15.57,4],
    [-18.519,63.611,-5.163,13.145,4],[-11.74,72.494,-6.49,12.84,3],[10.837,74.137,-6.551,9.831,4]
  ]);
  if(!m.near)return;
  for(const [x,z,y,h] of [[-9.643,51.472,-4.113,.96],[2.688,38.895,-3.737,1.372]]){
    m.box(x,z,.397,.358,y-.616,y+.108,0xb1a593);
    m.box(x,z,.271,.214,y+.081,y+h,0xd7cfbc);
    m.box(x,z,.293,.252,y+h-.077,y+h+.023,0xc8b8a3);
    m.rect(x,z,.396,.371,y+h);
    for(let j=0;j<6;j++)m.box(x,z+.123,.057,.037,y+h-.201-j*.101,y+h-.146-j*.101,0x9b9078);
  }
  tree(m,-10.761,38.72,-3.851,8.411,4,false,.857);
  tree(m,13.75,54.64,-4.526,7.14,17,false,-.97);
  for(const s of pair)for(let j=0;j<4;j++)bush(m,s*(14.692+wave(j+s)),41.11+j*2.823,-4.428,1.917,j+5);
}

// Ullim. A narrow vertical drop feeds a tilted shelf. Most of the water
// passes behind a dark projecting nose before fanning out to the right.
// The crest and toe follow the ends of the mapped waterfall centreline.
const wetRock=0x504b43, limestone=0x958a7b, ivory=0xe7f6f5;
const jetRegion=[arch,172,67,79,64], jet=patch(...jetRegion.slice(1));

// Layer joints are shared between neighbouring facets. Split off an
// occasional plate, leaving a narrow shaded gap underneath its bright lip.
function fault(m,a,b,c,d,hue,key,dx,dz) {
  m.face(a,b,c,d,tint(hue,.945+.125*wave(key)),arch,wall(key));
  if(!m.near)return;
  const seed=wave(key+4.123);
  if(seed<-.16)return;
  const u=.368+.209*wave(key-.67);
  const v=max(u+.198,.723+.175*wave(key+1.39));
  const p=mix(a,d,u),q=mix(b,c,u+.063*wave(key));
  const s=mix(a,d,v),r=mix(b,c,v);
  const depth=.282+.336*seed;
  const f=shift(p,dx*depth,-.086,dz*depth);
  const e=shift(q,dx*depth,.121,dz*depth);
  const t=shift(s,dx*depth*.72,.125,dz*depth*.72);
  const g=shift(r,dx*depth*.88,-.063,dz*depth*.88);
  m.face(f,e,g,t,tint(hue,.94+.113*wave(key+15)),arch,wall(key+5));
  m.face(p,q,e,f,tint(hue,.524));
  m.face(t,g,r,s,tint(hue,1.186));
  m.face(p,f,t,s,tint(hue,.701));
  m.face(e,q,r,g,tint(hue,.77));
  if(seed>.954){
    const pt=mix(t,g,.39);
    bush(m,pt[0],pt[2],pt[1]-.166,.632+1.024*seed,key,spruce);
  }
}
function throat(m) {
  // Cross-sections of the damp face. The bare central stone has a steeper
  // left shoulder than the bed behind the principal fall.
  const rows=[[-4.7,24.14],[.7,23.71],[8.8,23.04],[17.38,22.619],
    [27.62,21.273],[37.18,19.137],[45.66,15.186],[49.95,13.673],
    [54.68,11.723],[58.23,10.282],[61.96,8.423],[65.54,6.517],[71.161,3.642],[74.85,.39]];
  const columns=[-22.6,-18,-14.21,-11.06,-9.08,-6.21,-3.07,-.14,2.41,4.6,
    7.09,10.45,13.23,16.417,19.31,22.29,26.42,30.39];
  function point(j,i){
    const [y,z]=rows[j],x=columns[i],k=11*i+7*j;
    const edge=j===rows.length-1;
    const ridge=max(0,min(1,1-abs((x+3.05)/10.232)))*
      min(1,max(0,(57.026-.597*x-y)/3.806))*min(1,max(.33,y/26));
    const slope=min(1,max(0,abs(x)-7)/9);
    return [x+.427*wave(k+5.42),y+(edge?.116:.676)*wave(k+1.37),
      z+ridge*5.84-5.97*slope+(edge?.18:.431)*wave(k+4.23)+.459*wave(i)];
  }
  const xs=columns.map((_,i)=>i).filter(i=>m.near||i%2===0||i===columns.length-1);
  const ys=rows.map((_,j)=>j).filter(j=>m.near||j%2===0||j===rows.length-1);
  for(let a=1;a<xs.length;a++){
    const i=xs[a],l=xs[a-1];
    for(let b=1;b<ys.length;b++){
      const j=ys[b],r=ys[b-1],k=31*i+17*j;
      const dry=columns[i]>19||columns[i]<-14.8;
      const hue=dry?0x807565:(i%4?wetRock:0x69594c);
      fault(m,point(r,l),point(r,i),point(j,i),point(j,l),hue,k,0,1);
    }
    const p=point(rows.length-1,l),q=point(rows.length-1,i);
    m.face(p,q,shift(q,0,-4,-9.61),shift(p,0,-4,-9.61),0x756e59,arch,wall(i+37));
  }
  m.block([[-17.61,-1],[22.617,-1],[25.93,18.955],[17.13,23.857],
    [2.313,24.531],[-11.916,24.672],[-17.614,20.53]],75.39);

  // A dark diagonal lip splits the upper white jet. Its downstream side
  // is wet enough to pick up the reflections of the smaller trickles.
  const lip=[[-16,63.48,13.26],[-13.6,61.165,13.85],[-10.24,60.03,14.69],
    [-6.231,58.48,14.72],[-4.118,57.81,15.1],[-1.377,56.77,15.416],
    [.781,54.88,15.269],[2.756,52.64,15.526],[4.18,49.616,15.523],[5.743,46.87,16.02]];
  const p=(j,i)=>{
    const [x,y,z]=lip[j],h=i/5;
    return [x+2.84*h+.38*h*wave(j+i),y-32*h+.674*h*wave(i+7*j),
      z+8.672*h+.518*wave(j+3*i+31)];
  };
  for(let j=1;j<lip.length;j++){
    for(let i=1;i<=5;i++){
      const c=j%3===0?0x45392f:0x5c4936;
      fault(m,p(j-1,i),p(j,i),p(j,i-1),p(j-1,i-1),c,j+13*i,0,1);
    }
    const u=p(j-1,0),v=p(j,0);
    m.face(u,v,shift(v,-.462,-2.621,-6.412),shift(u,-.462,-2.621,-6.412),0x625243,arch,wall(j));
    if(m.near)for(let i=0;i<3;i++){
      const pt=mix(u,v,(i+.3)/3);
      boulder(m,pt[0],pt[2]-.34,pt[1]-.422,.849,.905,.626,i+4*j,wetRock);
    }
  }
}

// Stations run from the head of the cleft towards the lower trail.
// Each gives base X/Z, crest X/Z and elevation above the plunge pool.
const westBank=[
  [-5.91,-26,-20,-33,97],[-5.28,-9,-17.37,-19,96.38],[-4.93,2,-11.98,-8.41,94.9],
  [-13.1,7.34,-16.62,-.16,102],[-17.4,15.14,-24.592,7.2,114],
  [-17.6,23.573,-32.73,12.98,119.67],[-16.117,30.91,-28.87,25.61,105.4],
  [-23.275,36.41,-33.76,28.86,91.226],[-24.52,45.378,-33.15,41.01,87.66],
  [-22.719,52.413,-39.29,49.11,67.12],[-26.112,59.767,-38.29,61.283,64.38],
  [-26.478,72.175,-40.477,68.246,57.388],[-31.43,77.153,-38.472,79.11,38.114],
  [-27.714,91.323,-38.097,94.14,28.183],[-29.68,101.09,-42.31,105.62,20.635]
];
const eastBank=[
  [6.62,-27,18.6,-33,90.19],[5.73,-13,15.632,-17.392,96.721],[3.22,-2.53,10.18,-9.42,95.32],
  [4.291,4.52,12.353,-1.75,102.56],[14.422,8.123,23.404,1.291,119.78],
  [23.016,13.613,33.773,6.817,116.43],[26.729,17.035,37.557,16.982,122.627],
  [27.025,23.651,34.217,24.04,108.521],[32.726,31.634,42.291,30.457,98.311],
  [30.48,37.063,41.712,39.421,88.733],[35.238,45.41,46.773,45.41,79.423],
  [34.327,54.614,44.832,51.722,72.558],[33.243,62.327,43.251,59.477,58.321],
  [37.229,70.69,45.345,69.735,53.629],[33.832,79.208,44.77,76.608,45.416],
  [37.49,90.6,52.415,85.742,37.89],[38.23,102.58,48.643,107.433,26.381]
];
function bluff(m,side) {
  const bank=side<0?westBank:eastBank;
  const levels=m.near?13:5;
  function p(i,j){
    const [x,z,u,v,h]=bank[i],k=i*19+j*7+side;
    const t=j/levels;
    const fold=1.317*wave(k)+1.273*wave(i*2+j*.31);
    return [x+t*(u-x)+fold*side*.79,-7.66+(h+7.66)*t+1.77*wave(k+2),
      z+t*(v-z)+1.466*wave(k+3)];
  }
  const below=a=>shift(a,side*26.667,-min(a[1]+9.113,104.68),0);
  for(let i=1;i<bank.length;i++){
    const a=p(i-1,levels),b=p(i,levels),k=27*i+side;
    const col=side===1?0xbcae9b:0x605e54;
    m.face(a,b,below(b),below(a),0x5a6539,arch,wall(k));
    for(let j=1;j<=levels;j++){
      const color=tint(col,.922+.125*wave(k+j));
      const row=[p(i-1,j-1),p(i,j-1),p(i,j),p(i-1,j)];
      if(side===-1)row.splice(0,4,row[1],row[0],row[3],row[2]);
      fault(m,...row,color,k+j*2.77,-side,0);
      if(!m.near||j<2||j>=levels||i<2)continue;
      const humid=side<0||j>8||i>10;
      const seed=17*i+31*j+side*.756;
      if(wave(seed)<(humid?.529:.912))continue;
      const origin=mix(row[0],row[3],.452);
      vines(m,origin,side,2.116+.992*wave(seed+7),seed);
    }
    if(m.near||i%2===1){
      tree(m,a[0],a[2],a[1]-.379,7.121+2.276*wave(k),k,i%2===1,1.281*wave(k+9),true);
    }
    if(m.near){
      for(let j=0;j<2;j++){
        const t=mix(a,b,.18+j*.394);
        bush(m,t[0]+.149*side,t[2],t[1]-1.259,3.411+1.136*wave(k+j),k+j,i%4?spruce:olive);
      }
    }
    if(i<3)continue;
    const [x,z]=bank[i-1],[u,v,h]=bank[i];
    const ring=[[x,z],[u,v],[u+6.259*side,v],[x+6.259*side,z]];
    if(v>z+.157)m.block(side>0?ring.reverse():ring,h);
  }
  // The return at the end of the wooded gorge meets the original DEM.
  for(const j of [0,bank.length-1]){
    const s=j?1:-1,u=p(j,levels);
    const foot=shift(u,side*3,-min(u[1]+8.391,88),13*s);
    m.face(p(j,0),u,below(u),foot,0x645b51,arch,wall(j));
  }
}

function escarpment(m){
  throat(m);
  for(const s of pair)bluff(m,s);
  // Vertical joints, receding ledges and trees rooted above the river.
  // X, Z, foot, top, radii X/Z, horizontal drift away from the notch.
  const stacks=[
    [-8.927,-.447,55.32,88.78,5.35,9.42,-.816],[-13.91,-2.543,58.431,104.48,5.157,8.52,-2.16],
    [8.132,-.723,51.244,98.166,4.796,6.781,1.568],[15.994,-1.429,36.693,97.817,6.406,9.27,4.4],
    [-23.791,15.298,-6.371,72.413,8.422,10.3,-1.236],[-22.22,26.094,-3.46,57.48,7.733,9.135,-1.37],
    [-27.015,39.21,-5.726,45.783,6.297,8.48,-3.84],[-27.422,48.715,-5.311,32.535,6.721,7.422,-2.2],
    [-30.478,59.985,-6.269,23.326,6.374,8.828,-1.57],[-28.49,78.347,-6.29,17.342,7.287,9.61,-4.6],
    [14.36,9.51,15.387,48.857,8.626,9.728,2.118],[22.537,10.311,30.52,72.266,6.776,6.548,-1.7],
    [23.27,13.478,-3.411,29.248,8.053,9.372,1.622],[31.773,21.34,-5.363,37.639,9.461,8.13,2.976],
    [37.322,30.878,-3.755,67.177,6.863,9.536,3.337],[34.57,47.929,-4.556,34.319,6.184,8.752,1.761],
    [39.513,56.916,-4.271,24.276,8.54,8.415,1.832],[34.112,71.673,-4.183,18.99,6.05,7.11,1.32],
    [16.684,17.621,-5.536,11.672,4.396,6.28,-1.545],[18.725,5.53,59.578,87.61,8.037,7.92,1.087]
  ];
  for(const [i,[x,z,y,h,w,d,lean]] of stacks.entries()){
    const color=x<0?0x6b604e:(i===10||i===18?0x625545:limestone);
    const p=(t,r,dz=0)=>[y+(h-y)*t,lean*t,dz,w*r,d*r];
    outcrop(m,x,z,[p(0,1.1),p(.267,1.033),p(.536,.908,.782),p(.735,.946,-.991),
      p(.928,.758),p(1,.661)],i+72.378,color,11,y<0?1:-1);
    tree(m,x+lean,z,h+.133,5.514+2*wave(i),i+6,i%3===0,1.391*wave(i+3),true);
    if(!m.near)continue;
    for(let j=0;j<6;j++){
      const pt=[x+lean+w*.402*wave(i+j),z+d*.387*wave(i+2*j)];
      bush(m,pt[0],pt[1],h-.79,1.648+.582*wave(i+9*j),j+7*i,j%2?olive:spruce);
    }
  }
}

// A recessed pale seam below a projecting ledge carries the sloping date
// visible on the eastern face in both 2008 and 2019.
function carvedDate(m) {
  const z=19.563,c=0xb4ac9f;
  const rim=[[19.14,53.019,z],[26.309,52.147,z],[32.47,54.02,z],
    [33.933,59.566,z],[31.891,62.77,z],[22.164,62.366,z],[17.342,59.635,z]];
  const uv=wall(74.72);
  const p=([x,y])=>mix(mix(uv[0],uv[1],(x-17)/17.4),mix(uv[3],uv[2],(x-17)/17.4),(y-52)/11);
  for(let i=0;i<rim.length;i++){
    const a=rim[i],b=rim[(i+1)%rim.length],t=[25.68,57.217,z];
    const inner=([x,y])=>[x+.49+wave(x),y+(y-58)*.663+wave(y),z-9.011];
    m.tri(a,b,t,tint(c,.986+.047*wave(i)),arch,[p(a),p(b),p(t)]);
    m.face(b,a,inner(a),inner(b),0x72685d,arch,wall(i+.8));
  }
  outcrop(m,25.147,13.639,[[59.615,.14,.267,8.235,6.184],[60.88,-.138,.073,9.515,7.962],
    [62.67,.25,.121,8.674,7.841],[65.981,.167,-.663,7.917,5.727],[71.47,.605,-1.382,7.832,5.149]],
    46.37,0x9f8d7a,15);
  if(!m.near)return;
  const form=[
    [[.22,1.84],[1.534,2.384],[2.592,2.346],[2.96,2.071],[2.491,1.421],
      [.376,.16],[1.465,.349],[2.812,.573],[3.307,.414]],
    [[5.299,2.313],[4.391,1.708],[3.656,.457],[4.178,.024],[5.166,.457],[6.152,1.73],[6.048,2.211],[5.338,2.224]],
    [[8.413,2.548],[7.278,1.764],[6.558,.796],[7.244,.351],[8.127,.732],[9.409,2.066],[9.171,2.586],[8.424,2.427]],
    [[12.171,3.445],[10.936,2.539],[9.82,.755],[9.346,-.379]]
  ];
  for(const [i,line] of form.entries()){
    const points=line.map(([x,y])=>[19.608+1.015*x,55.138+.153*x+y]);
    flourish(m,points,z+.035,i?.113:.169,0x853c32);
  }
  for(let i=0;i<13;i++)boulder(m,18.766+i*1.243,19.258,61.17,
    1.12,1.921+wave(i),.865,i,tint(0xbaa890,.95+.119*wave(i)));
}

const mainDrop=[
  [0,75,0,3.126],[.044,74.123,2.934,3.113],[-.28,70.239,5.681,3.225],
  [-.327,66.244,7.294,2.936],[-.588,64.922,8.317,3.235],
  [-.29,63.614,9.447,3.663],[-.27,62.17,10.73,4.291],[-.33,61.559,11.47,5.5],
  [-.52,59.89,12.275,5.679],[.09,56.369,12.972,5.836],[.873,53.942,13.552,4.785],
  [3.493,51.179,15.383,2.784],[5.493,48.338,17.386,2.365],
  [8.627,44.321,19.934,3.662],[10.461,39.113,22.416,4.039],
  [12.348,32.836,24.639,3.778],[13.327,24.484,25.45,3.622],
  [13.478,17.243,25.785,3.753],[13.386,9.218,26.162,3.971],
  [13.129,4.473,26.392,4.342],[13.18,-.143,26.53,4.502]
];
const sideDrop=[
  [-14.28,62.319,13.663,.071],[-13.519,60.429,14.377,.267],
  [-12.722,57.777,15.58,.345],[-11.965,54.173,17.481,.458],
  [-10.166,50.428,19.129,.52],[-8.335,46.363,20.716,.688],
  [-7.078,40.29,22.506,.766],[-6.196,34.736,24.326,.794],
  [-5.727,26.729,25.721,.712],[-5.594,15.732,26.495,.653],
  [-5.344,8.443,26.811,.827],[-4.613,-.141,27.123,.694]
];

// The thin veils are separate curved meshes. Dark slots at the sides show
// the rock between the strands without requiring transparent materials.
function curtain(m,path,seed,large=false) {
  m.jet=jetRegion;
  const n=m.near?(large?14:3):(large?4:1);
  const rows=[path[0]];
  for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j];
    const count=m.near?max(1,round(abs(a[1]-b[1])/2.486)):1;
    for(let k=1;k<=count;k++){
      const p=mix(a,b,k/count);
      if(m.near&&j>1&&j<path.length-1){
        const u=k/count,key=seed+7*k+13*j;
        p[0]+=.24*wave(key)*sin(u*PI);
        p[2]+=.167*wave(key+3)*sin(u*PI);
        p[3]*=1+wave(key+1)*(large?.089:.281);
      }
      rows.push(p);
    }
  }
  const p=(j,i)=>{
    const [x,y,z,w]=rows[j],s=i*2/n-1;
    const f=seed+13*j+53*i;
    const r=j?min(1,w*.839):0;
    return [x+s*w+min(.186,w*.332)*wave(f+1)*r,
      y+(r*.244)*wave(f),z+r*(.538*(1-s*s)+.229*wave(f+5)+.233*wave(2*i))];
  };
  for(let j=1;j<rows.length;j++){
    for(let i=0;i<n;i++){
      const k=seed+i*119+j*11;
      const a=p(j,i),b=p(j,i+1),c=p(j-1,i+1),d=p(j-1,i);
      const edge=i===0||i===n-1;
      const mist=large?0xabbeca:0x9ba9ad;
      const col=tint(edge?mist:ivory,.972+.098*wave(i+seed)+.086*wave(k+7));
      m.face(a,b,c,d,col,arch,jet);
      if(!m.near||!large||wave(k)<-.55)continue;
      const f=(t,s)=>shift(mix(mix(d,c,t),mix(a,b,t),s),.023,.045,.077+t*.086);
      const l=.135+.105*wave(k),r=.57+.168*wave(k+.35),h=.798+.157*wave(k+5);
      m.face(f(l,h),f(r,h-.136),f(r+.1,.022),f(l+.081,.176),i%4?0xf6ffff:0xbac9d4);
    }
    if(m.near&&j>1){
      for(const side of pair){
        const i=side===1?n:0;
        const a=p(j-1,i),b=p(j,i);
        const key=j*13+side*3+seed;
        const t=.519+.438*wave(key),w=(large?.622:.301)*(.88+.371*wave(key+8));
        const u=shift(mix(a,b,t),w*side,.361*wave(key+3),.128);
        const v=shift(b,.17*side,.414,.182);
        m.tri(a,u,v,0x93a8b1);
        for(let l=0;l<(large?4:1);l++){
          const h=wave(l+key);
          const q=shift(mix(a,b,(l+.271)/(large?4:1)),w*side*h,.24*h,.242+.334*h);
          const d=.043+.021*h;
          m.tri(shift(q,-d,.15,.03),shift(q,d,.07,-.02),shift(q,.074,-.247,.081),ivory);
        }
      }
    }
    if(!m.near||!large)continue;
    // Wisps separate and rejoin around the lower part of the fan.
    for(const s of pair){
      const i=s===1?n:0;
      const a=p(j-1,i),b=p(j,i);
      const v=.288+.193*wave(j*7+seed+s);
      const t=shift(mix(a,b,.649),s*v,.03,.116);
      m.tri(a,t,b,0xbacbd0);
    }
  }
}

function spindrift(m,x,z,y,w,d,h,k,heavy=false) {
  const n=m.near?(heavy?128:47):8;
  for(let j=0;j<n;j++){
    const t=j*2.392+k,r=.55+.414*wave(j*6+k);
    const u=x+w*r*cos(t),v=z+d*r*sin(t);
    const l=h*(.958-.633*r+.154*wave(k+j*7));
    const q=.108+(heavy?.312:.157)*(1+.653*wave(j*7-k));
    const a=[u-q,y-.051,v],b=[u+q,y-.047,v+.048];
    const c=[u+.109+q*.784,y+l,v+.193],e=shift(c,-1.367*q,-l*.257,.153);
    m.face(a,b,c,e,tint(0xd6edee,.977+.145*wave(k-j)),arch,jet);
    if(!m.near)continue;
    const p=shift(c,wave(j*9+k)*.423,l*(1+.77*wave(k-j)),.221);
    const s=.055+.028*wave(k+j*3);
    m.tri(shift(p,-s,0,0),shift(p,s,-.024,.028),shift(p,.063,s*2.127,.078),ivory);
  }
}

function spill(m) {
  // The upstream channel follows the final turns of the mapped stream.
  const reach=[[8.99,78.392,-38.74,3.235],[1.18,77.237,-31.82,3.691],
    [-3.71,75.987,-23.614,3.863],[-3.08,75.713,-21.9,3.569],
    [-.71,75.473,-12.68,3.156],[-.12,75.194,-5.14,2.936],[0,75,0,3.126]];
  for(let i=1;i<reach.length;i++){
    const edge=(j,t,d)=>{const [x,y,z,w]=reach[j];return [x+t*w,y+d,z];};
    const uv=[stream[1],stream[2],stream[3],stream[0]];
    for(const s of pair){
      const a=edge(i,s,0),b=edge(i-1,s,0);
      m.face(a,b,up(b,-5),up(a,-5),0x4e756f,arch,wall(23+i));
    }
    m.face(edge(i,-1,0),edge(i,1,0),edge(i-1,1,0),edge(i-1,-1,0),0xa4d3d4,arch,uv);
  }
  for(const s of pair)for(let j=1;j<=5;j++){
    if(j%2&&!m.near)continue;
    const [x,y,z,w]=reach[j];
    const u=x+s*(w+1.567);
    outcrop(m,u,z,[[y-7.667,0,0,3.326,6.47],[y-.591,0,0,2.358,5.48],
      [y+1.695,.778*s,.117,1.916,3.653]],j+s*18,0x726654,7);
    tree(m,u+s*.779,z,y+1.389,7.649+wave(j+s),12*j+s,j%2===0,.314*s,true);
  }
  curtain(m,mainDrop,117,true);
  curtain(m,sideDrop,3.771);
  const veil=(dx,dz,h,s,k,u)=>{
    const path=sideDrop.slice(h).map(([x,y,z,w],i)=>{
      const t=i/(sideDrop.length-1-h);
      return [x+dx+(u-dx)*t+.387*wave(k+i),y,z+dz+.382*wave(29*i+k),w*s];
    });
    curtain(m,path,k);
  };
  veil(-2.11,-.61,1,.624,13,-4.16);
  veil(.971,.19,2,.537,17,2.157);
  if(m.near){
    veil(-1.29,-.227,2,.44,19,-2.21);
    veil(.29,-.966,1,.28,21,4.147);
    veil(2.14,.646,2,.32,41,3.25);
    for(const [i,dx] of [[13,-3.358],[12,-1.857],[15,3.781],[9,2.837]]){
      const line=mainDrop.slice(i).map(([x,y,z,w],j)=>[x+dx*(1.12+.117*wave(j+dx))+.119*wave(6*j),
        y,z-.583+.256*wave(j-i),w*(.131+.062*wave(j+dx))]);
      curtain(m,line,59+i);
    }
    spindrift(m,-.348,9.153,63.66,4.469,1.122,1.847,17);
    spindrift(m,5.377,17.824,48.423,2.631,1.614,2.068,27);
  }
  spindrift(m,13.379,26.887,.018,7.53,2.573,1.537,32,true);
  spindrift(m,-7.685,26.918,.024,6.326,1.463,.792,54);
}

export function ullim(m) {
  escarpment(m);
  carvedDate(m);
  spill(m);
  vegetation(m);
  basin(m);
  millrace(m);
  terraces(m);
  trail(m);
}

function glint(m,x,z,y,w,c,k) {
  const a=[x-w,y,z],b=[x+.52*w,y+.022,z-.077];
  m.face(a,b,shift(b,.468*w,0,-.059),shift(a,.487*w,.024,-.081),tint(c,.962+.152*wave(k)));
}
function breaker(m,x,y,z,w,d,k) {
  const n=m.near?26:9;
  for(let i=0;i<n;i++){
    const p=(j,r)=>{
      const a=j*TAU/n;
      return [x+w*r*cos(a),y+.017*wave(k+5*j),z+d*r*sin(a)];
    };
    const r=j=>1+.176*wave(j%n+k);
    const a=p(i,r(i)),b=p(i+1,r(i+1));
    m.tri([x,y+.069,z],b,a,tint(0xe6f1eb,.92+.172*wave(i+2*k)),arch,stream);
    if(m.near){
      const c=shift(p(i,1.378),0,-.081,0),d=shift(p(i+1,1.283),0,-.081,0);
      m.face(a,b,d,c,0x9bcac7,arch,stream);
      glint(m,a[0]+.643,a[2]+.739,y+.105,.696+.357*wave(i),ivory,k+i);
    }
  }
}
function basin(m) {
  const shore=[[-19.73,23.448],[-9.983,19.65],[3.781,20.96],[12.211,19.35],[21.46,21.85],
    [26.193,25.944],[29.233,32.163],[31.403,38.918],[31.273,47.932],
    [32.683,52.982],[29.293,57.374],[27.647,62.074],[20.36,69.45],
    [14.938,70.123],[5.948,70.171],[-4.816,69.984],[-14.124,68.376],[-18.714,62.21],
    [-15.328,53.144],[-16.615,45.578],[-15.68,39.916],[-17.118,35.362],[-17.683,28.411]];
  const n=shore.length,y=-.014;
  function p(i,t){
    const [x,z]=shore[i%n];
    return [5+(x-5)*t,y+.017*wave(i%n+t),44.425+(z-44.425)*t];
  }
  const bands=m.near?[.42,.661,.798,.899,1]:[.738,1];
  const hue=[0x3e7875,0x39716b,0x35675f,0x39594f,0x45594f];
  for(let j=0;j<bands.length;j++)for(let i=0;i<n;i++){
    const a=p(i,bands[j]),b=p(i+1,bands[j]);
    const c=tint(hue[m.near?j:j+1],.983+.083*wave((i%5)+3*j));
    if(j)m.face(p(i,bands[j-1]),p(i+1,bands[j-1]),b,a,c,arch,stream);
    else m.tri([5,y,44.425],b,a,c,arch,stream);
    if(j===bands.length-1)m.face(a,b,up(b,-1.811),up(a,-1.811),0x514e40);
  }
  // Keep the stone paths usable all around the water. The two projecting
  // terraces are cut out of this boundary, right down to the water's edge.
  m.block([[-16.79,21.16],[18,21.335],[29.781,31.568],[30.417,40.16],[-16.83,40.16]],1.457);
  m.block([[-10.237,40.16],[30.417,40.16],[31.023,51.045],[25.436,62.643],[-10.237,62.643]],1.457);
  m.block([[9.13,62.643],[25.436,62.643],[23.65,66.733],[9.13,67.92]],1.457);
  m.block([[-10.237,62.643],[-6.457,62.643],[-6.458,67.86],[-10.238,67.684]],1.457);
  breaker(m,13.328,.077,26.741,8.022,2.68,13);
  breaker(m,-6.921,.063,26.993,7.125,1.511,9);
  if(!m.near)return;
  // Elliptical broken wave fronts around the wider plunge.
  for(let j=0;j<9;j++){
    const x=j%3===1?-6.921:13.328,z=26.68,d=3.89+j*1.558;
    for(let i=1;i<=28;i++){
      const q=i*7+j*23;
      if(wave(q)<-.11)continue;
      const p=(i,r)=>{
        const a=.269+2.331*i/28;
        return [x+r*1.423*cos(a),.056+.012*wave(i+j),z+r*sin(a)];
      };
      const s=d+.141*wave(q+4);
      m.face(p(i-1,s),p(i,s),p(i-.33,s+.131),p(i-1.21,s+.118),
        tint(j<4?0x83beb2:0x649d91,1+.132*wave(q-1)));
    }
  }
  for(let i=0;i<491;i++){
    const s=71*i+6,a=2.492*i,r=.845*(1+wave(s+3))**.686*.611;
    const x=5+24*r*cos(a),z=44.56+22.937*r*sin(a);
    if(z<27.869)continue;
    const c=i%11===1?0xdce2cf:(i%4?0x579b8c:0x2e7066);
    glint(m,x,z,.025+.018*wave(i),.588+.362*wave(2*i+31),c,s);
  }
}

// The lower Jeontan follows the mapped bend under the short footbridge.
// Heights and exposed bed stones stand in for a summer water level.
function millrace(m) {
  const course=[
    [1.86,77.791,-2.145,14.123],[1.71,81.765,-2.166,14.131],
    [1.39,86.511,-2.235,12.977],[.48,88.686,-2.266,11.486],
    [.71,92.381,-2.324,7.434],[1.9,98.01,-2.481,4.775],
    [3.85,102.051,-2.74,4.293],[5.44,105.4,-2.805,4.357],
    [9.234,109.341,-2.848,3.486],[13.671,114.837,-2.873,3.397],
    [18.22,120.39,-2.917,3.983],[23.621,125.644,-3.032,3.843],
    [27.48,129.132,-3.186,3.606]
  ];
  function p(i,t,f=0){
    const [x,z,y,w]=course[i],a=course[max(0,i-1)],b=course[min(course.length-1,i+1)];
    const u=Math.atan2(a[0]-b[0],b[1]-a[1]);
    return [x+cos(u)*w*t,y+f+.048*abs(t),z+sin(u)*w*t];
  }
  const n=m.near?7:2;
  for(let i=1;i<course.length;i++){
    for(let j=0;j<n;j++){
      const s=2*j/n-1,t=2*(j+1)/n-1,c=j%2?0x749187:0x749589;
      m.face(p(i,s),p(i,t),p(i-1,t),p(i-1,s),tint(c,.936+.114*wave(13*i+j)),arch,stream);
    }
    for(const s of pair){
      const a=p(i,s),b=p(i-1,s);
      m.face(a,b,up(b,-2.196),up(a,-2.196),0x665949,arch,wall(i));
      if(!m.near)continue;
      for(let j=0;j<7;j++){
        const k=7*i+j+s;
        const [x,y,z]=mix(a,b,j/7);
        if(s===1&&z<92.7||s===-1&&z>110.4||z>121.34)continue;
        const w=.785+.375*wave(k);
        boulder(m,x+.517*s,z,y-.223,w,w*.914,w*.827,k,0x897a63);
      }
    }
    if(!m.near)continue;
    for(let j=0;j<22;j++){
      const t=wave(i+7*j),a=p(i,t),b=p(i-1,t);
      const [x,y,z]=mix(a,b,(j+.173)/22);
      glint(m,x,z,y+.05,.379+.267*wave(j+i),j%3?0xc1cebf:ivory,23*j);
    }
  }
  for(const [i,[x,z,y,w]] of [
    [-3.57,88.76,-2.367,1.862],[5.49,91.125,-2.431,1.379],
    [-1.376,94.522,-2.582,1.24],[3.461,96.263,-2.66,.915],
    [.948,100.443,-2.84,.861],[4.77,104.57,-3.229,1.122],
    [14.963,113.281,-3.414,1.138],[16.372,118.169,-3.257,.933]
  ].entries()){
    breaker(m,x,y+.216,z+.864,1.125*w,w*.769,i+6);
    boulder(m,x,z,y,w,.764*w,w*.841,i+9,0x978976,true);
  }
  // Leave the span above the stream clear for the mapped crossing.
  m.block([[-11.81,80.711],[10.566,80.715],[10.75,88.282],[6.871,97.65],
    [-2.342,97.17],[-10.834,88.678]],-.928);
  m.block([[-2.342,97.17],[6.871,97.65],[10.642,105.328],[5.728,110.131]],-.928);
}

// Irregular fitted flags. Shared corners keep the mortar lines narrow
// where the apron changes into the broad steps beside the pool.
function flags(m,x,z,w,d,y,n,k,c) {
  if(!m.near)return;
  const knot=(i,j)=>{
    const l=i>0&&i<n?.188*wave(i+j*17):0;
    const b=j>0&&j<k?.173*wave(j+13*i):0;
    return [x+w*((i+l)/n-.5),y+.024,z+d*((j+b)/k-.5)];
  };
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const a=knot(i,j+1),b=knot(i+1,j+1),f=knot(i+1,j),g=knot(i,j);
    const centre=mix(a,f,.5);
    const inset=p=>mix(p,centre,.032);
    m.face(inset(a),inset(b),inset(f),inset(g),tint(c,1+.128*wave(i+j*19)),arch,stone);
  }
}
const apron=.804,approach=-1.112,deck=-1.412;
function weir(m) {
  const piers=[[-19.41,-13.734],[-10.462,-3.397],[.262,5.07],[8.435,16.124],[18.376,19.962]];
  for(let i=0;i<piers.length;i++){
    const [a,b]=piers[i],x=(a+b)/2,w=b-a;
    m.box(x,73.33,w,9.727,-4.31,.298,0x766951,TEX.stone,1.369,.698);
    rubble(m,x,78.138,w,-2.697,.266,8,0x918672);
    if(m.near){
      m.box(x,78.427,w-.067,.63,-2.387,-1.483,0x6b6452);
      m.box(x,78.449,w,.735,-1.627,-1.393,0xc1b7a3);
    }
    if(!i)continue;
    const l=piers[i-1][1],v=(l+a)*.5,r=(a-l)*.49;
    m.box(v,76.213,a-l,.71,-3.619,.363,0x302e26);
    m.rect(v,76.489,a-l,.881,.261);
    const flow=[[v,-.223,76.614,r],[v,-.361,78.012,r*.978],
      [v,-.831,78.862,r],[v,-1.636,79.47,r*1.043],[v,-2.26,79.69,r*1.118]];
    curtain(m,flow,i);
    breaker(m,v,-2.027,80.641,r*1.352,2.217,i+16);
    if(m.near)spindrift(m,v,79.827,-2.179,r*1.417,1.14,.814,23*i);
  }
}
function terraces(m) {
  // The summer photographs show a stone weir with multiple gaps under
  // the plaza, a shallow landing beside the water and a higher west walk.
  weir(m);
  slab(m,.276,73.304,39.372,10.44,.213,apron,0x968a77,0x877967);
  flags(m,.276,73.304,39.356,10.43,apron,27,10,0xbdad98);
  at(m,1.339,68.084,180,()=>steps(m,0,0,15.468,.33,apron,3,.44,0xbdb19d));
  slab(m,1.339,64.713,15.468,4.102,-1.925,.33,0xa39684,0x907e68);
  flags(m,1.339,64.713,15.46,4.083,.33,12,5,0xc8b8a0);
  m.box(1.339,62.791,15.475,.253,.306,.449,0xccbea7);
  for(const x of [-6.448,9.126]){
    m.box(x,65.444,.18,5.398,-1.672,.654,0xb5a285);
    m.rect(x,65.444,.21,5.398,1.186);
  }
  const walk=1.745,left=-14.641;
  slab(m,left,53.149,8.112,26.222,-2.321,walk,0x73695c,0x958975);
  flags(m,left,53.149,8.101,26.199,walk,7,22,0xb4a692);
  steps(m,left,66.26,6.664,apron,walk,5,.3648,0xb8ac95,true);
  // Light-coloured stone edges around the west viewpoint.
  at(m,-10.794,53.163,-90,()=>{
    rubble(m,0,0,26.212,-.741,walk+.107,6,0x93846e);
    m.box(0,0,26.236,.526,walk+.091,walk+.226,0xc9bfad);
  });
  rail(m,[-10.713,walk+.205,40.212],[-10.713,walk+.205,66.127],12,0x8a8e7c,.789,.112);
  rail(m,[-18.44,walk,40.175],[-10.722,walk,40.175],4,0x948e7c,1.009,.14);
  rail(m,[-18.564,walk,40.358],[-18.564,walk,65.953],10,0x847e6e,.977,.118);
  // Low curbs leave the open sight line over the weir unobstructed.
  for(const [a,b,z] of [[-19.41,10.52,78.428],[14.57,19.931,78.428],[-11.268,-6.346,68.201],[9.093,19.876,68.201]]){
    m.box(.5*(a+b),z,b-a,.218,apron-.064,apron+.105,0xd3c4af);
    m.rect(.5*(a+b),z,b-a,.212,apron+.59);
  }
  for(const x of [-19.282,19.849]){
    m.box(x,73.229,.254,10.267,apron-.167,apron+.203,0xb8af99);
    m.rect(x,73.229,.228,10.26,apron+.61);
  }
  for(const [x,w] of [[-18.68,1.459],[-10.988,.729]]){
    m.box(x,66.199,w,3.863,-2.124,walk+.21,0x98876f);
    m.rect(x,66.199,w,3.863,walk+.796);
  }
  if(!m.near)return;
  // A small trail marker, with just the place name.
  at(m,-9.92,69.189,17.5,()=>{
    for(const x of pair){
      m.box(x*.88,0,.147,.166,apron-.048,apron+1.713,0x584436);
      m.box(x*.88,0,.282,.31,apron,apron+.233,0x968e7a);
    }
    m.box(0,0,2.353,.238,apron+.972,apron+1.712,0x624937);
    m.box(0,0,2.522,.34,apron+1.695,apron+1.761,0x513826);
    panel(m,0,.143,2.192,apron+1.041,apron+1.647,legend);
    m.rect(0,0,2.396,.287,apron+1.765);
  });
  for(const s of pair)for(let j=0;j<11;j++){
    const x=s<0?-9.869-.336*wave(j):10.238+.699*wave(2*j+91);
    const z=62.587+j*.52;
    boulder(m,x,z,-.192,.843,.836,.731,j,0x988469);
  }
}

function lane(m,a,b,fn) {
  const dx=b[0]-a[0],dz=b[1]-a[1];
  m.frame(a[0],a[1],Math.atan2(-dx,dz),()=>fn(hypot(dx,dz)));
}
function crossing(m,length) {
  const z=length*.5;
  // The bridge deck does not extend down into the stream.
  m.box(0,z,2.974,length,-1.836,deck,0x938c7f,0,1,1,0xb7ae99);
  m.face([-1.487,-1.836,0],[1.487,-1.836,0],[1.487,-1.836,length],[-1.487,-1.836,length],0x766e5c);
  m.tread(0,z,2.96,length,deck);
  for(const s of pair){
    const x=s*1.327;
    // In the lower-river photographs the crossing has a square concrete
    // sill and a darker, slender handrail above the concrete balusters.
    m.box(x,z,.241,length,deck-.046,deck+.127,0xb9af9d);
    m.box(x,z,.192,length,deck+.647,deck+.818,0xc0b7a9);
    m.beam([x,deck+1.031,0],[x,deck+1.031,length],.085,0x696961);
    m.rect(x,z,.258,length,deck+1.065);
    m.box(x,z,.237,length,-2.048,-1.806,0x7a7669);
    for(let j=0;j<=6;j++){
      const v=.182+j*(length-.364)/6;
      m.box(x,v,.211,.229,deck+.094,deck+1.051,0xc5bbac);
      if(!m.near)continue;
      m.box(x,v,.301,.299,deck+.104,deck+.221,0x978f7f);
      m.box(x,v,.248,.261,deck+.763,deck+.849,0xa59d8f);
      if(j<6)for(const dir of pair){
        const q=v+(length-.364)/12+.205*dir;
        m.box(x,q,.143,.112,deck+.113,deck+.676,0xcac0b0);
      }
    }
  }
  pave(m,0,z,2.376,length-.048,deck+.034,2,7,0xbdb8ab);
}
function trail(m) {
  const x=12.55,lower=-2.7;
  steps(m,x,78.524,3.8,approach,apron,11,.441,0xb7aa92);
  slab(m,x,85.827,4.083,4.904,-3.744,approach,0x8e856d,0xb5a486);
  flags(m,x,85.827,4.079,4.9,approach,4,6,0xc5b59b);
  for(const s of pair){
    const u=x+s*1.782;
    rail(m,[u,apron,78.65],[u,approach,83.678],3,0x817865,.971,.118);
    rail(m,[u,approach,83.711],[u,approach,87.771],2,0x8c846e,.937,.131);
  }
  // These four points are the bends and the bridge ends of w590364294
  // and w590364293. Small overlapping landings cover each change of bearing.
  const a=[12.55,88.11],b=[17.28,100.55],c=[14.91,106.32],d=[7.1,113.47];
  lane(m,a,b,len=>{
    slab(m,0,len*.5,3.281,len,-3.835,approach,0x87795f,0xbaa886);
    flags(m,0,len*.5,3.27,len-.02,approach,3,13,0xc6b69b);
    for(const s of pair){
      m.box(s*1.551,len*.5,.16,len-.13,approach-.124,approach+.147,0x9d9783);
      if(s===-1)rail(m,[-1.547,approach+.11,.182],[-1.547,approach+.11,len-1.746],6,0x7e7764,.832,.101);
    }
  });
  for(const [x,z,w] of [[12.55,88.11,3.877],[17.28,100.55,3.77]]){
    slab(m,x,z,w,2.361,-3.978,approach+.062,0x847c68,0xb7a78a);
    pave(m,x,z,w-.04,2.31,approach+.099,3,2,0xc2b59d);
  }
  lane(m,b,c,len=>{
    slab(m,0,1.117,3.146,2.234,-4.336,approach,0x8c8169,0xaf9c7d);
    steps(m,0,2.234,3.146,deck,approach,2,.47,0xa99c84);
    slab(m,0,(3.174+len)*.5,3.146,len-3.174,-4.549,deck,0x807157,0xb3a58c);
    flags(m,0,(3.174+len)*.5,3.139,len-3.179,deck,3,3,0xc3b29b);
    for(const s of pair)rail(m,[s*1.473,approach,1.35],[s*1.473,deck,len-1.31],3,0x8e8777,.938,.117);
  });
  // Allow the trail to turn onto each end without a gap at the inner edge.
  for(const [x,z] of [c,d]){
    slab(m,x,z,3.551,3.852,-4.681,deck+.05,0x7a7260,0xbbaf98);
    flags(m,x,z,3.54,3.846,deck+.05,3,4,0xc8bea5);
  }
  lane(m,c,d,len=>crossing(m,len));
  steps(m,7.1,115.396,3.34,lower,deck+.05,7,.461,0xb7a890,true);
  slab(m,6.961,120.249,3.568,3.252,-4.214,lower,0x917f6b,0xb39e7c);
  flags(m,6.961,120.249,3.551,3.245,lower,3,4,0xb7a585);
}

// Plants in the gorge follow the ledges. Vines start on a joint in the
// wall and hang below the shrubs, with individual strands on close views.
function vines(m,p,side,r,k) {
  const q=shift(p,-.317*r*side,.473,0);
  const [x,y,z]=q;
  const c=side<0?0x395236:0x56723e;
  leaves(m,x,z,y,r*.87,r*1.32,r*.717,tint(c,1+.16*wave(k)),k);
  for(let i=-1;i<=1;i++){
    const w=r*(.572+.266*wave(k+i+6));
    const t=[x-side*r*.367,y-.338*r,z+.707*i*r];
    leaves(m,t[0],t[2],t[1],w*.884,w*1.279,w*.887,tint(c,1.017+.186*wave(k+i)),k+i);
    for(let j=0;j<3;j++){
      const a=shift(t,-.34*w*side,0,(j-1)*.468*w);
      const b=shift(a,w*side*.149,-w*(1.932+.869*wave(3*i+k+j)),.358*wave(i+j));
      m.tri(shift(a,0,0,-.238*w),shift(a,0,.054,.256*w),b,tint(c,.745+.117*j));
    }
  }
}
function stand(m,x,z,y,h,k) {
  const start=[x,y-3.12,z],fork=[x+.344*wave(k),y+.235*h,z+.173*wave(k+2)];
  const top=[x+1.23*wave(k),y+.831*h,z+.678*wave(k+2)];
  const c=k%2?spruce:olive;
  if(!m.near){
    m.beam(start,top,h*.034,bark,3);
    leaves(m,x,z,y+h*.544,h*.461,h*.391,h*.648,c[(k+2)%5],k);
    return;
  }
  m.beam(start,fork,h*.041,0x514330);
  m.beam(fork,top,h*.032,bark,3);
  m.rect(x,z,.048*h,.048*h,y+.371*h);
  for(let j=0;j<6;j++){
    const t=j/6,a=k+j*2.472,r=h*(.093+.165*(1-t));
    const [u,v,w]=mix(fork,top,t);
    const end=[u+r*cos(a),v+.137*h,w+r*sin(a)];
    const q=h*(.236+.053*wave(3*j+k));
    m.beam([u,v,w],end,.017*h,bark,3);
    leaves(m,end[0],end[2],end[1],q*1.118,q,q*.916,c[(k+j)%5],k+7*j);
  }
}
function vegetation(m) {
  // An overlapping limestone buttress ties the shallow inscription panel
  // into the joints above and below it. Darker shelves flank the spray.
  const ridges=[
    [25.196,12.735,19.149,57.533,9.844,6.645,0x968977],
    [21.949,11.353,36.737,70.947,5.963,7.706,0x918476],
    [30.958,12.969,34.794,72.943,5.831,5.97,0xa39583],
    [16.991,10.676,27.884,66.549,6.467,8.414,0x786d5e],
    [9.277,6.415,43.353,70.334,5.448,7.351,0x645e52],
    [1.268,18.622,-5.057,34.629,5.078,7.916,0x4d4137],
    [-15.579,18.812,-4.637,23.879,4.872,8.027,0x4a4338],
    [-12.284,10.931,35.288,61.868,4.593,4.818,0x5c4b3e]
  ];
  for(const [i,[x,z,y,t,w,d,c]] of ridges.entries()){
    if(!m.near&&i%2===0)continue;
    const h=t-y;
    outcrop(m,x,z,[[y,0,0,w*1.14,d],[y+.351*h,.797,.681,w,d],
      [t-.27*h,-.461,-.231,w*.839,d*.94],[t-2.48,.51,-.372,w*.817,d*.844],
      [t,-.283,-1.383,w*.621,d*.719]],59+i*3,c,9);
    if(!m.near)continue;
    if(i!==0)for(let l=0;l<2;l++)vines(m,[x+.27*w*wave(i+l),t-.17,z+.457*d*wave(i-l)],i===7?-1:1,2.129,i+l+2);
  }
  // The ledges nearest the water are broken up by angular fallen blocks.
  for(const [i,[x,z,y,w,h]] of [
    [-18.852,29.222,-.347,3.42,3.28],[-17.39,35.675,-.766,4.148,3.619],
    [25.872,26.114,-1.12,4.881,4.214],[29.816,35.327,-.881,3.901,4.136],
    [32.265,44.123,-.844,4.682,4.82],[29.468,52.75,-.857,4.28,4.666],
    [29.58,59.764,-1.023,4.322,3.148],[26.625,64.035,-.686,3.72,2.947],
    [24.086,68.598,-1.473,3.885,2.98],[22.654,75.274,-1.36,3.766,2.755],
    [-20.642,50.992,-.58,1.717,2.54],[-21.014,58.828,-.688,2.854,2.334],
    [-22.521,69.307,-1.47,3.337,3.097],[-20.987,77.439,-2.13,2.671,2.434],
    [-17.868,83.46,-2.947,4.387,3.514],[-17.264,89.537,-2.979,4.53,3.531],
    [-12.731,94.687,-2.66,3.066,2.919],[-9.856,97.872,-3,3.216,2.231],
    [18.536,84.943,-2.27,3.458,2.781],[19.912,89.725,-2.17,3.928,2.26],
    [24.413,94.03,-2.363,3.776,3.89],[23.318,100.54,-2.818,3.605,2.944]
  ].entries()){
    if(!m.near&&i%2)continue;
    boulder(m,x,z,y,w,w*1.21,h,i+.187,i%2?0x938871:0x756959,true);
    if(!m.near)continue;
    for(let j=0;j<3;j++){
      const q=.961+.659*wave(i+j*3),a=j*2.488+i;
      const u=x+w*.683*cos(a),v=z+w*.737*sin(a);
      boulder(m,u,v,y+.122,q,q*1.427,q*.981,i,0x857765);
      leaves(m,u,v,y+.626*q,q*1.817,q*1.646,q*.971,spruce[(i+j)%5],j+i);
    }
  }
  for(const [i,[x,z,y,h]] of [
    [-21.557,35.183,-.43,17.166],[-22.661,43.792,-.66,12.217],[-22.586,48.15,-.522,13.468],
    [-23.04,56.176,-.323,12.136],[-22.75,63.971,-.451,7.462],[-24.129,69.33,-.525,11.296],
    [-21.26,77.87,-2.156,16.937],[-20.818,84.448,-2.87,12.458],[-19.171,90.26,-3.176,10.714],
    [-13.914,94.283,-3.193,15.56],[-7.521,101.131,-3.463,11.917],[-6.664,109.761,-3.355,14.263],
    [-3.137,116.39,-3.134,11.543],[1.382,122.881,-2.797,9.124],
    [32.013,36.724,-1.399,13.483],[32.584,42.714,-1.427,18.767],
    [30.491,51.729,-1.37,14.928],[29.891,57.113,-1.426,16.315],
    [27.544,62.391,-1.448,11.655],[25.318,69.142,-1.242,18.416],
    [22.341,74.137,-1.413,12.342],[22.317,81.612,-1.343,12.166],
    [20.147,86.753,-1.744,11.268],[21.232,92.341,-1.689,14.475],
    [23.328,96.408,-1.845,16.041],[23.748,102.859,-2.016,13.316],
    [20.275,108.843,-2.672,13.611],[22.144,111.857,-2.427,10.12],
    [27.935,115.426,-1.818,15.159],[32.672,104.235,-1.865,13.181]
  ].entries()){
    if(!m.near&&i%2)continue;
    stand(m,x,z,y,h,i);
    if(m.near)for(let j=0;j<4;j++){
      const k=i*7+j,w=2.376+.943*wave(k);
      const t=i+j*2.458;
      const v=z+3.924*sin(t),l=x+2.366*cos(t);
      const border=v<81?20:v<90?15:v<106?19:17;
      const u=x<0||z>117&&x<4?min(l,(z>84?4.515:-18.934)-w*1.126):max(l,border+w*1.129);
      leaves(m,u,v,y+w*.239,w,w*.955,w*.776,olive[k%5],k);
    }
  }
}
