// Beonsachang in Samcheong-dong: the casting workshop of the royal arsenal,
// finished in 1884, now on the grounds of the Korea Financial Training Institute.
// Sources: two photographs on Wikimedia Commons (Beonsachang 01 and 02: the long
// front with its right end, and that gable square on), the Encyclopedia of Korean
// Culture (granite door, side door with a red brick rim, king post roof) and press
// texts for the size (8.5 m wide, 217.6 m2, so 25.6 m long; some texts say 33 m,
// which neither the area nor the bays of the photograph allow).
// The nine bays, heights and the raised roof were measured in the photographs.
// Estimates: OpenStreetMap way 633165622 has no name; it is taken for the workshop
// because its size fits and no other plan on the grounds does. That the front looks
// west to the lawn follows from the rising wood behind it. The two bays at the
// left end of the front, the back, the far gable and the lit rooms are estimates.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,round,hypot}=Math;
// u runs along the front from the left as seen (north), v out to the lawn (west).
const L=25.6, D=8.5, U=[-.0432,.99907], V=[-.99907,-.0432], M=[422.7,-2231.85];
const P=(u,v)=>[M[0]+(u-L/2)*U[0]+(v+D/2)*V[0],M[1]+(u-L/2)*U[1]+(v+D/2)*V[1]];
const G=61.3, PITCH=.62, WALL=4.55, OVER=.42, EAVE=WALL-OVER*PITCH, RIDGE=WALL+D/2*PITCH;
const BACK=2.05, END=4.4, FOOT=WALL+BACK*PITCH, LOUVRE=FOOT+.68, HIGH=6.62, REACH=.45, CREST=HIGH+(D/2-BACK+REACH)*PITCH;   // the raised roof
const BAY=i=>2.32+i*2.62;                                          // from the right end

export function place(heightAt) {
  const [x,z]=P(L/2,-D/2), g=heightAt(x,z), pin=P(L/2,1);
  return {
    id:'beonsachang',near:400,name:'번사창',english:'Beonsachang Arsenal Workshop',gu:'종로구',x,z,h:fix(G+CREST+.42-g),r:15,
    base:fix(G-g),
    tile:'0_-5',
    // The yard is level up to the wood; the elevation grid climbs through the house.
    levels:LEVELS,
    parcels:[{index:78,was:3.5,h:3.5,tint:[112,108,102],at:[421,-2232.7],key:'a0129f444c80d015768a1c9abe2c6cbc56951be1cf589c965d52335c901310a3',
      pts:[[21,-2.5],[4.6,-2.5],[4.6,-6],[21,-6]].map(p=>P(...p).map(fix)).reverse()}],
    bare:[['0_-5',[78]]],
    pins:[{x:fix(pin[0]),z:fix(pin[1]),h:9,name:'번사창',english:'Beonsachang Arsenal Workshop'}],
  };
}
const LEVELS=[[420,-2250,62.3,61.5],[420,-2240,62.2,61.3],[420,-2230,61.8,61.2],[420,-2220,61.4,61.2],[430,-2240,63.4,61.9],[430,-2230,62.9,61.7],[430,-2220,62.3,61.5]];

