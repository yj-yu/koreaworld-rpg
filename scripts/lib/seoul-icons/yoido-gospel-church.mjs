// Yoido Full Gospel Church, main sanctuary (1973, ring of halls added later).
// Sources: OpenStreetMap outlines (round hall 682325405 and the ring round it
// 682325404) and open photographs: the front at night from the street, the
// north side from Bamseom and the river, the cross frame from the front steps.
// The front looks west-north-west (bearing 290) over the plaza to the Assembly.
// Heights and the bays of the front were fitted to the photographs on the mapped
// plan, to about half a metre.
// Estimates: the south end and the east side, rise and top of the dome, ground
// floor, steps, sides of the cross frame, roof units and lit rooms.
// The light curtains and pictures of the Christmas season are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,sin,cos,sqrt,hypot,round,PI}=Math;
const X=-4825.5, Z=3944;
const polar=(deg,r)=>[r*sin(deg*PI/180),-r*cos(deg*PI/180)];

// Plan in metres from the middle of the round hall, clockwise.
const RING=49, NORTH=35, DRUM=29, DOME=27.4;
const A=[-45.6,-27.2], B=[-52,-9.1];              // corners of the front block
const LEN=hypot(A[0]-B[0],A[1]-B[1]), E=[(A[0]-B[0])/LEN,(A[1]-B[1])/LEN];
const at=(l,d)=>[B[0]+E[0]*l+E[1]*d,B[1]+E[1]*l-E[0]*d]; // along the front from its south corner, and out of it
const SOUTH=[[-6.5,28.3],[-7.4,33.4],[-11,36.2],[-13.3,35.5],polar(207.7,RING)];
const TURN=[polar(335.3,RING),[-15.5,-37.9],[-14.5,-38.7],[-14.9,-39.3],[-10.4,-40.5],polar(351,NORTH)];
// Levels above the ground at the middle of the hall.
const TOP=33.9, HEAD=36.8, FLOOR=7, WALL=21.6, APEX=33;
const FRAME=at(LEN/2,54);

export function place(heightAt) {
  const g=heightAt(X,Z), level=p=>fix(heightAt(p[0]+X,p[1]+Z)-g);
  const inner=Array.from({length:16},(_,i)=>polar(i*22.5,25).map((v,q)=>fix(v+[X,Z][q])));
  return {
    id:'yoido-gospel-church',name:'여의도순복음교회',english:'Yoido Full Gospel Church',gu:'영등포구',x:X,z:Z,h:46.2,r:114,
    levels3:{foot:max(level(at(LEN/2,19)),level(at(0,19)),level(at(LEN,19))),frame:level(FRAME)},
    tile:'-10_7',
    parcels:[{index:9,was:28.8,h:14,tint:[122,72,58],at:[-4834.28,3941.38],
      key:'0fd92877559c2ec5aff75650fef293e7f990da1437b9b65039cf651b32e49af8',pts:inner}],
    pins:[{x:fix(X+at(LEN/2,-3)[0]),z:fix(Z+at(LEN/2,-3)[1]),h:46,name:'여의도순복음교회',english:'Yoido Full Gospel Church'}],
  };
}

// Block letters on the 16 unit grid of kit().
const glyphs={
  여:[14,'31 51 62 65 56 36 25 22 31/b0 bb/82 b2/84 b4'],의:[15,'31 51 62 64 55 35 24 22 31/09 89/c0 cb'],도:[14,'a1 21 26 a6/66 6a/0a ca'],
  순:[14,'61 14/61 b4/06 c6/66 69/28 2b ab'],복:[14,'21 25 a5 a1/23 a3/65 67/07 c7/29 a9 ac'],음:[14,'50 70 81 82 73 53 42 41 50/05 c5/28 a8 ac 2c 28'],
  교:[14,'21 a1 a5/0a ca/46 4a/86 8a'],회:[14,'21 61/03 83/34 54 65 66 57 37 26 25 34/47 4a/0a 8a/c0 cb'],
  Y:[11,'11 55 91/55 5a'],O:[11,'21 71 82 89 7a 2a 19 12 21'],I:[5,'21 2a'],D:[11,'11 71 82 89 7a 1a 11'],F:[10,'91 11 1a/15 75'],U:[11,'11 18 2a 7a 88 81'],
  L:[10,'11 1a 9a'],G:[11,'81 21 12 19 2a 8a 86 56'],S:[11,'81 21 12 14 25 75 86 89 7a 1a'],P:[11,'1a 11 71 82 84 75 15'],E:[10,'91 11 1a 9a/15 75'],
  C:[11,'81 21 12 19 2a 8a'],H:[11,'11 1a/91 9a/15 95'],R:[11,'1a 11 71 82 84 75 15/55 9a'],' ':[6,''],
};
const span=(text,k)=>[...text].reduce((s,c)=>s+glyphs[c][0],0)*k;

