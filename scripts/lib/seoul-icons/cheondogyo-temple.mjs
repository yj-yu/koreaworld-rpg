// Cheondogyo Central Temple (1921) in Gyeongun-dong.
// The plan is the mapped OpenStreetMap outline, squared and centred on the tower
// (walls move by less than a metre). The heights and parts of the front were
// measured on one photograph of the south side: its camera was solved from the
// mapped width of the front, 22.4 m, so they are good to about 5 percent.
// Published: granite footing, red brick, a roof without inner columns, 212 pyeong.
// Estimates: the hall behind the tower (eaves, ridge, windows, buttresses), the
// rear faces of the tower, brick and stone tones, and which rooms are lit.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,abs,hypot,cos,sin,sqrt,PI}=Math;

// Middle of the front wall, and the way to the right of a person who faces it.
const C=[691.4,-946.65], E=[.99268,-.12073];
// a: metres to the right of the axis. b: metres towards the viewer from the front wall.
const plan=(a,b)=>[C[0]+a*E[0]-b*E[1],C[1]+a*E[1]+b*E[0]];

// Heights above the forecourt.
const HALL={w:9.5,from:-7.2,to:-34.2,plinth:2.9,eave:9.6,ridge:14};
const REAR={w:7.45,to:-37.85,h:8.3};
const S=3.42, AXIS=-3.52; // half the side of the tower, and its middle behind the front

export function place(heightAt) {
  const x=690,z=-965,dem=heightAt(x,z),base=37.6,rel=v=>fix(v-dem);
  const at=([a,b])=>plan(a,b).map((v,i)=>fix(v-[x,z][i]));
  const lot=[[-7,-32],[7,-32],[7,-9],[-7,-9]].map(p=>plan(...p).map(fix));
  const [px,pz]=plan(0,AXIS).map(fix);
  return {
    id:'cheondogyo-temple',near:700,name:'천도교 중앙대교당',english:'Cheondogyo Central Temple',gu:'종로구',
    x,z,h:rel(base+34.9),r:48,
    levels3:{ground:rel(base)},
    front:[[-11.18,-7.2],[11.18,-7.2],[11.18,0],[-11.18,0]].map(at),
    tower:[[-S,AXIS-S],[S,AXIS-S],[S,AXIS+S],[-S,AXIS+S]].map(at),
    porch:[[-4.4,0],[4.4,0],[4.4,.92],[-4.4,.92]].map(at),
    blocks:[-1,1].map(s=>[s*3.66-.82,s*3.66+.82]).map(([l,r])=>[[l,.9],[r,.9],[r,2.9],[l,2.9]].map(at)),
    hall:[[-HALL.w,HALL.to],[HALL.w,HALL.to],[HALL.w,HALL.from],[-HALL.w,HALL.from]].map(at),
    rear:[[-REAR.w,REAR.to],[REAR.w,REAR.to],[REAR.w,HALL.to],[-REAR.w,HALL.to]].map(at),
    tile:'1_-2',
    parcels:[{index:313,was:20,h:7,tint:[126,78,62],at:[683.09,-969.08],key:'a50be855fe4893dae242128abc708c6733e8e32e348078589b896199f818f20b',pts:lot}],
    hidden:[{index:314,key:'3b2ca9da2160786f8c58442804f518608f086cfbc58e42490c0270bc868de70a'}],
    pins:[{x:px,z:pz,h:35,name:'천도교 중앙대교당',english:'Cheondogyo Central Temple'}],
  };
}

// The seven characters of the board beside the door, brush strokes on a 16 unit grid.
const hanja={
  天:'32 c2/17 e7/72 77 5b 2e/77 9b de',
  道:'62 73/b1 a3/54 e4/76 76/66 d6 dc 6c 66/68 d8/6a da/12 33/16 36 3b 1d/3b 6e ee',
  敎:'13 63/40 46/16 76/71 27/29 69 4b/4a 4d 3e/1c 6b/a1 85/93 e3/c3 b8 7e/95 b9 ed',
  中:'23 d3 da 2a 23/80 8f',
  央:'34 c4 c9/34 39/71 79 5c 2f/19 e9/89 ac df',
  大:'15 e5/71 75 5a 2e/76 9a de',
  堂:'80 83/41 53/c1 b3/26 24 d4 d6/56 b6 b9 59 56/8a 8e/3c dc/1f ef',
};

