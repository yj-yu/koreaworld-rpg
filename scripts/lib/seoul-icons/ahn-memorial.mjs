// Ahn Jung-geun Memorial Hall on Namsan, 2010, by D.LIM architects.
// Sources: the OpenStreetMap outline (way 464461416, 40.2 m by 30.1 m) and its
// surveyed entrance, footways and names; one photograph from the lawn in the north
// that shows three blocks, the ramp and the wall with the name; one close photograph
// of that wall; published notes: twelve cubes round a void, one storey sunk,
// U-profiled glass and exposed concrete, way in through the sunken south-west block.
// The perspective of the first photograph gives blocks of 8.7 m, slots of 1.8 m that
// are 5 m deep, a roof 11.3 m above the lawn and a walk 4.2 m below it at the sign.
// The camera of that photograph stood inside lot 51 of the tile: there is a lawn, not
// a house, and the map has none either, so that lot is retired.
// Estimates: the east and the south side (built like the seen ones), the roofs, the
// skylight, the doors, the stone wall beside the walk, which rooms are lit.
// Left out: the banner of one autumn, the flags, the art works, the statue and the
// inscribed stones, whose looks or places could not be checked.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,sin,cos,hypot,abs,PI}=Math;
// North-west corner, directions along the north front and to the south.
const NW=[198.4,1426.8], E=[.9075,.42], S=[-.42,.9075];
const LAWN=128.4, W=8.7, GA=1.8, GB=2, NA=4, NB=3, DEEP=5;
const A=NA*W+(NA-1)*GA, D=NB*W+(NB-1)*GB;
const at=(a,b)=>[NW[0]+E[0]*a+S[0]*b,NW[1]+E[1]*a+S[1]*b];
const AT=at(A/2,D/2).map(fix);
// Heights above the lawn: joints of the glass, top of the roof, floor of the entrance.
const SUNK=-4.8, J3=-.5, J2=3.7, J1=7.9, TOP=11.3, DOOR=-4.9, LOW=-11;

export function place(heightAt) {
  const [x,z]=AT, base=fix(LAWN-heightAt(x,z));
  return {
    id:'ahn-memorial',name:'안중근의사기념관',english:'Ahn Jung-geun Memorial Hall',gu:'중구',x,z,h:fix(base+TOP),r:32,
    levels3:{base},
    // The walk down the west side and the sunken forecourt, which the 10 m grid smooths away.
    levels:LEVELS,
    tile:'0_2',
    // Both lots are retired whole. The model collides by itself.
    hidden:[{index:294,key:'ad12897666da781105e4ab7dc565688e79e250b743098218cb41449895592deb'},{index:51,key:'0a8f4aaf79627bf3d989f4eedf5b56bef6a34e81427dde08604f4bd4a63427c1'}],
    pins:[{x,z,h:12,name:'안중근의사기념관',english:'Ahn Jung-geun Memorial Hall'}],
  };
}
const LEVELS=[[200,1420,127,126],[200,1430,126.8,125],[190,1430,125.3,124.8],[190,1460,121.7,122.9],[180,1460,120.4,122.8],[190,1470,119.8,121.8],[180,1470,118.9,121.4]];

const glyphs={
  안:'31 51 62 64 55 35 24 22 31/a0 a6/a3 d3/28 2b bb',중:'21 a1/61 25/61 a5/07 c7/67 68/58 88 9a 8b 5b 4a 58',근:'21 a1 a4/06 c6/28 2b bb',
  의:'31 51 62 64 55 35 24 22 31/09 89/c0 cb',사:'41 08/44 79/a1 ab/a5 d5',기:'11 71 64 2a/b0 bb',념:'11 15 65/b0 b6/82 b2/84 b4/37 b7 bb 3b 37',
  관:'11 71 74/43 46/06 86/b0 b8/b4 d4/28 2b bb',
};
// The three characters of the name painted behind the glass, on a 16 unit grid.
const brush=['81 83/23 d3/23 25/d3 c5/18 e8/75 4a be/a7 8b 3e','b1 42/13 e3/45 b5 b9 49 45/47 b7/80 8d/3b cb/1d ed','14 74/41 4e/44 19/45 7a/92 d2 d7 97/95 d5/92 9d cb/a8 ee/e8 bb']
  .map(t=>t.split('/').flatMap(l=>{const p=l.split(' ').map(c=>[parseInt(c[0],16),parseInt(c[1],16)]);return p.slice(1).map((q,i)=>[p[i],q]);}));
