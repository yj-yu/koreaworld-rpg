// Arko Art Center, Marronnier Park, Daehak-ro. Red brick, 1979, by Kim Swoo-geun.
// Sources: OpenStreetMap way 750371348 (plan, two rectangles 2 degrees off
// the grid, the east side drawn in between the map and the lot) and one aerial photograph from the south-west. Heights, windows,
// slots and the roof volumes were measured in that photograph with a camera
// fitted to the map, good to about half a metre. The west wall of irregular
// projecting bricks and the layered openings follow a published description.
// Estimates: the north and east sides, the depth of the porch, the way through
// the building, the size of the projecting bricks and the lit rooms.
// The coloured emblem on the west wall is left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,ceil}=Math;

// Shared by the two neighbours: brick drawing, walls with openings, slots.
export function brickwork(site,extra=[]) {
  const k=kit(site,[['cope',[150,132,120]],['shade',[65,51,48]],['hole',[34,27,26],[3,2,2]],['frame',[62,60,58],[7,6,5]],['white',[206,204,198],[14,14,14]],
    ['header',[117,90,81]],['deck',[172,172,166]],['green',[88,118,100]],['step',[150,146,138]],['steel',[128,132,132]],['letter',[214,212,204],[172,166,150]],...extra],.86,512);
  const {cell,uv,strip,roof,put,box,detail,face}=k, B=site.base;
  // 4.8 by 2.4 m: 32 courses. Every third course shows headers.
  const TONES=[[110,82,75],[116,87,79],[120,91,83],[113,83,76],[105,78,71],[124,96,87]];
  const paint=(seed,rough)=>{
    const brick=(row,i)=>{
      const heads=row%3===2, w=heads?8:16, off=heads?4:(row%2)*8, n=floor((i+off)/w), wrap=388/w;
      const id=n%floor(wrap), out=rough&&hash(id*7+seed,row*3+seed)>(heads?.72:.9);
      return {at:(i+off)%w,w,id,out};
    };
    return (u,v,i,j)=>{
      const row=floor(j/6), y=j%6, b=brick(row,i), up=brick((row+31)%32,i);
      const tone=TONES[floor(hash(b.id+seed*13,row+seed)*TONES.length)];
      let f=1;
      if(y===5)f=b.out?.5:j===191?.94:.82;                              // bed joint, or shade under a brick that stands out
      else if(b.at===b.w-1)f=b.out?.55:.85;
      else if(b.out)f=y===0?1.22:1.08;
      else if(up.out&&y<2)f=y?.72:.56;
      return pair(tone.map(c=>c*f),[4,3,3]);
    };
  };
  cell('brick0',6,6,392,196,paint(3,false));
  cell('rough0',6,202,392,196,paint(5,site.rough));
  // Plain brick tone beside the drawings keeps distant joints even.
  [[0,0,398,6],[0,6,6,392],[398,0,6,398],[0,398,404,8]].forEach((q,n)=>cell('pad'+n,...q,()=>pair([102,78,71],[4,3,3])));
  // Dark metal windows, two lights with a transom.
  for(let n=0;n<4;n++)cell('win'+n,404,n*70,56,68,(u,v,i,j)=>{
    if(i<3||i>48||j<3||j>60||i===25||i===26||j===44||j===45)return pair([66,64,61],[8,7,6]);
    const blind=n===2?.45:n===1&&i>26?.25:0;
    let day=mix([82,98,104],[38,48,54],v); if(v<blind)day=mix(day,[176,172,160],.55);
    return pair(day,n===1?mix([216,194,146],[134,114,78],v):n===3&&i<26?[96,84,60]:[8,9,11]);
  });
  // Shop front glass, 3 by 3 m, warm hall behind.
  cell('hall',404,282,108,110,(u,v,i,j)=>i%35<2||j<2||j>103||j===30?pair([58,57,55],[10,9,7]):
    pair(mix([74,82,84],[34,38,40],v),mix([226,204,156],[126,106,72],v)));
  cell('doors',460,0,52,68,(u,v,i,j)=>i<2||i>45||j<2||i===23||i===24||j===14?pair([54,53,51],[9,8,6]):
    (i===20||i===27)&&j>32&&j<44?pair([150,148,142],[40,36,28]):pair(mix([78,86,88],[36,40,42],v),mix([228,206,158],[142,120,82],v)));
  cell('roofing',0,406,124,90,(u,v,i,j)=>pair([170,170,164].map(c=>c*(i%30===0?.9:.95+.06*hash(i>>3,j>>3))),[4,4,5]));
  cell('louvre',128,406,60,60,(u,v,i,j)=>pair(j%5<2?[96,100,100]:[150,154,152],[5,5,5]));

  const W=site.world;
  const sides=ring=>ring.map((p,i)=>strip(W(p),W(ring[(i+1)%ring.length])));
  const T=2.4, U=4.85;
  const skin=(s,l,r,y,Y,d=0,name='brick')=>{
    for(let a=l;a<r-.005;){const e=min(r,(floor(a/U+1e-6)+1)*U), p=floor(a/U+1e-6);
      for(let b=y;b<Y-.005;){const t=min(Y,(floor(b/T+1e-6)+1)*T), q=floor(b/T+1e-6);
        if(e-a>.012&&t-b>.012)put(s,a,e,B+b,B+t,d,(name==='brick'&&!site.rough&&q%2?'rough':name)+'0',a/U-p,e/U-p,b/T-q,t/T-q);
        b=t;}
      a=e;}
  };
  // A wall with openings {l,r,y,Y,name,deep,sill}. Openings of one column share l and r.
  const wall=(s,y,Y,holes=[],{l=0,r=s.length,d=0,name='brick'}={})=>{
    const cols=new Map();
    for(const h of holes){const key=h.l.toFixed(2);if(!cols.has(key))cols.set(key,[]);cols.get(key).push(h);}
    let at=l;
    for(const list of [...cols.values()].sort((a,b)=>a[0].l-b[0].l)){
      const {l:a,r:b}=list[0];
      if(a>at+.02)skin(s,at,a,y,Y,d,name);
      let low=y;
      for(const h of list.sort((p,q)=>p.y-q.y)){
        if(h.y>low+.02)skin(s,a,b,low,h.y,d,name);
        opening(s,h,d); low=h.Y;
      }
      if(Y>low+.02)skin(s,a,b,low,Y,d,name);
      at=b;
    }
    if(r>at+.02)skin(s,at,r,y,Y,d,name);
  };
  const reveal=(s,l,r,y,Y,d,D,sill=true)=>{ // brick cheeks between two depths, D behind d
    const m=(d-D)/T, tall=(at,p,q)=>{for(let b=y;b<Y-.01;b+=T){const t=min(Y,b+T);s.end(at,B+b,B+t,p,q,uv('brick0',.1,.1+m/2,1,1-(t-b)/T));}};
    if(m<.9){tall(l,d,D);tall(r,D,d);}else{s.end(l,B+y,B+Y,d,D,uv('shade'));s.end(r,B+y,B+Y,D,d,uv('shade'));}
    s.cap(l,r,B+Y,d,D,uv('shade'));
    if(sill)s.cap(l,r,B+y,D,d,uv('cope'));
  };
  const opening=(s,{l,r,y,Y,name='win0',deep=.42,sill=true},d=0)=>{
    reveal(s,l,r,y,Y,d,d-deep,sill);
    {const n=max(1,Math.round((r-l)/(name==='hall'?3:4)));for(let q=0;q<n;q++)put(s,l+(r-l)*q/n,l+(r-l)*(q+1)/n,B+y,B+Y,d-deep,name);}
  };
  const foot=(s,l=0,r=s.length,d=0)=>s.surface(l,r,B-4,B+.01,d,uv('header'));
  // Groups of narrow upright slots, one brick wide.
  const slots=(s,at,y,n=3,rows=1,h=.72,d=0)=>detail(()=>{for(let q=0;q<rows;q++)for(let i=0;i<n;i++){
    const c=at+(i-(n-1)/2)*.44, b=y-q*(h+.28);
    s.surface(c-.1,c+.1,B+b,B+b+h,d+.012,uv('hole'));
  }});
  const flat=(ring,y,name='deck')=>roof(ring.map(W),B+y,uv(name).slice(0,3));
  const rim=(ring,y,drop=.7,skip=[])=>ring.forEach((p,i)=>{
    if(skip.includes(i))return;
    const q=ring[(i+1)%ring.length], s=strip(W(p),W(q)), t=strip(W(q),W(p));
    s.cap(0,s.length,B+y,-.34,0,uv('cope')); t.surface(.34,s.length-.34,B+y-drop,B+y,.34,uv('header'));
    detail(()=>box(s,0,s.length,B+y-.07,B+y+.015,0,.03,'cope'));
  });
  // Plain body: walls on every side but the skipped ones, roof and rim.
  const mass=(ring,Y,{y=0,holes={},skip=[],roofing='deck',drop=.7,skins={}}={})=>{
    const S=sides(ring);
    S.forEach((s,i)=>{if(skip.includes(i))return;wall(s,y,Y,holes[i],{name:skins[i]});if(!y)foot(s);});
    flat(ring,Y-drop,roofing); rim(ring,Y,drop,skip); return S;
  };
  const write=(s,glyphs,text,centre,y,size,d,ink='letter',weight=.8)=>{
    const chars=[...text], w=chars.reduce((t,c)=>t+(c===' '?7:glyphs[c][0]),0)*size; let u=0;
    for(const c of chars){if(c===' '){u+=7*size;continue;}
      const [step,lines]=glyphs[c];
      for(const line of lines.split('/'))for(const f of signStrips(line,weight))
        face(f.map(([a,b])=>s.p(centre+w/2-u-a*size,B+y+(11+b)*size,d)),uv(ink));
      u+=step*size;}
  };
  return {...k,B,sides,skin,wall,opening,reveal,foot,slots,flat,rim,mass,letters:write};
}

