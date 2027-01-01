// Sewoon Sangga (Sewoon Plaza), northern block, Cheonggyecheon-ro 159, with its
// two raised side decks. Shops below, flats above, 1967/68, by Kim Swoo-geun.
// Sources: the lot outline (building with decks), OpenStreetMap way 26658456 and
// its deck and stair ways, and two photographs of the south front, from the
// street and from the bridge over the stream. Heights were measured in the
// second photograph against the mapped width: deck 8 m, main roof 29.6 m, front
// block 32.6 m, tower 34 m. The mapped 27.3 m is too low for the photographs.
// Descriptions: court with a glass roof inside, outside glass lift and stairs to
// the plaza on the north side, workshop boxes and roof terrace.
// Estimates: no photograph of the north front or the long sides was at hand.
// The north repeats the south frame; the flats' window bands, the place of the
// lift, the boxes, the canopy, the skylight and the lit rooms are assumed.
// The decks end at the south wall: the bridges over the stream are not part of it.
// Shop boards carry no names, only stripes.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,sin,cos,round}=Math;
// Centre of the lot and the angle of the long axis. t runs east, s runs south.
const O=[1518.7,-312.95], A=.097;
const W=([t,s])=>[O[0]+t*cos(A)+s*sin(A),O[1]-t*sin(A)+s*cos(A)];
const rect=(w,n,e,s)=>[[e,n],[e,s],[w,s],[w,n]];
const SOUTH=53.5, NORTH=-41, P=16.35, B=15.85, OUT=23.3;  // fronts, half widths of podium and flats, outer edge of the decks
const DECK=8.1, TERRACE=11.5, STOREY=3.62, ROOF=TERRACE+5*STOREY, BLOCK=32.6, TOWER=34;
const WING=SOUTH-7.8, BACK=NORTH+5, BAYS=13, BAY=(WING-BACK)/BAYS;
const STAIR=[17,20], STEPS=50, GOING=.29, STAIRTOP=-43;

export function place(heightAt) {
  const [x,z]=O, g=heightAt(x,z), at=([t,s])=>heightAt(...W([t,s]))-g;
  return {
    id:'sewoon-plaza',name:'세운상가',english:'Sewoon Plaza',gu:'종로구',x,z,h:TOWER,r:64,
    base:fix(at([0,SOUTH+1])),plaza:fix(min(at([-18,-58]),at([18,-58]),at([0,-48]))),
    tile:'3_-1',
    parcels:[{index:0,was:28,h:10,tint:[178,172,162],at:[1518.67,-313.02],
      key:'14e93c8d96bf4df34255b71cae1142ccee7501c2646c2a29d470506120191d65',
      pts:rect(-13,-36,13,44).map(W).map(p=>p.map(fix))}],
    pins:[{x:fix(W([0,50])[0]),z:fix(W([0,50])[1]),h:TOWER,name:'세운상가',english:'Sewoon Plaza'}],
  };
}

const glyphs={
  세:[15,'41 08/41 79/57 97/a1 ab/d0 db'],운:[14,'50 70 81 82 73 53 42 41 50/05 c5/65 67/29 2b bb'],
  상:[15,'41 06/41 76/a0 a6/a3 d3/57 87 99 8b 5b 49 57'],가:[15,'11 71 64 2a/b0 bb/b5 d5'],
  전:[15,'11 81/41 16/41 76/d0 d7/93 d3/38 3b cb'],자:[15,'11 81/51 18/51 88/b0 bb/b5 d5'],
  S:[11,'81 21 12 14 25 75 86 89 7a 1a'],E:[10,'91 11 1a 9a/15 75'],W:[13,'11 3a 65 9a b1'],O:[11,'21 71 82 89 7a 2a 19 12 21'],
  N:[11,'1a 11 9a 91'],P:[11,'1a 11 71 82 84 75 15'],L:[10,'11 1a 9a'],A:[11,'1a 51 9a/27 77'],Z:[11,'11 91 1a 9a'],' ':[7,''],
};
const span=(text,k)=>[...text].reduce((s,c)=>s+glyphs[c][0],0)*k;

