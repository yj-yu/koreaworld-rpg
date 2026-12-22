// Original roadside models in metres, +X forward, wheels on Y=0.
// Six axles under the blue and dark green electric. Independent cars
// follow the sampled bogie centres. Photos and estimates in NORTH_PHOTOS.md.
import { writeFileSync } from 'node:fs';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { unpackCars } from '../../public/app-ext/north-world.js';
import { packModels, detailPlanes, PI, cos, sin, tint } from './model-kit.mjs';
// --detail writes the finer near model for medium graphics and above.
const fine=process.argv.includes('--detail');

const both=[-1,1], coal=0x22282b, iron=0x454a4a, steel=0x737c7e;
const sky=0x92b8ce, pine=0x375651, chrome=0xc7cfcc, red=0x9c2e22, white=0xffffff;
function side(m,s,x,z,y,w,h,color,cell=0) {
  const l=x-s*w/2,r=x+s*w/2;
  m.face([l,y,s*z],[r,y,s*z],[r,y+h,s*z],[l,y+h,s*z],color,cell);
}
function end(m,x,z,y,w,h,color,cell=0) {
  m.face([x,y,z+w/2],[x,y,z-w/2],[x,y+h,z-w/2],[x,y+h,z+w/2],color,cell);
}
function lens(m,x,z,y,r){
  const n=m.near?(fine?20:12):8;
  const corner=t=>[x,y+r*sin(t),z-r*cos(t)];
  const uv=t=>[.5+.5*cos(t),.5+.5*sin(t)];
  for(let j=0;j<n;j++){
    const a=(j+.5)*PI*2/n,b=a+PI*2/n;
    m.tri([x,y,z],corner(a),corner(b),white,2,[[.5,.5],uv(a),uv(b)]);
  }
}
function arch(m,l,w,y,rise,color) {
  const last=m.near?(fine?24:12):6;
  function curve(x,k){
    const a=-PI/2+PI*k/last;
    return [x,y+rise*cos(a),w*sin(a)];
  }
  for(let i=0;i<last;i++){
    m.face(curve(-l,i),curve(-l,i+1),curve(l,i+1),curve(l,i),color);
    for(const s of both)m.tri([s*l,y,0],curve(s*l,i),curve(s*l,i+1),color);
  }
}
function wheel(m,x,s,r){
  const n=m.near?(fine?24:16):8,step=PI*2/n,d=r/cos(step/2);
  const pt=t=>[x+cos(t)*d,r+sin(t)*d,s*.81],uv=t=>[.5+.5*cos(t),.5+.5*sin(t)];
  m.beam([x,r,s*.81],[x,r,s*.69],r*2,coal,n);
  if(m.near){
    // Flange behind the tread, axle and the bright worn rim.
    m.beam([x,r,s*.69],[x,r,s*.65],r*2+.06,iron,n);
    m.beam([x,r,s*.835],[x,r,s*.8],r*.62,iron,fine?14:8);
    if(s>0)m.beam([x,r,-.66],[x,r,.66],.18,iron,fine?10:6);
    for(let i=0;i<n;i++){
      const a=(i+.5)*step,b=a+step,q=(t,k)=>[x+cos(t)*d*k,r+sin(t)*d*k,s*.832];
      m.face(q(a,.86),q(b,.86),q(b,.99),q(a,.99),steel);
    }
  }
  for(let i=0;i<n;i++){
    const a=(i+.5)*step,b=a+step;
    m.tri([x,r,s*.81],pt(a),pt(b),white,7,[[.5,.5],uv(a),uv(b)]);
  }
}
function bogie(m,x,r,axles) {
  const spread=axles.at(-1),h=r+.11;
  m.box(x,0,spread*2+.62,1.19,h-.18,h+.31,coal);
  for(const s of both){
    // Stamped frame, bearing caps and springs set back under the sill.
    m.box(x,1.06*s,spread*2+.68,.28,h-.13,h+.165,iron);
    for(const a of axles){
      wheel(m,x+a,s,r);
      if(!m.near)continue;
      m.box(x+a,1.155*s,.36,.21,h-.23,h+.152,coal);
      m.beam([x+a,r,s*1.25],[x+a,r,s*1.32],.222,steel,fine?8:5);
      side(m,s,x+a,1.32,r-.094,.19,.19,white,7);
      for(const d of both){
        m.box(x+a+.26*d,s*1.14,.084,.15,h-.25,h+.14,iron);
        // Coil springs either side of each axle box, and a brake block.
        if(!fine)m.beam([x+a+.3*d,h-.15,1.2*s],[x+a+.3*d,h+.13,1.2*s],.14,steel,6);
        else for(let k=0;k<5;k++)m.beam([x+a+.3*d,h-.15+k*.06,1.2*s],[x+a+.3*d,h-.11+k*.06,1.2*s],k%2?.1:.15,k%2?iron:steel,fine?10:6);
        m.box(x+a+(r+.05)*d,s*.76,.08,.12,r-.16,r+.16,coal);
        m.beam([x+a+(r+.09)*d,r+.12,s*.78],[x+a+(r+.02)*d,h+.2,s*.86],.045,iron,fine?6:4);
      }
      m.beam([x+a-.12,h+.17,s*1.2],[x+a+.12,h+.17,s*1.2],.06,steel,fine?8:5);
    }
    if(m.near)for(let j=1;j<axles.length;j++){
      const u=x+(axles[j]+axles[j-1])*.5;
      m.box(u,1.14*s,.83,.24,h-.18,h+.24,coal);
      for(let k=-1;k<=2;k++)side(m,s,u,1.276,h+k*.081-.06,.74,.033,steel);
    }
  }
}
function coupling(m,x) {
  m.box(x-.32,0,.65,.39,.75,.99,coal);
  m.box(x-.125,-.08,.25,.36,.69,1.073,iron);
  if(!m.near)return;
  // Knuckle, uncoupling lever and buffer shank.
  m.beam([x-.06,.72,.13],[x-.06,1.05,.13],.13,steel,fine?10:6);
  m.box(x-.02,-.14,.12,.13,.72,1.04,steel);
  m.beam([x-.2,1.09,-.9],[x-.2,1.09,.2],.035,steel,fine?6:4);
  m.beam([x-.2,1.09,-.9],[x-.2,.86,-.98],.035,steel,fine?6:4);
  for(const s of both) {
    m.beam([x-.61,.96,.51*s],[x-.34,.52,.46*s],.063,coal);
    m.beam([x-.34,.52,.46*s],[x-.25,.48,.21*s],.068,iron);
  }
}
function collector(m,x,up){
  const shoe=up?4.98:4.41,hinge=(shoe+4.24)*.5;
  const reach=up?1.02:1.18;
  for(const s of both){
    for(const d of both){
      const t=x+d*reach;
      if(m.near)for(let k=0;k<4;k++)m.disc(x+.81*d,s*.45,k%2?.06:.1,4.02+k*.05,4.07+k*.05,0x8a4632,fine?10:6);
      else m.box(x+.81*d,s*.45,.17,.17,4.03,4.22,0x664339);
      const base=[x,4.21,.48*s],k=[t,hinge,.49*s],top=[x,shoe-.08,.4*s];
      m.beam(base,k,.061,0x703327);m.beam(k,top,.049,0x7c3926);
      if(m.near&&up)m.beam([x+.27*d,4.21,.47*s],k,.027,iron);
    }
    m.box(x,s*.477,2.31,.085,4.165,4.24,iron);
    m.beam([x,shoe-.04,.68*s],[x,shoe-.21,.86*s],.047,coal);
  }
  m.box(x,0,.21,1.42,shoe-.086,shoe,coal);
  if(m.near){
    // Twin carbon strips, the cross ties and the raising cylinder.
    for(const d of both)m.box(x+d*.08,0,.06,1.3,shoe-.01,shoe+.03,iron);
    for(const d of both){
      m.beam([x+d*reach,hinge,-.49],[x+d*reach,hinge,.49],.05,0x7c3926,fine?8:5);
      m.beam([x+d*reach,hinge,-.47],[x+d*.12,shoe-.12,.34],.028,iron,fine?6:4);
    }
    m.beam([x-.42,4.23,0],[x+.42,4.23,0],.13,iron,fine?10:6);
  }
}
// The front rounds onto each cab side in four short facets. The pale
// trim below the windscreens dips to the centre of the nose.
function cab(m){
  const knots=[[8.18,1.45,2.47],[8.47,1.42,2.45],[8.68,1.25,2.38],[8.84,.69,2.085],[8.91,0,1.49]];
  // Fair the plan of the nose through the same stations when close.
  const line=[];
  for(let i=0;i+1<knots.length;i++)for(let k=0;k<(m.near?5:1);k++){
    const t=k/5,p=[knots[Math.max(0,i-1)],knots[i],knots[i+1],i+2<knots.length?knots[i+2]:[8.84,-.69,2.085]];
    line.push([0,1,2].map(j=>{
      if(j===2)return p[1][2]+(p[2][2]-p[1][2])*t;
      const [a,b,c,d]=p.map(q=>q[j]);
      return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
    }));
  }
  line.push(knots.at(-1));
  for(const s of both){
    const point=(k,y)=>[line[k][0]-Math.max(0,y-2.57)*.118,y,line[k][1]*s];
    for(let i=0;i<line.length-1;i++){
      const panel=(a,b,c,d,color)=>m.face(point(i,a),point(i+1,b),point(i+1,c),point(i,d),color);
      const low=line[i][2],high=line[i+1][2];
      panel(1.04,1.04,high,low,pine);panel(low,high,2.56,2.56,chrome);
      panel(2.56,2.56,3.91,3.91,sky);
      m.tri([8.155,4.06,0],point(i,3.91),point(i+1,3.91),steel);
    }
    const windowAt=(z,y)=>[8.972-.18*z-.118*(y-2.56),y,z*s];
    m.face(windowAt(1.17,2.645),windowAt(.064,2.645),windowAt(.064,3.593),windowAt(1.17,3.593),white,1);
    const v=windowAt(1.23,3.65),u=windowAt(.03,3.65);
    m.face(v,u,[u[0]+.093,3.62,u[2]],[v[0]+.093,3.62,v[2]],iron);
    m.beam([8.66,1.975,.97*s],[8.904,1.975,.97*s],.267,steel,fine?8:5);
    lens(m,8.921,.97*s,1.975,.135);
    if(!m.near)continue;
    // Raised window rubbers, gutter over the cab and lamp bezel.
    const rim=[[1.2,2.62],[.04,2.62],[.04,3.62],[1.2,3.62]].map(([z,y])=>windowAt(z,y));
    for(let i=0;i<4;i++)m.beam(rim[i],rim[(i+1)%4],.055,steel,fine?6:4);
    for(let i=0;i+1<line.length;i++)m.beam(point(i,3.9),point(i+1,3.9),.06,steel,fine?6:4);
    for(let i=0;i+1<line.length;i++)m.beam(point(i,2.57),point(i+1,2.57),.04,chrome,fine?6:4);
    m.beam([8.84,1.975,.97*s],[8.925,1.975,.97*s],.33,chrome,16);
    m.beam([8.93,1.62,1.18*s],[8.95,1.62,1.18*s],.13,0x9c2e22,fine?12:8);
    m.beam([9.006,2.58,.23*s],[8.915,2.827,.83*s],.025,coal);
    m.beam([8.921,2.83,.51*s],[8.862,2.83,1.041*s],.032,coal);
    m.beam([8.92,1.237,1.264*s],[8.92,1.814,1.264*s],.051,steel);
    for(const h of [1.24,1.75])m.beam([8.62,h,1.264*s],[8.92,h,1.264*s],.046,steel);
    for(let i=0;i<6;i++)m.box(8.84+.06*(1-i/6),s*(.34+i*.174),.13,.102,.28,.96,iron);
  }
  // Raised fluttering red pennant motif and two small marker lights.
  const flag=[[.286,2.543],[.16,2.571],[0,2.497],[-.149,2.516],[-.26,2.468]];
  for(let j=0;j+1<flag.length;j++){
    const [z,y]=flag[j],[w,h]=flag[j+1];
    m.face([8.977,y-.235,z],[8.977,h-.233,w],[8.974,h,w],[8.974,y,z],j===1?0xb03025:red);
  }
  m.beam([8.993,2.227,.244],[8.993,2.59,.307],.036,0x7b4826);
  m.beam([8.47,3.938,0],[8.95,3.938,0],.463,steel,m.near?20:12);
  if(m.near)m.beam([8.9,3.938,0],[8.965,3.938,0],.52,chrome,20);
  lens(m,8.97,0,3.938,.233);
  m.box(8.51,0,.93,2.7,.914,1.208,pine);
  m.box(8.77,0,.28,2.6,.36,.55,coal);
  m.box(8.93,0,.18,1.68,1.189,1.426,red);
  end(m,9.047,0,1.2,1.62,.22,white,3);
  coupling(m,9.43);
}
function electric(m){
  m.box(0,0,16.36,2.9,1.04,2.49,pine);
  m.box(0,0,16.36,2.9,2.49,2.56,chrome);
  m.box(0,0,16.36,2.9,2.56,3.91,sky);
  m.box(0,0,4.52,2.27,.44,1.18,iron);
  arch(m,8.18,1.475,3.91,.192,steel);
  m.box(0,0,8.42,1.66,4.064,4.259,iron);
  for(const s of both){
    m.frame(0,0,s===1?0:PI,()=>cab(m));
    collector(m,s*6.12,s<0);
    side(m,s,0,1.478,3.844,16.41,.068,0x9ebdd0);
    for(const h of [1.326,1.54])side(m,s,0,1.474,h,16.34,.049,chrome);
    for(const x of [-3.81,-1.586,1.586,3.81]){
      side(m,s,x,1.48,2.815,1.145,.834,sky,4);
      if(m.near){
        m.box(x,1.488*s,1.22,.083,3.639,3.677,steel);
        for(const d of both)m.box(x+d*.58,1.488*s,.045,.06,2.8,3.66,steel);
        m.box(x,1.488*s,1.2,.06,2.79,2.835,steel);
      }
    }
    side(m,s,0,1.486,2.81,.663,.737,white,6);
    for(const d of both){
      const x=d*6.348;
      side(m,s,x,1.49,1.718,.827,2.061,sky,12);
      side(m,s,d*7.515,1.486,2.736,1.063,.901,white,1);
      if(!m.near)continue;
      m.box(d*7.514,s*1.513,1.163,.12,3.623,3.68,iron);
      for(const h of [1.112,1.373,1.633])m.box(x,1.514*s,.731,.193,h,h+.052,steel);
      for(const v of both){
        const a=x+v*.496;
        m.box(a,1.555*s,.052,.048,1.27,3.12,chrome);
        for(const h of [1.26,3.11])m.box(a,1.521*s,.072,.187,h,h+.055,iron);
      }
      // Roof louvers, insulators and rails along the long equipment box.
      for(let j=0;j<5;j++){
        const l=d*(.422+j*.83);
        side(m,s,l,.849,4.06,.786,.195,white,5);
        if(j%2===0)m.disc(l,s*.974,.084,4.014,4.233,0x995541,fine?6:4);
      }
      m.box(d*2.48,1.057*s,4.93,.052,4.215,4.264,steel);
    }
    side(m,s,5.237*s,1.49,3.052,1.087,.272,white,3);
    if(m.near){
      // Rolled waist rail, sill, roof gutter and pressed body panels.
      m.beam([-8.18,2.525,1.47*s],[8.18,2.525,1.47*s],.07,chrome,fine?8:5);
      m.beam([-8.18,3.905,1.46*s],[8.18,3.905,1.46*s],.09,steel,fine?8:5);
      m.beam([-8.18,1.05,1.45*s],[8.18,1.05,1.45*s],.09,0x2b4541,fine?8:5);
      for(let i=-4;i<=4;i++)m.box(i*1.27,1.46*s,.045,.05,1.6,2.48,pine);
      for(const x of [-3.2,0,3.2])m.beam([x-.8,.72,1.02*s],[x+.8,.72,1.02*s],.36,iron,fine?14:8);
    }
    if(m.near)for(let i=0;i<4;i++) {
      m.box(-1.52+1.01*i,1.2*s,.846,.18,.64,1.08,iron);
      side(m,s,-1.52+1.01*i,1.316,.682,.776,.297,white,5);
    }
  }
}