export async function build(site) {
  const k=kit(site,[
    ['trim',[190,179,156]],['trimlow',[158,147,126]],['gutter',[124,122,117]],['iron',[40,39,40]],['lamp',[96,84,62],[255,196,112]],
    ['copper',[126,140,122]],['verdigris',[82,96,86]],['bronze',[92,74,64]],['bronze2',[80,64,56]],['board',[150,96,68]],['ink2',[26,22,20]],
    ['brickdark',[84,50,40]],['joint',[116,108,94]],
  ],.82,512), {cell,uv,png,face,detail}=k;
  const G=site.levels3.ground;

  // Brick: 20 bricks by 48 courses, 4.2 m by 3.36 m. The bond closes on all edges.
  for(let n=0;n<2;n++)cell('brick'+n,0,n*197,264,196,(u,v,i,j)=>{
    const row=floor(j/4), t=(i+row%2*6.5)%260, b=floor(t/13), joint=j%4===3||floor(t)%13===0;
    const tone=hash(b+n*40,row), hue=hash(b+90,row+n*7);
    let day=mix([119,80,67],[131,90,75],tone);
    if(hue>.94)day=mix(day,[88,54,46],.4);
    if(hue<.05)day=mix(day,[158,102,78],.35);
    if(joint)day=mix(day,[158,130,112],.5);
    return pair(day,[6,4,3]);
  });
  // Granite ashlar, 7.5 m by 3.75 m.
  cell('granite',268,0,240,124,(u,v,i,j)=>{
    const row=floor(j/20), w=[47.2,39.34,59][row%3], t=(i+row*21)%236, b=floor(t/w), joint=j%20===0||t%w<1;
    const c=mix([172,162,141],[191,181,160],hash(b+row*9,row)), g=.965+.07*hash(i,j);
    const stain=.06*max(0,hash(floor(i/5),2)-.55)*(1-v);
    return pair(joint?c.map(v=>v*.79):mix(c.map(v=>v*g),[164,132,92],stain*4),[7,6,5]);
  });
  const white=[202,203,198], lampAt=(u,v)=>mix([232,190,128],[132,98,60],abs(u-.5)*1.1+v*.35);
  const paneDay=(u,v)=>mix([92,106,112],[50,60,64],.55*v+.45*u);
  // Arched window of the wings: a ring in the head, a casement with three rows of panes.
  for(let n=0;n<2;n++)cell('win'+n,392+n*58,128,56,116,(u,v,i,j)=>{
    const X=(u-.5)*1.28, Y=(1-v)*2.7, head=2.06, r=hypot(X,Y-2.2);
    const bar=abs(X)>.585||Y<.09||abs(Y-1.92)<.055||(Y<1.9?abs(X)<.05||abs(Y-.62)<.018||abs(Y-1.25)<.018:abs(r-.36)<.045||r<.36&&(abs(X)<.018||abs(Y-2.2)<.018)||hypot(X,Y-head)>.585);
    const blind=Y<1.9&&(n?X>.05:abs(X)<.3);
    return pair(bar?white:blind?mix(paneDay(u,v),[150,154,142],.6):paneDay(u,v),bar?(n?[92,72,48]:[12,12,12]):n?lampAt(u,v):[8,11,15]);
  });
  // The great window: a wheel in the middle, small rings along the edge.
  cell('great',268,128,120,166,(u,v)=>{
    const X=(u-.5)*2.5, Y=(1-v)*3.45, cy=2.02, r=hypot(X,Y-cy), t=.032;
    let bar=abs(r-.74)<t+.01||abs(r-.22)<t||r>.22&&r<.74&&(abs(X)<t||abs(Y-cy)<t)||Y<.07;
    if(Y<cy&&abs(abs(X)-.76)<t||Y<1.28&&abs(X)<t||abs(Y-1.26)<t&&abs(X)<.76)bar=true;
    for(let q=0;q<=6;q++){const a=q*PI/6;if(abs(hypot(X-cos(a)*.99,Y-2.2-sin(a)*.99)-.21)<t)bar=true;}
    for(const y of [.3,.95,1.58])if(abs(hypot(abs(X)-.99,Y-y)-.21)<t)bar=true;
    if(abs(X)>1.21||Y>2.2&&hypot(X,Y-2.2)>1.2)bar=true;
    const glass=mix([98,112,120],[54,64,68],.6*v+.4*u);
    return pair(bar?[208,209,204]:glass,bar?[96,76,50]:mix([226,184,122],[120,86,50],hypot(X,Y-1.7)/2.2));
  });
  cell('triple',268,298,100,104,(u,v)=>{
    const X=(u-.5)*2.5,Y=(1-v)*2.6, m=abs(abs(X)-.62)<.025, bar=abs(X)>1.2||Y<.07||Y>2.53||abs(Y-1.72)<.05||abs(X)<.07||m||abs(Y-.6)<.018||abs(Y-1.15)<.018;
    const blind=abs(X)<.6; return pair(bar?white:blind?mix(paneDay(u,v),[158,162,150],.5):paneDay(u,v),bar?[84,66,44]:lampAt(u,v));
  });
  for(let n=0;n<2;n++)cell('slim'+n,392+n*30,248,28,96,(u,v)=>{
    const X=(u-.5)*.6,Y=(1-v)*1.9, bar=abs(X)>.255||Y<.07||abs(X)<.025||abs(Y-1.32)<.03||abs(Y-.66)<.016||Y>1.6&&hypot(X,Y-1.6)>.25;
    return pair(bar?white:paneDay(u,v),bar?(n?[80,64,42]:[11,11,11]):n?lampAt(u,v):[8,11,15]);
  });
  for(let n=0;n<2;n++)cell('low'+n,456,248+n*50,52,48,(u,v)=>{
    const X=(u-.5)*1.2,Y=(1-v)*2.1, bar=abs(X)>.55||Y<.07||Y>2.03||abs(Y-1.52)<.045||abs(X)<.04&&Y<1.5||Y>1.55&&abs(abs(X)-.19)<.018||Y<1.5&&(abs(Y-.5)<.018||abs(Y-1)<.018);
    return pair(bar?white:mix([66,76,82],[34,40,44],v),bar?(n?[88,68,44]:[11,11,11]):n?lampAt(u,v):[8,10,14]);
  });
  // Tall windows of the hall.
  for(let n=0;n<2;n++)cell('tall'+n,372+n*62,348,60,144,(u,v)=>{
    const X=(u-.5)*1.7,Y=(1-v)*4.3, r=hypot(X,Y-3.45), bar=abs(X)>.79||Y<.09||abs(Y-3.4)<.05||abs(Y-2.2)<.035||Y<3.4&&(abs(X)<.05||abs(abs(X)-.42)<.018||abs(Y%.55-.27)<.018)||Y>3.4&&(abs(r-.42)<.04||r>.79||r<.42&&(abs(X)<.018||abs(Y-3.45)<.018));
    return pair(bar?white:paneDay(u,v),bar?(n?[92,72,48]:[12,12,12]):n?lampAt(u,v):[8,11,15]);
  });
  // Dark tiles of the hall, pale metal of the wings, bronze sheets of the dome.
  cell('tiles',0,396,88,92,(u,v,i,j)=>{const c=mix([64,65,68],[82,83,85],hash(floor(i/7),floor(j/11)));return pair(j%11===10||i%7===0?c.map(v=>v*.74):c,[4,4,5]);});
  cell('seam',92,396,88,92,(u,v,i,j)=>{const c=mix([126,128,127],[142,144,142],hash(floor(i/14),floor(j/44)));return pair(i%14===0?[96,98,98]:i%14===1?[160,162,160]:c,[5,5,6]);});
  cell('leaf',184,396,48,92,(u,v)=>{const X=u*3%1,Y=v*7%1,e=min(X,1-X,Y*.9,(1-Y)*.9);return pair(e<.1?[104,102,90]:e<.2?(X<.5?[62,62,54]:[118,116,102]):[88,87,76],[34,28,20]);});
  cell('check',236,404,56,30,(u,v,i,j)=>pair((floor(i/5.2)+floor(j/5.2))%2?[184,173,150]:[116,68,53],[5,4,4]));
  cell('lobby',236,438,56,40,(u,v)=>pair(mix([26,24,24],[42,37,34],v),mix([88,62,36],[196,142,82],v)));
  const T=(name,u,v)=>{const q=uv(name);return [q[0][0]+(q[2][0]-q[0][0])*u,q[0][1]+(q[1][1]-q[0][1])*v];};
  const TILE={brick:[4.2,3.36],granite:[7.5,3.75],tiles:[3.4,3.6],seam:[3.2,3.4]};

  // One flat polygon facing out: triangles with a guard against slivers.
  const world=(a,y,b)=>{const [x,z]=plan(a,b);return [x,G+y,z];};
  const emit=(pts,uvs,out)=>{
    for(let i=1;i+1<pts.length;i++){
      const t=[pts[0],pts[i],pts[i+1]], [p,q,r]=t, u=q.map((v,n)=>v-p[n]), w=r.map((v,n)=>v-p[n]);
      const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]], A=hypot(...n);
      const L=max(hypot(...u),hypot(...w),hypot(...q.map((v,m)=>v-r[m])));
      if(A/L<.013)continue;
      const s=n[0]*out[0]+n[1]*out[1]+n[2]*out[2], c=[uvs[0],uvs[i],uvs[i+1]];
      if(s>0)face(t,c);else face([p,r,q],[c[0],c[2],c[1]]);
    }
  };
  const clip=(poly,axis,at,keep)=>{ // keep=1 keeps values above at
    const res=[];
    poly.forEach((p,i)=>{
      const q=poly[(i+1)%poly.length], a=(p[axis]-at)*keep, b=(q[axis]-at)*keep;
      if(a>=0)res.push(p);
      if(a>0&&b<0||a<0&&b>0){const t=a/(a-b);res.push(p.map((v,n)=>v+(q[n]-v)*t));}
    });
    return res;
  };
  // A convex polygon in its own plane, u and v in metres, cut along the tiles of the drawing.
  const sheet=(pts,to,out,tex,shift=0)=>{
    if(!TILE[tex]){const c=T(tex,.5,.5);emit(pts.map(p=>to(...p)),pts.map(()=>c),out);return;}
    const [w,h]=TILE[tex], us=pts.map(p=>p[0]+shift), vs=pts.map(p=>p[1]), moved=pts.map(p=>[p[0]+shift,p[1]]);
    for(let i=floor(min(...us)/w+1e-6);i*w<max(...us)-1e-4;i++)for(let j=floor(min(...vs)/h+1e-6);j*h<max(...vs)-1e-4;j++){
      let q=clip(clip(moved,0,i*w,1),0,(i+1)*w,-1); q=clip(clip(q,1,j*h,1),1,(j+1)*h,-1);
      if(q.length<3)continue;
      const name=tex==='brick'?'brick'+(hash(i+31,j+7)>.5?1:0):tex;
      emit(q.map(([u,v])=>to(u-shift,v)),q.map(([u,v])=>T(name,u/w-i,v/h-j)),out);
    }
  };
  // Four ways to look at the building: 0 south front, 1 east, 2 north, 3 west.
  // m runs to the right as seen, y up, d out of the wall. The origin is in plan metres.
  const frame=(a0,b0,way)=>{
    const [r,o]=[[[1,0],[0,1]],[[0,-1],[1,0]],[[-1,0],[0,-1]],[[0,1],[-1,0]]][way];
    const p=(m,y,d=0)=>world(a0+r[0]*m+o[0]*d,y,b0+r[1]*m+o[1]*d);
    const dir=(m,y,d)=>{const [x,z]=plan(r[0]*m+o[0]*d,r[1]*m+o[1]*d);return [x-C[0],y,z-C[1]];};
    const f={p,dir,shift:way*1.7};
    f.poly=(pts,d,tex)=>sheet(pts,(m,y)=>p(m,y,d),dir(0,0,1),tex,f.shift);
    f.rect=(l,r,y,Y,d,tex)=>{if(r-l>.012&&Y-y>.012)f.poly([[l,y],[r,y],[r,Y],[l,Y]],d,tex);};
    f.pic=(l,r,y,Y,d,name)=>emit([p(l,y,d),p(r,y,d),p(r,Y,d),p(l,Y,d)],[T(name,0,0),T(name,1,0),T(name,1,1),T(name,0,1)],dir(0,0,1));
    // A side wall at m that looks to the right (s=1) or left (s=-1).
    f.side=(m,y,Y,d,D,s,tex)=>sheet([[d,y],[D,y],[D,Y],[d,Y]],(u,v)=>p(m,v,u),dir(s,0,0),tex);
    f.flat=(l,r,d,D,y,s,tex)=>sheet([[l,d],[r,d],[r,D],[l,D]],(u,v)=>p(u,y,v),dir(0,s,0),tex);
    f.box=(l,r,y,Y,d,D,tex,{top=tex,under=true,ends=3,back=false}={})=>{
      f.rect(l,r,y,Y,D,tex); if(back)sheet([[l,y],[r,y],[r,Y],[l,Y]],(m,v)=>p(m,v,d),dir(0,0,-1),tex);
      if(ends&1)f.side(l,y,Y,d,D,-1,tex); if(ends&2)f.side(r,y,Y,d,D,1,tex);
      if(top)f.flat(l,r,d,D,Y,1,top); if(under)f.flat(l,r,d,D,y,-1,tex);
    };
    // A moulding: points [out, height] from the foot up. ml, mr mitre the ends.
    f.run=(l,r,line,tex,ml=0,mr=0,caps=false)=>{
      for(let i=1;i<line.length;i++){
        const [d,y]=line[i-1],[D,Y]=line[i], c=TILE[tex]?null:T(tex,.5,.5);
        const q=[[l-ml*d,y,d],[r+mr*d,y,d],[r+mr*D,Y,D],[l-ml*D,Y,D]], v0=y/3.75, v1=Y/3.75;
        emit(q.map(v=>p(...v)),c?[c,c,c,c]:[[l,y],[r,y],[r,Y],[l,Y]].map(([m,h])=>T(tex,(m+12)/24%1,h/4%1)),dir(0,-(D-d),Y-y));
      }
      if(caps)for(const [m,s] of [[l,-1],[r,1]])emit(line.map(([d,y])=>p(m,y,d)),line.map(()=>T(tex,.5,.5)),dir(s,0,0));
    };
    // A wall with openings side by side: {c, w half width, b foot, s spring, rev depth, pic, arch}.
    f.wall=(l,r,y,Y,d,tex,holes=[])=>{
      let x=l;
      for(const h of [...holes].sort((a,b)=>a.c-b.c)){
        const {c,w,b,s,rev=.3,pic,arch=true,n=8,inner='brickdark',v0=0}=h;
        f.rect(x,c-w,y,Y,d,tex); f.rect(c-w,c+w,y,b,d,tex); x=c+w;
        const ring=arch?Array.from({length:n+1},(_,i)=>[c-w*cos(i*PI/n),s+w*sin(i*PI/n)]):[[c-w,s],[c+w,s]];
        for(let i=1;i<ring.length;i++)f.poly([ring[i-1],ring[i],[ring[i][0],Y],[ring[i-1][0],Y]],d,tex);
        const edge=[[c-w,b],...ring,[c+w,b]], top=s+(arch?w:0), g=T(inner,.5,.5);
        for(let i=0;i<edge.length;i++){
          const [P,Q]=[edge[i],edge[(i+1)%edge.length]], mid=[(P[0]+Q[0])/2-c,(P[1]+Q[1])/2-(b+top)/2];
          let nx=-(Q[1]-P[1]),ny=Q[0]-P[0]; if(nx*mid[0]+ny*mid[1]>0){nx=-nx;ny=-ny;}
          emit([p(...P,d),p(...Q,d),p(...Q,d-rev),p(...P,d-rev)],[g,g,g,g],dir(nx,ny,0));
        }
        if(pic)emit(edge.map(q=>p(...q,d-rev)),edge.map(([m,q])=>T(pic,(m-c+w)/(2*w),v0+(1-v0)*(q-b)/(top-b))),dir(0,0,1));
      }
      f.rect(x,r,y,Y,d,tex);
    };
    // Wedge stones round an arch, brick between them. from and to in degrees from the left spring.
    f.stones=(c,s,r,R,d,n,tex='trim',a0=0,a1=180,share=.5)=>{
      const step=(a1-a0)/(n-1+share)*PI/180;
      for(let i=0;i<n;i++){
        const a=a0*PI/180+i*step,b=a+step*share, q=(t,v)=>[c-v*cos(t),s+v*sin(t)];
        f.poly([q(a,r),q(b,r),q(b,R),q(a,R)],d,tex);
      }
    };
    // A flat ring between two radii with a rounded or stepped jamb below the spring.
    f.arch=(c,s,r,R,d,n,tex,foot=null)=>{
      for(let i=0;i<n;i++){const a=i*PI/n,b=(i+1)*PI/n,q=(t,v)=>[c-v*cos(t),s+v*sin(t)];f.poly([q(a,r),q(b,r),q(b,R),q(a,R)],d,tex);}
      if(foot!=null){f.rect(c-R,c-r,foot,s,d,tex);f.rect(c+r,c+R,foot,s,d,tex);}
    };
    // The inner (s=-1) or outer (s=1) face of an arch, from depth d to D.
    f.soffit=(c,s,R,d,D,n,tex,foot,way)=>{
      const pts=Array.from({length:n+1},(_,i)=>[c-R*cos(i*PI/n),s+R*sin(i*PI/n)]);
      if(foot!=null){pts.unshift([c-R,foot]);pts.push([c+R,foot]);}
      const g=T(tex,.5,.5);
      for(let i=1;i<pts.length;i++){
        const [P,Q]=[pts[i-1],pts[i]], mx=(P[0]+Q[0])/2-c, my=max(0,(P[1]+Q[1])/2-s);
        emit([p(...P,d),p(...Q,d),p(...Q,D),p(...P,D)],[g,g,g,g],dir(way*mx,way*my,0));
      }
    };
    return f;
  };
  const F=frame(0,0,0);
  let seed=0; const lit=(name,p=.36)=>name+(hash(++seed,11)<p?1:0);

  // Rounded granite footing of the wings.
  const foot=[[.1,-3],[.1,1.12],[.16,1.16],[.3,1.26],[.35,1.44],[.3,1.62],[.16,1.73],[.1,1.76],[.1,1.98],[0,2.04]];
  const upper=(c,w=.64)=>({c,w,b:6.62,s:9.3-w,rev:.22,pic:lit('win')});
  const lower=(c,w=.6)=>({c,w,b:2.09,s:4.2,rev:.28,pic:lit('low'),arch:false});
  const lintel=(f,c,w,d)=>{for(const [a,b] of [[-1.3,-.78],[-.22,.22],[.78,1.3]])f.poly([[c+a*w*.86,4.2],[c+b*w*.86,4.2],[c+b*w,4.6],[c+a*w,4.6]],d,'trim');};
  const sill=(f,l,r,d,ml=0,mr=0)=>{
    f.box(l-ml*.2,r+mr*.2,6.36,6.62,d,d+.2,'trim');
    f.box(l,r,6.12,6.2,d,d+.05,'trim',{under:false});
    detail(()=>{const n=round((r-l)/.2);for(let i=0;i<n;i++){const m=l+(i+.25)*(r-l)/n;f.box(m,m+(r-l)/n*.5,6.2,6.36,d,d+.12,'trim',{top:false});}});
  };
  const round=Math.round;
  for(const s of [-1,1]){
    const span=(a,b)=>s>0?[a,b]:[-b,-a], W=-.4;
    // Wing between the tower and the corner pier.
    {const [l,r]=span(S,9.88);
      F.wall(l,r,1.9,5.2,W,'brick',[lower(s*8.6),lower(s*6)]); F.wall(l,r,5.2,11.24,W,'brick',[upper(s*5.95),upper(s*8.6)]);
      F.run(l,r,foot.map(([d,y])=>[d+W+.05,y]),'granite');
      for(const c of [5.95,8.6]){F.stones(s*c,8.66,.66,1.06,W+.03,7,'trim',-9,189,.5);lintel(F,s*(c===5.95?6:c),.6,W+.03);}
      sill(F,...span(4.32,9.88),W);
      // Cornice: small arches, a stone course, the gutter.
      const [a,b]=span(4,9.88), n=11, w=(b-a)/n;
      F.rect(a,b,10.98,11.24,W+.16,'trim');F.flat(a,b,W,W+.16,11.24,1,'trim');
      for(let i=0;i<n;i++){
        const c=a+(i+.5)*w, h=.17, y=10.72, N=5, P=Array.from({length:N+1},(_,q)=>[c-h*cos(q*PI/N),y+h*sin(q*PI/N)]);
        F.rect(a+i*w,c-h,10.72,10.98,W+.16,'trim');F.rect(c+h,a+(i+1)*w,10.72,10.98,W+.16,'trim');
        for(let q=1;q<=N;q++)F.poly([P[q-1],P[q],[P[q][0],10.98],[P[q-1][0],10.98]],W+.16,'trim');
        detail(()=>{for(let q=1;q<=N;q++)emit([F.p(...P[q-1],W),F.p(...P[q],W),F.p(...P[q],W+.16),F.p(...P[q-1],W+.16)],Array(4).fill(T('trimlow',.5,.5)),F.dir(c-(P[q-1][0]+P[q][0])/2,-1,0));
          F.box(a+i*w,c-h,10.6,10.72,W,W+.16,'trim',{top:false,ends:0});F.box(c+h,a+(i+1)*w,10.6,10.72,W,W+.16,'trim',{top:false,ends:0});});
      }
      F.run(a,b,[[W+.16,11.24],[W+.3,11.32],[W+.3,11.46],[W+.36,11.5],[W+.36,11.6]],'trim');
      F.run(a,b,[[W+.3,11.6],[W+.46,11.68],[W+.46,11.92],[W+.2,11.92]],'gutter');
    }
    // Corner pier, its bands and coping, and the gabled end wall.
    {const [l,r]=span(9.88,11.18);
      F.rect(l,r,1.9,11.5,0,'brick'); F.side(s*9.88,1.9,11.5,-.4,0,-s,'brick');
      F.run(l,r,foot,'granite',s<0?1:0,s>0?1:0,true); F.side(s*9.88,-3,1.98,-.4,.12,-s,'granite');
      for(const [y,Y] of [[10.32,10.56],[10.86,11.1]])F.box(...span(9.86,11.205),y,Y,-.42,.025,'trim',{ends:s>0?1:2});
      F.box(...span(9.78,11.3),11.5,11.82,-1.3,.1,'trim');
      for(const m of [10.15,10.62]){const q=s*m;F.box(q-.07,q+.07,11.8,13.1,-.72,-.58,'iron',{back:true});F.box(q-.1,q+.1,12.98,13.12,-.75,-.55,'iron',{back:true});}
    }
    const e=frame(s*11.18,-3.6,s>0?1:3), lm=-3.6, rm=3.6; // the end wall is 7.2 m long
    // z: metres behind the front. The gable covers the first 5.9 m, a flat strip joins the hall.
    const at=z=>s>0?z-3.6:3.6-z, W1=[at(2.05),at(3.85)], pts=q=>q.map(([z,y])=>[at(z),y]);
    e.wall(lm,rm,1.9,5.2,0,'brick',W1.map(c=>lower(c,.48)));
    e.wall(lm,rm,5.2,10.4,0,'brick',W1.map(c=>upper(c,.48)));
    e.poly(pts([[0,10.4],[5.9,10.4],[5.9,11.4],[2.95,13],[0,11.5]]),0,'brick'); e.poly(pts([[5.9,10.4],[7.2,10.4],[7.2,11.4],[5.9,11.4]]),0,'brick');
    e.run(lm,rm,foot,'granite',1,1);
    for(const c of W1){e.stones(c,8.82,.5,.86,.03,6,'trim',-9,189,.5);lintel(e,c,.48,.03);sill(e,c-.7,c+.7,0);}
    // Stone bands turn the corner a little way.
    for(const [y,Y] of [[10.32,10.56],[10.86,11.1]]){const [a,b]=s>0?[lm,lm+.24]:[rm-.24,rm];e.box(a,b,y,Y,0,.025,'trim');}
    for(const line of [[[-.1,11.5],[2.95,13.06]],[[2.95,13.06],[5.95,11.42]],[[5.95,11.42],[7.25,11.42]]]){ // coping
      const [A,B]=pts(line),t=.26,g=T('trim',.5,.5),four=[g,g,g,g],up=p=>[p[0],p[1]+t], dx=B[0]-A[0],dy=B[1]-A[1],n=dx>0?[-dy,dx]:[dy,-dx];
      emit([e.p(...A,.12),e.p(...B,.12),e.p(...up(B),.12),e.p(...up(A),.12)],four,e.dir(0,0,1));
      emit([e.p(...A,.12),e.p(...B,.12),e.p(...B,-.02),e.p(...A,-.02)],four,e.dir(-n[0],-n[1],0));
      emit([e.p(...up(A),.12),e.p(...up(B),.12),e.p(...up(B),-.5),e.p(...up(A),-.5)],four,e.dir(...n,0));
      emit([e.p(...A,-.5),e.p(...B,-.5),e.p(...up(B),-.5),e.p(...up(A),-.5)],four,e.dir(0,0,-1));
    }
    // Wing roof, front and back slope, and the back wall.
    const [l,r]=span(2.6,11.0);
    for(const [za,ya,zb,yb] of [[.2,11.86,2.95,13.16],[5.9,11.6,2.95,13.16],[7.25,11.56,5.9,11.6]]){
      const run=hypot(zb-za,yb-ya);
      sheet([[l,0],[r,0],[r,run],[l,run]],(m,v)=>world(m,ya+(yb-ya)*v/run,-za-(zb-za)*v/run),F.dir(0,abs(zb-za),(zb-za)>0?yb-ya:ya-yb),'seam');
    }
    const B=frame(0,-7.2,2), [bl,br]=s>0?[-11.18,-3]:[3,11.18];
    B.rect(bl,br,-3,11.6,0,'brick'); B.box(bl,br,11.4,11.66,0,.16,'trim');
  }

  // ---- Tower. Each side is drawn in its own frame, the origin on the axis.
  const ways=[0,1,2,3].map(w=>{const o=[[0,S],[S,0],[0,-S],[-S,0]][w];return frame(o[0],AXIS+o[1],w);});
  const STEP=[[-3.42,-2.7,18.47],[-2.7,-1.86,21],[-1.86,-1.2,20.05],[-1.2,-.5,19.35],[-.5,.5,20.05],[.5,1.2,19.35],[1.2,1.86,20.05],[1.86,2.7,21],[2.7,3.42,18.47]];
  ways.forEach((f,w)=>{
    const front=w===0, R=2.02, r=1.32, sp=16.27;
    // Ribs step back towards the middle bay on the front.
    const low=front?6.4:9, set=[[2.05,0],[1.8,-.08],[1.55,-.16],[1.3,-.24]], cd=-.32;
    for(const s of [-1,1]){
      f.rect(...(s<0?[-S,-2.02]:[2.02,S]),low,18.4,0,'brick');
      const step=[[2.02,1.8,0,14.7],[1.8,1.56,-.08,14.4],[1.56,1.32,-.16,14.1]];
      for(const [a,b,d,Y] of step){
        f.rect(...(s<0?[-a,-b]:[b,a]),low,Y,d,'brick');
        f.side(s*b,low,Y,d-(b===1.32?.16:.08),d,-s,'brick');
        // Foot of the stone frame, one step lower each time.
        f.rect(...(s<0?[-a,-b]:[b,a]),Y,sp,.09,'granite'); f.flat(...(s<0?[-a,-b]:[b,a]),d,.09,Y,-1,'trimlow');
        if(b!==1.32)f.side(s*b,Y-.3,Y,-.1,.09,-s,'trim');
      }
      f.side(s*2.02,14.7,sp,0,.09,s,'trim');
      // Dark joint that frames the stone, and thin ribs beside the bay.
      detail(()=>{f.rect(...(s<0?[-1.8,-1.77]:[1.77,1.8]),14.5,sp,.105,'joint');for(const m of [1.92,1.68,1.44])f.box(s*m-.035,s*m+.035,low,m===1.92?14.7:m===1.68?14.4:14.1,m===1.92?0:m===1.68?-.08:-.16,(m===1.92?0:m===1.68?-.08:-.16)+.05,'brickdark',{under:false,top:false});});
    }
    // Brick over the arch, then the stone ring, reveal and glass.
    for(let i=0,n=14;i<n;i++){const q=t=>[-2.02*cos(t*PI/n),sp+2.02*sin(t*PI/n)],a=q(i),b=q(i+1);f.poly([a,b,[b[0],18.4],[a[0],18.4]],0,'brick');}
    f.arch(0,sp,r,R,.09,14,'trim'); f.soffit(0,sp,R,0,.09,14,'trimlow',null,1);
    detail(()=>f.arch(0,sp,1.77,1.8,.105,14,'joint'));
    f.soffit(0,sp,r,-.5,.09,14,'trim',13.95,-1);
    {const P=[[-r,13.95],...Array.from({length:15},(_,i)=>[-r*cos(i*PI/14),sp+r*sin(i*PI/14)]),[r,13.95]];emit(P.map(q=>f.p(...q,-.5)),P.map(([m,y])=>T('great',(m+r)/(2*r),(y-13.95)/(sp+r-13.95))),f.dir(0,0,1));}
    f.box(-1.32,1.32,13.72,13.95,-.5,.16,'trim');
    // Middle bay under the sill: chequer, a pair of slim windows, bands, a wide window.
    const pairW=[-.56,.56].map(c=>({c,w:.31,b:11.3,s:12.9,rev:.22,pic:lit('slim',.6)}));
    f.wall(-1.32,1.32,front?9.3:low,13.72,cd,'brick',pairW);
    for(const c of [-.56,.56])f.stones(c,12.9,.32,.6,cd+.03,5,'trim',4,176,.5);
    f.pic(-1.32,1.32,13.36,13.72,cd+.045,'check');
    f.box(-1.32,1.32,11.06,11.28,cd,cd+.14,'trim');
    for(const [y,Y] of [[10.42,10.68],[9.86,10.1]])f.rect(-1.32,1.32,y,Y,cd+.03,'trim');
    if(front){
      f.box(-1.32,1.32,9.16,9.36,cd,cd+.05,'trim',{top:false});
      f.wall(-1.32,1.32,6.4,9.2,cd,'brick',[{c:0,w:1.25,b:6.52,s:9.14,rev:.2,arch:false,pic:'triple',inner:'trim'}]);
    }
    // Stepped parapet. The corners stand lower than the walls.
    STEP.forEach(([l,r,Y],i)=>{
      const corner=i===0||i===8;
      if(corner){
        if(i===0){f.rect(l,r,18.4,Y-.2,0,'brick');f.box(l-.03,r,Y-.2,Y,-.72,.04,'trim',{under:true,ends:1});}
        else{f.rect(l,r,18.4,Y-.2,0,'brick');f.box(l,r+.03,Y-.2,Y,-.72,.04,'trim',{ends:2});}
        f.box(...(i===0?[l+.16,l+.36]:[r-.36,r-.16]),Y-.62,Y-.2,0,.03,'trim',{under:true,top:false});
        return;
      }
      const cap=Y>20.5?.22:.12;
      f.rect(l,r,18.4,Y-cap,0,'brick'); f.box(l-.02,r+.02,Y-cap,Y,-.74,.045,Y>20.5?'trim':'gutter',{top:Y>20.5?'trim':'gutter',back:true});
      sheet([[l,18.6],[r,18.6],[r,Y-cap],[l,Y-cap]],(m,v)=>f.p(m,v,-.7),f.dir(0,0,-1),'brick');
      for(const [m,s,j] of [[l,-1,i-1],[r,1,i+1]])if(STEP[j][2]<Y)f.side(m,STEP[j][2],Y-cap,-.7,0,s,'brick');
    });
    // Lantern: a corner pier at each end, the wall between them set back.
    const L=S-2.62, lw=L+.45, pierIn=1.74;
    for(const s of [-1,1]){
      const [l,r]=s<0?[-2.62,-pierIn]:[pierIn,2.62];
      f.rect(l,r,18.6,24.1,-L,'brick'); f.side(s*pierIn,18.6,24.1,-lw,-L,-s,'brick');
      f.box(l-(s<0?.06:.04),r+(s<0?.04:.06),24.1,24.36,-L-.9,-L+.06,'trim');
      f.box(l-(s<0?.02:0),r+(s<0?0:.02),23.28,23.44,-L-.5,-L+.02,'trim',{under:true});
      f.side(s*pierIn,24.1,24.36,-L-.9,-lw+.2,-s,'trim');
    }
    const three=[-1.06,0,1.06].map(c=>({c,w:.34,b:20.5,s:22.1,rev:.2,pic:lit('slim',.75),inner:'trim'}));
    f.wall(-pierIn,pierIn,18.6,23.9,-lw,'brick',three);
    for(const c of [-1.06,0,1.06]){
      f.arch(c,22.1,.34,.6,-lw+.05,8,'trim'); detail(()=>f.soffit(c,22.1,.6,-lw,-lw+.05,8,'trimlow',null,1));
    }
    for(const [a,b] of [[-1.66,-1.4],[-.72,-.34],[.34,.72],[1.4,1.66]])f.rect(a,b,20.2,22.1,-lw+.05,'trim');
    f.box(-pierIn,pierIn,20.3,20.5,-lw,-lw+.12,'trim');
    f.rect(-pierIn,pierIn,22.98,23.16,-lw+.04,'trim'); for(const m of [-1.06,0,1.06])f.rect(m-.13,m+.13,23.16,23.7,-lw+.04,'trim');
    f.box(-pierIn,pierIn,23.7,23.94,-lw-.3,-lw+.1,'trim');
  });
  for(const [u,v] of [[1,1],[1,-1],[-1,1],[-1,-1]]){ // the notch behind each low corner
    const A=u*2.7,B=AXIS+v*2.7;
    sheet([[0,18.47],[.72,18.47],[.72,20.8],[0,20.8]],(t,y)=>world(A,y,B+v*t),(([x,z])=>[x-C[0],0,z-C[1]])(plan(u,0)),'brick');
    sheet([[0,18.47],[.72,18.47],[.72,20.8],[0,20.8]],(t,y)=>world(A+u*t,y,B),(([x,z])=>[x-C[0],0,z-C[1]])(plan(0,v)),'brick');
  }
  emit([[-2.7,-2.7],[2.7,-2.7],[2.7,2.7],[-2.7,2.7]].map(([a,b])=>world(a,18.62,AXIS+b)),Array(4).fill(T('gutter',.5,.5)),[0,1,0]);

  // Turned parts and the dome: rings of points at rising heights.
  const loft=(rings,name)=>{
    for(let i=1;i<rings.length;i++){
      const [A,B]=[rings[i-1],rings[i]], n=A.pts.length;
      const [ca,cb]=[A,B].map(q=>q.pts.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0]));
      for(let j=0;j<n;j++){
        const m=(j+1)%n, a=A.pts[j],b=A.pts[m],c=B.pts[m],d=B.pts[j];
        const ra=hypot(a[0]-ca[0],a[1]-ca[1]), rb=hypot(d[0]-cb[0],d[1]-cb[1]), o=[(a[0]+b[0])/2-ca[0],(a[1]+b[1])/2-ca[1]], h=hypot(...o);
        const [x,z]=plan(o[0]/h,o[1]/h), dy=B.y-A.y, dr=rb-ra, t=T(typeof name==='function'?name(i,j):name,.5,.5);
        emit([world(a[0],A.y,a[1]),world(b[0],A.y,b[1]),world(c[0],B.y,c[1]),world(d[0],B.y,d[1])],[t,t,t,t],[(x-C[0])*dy,-dr,(z-C[1])*dy]);
      }
    }
  };
  const circle=(a,b,r,n)=>Array.from({length:n},(_,i)=>[a+r*cos((i+.5)*2*PI/n),b+r*sin((i+.5)*2*PI/n)]);
  const turned=(a,b,line,n,name)=>loft(line.map(([r,y])=>({y,pts:circle(a,b,max(r,.012),n)})),name);
  // Square dome with softened ridges.
  const cushion=(h,c)=>[[1,1],[-1,1],[-1,-1],[1,-1]].flatMap(([u,v],q)=>{const o=h-c,s=[0,45,90].map(t=>[cos(t*PI/180),sin(t*PI/180)]);if(q%2)s.reverse();return s.map(([x,z])=>[u*(o+c*x),AXIS+v*(o+c*z)]);});
  loft([[2.34,23.7],[2.37,24.4],[2.33,25.05],[2.23,25.6],[2.06,26.1],[1.82,26.52],[1.5,26.9],[1.14,27.2],[.76,27.44],[.5,27.56]].map(([h,y])=>({y,pts:cushion(h,h*.13)})),(i,j)=>j%3===2?'bronze':'bronze2');
  // Copper finial: a drum with open bays, a cap, a stem, rings and a crown.
  turned(0,AXIS,[[.86,27.42],[.86,27.6],[.7,27.64],[.7,28.42]],10,(i,j)=>i===3&&j%3?'verdigris':'gutter');
  turned(0,AXIS,[[.7,28.4],[.94,28.5],[.94,28.62],[.88,28.66],[.9,28.78],[.84,28.9]],10,'iron');
  turned(0,AXIS,[[.84,28.9],[.8,29.15],[.66,29.42],[.46,29.6],[.38,29.72],[.34,29.9],[.3,31.3]],10,(i)=>i<4?'copper':'verdigris');
  const crown=[[.3,31.3]];for(let i=0;i<5;i++)crown.push([.42,31.34+i*.2],[.42,31.44+i*.2],[.33,31.47+i*.2]);
  turned(0,AXIS,[...crown,[.36,32.4],[.5,32.72],[.56,32.95],[.4,33.02],[.1,33.05]],10,'verdigris');
  detail(()=>{for(let i=0;i<6;i++){const t=i*PI/3;turned(cos(t)*.5,AXIS+sin(t)*.5,[[.1,32.85],[.09,33.05],[0,33.2]],4,'verdigris');}});
  turned(0,AXIS,[[.04,33],[.03,34.9]],4,'gutter');
  // White balls on the high steps.
  for(const [u,v] of [[1,1],[1,-1],[-1,1],[-1,-1]])for(const [a,b] of [[2.3,3.07],[3.07,2.3]])turned(u*a,AXIS+v*b,[[.32,21],[.31,21.2],[.19,21.4],[0,21.48]],7,'trim');

  // ---- Granite porch between two buttresses with round heads.
  const D=.92, P=.4, i0=2.77, o0=4.32;
  for(const s of [-1,1]){
    const span=(a,b)=>s>0?[a,b]:[-b,-a], [l,r]=span(i0,o0), c=s*(i0+o0)/2, hw=(o0-i0)/2, top=12.5;
    F.rect(l,r,-3,6.5,D,'granite'); for(const [m,q] of [[l,-1],[r,1]])F.side(m,-3,6.5,-.45,D,q,'granite');
    F.flat(l,r,D-.2,D+.0,6.5,1,'trim');
    detail(()=>{for(let i=0;i<6;i++){const m=l+.17+i*.21;F.box(m,m+.13,6.1,6.42,D,D+.05,'trim');}});
    // Brick shaft, arched at the top, running back over the wing roof.
    const bl=l+.03,br=r-.03,bw=hw-.03,bd=D-.03,N=10,back=-1.6;
    F.rect(bl,br,6.5,top,bd,'brick'); for(const [m,q] of [[bl,-1],[br,1]])F.side(m,6.5,top,back,bd,q,'brick');
    const arcs=Array.from({length:N+1},(_,i)=>[c-bw*cos(i*PI/N),top+bw*sin(i*PI/N)]);
    F.poly(arcs,bd,'brick'); sheet([[bl,11],[br,11],...[...arcs].reverse()],(m,y)=>F.p(m,y,back),F.dir(0,0,-1),'brick');
    for(let i=1;i<=N;i++){const [A,B]=[arcs[i-1],arcs[i]],L=hypot(B[0]-A[0],B[1]-A[1]);sheet([[0,0],[bd-back,0],[bd-back,L],[0,L]],(u,v)=>F.p(A[0]+(B[0]-A[0])*v/L,A[1]+(B[1]-A[1])*v/L,back+u),F.dir((A[0]+B[0])/2-c,(A[1]+B[1])/2-top,0),'brick');}
    // Stone panel: a raised frame, a sunk field and a column of discs.
    const pw=.5, fw=.33, a=12.42, sd=bd+.07;
    F.rect(c-pw,c+pw,6.68,6.95,sd,'trim'); F.arch(c,a,fw,pw,sd,N,'trim',6.95); F.soffit(c,a,pw,bd,sd,N,'trimlow',6.68,1); F.soffit(c,a,fw,bd,sd,N,'trimlow',6.95,-1);
    F.poly([[c-fw,6.95],[c+fw,6.95],...Array.from({length:N+1},(_,i)=>[c+fw*cos(i*PI/N),a+fw*sin(i*PI/N)])],bd+.02,'trimlow');
    F.flat(c-fw,c+fw,bd,sd,6.95,1,'trim');
    for(let i=0;i<13;i++){
      const y=7.24+i*.43, q=Array.from({length:8},(_,n)=>[c+.21*cos((n+.5)*PI/4),y+.21*sin((n+.5)*PI/4)]);
      F.poly(q,bd+.09,'trim');
      detail(()=>q.forEach((A,n)=>{const B=q[(n+1)%8],g=T('joint',.5,.5);emit([F.p(...A,bd+.02),F.p(...B,bd+.02),F.p(...B,bd+.09),F.p(...A,bd+.09)],[g,g,g,g],F.dir((A[0]+B[0])/2-c,(A[1]+B[1])/2-y,0));}));
    }
    // Two great plinth blocks beside the steps.
    F.box(...span(2.72,4.44),-3,2.4,D-.1,1.75,'granite'); F.box(...span(2.84,4.48),-3,1.16,1.7,2.97,'granite');
    // Iron lantern on a clover shaped plate.
    for(const [u,v] of [[-.17,0],[.17,0],[0,.17],[0,-.17]]){const q=Array.from({length:8},(_,n)=>[c+u+.19*cos((n+.5)*PI/4),5.62+v+.19*sin((n+.5)*PI/4)]);F.poly(q,D+.06+(u?.004:0),'iron');detail(()=>q.forEach((A,n)=>{const B=q[(n+1)%8],g=T('iron',.5,.5);emit([F.p(...A,D),F.p(...B,D),F.p(...B,D+.06),F.p(...A,D+.06)],[g,g,g,g],F.dir((A[0]+B[0])/2-c-u,(A[1]+B[1])/2-5.62-v,0));}));}
    F.box(c-.04,c+.04,5.5,5.58,D,D+.5,'iron'); F.box(c-.03,c+.03,5.12,5.5,D+.37,D+.43,'iron',{back:true});
    F.box(c-.33,c+.33,5.02,5.12,D+.07,D+.73,'iron',{back:true}); F.box(c-.27,c+.27,4.36,5.02,D+.13,D+.67,'lamp',{back:true}); F.box(c-.33,c+.33,4.28,4.38,D+.07,D+.73,'iron',{back:true});
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])F.box(c+u*.27-.04,c+u*.27+.04,4.36,5.04,D+.4+v*.27-.04,D+.4+v*.27+.04,'iron',{back:true,top:false,under:false});
    detail(()=>{F.box(c-.29,c+.29,4.66,4.7,D+.11,D+.69,'iron',{back:true});F.box(c-.02,c+.02,4.38,5.02,D+.11,D+.69,'iron',{back:true});});
    F.box(c-.19,c+.19,3.78,4.28,D+.21,D+.59,'iron',{back:true}); F.box(c-.05,c+.05,3.66,3.78,D,D+.45,'iron'); F.box(c-.14,c+.14,3.54,3.84,D,D+.06,'iron');
  }
  // Portal wall and the deep arch in four orders.
  const sp=2.86, radii=[2.2,1.95,1.7,1.46,1.21], depths=[P+.05,P-.13,P-.31,P-.49], floorY=.7;
  {
    const n=16, q=(t,v)=>[-v*cos(t*PI/n),sp+v*sin(t*PI/n)];
    F.rect(-i0,-2.2,-3,6.5,P,'granite');F.rect(2.2,i0,-3,6.5,P,'granite');
    for(let i=0;i<n;i++){const a=q(i,2.2),b=q(i+1,2.2);F.poly([a,b,[b[0],6.5],[a[0],6.5]],P,'granite');}
    F.soffit(0,sp,2.2,P,P+.05,n,'trimlow',floorY,1);
    for(let o=0;o<4;o++){
      F.arch(0,sp,radii[o+1],radii[o],depths[o],n,o%2?'trimlow':'trim',floorY);
      F.soffit(0,sp,radii[o+1],o<3?depths[o+1]:-.62,depths[o],n,o%2?'trim':'trimlow',floorY,-1);
    }
    // Bead rows round the arch and the band at the spring.
    detail(()=>{
      for(const [r,d,m] of [[2.02,depths[0],30],[1.77,depths[1],26],[1.53,depths[2],22]])for(let i=0;i<m;i++){
        const a=(i+.5)*PI/m,b=.032,[x,y]=[-r*cos(a),sp+r*sin(a)];F.box(x-b,x+b,y-b,y+b,d,d+.045,'joint',{top:false,under:false});}
      for(const s of [-1,1])for(let o=0;o<4;o++){const m=s*(radii[o]+radii[o+1])/2;F.box(m-.13,m+.13,sp-.1,sp,depths[o],depths[o]+.03,'trimlow');}
    });
    F.flat(-i0,i0,-.4,P,6.5,1,'trim');
    F.flat(-i0,i0,-.62,1.7,floorY,1,'granite');
    // Doorway: the leaves stand open against the sides, a lit vestibule behind.
    F.pic(-1.25,1.25,floorY,4.2,-2.4,'lobby');
    for(const s of [-1,1]){F.side(s*1.25,floorY,4.2,-2.4,-.62,-s,'bronze2');}
    F.flat(-1.25,1.25,-2.4,-.62,4.2,-1,'brickdark'); F.flat(-1.25,1.25,-2.4,-.62,floorY,1,'gutter');
    for(const s of [-1,1]){
      // A leaf turned in by about 70 degrees, t from the hinge to the free edge.
      const leaf=[[0,floorY],[1,floorY],[1,4.02],[.6,3.78],[.27,3.4],[0,2.9]], to=([t,y])=>F.p(s*(1.17-.42*t),y,-.62-1.1*t);
      emit(leaf.map(to),leaf.map(([t,y])=>T('leaf',t,(y-floorY)/3.4)),F.dir(-s,0,.38));
    }
    // Steps between the blocks.
    for(let i=0;i<4;i++){const d=2.9-i*.34,y=.175*(i+1);F.box(-2.84,2.84,y-.175-(i?0:2),y,i===3?1.2:d-.36,d,'trim',{under:false,ends:0});detail(()=>F.rect(-2.84,2.84,y-.175,y-.05,d+.004,'trimlow'));}
    F.flat(-2.84,2.84,.3,1.9,floorY+.002,1,'granite');
    // Four sunk squares over the arch.
    for(const m of [-1.29,-.43,.43,1.29]){F.box(m-.27,m+.27,5.52,6.06,P,P+.07,'trim');detail(()=>{F.box(m-.3,m-.27,5.47,6.06,P,P+.02,'joint');F.box(m-.3,m+.27,5.47,5.52,P,P+.02,'joint');});}
    // Name board, read from the top down.
    const text='天道敎中央大敎堂', h=.225, top=3.86, c=-2.47, w=h/16;
    F.box(c-.17,c+.17,top-.08-text.length*h,top+.06,P,P+.06,'board');
    detail(()=>[...text].forEach((ch,i)=>{for(const line of hanja[ch].split('/')){const g=line.split(' ');if(g.length===2&&g[0]===g[1])continue;for(const quad of signStrips(line,.62)){const q=T('ink2',.5,.5);emit(quad.map(([u,v])=>F.p(c+(u-8)*w,top-i*h+(v-.6)*w,P+.072)),[q,q,q,q],F.dir(0,0,1));}}}));
  }

  // ---- The long hall.
  const {w:hw,from,to,plinth,eave,ridge}=HALL, long=from-to, bays=6, bay=long/bays;
  for(const way of [1,3]){
    const s=way===1?1:-1, f=frame(s*hw,(from+to)/2,way), l=-long/2, r=long/2;
    f.rect(l,r,-3,plinth,.12,'granite'); f.flat(l,r,0,.12,plinth,1,'trim');
    const north=s*r;f.side(north,-3,plinth,0,.12,s,'granite');
    const cs=Array.from({length:bays},(_,i)=>l+(i+.5)*bay);
    f.wall(l,r,plinth,eave-.6,0,'brick',cs.map(c=>({c,w:.85,b:3.75,s:7.2,rev:.3,n:6,pic:lit('tall',.34)})));
    for(const c of cs){f.stones(c,7.2,.87,1.3,.03,7,'trim',-6,186,.5);f.box(c-1.05,c+1.05,3.53,3.75,0,.18,'trim');}
    for(let i=0;i<=bays;i++){
      const c=min(r-.45,max(l+.45,l+i*bay)), a=c-.4,b=c+.4;
      f.box(a,b,plinth,7.3,0,.55,'brick',{top:false,under:false}); f.box(a-.04,b+.04,-3,plinth,.1,.61,'granite',{top:'trim',under:false});
      const g=T('trim',.5,.5),q=[g,g,g,g];
      emit([f.p(a-.05,7.3,.62),f.p(b+.05,7.3,.62),f.p(b+.05,8,0),f.p(a-.05,8,0)],q,f.dir(0,1,1));
      f.box(a-.05,b+.05,7.18,7.3,0,.62,'trim',{top:false});
      for(const [m,q2] of [[a-.05,-1],[b+.05,1]])emit([f.p(m,7.3,0),f.p(m,7.3,.62),f.p(m,8,0)],[g,g,g],f.dir(q2,0,0));
    }
    f.box(l,r,eave-.6,eave-.42,0,.1,'trim',{top:false});
    f.rect(l,r,eave-.42,eave,.06,'brick');
    detail(()=>{const n=22;for(let i=0;i<n;i++){const m=l+(i+.25)*long/n;f.box(m,m+long/n*.5,eave-.3,eave-.12,.06,.17,'brickdark',{top:false,ends:0});}});
    f.box(l,r,eave-.12,eave+.02,0,.4,'trim'); f.run(l,r,[[.3,eave-.02],[.5,eave],[.5,eave+.16],[.36,eave+.16]],'gutter',0,0,true);
    // Roof slope.
    const rise=ridge-eave-.1, deep=hw+.42, run=hypot(rise,deep);
    sheet([[l+.3,0],[r-.3,0],[r-.3,run],[l+.3,run]],(m,v)=>f.p(m,eave+.1+rise*v/run,.42-deep*v/run),f.dir(0,deep,rise),'tiles');
  }
  F.box(-.16,.16,ridge-.06,ridge+.1,to+.3,from-.3,'gutter',{under:false});
  // Gable walls of the hall: behind the wings, and the north end.
  for(const [b,way] of [[from,0],[from-.35,2],[to,2],[to+.35,0]]){
    const f=frame(0,b,way), outer=b===from||b===to;
    if(b===to){f.rect(-hw,hw,-3,eave,0,'brick');for(const s of [-1,1]){const [l,r]=s<0?[-hw-.12,-7.4]:[7.4,hw+.12];f.rect(l,r,-3,plinth,.12,'granite');f.flat(l,r,0,.12,plinth,1,'trim');f.side(s*(hw+.12),-3,plinth,0,.12,s,'granite');}}
    const up=.32, slope=(ridge-eave)/hw, H=m=>eave+up+(hw-abs(m))*slope;
    for(const s of [-1,1])f.poly(s<0?[[-hw,eave-.2],[0,eave-.2],[0,H(0)],[-hw,H(hw)]]:[[0,eave-.2],[hw,eave-.2],[hw,H(hw)],[0,H(0)]],0,'brick');
    if(!outer)continue;
    for(const s of [-1,1]){
      const g=T('trim',.5,.5),q=[g,g,g,g],A=[s*(hw+.12),H(hw)-.05],B=[0,H(0)],t=.2,u=p=>[p[0],p[1]+t];
      emit([f.p(...A,.1),f.p(...B,.1),f.p(...u(B),.1),f.p(...u(A),.1)],q,f.dir(0,0,1));
      emit([f.p(...A,-.45),f.p(...B,-.45),f.p(...u(B),-.45),f.p(...u(A),-.45)],q,f.dir(0,0,-1));
      emit([f.p(...u(A),.1),f.p(...u(B),.1),f.p(...u(B),-.45),f.p(...u(A),-.45)],q,f.dir(s,2,0));
      emit([f.p(...A,.1),f.p(...B,.1),f.p(...B,0),f.p(...A,0)],q,f.dir(s,-2,0));
      emit([f.p(...A,.1),f.p(...A,-.45),f.p(...u(A),-.45),f.p(...u(A),.1)],q,f.dir(s,0,0));
    }
    if(b===to){
      const y=11.3; f.stones(0,y,.62,.95,.03,12,'trim',0,345,.5);
      const P=Array.from({length:12},(_,i)=>[.62*cos((i+.5)*PI/6),y+.62*sin((i+.5)*PI/6)]);
      emit(P.map(p=>f.p(...p,.02)),P.map(([m,v])=>T('great',.5+m/.62*.33,.585+(v-y)/.62*.235)),f.dir(0,0,1));
    }
  }
  // Lower room at the north end.
  {
    const {w,to:end,h}=REAR, len=to-end;
    for(const [f,l,r,ml,mr] of [[frame(0,end,2),-w,w,1,1],[frame(w,(to+end)/2,1),-len/2,len/2,0,1],[frame(-w,(to+end)/2,3),-len/2,len/2,1,0]]){
      const cs=r-l>9?[-4.6,-1.55,1.55,4.6]:[0];
      f.rect(l-.12*ml,r+.12*mr,-3,plinth,.12,'granite'); f.flat(l-.12*ml,r+.12*mr,0,.12,plinth,1,'trim');
      f.wall(l,r,plinth,h-.5,0,'brick',cs.map(c=>({c,w:.62,b:3.9,s:6.1,rev:.25,n:6,pic:lit('win')})));
      for(const c of cs){f.stones(c,6.1,.64,1.02,.03,7,'trim',-8,188,.5);f.box(c-.8,c+.8,3.7,3.9,0,.16,'trim');}
      f.run(l,r,[[0,h-.5],[.14,h-.42],[.14,h-.2],[.3,h-.08],[.3,h+.1],[0,h+.14]],'trim',ml,mr);
    }
    const g=world, A=[-w,h+.12,end],B=[w,h+.12,end],Q=[w-1.6,h+1.1,to],R=[-w+1.6,h+1.1,to],o=(a,y,b)=>{const [x,z]=plan(a,b);return [x-C[0],y,z-C[1]];};
    const sl=hypot(.98,-end+to);
    sheet([[-w,0],[w,0],[w-1.6,sl],[-w+1.6,sl]],(m,v)=>world(m,h+.12+.98*v/sl,end+(to-end)*v/sl),o(0,3,-1),'tiles');
    const c=T('tiles',.3,.3); emit([g(...B),g(...Q),g(w,h+.12,to)],[c,c,c],o(1,1,0)); emit([g(...A),g(...R),g(-w,h+.12,to)],[c,c,c],o(-1,1,0));
  }

  const asset=await pack(k,png), low=G-4;
  const coll=[
    {pts:site.front,low,h:fix(G+11.6)},{pts:site.tower,low,h:fix(G+20)},{pts:site.hall,low,h:fix(G+HALL.eave)},{pts:site.rear,low,h:fix(G+REAR.h)},
    {pts:site.porch,low,h:fix(G+6.5)},...site.blocks.map(pts=>({pts,low,h:fix(G+1.8)})),
  ];
  const cap=(half)=>[[-half,AXIS-half],[half,AXIS-half],[half,AXIS+half],[-half,AXIS+half]].map(p=>plan(...p).map((v,i)=>v-[site.x,site.z][i]));
  const far=[farBlock(site.front,G+12.2,0x86574a),farBlock(site.hall,G+11.6,0x6d5650),farBlock(site.tower,G+20.4,0x8a5b4c),farBlock(cap(2.2),G+27,0x74564b,G+19),farBlock(cap(.4),G+34,0x5c5a4e,G+26.5)];
  return {asset,coll,far};
}