export async function build(site) {
  const k=kit(site,[['white',[196,194,187]],['shade',[128,126,120]],['under',[92,91,87],[10,9,8]],['beige',[186,174,163]],
    ['black',[33,36,41]],['steel',[118,122,124]],['letter',[204,201,192],[182,176,158]],['teal',[104,146,150]],['step',[150,147,140]],
    ['unit',[188,190,188]],['fence',[82,69,57]],['wood',[122,108,92]],['iron',[58,60,62]],['ceil',[118,117,112],[8,8,7]]],.82,512,170,{panelOpacity:.42});
  const {cell,uv,png,strip,face,put,box,tiled,detail,pane}=k, {x,z,base:G,plaza:N}=site;
  const sides=ring=>ring.map((p,i)=>strip(W(p),W(ring[(i+1)%ring.length])));

  // Painted concrete, 8 by 8 m: grey rain marks under old white paint.
  cell('conc',0,0,200,200,(u,v,i,j)=>{
    const run=hash(i>>1,3)*.045+hash(i>>3,4)*.03, blot=hash(i>>4,j>>4)*.035, chip=hash(i>>1,(j>>1)+90)>.985?-.12:0;
    return pair([200,198,191].map(c=>c*(.9+run+blot+chip+.015*hash(i,j))),[4,4,4]);
  });
  // Pinkish grey render of the flats, 7.24 m square: two storeys with joints.
  cell('render',200,0,132,132,(u,v,i,j)=>{
    const joint=j%64===0||i===0, run=hash(i>>1,13)*.04+hash(i>>4,j>>4)*.03;
    return pair([188,175,164].map(c=>c*(joint?.84:.94+run+.012*hash(i,j))),[4,4,4]);
  });
  cell('brick',200,132,64,66,(u,v,i,j)=>{const row=j>>2, c=(i+(row%2)*3)%7;
    return pair([108,74,68].map(q=>q*(j%4===3||c===6?.8:.9+.18*hash(floor((i+(row%2)*3)/7),row))),[4,3,3]);});
  cell('stone',264,132,66,66,(u,v,i,j)=>{const row=floor(j/9), c=floor((i+row*7)/13);
    return pair([134,126,116].map(q=>q*(j%9===8||(i+row*7)%13===12?.68:.82+.3*hash(c,row))),[6,5,5]);});
  // Window band of one bay of flats: sliding lights, blinds, a few lit.
  for(let n=0;n<4;n++)cell('rib'+n,332,n*30,176,30,(u,v,i,j)=>{
    const p=floor(i/21.5), q=i%21.5, room=floor(p/4), solid=hash(n*5+room,8)>.78&&p%4===3;
    if(j<1||j>24||q<1.4||i>170)return pair([128,128,124],[9,9,8]);
    if(solid)return pair([170,160,150].map(c=>c*(.95+.06*hash(i,j))),[4,4,4]);
    const drop=hash(n*7+p,2)>.55?.3+.6*hash(p,n+4):0;
    let day=mix([92,104,110],[44,52,58],v+.15*hash(p,n)); if(v<drop)day=mix(day,[182,180,170],.6);
    return pair(day,hash(n*3+room,17)>.6?mix([222,200,152],[140,120,84],v):[8,9,12]);
  });
  // Long window band of the front frame, 10 m.
  for(let n=0;n<2;n++)cell('band'+n,332,120+n*24,176,24,(u,v,i,j)=>{
    const p=floor(i/43), q=i%43; if(q<2||j<1||j>18||q===22)return pair([112,114,112],[9,9,8]);
    const blind=hash(p,n+30)>.45; let day=blind?mix([136,142,142],[112,120,122],v):mix([92,110,116],[56,68,74],v);
    return pair(day,hash(p,n*9+2)>.55?[196,198,186]:[8,10,12]);
  });
  for(let n=0;n<2;n++)cell('win'+n,332+n*46,168,46,30,(u,v,i,j)=>{
    if(i<2||i>39||j<2||j>23||i===20)return pair([86,88,88],[8,8,8]);
    return pair(mix([80,92,98],[40,46,52],v),n?mix([220,198,150],[140,120,82],v):[8,9,12]);
  });
  // Lamp shops: dark rooms full of small warm lamps.
  for(let n=0;n<2;n++)cell('lamp'+n,n*126,200,124,80,(u,v,i,j)=>{
    if(i%40<2||j<2||j>73||(n&&j===22))return pair([72,70,66],[12,11,9]);
    let glow=0; // lamps of different sizes hang at different heights
    for(const [sx,sy,o] of [[17,21,0],[11,15,40]]){const gx=floor(i/sx), gy=floor(j/sy), h=q=>hash(gx*3+n*31+o,gy*5+q);
      if(h(1)<.42)continue; const R=sx*(.14+.22*h(2)), dx=i-(gx+.35+.3*h(3))*sx, dy=(j-(gy+.35+.3*h(4))*sy)*(h(5)>.6?1.7:1), e=(dx*dx+dy*dy)/(R*R);
      if(e<1)glow=max(glow,(1-e*.6)*(.55+.45*h(6)));}
    if(v>.8)glow*=.3;
    const base=v>.8?mix([84,74,64],[128,120,110],hash(i>>3,(j>>3)+n)):mix([70,60,50],[46,40,36],v);
    return pair(mix(base,[214,196,160],glow*.85),mix(mix([112,86,54],[70,54,36],v),[255,226,168],glow));
  });
  // Shop fronts on the deck, 6.3 by 3.4 m. The boards have stripes, not names.
  const boards=[[82,90,98],[158,154,144],[84,98,92],[122,96,88],[150,140,112],[96,96,96]];
  const shops=(name,cx,cy,seed,dim)=>cell(name,cx,cy,124,80,(u,v,i,j)=>{
    const p=floor(i/40), q=i%40, tone=boards[floor(hash(p+seed,3)*boards.length)];
    if(j<19){const text=j>6&&j<13&&q>8&&q<31&&hash((q>>1)+p*20,seed)>.35;
      return pair((q<1?[60,60,58]:text?mix(tone,[214,212,204],.6):tone).map(c=>c*dim),text&&hash(p,seed+1)>.4?[120,116,100]:[9,9,9]);}
    if(q<2||j===19||j>73||q===21)return pair([98,98,94].map(c=>c*dim),[10,10,9]);
    const shut=hash(p+seed,11)>.66; if(shut)return pair([142,142,136].map(c=>c*dim*(j%4===0?.82:1)),[6,6,6]);
    // Shelves with parts and boxes of uneven height.
    const row=floor((j-20)/11), y=(j-20)%11, item=hash((i>>1)+seed*9,row+seed), full=hash(p*2+(q>21?1:0),seed+60)>.4, goods=full&&j>30&&y<10&&y>9-8*item&&item>.2;
    return pair((goods?mix([92,90,84],[138,134,126],hash(i>>1,row+3)):full&&y===10&&j>30?[112,108,100]:mix([90,92,90],[62,62,60],v)).map(c=>c*dim),
      hash(p+seed,21)>.45?(goods?[176,160,124]:mix([226,220,198],[130,118,90],v)):[9,10,11]);
  });
  shops('deck0',252,200,1,1); shops('deck1',378,200,7,1); shops('deck2',0,280,14,1); shops('street0',126,280,22,.72); shops('street1',252,280,33,.72);
  cell('cube',378,280,124,80,(u,v,i,j)=>{ // workshop box, 6 by 2.8 m
    if(j<8||j>70||i<3||i>116||i===60)return pair([62,64,66],[8,8,8]);
    const pane=i%60; return pair(pane%19<1?[52,54,56]:mix([112,122,124],[66,74,76],v),pane<40?mix([232,222,194],[150,138,110],v):[14,14,14]);
  });
  cell('mesh',0,360,64,64,(u,v,i,j)=>pair(i<2||j<2||i===30?[56,48,42]:(i+j)%4<1||(i-j+64)%4<1?[104,88,72]:[66,55,46].map(c=>c*(.9+.2*hash(i>>3,j>>3))),[8,7,6]));
  cell('slot',64,360,20,64,(u,v,i,j)=>pair(j%8<3?[84,72,54]:[24,23,22],[4,4,4]));
  cell('tan',84,360,64,64,(u,v,i,j)=>pair([128,103,64].map(c=>c*(j===0?.62:j===1?1.12:.92+.05*hash(i>>1,3)+.05*hash(i>>4,j>>4))),[5,4,3]));
  cell('pave',148,360,64,64,(u,v,i,j)=>pair([152,149,142].map(c=>c*(j%6===0?.86:i%12===(floor(j/6)%2)*6?.88:.93+.08*hash(floor((i+(floor(j/6)%2)*6)/12),floor(j/6)))),[6,6,6]));
  cell('roofing',212,360,64,64,(u,v,i,j)=>pair([112,126,112].map(c=>c*(.88+.09*hash(i>>3,j>>3)+.05*hash(i,j))),[4,4,4]));
  cell('sky',276,360,64,64,(u,v,i,j)=>pair(i%15<1||j%20<1?[150,154,154]:mix([140,158,162],[100,120,126],v+.2*hash(floor(i/15),floor(j/20))),i%15<1||j%20<1?[40,38,32]:[116,108,84]));
  cell('board',340,360,64,30,(u,v,i,j)=>pair([48,50,53].map(c=>c*(j===13?.8:1)),[9,9,10]));
  cell('plain',404,360,104,30,(u,v,i,j)=>{const t=j>8&&j<17&&i>24&&i<76&&hash(i>>2,5)>.3;return pair(t?[108,108,106]:[190,189,182],t?[30,30,28]:[70,69,64]);});
  cell('aqua',404,392,104,30,(u,v,i,j)=>{const t=j>8&&j<17&&i>34&&i<70&&hash(i>>2,9)>.3;return pair(t?[92,78,54]:mix([122,160,162],[112,152,155],hash(i>>4,j>>3)),t?[120,104,70]:[24,34,35]);});
  cell('hall',340,392,62,64,(u,v,i,j)=>i%19<1||j<1||j===14?pair([60,60,58],[12,11,9]):pair(mix([118,128,130],[66,72,74],v+.25*hash(floor(i/19),j>14?1:2)),floor(i/19)===1?mix([216,200,162],[126,110,80],v):mix([52,46,36],[26,23,19],v)));

  // Drawings that keep their place along the wall, 8 m for concrete, 7.24 m for render.
  const skin=(s,l,r,y,Y,d=0,name='conc')=>{const m=name==='conc'?8:7.24;
    for(let a=l;a<r-.01;){const e=min(r,(floor(a/m+1e-6)+1)*m);
      for(let b=y;b<Y-.01;){const f=min(Y,(floor((b-TERRACE)/m+1e-6)+1)*m+TERRACE), u=floor(a/m+1e-6)*m, v=floor((b-TERRACE)/m+1e-6)*m+TERRACE;
        put(s,a,e,G+b,G+f,d,name,(a-u)/m,(e-u)/m,(b-v)/m,(f-v)/m); b=f;}
      a=e;}};
  const flat=(r,y,name,m=4,up=true)=>{ // a level field, drawn in squares of m metres
    const [w,n,e,s]=[r[2][0],r[0][1],r[0][0],r[1][1]];
    const nt=max(1,round((e-w)/m)), ns=max(1,round((s-n)/m));
    for(let i=0;i<nt;i++)for(let j=0;j<ns;j++){
      const a=w+(e-w)*i/nt,b=w+(e-w)*(i+1)/nt,c=n+(s-n)*j/ns,d=n+(s-n)*(j+1)/ns;
      const q=[[a,c],[a,d],[b,d],[b,c]].map(p=>{const [X,Z]=W(p);return [X,G+y,Z];});
      face(up?q:q.reverse(),uv(name));}};
  const block=(r,y,Y,c,top=c,under)=>{for(const s of sides(r))s.surface(0,s.length,G+y,G+Y,0,uv(c));
    flat(r,Y,top,60); if(under)flat(r,y,under,60,false);};
  const low=(s,l,r,y=0,c='shade')=>s.surface(l,r,min(G,N)-4,G+y,0,uv(c));

  // Letters on the plane of a side; mid is the middle of the text in metres.
  const write=(s,text,size,mid,y,d,c,bold=.85)=>{let u=mid+span(text,size)/2;
    for(const ch of text){const [adv,lines]=glyphs[ch];
      if(lines)for(const line of lines.split('/'))for(const q of signStrips(line,bold))face(q.map(([a,b])=>s.p(u-a*size,G+y+(11+b)*size,d)),uv(c));
      u-=adv*size;}};

  // One end of the block. The north end is the south end turned round.
  const end=(south)=>{
    const V=(t,q)=>south?[t,SOUTH+q]:[-t,NORTH-q];
    const box4=(t0,q0,t1,q1)=>[[t1,q0],[t1,q1],[t0,q1],[t0,q0]].map(([t,q])=>V(t,q));
    const back=south?-7.8:-5, mid=south?-6:-3.6, H=15.7;
    const line=(t0,t1,q)=>strip(W(V(t1,q)),W(V(t0,q)));     // seen from outside, t0 on the left
    const f=line(-H,H,0), L=2*H, at=t=>H-t;
    const cols=[-H+.28,-5.2,5.2,H-.28];
    // Frame over the open terrace.
    skin(f,0,L,14.7,16.25); f.surface(0,L,G+16.25,G+16.42,-.14,uv('shade')); f.cap(0,L,G+16.25,-.14,0,uv('white')); f.cap(0,L,G+16.42,0,-.14,uv('under'));
    skin(f,0,L,16.42,17.4); f.cap(0,L,G+17.4,-.3,0,uv('white'));
    for(let i=0;i<3;i++){const [a,b]=[at(cols[i+1]),at(cols[i])];put(f,a,b,G+17.4,G+18.6,-.3,'band'+((i+(south?0:1))%2));}
    f.cap(0,L,G+18.6,0,-.3,uv('under'));
    skin(f,0,L,18.6,20.1); f.cap(0,L,G+20.1,-.3,0,uv('white')); f.surface(0,L,G+20.1,G+20.35,-.3,uv('shade'));
    skin(f,0,L,20.35,21.2); f.cap(0,L,G+20.35,0,-.3,uv('under')); f.cap(0,L,G+21.2,-.3,0,uv('white'));
    const inner=line(H,-H,-.3); inner.surface(0,L,G+19.9,G+21.2,0,uv('white'));
    // Ends of the frame, one window each.
    for(const e of [strip(W(V(H,back)),W(V(H,0))),strip(W(V(-H,0)),W(V(-H,back)))]){const l=e.length;
      skin(e,0,l,14.7,17.4); skin(e,0,l,18.6,20.4); put(e,0,l,G+17.4,G+18.6,-.18,'band1',0,.7); e.cap(0,l,G+17.4,-.18,0,uv('white')); e.cap(0,l,G+18.6,0,-.18,uv('under')); e.cap(0,l,G+20.4,-.25,0,uv('white'));}
    for(const e of [strip(W(V(-H+.25,back)),W(V(-H+.25,0))),strip(W(V(H-.25,0)),W(V(H-.25,back)))])e.surface(0,e.length,G+19.9,G+20.4,0,uv('white'));
    flat(rectOf(box4(-H,back,H,0)),19.9,'roofing',5);
    // Ceiling with ribs that run back from the front.
    flat(rectOf(box4(-H,back,H,-.35)),15.6,'ceil',40,false);
    inner.surface(0,L,G+14.7,G+15.6,-.05,uv('shade')); f.cap(0,L,G+14.7,0,-.35,uv('shade'));
    for(const t of [-12.1,-8.65,-5.2,-1.75,1.75,5.2,8.65,12.1])for(const s of sides(rectOf(box4(t-.17,back,t+.17,-.35))).filter((_,i)=>i%2===0))s.surface(0,s.length,G+14.95,G+15.6,0,uv('shade'));
    for(const t of [-12.1,-8.65,-5.2,-1.75,1.75,5.2,8.65,12.1])flat(rectOf(box4(t-.17,back,t+.17,-.35)),14.95,'ceil',40,false);
    // Columns from the terrace to the parapet.
    for(const t of cols){for(const s of sides(rectOf(box4(t-.28,-.42,t+.28,.3))))s.surface(0,s.length,G+TERRACE,G+21.35,0,uv('white'));flat(rectOf(box4(t-.28,-.42,t+.28,.3)),21.35,'white');}
    flat(rectOf(box4(-P,back,P,0)),TERRACE,'pave',5);
    // Name on the parapet: letters with a dark edge behind.
    for(const [d,c,o] of [[.1,'shade',.07],[.3,'letter',0]]){write(f,'세운상가',.142,H+.3-o,20.1-o,d,c,1);if(south||!o)write(f,'SEWOON PLAZA',.066,H+.3-o*.6,19.1-o*.6,d-.05,c);}

    // Wings: render and set back brick panels.
    const inset=(s,a,b,y,Y,name,d=.22,sill=true)=>{put(s,a,b,G+y,G+Y,-d,name);s.end(a,G+y,G+Y,0,-d,uv('beige'));s.end(b,G+y,G+Y,-d,0,uv('beige'));s.cap(a,b,G+Y,0,-d,uv('under'));if(sill)s.cap(a,b,G+y,-d,0,uv('beige'));};
    // A wall with openings: every opening is [left, right, foot, head, drawing, depth].
    const wall=(s,l,r,y,Y,holes,name='render')=>{const xs=[...new Set(holes.map(h=>h[0]+'/'+h[1]))].map(q=>q.split('/').map(Number)).sort((a,b)=>a[0]-b[0]);let c=l;
      for(const [a,b] of xs){if(a>c+.01)skin(s,c,a,y,Y,0,name);let v=y;
        for(const h of holes.filter(h=>h[0]===a&&h[1]===b).sort((p,q)=>p[2]-q[2])){if(h[2]>v+.01)skin(s,a,b,v,h[2],0,name);inset(s,...h);v=h[3];}
        if(Y>v+.01)skin(s,a,b,v,Y,0,name);c=b;}
      if(r>c+.01)skin(s,c,r,y,Y,0,name);};
    const split=(s,l,r,Y,holes)=>{wall(s,l,r,TERRACE,15.6,holes.filter(h=>h[3]<15),'conc');wall(s,l,r,19.9,Y,holes.filter(h=>h[3]>15));};
    const [cl,cr]=south?[-9.8,10.7]:[-8,8], T=2.55;
    for(const [a,b,brick] of [[-B,cl,[-14.4,-11.2]],[cr,B,[11.4,14.6]]]){
      const s=line(a,b,back), m=t=>b-t, l=b-a, [p,q]=brick;
      split(s,0,l,ROOF,[[m(q),m(p),26.4,28.6,'brick',.3],[m(q),m(p),22.9,24.7,'brick',.3],[m(q),m(p),12.4,13.9,'band0',.2]]);
      box(s,0,l,G+ROOF,G+ROOF+.75,-.2,.05,'beige');
    }
    // Block in the middle with the lift and stair tower in front.
    const c=line(cl,cr,mid), m=t=>cr-t, cl2=cr-cl, top=south?BLOCK:ROOF+2.6;
    const rows=[[12.7,13.8],[23.8,25.1],[27,28.2]], holes=[];
    rows.forEach(([y,Y],i)=>{holes.push([m(T+2.45),m(T+.35),y,Y,'win'+(i+1)%2,.24],[m(-T-.3),m(-T-1.95),y,Y,'win'+(i===1?1:0),.24]);if(i)holes.push([m(9.1),m(7.4),y-.1,Y+.15,'win'+i%2,.24]);});
    if(south)holes.push([m(T+2.45),m(T+.35),30.7,31.5,'win0',.24],[m(-T-.3),m(-T-1.95),30.4,31.3,'win0',.24]);
    split(c,0,cl2,top,holes);
    for(const s of [strip(W(V(cr,back)),W(V(cr,mid))),strip(W(V(cl,mid)),W(V(cl,back)))]){skin(s,0,s.length,TERRACE,15.6);skin(s,0,s.length,19.9,top,0,'render');}
    const deep=south?back-9:back-6, over=sides(rectOf(box4(cl,deep,cr,mid)));
    over.forEach((s,i)=>{const outer=south?i===1:i===3;if(outer)return;
      const l=s.length;
      if(i%2===0){const w=south===(i===0)?[0,l-(mid-back)]:[mid-back,l];  // beside the wings
        skin(s,...w,ROOF,top,0,'render');}else skin(s,0,l,ROOF,top,0,'render');});
    for(const s of over)box(s,0,s.length,G+top,G+top+.5,-.22,.06,'beige');
    flat(rectOf(box4(cl,deep,cr,mid)),top+.02,'roofing',5);
    detail(()=>{ // window units and pipes on the front block
      for(const [t,y] of [[8.2,22.95],[4,26.1],[-3.7,26.1]]){box(c,m(t)-.42,m(t)+.42,G+y,G+y+.62,0,.36,'unit');}
      for(const t of [-9.2,6.6])box(c,m(t)-.05,m(t)+.05,G+14,G+top-1,.03,.14,'steel');});
    if(south){
      const q=mid+1.7, r=rectOf(box4(-T,deep+2,T,q)), S=sides(r), g=S[1], l=2*T;
      for(let y=TERRACE;y<TOWER-.1;y+=3){const Y=min(TOWER,y+3), v=(Y-y)/3;
        for(const [a,b] of [[0,.14],[l-.14,l]])g.surface(a,b,G+y,G+Y,0,uv('tan',.4,.6));
        for(const [a,b] of [[.14,.56],[l-.56,l-.14]])put(g,a,b,G+y,G+Y,-.3,'slot',0,1,0,v);
        if(y<14)g.surface(.56,l-.56,G+y,G+Y,0,uv('white'));else put(g,.56,l-.56,G+y,G+Y,0,'tan',0,1,0,v);
        for(const s of [S[0],S[2]]){const w=s===S[0]?[s.length-1.7,s.length]:[0,1.7];put(s,...w,G+y,G+Y,0,'tan',0,.45,0,v);
          if(Y>top){const lo=max(y,top);put(s,...(s===S[0]?[0,s.length-1.7]:[1.7,s.length]),G+lo,G+Y,0,'tan',0,1,0,(Y-lo)/3);}}
      }
      for(const [a,b] of [[.14,.56],[l-.56,l-.14]]){g.end(a,G+TERRACE,G+TOWER,0,-.3,uv('black'));g.end(b,G+TERRACE,G+TOWER,-.3,0,uv('black'));}
      S[3].surface(0,l,G+top,G+TOWER,0,uv('tan')); flat(r,TOWER,'tan',60);
      detail(()=>{for(const t of [-1.2,1])for(const s of sides(rect(t-.03,47,t+.03,47.06)))s.surface(0,s.length,G+TOWER,G+TOWER+3.4,0,uv('iron'));
        // Masts of a telephone relay on the roof of the frame.
        for(const t of [-12.6,-11,-9.4,-7.9]){block(rect(t-.16,51.4,t+.16,51.55),20.6,22.6,'unit');block(rect(t-.04,51.2,t+.04,51.28),19.9,22.4,'iron');}
        block(rect(-13.4,51.2,-7.4,51.27),21.4,21.47,'iron');});
      block(rect(-9,48.4,-4.2,50.8),19.9,22,'white','unit'); block(rect(9,48.6,13.2,51),19.9,21.6,'white','unit');
    }
    // Things that stand on the terrace.
    detail(()=>{for(const [t,q] of [[-10.8,-1.4],[-2,-1.2],[2.6,-1.5],[3.7,-1.5]])block(rectOf(box4(t-.45,q-.2,t+.45,q+.2)),TERRACE,TERRACE+.85,'unit');});
  };
  function rectOf(ring){const t=ring.map(p=>p[0]), s=ring.map(p=>p[1]);return rect(min(...t),min(...s),max(...t),max(...s));}

  // Long walls of the flats: window bands between spandrels and thin columns.
  {
    const [E,,Wt]=sides(rect(-B,BACK,B,WING));
    [E,Wt].forEach((s,q)=>{
      const l=s.length;
      for(let j=0;j<5;j++){const y=TERRACE+j*STOREY;
        s.cap(0,l,G+y+1.2,-.4,0,uv('beige')); s.cap(0,l,G+y+2.95,0,-.4,uv('under'));
        for(let i=0;i<BAYS;i++){
          const o=.02+.1*hash(i,j+q*8), b0=i*BAY, b1=b0+BAY, c=j?'render':'conc';
          put(s,b0,b1,G+y,G+y+1.2,0,c,o,o+.86,j%2*.5+.02,j%2*.5+.18); put(s,b0,b1,G+y+2.95,G+y+STOREY,0,c,o,o+.86,j%2*.5+.38,j%2*.5+.47);
          put(s,b0,b1,G+y+1.2,G+y+2.95,-.4,'rib'+floor(hash(i*5+q*3,j+2)*4));
          // Some flats have closed in their balcony.
          if(hash(i+q*20,j+40)>.8){const a=i*BAY+.5,b=a+BAY*.5;box(s,a,b,G+y+.95,G+y+1.25,-.1,.55,'beige');put(s,a,b,G+y+1.25,G+y+2.85,.55,'rib'+(i+j)%4,0,.5);
            s.end(a,G+y+1.25,G+y+2.85,.55,-.4,uv('unit'));s.end(b,G+y+1.25,G+y+2.85,-.4,.55,uv('unit'));s.cap(a,b,G+y+2.85,-.1,.6,uv('unit'));}
          else if(hash(i+q*31,j+77)>.62)detail(()=>{const a=i*BAY+1+3*hash(i,j+q*9);box(s,a,a+.85,G+y+.35,G+y+1,0,.38,'unit');});
        }
      }
      for(let i=0;i<=BAYS;i++){const m=min(l-.22,max(.22,i*BAY));box(s,m-.22,m+.22,G+TERRACE,G+ROOF+.3,-.4,.24,'white');}
      box(s,0,l,G+ROOF,G+ROOF+.95,-.2,.06,'beige');
      s.surface(0,l,G+TERRACE,G+TERRACE+.02,0,uv('shade'));
      detail(()=>{for(let i=1;i<BAYS;i+=2)box(s,i*BAY+.3,i*BAY+.42,G+TERRACE,G+ROOF,.02,.14,'steel');});
    });
    for(const s of sides(rect(-B+.2,BACK+.2,B-.2,WING-.2))){const p=s.p(s.length,0,0),q=s.p(0,0,0);strip([p[0],p[2]],[q[0],q[2]]).surface(0,s.length,G+ROOF,G+ROOF+.95,0,uv('beige'));}
  }
  end(true); end(false);

  // Main roof: glass roof of the court, terrace boards to the north, tanks.
  {
    const c=5.2, n=-20, s1=34, h=2.2;
    flat(rect(-B,BACK,-c,WING),ROOF,'roofing',7); flat(rect(c,BACK,B,WING),ROOF,'roofing',7); flat(rect(-c,BACK,c,n),ROOF,'roofing',7); flat(rect(-c,s1,c,WING),ROOF,'roofing',7);
    const pt=(t,s,y)=>{const [X,Z]=W([t,s]);return [X,G+y,Z];};
    for(const s of sides(rect(-c,n,c,s1)))s.surface(0,s.length,G+ROOF,G+ROOF+1,0,uv('white'));
    for(let i=0;i<9;i++){const a=n+(s1-n)*i/9,b=n+(s1-n)*(i+1)/9,y=ROOF+1,Y=ROOF+1+h,u=uv('sky');
      face([pt(c,b,y),pt(c,a,y),pt(0,a,Y),pt(0,b,Y)],u); face([pt(-c,a,y),pt(-c,b,y),pt(0,b,Y),pt(0,a,Y)],u);}
    face([pt(c,n,ROOF+1),pt(-c,n,ROOF+1),pt(0,n,ROOF+1+h)],uv('hall').slice(0,3)); face([pt(-c,s1,ROOF+1),pt(c,s1,ROOF+1),pt(0,s1,ROOF+1+h)],uv('hall').slice(0,3));
    detail(()=>{for(let i=0;i<=9;i++){const a=n+(s1-n)*i/9;for(const e of [-1,1]){const q=[pt(e*c,a-.06*e,ROOF+1.08),pt(e*c,a+.06*e,ROOF+1.08),pt(0,a+.06*e,ROOF+1.08+h),pt(0,a-.06*e,ROOF+1.08+h)];face(q.reverse(),uv('unit'));}}});
    // Terrace of the public roof and its low seats.
    block(rect(-14,-33,-7,-10),ROOF,ROOF+.3,'wood'); block(rect(7,-28,14,-10),ROOF,ROOF+.3,'wood');
    for(const [t,s] of [[-13.4,-30],[-13.4,-24],[-13.4,-18],[12.2,-25],[12.2,-18]])block(rect(t,s,t+1.2,s+4),ROOF+.3,ROOF+.75,'white');
    for(const [t,s,w,d,y] of [[-13,2,4.5,3.6,2.5],[8,8,4.2,5,2.7],[-12.6,22,3.6,3.6,2.2],[9,27,3,5.5,1.7]])block(rect(t,s,t+w,s+d),ROOF,ROOF+y,'beige','unit');
    detail(()=>{for(let i=0;i<10;i++){const t=(i%2?8:-12)+3*hash(i,1), s=-2+i*4.1;block(rect(t,s,t+.9,s+.5),ROOF,ROOF+.8,'unit');}});
  }

  // Podium. The long sides lie under the decks and open to them above.
  {
    const [E,,Wt]=sides(rect(-P,NORTH,P,SOUTH));
    [E,Wt].forEach((s,q)=>{const l=s.length, n=15, w=l/n;
      low(s,0,l);
      for(let i=0;i<n;i++){
        put(s,i*w,(i+1)*w,G,G+3.7,0,'street'+(i+q)%2); put(s,i*w,(i+1)*w,G+3.7,G+7.4,0,'street'+(hash(i,q)>.5?1:0));
        put(s,i*w,(i+1)*w,G+DECK,G+TERRACE-.2,0,'deck'+floor(hash(i+q*17,6)*3));
        box(s,i*w-(i?.25:0),i*w+.25,G,G+7.3,0,.2,'shade'); detail(()=>box(s,i*w-(i?.2:0),i*w+.2,G+DECK,G+TERRACE-.2,0,.16,'white'));
        if(hash(i,q+50)>.4)detail(()=>{const a=i*w+1, y=G+2.85;box(s,a,a+3.4,y,y+.12,0,1,'steel');});
      }
      s.surface(0,l,G+7.3,G+DECK,0,uv('shade'));
      // Edge of the terrace floor above the deck shops.
      box(s,0,l,G+TERRACE-.2,G+TERRACE+.25,-.6,.7,'white');
    });
    // South front: two storeys of shops on both sides of the broad stairs.
    const f=strip(W([P,SOUTH]),W([-P,SOUTH])), m=t=>P-t, a=-5.3, b=4.8, D=6.3;
    const shop=(t0,t1,n,sign)=>{const l=m(t1), r=m(t0);
      low(f,l,r); const pier=[[l,l+.95],[r-.95,r]];
      for(const [c,d] of pier){put(f,c,d,G,G+2.75,0,'stone',0,.5);f.surface(c,d,G+3.4,G+5.7,0,uv(sign==='aqua'?'teal':'shade'));}
      for(const [y,Y,name] of [[0,2.75,'lamp'+n],[3.4,5.7,'lamp'+(1-n)]]){const c=l+.95,d=r-.95,e=(c+d)/2;
        put(f,c,e,G+y,G+Y,-.4,name);put(f,e,d,G+y,G+Y,-.4,name,.1,1);
        f.end(c,G+y,G+Y,0,-.4,uv('shade'));f.end(d,G+y,G+Y,-.4,0,uv('shade'));f.cap(c,d,G+Y,0,-.4,uv('under'));f.cap(c,d,G+y,-.4,0,uv('step'));
        detail(()=>{for(const q of [c+2.4,e,d-2.4])box(f,q-.05,q+.05,G+y,G+Y,-.4,-.28,'iron');});}
      put(f,l,r,G+2.75,G+3.4,.14,'plain',.1,.9,.1,.9); f.cap(l,r,G+3.4,0,.14,uv('shade')); f.cap(l,r,G+2.75,.14,0,uv('under'));
      const head=sign==='aqua'?7.55:6.95;
      put(f,l,r,G+5.7,G+head,.18,sign); f.cap(l,r,G+head,0,.18,uv('shade')); f.cap(l,r,G+5.7,.18,0,uv('under'));
      if(sign==='aqua')skin(f,l,r,head,DECK+.2);else{put(f,l,(l+r)/2,G+head,G+DECK+.2,.1,'board');put(f,(l+r)/2,r,G+head,G+DECK+.2,.1,'board');f.cap(l,r,G+DECK+.2,0,.1,uv('black'));}
    };
    shop(-P,a,0,'plain'); shop(b,P,1,'aqua');
    // Expanded metal in front of the third floor.
    for(const [c,d] of [[m(P),m(b)],[m(a),m(-P)]])for(let i=0;i<5;i++){const w=(d-c)/5;put(f,c+i*w,c+(i+1)*w,G+DECK+.2,G+TERRACE+.15,.16,'mesh',0,.65);detail(()=>box(f,c+i*w-.04,c+i*w+.04,G+DECK+.2,G+TERRACE+.35,.16,.26,'iron'));}
    f.cap(0,2*P,G+TERRACE+.15,-.1,.16,uv('fence')); f.cap(0,2*P,G+DECK+.2,.16,0,uv('fence'));
    const behind=strip(W([-P,SOUTH-.1]),W([P,SOUTH-.1])); behind.surface(0,2*P,G+TERRACE,G+TERRACE+.15,0,uv('fence'));
    for(const s of [E,Wt])s.surface(...(s===E?[s.length-.01,s.length]:[0,.01]),G+TERRACE,G+TERRACE+.15,0,uv('fence'));
    // Black board over the entrance.
    const c0=m(b), c1=m(a), mid=(c0+c1)/2; box(f,c0,c1,G+5.8,G+10.6,0,.45,'black','black');
    f.surface(c0,c1,G+10.6,G+TERRACE+.15,.1,uv('fence'));
    write(f,'세운전자상가',.062,mid,9.25,.48,'letter'); write(f,'SEWOON',.092,mid,7.65,.48,'letter');
    box(f,mid-2.5,mid+2.5,G+7.3,G+7.34,.45,.48,'letter');
    detail(()=>{for(let r=0;r<2;r++)for(let i=0;i<5;i++)box(f,mid-2.55+i*1.1,mid-1.85+i*1.1,G+6.85-r*.42,G+6.98-r*.42,.45,.47,'grey');});
    // Recess with the stairs to the first landing, and a way in on each side.
    const rise=2.72, n=16, going=.3, S0=1.1, st=2.2;
    const inL=strip(W([a,SOUTH-D]),W([a,SOUTH])), inR=strip(W([b,SOUTH]),W([b,SOUTH-D])), wall=strip(W([b,SOUTH-D]),W([a,SOUTH-D]));
    for(const s of [inL,inR]){low(s,0,D);put(s,0,D,G,G+2.9,0,s===inL?'lamp1':'street0');put(s,0,D,G+2.9,G+5.8,0,'street1');}
    low(wall,0,b-a); put(wall,0,b-st,G,G+2.7,0,'hall'); put(wall,b+st,b-a,G,G+2.7,0,'hall'); wall.surface(0,b-a,G+2.7,G+5.8,0,uv('shade'));
    put(wall,b-st+.4,b+st-.4,G+2.72,G+5.2,.04,'hall',0,1); wall.surface(b-st,b+st,G,G+2.72,0,uv('shade'));
    flat(rect(a,SOUTH-D,b,SOUTH),5.8,'under',20,false); flat(rect(a,SOUTH-D,b,SOUTH+.02),.02,'pave',4);
    for(let i=0;i<n;i++){const q=SOUTH-S0-i*going, s=strip(W([st,q]),W([-st,q])), y=rise*i/n, Y=rise*(i+1)/n;
      s.surface(0,2*st,G+y,G+Y,0,uv(i%2?'step':'shade')); s.cap(0,2*st,G+Y,i===n-1?-(D-S0-i*going):-going,0,uv('step'));
      for(const e of [strip(W([st,q-going]),W([st,q])),strip(W([-st,q]),W([-st,q-going]))])e.surface(0,going,G,G+Y,0,uv('shade'));}
    const q1=SOUTH-S0-n*going, q2=SOUTH-D; for(const e of [strip(W([st,q2]),W([st,q1])),strip(W([-st,q1]),W([-st,q2]))])e.surface(0,q1-q2,G,G+rise,0,uv('shade'));
    detail(()=>{for(const t of [-st+.05,0,st-.05]){for(let i=0;i<n;i+=5){const q=SOUTH-S0-i*going-.15;block(rect(t-.025,q-.025,t+.025,q+.025),rise*(i+1)/n,rise*(i+1)/n+.9,'steel');}
      const h=[SOUTH-S0-.15,SOUTH-S0-n*going], y=[rise/n+.9,rise+.9], P3=(o,i,u)=>{const [X,Z]=W([t+o,h[i]]);return [X,G+y[i]+u,Z];};
      face([P3(-.03,0,.05),P3(.03,0,.05),P3(.03,1,.05),P3(-.03,1,.05)],uv('steel')); face([P3(.03,0,0),P3(.03,1,0),P3(.03,1,.05),P3(.03,0,.05)],uv('steel')); face([P3(-.03,1,0),P3(-.03,0,0),P3(-.03,0,.05),P3(-.03,1,.05)],uv('steel'));}});

    // North front under the deck: glass hall below, shops on the deck, mesh above.
    const g=strip(W([-P,NORTH]),W([P,NORTH])), w=2*P/5; g.surface(0,2*P,N-4,G,0,uv('shade'));
    for(let i=0;i<5;i++){for(const [y,Y] of [[0,3.65],[3.65,7.3]])put(g,i*w,(i+1)*w,G+y,G+Y,0,'hall',0,1);put(g,i*w,(i+1)*w,G+DECK,G+TERRACE-.2,0,i===2?'hall':'deck'+i%3);box(g,max(0,i*w-.2),i*w+.2,G,G+7.3,0,.16,'white');}
    box(g,0,2*P,G+3.5,G+3.8,0,.25,'white'); g.surface(0,2*P,G+7.3,G+DECK,0,uv('shade')); box(g,0,2*P,G+TERRACE-.2,G+TERRACE+.95,-.15,.2,'white');
  }

  // Decks: slab on columns, glass rail, canopy and workshop boxes.
  const rail=(s,l,r)=>{
    box(s,l,r,G+DECK+1.08,G+DECK+1.14,-.09,-.02,'steel'); box(s,l,r,G+DECK,G+DECK+.12,-.09,-.02,'white');
    const n=max(1,round((r-l)/2)), w=(r-l)/n;
    for(let i=0;i<n;i++){const a=l+i*w+.05,b=l+(i+1)*w-.05,c=i%2?0xb4c8c6:0x6fa8a4, y=G+DECK+.14, Y=G+DECK+1.06;
      pane([s.p(a,y,-.05),s.p(a,Y,-.05),s.p(b,Y,-.05),s.p(b,y,-.05)],c); pane([s.p(b,y,-.055),s.p(b,Y,-.055),s.p(a,Y,-.055),s.p(a,y,-.055)],c);
      if(i%2===0)detail(()=>s.surface(l+i*w-.03,l+i*w+.03,G+DECK,G+DECK+1.08,-.02,uv('steel')));}
    const back=strip([s.p(r,0,-.09)[0],s.p(r,0,-.09)[2]],[s.p(l,0,-.09)[0],s.p(l,0,-.09)[2]]); back.surface(0,r-l,G+DECK,G+DECK+.12,0,uv('white')); back.surface(0,r-l,G+DECK+1.08,G+DECK+1.14,0,uv('steel'));
  };
  const beams=[]; for(let i=0;i<=15;i++)beams.push(NORTH+.4+(SOUTH-NORTH-.8)*i/15);
  for(const e of [-1,1]){
    const r=e<0?rect(-OUT,STAIRTOP,-P,SOUTH):rect(P,STAIRTOP,OUT,SOUTH), S=sides(r), out=S[e<0?2:0], tip=S[1], head=S[3], l=out.length;
    out.surface(0,l,G+7.25,G+DECK,0,uv('white')); flat(r,DECK,'pave',4.5); flat(r,7.25,'ceil',60,false);
    tip.surface(0,tip.length,G+7.25,G+DECK,0,uv('white')); head.surface(0,head.length,G+7.25,G+DECK,0,uv('white'));
    for(const s of beams){const t0=e<0?-OUT+.6:P, t1=e<0?-P:OUT-.6, q=sides(rect(t0,s-.2,t1,s+.2)); q[1].surface(0,q[1].length,G+6.8,G+7.25,0,uv('shade')); q[3].surface(0,q[3].length,G+6.8,G+7.25,0,uv('shade')); flat(rect(t0,s-.2,t1,s+.2),6.8,'ceil',60,false);
      const c=e*(OUT-.85); for(const p of sides(rect(c-.25,s-.25,c+.25,s+.25)))p.surface(0,p.length,min(G,N)-3,G+7.25,0,uv('white'));}
    rail(out,0,l); rail(tip,0,tip.length);
    // Head of the deck: open where the stairs begin.
    const cut=e<0?[OUT-STAIR[1],OUT-STAIR[0]]:[STAIR[0]-P,STAIR[1]-P]; e<0?rail(head,0,cut[0]):rail(head,cut[1],head.length);
    // Canopy over the outer half of the deck, boxes below part of it.
    const [c0,c1]=e<0?[-8,SOUTH-1]:[4,SOUTH-1], t0=e<0?-OUT+.15:OUT-3.4, t1=e<0?-OUT+3.4:OUT-.15, roof=rect(t0,c0,t1,c1);
    for(const s of sides(roof))s.surface(0,s.length,G+11.35,G+11.55,0,uv('iron')); flat(roof,11.55,'steel',60); flat(roof,11.35,'ceil',60,false);
    for(let s=c0+.4;s<c1;s+=6.2)for(const t of [t0+.25,t1-.25])for(const p of sides(rect(t-.06,s-.06,t+.06,s+.06)))p.surface(0,p.length,G+DECK,G+11.35,0,uv('iron'));
    for(const s of e<0?[-6,.4,21,27.4]:[7,13.4,30]){const q=rect(e<0?-OUT+.5:OUT-3,s,e<0?-OUT+3:OUT-.5,s+6);
      sides(q).forEach((p,i)=>{if(i%2)put(p,0,p.length,G+DECK,G+10.95,0,'cube',0,.45);else put(p,0,p.length,G+DECK,G+10.95,0,'cube');}); flat(q,10.95,'iron',60);}
  }
  {
    // Deck across the north front, with the stairs at both ends.
    const r=rect(-P-.65,NORTH-5,P+.65,NORTH), [e,,w,n]=sides(r);
    for(const s of [e,w,n])s.surface(0,s.length,G+7.25,G+DECK,0,uv('white'));
    flat(rect(-P,NORTH-5,P,NORTH),DECK,'pave',4.5); for(const s of [-1,1])flat(s<0?rect(-P-.65,NORTH-5,-P,STAIRTOP):rect(P,NORTH-5,P+.65,STAIRTOP),DECK,'pave',60);
    flat(r,7.25,'under',60,false); rail(n,0,n.length); rail(e,0,3); rail(w,2,5);
    for(const t of [-15,-9,-3,3,9,15])for(const p of sides(rect(t-.25,NORTH-4.4,t+.25,NORTH-3.9)))p.surface(0,p.length,N-3,G+7.25,0,uv('white'));
    const rise=(DECK+G-N)/STEPS, flights=[-1,1];
    for(const f of flights){
      const [t0,t1]=f<0?[-STAIR[1],-STAIR[0]]:STAIR; let s=STAIRTOP;
      const P3=(t,s,y)=>{const [X,Z]=W([t,s]);return [X,y,Z];};
      const flight=(from,steps,y)=>{
        for(let i=0;i<steps;i++){const q=from-i*GOING, Y=y-(i+1)*rise, a=strip(W([t0,q]),W([t1,q]));
          a.surface(0,t1-t0,Y,Y+rise,0,uv(i%2?'step':'shade')); a.cap(0,t1-t0,Y,0,GOING,uv('step'));}
        const end=from-steps*GOING, Y=y-steps*rise;
        // Solid cheeks carry a steel hand rail.
        for(const [t,o] of [[t0,-1],[t1,1]]){const A0=P3(t+o*.18,from,N-3),A1=P3(t+o*.18,from,y+.25),B1=P3(t+o*.18,end,Y+.25),B0=P3(t+o*.18,end,N-3);
          face(o<0?[A0,B0,B1,A1]:[A0,A1,B1,B0],uv('white'));
          const C1=P3(t,from,y+.25),D1=P3(t,end,Y+.25),C0=P3(t,from,y-.3),D0=P3(t,end,Y-.3);
          face(o<0?[C0,C1,D1,D0]:[C0,D0,D1,C1],uv('white')); face(o<0?[A1,B1,D1,C1]:[A1,C1,D1,B1],uv('white'));
          const h=[P3(t+o*.12,from,y+1.05),P3(t+o*.12,end,Y+1.05),P3(t+o*.05,end,Y+1.05),P3(t+o*.05,from,y+1.05)], g=h.map(([a,b,c])=>[a,b-.07,c]);
          face(o<0?h:[...h].reverse(),uv('steel')); face(o<0?[g[0],g[1],h[1],h[0]]:[g[1],g[0],h[0],h[1]],uv('steel')); face(o<0?[g[2],g[3],h[3],h[2]]:[g[3],g[2],h[2],h[3]],uv('steel'));
          detail(()=>{for(let i=1;i<steps;i+=7){const q=from-(i+.5)*GOING,v=y-(i+1)*rise, c=t+o*.09;for(const p of sides(rect(c-.025,q-.025,c+.025,q+.025)))p.surface(0,p.length,v+.2,v+1.1,0,uv('steel'));}});}
        return end;};
      s=flight(s,STEPS/2,G+DECK);
      const y=G+DECK-STEPS/2*rise, land=rect(t0-.18,s-1.5,t1+.18,s), L=sides(land);
      flat(land,y-G,'pave',60); for(const p of [L[0],L[2]])p.surface(0,p.length,N-3,y,0,uv('white'));
      for(const p of [L[0],L[2]])box(p,0,p.length,y+.98,y+1.05,-.12,-.05,'steel');
      s=flight(s-1.5,STEPS/2,y);
      const foot=strip(W([t0-.18,s]),W([t1+.18,s])); foot.surface(0,.18,N-3,N+.25,0,uv('white')); foot.surface(t1-t0+.18,t1-t0+.36,N-3,N+.25,0,uv('white'));
      const top=strip(W([t1+.18,STAIRTOP]),W([t0-.18,STAIRTOP])); top.surface(0,t1-t0+.36,N-3,G+7.4,0,uv('white'));
    }
    // Glass lift in front of the entrance, with a bridge to the roof terrace.
    const c=rect(8.2,NORTH-5.6-2.6,11.2,NORTH-5.05), top=ROOF+3.2, S=sides(c);
    for(const [t,s] of c)for(const p of sides(rect(t-.13,s-.13,t+.13,s+.13)))p.surface(0,p.length,N-3,G+top,0,uv('steel'));
    for(const s of S){const l=s.length; for(let y=N-G;y<top-.5;y+=(top-N+G)/9){const Y=y+(top-N+G)/9;box(s,0,l,G+Y-.18,G+Y,-.1,.05,'steel');
      const q=[s.p(.1,G+y,0),s.p(.1,G+Y-.18,0),s.p(l-.1,G+Y-.18,0),s.p(l-.1,G+y,0)];pane(q,0x9fbabc);pane([...q].reverse(),0x9fbabc);}}
    flat(c,top,'steel',60);
    block(rect(8.9,NORTH-7.6,10.5,NORTH-5.6),DECK,DECK+2.5,'letter','unit','unit');
    block(rect(9.55,NORTH-5.5,9.85,NORTH-5.2),N-G,top-.2,'iron');
    const br=rect(8.6,NORTH-5.05,10.8,BACK), Q=sides(br); for(const s of [Q[0],Q[2]]){s.surface(0,s.length,G+ROOF-.45,G+ROOF+.05,0,uv('white'));box(s,0,s.length,G+ROOF+1.1,G+ROOF+1.17,-.08,0,'steel');
      const l=s.length,q=[s.p(0,G+ROOF+.05,-.04),s.p(0,G+ROOF+1.1,-.04),s.p(l,G+ROOF+1.1,-.04),s.p(l,G+ROOF+.05,-.04)];pane(q,0x9fbabc);pane([...q].reverse(),0x9fbabc);}
    flat(br,ROOF+.05,'pave',5); flat(br,ROOF-.45,'under',60,false);
    for(const s of [-41.4])for(const t of [8.8,10.6])for(const p of sides(rect(t-.12,s-.12,t+.12,s+.12)))p.surface(0,p.length,G+TERRACE,G+ROOF-.45,0,uv('steel'));
  }

  const asset=await pack(k,png), local=pts=>pts.map(W).map(([a,b])=>[a-x,b-z]);
  const body=(r,h,lo=-5)=>({pts:local(r),low:fix(lo===-5?min(G,N)-4:G+lo),h:fix(G+h)});
  const a=-5.3, b=4.8, D=6.3;
  const coll=[
    body(rect(-P,NORTH,P,SOUTH-D),TERRACE),body(rect(-P,SOUTH-D,a,SOUTH),TERRACE),body(rect(b,SOUTH-D,P,SOUTH),TERRACE),body(rect(a,SOUTH-D,b,SOUTH+.4),TERRACE,5.8),
    body(rect(-B,BACK,B,WING),ROOF,TERRACE),body(rect(-9.8,WING-9,10.7,SOUTH-6),BLOCK,TERRACE),body(rect(-2.55,WING-7,2.55,SOUTH-4.3),TOWER,TERRACE),body(rect(-8,BACK,8,BACK+6),ROOF+2.6,ROOF),
    body(rect(-15.7,SOUTH-7.8,15.7,SOUTH),19.9,14.7),body(rect(-15.7,NORTH,15.7,NORTH+5),19.9,14.7),body(rect(-5.2,-20,5.2,34),ROOF+2,ROOF),
    body(rect(-OUT,STAIRTOP,-P,SOUTH),DECK,7.25),body(rect(P,STAIRTOP,OUT,SOUTH),DECK,7.25),body(rect(-P-.65,NORTH-5,P+.65,NORTH),DECK,7.25),
    body(rect(-OUT,STAIRTOP,-OUT+.12,SOUTH),DECK+1.1,DECK),body(rect(OUT-.12,STAIRTOP,OUT,SOUTH),DECK+1.1,DECK),
    body(rect(-OUT,SOUTH-.12,-P,SOUTH),DECK+1.1,DECK),body(rect(P,SOUTH-.12,OUT,SOUTH),DECK+1.1,DECK),body(rect(-P-.65,NORTH-5,P+.65,NORTH-4.88),DECK+1.1,DECK),
    body(rect(-OUT,STAIRTOP,-STAIR[1],STAIRTOP+.12),DECK+1.1,DECK),body(rect(STAIR[1],STAIRTOP,OUT,STAIRTOP+.12),DECK+1.1,DECK),
    body(rect(8.1,NORTH-8.3,11.3,NORTH-5.05),ROOF+3.2),
  ];
  for(const [t,ss] of [[-OUT+.5,[-6,.4,21,27.4]],[OUT-3,[7,13.4,30]]])for(const s of ss)coll.push(body(rect(t,s,t+2.5,s+6),10.95,DECK));
  for(const s of beams)for(const e of [-1,1]){const c=e*(OUT-.85);coll.push(body(rect(c-.25,s-.25,c+.25,s+.25),7.3));}
  // Steps of the street stairs, two risers at a time, lapped so that rounding leaves no gap.
  for(let i=0;i<16;i+=2)coll.push(body(rect(-2.2,i===14?SOUTH-D-.05:SOUTH-1.1-(i+2)*.3-.05,2.2,SOUTH-1.1-i*.3),2.72*(i+2)/16));
  const rise=(DECK+G-N)/STEPS, high=y=>y-G;
  for(const f of [-1,1]){const [t0,t1]=f<0?[-STAIR[1],-STAIR[0]]:STAIR;
    for(let half=0;half<2;half++){const from=STAIRTOP-half*(STEPS/2*GOING+1.5), y=G+DECK-half*STEPS/2*rise;
      for(let i=0;i<24;i+=2)coll.push(body(rect(t0-.18,from-(i===22?25:i+2)*GOING,t1+.18,from-i*GOING+.05),high(y-(i+1)*rise)));
      if(!half)coll.push(body(rect(t0-.18,from-25*GOING-1.5,t1+.18,from-25*GOING+.05),high(y-25*rise)));}}

  const stone=0xb4aba0, far=[farBlock(local(rect(-B,BACK,B,WING)),G+ROOF,stone),farBlock(local(rect(-OUT,NORTH-5,OUT,SOUTH)),G+DECK,0xa3a19a),
    farBlock(local(rect(-15.7,WING,15.7,SOUTH)),G+21,0xbebbb3),farBlock(local(rect(-9.8,38,10.7,47.5)),G+BLOCK,stone)];
  return {asset,coll,far};
}
