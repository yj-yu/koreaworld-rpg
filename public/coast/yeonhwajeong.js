// Deokjin Park, Jeonju. The stone bridge opened in 2020 and the two
// connected hanok wings in 2022. Its 3.06 m width is from the city.
// Distances along the paths and roof outlines are fitted to the mapped
// bends, gates and shore. The arch rise and timber sections are estimates.
import { at, lettering, model } from './steel.js';

// Along the courtyard front and down the long bridge, towards the southwest.
const angle = Math.atan2(19.4, 29.4), u = Math.cos(angle), v = Math.sin(angle);
const survey = [
  [3,-102.53], [32,-102.53], [36,-62], [24,-33], [24,-13],
  [-15,-11], [-15,14], [0,0], [10,10], [12,8], [25,5], [24,22],
  [24,35], [15,44], [7,63], [-12,63], [7,108], [22,110], [22.5,146], [22.5,166],
  [3,-99.47], [32,-99.47],
];

export function samples({ x, z, xz }) {
  if (x == null) [x,z] = xz(35.84909482, 127.12333331);
  return survey.map(([a,b]) => at({x,z,u,v},a,b));
}

const stone = 0xc1b7a5, paving = 0xd6ccbc, ash = 0x988f85, brick = 0x696866;
const white = 0xe5d9c5, oak = 0xab6940, pine = 0xc28652, walnut = 0x74432e;
const tile = 0x414855, lip = 0x626b76, shade = 0x2b313c, plaster = 0xe3d8bf;