export async function build(site) {
  const k=kit(site,[['tile',[98,100,102]],['plaster',[186,184,176]],['red',[112,42,42]],['deepred',[78,32,33]],['green',[74,116,100]],['stone',[172,162,142]],['dim',[112,106,96]],
    ['rim',[140,82,62]],['brickend',[104,99,91]],['iron',[44,45,46]]],.88,256);
  const {cell,uv,png,box,put,detail,face}=k, {x,z,base:B}=site;
  const m=masonry(k,P,B), {side,at,dir,plane,sheet,flat,area,wall,ring,slope}=m;

  // Chinese bricks of 25 by 5 cm: 3 m wide, 24 courses of 6 cm to 1.44 m.
  const bond=(tone,joint)=>(u,v,i,j)=>{
    const row=floor(j/5), a=(i+(row%2?10:0)+(row%4>1?5:0))%248, q=floor(a/20.67), gap=j%5===4||floor(a%20.67)===0;
    return pair(gap?joint:tone(hash(q,row+3),hash(q+17,row)).map(c=>c*(.93+.12*hash(i>>1,j))),[4,4,4]);
  };
  cell('worn',0,0,252,124,bond((t,o)=>o>.955?[128,92,76]:o>.87?[92,88,84]:mix([127,120,110],[99,95,89],t),[118,114,107]));
  cell('repair',0,126,252,64,bond((t,o)=>o>.9?[128,124,116]:mix([106,103,98],[80,79,78],t),[146,143,135]));
  // Rows of round tiles over pans, 3.3 by 2.4 m.
  cell('giwa',254,0,124,100,(u,v,i,j)=>{const a=i%12, r=a<5?[.86,1.12,1.2,1.06,.8][a]:[.56,.62,.68,.7,.68,.62,.54][a-5];
    return pair([99,101,103].map(c=>c*r*(j%12===11?.82:1)*(.93+.12*hash(floor(i/12),floor(j/12)))),[4,4,5]);});
  // Closed shutters of green boards; in some rooms light shows between them.
  for(let n=0;n<3;n++)cell('shutter'+n,380+n*44,0,42,90,(u,v,i,j)=>{
    const a=i%8, gap=a<2, bar=j===40||j===41, nail=!gap&&a===5&&j%9===4;
    return pair(gap?[30,52,46]:bar?[50,84,74]:nail?[46,70,62]:mix([84,132,113],[66,108,94],hash(floor(i/8)+n*7,2)*.6+v*.4),gap&&n===1?[190,146,84]:[5,7,6]);
  });
  // Two leaves of red planks with rows of nails, 1.1 by 1.8 m.
  cell('door',254,102,60,100,(u,v,i,j)=>{const split=i===27||i===28, plank=i%7===0, nail=(j%18===9)&&i%4===2;
    const pull=j>50&&j<56&&(i===25||i===30);
    return pair(split?[44,18,19]:pull||nail?[52,42,40]:[116,45,45].map(c=>c*(plank?.72:.92+.14*hash(floor(i/7),j>>4))),[6,3,3]);});
  // Barred light over the door, lit from the hall.
  cell('fan',316,102,46,30,(u,v,i,j)=>pair(i%6<2?[58,30,30]:[38,40,40],i%6<2?[10,6,5]:[176,136,82]));
  // Slatted openings of the raised roof, one of two frames of a bay.
  cell('louvre',364,102,124,30,(u,v,i,j)=>{const edge=i<4||i>115;return pair(edge?[70,108,94]:j%6<2?[52,48,42]:mix([140,130,114],[112,104,92],hash(floor(j/6),2)),edge?[5,7,6]:j%6<2?[96,70,40]:[8,6,4]);});
  // Side of a ridge: plaster lines between flat tiles, 3 m long.
  cell('ridge',364,134,124,20,(u,v,i,j)=>pair(j%5===4?[150,149,144]:i%17===0?[66,68,70]:[90,92,95].map(c=>c*(.92+.14*hash(floor(i/17),floor(j/5)))),[4,4,4]));
  // Red brick set as teeth under the eaves, 3 m.
  cell('teeth',364,156,124,12,(u,v,i,j)=>pair(j>5?[96,68,56]:i%7<4?[126,82,66]:[50,42,38],[3,3,3]));
  // Bricks on end over the lintels, 1.66 m.
  cell('soldier',364,170,124,18,(u,v,i,j)=>pair(i%8===7||j===0?[126,120,110]:mix([112,106,96],[92,88,82],hash(i>>3,4)),[4,4,4]));
  // Long dressed stones of the foot, 5 m.
  cell('foot',0,192,180,30,(u,v,i,j)=>{const q=floor(i/44);return pair((i%44===0||j>24)?[104,98,86]:[166,157,138].map(c=>c*(.86+.1*hash(q,4)+.14*hash(i,j))),[4,4,4]);});

  const WORN=['worn',3,1.44,.48,.24,2/252], GREY=['repair',3,.72,.48,.24,2/252], GIWA=['giwa',3.3,2.4,.33,.29];
  const TURN=3.36;                                                 // worn brick below, repaired grey brick above
  const base=(s,len,gaps=[])=>{
    let a=-.05; for(const [g,h] of [...gaps,[len+.05,0]]){
      for(let q=a;q<g-.01;q+=5){const e=min(g,q+5);put(s,q,e,B,B+.34,.06,'foot',0,(e-q)/5);}
      s.surface(a,g,B-3,B,.06,uv('dim')); s.cap(a,g,B+.34,0,.06,uv('stone')); a=h;
    }
  };
  let seed=0;
  const shutter=(s,{a,b,f,h,d})=>{
    put(s,a+.07,b-.07,B+f+.06,B+h-.07,d,'shutter'+floor(hash(++seed,6)*3));
    for(const [l,r,y,Y] of [[a,a+.08,f,h],[b-.08,b,f,h],[a+.08,b-.08,f,f+.07],[a+.08,b-.08,h-.08,h]])box(s,l,r,B+y,B+Y,d,d+.07,'red');
  };
  // Opening under a red lintel, and one under a flat arch of brick on end.
  const plain=c=>({c,w:1,f:1.34,h:3.02,q:.2,floor:'brickend',draw:(s,o)=>{shutter(s,o);box(s,o.a-.34,o.b+.34,B+3.02,B+3.12,-.02,.05,'red');
    detail(()=>put(s,o.a-.33,o.b+.33,B+3.12,B+3.36,.012,'soldier'));}});
  const curved=(c,w=.96,q=.24)=>({c,w,f:1.36,h:3.08,rise:.1,n:4,q,floor:'brickend',draw:(s,o)=>{shutter(s,{...o,h:3}); s.surface(o.a,o.b,B+2.9,B+3.1,o.d,uv('red'));
    const n=13; detail(()=>{for(let i=0;i<n;i++){const t=j=>{const a=(j/n-.5)*(w+.16),y=3.08-.1*(2*a/w)**2;return [o.c+a,y,o.c+a*1.14,y+.24];}, [p,y,P_,Y]=t(i+.06), [r,h,R,H]=t(i+.94);
      face([s.p(p,B+y,.03),s.p(P_,B+Y,.03),s.p(R,B+H,.03),s.p(r,B+h,.03)],uv(i%6===2?'rim':'brickend'));}});}});
  // Arched head of a door as a fan of the drawing "fan".
  const arch=(s,c,y,r,d)=>{const pts=[[c-r,y]];for(let i=1;i<8;i++){const t=Math.PI-Math.PI*i/8;pts.push([c+r*Math.cos(t),y+r*Math.sin(t)]);}pts.push([c+r,y]);
    sheet((q,h)=>s.p(q+c-1,B+h+y,d),pts.map(([q,h])=>[q-c+1,h-y]),'fan',2,1);
    ring(s,c,y,r-.07,r+.07,d,d+.05,'red',10);};
  const planks=(s,c,w,y,d)=>put(s,c-w/2,c+w/2,B+.1,B+y,d,'door');

  // Long sides. The back is an estimate: the same bays without doors.
  const front=side(L,0,0,0), rear=side(0,-D,L,-D);
  {
    const s=front, g=BAY(3), r=BAY(6);
    const granite={c:g,w:1.1,f:.1,h:2.42,rise:.55,n:10,q:.42,floor:'stone',draw:(t,o)=>{
      planks(t,g,1.1,1.8,o.d); arch(t,g,1.87,.5,o.d); box(t,o.a,o.b,B+1.78,B+1.88,o.d,o.d+.12,'red');
      for(const q of [-1,1]){const [a,b]=q<0?[g-.98,g-.55]:[g+.55,g+.98], [e,h]=q<0?[g-1.03,g-.53]:[g+.53,g+1.03];
        box(t,a,b,B+.42,B+1.6,0,.1,'stone'); box(t,e,h,B-.3,B+.42,0,.14,'stone'); box(t,e,h,B+1.6,B+1.82,0,.14,'stone');
        detail(()=>{for(const y of [.8,1.2])t.surface(a,b,B+y,B+y+.018,.102,uv('dim'));});}
      ring(t,g,1.85,.55,.76,0,.09,'stone',10); ring(t,g,1.85,.76,.94,0,.15,'stone',10);
    }};
    const rimmed={c:r,w:1.16,f:.1,h:2.33,rise:.58,n:10,q:.4,floor:'stone',draw:(t,o)=>{planks(t,r,1.16,1.76,o.d); arch(t,r,1.75,.58,o.d); box(t,o.a,o.b,B+1.7,B+1.78,o.d,o.d+.08,'red'); hood(t,r,1.75,.58);}};
    const holes=[curved(BAY(0)),curved(BAY(1)),plain(BAY(2)),granite,plain(BAY(4)),plain(BAY(5)),rimmed,plain(BAY(7)),plain(BAY(8))];
    wall(s,0,L,0,TURN,holes,WORN,'brickend'); area(s,0,L,TURN,WALL-.1,0,GREY); base(s,L,[[g-1.03,g+1.03],[r-1.1,r+1.1]]);
    wall(rear,0,L,0,TURN,Array.from({length:9},(_,i)=>plain(BAY(i))),WORN,'brickend'); area(rear,0,L,TURN,WALL-.1,0,GREY); base(rear,L);
  }
  // Thick hood of two brick rings that ends in small brackets, in a rim of red brick.
  function hood(t,c,y,r){
    ring(t,c,y,r,r+.12,0,.06,'brickend',10); ring(t,c,y,r+.12,r+.27,0,.13,'brickend',10);
    for(const q of [-1,1]){const [a,b]=q<0?[c-r-.27,c-r-.02]:[c+r+.02,c+r+.27];box(t,a,b,B+y-.2,B+y,0,.13,'brickend');
      const [e,h]=q<0?[c-r-.52,c-r]:[c+r,c+r+.52]; box(t,e,h,B-.3,B+.42,0,.08,'stone');
      const [m0,m1]=q<0?[c-r-.52,c-r-.44]:[c+r+.44,c+r+.52]; box(t,m0,m1,B+.42,B+y,0,.03,'rim');}
    ring(t,c,y,r+.4,r+.48,0,.03,'rim',10);
  }
  // Gables: the right one from its photograph, the other without a door.
  for(const [s,door] of [[side(L,-D,L,0),true],[side(0,0,0,-D),false]]){
    const c=D/2, entry={c,w:1.2,f:.1,h:2.3,rise:.6,n:10,q:.45,floor:'stone',draw:(t,o)=>{planks(t,c,1.2,1.72,o.d); arch(t,c,1.7,.6,o.d); hood(t,c,1.7,.6);}};
    wall(s,0,D,0,TURN,[curved(1.75,1.15,.4),...(door?[entry]:[]),curved(D-1.75,1.15,.4)],WORN,'brickend'); base(s,D,door?[[c-1.12,c+1.12]]:[]);
    sheet(flat(s),[[0,TURN],[0,WALL-.05],[c,RIDGE-.05],[D,WALL-.05],[D,TURN]],...GREY);
    detail(()=>sheet(flat(s,.012),[[2.85,TURN],[3,3.9],[5.6,3.9],[5.75,TURN]],...WORN));
  }

  // Roofs: planes with their drawing, and the round tiles as real ridges close by.
  const rows=(s,l,r,t0,t1,y,ends=true)=>{for(let c=.261+.33*Math.ceil((l+.08-.261)/.33);c<r-.08;c+=.33){                    // on the rows of the drawing
      const p=(o,t,h)=>s.p(c+o,B+y+t*PITCH+h,-t), up=[0,1,0], a=s.p(1,0,0).map((v,j)=>v-s.p(0,0,0)[j]);
      detail(()=>{for(const q of [-1,1])plane([p(q*.085,t0,0),p(q*.02,t0,.075),p(q*.02,t1,.075),p(q*.085,t1,0)],'tile',a.map((v,j)=>v*q+up[j]*.5));
        if(ends){const o=t0-.02, c=uv('plaster');face([p(-.085,o,-.02),p(-.05,o,.07),p(.05,o,.07),p(.085,o,-.02)],c);face([p(-.05,o,-.08),p(-.085,o,-.02),p(.085,o,-.02),p(.05,o,-.08)],c);}});}
  };
  // Eave: dark tile edge, red board and soffit, d metres out of the wall.
  const eave=(s,l,r,y,d)=>{s.surface(l,r,B+y-.07,B+y,0,uv('tile'));s.surface(l,r,B+y-.2,B+y-.07,-.03,uv('red'));s.cap(l,r,B+y-.2,-.03,-d-.02,uv('deepred'));};
  // Ridge of laid tiles from (u) to (U) along v, its ends raised a little.
  const crest=(u,U_,v,y,h=.27)=>{
    const e=.5, line=[[u,h+.1],[u+e,h],[U_-e,h],[U_,h+.1]];
    for(const q of [-1,1])for(let i=1;i<4;i++){const [a,ya]=line[i-1],[b,yb]=line[i];
      for(let c=a;c<b-.01;c+=3){const f=min(b,c+3),lift=t=>ya+(yb-ya)*(t-a)/(b-a);
        plane([at(c,v+q*.13,y-.1),at(c,v+q*.13,y+lift(c)),at(f,v+q*.13,y+lift(f)),at(f,v+q*.13,y-.1)],uv('ridge',0,(f-c)/3),dir(0,q));}
      detail(()=>plane([at(a,v+q*.17,y+ya-.02),at(a,v,y+ya+.09),at(b,v,y+yb+.09),at(b,v+q*.17,y+yb-.02)],'tile',dir(0,q*.3,1)));
      plane([at(a,v+q*.13,y+ya),at(a,v,y+ya+.02),at(b,v,y+yb+.02),at(b,v+q*.13,y+yb)],'tile');}
    for(const [w,o] of [[u,-1],[U_,1]])plane([at(w,v-.13,y-.1),at(w,v+.13,y-.1),at(w,v+.13,y+h+.1),at(w,v-.13,y+h+.1)],'tile',dir(o,0));
    detail(()=>{for(const [w,o] of [[u,-1],[U_,1]])plane([at(w,v-.17,y+h+.08),at(w,v+.17,y+h+.08),at(w,v,y+h+.19)],'tile',dir(o,0));});
  };
  // Red barge boards, a row of tile ends above them, under both slopes of a gable at u.
  const barge=(u,o,v0,v1,y,Y,wide)=>{ // edges at v0 (height y), top at v1 (height Y)
    const w=u+o*.36, g=(q,h)=>at(w,q,h), low=y-wide, n=round(hypot(v1-v0,Y-y)/.3);
    plane([g(v0,low),g(v0,y-.04),g(v1,Y-.04),g(v1,Y-wide)],'red',dir(o,0));
    plane([at(u-.02*o,v0,low),g(v0,low),g(v1,Y-wide),at(u-.02*o,v1,Y-wide)],'deepred',[0,-1,0]);
    plane([at(u+.05*o,v0,y+.03),at(w+o*.09,v0,y+.03),at(w+o*.09,v1,Y+.03),at(u+.05*o,v1,Y+.03)],'tile');
    plane([at(w+o*.09,v0,y-.05),at(w+o*.09,v0,y+.03),at(w+o*.09,v1,Y+.03),at(w+o*.09,v1,Y-.05)],'tile',dir(o,0));
    plane([g(v0,y-.05),at(w+o*.09,v0,y-.05),at(w+o*.09,v1,Y-.05),g(v1,Y-.05)],'deepred',[0,-1,0]);
    detail(()=>{for(let i=0;i<n;i++){const t=(i+.5)/n, r=.075/(v1-v0), p=(e,h)=>at(w+o*.12,v0+(v1-v0)*(t+e*r),y+(Y-y)*(t+e*r)+h);
      plane([p(-1,-.08),p(-.6,.07),p(.6,.07),p(1,-.08)],'plaster',dir(o,0));}
      plane([at(w-o*.12,v0,y+.04),at(w-o*.02,v0,y+.13),at(w-o*.02,v1,Y+.13),at(w-o*.12,v1,Y+.04)],'tile',dir(-o*.3,0,1)); plane([at(w-o*.02,v0,y+.13),at(w+o*.09,v0,y+.03),at(w+o*.09,v1,Y+.03),at(w-o*.02,v1,Y+.13)],'tile',dir(o*.3,0,1));});
  };
  const O=.4, half=D/2+OVER, mid=-D/2, a0=END+O, b0=L-END+O;       // along an eave that starts O before the gable
  for(const s of [side(L+O,OVER,-O,OVER),side(-O,-D-OVER,L+O,-D-OVER)]){
    const len=s.length, up=OVER+BACK;
    slope(s,[[0,0],[0,half],[a0,half],[a0,0]],EAVE,PITCH,GIWA); slope(s,[[a0,0],[a0,up],[b0,up],[b0,0]],EAVE,PITCH,GIWA); slope(s,[[b0,0],[b0,half],[len,half],[len,0]],EAVE,PITCH,GIWA);
    rows(s,.15,a0,0,half-.1,EAVE); rows(s,a0,b0,0,up,EAVE); rows(s,b0,len-.15,0,half-.1,EAVE); eave(s,0,len,EAVE,OVER);
  }
  for(const s of [front,rear])for(let q=0;q<L-.01;q+=3){const e=min(L,q+3);put(s,q,e,B+EAVE-.4,B+EAVE-.18,.04,'teeth',0,(e-q)/3);s.cap(q,e,B+EAVE-.4,.04,0,uv('dim'));}
  for(const [u,o] of [[0,-1],[L,1]]){barge(u,o,OVER,mid,EAVE,RIDGE,.46);barge(u,o,-D-OVER,mid,EAVE,RIDGE,.46);}
  crest(-.42,END+.1,mid,RIDGE); crest(L-END-.1,L+.42,mid,RIDGE);
  // Raised roof on red posts with green brackets, slats between them.
  {
    const w0=END, w1=L-END, h=REACH, rise=D/2-BACK;
    for(const s of [side(w1,-BACK,w0,-BACK),side(w0,-D+BACK,w1,-D+BACK)]){
      const n=s.length, posts=[0,...[1,2,3,4,5,6].map(i=>(BAY(i)+BAY(i+1))/2-END),n], Y=LOUVRE;
      for(let i=1;i<posts.length;i++){const [a,b]=[posts[i-1],posts[i]], c=(a+b)/2;for(const [l,r] of [[a,c],[c,b]])put(s,l,r,B+FOOT-.02,B+Y,0,'louvre');}
      s.surface(0,n,B+Y,B+HIGH+.12,0,uv('green')); s.surface(0,n,B+FOOT-.3,B+FOOT-.02,0,uv('dim'));
      for(const p of posts){const a=max(0,p-.11),b=min(n,p+.11);box(s,a,b,B+FOOT-.05,B+Y-.12,0,.09,'red');box(s,a-.02,b+.02,B+Y-.14,B+Y+.06,0,.3,'green');}
    }
    for(const s of [side(w1+O,-BACK+h,w0-O,-BACK+h),side(w0-O,-D+BACK-h,w1+O,-D+BACK-h)]){
      const n=s.length, run=rise+h; slope(s,[[0,0],[0,run],[n,run],[n,0]],HIGH,PITCH,GIWA); rows(s,.15,n-.15,0,run-.1,HIGH); eave(s,0,n,HIGH,h);
    }
    for(const [u,o] of [[w0,-1],[w1,1]]){
      const top=HIGH+h*PITCH, c=D/2, e=flat(o>0?side(u,-D,u,0):side(u,0,u,-D));
      sheet(e,[[BACK,FOOT-.05],[BACK,top-.02],[c,CREST-.02],[c,RIDGE-.05]],...GREY); sheet(e,[[c,RIDGE-.05],[c,CREST-.02],[D-BACK,top-.02],[D-BACK,FOOT-.05]],...GREY);
      barge(u,o,-BACK+h,mid,HIGH,CREST,.3); barge(u,o,-D+BACK-h,mid,HIGH,CREST,.3);
    }
    crest(w0-O-.06,w1+O+.06,mid,CREST);
  }

  const asset=await pack(k,png), local=r=>r.map(p=>P(...p)).map(([a,b])=>[a-x,b-z]);
  const rect=(a,b,c,d)=>[[c,d],[a,d],[a,b],[c,b]], body=(a,b,c,d,h,l=-4)=>({pts:local(rect(a,b,c,d)),low:B+l,h:B+h});
  const coll=[body(0,-D,L,0,WALL),body(-O,-D-OVER,L+O,OVER,WALL+.3,EAVE-.2),body(-O,-6.6,L+O,-1.9,6.1,WALL),body(END,-D+BACK-.3,L-END,-BACK+.3,7.2,6),body(END,-5.6,L-END,-2.9,CREST,7.1)];
  const wallTone=0x78736b, roofTone=0x66686a, far=[farBlock(local(rect(0,-D,L,0)),B+WALL,wallTone),farBlock(local(rect(-.3,-6.9,L+.3,-1.6)),B+5.9,roofTone),farBlock(local(rect(END,-6.1,L-END,-2.4)),B+CREST-.3,roofTone)];
  return {asset,coll,far};
}