export const HANGUL={
  아:[15,'31 51 62 65 56 36 25 22 31/b0 bb/b5 d5'],르:[14,'21 a1 a3 23 26 a6/0a ca'],코:[14,'21 a1 a6/23 a3/66 6a/0a ca'],미:[14,'11 15 75 71 11/b0 bb'],
  술:[14,'60 23/60 a3/05 c5/65 67/18 a8 aa 1a 1c ac'],관:[15,'11 71 74/43 46/16 86/b0 b8/b4 d4/28 2b bb'],
  예:[16,'21 41 52 55 46 26 15 12 21/62 92/64 94/90 9b/d0 db'],극:[14,'21 a1 a4/06 c6/19 a9 ac'],장:[15,'11 81/51 16/51 86/b0 b6/b3 d3/57 87 99 8b 5b 49 57'],
};
export const LATIN={
  A:[11,'1a 51 9a/27 77'],C:[11,'81 21 12 19 2a 8a'],r:[8,'14 1a/16 34 64'],k:[9,'11 1a/74 17/37 7a'],o:[9,'24 64 75 79 6a 2a 19 15 24'],t:[7,'31 39 4a 6a/14 64'],
  e:[9,'17 77 75 64 24 15 19 2a 7a'],n:[9,'14 1a/15 24 64 75 7a'],
};