export function build({ THREE, x, z, height }) {
  // Keep a flat court high enough for the bumps in the small island.
  // The two banks and the bypass have independent levels. In particular,
  // the coarse terrain tile has a slope in place of the level pond.
  const H = samples({x,z}).map(p => height(...p)), max = Math.max;
  const datum = max(...H.slice(4,12)) + .48;
  for(let i=0;i<H.length;i++) H[i] -= datum;
  const f = {x,z,u,v}, { face, block, solid, finish } = model(THREE,x,z);
  const pos = (a,b) => at(f,a,b);
  const point = (a,b,h) => [x+u*a-v*b,h,z+v*a+u*b];
  const box = (a,b,c,d,low,high,color,open=false) => block(f,a,b,c,d,low,high,color,false,c,d,open);
  const part = (a,b,c,d,low,top) => solid([pos(a,c),pos(b,c),pos(b,d),pos(a,d)],low+datum,top+datum);
  function deck(a,b,c,d,h,k=h,depth=.68) {
    const q = part(a,b,c,d,Math.min(h,k)-depth,Math.max(h,k));
    q.walkableRoof = true;
    if (h !== k) { q.rise = [c,h+datum,d,k+datum]; q.thickness = depth; }
  }
  const court = 0;
  // The regional height samples on an inland lake are the bed, about
  // 1.15 m below the visible water. Leave another 1.2 m above it. The
  // two dry banks and the court still use their own terrain survey.
  const overWater = Math.min(-.2,Math.min(H[2],H[3],H[14],H[17])+2.35);
  const north = max(H[0],H[1],H[20],H[21]) + .14;
  const arch = max(overWater,max(H[2],H[3])+1.16);
  const bend = max(overWater,H[12]+.49,H[13]+.49,court-1.35);
  const pier = max(overWater,max(H[14],H[15])+1.17);
  const landing = max(overWater,H[16]+.72,H[17]+.93);
  const south = H[19]+.215;

  // In both orientations the top and the collision use the same end
  // stations. Restrict changes in grade to the longitudinal spans.
  function span(a,b,c,d,h,k=h) {
    const p = (s,t,y) => point(s,t,(t===c?h:k)+y);
    const A=p(a,c,0), B=p(b,c,0), C=p(b,d,0), D=p(a,d,0);
    const E=p(a,c,-.68), F=p(b,c,-.68), G=p(b,d,-.68), I=p(a,d,-.68);
    face(A,D,C,B,paving); face(E,F,G,I,ash);
    face(E,A,B,F,stone); face(F,B,C,G,stone); face(G,C,D,I,stone); face(I,D,A,E,stone);
    deck(a,b,c,d,h,k);
    if (d-c>8) {
      for (let j=c+4;j<d;j+=8) {
        const y=h+(k-h)*(j-c)/(d-c);
        box(a+.18,b-.18,j-.29,j+.29,y-6,y-.51,ash,true);
      }
    }
  }
  // The piers meet the soffit, including the lower
  // viewing platform and the two springings of the arch.
  function footing(a,b,c,d,h) {
    box(a,b,c,d,h-6,h-.67,ash,true);
  }
  // The bridge parapets are masonry, with a pale coping and dark courses.
  // On the sloping sections a low wall follows each span, including its
  // underside. Divide the blocking profile where the grade changes.
  function wall(a,b,c,d,h,k=h) {
    const side = a===b, length = Math.hypot(b-a,d-c);
    const p = (t,r,y) => point(a+(b-a)*t+(side?r:0),c+(d-c)*t+(side?0:r),h+(k-h)*t+y);
    function course(lo,hi,r,color) {
      for (const w of [-r,r]) face(p(0,w,lo),p(1,w,lo),p(1,w,hi),p(0,w,hi),color);
    }
    course(-.025,.22,.133,stone);
    course(.22,.79,.133,brick);
    course(.79,.88,.155,paving);
    if (length>5) for(const h of [.41,.60]) course(h,h+.015,.142,ash);
    face(p(0,-.155,.88),p(0,.155,.88),p(1,.155,.88),p(1,-.155,.88),paving);
    if (!side) for (const t of [0,1]) face(p(t,-.133,-.02),p(t,.133,-.02),p(t,.133,.88),p(t,-.133,.88),stone);
    const count = Math.ceil(length/3.65);
    for (let i=1;i<count;i++) for (const w of [-.139,.139]) {
      const l=i/count-.045/length, r=i/count+.045/length;
      face(p(l,w,.22),p(r,w,.22),p(r,w,.79),p(l,w,.79),ash);
    }
    const n = max(1,Math.ceil(Math.abs(k-h)/.45));
    for (let i=0;i<n;i++) {
      const r = i/n, t = (i+1)/n, y=h+(k-h)*r, w=h+(k-h)*t;
      part(a+(b-a)*r-(side ? .15 : 0),a+(b-a)*t+(side ? .15 : 0),
        c+(d-c)*r-(side?0:.15),c+(d-c)*t+(side?0:.15),Math.min(y,w)-.15,max(y,w)+.88);
    }
  }
  function run(a,c,d,h,k,rails=[-1,1]) {
    span(a-1.53,a+1.53,c,d,h,k);
    for (const s of rails) wall(a+1.38*s,a+1.38*s,c,d,h,k);
  }
  function across(a,b,c,h,rails=[-1,1]) {
    span(a,b,c-1.53,c+1.53,h);
    for (const s of rails) wall(a,b,c+1.38*s,c+1.38*s,h);
  }
  // Northern path, turn and level bypass around the stair bridge.
  across(5,30,-101,north,[-1]);
  wall(5,22.94,-99.62,-99.62,north);
  wall(25.7,30,-99.62,-99.62,north);
  for (const [a,j,s] of [[5,0,-1],[30,1,1]]) {
    for (let i=0;i<4;i++) {
      const l=a+s*(i+(s<0?1:0))*.5;
      const level = n => north+(H[n]+.17-north)*(i+1)/4;
      span(l,l+.5,-102.53,-99.47,level(j),level(j+20));
    }
  }
  run(24.32,-99.47,-63.53,north,arch);
  across(22.79,37.53,-62,arch,[]);
  wall(22.94,22.94,-63.53,-60.47,arch);
  wall(25.7,37.38,-63.38,-63.38,arch);
  wall(25.7,34.62,-60.62,-60.62,arch);
  run(36,-60.47,-34.53,arch,arch);
  across(22.79,37.53,-33,arch,[]);
  wall(22.94,22.94,-34.53,-31.47,arch);
  wall(25.7,37.38,-31.62,-31.62,arch);
  wall(25.7,34.62,-34.38,-34.38,arch);
  run(24.32,-31.47,-13,arch,court);

  // The treads have their own upper faces. A continuous curved
  // soffit spans the opening, with no pillars or invisible box below it.
  function stairs() {
    const mid=-47.5, a=22.79, b=25.85, rise=3.24, n=18;
    const sideY=t => arch+rise*(1-(1-t)**1.45);
    for (const side of [-1,1]) footing(a+.03,b-.03,mid+side*9.4-1.02,mid+side*9.4+1.02,arch);
    for (const sign of [-1,1]) {
      const station=t => mid+sign*(12.97-11.5*t);
      const under=t => arch-.68+rise*Math.sqrt(max(0,1-((station(t)-mid)/8.35)**2)/(1-(1.47/8.35)**2));
      for (let i=0;i<n;i++) {
        const r=i/n, t=(i+1)/n, c=station(r), d=station(t);
        const lo=sideY(r), hi=sideY(t), g=under(r), j=under(t);
        face(point(a,c,lo),point(b,c,lo),point(b,c,hi),point(a,c,hi),ash);
        face(point(a,c,hi),point(a,d,hi),point(b,d,hi),point(b,c,hi),stone);
        face(point(a,c,g),point(b,c,g),point(b,d,j),point(a,d,j),ash);
        deck(a,b,Math.min(c,d),max(c,d),hi,hi,hi-Math.min(g,j));
        for (const m of [a,b]) {
          const e=m===a?m+.305:m-.305;
          face(point(m,c,g),point(m,d,j),point(m,d,hi+.88),point(m,c,lo+.88),stone);
          face(point(m,c,lo+.88),point(m,d,hi+.88),point(e,d,hi+.88),point(e,c,lo+.88),paving);
          face(point(e,c,lo),point(e,d,hi),point(e,d,hi+.88),point(e,c,lo+.88),stone);
          if (g>arch-.68) {
            const q = m===a ? m-.012 : m+.012;
            face(point(q,c,g),point(q,d,j),point(q,d,j+.28),point(q,c,g+.28),paving);
          }
        }
        if(i%3===0)for(const m of [a,b-.3]) part(m,m+.3,Math.min(c,station(r+3/n)),max(c,station(r+3/n)),lo-.1,sideY(r+3/n)+.88);
      }
    }
    span(a,b,mid-1.47,mid+1.47,arch+rise,arch+rise);
    for(const s of [a,b-.305]) {
      box(s,s+.305,mid-1.47,mid+1.47,arch+rise,arch+rise+.88,stone);
      part(s,s+.305,mid-1.47,mid+1.47,arch+rise,arch+rise+.88);
    }
  }
  stairs();

  // South doglegs: leave every inside corner and the viewing spur open.
  run(24,22,33.17,court,bend);
  across(13.47,25.53,34.7,bend,[]);
  wall(13.62,22.62,33.32,33.32,bend); wall(16.38,25.38,36.08,36.08,bend);
  wall(13.62,13.62,33.32,36.23,bend); wall(25.38,25.38,33.17,36.08,bend);
  run(15,36.23,42.67,bend,bend);
  across(5.47,16.53,44.2,bend,[]);
  wall(5.62,13.62,42.82,42.82,bend); wall(8.38,16.38,45.58,45.58,bend);
  wall(5.62,5.62,42.82,45.73,bend); wall(16.38,16.38,42.67,45.58,bend);
  run(7,45.73,61.47,bend,pier);
  across(-1.5,8.53,63,pier,[]);
  span(-13,-1.5,60.2,65.8,pier);
  footing(-12.4,-11.8,60.75,65.25,pier); footing(-2.1,-1.5,60.75,65.25,pier);
  wall(-12.85,-12.85,60.35,65.65,pier); wall(8.38,8.38,61.47,64.53,pier);
  for (const i of [-1,1]) {
    wall(-12.85,-1.65,63+i*2.65,63+i*2.65,pier);
    wall(-1.65,5.62,63+i*1.38,63+i*1.38,pier);
  }
  run(7,64.53,103,pier,landing);
  span(4,27,103,116,landing);
  footing(4.26,26.74,103.3,115.7,landing);
  wall(4.15,4.15,103.15,115.85,landing); wall(26.85,26.85,103.15,115.85,landing);
  wall(4.15,5.62,103.15,103.15,landing); wall(8.38,26.85,103.15,103.15,landing);
  wall(4.15,21.12,115.85,115.85,landing); wall(23.88,26.85,115.85,115.85,landing);
  const end = max(landing,H[18]+.48);
  run(22.5,116,146,landing,end);
  run(22.5,146,166,end,south);

  // Return the spur parapets along both shoulders of the wider lookout.
  wall(-1.65,-1.65,60.35,61.62,pier);
  wall(-1.65,-1.65,64.38,65.65,pier);
  wall(37.38,37.38,-63.38,-60.47,arch);
  wall(37.38,37.38,-34.53,-31.62,arch);
  // The open court between the gates. Three low granite steps lead to
  // the wood platform, and a second flight continues out through the hall.
  function step(a,b,c,d,h,low,color) {
    box(a,b,c,d,low,h,color,true);
    flat(a,b,c,d,h,color);
    deck(a,b,c,d,h,h,h-low);
  }
  const fill = [-16,25.85,-13,22];
  box(...fill,court-6,court,ash,true);
  deck(...fill,court,court,6);
  const flat = (a,b,c,d,y,color) => face(point(a,c,y),point(a,d,y),point(b,d,y),point(b,c,y),color);
  flat(-16,25.85,-13,.1,court,paving);
  flat(-16,25.85,18.8,22,court,paving);
  flat(-16,1,.1,18.8,court,paving);
  flat(20.8,25.85,.1,18.8,court,paving);
  flat(1,20.8,.1,18.8,court,0xd5b68a);
  for(const [a,b,c,d] of [[-15.8,22.6,-12.78,-12.78],[-15.8,22.25,21.78,21.78],
    [-15.8,-15.8,-12.78,21.78],[25.65,25.65,-12.78,21.78]]) {
    wall(a,b,c,d,court);
    const i=a===b ? .19 : 0, j=c===d ? .19 : 0;
    box(a-i,b+i,c-j,d+j,court+.87,court+1.02,tile);
  }
  // Stone courses below the earthen wall, down to the lake.
  for(const [a,b,c,d] of [[-16,22.79,-13.06,-12.99],[-16,22.47,21.99,22.06],
    [-16.06,-15.99,-13,22],[25.84,25.91,-13,22]]) {
    box(a,b,c,d,court-.24,court-.05,stone,true);
    box(a,b,c,d,court-1.28,court-1.12,stone,true);
    box(a,b,c,d,court-2.3,court-2.15,stone,true);
  }
  const floor = court+.48;
  step(-12.15,-1.25,-10.55,19.55,floor,court,oak);
  step(-1.25,16.75,-10.55,-2.25,floor,court,stone);
  for (let i=0;i<2;i++) {
    const a=-1.25+i*.39, b=-2.25+i*.39, y=floor-.16*(i+1);
    step(a,a+.39,-2.25,19.55,y,court,stone);
    step(-.47,16.75,b,b+.39,y,court,stone);
    step(-12.54-i*.39,-12.15-i*.39,3.02,5.98,y,court,stone);
  }

  // Frames run along one wall. Deeper sills, mullions and shutters sit
  // in front of the glass. The pavilion leaves the middle of each bay
  // open to the pond, with a carved timber guard below the sight line.
  const column = (a,b,h,t,r) => {
    box(a-r,a+r,b-r,b+r,h,t,oak,true);
    box(a-r-.045,a+r+.045,b-r-.045,b+r+.045,h,h+.21,stone);
    box(a-r-.086,a+r+.086,b-r-.086,b+r+.086,t-.46,t-.24,walnut,true);
  };
  function wallFrame(start,end,offset,count,front,side,open=false) {
    row(start,end,offset,count,front);
    const uv = (l,w) => front ? [offset+w*side,l] : [l,offset+w*side];
    const p = (l,w,h) => point(...uv(l,w),floor+h);
    function strip(s,t,b,h,w,color) {
      face(p(s,w,b),p(t,w,b),p(t,w,h),p(s,w,h),color);
    }
    function beam(s,t,l,r,b,h,color) {
      const [a,c]=uv(s,l),[d,e]=uv(t,r);
      box(Math.min(a,d),max(a,d),Math.min(c,e),max(c,e),floor+b,floor+h,color);
    }
    beam(start-.24,end+.24,-.21,.21,3.08,3.34,walnut);
    beam(start-.24,end+.24,-.25,.25,3.67,3.85,pine);
    strip(start,end,3.33,3.69,0,plaster);
    const gap=(end-start)/count;
    for(let j=0;j<count;j++) {
      const a=start+j*gap, b=a+gap, l=a+.15, r=b-.15;
      if(!open) {
        strip(l,r,0,3.12,-.055,oak);
        strip(l,r,.69,2.66,-.045,j%3?0x394749:0x425355);
        strip(l,r,2.79,3.04,-.04,walnut);
        beam(l,r,-.09,.11,.57,.72,pine);
        for(let k=1;k<4;k++) {
          const s=l+(r-l)*k/4;
          strip(s-.036,s+.036,0,3.08,.024,pine);
        }
      } else {
        for(const [s,t] of [[l,l+.51],[r-.51,r]]) {
          strip(s,t,0,3.1,0,oak);
          strip(s+.05,t-.05,.67,2.8,.013,0x4a3628);
        }
      }
      for (const [s,t] of open ? [[l+.05,l+.46],[r-.46,r-.05]] : [[l,r]]) {
        const n = open ? 3 : 8;
        for (let k=1;k<n;k+=2) {
          const h=s+(t-s)*k/n;
          strip(h-.018,h+.018,.69,2.69,.012,pine);
        }
        for (const h of [1.06,2.26,2.53]) strip(s,t,h,h+.037,.016,pine);
        if (open) {
          // Square returns of the openwork shutter, visible from both sides.
          strip(s,t,.67,2.8,-.014,0x493729);
          for(const k of [s+.1,t-.13]) strip(k,k+.03,.67,2.8,-.026,pine);
          for(const h of [1.06,2.53]) {
            strip(s,t,h,h+.037,-.027,pine);
            strip(s+.08,t-.08,h-.148,h-.119,.016,pine);
            strip(s+.08,s+.11,h-.148,h+.007,.016,pine);
            strip(t-.11,t-.08,h-.148,h+.007,.016,pine);
          }
        }
      }
      if(open) {
        strip(a,b,0,.39,.324,oak);
        for(let k=0;k<4;k++) {
          const s=a+k*gap/4;
          strip(s-.047,s+.047,0,1.03,.357,pine);
          strip(s+.27,s+gap/4-.27,.22,.267,.345,walnut);
        }
      }
    }
    if(open) {
      beam(start,end,.26,.39,.97,1.07,pine);
      beam(start,end,.13,.48,.39,.48,pine);
      const [a,c]=uv(start,.09),[b,d]=uv(end,.46);
      part(Math.min(a,b),max(a,b),Math.min(c,d),max(c,d),floor,floor+1.07);
    }
  }
  const posts = new Set();
  function row(start,end,b,count,acrossV) {
    for(let j=0;j<=count;j++) {
      const k=start+(end-start)*j/count, a=acrossV?b:k, c=acrossV?k:b;
      const id=a.toFixed(2)+','+c.toFixed(2);
      if (posts.has(id)) continue;
      posts.add(id);
      column(a,c,floor,floor+3.86,.16);
      const h=acrossV ? .56 : .2, t=acrossV ? .2 : .56;
      // Shoulder blocks enter the fascia and the beam below.
      box(a-h,a+h,c-t,c+t,floor+3.54,floor+3.76,oak,true);
      if (c>2.8) part(a-.17,a+.17,c-.17,c+.17,floor,floor+3.86);
    }
  }
  // Closed reading rooms, then the unobstructed transverse passage
  // between Yeonhwadang and the four bays of Yeonhwaru.
  part(-11.5,-1.9,-9.9,2.9,floor,floor+3.85);
  part(-1.9,16.1,-9.9,-2.9,floor,floor+3.85);
  wallFrame(-11.5,-1.9,-9.9,3,false,-1);
  wallFrame(-1.9,16.1,-9.9,6,false,-1);
  wallFrame(-1.9,16.1,-2.9,6,false,1);
  wallFrame(-9.9,-2.9,16.1,2,true,1);
  wallFrame(-9.9,2.9,-11.5,4,true,-1);
  wallFrame(-2.9,2.9,-1.9,2,true,1);
  wallFrame(-11.5,-1.9,2.9,3,false,1);
  wallFrame(6.1,18.9,-1.9,4,true,1,true);
  wallFrame(6.1,18.9,-11.5,4,true,-1,true);
  wallFrame(-11.5,-1.9,18.9,3,false,1,true);
  for (const a of [-11.5,-1.9]) box(a-.2,a+.2,2.88,6.12,floor+2.98,floor+3.85,walnut);
  // The existing building name, drawn as strokes on the lintel.
  box(-1.72,-1.57,3.12,5.88,floor+2.91,floor+3.57,shade);
  const ring = [1,1,2,0,4,0,5,1,5,4,4,5,2,5,1,4,1,1];
  lettering('연화정도서관',{
    연:[ring,[9,0,9,7],[6,1,9,1],[6,4,9,4],[2,7,2,10,10,10]],
    화:[[2,0,4,0],[0,2,6,2],[1,4,2,3,4,3,5,4,5,5,4,6,2,6,1,5,1,4],[3,6,3,9],[0,9,6,9],[8,0,8,10],[8,5,10,5]],
    정:[[0,0,6,0],[3,0,3,2,0,5],[3,2,6,5],[6,2,9,2],[9,0,9,5],[2,7,3,6,8,6,9,7,9,9,8,10,3,10,2,9,2,7]],
    도:[[9,0,1,0,1,5,9,5],[5,5,5,9],[0,9,10,9]],
    서:[[3,0,3,4,0,9],[3,4,6,9],[5,4,9,4],[9,0,9,10]],
    관:[[0,0,5,0,5,4],[0,6,6,6],[2,3,2,6],[8,0,8,7],[8,3,10,3],[2,8,2,10,10,10]],
  },(s,h)=>point(-1.56,4.5-s*.033,floor+3.24-h*.039),face,white);
  // Paljak roofs. The upper pitch ends in a timber-framed gable, while
  // the lower hip fans out to the four lifted corners. Thin ribs follow
  // the three pitches instead of slicing through the concave surface.
  function roof(a,b,alongV,L,R,y,rise,rows) {
    const p=(s,t,h) => alongV ? point(a+t,b+s,h) : point(a+s,b+t,h);
    const end = q => L-2.38*Math.min(1,(1-q)/.48);
    const level = (q,t) => y+rise*(1-q)**1.32+(.27+.37*q)*t**4;
    const lipAt = (s,t,q,h=0) => p(s*end(q),t*q*R,level(q,s)+h);
    const pitch = [0,.52,.79,1], n=10;
    const low = (p,h) => [p[0],p[1]-h,p[2]];
    function fascia(A,B) {
      face(A,B,low(B,.21),low(A,.21),shade);
      face(low(A,.21),low(B,.21),low(B,.37),low(A,.37),oak);
    }
    for(let j=0;j<n;j++) {
      const l=2*j/n-1,r=2*(j+1)/n-1;
      for(const side of [-1,1]){
        for(let k=0;k<3;k++) {
          const q=pitch[k], w=pitch[k+1];
          const A=lipAt(l,side,q),B=lipAt(r,side,q),C=lipAt(r,side,w),D=lipAt(l,side,w);
          face(A,B,C,D,tile);
          if (k===2) {
            fascia(D,C);
            face(low(D,.37),low(C,.37),low(B,.29),low(A,.29),walnut);
          }
          // Interpolate each field of cap tiles on the same ruled panel.
          const line=(s,t,h) => p(s*end(t),side*t*R,
            level(t,l)+(level(t,r)-level(t,l))*(s-l)/(r-l)+h);
          for(let i=0;i<rows;i++) {
            const m=l+(r-l)*(i+.5)/rows,d=.044/L;
            face(line(m-d,q,.024),line(m+d,q,.024),line(m+d,w,.024),line(m-d,w,.024),lip);
            if(k===2) face(line(m-d,w,.024),line(m+d,w,.024),line(m+d,w,-.1),line(m-d,w,-.1),lip);
          }
        }
        face(p(l*end(0),side*.14,level(0,l)-.1),p(r*end(0),side*.14,level(0,r)-.1),
          p(r*end(0),side*.14,level(0,r)+.21),p(l*end(0),side*.14,level(0,l)+.21),shade);
      }
      face(p(l*end(0),-.14,level(0,l)+.21),p(r*end(0),-.14,level(0,r)+.21),
        p(r*end(0),.14,level(0,r)+.21),p(l*end(0),.14,level(0,l)+.21),lip);
    }
    for(const side of [-1,1]) {
      const g=side*end(0), peak=level(0,1), base=level(.52,1), e=R*.52;
      const left=p(g,-e,base),right=p(g,e,base),top=p(g,0,peak);
      face(left,right,top,top,plaster);
      // Horizontal bands below the bargeboards follow the shrinking gable.
      for(let k=1;k<=4;k++) {
        const z=base+k*.205, wide=e*(peak-z)/(peak-base)-.55, x=g+side*.032;
        face(p(x,-wide,z),p(x,wide,z),p(x,wide,z+.055),p(x,-wide,z+.055),ash);
      }
      for(const sign of [-1,1]) {
        const A=p(g+side*.08,sign*e,base),B=p(g+side*.08,0,peak);
        face(A,B,low(B,.22),low(A,.22),walnut);
        for(let k=1;k<3;k++) {
          const q=pitch[k], w=pitch[k+1];
          const ridge=t=>p(side*end(t),sign*R*t,level(t,1)+.12);
          const edge=t=>p(side*end(t)-side*.22,sign*R*t,level(t,1)-.025);
          face(edge(q),ridge(q),ridge(w),edge(w),lip);
        }
      }
      for(let j=0;j<8;j++) {
        const l=j/4-1,r=l+.25;
        const hip=(t,q) => p(side*end(q),t*R*q,level(q,1)-.37*(1-t*t)*(q-.52)/.48);
        for(let k=1;k<3;k++) {
          const q=pitch[k],w=pitch[k+1],A=hip(l,q),B=hip(r,q),C=hip(r,w),D=hip(l,w);
          face(A,B,C,D,tile);
          const rib=(a,b,t) => a.map((value,i)=>value+(b[i]-value)*t+(i===1 ? .022 : 0));
          for (const t of [.25,.75]) {
            face(rib(A,B,t-.028),rib(A,B,t+.028),rib(D,C,t+.028),rib(D,C,t-.028),lip);
          }
          if(k===2) {
            fascia(D,C);
            face(low(D,.37),low(C,.37),low(B,.3),low(A,.3),walnut);
          }
        }
      }
    }
    const A=alongV?R:L,B=alongV?L:R;
    flat(a-A+1.68,a+A-1.68,b-B+1.68,b+B-1.68,y-.06,walnut);
    part(a-A,a+A,b-B,b+B,y-.36,y+rise+.24);
  }
  roof(-6.7,4.5,true,16.75,6.98,floor+3.97,2.94,6);
  roof(6.3,-6.4,false,12.1,5.58,floor+3.92,2.55,4);

  // Paired timber gates mark the way across the court, on the bridge axis.
  for(const [a,b] of [[24.32,-12.5],[24,21.5]]) {
    for(const side of [-1,1]) for(const i of [-1,1]) {
      const s=a+1.42*side, t=b+.46*i;
      column(s,t,court,court+3,.14);
      part(s-.15,s+.15,t-.15,t+.15,court,court+3);
    }
    box(a-1.95,a+1.95,b-.68,b+.68,court+2.63,court+3.05,walnut);
    part(a-1.95,a+1.95,b-.68,b+.68,court+2.63,court+4.1);
    box(a-2.11,a+2.11,b-.8,b+.8,court+2.98,court+3.15,pine);
    box(a-2.18,a+2.18,b-1.17,b+1.17,court+3.15,court+3.32,walnut);
    for (const sign of [-1,1]) {
      const x=a+sign*2.115, top=point(x,b,court+4.29);
      face(point(x,b-1.51,court+3.32),point(x,b+1.51,court+3.32),top,top,plaster);
    }
    for (const side of [-1,1]) for(let i=-3;i<3;i++) {
      const p=(s,t,r=0)=>point(a+s*.795,b+t*side,court+4.1-t*.61+.032*s*s+r);
      const A=p(i,0),B=p(i+1,0),C=p(i+1,1.64),D=p(i,1.64);
      face(A,B,C,D,tile);
      face(D,C,p(i+1,1.64,-.19),p(i,1.64,-.19),shade);
      face(p(i,0,-.19),p(i+1,0,-.19),p(i+1,1.64,-.19),p(i,1.64,-.19),oak);
      face(p(i,0,.11),p(i+1,0,.11),p(i+1,.14,-.01),p(i,.14,-.01),shade);
      for(let j=0;j<3;j++) {
        const s=i+(j+.5)/3;
        face(p(s-.06,0,.028),p(s+.06,0,.028),p(s+.06,1.64,.028),p(s-.06,1.64,.028),lip);
      }
    }
  }
  const result = finish();
  result.mesh.position.y = datum;
  result.axis = [-v,u];
  result.fill = fill;
  return result;
}