function coach(m){
  const green=0x335742,cream=0xf3dfa8;
  m.box(0,0,21.82,2.989,1.076,3.668,green);
  m.box(0,0,18.9,2.64,.836,1.126,iron);
  m.box(0,0,8.94,1.86,.446,.858,coal);
  arch(m,10.946,1.533,3.663,.534,0xa9aca8);
  if(m.near){
    for(let i=-4;i<=4;i++){
      const x=2.27*i;
      m.disc(x,0,.205,4.156,4.26,iron,16);
      m.ring(x,0,.3,.3,4.24,.24,.24,4.34,steel,16);
    }
    // Welded roof seams follow the arch between the ventilators.
    for(let i=-9;i<=9;i++)for(let k=0;k<12;k++){
      const p=j=>{const a=-PI/2+PI*j/12;return [i*1.135,3.668+.534*cos(a),1.533*sin(a)];};
      m.beam(p(k),p(k+1),.035,0x9a9d99,4);
    }
  }
  for(const s of both){
    side(m,s,0,1.518,1.975,19.36,.104,cream);
    side(m,s,0,1.518,3.428,19.36,.053,cream);
    // Each window has a silver frame and its own curtain opening.
    for(let j=0;j<12;j++){
      const x=s*(j-5.5)*1.566;
      side(m,s,x,1.523,2.194,1.158,1.058,white,8+([1,2,0,2,1,0,2,1,1,2,0,1][j]));
      if(m.near){
        m.box(x,s*1.531,1.22,.09,2.15,2.21,steel);
        m.box(x,s*1.52,1.22,.06,3.23,3.28,steel);
        for(const d of both)m.box(x+d*.59,s*1.52,.05,.06,2.17,3.27,steel);
        m.box(x,s*1.52,1.08,.04,2.86,2.9,steel);
      }
    }
    side(m,s,0,1.535,2.711,.336,.368,0x638a69,6);
    side(m,s,0,1.54,1.696,1.426,.249,white,11);
    for(const d of both){
      const x=d*10.201;
      side(m,s,x,1.529,1.161,.99,2.208,white,13);
      if(!m.near)continue;
      for(const d of both)m.box(x+d*.468,1.396*s,.053,.092,.465,1.123,iron);
      for(const h of [.513,.735,.952])m.box(x,1.362*s,.922,.463,h,h+.067,steel);
      for(const v of both)m.box(x+.547*v,s*1.573,.052,.049,1.01,2.815,chrome);
      m.box(d*4.31,1.246*s,1.718,.29,.414,.866,iron);
      side(m,s,d*4.31,1.415,.476,1.673,.339,white,5);
    }
    if(m.near){
      // Pressed ribs in the lower side, eaves gutter and lower sill.
      for(const y of [1.24,1.36,1.48,1.88])m.beam([-9.66,y,1.5*s],[9.66,y,1.5*s],.06,green,fine?6:4);
      m.beam([-10.9,3.67,1.52*s],[10.9,3.67,1.52*s],.08,0x8d918d,fine?8:5);
      m.beam([-10.9,1.08,1.49*s],[10.9,1.08,1.49*s],.08,iron,fine?8:5);
      m.beam([-2.2,.64,.92*s],[-.4,.64,.92*s],.44,iron,16);
      m.beam([.6,.66,.96*s],[1.8,.66,.96*s],.34,coal,fine?14:8);
    }
    m.frame(0,0,s===1?0:PI,()=>{
      m.box(11.072,0,.394,1.337,1.124,3.628,coal);
      end(m,11.292,0,1.164,1.126,2.322,iron);
      if(m.near){
        for(const d of both) {
          end(m,10.95,1.154*d,1.636,.165,.165,white,15);
          for(let i=0;i<5;i++) m.box(10.966+.09*i,(i%2?.692:.75)*d,.07,.13,1.16,3.592,i%2?iron:coal);
        }
        for(let i=0;i<5;i++)m.box(10.966+.09*i,0,.07,1.4,i%2?3.55:3.6,i%2?3.64:3.72,i%2?iron:coal);
        for(const d of both)m.beam([11.0,1.3,1.32*d],[11.0,3.3,1.32*d],.045,chrome,fine?6:4);
        end(m,11.325,0,2.297,.757,.894,white,1);
      }
      coupling(m,11.55);
    });
  }
}
// Recessed drop doors and exposed stanchions on an open steel wagon.
// Alternate loaded and empty wagons without duplicating the wagon mesh.
function gondola(m){
  const brown=0x564940;
  m.box(0,0,12.44,2.916,.867,1.196,iron);
  for(const s of both){
    m.box(0,1.422*s,12.44,.108,1.16,2.94,brown);
    m.box(s*6.17,0,.122,2.84,1.16,2.94,brown);
    m.box(0,s*1.442,12.55,.184,2.83,2.977,iron);
    m.frame(0,0,s===1?0:PI,()=>coupling(m,6.79));
    for(let j=0;j<8;j++){
      const x=(j-3.5)*1.738;
      m.box(x,1.512*s,.128,.144,1.039,2.919,iron);
      if(j===7)break;
      side(m,s,x+.869,1.501,1.233,1.622,1.567,0xe8e1d9,14);
      if(!m.near)continue;
      for(const d of both)m.box(x+.869+.443*d,s*1.538,.253,.136,1.213,1.321,coal);
      m.box(x+.869,s*1.547,.58,.139,2.64,2.755,iron);
    }
    if(!m.near)continue;
    // Top cope, side sill lip, diagonal corner straps, steps and hand brake.
    m.beam([-6.27,2.93,1.46*s],[6.27,2.93,1.46*s],.12,iron,fine?8:5);
    m.beam([-6.27,1.02,1.5*s],[6.27,1.02,1.5*s],.1,coal,fine?8:5);
    for(const d of both){
      m.beam([6.2*d,1.2,1.53*s],[5.3*d,2.8,1.53*s],.07,iron,fine?6:4);
      for(let i=0;i<5;i++)m.beam([6.32*d,1.28+i*.3,.95*s],[6.32*d,1.28+i*.3,1.4*s],.04,steel,fine?6:4);
    }
    for(let j=0;j<7;j++)for(const d of both)m.beam([(j-3)*1.738+.443*d,1.2,1.6*s],[(j-3)*1.738+.443*d,1.36,1.6*s],.08,steel,fine?8:5);
    m.beam([s*6.5,1.2,.6*s],[s*6.5,2.7,.6*s],.05,steel,fine?8:5);
    for(let k=0;k<12;k++){const p=a=>[s*6.5+.2*cos(a*PI/6),2.7,.6*s+.2*sin(a*PI/6)];m.beam(p(k),p(k+1),.04,steel,5);}
    for(const y of [1.34,1.976,2.674])m.box(s*6.303,0,.169,2.885,y,y+.128,iron);
    m.box(6.118*s,1.514*s,.54,.246,.487,.561,iron);
    for(const d of both)m.box((6.118+.22*d)*s,1.54*s,.05,.05,.52,1.12,iron);
  }
}
function load(m) {
  // Broken coal in heaps. Close up each lump gets its own facet.
  const nx=m.near?(fine?56:28):7,nz=m.near?(fine?20:10):4;
  const pt=(i,j)=>{
    const u=i/nx,v=j/nz*2-1;
    const heap=.33+.2*sin(u*17.6)+.09*sin(u*41+v*3);
    const lump=m.near?.075*Math.sin(i*12.9898+j*78.233)*Math.sin(i*4.1+j*9.7):0;
    return [-6.046+12.09*u+(i&&i<nx?lump*.6:0),2.5+(1-v*v)*(heap+.1)+lump,1.32*v+(j&&j<nz?lump*.5:0)];
  };
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const color=tint(iron,.5+.2*Math.abs(Math.sin(i*7.3+j*6.1)));
    m.tri(pt(i,j),pt(i,j+1),pt(i+1,j),color);
    m.tri(pt(i+1,j),pt(i,j+1),pt(i+1,j+1),tint(color,.84));
  }
}

// Independent trucks follow the tangent under their own axle centres.
const recipes={
  electric,coach,gondola,load,
  six:m=>bogie(m,0,.68,[-1.87,0,1.87]),
  four:m=>bogie(m,0,.46,[-1.27,1.27]),
  short:m=>bogie(m,0,.46,[-.89,.89])
};
const source=inflateRawSync(packModels(Object.keys(recipes).map(key=>({key,city:'KP'})),recipes));
const start=4+source.readUInt32LE();
const cars=deflateRawSync(Buffer.concat([source.subarray(0,start),detailPlanes(source.subarray(start))]),{level:9});
const check=inflateRawSync(cars);
if(!source.equals(Buffer.from(unpackCars(check.buffer.slice(check.byteOffset,check.byteOffset+check.length)))))
  throw Error('Rail geometry did not round trip');
writeFileSync(new URL(`../../public/north/rail-cars${fine?'-detail':''}.bin`,import.meta.url),cars);
console.log('Regional train model bytes',cars.length);
