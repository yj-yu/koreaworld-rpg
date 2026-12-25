// Daegu Modern History Museum on Gyeongsanggamyeong-gil: the Daegu
// branch of the Chosen Industrial Bank, about 1931 to 1932, a two storey block of
// reinforced concrete with granite below and glazed tile above.
// Sources: OpenStreetMap way 417152502 for the outline and ways 1367992017 and
// 1367992018 for the flat roof, its light well and the stair head; one photograph
// on Wikimedia Commons (Daegu_Modern_History_Museum.JPG) of the south and west
// fronts; the Encyclopedia of Korean Culture (granite, tile, pilasters with leaf
// panels, a porch in the middle of the south and of the west side). The camera of
// the photograph was solved on the mapped sides of 23.6 and 31.5 m, which gives the
// heights, the bays and the openings to about 0.3 m.
// Estimates: the east and north walls, which no free photograph shows, the depth of
// the light well and of the reveals, everything on the roof, the pattern of the
// small reliefs, the lit rooms, the level of the ground (the regional terrain sets
// it in the game). The coloured dots of the lettering are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,cos,sin,PI,round,abs,hypot,atan2}=Math;
// u runs along the south front from its west end, v towards the viewer in the south.
const SW=[142327.1,188047.45], E=[.99825,-.05916];
const P=(u,v)=>[SW[0]+E[0]*u-E[1]*v, SW[1]+E[1]*u+E[0]*v];
const W=23.64, L=31.5, AT=[W/2,-L/2], H=15.3;
const PL=1.7, BAND=12.37, ROOF=14.55, D=.34;
const SOUTH=[-4.79,0,4.79].map(q=>W/2+q), WEST=[-9.18,-4.46,0,4.46,9.18].map(q=>L/2+q);
const PILES=[-7.2,-2.4,2.4,7.2].map(q=>W/2+q), PILEW=[-11.42,-6.82,-2.23,2.23,6.82,11.42].map(q=>L/2+q);
// Light well in the east side.
const WELL=[W-4.6,-23.2,-17.2], LOW=6.2, HEAD=[17.6,-29.8,22.2,-25.4], HT=17.3;
const LAT=37.5665, LON=126.978, KX=88237.38064104556, KZ=110950;

export function place() {
  const [x,z]=P(...AT);
  return {
    id:'daegu-history',near:500,name:'대구근대역사관',english:'Daegu Modern History Museum',gu:'대구 중구',x,z,h:HT,r:22,
    levels3:{base:0},
    // The houses of the region come at run time and give way to this outline.
    ground:47,outline:[[-.4,-L-.4],[W+.4,-L-.4],[W+.4,.4],[-.4,.4]].map(p=>P(...p)),
    clear:[[...P(W/2,-7),17],[...P(W/2,-L+7),17]],
  };
}

// Strokes on the grid of kit(). Straight ones only, so that no loop closes on itself.
const raw={
  대:'71 11 19 79/a1 ab/d0 db/a5 d5',구:'21 a1 a5/07 c7/67 6b',근:'21 a1 a4/06 c6/28 2b bb',역:'21 61/61 66/66 26/26 21/b0 b7/82 b2/84 b4/28 b8 bc',
  사:'41 08/44 79/a1 ab/a5 d5',관:'11 71 74/43 46/16 86/b0 b8/b4 d4/28 2b bb',
};
const latin={D:'11 61 83 88 6a 1a/1a 11',A:'1a 51 9a/27 77',E:'91 11 1a 9a/15 75',G:'81 21 12 19 2a 8a 86 56',U:'11 18 2a 7a 88 81',M:'1a 11 55 91 9a',O:'21 71 82 89 7a 2a 19 12/12 21',
  R:'1a 11 71 82 84 75 15/55 9a',N:'1a 11 9a 91',H:'11 1a/91 9a/15 95',I:'51 5a',S:'81 21 12 14 25 75 86 89 7a 1a',T:'11 91/51 5a',Y:'11 55 91/55 5a'};