// Local frame: metres east of the west wall and south of the north wall.
const O=[2224.3,-1589.4], DIR=[-.0338,.99943];
const world=([e,s])=>[O[0]+e*DIR[1]+s*DIR[0],O[1]-e*DIR[0]+s*DIR[1]];
// Corners clockwise: sides east, south, west, north.
const rect=(w,n,e,s)=>[[e,n],[e,s],[w,s],[w,n]];
const NORTH=rect(0,0,11.6,38.5), WING=rect(-4.1,38.5,12.1,66.6), TOWER=rect(-2.6,64.4,11.9,73.1);

export function place(heightAt) {
  const [x,z]=world([5,36]).map(fix), g=heightAt(x,z), at=pts=>pts.map(p=>world(p).map(fix));
  return {
    id:'arko-art-center',near:700,name:'아르코미술관',english:'Arko Art Center',gu:'종로구',x,z,h:21,r:42,
    base:fix(35.6-g),tile:'4_-4',rough:true,world,
    parcels:[{index:113,was:7.8,h:6.5,tint:[118,78,66],at:[2226.74,-1554.71],
      key:'a309de4acfeff2dca7a2f32c9031e21ba0665c43cfbc6b6ba9e5ce7ad538d7ed',pts:at(rect(2,42,10,63))}],
    pins:[{x:fix(world([-4.4,40])[0]),z:fix(world([-4.4,40])[1]),h:18,name:'아르코미술관',english:'Arko Art Center'}],
  };
}