const inked=(n,x,y)=>min(...brush[n].map(([[a,b],[c,d]])=>{
  const t=min(1,max(0,((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2)));return hypot(x-a-(c-a)*t,y-b-(d-b)*t);}));

export async function build(site) {
  const k=kit(site,[['alu',[168,175,173],[24,26,25]],['trim',[184,189,187],[20,21,21]],['gold',[176,152,98],[96,80,46]],['shade',[40,46,46]],['steel',[150,155,157]],['kerb',[142,142,138]]],.4,512);
  const {cell,uv,png,strip,face,put,tiled,detail}=k, {x,z}=site, B=site.levels3.base, Y=h=>B+h;

  // One storey of a block: 33 channels of 26 cm. The four drawings differ in the
  // layers behind the glass, the last two carry the flights of the stair.
  const glass=(name,X,Q,n,stair)=>cell(name,X,Q,202,88,(u,v,i,j)=>{
    const c=floor(i/6), joint=i%6===0, r=hash(c,n*13+3), wide=hash(floor((c+n*2)/5),n+40);
    let day=mix([162,175,165],[139,154,144],v).map(q=>q*(.965+.05*r+.045*wide));
    let glow=mix([118,122,106],[88,92,78],v).map(q=>q*(.84+.12*r+.12*wide)*[.95,.66,1,.82][n]);
    // Soft posts of the inner layer.
    const post=abs((c+n*3)%11-5)<.5; if(post){day=day.map(q=>q*.94);glow=glow.map(q=>q*.8);}
    if(stair){
      const line=stair==='up'?max(.12,.86-(u-.14)*1.75):max(.42,1-(u-.38)*2.4), d=v-line;
      if(u>.14&&u<.74&&d>0&&d<.085){day=mix(day,[204,211,202],.36);glow=mix(glow,[50,52,45],.45);}
    }
    if(joint)return pair(day.map(q=>q*.68),glow.map(q=>q*.6));
    if(i%6===1)day=mix(day,[204,214,205],.25);
    return pair(day,glow);
  });
  for(let n=0;n<4;n++)glass('g'+n,(n%2)*202,floor(n/2)*88,n);
  glass('stairA',0,176,2,'up'); glass('stairB',202,176,0,'low');
  // The window with the name in Chinese characters, 2.4 m by 5.1 m.
  cell('name',406,0,104,214,(u,v,i,j)=>{
    const c=floor(i/11.1), joint=i%11.1<1; let day=mix([176,186,177],[156,168,159],v).map(q=>q*(.97+.05*hash(c,8))), glow=mix([136,140,122],[108,112,96],v);
    const n=floor((v-.12)/.265), gy=((v-.12)/.265-n)*17, gx=(u-.14)/.56*16;
    if(n>=0&&n<3){const d=inked(n,gx,gy)+(hash(i,j)-.5)*.3, t=min(1,max(0,(1.7-d)/1.5)); day=mix(day,[62,78,78],t*.85); glow=mix(glow,[26,28,28],t*.92);}
    return joint?pair(day.map(q=>q*.8),glow.map(q=>q*.7)):pair(day,glow);
  });
  // Dark glass of the links, 2 m by 4.2 m.
  cell('link',406,216,72,120,(u,v,i,j)=>{
    if(i<3||i>64||j<3||j>38&&j<42)return pair([92,98,98],[12,13,13]);
    if(i>33&&i<36)return pair([70,77,78],[10,11,11]);
    return pair(mix([66,82,86],[36,46,48],v),mix([168,152,112],[74,66,48],v));
  });
  cell('slit',480,216,30,120,(u,v,i,j)=>{
    if(i<3||i>22||j<3||j>112||j>54&&j<58)return pair([170,175,173],[18,19,18]);
    return pair(j<36?[150,166,156]:mix([58,72,74],[30,38,40],v),j<36?[150,150,124]:[172,154,112]);
  });
  // Cast concrete, 3.6 m by 2.7 m: boards of 1.8 m by .9 m with their tie holes.
  cell('concrete',0,266,184,140,(u,v,i,j)=>{
    const p=i%90,q=j%45.4, seam=p<1||q<1, tie=hypot((p%45)-22,q-22.7)<1.5;
    const c=[158,157,150].map(w=>w*(.95+.05*hash(i>>4,j>>4)+.03*hash(i>>1,j>>3)));
    return pair(seam?c.map(w=>w*.86):tie?[92,91,87]:c,[7,7,7]);
  });
  // Honed dark stone, 2.4 m by 3 m, tiles of 60 cm by 1 m.
  cell('stone',186,266,132,150,(u,v,i,j)=>{
    const p=i%32,q=j%48.7, r=hash(floor(i/32),floor(j/48.7)+5);
    const c=[112,117,114].map(w=>w*(.86+.2*r+.06*hash(i>>2,j>>4)));
    return pair(p<1||q<1?[58,63,62]:c,[7,8,8]);
  });
  cell('roof',320,340,190,76,(u,v,i,j)=>pair([148,152,150].map(c=>c*(i%23<1?.84:.97+.04*hash(floor(i/23),3))),[5,5,5]));
  cell('sky',406,418,104,60,(u,v,i,j)=>pair(i%16<2||j%27<2?[158,163,162]:mix([92,110,116],[66,82,88],v),i%16<2||j%27<2?[16,16,15]:[176,166,132]));
  // Glass doors, 3.6 m by 3 m.
  cell('doors',0,408,150,80,(u,v,i,j)=>{
    const m=i%36.5, rail=i<3||i>142||j<2||m<2||j>17&&j<20||j>73;
    if(rail)return pair([120,125,125],[20,20,19]);
    if(j>38&&j<60&&(m>31&&m<34)&&floor(i/36.5)%2===0||j>38&&j<60&&m>4&&m<7&&floor(i/36.5)%2===1)return pair([188,191,190],[120,112,90]);
    return pair(mix([72,84,86],[38,46,48],v),mix([214,194,148],[112,98,72],v));
  });
  cell('pave',152,418,124,70,(u,v,i,j)=>pair([136,137,134].map(c=>c*(i%30<1||j%33<1?.84:.95+.06*hash(floor(i/30),floor(j/33)))),[8,8,8]));

  const flat=(a,b,c,d,h,t)=>face([at(a,b),at(a,d),at(c,d),at(c,b)].map(([p,q])=>[p,Y(h),q]),t);
  const alu=(side,l,r,h,H,d,o,c='alu')=>side.extrusion(l,r,Y(h),Y(H),d,o,uv(c));

  // The same round a whole block: the neighbour hides both ends.
  const band=(side,l,r,h,H,o,c='alu')=>{side.surface(l,r,Y(h),Y(H),o,uv(c));side.cap(l,r,Y(H),0,o,uv(c));side.cap(l,r,Y(h),o,0,uv(c));};

  // Twelve blocks, each on its own four walls.
  let seed=0;
  for(let j=0;j<NB;j++)for(let i=0;i<NA;i++){
    const a=i*(W+GA), b=j*(W+GB), ring=[at(a,b),at(a+W,b),at(a+W,b+W),at(a,b+W)];
    ring.forEach((p,q)=>{
      const side=strip(p,ring[(q+1)%4]), l=side.length, north=q===0&&j===0, first=north&&i===0;
      const outside=north||q===1&&i===NA-1||q===2&&j===NB-1||q===3&&i===0;
      const pick=()=>'g'+(2*floor(hash(++seed,6)*2)+(hash(i+3,j+1)>.62?1:0)); // some blocks glow less
      if(i>0&&i<NA-1&&j>0&&j<NB-1){ // only the top of the two inner blocks shows
        put(side,0,l,Y(J1),Y(TOP),0,pick()); band(side,-.1,l+.1,TOP-.24,TOP,.1,'trim'); side.cap(.02,l-.02,Y(TOP),-.3,0,uv('trim')); return;
      }
      const pane=(l0,r0,h,H,n)=>put(side,l0,r0,Y(h),Y(H),0,n,1-r0/l,1-l0/l);
      pane(0,l,J1,TOP,pick()); pane(0,l,J2,J1,first?'stairA':pick());
      if(north&&i===1){ // three slit windows, metres from the left as seen
        const cuts=[1.46,3.27,6.38], n=pick(); let s=0;
        for(const c of [...cuts,l]){pane(l-c,l-s,0,J2,n);s=c+.62;}
        for(const c of cuts){
          const L=l-c-.62,R=l-c; put(side,L,R,Y(0),Y(J2),-.16,'slit');
          side.end(L,Y(0),Y(J2),0,-.16,uv('alu')); side.end(R,Y(0),Y(J2),-.16,0,uv('alu')); side.cap(L,R,Y(0),-.16,0,uv('alu')); side.cap(L,R,Y(J2),0,-.16,uv('alu'));
          detail(()=>{for(const m of [L-.04,R-.02])alu(side,m,m+.06,0,J2-.06,0,.05);});
        }
      }else if(q===2&&j===NB-1&&i===0){ // the way in, below the lawn
        const R=l-3.5,L=R-3.6,H=DOOR+3, n=pick();
        pane(0,l,J3,J2,pick());
        pane(0,L,SUNK,J3,n); pane(R,l,SUNK,J3,n);
        put(side,L,R,Y(H),Y(J3),0,n,1-R/l,1-L/l,(H-SUNK)/(J3-SUNK),1);
        put(side,L,R,Y(DOOR),Y(H),-1.3,'doors');
        side.end(L,Y(DOOR),Y(H),0,-1.3,uv('alu')); side.end(R,Y(DOOR),Y(H),-1.3,0,uv('alu'));
        side.cap(L,R,Y(H),0,-1.3,uv('light')); side.cap(L,R,Y(DOOR),-1.3,0,uv('kerb'));
        alu(side,L-.35,R+.35,H,H+.2,0,1.5,'trim');
      }else{
        pane(0,l,north&&!first?0:J3,J2,pick());
        if(!north)pane(0,l,SUNK,J3,pick());
      }
      // Cast concrete under the glass.
      if(first){
        tiled(side,0,l,Y(-8),Y(J3-.06),.14,'concrete',l/2.5,2.7);
        side.cap(0,l,Y(J3-.06),0,.14,uv('kerb')); side.end(0,Y(-8),Y(J3-.06),0,.14,uv('kerb')); side.end(l,Y(-8),Y(J3-.06),.14,0,uv('kerb'));
        // Two small vents near the corner.
        for(const m of [.78,1.2])alu(side,m,m+.36,-1.32,-1.02,.14,.16,'shade');
      }else tiled(side,0,l,Y(LOW),Y(north?0:SUNK),0,'concrete',l/2.5,2.7);
      // Aluminium at every joint and round the roof.
      const o=outside?.07:.05;
      if(first){
        const cut=2.42;
        alu(side,-o,l+o,J2-.06,J2+.06,0,o); alu(side,cut,l+o,J1-.06,J1+.06,0,o); alu(side,-o,l+o,J3-.06,J3+.06,0,.17);
        put(side,.02,2.4,Y(6),Y(11.06),.05,'name');
        alu(side,-o,cut+.06,5.92,6.02,0,.11); alu(side,cut-.02,cut+.05,6.02,11.06,0,.09);
      }else for(const h of [north?null:SUNK,north?.06:J3,J2,J1])if(h!=null){
        const way=q===2&&j===NB-1&&i===0&&h===SUNK;
        for(const [L,R] of way?[[-o,l-7.1],[l-3.5,l+o]]:[[-o,l+o]])band(side,L,R,h-.06,h+.06,o);
      }
      band(side,-.1,l+.1,TOP-.24,TOP,.1,'trim');side.cap(.02,l-.02,Y(TOP),-.3,0,uv('trim'));
      if(outside)detail(()=>{ // corner posts of the channel glass
        for(const s of [0,l-.05])alu(side,s,s+.05,north?0:SUNK,TOP-.24,0,.03);
      });
    });
    flat(a+.05,b+.05,a+W-.05,b+W-.05,TOP-.07,uv('roof'));
  }

  // Low glass links far back in the slots.
  const LH=J1+.35, pa=W+GA, pb=W+GB;
  const link=(p,q)=>{
    const side=strip(p,q), l=side.length;
    for(const [h,H] of [[J2,LH-.3],[J3,J2],[SUNK,J3]])put(side,0,l,Y(h),Y(H),0,'link');
    tiled(side,0,l,Y(LOW),Y(SUNK),0,'concrete',3.6,2.7);
    alu(side,0,l,LH-.3,LH,-.2,.12,'trim'); alu(side,0,l,J2-.1,J2+.1,0,.08); alu(side,0,l,J3-.1,J3+.1,0,.08);
  };
  for(let i=0;i<NA-1;i++){const a=i*pa+W; link(at(a,DEEP),at(a+GA,DEEP)); link(at(a+GA,D-DEEP),at(a,D-DEEP));}
  for(let j=0;j<NB-1;j++){const b=j*pb+W; link(at(A-DEEP,b),at(A-DEEP,b+GB)); link(at(DEEP,b+GB),at(DEEP,b));}
  for(let j=0;j<NB-1;j++)flat(DEEP,j*pb+W,A-DEEP,j*pb+W+GB,LH-.02,uv('roof'));
  for(let i=0;i<NA-1;i++)for(let j=0;j<NB;j++){
    const a=i*pa+W, b0=max(DEEP,j*pb), b1=min(D-DEEP,j*pb+W);
    if(i===1&&j===1)continue;
    flat(a,b0,a+GA,b1,LH-.02,uv('roof'));
  }
  { // skylight over the void
    const a=pa+W, b0=pb, b1=pb+W, m=a+GA/2, P=(u,b,h)=>{const [p,q]=at(u,b);return [p,Y(h),q];}, R=LH+.6;
    face([P(a,b1,LH),P(m,b1,R),P(m,b0,R),P(a,b0,LH)],uv('sky')); face([P(a+GA,b0,LH),P(m,b0,R),P(m,b1,R),P(a+GA,b1,LH)],uv('sky'));
    face([P(a,b0,LH),P(m,b0,R),P(a+GA,b0,LH)],uv('trim').slice(0,3)); face([P(a+GA,b1,LH),P(m,b1,R),P(a,b1,LH)],uv('trim').slice(0,3));
  }

  // Free-standing walls. p to q is the right face as seen from the walk, t its thickness behind.
  const slab=(p,q,t,low,high,skin,w,h,cap)=>{
    const s=strip(p,q), l=s.length, back=o=>{const v=s.p(o,0,-t);return [v[0],v[2]];}, ring=[p,q,back(l),back(0)];
    ring.forEach((u,i)=>{const f=strip(u,ring[(i+1)%4]);tiled(f,0,f.length,Y(low),Y(high),0,skin,w,h);});
    s.cap(0,l,Y(high),-t,0,uv(cap)); return s;
  };
  // Between the lawn and the walk that goes down.
  const wall=slab(at(3.6,-.05),at(6.4,-9.545),.3,-7,.5,'concrete',3.6,2.7,'kerb');
  detail(()=>{
    const l=wall.length, h=s=>-1.75+s*.115;
    for(let n=0;n<8;n++){const a=.4+n*(l-.8)/8,b=.4+(n+1)*(l-.8)/8, q=(s,y,d)=>wall.p(s,Y(h(s)+y),d);
      face([q(a,0,.12),q(a,.05,.12),q(b,.05,.12),q(b,0,.12)],uv('steel')); face([q(a,.05,.12),q(a,.05,.07),q(b,.05,.07),q(b,.05,.12)],uv('steel'));
      face([q(a,0,.07),q(a,0,.12),q(b,0,.12),q(b,0,.07)],uv('steel')); alu(wall,a,a+.03,h(a)-.08,h(a)+.02,0,.09,'steel');}
  });
  for(const [a,b] of [[4.7,-2],[6.5,-2.4]]){
    const n=6, r=.055, c=at(a,b), P=(i,h,R=r)=>[c[0]+R*cos(-i*2*PI/n),Y(h),c[1]+R*sin(-i*2*PI/n)];
    for(let i=0;i<n;i++){face([P(i,-3),P(i,8,.035),P(i+1,8,.035),P(i+1,-3)].reverse(),uv('steel'));face([P(i,8,.035),P(i+.5,8.12,.001),P(i+1,8,.035)].reverse(),uv('steel').slice(0,3));}
  }
  // The wall that ends the walk carries the name.
  const sign=slab(at(-6.4,D+8),at(5,D+8),.45,LOW,.1,'stone',2.4,3,'kerb');
  const size=.034, pitch=.5, word=[...'안중근의사기념관'];
  word.forEach((c,q)=>{
    const from=sign.length-8.8+q*pitch; // seen from the north the east end is on the left
    for(const line of glyphs[c].split('/'))for(const f of signStrips(line,.85)){
      const g=(d,s)=>f.map(([a,h])=>sign.p(sign.length-from-(a+s)*size,Y(-1.28+(11+h)*size),d));
      face(g(.05,0),uv('gold'));
    }
  });
  // The stone wall on the west of the walk.
  slab(at(-6.2,33.6),at(-6.2,21),.4,LOW,-1,'stone',2.4,3,'kerb');
  // Paved landing before the doors.
  {
    const ring=[at(8.7,D),at(8.7,D+4),at(0,D+4),at(0,D)];
    ring.slice(0,3).forEach((p,i)=>{const f=strip(p,ring[i+1]);tiled(f,0,f.length,Y(LOW),Y(DOOR),0,'concrete',3.6,2.7);});
    for(let a=0;a<8.6;a+=2.9)for(const b of [0,2])flat(a,D+b,a+2.9,D+b+2,DOOR,uv('pave'));
  }

  const asset=await pack(k,png), L=p=>[fix(p[0]-x),fix(p[1]-z)], rect=(a,b,c,d)=>[at(a,b),at(c,b),at(c,d),at(a,d)].map(L);
  const coll=[];
  for(let j=0;j<NB;j++)for(let i=0;i<NA;i++)coll.push({pts:rect(i*pa,j*pb,i*pa+W,j*pb+W),low:B+LOW,h:B+TOP});
  coll.push({pts:rect(DEEP,DEEP,A-DEEP,D-DEEP),low:B+LOW,h:B+LH});
  const thick=(p,q,t)=>{const s=strip(p,q),v=o=>{const w=s.p(o,0,-t);return [w[0],w[2]];};return [p,q,v(s.length),v(0)].map(L);};
  coll.push({pts:thick(at(3.6,-.05),at(6.4,-9.545),.3),low:B+LOW,h:B+.5},{pts:thick(at(-6.4,D+8),at(5,D+8),.45),low:B+LOW,h:B+.1},
    {pts:thick(at(-6.2,33.6),at(-6.2,21),.4),low:B+LOW,h:B-1},{pts:rect(0,D,8.7,D+4),low:B+LOW,h:B+DOOR});
  const far=[0,1,2].map(j=>farBlock(rect(0,j*pb,A,j*pb+W),B+TOP,0x87968f,-8));
  return {asset,coll,far};
}
