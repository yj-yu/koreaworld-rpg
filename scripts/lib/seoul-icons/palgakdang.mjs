// Palgakdang, the octagonal hall of Seoul Children's Grand Park, 1973, reopened
// in 2023 after two years of works.
// Sources: OpenStreetMap way 629022482 (octagon of about 29 m across the eaves and
// the terrace on the west side), two aerial photographs of 1973 and 2021 (one
// great tiled roof with a pale finial, two galleries with red rails that step
// back upwards, dark glass between them, a stair on the south side) and published
// notes: 2,304 m2, one floor below and four above ground, cafe with windows all
// round, gallery round the fourth floor, stair to the outside of the second floor.
// Heights were measured in the photographs, to about 1 m.
// Estimates, as no photograph at eye level could be opened: the painted patterns
// and the red columns (after the main gate of the park, built with it), the
// windows, the doors, the name board, the terrace edge and the lit rooms.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,cos,sin,abs,hypot,round,PI,ceil}=Math;
// a runs to the east, b to the south, both turned by 14 degrees with the building.
const AT=[9222.2,1842.9], U=[.9712,-.2384], V=[.2384,.9712], GROUND=32.2;
const turn=([a,b])=>[U[0]*a+V[0]*b,U[1]*a+V[1]*b];
// Octagon of corner radius r, clockwise. Facet i looks to 45(i+1) degrees: 1 south, 3 west, 5 north, 7 east.
const oct=r=>Array.from({length:8},(_,i)=>{const t=(22.5+45*i)*PI/180;return [r*cos(t),r*sin(t)];});
const rect=(a,b,A,B)=>[[A,b],[A,B],[a,B],[a,b]];   // sides east, south, west, north
const FLOOR=.6, DECK=[4.4,11.7], GAL=[13.1,12.2], WALL=[11.7,11.1,9.9], EAVE=17.3, R=14.7, CROWN=22.4, TOP=26.6;
const TERRACE=rect(-24.1,-7.6,-4.8,20.8), STAIR=[-4.6,-1];

export function place(heightAt) {
  const [x,z]=AT, base=fix(GROUND-heightAt(x,z));
  return {
    id:'palgakdang',near:700,name:'어린이대공원 팔각당',english:'Palgakdang Octagonal Hall',gu:'광진구',x,z,h:fix(base+TOP),r:28,
    levels3:{base},
    tile:'18_3',
    parcels:[{index:32,was:7.8,h:9,tint:[92,94,98],at:[9219.38,1840.42],
      key:'254c416bd1bd26fe66d1efa5a4360576b6a1fd8557e3099fa45184d627d0a151',
      pts:oct(8).map(turn).map(([a,b])=>[fix(a+x),fix(b+z)]).reverse()}],
    pins:[{x,z,h:26,name:'어린이대공원 팔각당',english:'Palgakdang Octagonal Hall'}],
  };
}

const glyphs={팔:'11 71/21 25/61 65/05 75/a0 a6/a3 d3/28 a8 aa 2a 2c ac',각:'11 71 74 26/a0 a6/a3 d3/28 a8 ac',당:'61 11 15 65/a0 a6/a3 d3/57 87 99 8b 5b 49 57'};