export async function build(site) {
  const b=brickwork(site), {B,uv,png,sides,skin,wall,reveal,foot,slots,flat,rim,mass,letters,put,box,detail,face}=b, {x,z}=site;
  const H=16, WH=11.9, TH=14.4;
  const win=(c,y,Y,n,w=1.6,more={})=>({l:c-w/2,r:c+w/2,y,Y,name:'win'+(n&3),...more});

  // North half, three storeys. The west wall is measured from its south end.
  {
    const [e,,w,n]=sides(NORTH), l=w.length, S=s=>l-s, holes=[];
    [3.3,8.2,13.1,18].forEach((s,i)=>holes.push(win(S(s),10.3,12.2,i),win(S(s),6.3,8.1,i+2)));
    // Porch: a layered brick frame, two storeys high.
    const P={l:S(38.2),r:S(22.4)}, top=9.1;
    wall(w,0,H,holes,{l:P.r}); skin(w,0,P.l,0,H); wall(w,top,H,[23.3,27.7,32.6,37].map((s,i)=>win(S(s),10.3,12.2,i+1)),{l:P.l,r:P.r});
    foot(w);
    let {l:a,r:c}=P, Y=top, D=0;
    for(let q=0;q<3;q++){
      reveal(w,a,c,0,Y,D,D-.3,false); D-=.3;
      skin(w,a,a+.32,0,Y,D); skin(w,c-.32,c,0,Y,D); skin(w,a+.32,c-.32,Y-.32,Y,D); a+=.32; c-=.32; Y-=.32;
    }
    const back=-4.8, mid=a+6.6;            // the way through lies at the south end
    for(const [m,p,q] of [[a,D,back],[c,back,D]]){const N=4;for(let i=0;i<N;i++){const u=p+(q-p)*i/N,v=p+(q-p)*(i+1)/N;w.end(m,B,B+Y,u,v,uv('brick0',.02+.3*(i%2),.26+.3*(i%2),1,0));}}
    w.cap(a,c,B+Y,D,back,uv('shade')); w.cap(a,c,B+.02,back,D+.9,uv('step'));
    // Dark band with the name, over the doors.
    box(w,a,c,B+7.3,B+Y,back,D-.7,'hole'); 
    letters(w,HANGUL,'아르코미술관',c-2.3,7.45,.042,D-.68); letters(w,LATIN,'Arko Art Center',c-6.1,7.47,.028,D-.68);
    for(let q=0;q<2;q++)put(w,mid+(c-mid)*q/2,mid+(c-mid)*(q+1)/2,B+4.2,B+7.3,back,'hall');
    for(let q=0;q<2;q++)put(w,a+(mid-a)*q/2,a+(mid-a)*(q+1)/2,B+4.2,B+7.3,back,'hall');
    put(w,mid+.5,mid+4.1,B,B+3.2,back+.02,'hall'); put(w,mid+4.4,mid+6.4,B,B+2.7,back+.02,'doors');
    skin(w,mid,c,0,4.2,back); box(w,mid-.1,c,B+3.9,B+4.3,back,back+1.3,'frame');
    // Way through to the back.
    const far=-11.6;
    w.end(a,B,B+4.2,back,far,uv('brick0')); w.end(mid,B,B+4.2,far,back,uv('brick0')); w.cap(a,mid,B+4.2,back,far,uv('shade')); w.cap(a,mid,B+.02,far,back,uv('step'));
    // Brick piers in the porch.
    for(const m of [mid,mid-3.3]){const p=sides([[1.6,0],[1.6,.7],[.9,.7],[.9,0]].map(([i,j])=>[i,l-m+j-.35]));p.forEach(s=>skin(s,0,s.length,0,Y));}
    // The name on the wall, without the emblem beside it.
    letters(w,HANGUL,'아르코미술관',S(35.6),14.55,.07,.05,'white'); letters(w,LATIN,'Arko Art Center',S(35.6),13.85,.034,.05,'white');
    [5.75,10.65,15.55,20.4,25.3,30.1].forEach(s=>{slots(w,S(s),13.2);slots(w,S(s),9.3);});
    // Unseen sides.
    const E=[]; for(let i=0;i<7;i++){const c0=3+i*4.4;E.push(win(c0,10.3,12.2,i));if(c0<l-9.5)E.push(win(c0,6.3,8.1,i+1),win(c0,2.2,4,i+3));}
    const A=l-mid, Z=l-a;                  // opening of the way through, from the north end
    wall(e,0,H,E.filter(h=>h.r<A),{r:A}); wall(e,4.2,H,E.filter(h=>h.l>=A).concat(win(A+3.2,10.3,12.2,1)).filter((h,i,q)=>q.findIndex(o=>Math.abs(o.l-h.l)<2)===i),{l:A,r:Z}); skin(e,Z,l,0,H); foot(e);
    wall(n,0,H,[win(3,10.3,12.2,2),win(8.4,10.3,12.2,0),win(3,6.3,8.1,1),{l:7,r:9.2,y:0,Y:2.6,name:'doors',deep:.5,sill:false}]); foot(n);
    slots(n,5.7,13.2); slots(n,5.7,9.3);
    flat(NORTH,H-.8,'deck'); rim(NORTH,H,.8,[1]);
  }

  // South wing: a closed wall of rough brick, with two small windows.
  {
    const [e,s,w,n]=sides(WING), l=w.length;
    const holes=[{l:l-5.9,r:l-4.4,y:6.3,Y:7.6,name:'win2',deep:.6},{l:.3,r:2.4,y:5.1,Y:7.3,name:'win0',deep:.12}];
    wall(w,0,WH,holes,{name:'rough'}); foot(w);
    wall(n,0,WH,[],{r:4.1,name:'rough'}); foot(n,0,4.1); wall(n,0,WH,[],{l:15.7}); foot(n,15.7);
    wall(e,0,WH,[4,9,14,19,24].flatMap((c,i)=>[win(c,8,9.7,i),win(c,2.2,4,i+1)])); foot(e);
    for(const c of [6.5,16.5])slots(e,c,10.4);
    skin(s,0,.25,0,WH); foot(s,0,.25); wall(s,0,WH,[],{l:s.length-1.6,name:'rough'}); foot(s,s.length-1.6);
    slots(w,l-5.15,8.7,3,1,.8);
    flat(WING,WH-.6,'deck'); rim(WING,WH,.6);
    // White wall along the east edge of the roof.
    for(const f of sides(rect(11.4,58.1,11.62,64.2)))f.surface(0,f.length,B+WH-.6,B+WH+.5,0,uv('white'));
    // Single bricks that stand out of the wall, where one can walk up to them.
    detail(()=>{for(let i=0;i<150;i++){
      const m=.3+hash(i,31)*(l-.7), row=floor(6+hash(i,57)*74), y=row*.075;
      if(m<2.6&&y>4.9)continue;
      const a=floor(m/.2)*.2, wide=hash(i,77)>.7?.2:.1, d=.045+.035*hash(i,91), tone=uv('header');
      w.surface(a,a+wide,B+y,B+y+.063,d,tone); w.cap(a,a+wide,B+y+.063,0,d,uv('cope')); w.cap(a,a+wide,B+y,d,0,uv('shade'));
      w.end(a,B+y,B+y+.063,0,d,uv('shade')); w.end(a+wide,B+y,B+y+.063,d,0,tone);
    }});
  }
  // The upper storey runs on over the wing and ends in two tall fins.
  mass(rect(0,38.5,5.6,53),H,{y:WH-.6,skip:[3],drop:.8}); mass(rect(5.6,38.5,11.6,58),H+.6,{y:WH-.6,drop:1.4});
  {const [,,w]=sides(rect(0,38.5,5.6,53));slots(w,3,13.6);slots(w,6.3,13.6);}
  // Glass lantern where the two halves meet.
  {
    const ring=rect(-3.7,39,-.02,45.4);
    sides(ring).forEach((s,i)=>{if(!i)return;const n=ceil(s.length/3);for(let q=0;q<n;q++)put(s,s.length*q/n,s.length*(q+1)/n,B+WH-.6,B+14.8,0,'hall',0,1,.02,.98);});
    flat(ring,14.8,'steel'); sides(ring).forEach(s=>box(s,0,s.length,B+14.72,B+14.86,-.1,.04,'frame'));
  }
  // South stair tower with its low outwork.
  {
    const S=sides(TOWER);
    const deep=(y,Y)=>({l:6.2,r:8.1,y,Y,name:'win3',deep:1,sill:true});
    S.forEach((f,i)=>{wall(f,0,TH,i===1?[deep(10,12),deep(5.8,7.7)]:[]);foot(f);});
    flat(TOWER,TH-.6,'deck'); rim(TOWER,TH,.6);
    mass(rect(8,67.4,11.88,73.08),H,{y:TH-.6,drop:.3});
    const out=rect(-4.1,66.6,-2.6,71.4), T=sides(out);
    [1,2].forEach(i=>{wall(T[i],0,4.6,[],{name:i===2?'rough':'brick'});foot(T[i]);}); flat(out,4.1,'deck'); rim(out,4.6,.5,[0,3]);
  }
  // Volumes and machines on the north roof.
  mass(rect(4.6,6,10.4,24),18.6,{y:H-.8,drop:.3}); mass(rect(4.7,3.4,7.4,6.02),20.6,{y:H-.8,drop:.3}); mass(rect(4.6,31,8.4,33.2),18.4,{y:H-.8,drop:.3});
  detail(()=>{const [e,s,w,n]=sides(rect(2.6,25,6.4,30.6));for(const f of [e,s,w,n])put(f,0,f.length,B+H-.8,B+18.2,0,'louvre');flat(rect(2.6,25,6.4,30.6),18.2,'white');
    const [,,q]=sides(rect(4.58,20,4.6,21.2));put(q,0,1.2,B+H-.8,B+17.4,.02,'louvre');});
  // Low wall with notice boards, all blank.
  {
    const ring=rect(-6.6,34.6,-6.25,44.4), S=sides(ring);
    S.forEach(s=>{skin(s,0,s.length,0,2.1);foot(s);}); flat(ring,2.1,'cope');
    const w=S[2]; for(let i=0;i<5;i++)box(w,.9+i*1.75,2.2+i*1.75,B+.6,B+1.75,0,.05,i%2?'steel':'white');
  }

  const asset=await pack(b,png), local=pts=>pts.map(p=>world(p).map((v,i)=>v-[x,z][i]));
  const body=(ring,h,low=-4)=>({pts:local(ring),low:B+low,h:B+h});
  const coll=[body(rect(0,0,11.6,22.4),H),body(rect(4.8,22.4,11.6,30.3),H),body(rect(0,22.4,11.6,38.5),H,8.2),body(rect(4.8,30.3,11.6,38.5),H,4.2),
    body(WING,WH),body(rect(0,38.5,11.6,55.5),H,WH-1),body(TOWER,TH),body(rect(-4.1,66.6,-2.6,71.4),4.6),body(rect(-6.6,34.6,-6.25,44.4),2.1)];
  const red=0x7a5144, far=[farBlock(local(NORTH),H,red),farBlock(local(WING),WH,red),farBlock(local(TOWER),TH,red),farBlock(local(rect(0,38.5,11.6,55)),H,red)];
  return {asset,coll,far};
}