export async function build(site) {
  const k=kit(site,[['trim',[179,167,138]],['trim2',[190,179,151]],['dim',[116,104,80]],['deep',[52,48,42]],['bar',[166,160,142],[10,9,8]],['stone',[172,168,156]],
    ['step',[158,155,145]],['tread',[170,167,157]],['letter',[132,138,146],[92,94,96]],['back',[40,43,49]],['plate',[196,190,170],[60,57,48]],['roofing',[122,124,118]],['metal',[96,98,98]]],.6,256);
  const {cell,uv,png,put,detail,face}=k, {x,z}=site, B=0;
  const m=masonry(k,P,B), {at,side,plane,area,wall,ring,block,line}=m;

  // Glazed tile of a cream colour, 3 by 1.56 m: courses of 13 cm with dark joints
  // that run through, pale upright joints, a tone of its own for each tile.
  cell('tile',0,0,252,128,(u,v,x_,y_)=>{
    const i=(x_+236)%240, j=(y_+118)%120, row=floor(j/10), shift=row%2?10:0, col=floor((i+shift)/20)%12, a=hash(col,row), bed=j%10, up=(i+shift)%20===0;
    const tone=mix([177,166,136],[194,184,156],a);
    return pair(bed===9?[108,97,74]:bed===8?[150,137,106]:(up?tone.map(c=>c*.86):tone).map(c=>c*(bed===0?1.05:1)*(.98+.04*hash(i>>2,j))),[5,5,4]);
  });
  // Ashlar of the plinth, 4.8 by 1.7 m in three courses.
  cell('ashlar',0,130,252,94,(u,v,x_,y_)=>{
    const i=(x_+236)%240, j=min(86,max(0,y_-1)), row=floor(j/29), n=[60,80,60][row%3], q=(i+row*37)%240, c=floor(q/n), joint=q%n===0||j%29===28, t=.93+.09*hash(c+row*5,row+2);
    return pair([178,174,161].map(p=>p*(joint?.74:t*(.95+.08*hash(i,j)))),[5,5,5]);
  });
  // Upper windows: three by three panes. n picks the blind and the light.
  const glass=(v,q)=>mix([86,100,112],[34,40,45],min(1,v*1.1+.12*q));
  for(let n=0;n<4;n++)cell('sash'+n,254+n*62,0,60,60,(u,v,i,j)=>{
    const edge=i<3||i>52||j<3||j>52, bar=i===19||i===37||j===18||j===36||j===19||j===37;
    if(edge||bar)return pair(edge?[86,82,72]:[128,126,116],[7,7,7]);
    const blind=[.33,0,.62,0][n], pane=hash(floor(i/19)+n*3,floor(j/18));
    let day=glass(v,pane); if(v<blind)day=mix(day,[150,146,130],.5);
    return pair(day,n===1?mix([214,184,128],[150,122,80],v):[9,11,14]);
  });
  // Round headed windows, 2.08 by 5 m: a fan over four lights over tall panes.
  for(let n=0;n<3;n++)cell('arch'+n,254+n*62,62,60,134,(u,v,i,j)=>{
    const X=(i-27.5)/27.5, h=abs(i-27.5), y=j/130, R=hypot(X,(27-j)/27), a=atan2(27-j,(i-27.5));
    const spoke=j<27&&R>.36&&[PI/4,PI/2,3*PI/4].some(t=>abs(a-t)*R*27<.8), hub=j<27&&abs(R-.36)<.045, rim=j<27?R>.92:h>25.6;
    const across=[27,28,49,50,64,95].includes(j)||j>126, upright=j>28&&j<49&&(i===13||i===41||h<1)||j>50&&h<1.1;
    if(rim||spoke||hub||across||upright)return pair(rim?[96,92,80]:[168,163,146],[8,8,8]);
    let day=glass(y*.9,hash(floor(i/14)+n*5,floor(j/22)));
    if(n===2&&j<12)day=[160,154,132]; // the box of a rolled shutter
    return pair(day,n===1?mix([216,188,134],[156,128,86],y):n===2&&j>12?mix([92,78,54],[54,46,34],y):[9,11,14]);
  });
  // Reliefs. Tones stay close, as in fired clay.
  const clay=(t)=>pair([181,168,139].map(c=>c*t),[5,5,4]);
  cell('leaf',442,62,48,48,(u,v,i,j)=>{ // rays that spread from the foot, in a raised border
    const e=min(i,43-i,j,43-j); if(e<4)return clay(e===3?.7:1.06);
    const a=atan2(41-j,i-21.5), r=hypot(i-21.5,41-j), f=(a/PI*9+.5)%1; return clay(r<5?1.04:f<.28?.66:f<.5?.86:1.05-.004*r);
  });
  cell('urn',442,112,48,56,(u,v,i,j)=>{ // a shell under a round head, above a foot
    const e=min(i,43-i,j,51-j); if(e<5)return clay((i+j)%4<1&&e>0?.72:1.05);
    const X=i-21.5, r=hypot(X,(22-j)), in_=j<22?r<13:abs(X)<13; if(!in_)return clay(.92);
    if(j<22?r>11:abs(X)>11)return clay(1.1); if(j>34)return clay(abs(X)<4+(j-34)*.5?1.04:.72);
    return clay((atan2(34-j,X)/PI*8+.5)%1<.35?.7:1);
  });
  cell('capital',254,198,100,36,(u,v,i,j)=>{ // two fans of leaves side by side
    const e=min(i,95-i,j,31-j); if(e<2)return clay(1.08); if(e<3)return clay(.72);
    const c=i<48?24:72, a=atan2(31-j,i-c), f=(a/PI*8+.5)%1; return clay(f<.3?.7:f<.55?.88:1.04);
  });
  // Small upright teeth, 1.6 m long. Panel between two fins of the parapet.
  cell('teeth',356,198,84,16,(u,v,i,j)=>clay(j<1?.66:i%10<3?.6:i%10===3?1.12:.98));
  cell('panel',356,216,40,24,(u,v,i,j)=>{const e=min(i,35-i,j,19-j);return clay(e<4?1:e===4?((i+j)%3?.6:.9):.95);});
  cell('door',442,168,28,70,(u,v,i,j)=>{
    const h=i<12?i:23-i; if(j<14)return pair(j<2||j>11?[70,66,58]:[78,86,90],j<2||j>11?[6,6,6]:[208,180,126]);
    return pair(h<2||h>10||j>58||j<17?[66,60,52]:mix([52,58,60],[30,33,34],v),h<2||h>10||j>58?[6,6,5]:[188,158,104]);
  });
  // Flat roof: grey coating, a little stained, 6 by 3 m.
  cell('flat',0,226,120,28,(u,v,i,j)=>pair([132,134,128].map(c=>c*(.93+.1*hash(i>>2,j>>2))),[4,4,4]));

  const TILE=['tile',3,1.56,.25,.13,4/248], ASH=['ashlar',4.8,1.7,4.8,1.7,4/248], TL=1.6*80/120;
  // Outline clockwise on the map, each corner bitten by three small steps.
  const e=.177, bite=(u,v,a,b)=>{ // from the side that ends here to the next one: a, b point into the block
    const s=[]; for(let i=3;i>=0;i--){s.push([i,3-i]);if(i)s.push([i,4-i]);} return s.map(([p,q])=>[u+(a[0]*p+b[0]*q)*e,v+(a[1]*p+b[1]*q)*e]);
  };
  const [WU,W0,W1]=WELL;
  const SEo=bite(W,0,[0,-1],[-1,0]), SWo=bite(0,0,[1,0],[0,-1]), NWo=bite(0,-L,[0,1],[1,0]), NEo=[[W,-L]];
  const SOLID=[...SEo,...SWo,...NWo,...NEo], OUT=[...SOLID,[W,W0],[WU,W0],[WU,W1],[W,W1]];
  const nrm=(p,q)=>{const l=hypot(q[0]-p[0],q[1]-p[1]);return [(q[1]-p[1])/l,(p[0]-q[0])/l];}; // outward, for a ring clockwise on the map
  const grow=(o,d)=>o.map((p,i)=>{const n=o.length,a=nrm(o[(i+n-1)%n],p),b=nrm(p,o[(i+1)%n]);return [p[0]+(a[0]+b[0])*d,p[1]+(a[1]+b[1])*d];});
  const S_=(p,q)=>side(...p,...q);
  // A course round an outline: face, upper and lower side.
  const course=(o,d,y,Y,skin,{top='trim2',under='dim',inner=0,skip}={})=>{
    const g=grow(o,d), h=grow(o,inner);
    o.forEach((p,i)=>{
      if(skip?.(i))return; const j=(i+1)%o.length, s=S_(g[i],g[j]);
      if(typeof skin==='string')s.surface(0,s.length,y,Y,0,uv(skin));
      else if(s.length<.5)s.surface(0,s.length,y,Y,0,uv(skin[0],.1,.1+s.length/skin[1],1,0)); else area(s,0,s.length,y,Y,0,skin);
      if(top)plane([at(...h[i],Y),at(...g[i],Y),at(...g[j],Y),at(...h[j],Y)],top);
      if(under)plane([at(...h[i],y),at(...g[i],y),at(...g[j],y),at(...h[j],y)],under,[0,-1,0]);
    });
  };
  const box=(s,l,r,y,Y,d,D_,name)=>k.box(s,l,r,y,Y,d,D_,name);
  const teeth=(s,l,r,y,Y,d)=>{for(let a=l;a<r-.02;a+=TL){const b=min(r,a+TL);put(s,a,b,y,Y,d,'teeth',0,(b-a)/TL);}};
  // Glazing bars: the front and the two long sides.
  const up=(s,c,w,y,Y,d,D_)=>{const f=uv('bar');s.surface(c-w,c+w,y,Y,D_,f);s.end(c-w,y,Y,d,D_,f);s.end(c+w,y,Y,D_,d,f);};
  const across=(s,l,r,y,w,d,D_)=>{const f=uv('bar');s.surface(l,r,y-w,y+w,D_,f);s.cap(l,r,y+w,d,D_,f);s.cap(l,r,y-w,D_,d,f);};
  // Box with a toothed face.
  const comb=(s,l,r,y,Y,d,name='trim')=>{teeth(s,l,r,y,Y,d);const c=uv(name),u=uv('dim');s.cap(l,r,Y,0,d,c);s.cap(l,r,y,d,0,u);s.end(l,y,Y,0,d,c);s.end(r,y,Y,d,0,c);};

  // Upper window: deep brick reveals, toothed apron under a plain sill.
  let turn=0; const LIT=[2,0,1,3,2,1,0,2,3,1,0,2];
  const jambs=(s,a,b,f,h,d,d2)=>{const n=max(1,round((h-f)/1.56)),q=(h-f)/n;for(let i=0;i<n;i++){const t=min(.99,(d2-d)/3);
    s.end(a+.012,f+i*q,f+(i+1)*q,d2,d,uv('tile',0,t));s.end(b-.012,f+i*q,f+(i+1)*q,d,d2,uv('tile',0,t));}};
  const upper=(c,w=2.9,rich=true)=>({c,w,f:9.25,h:12.3,q:.55,floor:'trim',draw:(s,o)=>{
    const {a,b,d}=o; put(s,a,b,o.f,o.h,d,'sash'+LIT[turn++%LIT.length]); jambs(s,a,b,o.f,o.h,d,0);
    detail(()=>{for(const t of [1/3,2/3]){const q=a+(b-a)*t;up(s,q,.035,o.f,o.h,d,d+.07);across(s,a,b,o.f+(o.h-o.f)*t,.035,d,d+.055);}});
    box(s,a-.06,b+.06,9.02,9.25,0,.13,'trim2'); if(rich)comb(s,a-.04,b+.04,8.74,9.02,.08);
  }});
  // Round headed window in three stepped orders.
  let bay=0; const LA=[0,1,2,0,1,2,0];
  const arched=c=>({c,w:2.56,f:1.83,h:7.05,rise:1.28,n:10,q:.15,floor:'trim',draw:s=>{
    const y=5.77, n=10, name='arch'+LA[bay++%LA.length];
    ring(s,c,y,1.26,1.4,0,.07,'trim2',n);
    for(const q of [-1,1]){const [a,b]=[c+q*1.26,c+q*1.4].sort((a,b)=>a-b);box(s,a,b,1.72,y,0,.07,'trim2');}
    for(const [r,R,d,next] of [[1.15,1.28,-.15,-.3],[1.04,1.15,-.3,-.45]]){
      const pt=(i,t,e)=>s.p(c-t*cos(i*PI/n),y+t*sin(i*PI/n),e), f=uv(d<-.2?'trim':'trim2'), g=uv('dim');
      for(let i=0;i<n;i++){face([pt(i,r,d),pt(i,R,d),pt(i+1,R,d),pt(i+1,r,d)],f);face([pt(i,r,next),pt(i,r,d),pt(i+1,r,d),pt(i+1,r,next)],g);}
      s.surface(c-R,c-r,1.83,y,d,f);s.surface(c+r,c+R,1.83,y,d,f);s.end(c-r,1.83,y,d,next,g);s.end(c+r,1.83,y,next,d,g);
      s.cap(c-r,c+r,1.83+(d<-.2?.05:0),next,d,uv('trim'));
    }
    // Glass: the drawing covers 2.08 by 5 m.
    const r=1.04, tex=(X,Y)=>{const u=.5-(X-c)/(2*r),v=1-(Y-1.81)/5;return uv(name,u,u,v,v)[0];}, d=-.45, map=(q)=>face(q.map(([X,Y])=>s.p(X,Y,d)),q.map(p=>tex(...p)));
    map([[c-r,1.81],[c-r,y],[c+r,y],[c+r,1.81]]);
    const a=i=>[c-r*cos(i*PI/10),y+r*sin(i*PI/10)];
    for(const q of [[0,1,2,3],[0,3,4,5],[0,5,6,7],[0,7,8,9]])map(q.map(a)); face([0,9,10].map(i=>s.p(...a(i),d)),[0,9,10].map(i=>tex(...a(i))));
    detail(()=>{up(s,c,.04,1.83,4.86,d,d+.08);for(const Y of [5.75,4.9,4.33,3.12])across(s,c-r,c+r,Y,.035,d,d+.06);for(const q of [-.52,0,.52])up(s,c+q,.025,4.92,5.74,d,d+.05);});
  }});
  const relief=(s,c,y,w,h,name,d=0)=>{const t=.1; comb(s,c-w/2,c+w/2,y,y+h,d+.09); put(s,c-w/2+t,c+w/2-t,y+t,y+h-t,d+.13,name); const q=uv('trim2');
    s.cap(c-w/2+t,c+w/2-t,y+h-t,d+.09,d+.13,q);s.end(c-w/2+t,y+t,y+h-t,d+.09,d+.13,q);s.end(c+w/2-t,y+t,y+h-t,d+.13,d+.09,q);s.cap(c-w/2+t,c+w/2-t,y+t,d+.13,d+.09,uv('dim'));};
  // Pilaster: tile face, rounded returns in two steps, leaf capital, stone foot.
  const pilaster=(s,c)=>{
    const h=.66, [l,r]=[c-h,c+h];
    for(const [o,d] of [[.16,.12],[.08,.23]]){const t=uv(d>.2?'trim2':'trim'),g=uv('dim');for(const q of [-1,1]){const a=q<0?l-o:r+o-.09,b=a+.09;s.surface(a,b,PL,BAND,d,t);s.end(q<0?a:b,PL,BAND,...(q<0?[d-.13,d]:[d,d-.13]),g);}}
    area(s,l,r,2.35,11.45,D,TILE); s.end(l,PL,BAND,.2,D,uv('trim')); s.end(r,PL,BAND,D,.2,uv('trim'));
    box(s,l-.02,r+.02,PL,2.35,.1,D+.02,'trim'); box(s,l-.03,r+.03,11.4,11.5,.1,D+.05,'trim2'); put(s,l,r,11.5,12.05,D+.01,'capital'); box(s,l-.05,r+.05,12.05,12.2,.1,D+.07,'trim2'); s.surface(l,r,12.2,BAND,D,uv('trim'));
  };
  const panelled=(s,c)=>{ // the framed field over a porch
    for(const [a,b,y,Y] of [[c-1.3,c+1.3,8.17,8.25],[c-1.3,c+1.3,6.08,6.16],[c-1.3,c-1.22,6.16,8.17],[c+1.22,c+1.3,6.16,8.17]])box(s,a,b,y,Y,0,.05,'trim2');
    relief(s,c,6.72,.98,1.12,'urn');
  };
  const front=(s,cs,piles)=>{
    wall(s,0,s.length,PL,ROOF,cs.flatMap(([c,door])=>door?[upper(c)]:[arched(c),upper(c)]),TILE,'dim');
    for(const c of piles)pilaster(s,c);
    for(const [c,door] of cs)door?panelled(s,c):relief(s,c,7.5,.84,.84,'leaf');
  };
  const O3=3*e;
  { const s=side(W-O3,0,O3,0); front(s,SOUTH.map((u,i)=>[W-O3-u,i===1]),PILES.map(u=>W-O3-u)); }
  { const s=side(0,-O3,0,-L+O3); front(s,WEST.map((v,i)=>[v-O3,i===2]),PILEW.map(v=>v-O3)); }
  // The back and the east side: plain tile with single windows (estimate).
  const plainWin=(c,w,f,h)=>({c,w,f,h,q:.3,floor:'trim',draw:(s,o)=>{put(s,o.a,o.b,f,h,o.d,'sash'+LIT[turn++%LIT.length]);box(s,o.a-.1,o.b+.1,f-.2,f,0,.1,'trim2');box(s,o.a-.1,o.b+.1,h,h+.22,0,.05,'trim');
    detail(()=>{for(const t of [1/3,2/3]){const q=o.a+(o.b-o.a)*t;up(s,q,.03,f,h,o.d,o.d+.05);}});}});
  const plain=(p,q,cs,y=PL,low=true)=>{const s=S_(p,q);wall(s,0,s.length,y,ROOF,cs.flatMap(c=>[...(low?[plainWin(c,1.6,3,6)]:[]),plainWin(c,1.6,9.4,12)]),TILE,'dim');};
  plain([O3,-L],[W,-L],[3.2,8,12.8]);
  { const s=side(W,-L,W,W0); wall(s,0,s.length,PL,ROOF,[plainWin(4.2,1.6,9.4,12)],TILE,'dim'); }
  plain([W,W0],[WU,W0],[],LOW,false); plain([WU,W0],[WU,W1],[1.6,4.4],LOW,false); plain([WU,W1],[W,W1],[],LOW,false);
  { const s=side(W,W1,W,-O3); wall(s,0,s.length,PL,ROOF,[2.8,7.6,12.4].flatMap(c=>[plainWin(c,1.6,3,6),plainWin(c,1.6,9.4,12)]),TILE,'dim'); }
  { const s=side(W,W0,W,W1); area(s,0,s.length,PL,LOW,0,TILE); box(s,0,s.length,LOW,LOW+.25,-.25,.06,'trim'); plane([at(WU,W0,LOW),at(W,W0,LOW),at(W,W1,LOW),at(WU,W1,LOW)],'flat'); }
  // The small steps of the corners.
  for(const o of [SEo,SWo,NWo])for(let i=0;i+1<o.length;i++){const s=S_(o[i],o[i+1]),c=uv(i%2?'trim2':'trim');s.surface(0,s.length,PL,ROOF,0,c);}

  // Courses: plinth, band with teeth, mouldings on the corner shafts.
  course(SOLID,.07,-3,PL,ASH,{under:null,top:'stone'}); course(SOLID,.1,PL-.02,PL+.1,'trim',{});
  course(OUT,.07,BAND,BAND+.24,['teeth',TL,.24],{top:null}); course(OUT,.12,BAND+.24,BAND+.32,'trim2'); course(OUT,.06,BAND+.32,BAND+.6,'trim',{under:null,top:null}); course(OUT,.11,BAND+.6,BAND+.7,'trim2');
  // Parapet: a sloping underside, a face with sunk panels, fins that stand above it.
  const OV=.36, a0=grow(OUT,.04), a1=grow(OUT,OV), a2=grow(OUT,OV-.28), a3=grow(OUT,-.35), Y0=14.45, Y1=14.74, Y2=15.22;
  course(OUT,.05,Y0-.12,Y0,'trim2',{top:null});
  OUT.forEach((p,i)=>{
    const j=(i+1)%OUT.length, s=S_(a1[i],a1[j]), len=s.length, out=nrm(p,OUT[j]);
    plane([at(...a0[i],Y0),at(...a1[i],Y1),at(...a1[j],Y1),at(...a0[j],Y0)],'trim',m.dir(out[0],out[1],-1));
    plane([at(...a1[i],Y2),at(...a2[i],H),at(...a2[j],H),at(...a1[j],Y2)],'trim2'); plane([at(...a2[i],H),at(...a3[i],H),at(...a3[j],H),at(...a2[j],H)],'trim');
    if(hypot(a3[j][0]-a3[i][0],a3[j][1]-a3[i][1])>.03)plane([at(...a3[i],ROOF),at(...a3[i],H),at(...a3[j],H),at(...a3[j],ROOF)],'trim',m.dir(-out[0],-out[1]));
    if(len<.7){s.surface(0,len,Y1,Y2,0,uv(i%2?'trim2':'trim'));return;}
    const n=max(1,round(len/.86)), q=len/n;
    for(let t=0;t<n;t++)put(s,t*q,(t+1)*q,Y1,Y2,0,'panel');
    for(let t=0;t<=n;t++){const c=t*q, l=max(0,c-.065), r=min(len,c+.065), f=uv('trim2'), g=uv('dim'); const lo=Y1-.06, hi=H+.1;
      s.surface(l,r,lo,hi,.1,f);s.cap(l,r,hi,-.3,.1,f);s.cap(l,r,lo,.1,-.1,g);s.end(l,lo,hi,-.02,.1,g);s.end(r,lo,hi,.1,-.02,g);
      detail(()=>{s.end(l,H-.02,hi,-.3,-.02,g);s.end(r,H-.02,hi,-.02,-.3,g);});}
  });
  // Roof in strips round the light well, a stair head and a few vents.
  const sheet=(u,v,U,V)=>{for(let a=u;a<U-.02;a+=6)for(let b=v;b<V-.02;b+=3){const A=min(U,a+6),C=min(V,b+3),t=(p,q)=>uv('flat',p,p,q,q)[0],f=(A-a)/6,g=(C-b)/3;plane([at(a,b,ROOF),at(a,C,ROOF),at(A,C,ROOF),at(A,b,ROOF)],[t(0,0),t(0,g),t(f,g),t(f,0)]);}};
  sheet(.3,-L+.3,W-.3,W0-.3); sheet(.3,W0-.3,WU-.3,W1+.3); sheet(.3,W1+.3,W-.3,-.3);
  {
    const [u,v,U,V]=HEAD, c=[[U,V],[u,V],[u,v],[U,v]];
    c.forEach((p,i)=>{const s=S_(p,c[(i+1)%4]),holes=i===1?[{c:s.length/2,w:1,f:ROOF+.12,h:ROOF+2.2,q:.12,floor:'dim',draw:(t,o)=>put(t,o.a,o.b,o.f,o.h,o.d,'door',0,1,.2,1)}]:[];wall(s,0,s.length,ROOF,HT-.2,holes,TILE,'dim');});
    block(u-.15,v-.15,U+.15,V+.15,HT-.2,HT,'trim',{top:'roofing',under:'dim'});
    detail(()=>{for(const [a,b] of [[6,-9],[12,-21]]){block(a-.3,b-.3,a+.3,b+.3,ROOF,ROOF+.55,'metal');block(a-.4,b-.4,a+.4,b+.4,ROOF+.55,ROOF+.65,'trim',{under:'dim'});}});
  }

  // Porches. q(a,d) maps metres to the right of the axis and out from the wall.
  const porch=(q,floors)=>{
    const h=2, R=1, t=.12, pt=[[h,0],[h,R-2*t],[h-t,R-2*t],[h-t,R-t],[h-2*t,R-t],[h-2*t,R],[-h+2*t,R],[-h+2*t,R-t],[-h+t,R-t],[-h+t,R-2*t],[-h,R-2*t],[-h,0]].map(p=>q(...p));
    const run=(o,fn)=>{for(let i=0;i+1<o.length;i++)fn(S_(o[i],o[i+1]),i);}, FL=.55, TOP=3.72;
    run(pt,(s,i)=>{
      if(i===5){const c=s.length/2;
        for(const [y,Y,skin] of [[-3,1.4,ASH],[1.4,5.25,TILE]])wall(s,0,s.length,y,Y,[{c,w:2.1,f:y<0?FL:1.4,h:y<0?1.4:TOP,q:.12,floor:y<0?'tread':null,draw:()=>{}}],skin,y<0?'stone':'trim');
        for(const [w,d,D2] of [[1.05,-.12,-.26],[.92,-.26,-.75]]){const w2=w-.13,f=uv('trim2'),g=uv('trim'); for(const b of [-1,1]){const [l,r]=[c+b*w,c+b*w2].sort((x,y)=>x-y);s.surface(l,r,FL,TOP,d,f);s.end(c+b*w2,FL,TOP,...(b<0?[d,D2]:[D2,d]),g);} s.surface(c-w2,c+w2,TOP-.13*(w<1?2:1),TOP,d,f); s.cap(c-w2,c+w2,TOP-.13*(w<1?2:1),d,D2,uv('dim'));}
        s.surface(c-.79,c+.79,FL,TOP-.26,-.75,uv('door')); s.cap(c-1.05,c+1.05,FL,-.75,-.12,uv('tread'));
        detail(()=>{for(const x_ of [-.03,0])box(s,c+x_,c+x_+.03,FL,2.95,-.75,-.71,'metal');for(const b of [-.1,.1])box(s,c+b-.015,c+b+.015,1.4,1.9,-.71,-.66,'letter');});
        comb(s,c-1.2,c+1.2,TOP,TOP+.27,.09); relief(s,c,4.22,.8,.74,'leaf');
      } else if(s.length>.5){area(s,0,s.length,-3,1.4,0,ASH);area(s,0,s.length,1.4,5.25,0,TILE);}
      else{s.surface(0,s.length,-3,1.4,0,uv('stone'));s.surface(0,s.length,1.4,5.25,0,uv(i%2?'trim2':'trim'));}
    });
    // Cornice with teeth, plain slab above.
    const slab=(o,y,Y,toothed)=>{const c=[[h+o,0],[h+o,R+o],[-h-o,R+o],[-h-o,0]].map(p=>q(...p));run(c,s=>toothed?teeth(s,0,s.length,y,Y,0):s.surface(0,s.length,y,Y,0,uv('trim2')));plane(c.map(p=>at(...p,Y)),'trim');plane(c.map(p=>at(...p,y)),'dim',[0,-1,0]);};
    slab(.1,5.12,5.25); slab(.2,5.25,5.58,true); slab(.26,5.58,5.7);
    // Steps of granite.
    for(let i=0;i<floors;i++){const w=1.3+(i>0?.35*i:0), o=R+.34*(i+1), y=FL-.17*(i+1), c=[[w,R-.02],[w,o],[-w,o],[-w,R-.02]].map(p=>q(...p));run(c,s=>s.surface(0,s.length,i===floors-1?-3:y-.2,y,0,uv('step')));plane(c.map(p=>at(...p,y)),'tread');}
  };
  porch((a,d)=>[W/2+a,d],3); porch((a,d)=>[-d,-L/2+a],5);

  // Name over the south front: metal letters on a pale rail.
  {
    const s=side(W-O3,0,O3,0), mid=W-O3-12.23; box(s,mid-6.5,mid+6.5,13,13.32,.02,.2,'plate');
    const text='대구근대역사관'; line(s,text,mid,1.82,.1,14.52,'back',.12,raw,1.25); line(s,text,mid,1.82,.1,14.52,'back',.2,raw,1.05); line(s,text,mid,1.82,.1,14.52,'letter',.215,raw,.72);
    detail(()=>line(s,'DAEGU MODERN HISTORY MUSEUM',mid,.47,.02,13.28,'back',.212,latin,1));
  }
  const asset=await pack(k,png), local=r=>r.map(p=>P(...p)).map(([a,b])=>[fix(a-x),fix(b-z)]);
  const rect=(u,v,U,V)=>[[U,V],[u,V],[u,v],[U,v]], body=(u,v,U,V,h,low=-4)=>({pts:local(rect(u,v,U,V)),low,h});
  const coll=[body(0,-L,W,W0,H),body(0,W0,WU,W1,H),body(0,W1,W,0,H),body(WU,W0,W,W1,LOW),body(...HEAD,HT),
    body(W/2-2,0,W/2-1.05,1,5.7),body(W/2+1.05,0,W/2+2,1,5.7),body(W/2-1.05,0,W/2+1.05,.26,5.7),body(W/2-2,0,W/2+2,1.2,5.7,3.7),body(W/2-1.05,0,W/2+1.05,1,.55),
    body(-1,-L/2-2,0,-L/2-1.05,5.7),body(-1,-L/2+1.05,0,-L/2+2,5.7),body(-.26,-L/2-1.05,0,-L/2+1.05,5.7),body(-1.2,-L/2-2,0,-L/2+2,5.7,3.7),body(-1,-L/2-1.05,0,-L/2+1.05,.55),
    ...[0,1,2].map(i=>body(W/2-1.3-.35*i,1,W/2+1.3+.35*i,1+.34*(i+1),.55-.17*(i+1))),
    ...[0,1,2,3,4].map(i=>body(-1-.34*(i+1),-L/2-1.3-.35*i,-1,-L/2+1.3+.35*i,.55-.17*(i+1)))];
  const pale=0xa89d80, far=[farBlock(local(rect(0,-L,W,W0)),H,pale),farBlock(local(rect(0,W1,W,0)),H,pale),farBlock(local(rect(0,W0,WU,W1)),H,pale),farBlock(local(rect(...HEAD)),HT,pale,H-1)];
  return {asset,coll,far};
}