export async function build(site) {
  const k=kit(site,[['brick1',[114,80,67]],['coping',[110,80,69]],['shade',[74,45,39]],['step',[158,155,148]],['white',[204,200,190],[52,45,35]],['steel',[112,116,118]],
    ['cross',[222,222,217],[236,238,240]],['sign',[220,216,206],[236,232,220]],['iron',[62,64,66]],['copper',[128,144,122]],['stone',[140,136,129]],['unit',[150,152,150]]],.8,512);
  const {cell,uv,png,strip,roof,face,put,box,detail}=k, {foot,frame}=site.levels3;
  const W=([a,b])=>[a+X,b+Z], Q=(a,r)=>W(polar(a,r)), P=(a,r,y)=>{const [u,v]=Q(a,r);return [u,y,v];};
  const link=(p,q)=>strip(W(p),W(q));

  // Red-brown brick, 3.68 m square: 46 courses, with a margin of 6 texels that
  // carries the pattern on, so that no pale neighbour shows from far away.
  cell('brick',0,0,200,200,(u,v,i,j)=>{
    const y=(j+178)%184, x=(i+178+(floor(y/4)%2)*4)%184, row=y>>2, c=x>>3, joint=y%4===1||x%8===3;
    const f=joint?.9:.95+.1*hash(c+3,row);
    return pair([joint?130:122,joint?101:86,joint?90:72].map(q=>q*f),[5,3,3]);
  });
  // Glass behind a lattice of thin diagonal bars, 6 by 9.9 m, one hall floor and a half.
  for(let n=0;n<2;n++)cell('lattice'+n,204+n*154,0,150,212,(u,v,i,j)=>{
    const a=(i+j)%18, b=(i-j+3600)%18, bar=a<2||b<2;
    const sash=i%49<1||j===70||j===140, deck=j>196;
    if(bar)return pair([130,128,121],[9,9,9]);
    if(deck)return pair([48,54,62],[5,6,8]);
    if(sash)return pair([70,74,76],[7,7,7]);
    const room=hash(floor(i/49)+n*5,floor(j/70)+3);
    return pair(mix([66,80,84],[38,46,52],(j%70)/70).map(q=>q*(.9+.25*room)),n&&j<140&&j>=70?mix([112,103,82],[62,57,46],(j%70)/70).map(q=>q*(.8+.25*hash(i>>3,7))):[9,12,16]);
  });
  // Pale relief over the doors: quiet panels with branching lines. 16.8 by 12.4 m.
  {
    const lines=[];
    const grow=(x,y,a,l,q)=>{const e=[x+l*cos(a),y+l*sin(a)];lines.push([x,y,...e,q]);if(q<5)for(const t of [-1,1])if(q<3||hash(q*9+t,round(x*70))>.3)grow(...e,a+t*(.24+.3*hash(round(e[0]*50),q)),l*.76,q+1);};
    grow(.3,1.02,-1.1,.27,0); grow(.72,1.02,-1.95,.22,0);
    cell('mural',0,204,200,148,(u,v,i,j)=>{
      let near=9;
      for(const [a,b,c,d,q] of lines){const x=u,y=v*.74,p=b*.74,r=d*.74,t=max(0,min(1,((x-a)*(c-a)+(y-p)*(r-p))/((c-a)**2+(r-p)**2)));near=min(near,hypot(x-a-t*(c-a),y-p-t*(r-p))*196/(1.7-q*.18));}
      const joint=i%49===0||j%36===0, tone=joint?.88:near<.8?.82:near<1.7?1.03:.955+.04*hash(i>>3,j>>3)+.015*hash(i,j);
      return pair([204,195,174].map(q=>q*tone),mix([150,138,110],[78,71,57],v).map(q=>q*tone));
    });
  }
  // Pale slats in the slots beside the front, 2.4 by 2.27 m.
  cell('slats',204,216,60,56,(u,v,i,j)=>i<2||i>53?pair([120,122,120],[6,6,7]):j<34?pair([196,198,192].map(q=>q*(j<2?.8:1)),[20,24,30]):pair(mix([92,104,108],[60,70,76],(j-34)/18),[34,42,54]));
  // Ground floor glass between brick piers, 6 by 4.2 m.
  for(let n=0;n<2;n++)cell('shop'+n,268+n*122,216,118,86,(u,v,i,j)=>{
    if(i%28<2||j<2||j>79||j===20||j===21)return pair([72,72,70],[14,12,10]);
    const lit=n&&hash(floor(i/28),9)>.3;
    return pair(mix([76,88,92],[34,42,46],v),lit?mix([190,176,142],[120,108,84],v):[10,12,14]);
  });
  // Doors to the hall, four leaves, 4.2 by 5.1 m.
  cell('door',204,276,60,76,(u,v,i,j)=>{
    if(i%14<1||j<2||j===26||j===27||i>54)return pair([78,66,54],[26,20,14]);
    if(j>46&&j<50&&(i%28>10&&i%28<18))return pair([170,150,110],[60,50,34]);
    return pair(mix([84,84,78],[42,42,40],v),mix([206,176,122],[136,112,76],v));
  });
  // Narrow windows, one storey of 3.9 m. Some have a small vent.
  for(let n=0;n<3;n++)cell('slit'+n,268+n*36,306,34,84,(u,v,i,j)=>{
    if(i<2||i>27||j<2||j>72&&j<75)return pair([72,78,82],[7,8,9]);
    if(n===1&&j>52&&j<72&&(j<54||j>69||i<6||i>24))return pair([150,154,154],[9,9,9]);
    return pair(j>=75?[60,66,72]:mix([96,110,118],[62,74,82],v),n===2?mix([172,162,130],[108,100,78],v):[10,13,17]);
  });
  for(let n=0;n<2;n++)cell('small'+n,378+n*46,306,44,44,(u,v,i,j)=>i<3||j<3||i>36||j>36||i===19||i===20?pair([84,82,78],[7,7,7]):pair(mix([70,82,88],[42,50,56],v),n?mix([186,172,136],[120,108,82],v):[9,12,15]));
  // Green copper in standing seams, two pans across.
  cell('dome',378,354,96,90,(u,v,i,j)=>{const s=i%46, c=floor(i/46);return pair([139,154,131].map(q=>q*(s<1?1.1:s<3?.72:.96+.05*hash(c,3)+.03*hash(i>>2,j>>4)-.03*v)),[4,5,5]);});
  cell('roof',0,356,124,84,(u,v,i,j)=>pair([124,126,122].map(q=>q*(i%30===0||j%40===0?.88:.95+.05*hash(i>>3,j>>3)+.02*hash(i,j))),[3,3,4]));
  cell('paving',128,356,120,84,(u,v,i,j)=>pair([156,152,145].map(q=>q*(i%19===0||j%16===0?.86:.96+.06*hash(floor(i/19),floor(j/16)))),[4,4,4]));

  // Brick in the grid of the drawing, so that neighbours match.
  const T=3.68, inset=v=>(6+184*v)/196, brick=(s,l,r,y,Y,d=0)=>{
    for(let a=l;a<r-.01;){const i=floor(a/T+1e-6), e=min(r,(i+1)*T);
      for(let b=y;b<Y-.01;){const j=floor(b/T+1e-6), t=min(Y,(j+1)*T);
        put(s,a,e,b,t,d,'brick',inset(a/T-i),inset(e/T-i),inset(b/T-j),inset(t/T-j)); b=t;}
      a=e;}
  };
  // The same brick on a flat shape with slanting edges. at3 places [along, up].
  const cut=(ring,at3)=>{
    const clip=(pts,axis,v,sign)=>pts.flatMap((p,i)=>{const q=pts[(i+1)%pts.length],a=(p[axis]-v)*sign,b=(q[axis]-v)*sign,t=a/(a-b);
      return [...a>=0?[p]:[],...a*b<0?[[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]]:[]];});
    const [o,,e]=uv('brick'), lo=c=>floor(min(...ring.map(p=>p[c]))/T+1e-6), hi=c=>max(...ring.map(p=>p[c]));
    for(let i=lo(0);i*T<hi(0)-.01;i++)for(let j=lo(1);j*T<hi(1)-.01;j++){
      let pts=ring; for(const [c,v,g] of [[0,i*T,1],[0,(i+1)*T,-1],[1,j*T,1],[1,(j+1)*T,-1]])pts=pts.length?clip(pts,c,v,g):pts;
      pts=pts.filter((p,n)=>hypot(p[0]-pts[(n+1)%pts.length][0],p[1]-pts[(n+1)%pts.length][1])>.02);
      const m=pts.map(([a,b])=>[o[0]+(e[0]-o[0])*inset(a/T-i),o[1]+(e[1]-o[1])*inset(b/T-j)]);
      for(let n=1;n<pts.length-1;n++){const f=[0,n,n+1], [a,b,c]=f.map(q=>pts[q]); if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))>.01)face(f.map(q=>at3(pts[q])),f.map(q=>m[q]));}
    }
  };
  // A hole in a wall with its reveals. The drawing repeats every h0 metres upwards.
  const hole=(s,a,b,f,h,deep,name,h0=h-f,sill='coping')=>{
    const n=round((h-f)/h0);
    for(let q=0;q<n;q++)put(s,a,b,f+(h-f)*q/n,f+(h-f)*(q+1)/n,-deep,typeof name==='function'?name(q):name);
    s.end(a,f,h,0,-deep,uv('brick1')); s.end(b,f,h,-deep,0,uv('brick1'));
    s.cap(a,b,h,0,-deep,uv('shade')); s.cap(a,b,f,-deep,0,uv(sill));
  };
  // Wall from y to Y with holes [left, right, foot, head, depth, drawing, storey].
  const wall=(s,y,Y,holes=[],l=0,r=s.length)=>{
    const cols=new Map(); for(const h of holes){const q=h[0]+'_'+h[1];cols.set(q,[...cols.get(q)??[],h]);}
    let x=l;
    for(const list of [...cols.values()].sort((a,b)=>a[0][0]-b[0][0])){
      const [a,b]=list[0]; if(a>x+.01)brick(s,x,a,y,Y);
      let low=y; for(const [,,f,h,...rest] of list.sort((p,q)=>p[2]-q[2])){if(f>low+.01)brick(s,a,b,low,f);hole(s,a,b,f,h,...rest);low=h;}
      if(Y>low+.01)brick(s,a,b,low,Y); x=b;
    }
    if(r>x+.01)brick(s,x,r,y,Y);
  };
  // Top of a wall that stands .7 m above the roof.
  const rim=(s,y=TOP)=>{const l=s.length, [p,,q]=s.p(l,0,-.4), [u,,w]=s.p(0,0,-.4), back=strip([p,q],[u,w]);
    s.cap(0,l,y,-.4,0,uv('coping')); back.surface(0,back.length,y-.75,y,0,uv('coping'));
    detail(()=>box(s,0,l,y-.2,y+.02,0,.06,'coping'));};

  // Ring: bays of 7.9 degrees on both sides of the front, plain brick beyond.
  const STEP=7.9, bay=(a,seed)=>{
    const s=strip(Q(a,RING),Q(a+STEP,RING)), l=s.length, p=.36, shop=[1,3,6,21].includes(seed)?1:0;
    wall(s,-3,TOP,[[p,l-p,1.15,5.35,.55,'shop'+shop],[p,l-p,7.7,27.5,.75,q=>'lattice'+([10,30,41,71,211,220].includes(seed*10+q)?1:0),9.9]]);
    rim(s);
    // White box in the middle of the lattice, pale head and the floor behind.
    box(s,l/2-.6,l/2+.6,20.4,21.5,-.74,-.45,'pale');
    s.surface(p,l-p,26.95,27.5,-.68,uv('pale')); s.cap(p,l-p,26.95,-.68,-.75,uv('shade'));
    detail(()=>{for(const m of [1/3,2/3]){const c=p+(l-2*p)*m;box(s,c-.05,c+.05,7.7,26.95,-.75,-.62,'iron');}
      box(s,p,l-p,17.5,17.75,-.75,-.6,'iron');
      box(s,p,l-p,1,1.15,0,.12,'stone');box(s,p-.05,l-p+.05,7.5,7.7,0,.1,'coping');});
  };
  const S0=275.9, N0=304.3;
  for(let i=0;i<8;i++)bay(S0-(i+1)*STEP,i);
  for(let i=0;i<3;i++)bay(N0+i*STEP,i+20);
  const plain=(a,b,n,r)=>{for(let i=0;i<n;i++){const s=strip(Q(a+(b-a)*i/n,r),Q(a+(b-a)*(i+1)/n,r));wall(s,-3,TOP);rim(s);}};
  plain(207.7,S0-8*STEP,1,RING); plain(N0+3*STEP,335.3,1,RING);

  // Slots with pale slats between the ring and the front block.
  for(const [p,q] of [[polar(S0,47.9),at(0,-5)],[at(LEN,-5),polar(N0,47.9)]]){
    const s=link(p,q), l=s.length;
    brick(s,0,l,-3,FLOOR); for(let i=0;i<11;i++)put(s,0,l,FLOOR+i*2.25,FLOOR+(i+1)*2.25,0,'slats');
    brick(s,0,l,FLOOR+24.75,32.2); s.cap(0,l,32.2,-1.5,0,uv('coping')); brick(s,-1,l+1,32.2,TOP,-1.5);
  }
  for(const [a,b] of [[S0,0],[N0,1]]){ // ends of the ring beside the slots
    const s=b?link(polar(a,46),polar(a,RING)):link(polar(a,RING),polar(a,46)); brick(s,0,s.length,-3,TOP);
  }

  // Wall round a set of points.
  const run=(ring,holes)=>ring.slice(1).forEach((q,i)=>{const s=link(ring[i],q);wall(s,-3,TOP,holes?.(i,s)??[]);rim(s);});
  const slit=(l,w,f,h,seed)=>[l-w/2,l+w/2,f,h,.35,q=>'slit'+floor(hash(seed,q)*3),3.9];
  const four=(l,f,seed)=>[-1.5,-.5,.5,1.5].map((m,i)=>[l+m*1.3-.45,l+m*1.3+.45,f,f+1.25,.28,'small'+(hash(seed+i,f|0)>.66?1:0)]);
  run(SOUTH,(i,s)=>i===3?[slit(s.length*.35,1,4.5,28,41),slit(s.length*.7,1,4.5,28,42)]:[]);
  run(TURN,(i,s)=>i===0?[slit(s.length*.55,1.1,5,28.4,43)]:[]);
  // North side: one broad slit, a pair of narrow ones, a slit at the corner, and small windows in groups.
  {
    const cuts=[351,355,363.2,366.5,372.7,381,386,392,399.4,403,409.6];
    cuts.slice(1).forEach((b,i)=>{
      const a=cuts[i], s=strip(Q(a,NORTH),Q(b,NORTH)), l=s.length;
      wall(s,-3,TOP,i===1?[...four(l/2,24.6,3),...four(l/2,17.2,5),...four(l/2,9.8,7)]:i===3?[slit(l/2,1.9,4.9,28.3,11)]:
        i===5?[slit(l*.45,1,4.9,28.3,12)]:i===6?[slit(l*.48,1,4.9,28.3,13)]:i===8?[slit(l/2,1.7,4.9,28.3,14)]:[]);
      rim(s);
    });
    const e=link(polar(409.6,NORTH),polar(409.6,DRUM-.3)); wall(e,-3,TOP); rim(e);
  }
  // Walls of the ring towards the dome, and its flat roof.
  const LOW=TOP-.75;
  const sector=(a,b,n,r0,r1,m)=>{for(let i=0;i<n;i++){const p=a+(b-a)*i/n,q=a+(b-a)*(i+1)/n;
    const s=strip(Q(q,r0),Q(p,r0)); brick(s,0,s.length,WALL-.7,TOP); s.cap(0,s.length,TOP,-.4,0,uv('coping'));
    const o=strip(Q(p,r0+.4),Q(q,r0+.4)); o.surface(0,o.length,LOW,TOP,0,uv('coping'));
    for(let j=0;j<m;j++){const u=r0+(r1-r0)*j/m,v=r0+(r1-r0)*(j+1)/m;face([P(p,u,LOW),P(q,u,LOW),P(q,v,LOW),P(p,v,LOW)],uv('roof'));}}};
  sector(207.7,335.3,16,DRUM,RING-.05,3); sector(351,409.6,8,DRUM,NORTH-.05,1); sector(335.3,351,2,DRUM,DRUM+.5,1); sector(192.9,207.7,2,DRUM,DRUM+.3,1);
  roof([...SOUTH,polar(207.7,DRUM)].map(W),LOW-.02,uv('unit').slice(0,3)); roof([...TURN,polar(351,DRUM),polar(343,DRUM),polar(335.3,DRUM)].map(W),LOW-.02,uv('unit').slice(0,3));

  // Round hall: tall panels between piers under a plain band, seen on the east side.
  for(let i=0;i<15;i++){
    const a=49.6+i*(192.9-49.6)/15, b=49.6+(i+1)*(192.9-49.6)/15, s=strip(Q(a,DRUM),Q(b,DRUM)), l=s.length, p=.45, d=.55;
    brick(s,0,p,-3,WALL); brick(s,l-p,l,-3,WALL); brick(s,p,l-p,18,WALL); brick(s,p,l-p,-3,1.2);
    s.end(p,1.2,18,0,-d,uv('brick1')); s.end(l-p,1.2,18,-d,0,uv('brick1')); s.cap(p,l-p,18,0,-d,uv('shade')); s.cap(p,l-p,1.2,-d,0,uv('coping'));
    brick(s,p+.9,l-p-.9,5.4,18,-d); put(s,p,l-p,1.2,5.4,-d,'shop'+(hash(i,31)>.6?1:0));
    for(const m of [p,l-p-.9])for(let q=0;q<4;q++)put(s,m,m+.9,5.4+q*3.15,5.4+(q+1)*3.15,-d,'slit'+floor(hash(i*3+(m>1),q)*3));
    rim(s,WALL);
  }
  // Gutter and dome, a flat cap of copper.
  const R=(DOME**2+(APEX-WALL+.6)**2)/(2*(APEX-WALL+.6)), Y0=WALL-.6, yc=APEX-R;
  const n=48, rows=[DOME,24.6,20.8,16,10.4,4.6], Y=r=>yc+sqrt(R*R-r*r);
  for(let i=0;i<n;i++){
    const a=i*360/n,b=a+360/n;
    face([P(a,DOME-.2,Y0-.1),P(a,DRUM+.02,Y0-.1),P(b,DRUM+.02,Y0-.1),P(b,DOME-.2,Y0-.1)],uv('unit'));
    face([P(a,DOME+.25,Y0-.1),P(a,DOME+.25,Y0+.15),P(b,DOME+.25,Y0+.15),P(b,DOME+.25,Y0-.1)],uv('copper'));
    face([P(a,DOME+.25,Y0+.15),P(a,DOME-.4,Y(DOME-.4)),P(b,DOME-.4,Y(DOME-.4)),P(b,DOME+.25,Y0+.15)],uv('copper'));
    rows.slice(1).forEach((r,j)=>{const o=j?rows[j]:DOME-.4;
      if(r<12){if(i%2===0)face([P(a,o,Y(o)),P(a,r,Y(r)),P(a+720/n,r,Y(r)),P(a+720/n,o,Y(o))],uv('dome'));}
      else face([P(a,o,Y(o)),P(a,r,Y(r)),P(b,r,Y(r)),P(b,o,Y(o))],uv('dome'));});
    if(i%2===0){const c=a+720/n;
      if(true){face([P(a,4.6,Y(4.6)),P(a,.5,APEX),P(c,.5,APEX),P(c,4.6,Y(4.6))],uv('dome',0,1,1,.4));}}
  }
  // Post with four sides; m and w are half widths along and across the direction e.
  const post=([x,z],e,m,w,y,Y,c,cap=true)=>{const o=[-e[1],e[0]], q=[[-m,-w],[m,-w],[m,w],[-m,w]].map(([u,v])=>W([x+e[0]*u+o[0]*v,z+e[1]*u+o[1]*v]));
    q.forEach((p,i)=>{const s=strip(p,q[(i+1)%4]);s.surface(0,s.length,y,Y,0,uv(c));});
    if(cap){face([q[3],q[2],q[1],q[0]].map(([a,b])=>[a,Y,b]),uv(c));face(q.map(([a,b])=>[a,y,b]),uv(c));}};
  { // Dark cross on the crown of the dome.
    const e=polar(75,1); post([0,0],e,.17,.17,APEX-.3,40.2,'iron'); post([0,0],e,1.75,.15,38.2,38.55,'iron'); post([0,0],e,.6,.6,APEX-.4,APEX+.5,'copper');
  }

  // Front block: a deep porch in a brick frame, and the name over it.
  {
    const s=link(B,A), L=LEN, D=18, a=1.15, b=L-1.25, deep=4.5, H=28;
    const side=(p,q,y,Y)=>{const w=link(p,q);brick(w,0,w.length,y,Y);return w;};
    side(at(0,-5.6),at(0,0),-3,HEAD); side(at(L,0),at(L,-5.6),-3,HEAD);
    const w=[side(at(0,-D),at(0,-5.6),32,HEAD),side(at(L,-5.6),at(L,-D),32,HEAD),side(at(L,-D),at(0,-D),LOW-.1,HEAD)];
    brick(s,0,a,-3,HEAD); brick(s,b,L,-3,HEAD); brick(s,a,b,H,HEAD);
    for(const q of [s,...w,link(at(0,-5.6),at(0,0)),link(at(L,0),at(L,-5.6))])rim(q,HEAD);
    face([[0,-D],[L,-D],[L,0],[0,0]].map(([l,d])=>{const [p,q]=W(at(l,d));return [p,HEAD-.75,q];}),uv('roof'));
    // Porch.
    side(at(a,0),at(a,-deep),FLOOR,H); side(at(b,-deep),at(b,0),FLOOR,H);
    s.cap(a,b,H,0,-deep,uv('soffit')); s.cap(a,b,FLOOR,-deep,0,uv('step'));
    put(s,a,b,15.4,H,-deep,'mural'); brick(s,a,b,12.1,15.4,-deep+.5); s.cap(a,b,12.1,-deep+.5,-deep,uv('light')); s.cap(a,b,15.4,-deep,-deep+.5,uv('coping'));
    for(let i=0;i<4;i++)put(s,a+(b-a)*i/4,a+(b-a)*(i+1)/4,FLOOR,12.1,-deep,'door');
    for(let i=0;i<5;i++){const c=a+(b-a)*i/4;box(s,max(a,c-.28),min(b,c+.28),FLOOR,12.1,-deep,-deep+.5,'brick1');}
    detail(()=>{for(let i=0;i<6;i++){const c=a+(b-a)*(i+.5)/6;box(s,c-.18,c+.18,H-.14,H-.01,-deep+1,-deep+1.36,'light');}
      box(s,a,b,15.4,15.55,-deep+.02,-deep+.6,'coping'); box(s,a-.1,b+.1,H-.12,H+.1,0,.08,'coping');});
    // Raised letters. m runs from the left as seen.
    const word=(text,size,m,y,D0)=>{let u=0;for(const c of text){const [step,lines]=glyphs[c];
      if(lines)for(const line of lines.split('/'))for(const [d,ink] of [[.05,'shade'],[D0,'sign']])for(const q of signStrips(line,.78))face(q.map(([p,r])=>s.p(L-m-(u+p)*size,y+(11+r)*size,d)),uv(ink));u+=step;}return u*size;};
    let m=.7; m+=word('여의도',.136,m,31.1,.3); m+=word('순복음',.196,m,31.2,.3); word('교회',.136,m,31.1,.3);
    const en='YOIDO FULL GOSPEL CHURCH'; word(en,17.2/span(en,1),1,29.35,.18);
    // White cross on the front edge.
    const c=at(L/2,-1.6); post(c,E,.9,.7,HEAD-.75,HEAD+.5,'coping'); post(c,E,.4,.32,HEAD+.4,46.2,'cross'); 
    for(const g of [-1,1])post(at(L/2+g*1.3,-1.6),E,.95,.3,43.1,43.85,'cross');

    // Broad steps up to the porch.
    const l=-2.5, r=L+2.5, D0=3, step=round((FLOOR-foot)/.152), rise=(FLOOR-foot)/step, tread=.31, half=step>>1, flat=1.4;
    const edge=q=>D0+q*tread+(q>half?flat:0), end=edge(step-1);
    for(const [p,q] of [[l,0],[L,r]])s.cap(p,q,FLOOR,-5,0,uv('step'));
    for(let i=0;i<4;i++)put(s,l+(r-l)*i/4,l+(r-l)*(i+1)/4,FLOOR-.001,FLOOR,0,'paving');
    face([s.p(l,FLOOR,0),s.p(r,FLOOR,0),s.p(r,FLOOR,D0),s.p(l,FLOOR,D0)],uv('paving'));
    for(let q=0;q<step;q++){const y=FLOOR-q*rise, d=edge(q);
      s.surface(l,r,q===step-1?foot-3:y-rise,y,d,uv('stone')); if(q)s.cap(l,r,y,edge(q-1),d,uv('step'));}
    const line=[[-4.6,FLOOR],[D0,FLOOR],[edge(half),FLOOR-half*rise],[edge(half)+flat,FLOOR-half*rise],[end+.4,foot+.25]].map(([d,y])=>[d,y+.75]);
    for(const [p,q] of [[l-.45,l],[r,r+.45]])line.slice(1).forEach(([d1,y1],i)=>{const [d0,y0]=line[i];
      face([s.p(p,y0,d0),s.p(q,y0,d0),s.p(q,y1,d1),s.p(p,y1,d1)],uv('coping'));
      const ring=[[d0,-3],[d0,y0],[d1,y1],[d1,-3]];
      cut(ring,([d,y])=>s.p(p,y,d)); cut([...ring].reverse(),([d,y])=>s.p(q,y,d));
      if(i===line.length-2)s.surface(p,q,-3,y1,d1,uv('stone'));});
    detail(()=>{ // rails
      for(const m of [l+.35,L/2-.7,L/2+.7,r-.35]){line.slice(1).forEach(([d1,y1],i)=>{let [d0,y0]=line[i]; if(!i)d0=D0-1.2;
          const h=.2; for(const [o,O] of [[0,.07],[-.45,.04]]){const f=[[m-.035,y0+h+o,d0],[m+.035,y0+h+o,d0],[m+.035,y1+h+o,d1],[m-.035,y1+h+o,d1]];
            face(f.map(v=>s.p(v[0],v[1]+O,v[2])),uv('steel'));
            for(const g of [-.035,.035]){const v=[s.p(m+g,y0+h+o,d0),s.p(m+g,y0+h+o+O,d0),s.p(m+g,y1+h+o+O,d1),s.p(m+g,y1+h+o,d1)];face(g<0?v:v.reverse(),uv('steel'));}}
          const c=s.p(m,0,d1);post([c[0]-X,c[2]-Z],E,.035,.035,y1-.75,y1+h,'steel',false);});}
    });
  }

  // Roof units.
  for(const [a,r,m,w,h] of [[222,39,3,2,1.7],[240,42,2,1.4,1.3],[262,36,3.4,2.2,1.9],[322,38,2.6,2,1.6],[372,32,1.6,1,1.2],[250,33,1.2,1.2,1]])post(polar(a,r),polar(a+90,1),m,w,LOW-.05,LOW+h,'unit');

  // Cross frame on the plaza: two bent white posts, a latticed steel cross between them.
  {
    const y0=frame, half=4.6, out=[E[1],-E[0]], w=.5, dep=2;
    const pt=(l,y,d)=>{const [p,q]=W([FRAME[0]+E[0]*l+out[0]*d,FRAME[1]+E[1]*l+out[1]*d]);return [p,y0+y,q];};
    for(const g of [-1,1]){
      // Profile in the plane of the frame: outer line, then inner line.
      const O=[[half+w,-3],[half+w,33.4],[.75,37.4]], I=[[half-w,-3],[half-w,32.7],[.75,35.9]];
      const f=(q,c)=>face(g>0?q:q.reverse(),uv(c));
      for(let i=0;i<2;i++){
        const [o,p]=[O[i],O[i+1]], [u,v]=[I[i],I[i+1]], at3=([l,y],d)=>pt(g*l,y,d);
        f([at3(u,dep),at3(v,dep),at3(p,dep),at3(o,dep)],'white'); f([at3(o,-dep),at3(p,-dep),at3(v,-dep),at3(u,-dep)],'white');
        f([at3(o,dep),at3(p,dep),at3(p,-dep),at3(o,-dep)],'white'); f([at3(u,-dep),at3(v,-dep),at3(v,dep),at3(u,dep)],'white');
        if(i)f([at3(v,-dep),at3(p,-dep),at3(p,dep),at3(v,dep)].reverse(),'white');
      }
      // Low side brace.
      const leg=[FRAME[0]+E[0]*g*9.3,FRAME[1]+E[1]*g*9.3]; post(leg,E,.35,.6,y0-3,y0+6.4,'white');
      const q=[[half+w,8.6],[half+w,9.6],[9.65,6.9],[9.65,6.1]];
      for(const d of [.5,-.5]){const v=q.map(([l,y])=>pt(g*l,y,d));f(d>0?v:v.reverse(),'white');}
      f([q[1],q[2]].flatMap(([l,y],i)=>i?[pt(g*l,y,.5),pt(g*l,y,-.5)]:[pt(g*l,y,-.5),pt(g*l,y,.5)]).reverse(),'white');
      f([q[0],q[3]].flatMap(([l,y],i)=>i?[pt(g*l,y,.5),pt(g*l,y,-.5)]:[pt(g*l,y,-.5),pt(g*l,y,.5)]),'white');
    }
    // Lattice beam from a to b with a square section.
    const bar=(p,q,r)=>{ // thin square bar between two points [l,y,d]
      const v=[q[0]-p[0],q[1]-p[1],q[2]-p[2]], len=hypot(...v), n=v.map(c=>c/len), t=Math.abs(n[2])>.9?[1,0,0]:[0,0,1];
      const c=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], u0=c(n,t), ul=hypot(...u0), u=u0.map(e=>e/ul*r), w2=c(n,u.map(e=>e/r)).map(e=>e*r);
      const k4=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>u.map((e,i)=>e*a+w2[i]*b));
      k4.forEach((a,i)=>{const b=k4[(i+1)%4], m=(o,s)=>pt(o[0]+s[0],o[1]+s[1],o[2]+s[2]);
        face([m(p,b),m(q,b),m(q,a),m(p,a)].reverse(),uv('steel'));});
    };
    const g=.48, V=(s,t,d)=>[s*g,t,d*g], U=(s,t,d)=>[t,26.9+s*g,d*g];
    for(const s of [-1,1])for(const d of [-1,1]){bar(V(s,16.1,d),V(s,30.3,d),.055);bar(U(s,-half+w,d),U(s,half-w,d),.055);}
    for(const d of [-1,1]){
      for(let i=0;i<14;i++){const y=16.1+i*14.2/14,Y=y+14.2/14,z=i%2?1:-1;bar(V(z,y,d),V(-z,Y,d),.035);detail(()=>{bar(V(-1,y,d),V(1,y,d),.03);bar([d*g,y,-z*g],[d*g,Y,z*g],.03);});}
      for(let i=0;i<8;i++){const x=-half+w+i*8.2/8,x1=x+8.2/8,z=i%2?1:-1;bar(U(z,x,d),U(-z,x1,d),.035);detail(()=>bar(U(-1,x,d),U(1,x,d),.03));}
    }
    bar([-.8,36.9,0],[.8,36.9,0],.06); bar([-.8,36.3,0],[.8,36.3,0],.06);
  }

  const asset=await pack(k,png);
  const arcs=(a,b,m,r)=>Array.from({length:m+1},(_,i)=>polar(a+(b-a)*i/m,r));
  const rect=(l,r,d,D)=>[at(l,d),at(l,D),at(r,D),at(r,d)].map(p=>p.map(fix)).reverse();
  const f2=pts=>pts.map(p=>p.map(fix)), low=-4;
  const coll=[
    {pts:f2(arcs(0,345,23,DRUM)),low,h:WALL-.7},
    ...[25,20,14,7].map((r,i)=>({pts:f2(arcs(0,337.5,15,r)),low:18+i*2,h:fix(Y(r))})),
    ...[[207.7,240,4],[240,275.9,5],[275.9,304.3,3],[304.3,335.3,4]].map(([a,b,m])=>({pts:f2([...arcs(a,b,m,m===3?47.9:RING),...arcs(b,a,m,DRUM)]),low,h:LOW})),
    {pts:f2([...arcs(351,409.6,7,NORTH),...arcs(409.6,351,7,DRUM)]),low,h:LOW},
    {pts:f2([...TURN,polar(351,DRUM),polar(335.3,DRUM)]),low,h:LOW},{pts:f2([...SOUTH,polar(207.7,DRUM)]),low,h:LOW},
    {pts:rect(0,LEN,-18,-4.5),low,h:HEAD-.7},{pts:rect(0,1.15,-4.5,0),low,h:HEAD-.7},{pts:rect(LEN-1.25,LEN,-4.5,0),low,h:HEAD-.7},{pts:rect(1.15,LEN-1.25,-4.5,0),low:28,h:HEAD-.7},
    // Steps in low slabs that can be walked.
    ...Array.from({length:16},(_,i)=>({pts:rect(-2.5,LEN+2.5,-4.5,3+i*.98),low,h:fix(FLOOR-(FLOOR-foot)*i/16)})),
    ...[-4.6,4.6].map(l=>({pts:[[l-.5,-2],[l+.5,-2],[l+.5,2],[l-.5,2]].map(([a,d])=>at(LEN/2+a,54+d).map(fix)).reverse(),low,h:frame+33})),
  ];
  const red=0x7a4839, box4=(c,e,m,w)=>{const o=[-e[1],e[0]];return [[-m,-w],[m,-w],[m,w],[-m,w]].map(([u,v])=>[c[0]+e[0]*u+o[0]*v,c[1]+e[1]*u+o[1]*v]);};
  const far=[
    ...[[224,20,8.6],[250,20,8.6],[278,21,8.6],[310,26,8.6]].map(([a,m,w])=>farBlock(box4(polar(a,37.5),polar(a+90,1),m*.55,w+.4),TOP,red)),
    farBlock(box4(polar(20,31.5),polar(110,1),16,3),TOP,red), farBlock(box4([0,0],[1,0],20.5,20.5),WALL,red), farBlock(box4([0,0],E,17,17),28,0x87967f),
    farBlock(box4(at(LEN/2,-9),E,LEN/2,9),HEAD,red),
    ...[-4.6,4.6].map(l=>farBlock(box4(at(LEN/2+l,54),E,.55,2),36,0xc4c4be)),
    farBlock(box4(at(LEN/2,-1.6),E,.4,.32),46,0xdedfd9,HEAD-1),
  ];
  return {asset,coll,far};
}