export async function build(site) {
  const k=kit(site,[['red',[112,48,42]],['redlit',[134,60,50]],['stone',[160,157,149]],['step',[172,168,159]],['green',[62,96,84]],['tile',[84,87,90]],['iron',[58,56,54]],['finial',[186,186,180]],['gold',[190,176,136],[150,130,90]]],.72,512);
  const {cell,uv,png,strip,face,put,detail}=k, {x,z}=site, B=site.levels3.base;
  const W=p=>{const [a,b]=turn(p);return [a+x,b+z];}, P=(p,y)=>{const [a,b]=W(p);return [a,B+y,b];};
  const noise=(a,b,q)=>{const i=floor(a),j=floor(b),f=a-i,g=b-j,h=(m,n)=>hash(m+q*13,n+q*7);
    const s=f*f*(3-2*f),t=g*g*(3-2*g);return (h(i,j)*(1-s)+h(i+1,j)*s)*(1-t)+(h(i,j+1)*(1-s)+h(i+1,j+1)*s)*t;};

  // Roof tiles, 11.4 m along the eaves by 15.4 m up the slope: ribs every 38 cm.
  cell('roof',0,0,244,200,(u,v,i,j)=>{
    const rib=[1.12,1.04,.92,.8,.78,.83,.93,1.05][i%8], lap=j%5===4?.88:1, patch=.9+.1*noise(i/30,j/22,3)+.08*hash(i>>3,floor(j/5));
    return pair([98,101,105].map(q=>q*rib*lap*patch),[4,4,5]);
  });
  // Painted rafters under the eaves, the same width, 4.9 m deep. The wall is above.
  cell('rafter',248,0,244,64,(u,v,i,j)=>{
    const r=i%10, on=r<5;
    if(j>49)return pair(on?(j>55?[176,172,150]:[126,58,46]):[44,68,60],[8,9,8]);
    return pair(on?[78,106,92].map(q=>q*(r===0?.75:r===2?1.12:1)):[112,78,62].map(q=>q*(.86+.06*hash(floor(i/10),2))),on?[12,16,13]:[13,9,7]);
  });
  // Edge of the roof: round tile ends over a pale and a green board, 11.4 by .55 m.
  cell('edge',248,68,244,20,(u,v,i,j)=>{const r=i%8;return pair(j<8?(hypot(r-3,j-4)<3.2?[118,120,122]:[56,58,60]):j<11?[186,180,160]:[66,102,88],[5,6,6]);});
  // Beam with painted ends and brackets, 3.8 by 1.5 m.
  cell('beam',248,92,124,52,(u,v,i,j)=>{
    const e=min(i,119-i);
    if(j<16){const r=i%20;return pair(r>4&&r<15&&abs(r-9.5)<2+j*.28?[72,112,96]:r>3&&r<16&&j>12?[134,64,50]:[178,166,128],[11,11,9]);}
    if(j<19||j>44)return pair([50,74,66],[7,9,8]);
    if(e<22){const w=(e+abs(j-32))%11;return pair(w<3?[138,62,50]:w<5?[190,186,164]:w<8?[80,118,130]:[70,110,92],[11,11,10]);}
    return pair([64,100,86].map(q=>q*(j%25===0?.8:.96+.05*hash(i>>2,j))),[8,11,10]);
  });
  // Board of a gallery, 3.8 by .85 m, after the main gate: cloud panels on red.
  cell('fascia',376,92,116,40,(u,v,i,j)=>{
    const c=i%28, inP=c>5&&c<23&&j>9&&j<27, d=hypot((c-14)/8,(j-18)/7);
    if(j<4||j>31)return pair([92,42,38],[8,5,4]);
    return pair(inP?(d<.42?[180,104,82]:d<.8?[182,180,164]:[88,130,134]):[122,52,44],inP?[13,14,13]:[9,5,4]);
  });
  // Rail, 1.9 by 1.05 m: red frame, boards with a cut-out cloud.
  cell('rail',376,136,116,64,(u,v,i,j)=>{
    const c=i%37;
    if(j<7||c<3||(j>19&&j<24))return pair(j<2?[150,72,60]:[124,54,46],[8,4,4]);
    if(j<20)return pair([30,30,30],[4,4,4]);
    return pair(j>29&&j<48&&hypot((c-20)/10,(j-38)/7.5)<1&&!(c>18&&c<22)?[34,32,32]:[112,48,42].map(q=>q*(.95+.06*hash(c>>2,j>>2))),[7,4,4]);
  });
  // Windows between two columns: 3 by 3.4 m, sill and lattice head. Four rooms.
  for(let n=0;n<4;n++)cell('win'+n,n*92,204,90,100,(u,v,i,j)=>{
    const q=i%21, frame=q<2||i>83||j<3||j>92||j===22||j===23||j===74||j===75;
    if(frame)return pair([72,92,82],[7,9,8]);
    if(j>75)return pair(q<5||q>17||j<79||j>89?[68,98,86]:[86,118,104],[8,11,10]);
    if(j<22&&(q%5===4||j%6===4))return pair([84,110,98],n===1?[70,56,34]:[8,10,9]);
    const blind=hash(floor(i/21),n+6)>.72&&j<44;
    const day=mix(mix([92,108,116],[42,52,58],v),[158,156,144],blind?.5:0);
    return pair(day,n===1?mix([204,180,134],[112,90,60],v):n===3&&i>42?mix([150,132,100],[70,58,40],v):[8,10,13]);
  });
  // Doors of the ground floor.
  cell('door',368,204,90,100,(u,v,i,j)=>{
    if(i<2||i>83||j<3||j===25||j===26||(i>20&&i<23)||(i>41&&i<44)||(i>62&&i<65))return pair([60,58,54],[9,8,7]);
    if(j>40&&j<62&&(i===38||i===47))return pair([176,174,166],[30,28,22]);
    return pair(mix([84,96,100],[46,52,54],v),mix([206,182,138],[120,98,66],v));
  });
  // Plaster panel with a dark line, as beside the main gate.
  cell('panel',0,308,60,72,(u,v,i,j)=>{const e=min(i,55-i,j,67-j);return pair(e===7?[96,90,78]:[198,188,160].map(q=>q*(.95+.04*noise(i/9,j/9,7))),[6,6,5]);});
  cell('granite',64,308,124,72,(u,v,i,j)=>{   // 4 by 2.3 m
    const row=floor(j/17), o=(i+(row%2)*20)%40;
    return pair([166,162,153].map(q=>q*(o===0||j%17===0?.74:.88+.14*hash(floor((i+(row%2)*20)/40),row)+.04*hash(i,j))),[5,5,5]);
  });
  cell('pave',192,308,116,116,(u,v,i,j)=>{   // 5 by 5 m
    const a=floor(i/14), b=floor(j/14);
    return pair((a%4===3||b%4===3?[151,142,131]:[162,157,147]).map(q=>q*(i%14===0||j%14===0?.86:.93+.1*hash(a,b))),[6,6,5]);
  });
  cell('ceil',312,308,60,60,(u,v,i,j)=>pair((i%14<2||j%14<2?[70,102,88]:[176,166,138]).map(q=>q*.9),[24,21,15]));

  // ------------------------------------------------------------- tools
  const F=(pts,name,dir,m)=>{
    m??=uv(name);
    const [a,b,c]=pts, p=b.map((v,i)=>v-a[i]), q=c.map((v,i)=>v-a[i]);
    const n=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
    if(hypot(...n)<1e-4)return;
    const flip=n[0]*dir[0]+n[1]*dir[1]+n[2]*dir[2]<0;
    m=m.slice(0,pts.length); face(flip?[...pts].reverse():pts,flip?m.reverse():m);
  };
  const UP=[0,1,0], DOWN=[0,-1,0];
  const spot=(name,a,b)=>{const [p,,q]=uv(name);return [p[0]+(q[0]-p[0])*a,p[1]+(q[1]-p[1])*b];};
  const sides=pts=>pts.map((p,i)=>strip(W(p),W(pts[(i+1)%pts.length])));
  const tile=(s,l,r,y,Y,d,name,w,h)=>{let q=0;for(let a=l;a<r-.02;a+=w,q++)for(let b=y;b<Y-.02;b+=h){const c=min(r,a+w),e=min(Y,b+h);
    put(s,a,c,B+b,B+e,d,typeof name==='function'?name(q):name,0,(c-a)/w,0,(e-b)/h);}};
  const clip=(poly,axis,v,keep)=>{const out=[];poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],a=(p[axis]-v)*keep,b=(q[axis]-v)*keep;
    if(a>=0)out.push(p);if(a*b<0){const t=a/(a-b);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}});return out;};
  // Convex flat surface, drawn in squares of w metres.
  const flat=(T,y,name,w,dir=UP)=>{
    const lo=[0,1].map(i=>floor(min(...T.map(p=>p[i]))/w)), hi=[0,1].map(i=>ceil(max(...T.map(p=>p[i]))/w));
    for(let i=lo[0];i<hi[0];i++)for(let j=lo[1];j<hi[1];j++){
      const q=clip(clip(clip(clip(T,0,i*w,1),0,(i+1)*w,-1),1,j*w,1),1,(j+1)*w,-1).filter((p,n,all)=>{const r=all[(n+1)%all.length];return hypot(p[0]-r[0],p[1]-r[1])>.02;});
      const g=S=>F(S.map(p=>P(p,y)),0,dir,S.map(p=>spot(name,p[0]/w-i,1-(p[1]/w-j))));
      if(q.length===4)g(q);else for(let n=1;n<q.length-1;n++)g([q[0],q[n],q[n+1]]);
    }
  };
  // Ring between two octagons, seen from above or from below.
  const ringOf=(r,q,y,name,dir)=>{const a=oct(r),b=oct(q);for(let i=0;i<8;i++){const j=(i+1)%8;F([P(a[i],y),P(a[j],y),P(b[j],y),P(b[i],y)],name,dir);}};
  const post=([a,b],r,y,Y,name,n=8)=>{for(let i=0;i<n;i++){const c=[i,i+1].map(q=>[a+r*cos(q*2*PI/n+PI/n),b+r*sin(q*2*PI/n+PI/n)]);
    const m=turn([c[0][0]+c[1][0]-2*a,c[0][1]+c[1][1]-2*b]);F([P(c[0],y),P(c[0],Y),P(c[1],Y),P(c[1],y)],name,[m[0],0,m[1]]);}};
  // Positions of the columns on an octagon: corners and two between them.
  const columns=(r,n=3)=>oct(r).flatMap((p,i,all)=>{const q=all[(i+1)%8];return Array.from({length:n},(_,j)=>[p[0]+(q[0]-p[0])*j/n,p[1]+(q[1]-p[1])*j/n]);});

  // ------------------------------------------------------------- foot and terrace
  {
    const PL=oct(13.4);
    sides(PL).forEach((s,i)=>{tile(s,0,s.length,-4,FLOOR-.14,0,'granite',4,2.3);s.extrusion(-.04,s.length+.04,B+FLOOR-.14,B+FLOOR,-.1,.08,uv('step'));});
    flat(PL,FLOOR,'pave',5);
    sides(TERRACE).forEach((s,i)=>{
      tile(s,0,s.length,-4,FLOOR-.14,0,'granite',4,2.3); s.extrusion(-.04,s.length+.04,B+FLOOR-.14,B+FLOOR,-.1,.08,uv('step'));
      if(i===0)return;
      // Low stone rail on the three open sides, with a gap for the west steps.
      const gaps=i===2?[[0,9],[14,s.length]]:[[0,s.length]];
      for(const [l,r] of gaps){
        s.extrusion(l,r,B+FLOOR+.78,B+FLOOR+.92,-.3,-.02,uv('step')); s.extrusion(l,r,B+FLOOR,B+FLOOR+.16,-.28,-.04,uv('stone'));
        const n=round((r-l)/2.4); for(let q=0;q<=n;q++){const c=l+.16+(r-l-.32)*q/n;s.extrusion(c-.15,c+.15,B+FLOOR,B+FLOOR+1.08,-.32,0,uv('step'));}
        detail(()=>{const m=round((r-l)/.6);for(let q=1;q<m;q++){const c=l+(r-l)*q/m;s.surface(c-.06,c+.06,B+FLOOR+.16,B+FLOOR+.78,-.1,uv('stone'));}});
      }
    });
    // The part of the terrace outside the round foot.
    const c=oct(13.4);
    for(const piece of [[[-24.1,-7.6],[-24.1,20.8],[c[3][0],20.8],[c[3][0],-7.6]],[[c[3][0],c[2][1]],[c[3][0],20.8],[-4.8,20.8],[-4.8,c[2][1]]],[c[2],[c[3][0],c[3][1]],[c[3][0],c[2][1]]]])flat(piece,FLOOR-.012,'pave',5);
    // Steps: north entrance and the west side of the terrace, treads of .32 m.
    const flight=(s,l,r,d,n)=>{for(let q=1;q<=n;q++){const y=FLOOR-q*.15,e=d+q*.32;
      s.surface(l,r,B+(q===n?-3:y-.15),B+y,e,uv('stone')); s.cap(l,r,B+y,e-.32,e,uv('step'));
      s.end(l,B-3,B+y,e-.32,e,uv('stone')); s.end(r,B-3,B+y,e,e-.32,uv('stone'));}};
    flight(sides(PL)[5],2.6,sides(PL)[5].length-2.6,0,4); flight(sides(PL)[7],3,sides(PL)[7].length-3,0,4); flight(sides(TERRACE)[2],9.1,13.9,0,10);
  }

  // ------------------------------------------------------------- walls
  const FL=[[WALL[0],FLOOR,DECK[0]-.5,0],[WALL[1],DECK[0]+.02,DECK[1]-.6,1],[WALL[2],DECK[1]+.02,EAVE-1.9,2]];
  for(const [r,y,Y,n] of FL){
    sides(oct(r)).forEach((s,i)=>{
      const l=s.length, w=l/3, levels=n===1?[[y,(y+Y)/2-.25],[(y+Y)/2+.25,Y]]:[[y,Y]];
      for(let j=0;j<3;j++)levels.forEach(([a,b],q)=>{
        const door=n===0&&j===1&&[1,3,5,7].includes(i)||n===1&&!q&&j===2&&i===1||n===2&&j===1&&i%4===1;
        put(s,j*w,(j+1)*w,B+a,B+b,0,door?'door':'win'+floor(hash(i*3+j+n*31,q*5+n)*4),.0,1);
      });
      if(n===1)s.extrusion(0,l,B+(y+Y)/2-.25,B+(y+Y)/2+.25,-.02,.1,uv('green'));
      // Stone sill under the windows of the ground floor.
      if(n===0)for(const [a,b] of i%2?[[0,w],[2*w,l]]:[[0,l]])s.extrusion(a,b,B+y,B+y+.3,0,.12,uv('stone'));
      // Painted beam that carries the deck or the eaves.
      const top=n===2?EAVE-.42:Y+.1, h=n===2?1.5:.75;
      for(let j=0;j<3;j++)put(s,j*w-(j?0:.052),(j+1)*w+(j<2?0:.052),B+top-h,B+top,.12,'beam',0,1,0,n===2?1:.62);
      s.cap(0,l,B+top-h,.12,-.02,uv('green'));
    });
    for(const p of columns(r+.03))post(p,n===0?.27:.23,y,n===2?EAVE-1.5:Y,'red');
    if(n===0)for(const p of columns(r+.03))post(p,.38,y,y+.22,'step');
  }

  // ------------------------------------------------------------- galleries
  const stairway=(s,i,l)=>i===1?[l/2-STAIR[1],l/2-STAIR[0]]:null; // facet 1 runs to the west
  DECK.forEach((y,n)=>{
    const r=GAL[n], inner=WALL[n+1], ring=oct(r);
    ringOf(r,inner-.2,y,'stone',UP); ringOf(r,WALL[n]-.2,y-.85,'ceil',DOWN);
    sides(ring).forEach((s,i)=>{
      const l=s.length, gap=n===0?stairway(s,i,l):null;
      tile(s,0,l,y-.85,y,0,'fascia',l/3,.85);
      for(const [a,b] of gap?[[0,gap[0]],[gap[1],l]]:[[0,l]]){
        const m=max(1,round((b-a)/1.9)), w=(b-a)/m;
        for(let q=0;q<m;q++){const c=a+q*w;put(s,c,c+w,B+y,B+y+1.05,-.12,'rail');}
        const back=strip(s.p(b,0,-.16).filter((_,q)=>q!==1),s.p(a,0,-.16).filter((_,q)=>q!==1));
        for(let q=0;q<m;q++)put(back,q*w,(q+1)*w,B+y,B+y+1.05,0,'rail');
        s.extrusion(a,b,B+y+1.05,B+y+1.17,-.24,-.02,uv('redlit'));
        detail(()=>{for(let q=0;q<=m;q++){const c=min(b-.06,max(a+.06,a+q*w));s.extrusion(c-.06,c+.06,B+y-.1,B+y+1.24,-.1,.05,uv('red'));}});
      }
    });
    // Slim corner columns under the outer edge.
    for(const p of oct(r-.35))post(p,n?.2:.24,n?y:FLOOR,n?EAVE-.75:y-.85,'red');
    if(n===0)for(const p of oct(GAL[1]-.3))post(p,.17,y,DECK[1]-.85,'red',6);
  });

  // Stair on the south side, up to the outer gallery of the second floor.
  {
    const [a,A]=STAIR, b0=GAL[0]*cos(PI/8), rise=DECK[0]-FLOOR+.6, n=25, h=rise/n, t=.31, box=(l,m,r,q)=>sides(rect(l,m,r,q));
    for(let i=0;i<n;i++){const y=DECK[0]-i*h, b=b0+i*t;
      F([P([a+.25,b],y),P([A-.25,b],y),P([A-.25,b+t],y),P([a+.25,b+t],y)],'step',UP);
      F([P([a+.25,b+t],y),P([A-.25,b+t],y),P([A-.25,b+t],y-h),P([a+.25,b+t],y-h)],'stone',[V[0],0,V[1]]);}
    const end=b0+n*t;
    // Solid cheeks with a coping that follows the slope.
    for(const [l,r] of [[a,a+.25],[A-.25,A]]){
      for(const [c,q] of [[l,-1],[r,1]])for(let i=0;i<4;i++){const m=[i,i+1].map(v=>b0+(end-b0)*v/4), up=m.map(v=>DECK[0]+1.05-(v-b0)/(end-b0)*rise);
        F([P([c,m[0]],-3),P([c,m[0]],up[0]),P([c,m[1]],up[1]),P([c,m[1]],-3)],0,[U[0]*q,0,U[1]*q],[[0,1],[0,0],[1,0],[1,1]].map(([e,f],w)=>spot('panel',.32+.3*e,.4+.3*f)));}
      F([P([l-.05,b0],DECK[0]+1.05),P([r+.05,b0],DECK[0]+1.05),P([r+.05,end],DECK[0]+1.05-rise),P([l-.05,end],DECK[0]+1.05-rise)],'step',UP);
      for(const c of [l-.05,r+.05]){const q=c<l?-1:1;F([P([c,b0],DECK[0]+.93),P([c,b0],DECK[0]+1.05),P([c,end],DECK[0]+1.05-rise),P([c,end],DECK[0]+.93-rise)],'step',[U[0]*q,0,U[1]*q]);}
      const e=box(l,end-.3,r,end+.1); for(const s of e)s.surface(0,s.length,B-3,B+1.25,0,uv('step')); F(rect(l,end-.3,r,end+.1).map(p=>P(p,1.25)),'step',UP);
    }
  }

  // ------------------------------------------------------------- roof
  {
    const rows=7, cols=4, half=R*sin(PI/8), ap=R*cos(PI/8), r1=.75/R;
    // f from 0 at the eaves to 1 at the crown, g across a facet from -1 to 1.
    const surf=(i,f,g,drop=0)=>{
      const m=(45*(i+1))*PI/180, s=1-(1-r1)*f, flare=(1-f)**3, out=ap*s+.3*g**4*flare, side=half*s*g*(1+.035*flare*g*g);
      const y=EAVE+(CROWN-EAVE)*(.52*f+.48*f*f)+.75*abs(g)**3*flare;
      return P([cos(m)*out-sin(m)*side,sin(m)*out+cos(m)*side],y-drop);
    };
    const tex=(name,f,g)=>spot(name,.5+.5*g*(1-(1-r1)*f)*.98,1-f);
    for(let i=0;i<8;i++){
      const m=(45*(i+1))*PI/180, out=turn([cos(m),sin(m)]);
      for(let a=0;a<rows;a++)for(let c=0;c<cols;c++){
        const f=[a/rows,(a+1)/rows], g=[-1+2*c/cols,-1+2*(c+1)/cols], q=[[f[0],g[0]],[f[1],g[0]],[f[1],g[1]],[f[0],g[1]]];
        F(q.map(([u,v])=>surf(i,u,v)),0,[out[0],2,out[1]],q.map(([u,v])=>tex('roof',u,v)));
      }
      for(let c=0;c<cols*2;c++){
        const g=[-1+c/cols,-1+(c+1)/cols];
        F([surf(i,0,g[0],.5),surf(i,0,g[0],-.04),surf(i,0,g[1],-.04),surf(i,0,g[1],.5)],0,[out[0],0,out[1]],[[g[0],1],[g[0],0],[g[1],0],[g[1],1]].map(([u,v])=>spot('edge',.5+u*.49,v)));
      }
      // Under the eaves: from the edge back to the beam over the wall.
      for(let c=0;c<cols;c++){
        const g=[-1+2*c/cols,-1+2*(c+1)/cols], wall=v=>{const w=WALL[2]+.12;return P([cos(m)*w*cos(PI/8)-sin(m)*w*sin(PI/8)*v,sin(m)*w*cos(PI/8)+cos(m)*w*sin(PI/8)*v],EAVE-.45);};
        F([surf(i,0,g[0],.5),surf(i,0,g[1],.5),wall(g[1]),wall(g[0])],0,DOWN,[[g[0],1,1],[g[1],1,1],[g[1],0,WALL[2]/R],[g[0],0,WALL[2]/R]].map(([u,v,q])=>spot('rafter',.5+u*.49*q,v)));
      }
      // Hip ridge between this facet and the next, with a raised end.
      for(let a=0;a<rows;a++){
        const p=[a/rows,(a+1)/rows].map(f=>surf(i,f,1)), t=(45*(i+1)+22.5)*PI/180, n=turn([-sin(t),cos(t)]), w=.16, h=a?.38:.46;
        const o=(q,e,y)=>[q[0]+n[0]*e,q[1]+y,q[2]+n[1]*e], h1=.38;
        for(const e of [1,-1])F([o(p[0],w*e,-.1),o(p[0],w*e,h),o(p[1],w*e,h1),o(p[1],w*e,-.1)],'finial',[n[0]*e,0,n[1]*e]);
        F([o(p[0],w*1.35,h),o(p[1],w*1.35,h1),o(p[1],-w*1.35,h1),o(p[0],-w*1.35,h)],'tile',UP);
        for(const e of [1,-1])F([o(p[0],w*1.35*e,h-.12),o(p[0],w*1.35*e,h),o(p[1],w*1.35*e,h1),o(p[1],w*1.35*e,h1-.12)],'tile',[n[0]*e,0,n[1]*e]);
        if(!a){const d=turn([cos(t),sin(t)]);F([o(p[0],-w*1.35,-.12),o(p[0],w*1.35,-.12),o(p[0],w*1.35,h+.05),o(p[0],-w*1.35,h+.05)],'tile',[d[0],0,d[1]]);}
      }
    }
    // Finial of stacked pots: [radius, height].
    const prof=[[1.25,CROWN-.5],[1.25,CROWN+.3],[.85,CROWN+.4],[.85,CROWN+.6],[1.05,CROWN+.95],[1.0,CROWN+1.35],[.55,CROWN+1.65],[.55,CROWN+1.8],[.8,CROWN+2.1],[.72,CROWN+2.45],[.36,CROWN+2.75],[.36,CROWN+2.85],[.5,CROWN+3.1],[.4,CROWN+3.45],[.12,CROWN+3.8],[.03,TOP]];
    const N=12;
    for(let q=1;q<prof.length;q++){const [r,y]=prof[q-1],[s,Y]=prof[q];
      for(let i=0;i<N;i++){const t=[i,i+1].map(v=>v*2*PI/N), c=(v,e)=>[e*cos(v),e*sin(v)], m=(t[0]+t[1])/2, d=turn([cos(m),sin(m)]), l=Y-y;
        F([P(c(t[0],r),y),P(c(t[0],s),Y),P(c(t[1],s),Y),P(c(t[1],r),y)],'finial',[d[0]*l,(r-s),d[1]*l]);}}
  }

  // Name board between the eaves and the rail, on the east and the west side.
  for(const i of [7,3]){
    const s=sides(oct(WALL[2]))[i], m=s.length/2;
    s.extrusion(m-1.75,m+1.75,B+EAVE-2.35,B+EAVE-1.05,.12,.42,uv('red'));
    s.surface(m-1.62,m+1.62,B+EAVE-2.22,B+EAVE-1.18,.43,uv('dark'));
    const g=.062;[...'팔각당'].forEach((c,q)=>{for(const line of glyphs[c].split('/'))for(const f of signStrips(line,.75))
      detail(()=>face(f.map(([a,b])=>s.p(m-(q-1)*1.02-(a-6.6)*g,B+EAVE-1.32+b*g,.45)),uv('gold')));});
  }

  const asset=await pack(k,png), body=(ring,low,h)=>({pts:ring.map(turn),low:B+low,h:B+h});
  const coll=[body(oct(13.4),-4,FLOOR),body(TERRACE,-4,FLOOR),body(oct(WALL[0]+.2),0,DECK[0]-.8),body(oct(GAL[0]),DECK[0]-.85,DECK[0]),body(oct(WALL[1]+.15),DECK[0]-.5,DECK[1]-.5),body(oct(GAL[1]),DECK[1]-.85,DECK[1]),
    body(oct(WALL[2]+.15),DECK[1]-.5,EAVE),body(oct(R),EAVE-.4,EAVE+.6),body(oct(10.6),EAVE,EAVE+1.7),body(oct(6.6),EAVE+1,EAVE+3.2),body(oct(3.2),EAVE+2,CROWN),body(oct(.9),CROWN-1,TOP-1)];
  // Rails of the two galleries, open at the stair.
  DECK.forEach((y,n)=>{const p=oct(GAL[n]),q=oct(GAL[n]-.26);for(let i=0;i<8;i++){const j=(i+1)%8;
    const span=(f,g)=>{const at=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];coll.push(body([at(p[i],p[j],f),at(p[i],p[j],g),at(q[i],q[j],g),at(q[i],q[j],f)],y-.1,y+1.1));};
    if(n===0&&i===1){const l=hypot(p[i][0]-p[j][0],p[i][1]-p[j][1]);span(0,(l/2-STAIR[1])/l);span((l/2-STAIR[0])/l,1);}else span(0,1);}});
  // Treads, in steps of two.
  {const b0=GAL[0]*cos(PI/8), rise=DECK[0]-FLOOR+.6;for(let i=0;i<25;i++){const y=DECK[0]-i*rise/25;coll.push(body(rect(STAIR[0],b0+i*.31,STAIR[1],b0+(i+1)*.31),-4,y));}
   for(const [l,r] of [[STAIR[0],STAIR[0]+.25],[STAIR[1]-.25,STAIR[1]]])for(let i=0;i<5;i++)coll.push(body(rect(l,b0+i*1.55,r,b0+(i+1)*1.55),-4,DECK[0]+1-(i+.5)*rise/5));}
  {const ap=13.4*cos(PI/8);for(let q=1;q<=3;q++){coll.push(body(rect(-2.5,-ap-q*.32,2.5,-ap),-4,FLOOR-q*.15),body(rect(ap,-2.1,ap+q*.32,2.1),-4,FLOOR-q*.15));}
   for(let q=1;q<=9;q++)coll.push(body(rect(-24.1-q*.32,6.9,-24.1,11.7),-4,FLOOR-q*.15));}

  const sq=r=>[[r,-r],[r,r],[-r,r],[-r,-r]].map(turn), dark=0x5d6064, wall=0x54504c;
  const far=[farBlock(sq(9.6),B+EAVE-.5,wall),farBlock(sq(10.6),B+EAVE+1,dark,B+EAVE-1),farBlock(sq(6),B+EAVE+3.2,dark,B+EAVE)];
  return {asset,coll,far};
}
