// National Hangeul Museum in Yongsan, opened in 2014.
// Sources: the OpenStreetMap outline, one photograph of the entrance corner from
// the north-west (the camera was fitted to the plan, which gives the heights,
// the stairs, the slanted columns, the terrace and both window bands), and
// published notes: a basement and four floors of 2,838, 2,239, 2,609 and 397
// square metres, a design after the eaves of a traditional roof.
// Drawn as it stood when finished, before the rebuilding and the fire of 2025.
// Estimates: the south and east sides, the back end of the north side, the roof
// and the small fourth floor, the lit rooms, all heights to about one metre and
// the name on the small dark pylon. Flower boxes, bowls and posters are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,sin,cos,hypot,PI}=Math;
const AT=[258,5030], GROUND=16.25;
// Corners of the raised storey, clockwise from the entrance corner (world metres).
const RING=[[234.4,4993.7],[291.7,5018],[287.5,5045.2],[278,5067.9],[227,5047]];
// Top, underside at the entrance corner and elsewhere, level of the terrace.
const TOP=20, TIP=14.2, LOW=10.9, F=5.3, KN=18, KW=22.8, ATTIC=22.6;
// The stairs climb along the diagonal of the corner. L is metres to the right, D forward.
const EYE=[215,4970.75], AX=[.614,.789];
const G=(l,d)=>[EYE[0]+AX[0]*d-AX[1]*l,EYE[1]+AX[1]*d+AX[0]*l];
const inv=([x,z])=>[-(x-EYE[0])*AX[1]+(z-EYE[1])*AX[0],(x-EYE[0])*AX[0]+(z-EYE[1])*AX[1]];
const FOOT=28.6, REST=35.1, REST2=36.8, HEAD=41.3, RISE=F/34;
const climb=d=>d<=FOOT?0:d<REST?20*RISE*(d-FOOT)/(REST-FOOT):d<REST2?20*RISE:d<HEAD?20*RISE+14*RISE*(d-REST2)/(HEAD-REST2):F;

// A line moved outwards by m, for an edge that runs clockwise.
const line=(p,q,m=0)=>{const l=hypot(q[0]-p[0],q[1]-p[1]),e=[(q[0]-p[0])/l,(q[1]-p[1])/l];return [[p[0]+e[1]*m,p[1]-e[0]*m],e];};
const meet=([p,e],[q,f])=>{const t=((q[0]-p[0])*f[1]-(q[1]-p[1])*f[0])/(e[0]*f[1]-e[1]*f[0]);return [p[0]+e[0]*t,p[1]+e[1]*t];};
const across=d=>[G(0,d),[-AX[1],AX[0]]];
const [A,B,E1,S1,C]=RING;
const edges=(n,e,s,w)=>[line(A,B,n),line(B,E1,e),line(E1,S1,s),line(S1,C,s),line(C,A,w)];
const WESTFOOT=[230.6,4995], WESTEND=[223,5045];

function plans() {
  const west=line(WESTEND,WESTFOOT);
  // Terrace and ground floor: beyond the walls above in the north and west only.
  const g=edges(1.2,-.5,-.5,0), left=meet(across(HEAD),line([234.5,4991.7],[245.8,4999.05])), right=meet(across(HEAD),west);
  const base=[meet(across(HEAD),g[0]),meet(g[0],g[1]),meet(g[1],g[2]),meet(g[2],g[3]),meet(g[3],west),right];
  // Set back storey under the raised one.
  const u=edges(-3.2,-1.6,-1.6,-1.9), hall=[meet(across(46),u[0]),meet(u[0],u[1]),meet(u[1],u[2]),meet(u[2],u[3]),meet(u[3],u[4]),meet(u[4],across(46))];
  return {base,hall,left,right,foot:[meet(across(FOOT),line([234.5,4991.7],[245.8,4999.05])),meet(across(FOOT),west)]};
}

export function place(heightAt) {
  const [x,z]=AT, base=fix(GROUND-heightAt(x,z));
  const inside=[[250,5015],[280,5027],[274,5052],[240,5038]];
  return {
    id:'hangeul-museum',name:'국립한글박물관',english:'National Hangeul Museum',gu:'용산구',x,z,h:fix(base+ATTIC),r:48,
    levels3:{base},
    tile:'0_10',
    parcels:[{index:90,was:18.9,h:17,tint:[150,147,142],at:[260,5030],
      key:'f723ea34d5878f93f149902208e91c0b31eb73e1afed2160b7ea03c3562654b3',pts:inside}],
    pins:[{x:240,z:5003,h:fix(base+TOP),name:'국립한글박물관',english:'National Hangeul Museum'}],
  };
}

const glyphs={
  국:'21 a1 a4/06 c6/66 68/29 a9 ac',립:'11 71 74 14 17 77/c0 c6/28 2c bc b8/2a ba',한:'21 61/03 83/34 54 65 56 36 25 34/b0 b7/b3 d3/28 2b bb',
  글:'21 a1 a4/06 c6/18 a8 aa 1a 1c ac',박:'11 15 65 61/13 63/b0 b6/b3 d3/18 b8 bb',물:'21 a1 a4 24 21/06 c6/66 68/18 a8 aa 1a 1c ac',관:'11 71 74/43 46/06 86/b0 b8/b4 d4/28 2b bb',
};

export async function build(site) {
  const k=kit(site,[['trim',[150,147,141]],['under',[104,103,101],[24,21,16]],['frame',[112,119,121],[14,14,13]],['white',[205,207,206],[34,34,32]],['tread',[141,137,131]],['riser',[112,109,104]],
    ['column',[150,149,146],[9,8,7]],['joint',[118,118,117]],['gold',[150,126,80],[46,37,21]],['pylon',[62,58,57]],['sign',[206,205,199],[190,186,172]],['lamp',[214,206,186],[250,226,176]],['steel',[122,126,128]]],.5,512,170,{panelOpacity:.24});
  const {cell,uv,png,strip,face,pane,box,put,detail}=k, {x,z}=site, Y=site.levels3.base;

  // Upright slabs of grey stone, .6 m wide, with staggered cross joints. 12 by 6 m.
  cell('stone',0,0,244,124,(u,v,i,j)=>{
    const c=floor(i/12), cut=floor(hash(c,4)*36), row=floor((j+cut)/36), at=(j+cut)%36;
    const tone=.965+.055*hash(c+3,row%3===0?row:row+7)+.014*hash(i>>1,j>>2)+.012*hash(i>>1,11);
    return pair([154,150,143].map(q=>q*tone*(i%12===0?.84:at===0?.87:1)),[4,4,4]);
  });
  // Soffit of metal panels 2.25 by 1.5 m, with small lamps. 9 by 6 m.
  cell('ceiling',248,0,184,124,(u,v,i,j)=>{
    const p=floor(i/45),q=floor(j/30),a=i%45,b=j%30, lamp=(p+q*2)%4===1&&hypot(a-22.5,b-15)<2.2;
    if(lamp)return pair([196,192,180],[255,236,196]);
    return pair([158,157,154].map(c=>c*(a===0||b===0?.74:.97+.05*hash(p+9,q))),[24,21,17]);
  });
  cell('louvre',0,128,124,64,(u,v,i,j)=>{const t=j%6;return pair([92,92,92].map(c=>c*(t<1?1.28:t<3?1.02:t<4?.8:.5)*(i%60===0?.8:1)),[4,4,5]);}); // 6 by 3 m
  // Ribbon windows of the raised storey: bays of 1.35 m. 8.1 by 6 m.
  for(let n=0;n<3;n++)cell('win'+n,n*128,196,124,94,(u,v,i,j)=>{
    const c=floor(i/20),a=i%20, rows=[0,16,60,75], r=rows.findLastIndex(q=>j>=q);
    if(a<1||rows.includes(j))return pair([134,142,143],[13,14,14]);
    let day=mix([126,150,156],[74,94,102],v);
    const blind=hash(c+n*7,2)>.55; if(blind&&r<2)day=mix(day,[186,196,194],.5);
    if(hash(c+3,n*5+r)>.75)day=mix(day,[52,66,74],.35);
    const lit=hash(c*3+n*17+1,33)>.64;
    return pair(day,lit?mix([222,214,186],[132,122,98],v):blind?[16,19,22]:[10,14,19]);
  });
  // Entrance hall: panes of 1.9 by 1.4 m, 7.6 by 5.6 m.
  for(let n=0;n<2;n++)cell('hall'+n,n*164,292,160,112,(u,v,i,j)=>{
    if(i%39===0||j%27===0)return pair([92,98,98],[12,11,9]);
    let day=mix([112,128,124],[52,62,64],v), night=mix([226,206,164],[140,118,84],v);
    if(j<27)night=mix(night,[96,84,62],.4);
    if(n&&i>60&&i<72){day=mix(day,[40,44,46],.6);night=[92,78,56];}                    // column inside
    if(j>66&&hash(i>>4,n+6)>.55){day=mix(day,[34,42,44],.45);night=mix(night,[62,52,40],.5);}
    if(hash(floor(i/39)+n*4,floor(j/27)+3)>.7)day=mix(day,[164,176,164],.35);
    return pair(day,night);
  });
  // Entrance: a glazed box with three pairs of doors, 8.7 by 3.4 m.
  cell('door',328,292,180,112,(u,v,i,j)=>{
    const X=u*8.7, Y2=3.4*(1-v), m=X%1.45;
    if(Y2>3.1||X<.12||X>8.58)return pair([148,142,130],[30,27,21]);
    if(m<.07||Y2>2.28&&Y2<2.36||Y2<.07)return pair([126,118,98],[30,26,18]);
    if(Y2<2.28&&X>2.9&&X<5.8&&(m<.2&&m>.13||m>1.3&&m<1.37)&&Y2>.7&&Y2<1.7)return pair([196,170,104],[210,184,116]);
    if(Y2>.98&&Y2<1.03)return pair([184,160,104],[170,146,92]);
    return pair(mix([122,136,132],[54,64,66],v),mix([244,226,184],[170,144,104],v));
  });
  // Dark glass of the ground floor, posts drawn apart. 8 by 4 m.
  for(let n=0;n<2;n++)cell('dark'+n,128+n*128,128,124,64,(u,v,i,j)=>{
    if(i%30===0||j===0||j===14)return pair([64,70,72],[8,8,8]);
    const p=floor(i/30), curtain=hash(p+n*5,8)>.72&&j>14;
    let day=mix([62,76,80],[34,42,46],v); if(curtain)day=[128,138,134];
    return pair(day,hash(p+n*4,21)>.62?mix([206,190,152],[112,98,74],v):[9,11,13]);
  });
  cell('holes',384,128,64,64,(u,v,i,j)=>pair(i%5>1&&j%5>1?[66,72,72]:[176,176,170],i%5>1&&j%5>1?[120,104,74]:[16,15,13])); // 4 by 4 m
  cell('roof',0,408,124,60,(u,v,i,j)=>pair([128,128,124].map(c=>c*(i%30<1||j%28<1?.93:.96+.05*hash(i>>3,j>>3))),[4,4,4]));
  cell('pave',128,408,124,60,(u,v,i,j)=>pair([136,133,127].map(c=>c*(i%15<1||j%14<1?.84:.94+.08*hash(floor(i/15),floor(j/14)))),[14,13,11]));
  cell('stairs',384,408,64,64,(u,v,i,j)=>pair(i<3||i>56?[150,150,146]:j%5<1?[116,116,112]:i%4<1?[34,36,38]:[48,50,53],[12,12,12]));

  // Any flat outline, cut along the tiles of a drawing that is w by h metres.
  const cut=(poly,axis,at,keep)=>{ // keep +1: above, -1: below
    const out=[]; poly.forEach((p,i)=>{
      const q=poly[(i+1)%poly.length], a=(p[axis]-at)*keep, b=(q[axis]-at)*keep;
      if(a>=0)out.push(p);
      if(a>0&&b<0||a<0&&b>0){const t=a/(a-b);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
    }); return out;
  };
  const area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2;
  const clad=(poly,P,name,w,h,out,[u0,v0]=[0,0])=>{
    const us=poly.map(p=>p[0]), vs=poly.map(p=>p[1]);
    for(let i=floor((min(...us)-u0)/w+1e-6);u0+i*w<max(...us)-.01;i++)for(let j=floor((min(...vs)-v0)/h+1e-6);v0+j*h<max(...vs)-.01;j++){
      let p=cut(cut(cut(cut(poly,0,u0+i*w,1),0,u0+(i+1)*w,-1),1,v0+j*h,1),1,v0+(j+1)*h,-1);
      p=p.filter((a,n)=>{const b=p[(n+1)%p.length];return hypot(a[0]-b[0],a[1]-b[1])>.02;});
      if(p.length<3||Math.abs(area(p))<.004)continue;
      const [a,,c]=uv(typeof name==='function'?name(i,j):name);
      const t=p.map(([m,n])=>[a[0]+(c[0]-a[0])*(m-u0-i*w)/w,a[1]+(c[1]-a[1])*(n-v0-j*h)/h]), q=p.map(([m,n])=>P(m,n));
      const [e,f,g]=q, r=e.map((_,n)=>{const [s,o]=[(n+1)%3,(n+2)%3];return (f[s]-e[s])*(g[o]-e[o])-(f[o]-e[o])*(g[s]-e[s]);});
      const flip=r[0]*out[0]+r[1]*out[1]+r[2]*out[2]<0;
      for(let n=1;n<p.length-1;n+=2){const ids=[0,n,n+1,n+2].filter(m=>m<p.length);if(flip)ids.reverse();face(ids.map(m=>q[m]),ids.map(m=>t[m]));}
    }
  };
  // A wall seen from outside. Heights count from the forecourt.
  const wall=(p,q)=>{
    const s=strip(p,q), out=[s.dz,0,-s.dx], at=d=>(m,y)=>s.p(m,Y+y,d);
    return {...s,out,at,
      poly:(poly,name,w,h,d=0,o)=>clad(poly,at(d),name,w,h,out,o),
      flat:(a,b,y,Y2,name,w,h,d=0,o)=>clad([[a,y],[b,y],[b,Y2],[a,Y2]],at(d),name,w,h,out,o),
      // A ledge from depth d out to depth D along a line that may slope. up: seen from above.
      edge:(a,ya,b,yb,d,D,c,up=true)=>{const f=[s.p(a,Y+ya,d),s.p(b,Y+yb,d),s.p(b,Y+yb,D),s.p(a,Y+ya,D)];face(up?f:f.reverse(),uv(c));},
      jamb:(m,y,Y2,d,D,c)=>s.end(m,Y+y,Y+Y2,d,D,uv(c)),
      bar:(a,b,y,Y2,d,D,c)=>box(s,a,b,Y+y,Y+Y2,d,D,c)};
  };
  const stone=['stone',12,6], glass=(i,j)=>'win'+floor(hash(i+5,j+3)*3), dark=(i,j)=>'dark'+floor(hash(i,j+9)*2), hallskin=(i,j)=>'hall'+((i+j)&1);
  // Straight round or square bars between two points.
  const tube=(p,q,r,c,n=4,r2=r,joints=0)=>{
    const d=p.map((v,i)=>q[i]-v), l=hypot(...d), e=d.map(v=>v/l), h=Math.abs(e[1])>.6?[1,0,0]:[0,1,0];
    const X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], nrm=v=>{const m=hypot(...v);return v.map(w=>w/m);};
    const a=nrm(X(e,h)), b=X(e,a), at=(t,g,R)=>p.map((v,i)=>v+d[i]*t+(a[i]*cos(g)+b[i]*sin(g))*R);
    const cuts=[[0,0]]; for(let i=1;i<=joints;i++)cuts.push([i/(joints+1),1]); cuts.push([1,0]);
    for(let i=0;i<n;i++){const g=(i+.5)*2*PI/n,f=g+2*PI/n;
      for(let s=0;s<cuts.length-1;s++){const lo=cuts[s][0]+(cuts[s][1]?.03/l:0),hi=cuts[s+1][0]-(cuts[s+1][1]?.03/l:0);
        face([at(lo,g,r+(r2-r)*lo),at(lo,f,r+(r2-r)*lo),at(hi,f,r+(r2-r)*hi),at(hi,g,r+(r2-r)*hi)],uv(c));
        if(cuts[s+1][1])face([at(hi,g,r),at(hi,f,r),at(hi+.06/l,f,r),at(hi+.06/l,g,r)],uv('joint'));}
    }
  };
  const clear=(a,b,c,d,color=0xa9c4c0)=>{pane([a,b,c,d],color);pane([d,c,b,a],color);};
  const at3=([a,b],y)=>[a,Y+y,b];
  // Glass balustrade along points [plan, height] with a steel rail and posts.
  const guard=(p,q,high=1.05)=>{
    const l=hypot(q[0][0]-p[0][0],q[0][1]-p[0][1]), n=max(1,Math.round(l/1.9)), on=t=>[[p[0][0]+(q[0][0]-p[0][0])*t,p[0][1]+(q[0][1]-p[0][1])*t],p[1]+(q[1]-p[1])*t];
    clear(at3(p[0],p[1]+.08),at3(p[0],p[1]+high-.03),at3(q[0],q[1]+high-.03),at3(q[0],q[1]+.08));
    tube(at3(p[0],p[1]+high),at3(q[0],q[1]+high),.045,'steel');
    detail(()=>{for(let i=0;i<=n;i++){const [m,y]=on(i/n);tube(at3(m,y),at3(m,y+high-.04),.028,'steel');}});
  };

  const {base,hall,left,right,foot}=plans();

  // ---- The raised storey -------------------------------------------------
  const N=wall(A,B), W=wall(C,A), S=wall(S1,C), NL=N.length, WL=W.length, SL=S.length, SILL=.5;
  const lowN=s=>max(LOW,TIP-(TIP-LOW)*s/KN), lowW=s=>max(LOW,TIP-(TIP-LOW)*s/KW);
  { // North: one long ribbon under a deep band, a closed end in the east.
    const a=.9,b=42.4,b2=43.3,h=16.9,d=-.95;
    N.poly([[0,lowN(0)],[a,lowN(a)],[a,TOP],[0,TOP]],...stone);
    N.flat(a,b,h,TOP,...stone); N.flat(b,NL,LOW,TOP,...stone);
    N.poly([[a,lowN(a)],[KN,LOW],[KN,LOW+SILL],[a,lowN(a)+SILL]],...stone); N.flat(KN,b,LOW,LOW+SILL,...stone);
    N.poly([[a,lowN(a)],[KN,LOW],[KN,h],[a,h]],glass,8.1,6,d,[.9,LOW]); N.flat(KN,b2,LOW,h,glass,8.1,6,d,[.9,LOW]);
    N.edge(a,lowN(a)+SILL,KN,LOW+SILL,d,0,'trim'); N.edge(KN,LOW+SILL,b,LOW+SILL,d,0,'trim'); N.edge(a,h,b2,h,d,0,'under',false);
    N.jamb(a,lowN(a),h,d,0,'trim');
    face([N.p(b,Y+LOW,0),N.p(b2,Y+LOW,d),N.p(b2,Y+h,d),N.p(b,Y+h,0)].reverse(),uv('white'));
    detail(()=>{for(let s=a+1.35;s<b;s+=1.35)N.bar(s-.03,s+.03,lowN(s)+SILL,h,d,d+.16,'frame');});
  }
  // West: the band folds. A stone flap hangs down between two peaks of glass.
  const w=s=>WL-s, APEX=16.4, DROP=42.5, HIGH=16.9, PT=12.4, CORNER=16.6, deep=-1.25;
  const flap=s=>s<DROP?HIGH-(HIGH-PT)*(s-APEX)/(DROP-APEX):PT+(CORNER-PT)*(s-DROP)/(WL-DROP);
  const inset=(()=>{const c=meet(line(C,A,deep),line(S1,C,deep));return {w:(c[0]-C[0])*W.dx+(c[1]-C[1])*W.dz,s:SL+(c[0]-C[0])*S.dx+(c[1]-C[1])*S.dz};})();
  {
    const P=list=>list.map(([s,y])=>[w(s),y]);
    W.poly(P([[0,TIP],[0,TOP],[APEX,TOP],[APEX,lowW(APEX)]]),...stone);
    W.poly(P([[APEX,HIGH],[APEX,TOP],[DROP,TOP],[DROP,PT]]),...stone);
    W.poly(P([[DROP,PT],[DROP,TOP],[WL,TOP],[WL,CORNER]]),...stone);
    W.poly(P([[APEX,lowW(APEX)],[KW,LOW],[KW,LOW+SILL],[APEX,lowW(APEX)+SILL]]),...stone); W.poly(P([[KW,LOW],[WL,LOW],[WL,LOW+SILL],[KW,LOW+SILL]]),...stone);
    const e=WL-inset.w;
    W.poly(P([[APEX,lowW(APEX)],[KW,LOW],[KW,flap(KW)+.4],[APEX,HIGH]]),glass,8.1,6,deep,[0,LOW]);
    W.poly(P([[KW,LOW],[DROP,LOW],[DROP,PT+.3],[KW,flap(KW)+.4]]),glass,8.1,6,deep,[0,LOW]);
    W.poly(P([[DROP,LOW],[e,LOW],[e,CORNER],[DROP,PT+.3]]),glass,8.1,6,deep,[0,LOW]);
    W.edge(w(KW),LOW+SILL,w(APEX),lowW(APEX)+SILL,deep,0,'trim'); W.edge(0,LOW+SILL,w(KW),LOW+SILL,deep,0,'trim');
    W.edge(w(DROP),PT,w(APEX),HIGH,deep-.05,0,'under',false); W.edge(0,CORNER,w(DROP),PT,deep-.05,0,'under',false);
    W.jamb(w(APEX),lowW(APEX),HIGH,0,deep,'trim');
    detail(()=>{for(let s=APEX+1.35;s<e-.4;s+=1.35)if(flap(s)-lowW(s)>.8)W.bar(w(s)-.03,w(s)+.03,lowW(s)+SILL,flap(s)-.02,deep,deep+.16,'frame');
      W.bar(w(e-.5),w(APEX),LOW+1.9,LOW+1.98,deep,deep+.12,'frame');});
  }
  { // South: the glass turns the corner and runs out under the stone. The rest is closed.
    const t=17, a=SL-t, low=LOW+SILL;
    S.flat(0,SL,LOW,low,...stone);
    S.poly([[a,low],[SL,CORNER],[SL,TOP],[a,TOP]],...stone);
    S.poly([[a,LOW],[inset.s,LOW],[inset.s,CORNER],[a,LOW+.8]],glass,8.1,6,deep,[a,LOW]);
    S.edge(a,low,SL,low,deep,0,'trim'); S.edge(a,low,SL,CORNER,deep-.05,0,'under',false);
    const E=wall(B,E1), D=wall(E1,S1);
    const slot=(s,l,r,y,Y2,from,to)=>{ // one long window in a closed wall
      s.flat(from,l,low,TOP,...stone); s.flat(r,to,low,TOP,...stone); s.flat(l,r,low,y,...stone); s.flat(l,r,Y2,TOP,...stone);
      s.flat(l,r,y,Y2,glass,8.1,Y2-y,-.6,[l,y]); s.edge(l,y,r,y,-.6,0,'trim'); s.edge(l,Y2,r,Y2,-.6,0,'under',false); s.jamb(l,y,Y2,-.6,0,'trim'); s.jamb(r,y,Y2,0,-.6,'trim');
      detail(()=>{for(let m=l+1.35;m<r-.1;m+=1.35)s.bar(m-.03,m+.03,y,Y2,-.6,-.46,'frame');});
    };
    slot(S,5,31,13.4,16.1,0,a);
    for(const s of [E,D])s.flat(0,s.length,LOW,low,...stone);
    slot(E,6,20,13.4,16.1,0,E.length); slot(D,5,15,13.4,16.1,0,D.length);
  }
  // Underside: level, but lifted to the entrance corner like an eave.
  {
    const kn=N.p(KN,0), kw=W.p(w(KW),0), q=[A,[kn[0],kn[2]],[kw[0],kw[2]]].map(inv), down=[0,-1,0];
    const [[a,b],[c,d],[e,f]]=q, den=(d-f)*(a-e)+(e-c)*(b-f), lift=(l,m)=>LOW+(TIP-LOW)*((d-f)*(l-e)+(e-c)*(m-f))/den;
    const P=y=>(l,m)=>{const g=G(l,m);return [g[0],Y+y(l,m),g[1]];};
    clad(q,P(lift),'ceiling',9,6,down,[0,30]);
    clad([q[1],...[B,E1,S1,C].map(inv),q[2]],P(()=>LOW),'ceiling',9,6,down,[0,30]);
    // Slanted columns. They stand on the landing and meet the lifted soffit.
    for(const [l0,l1] of [[-4,-1.4],[8,4.2]]){
      const lo=[...G(l0,35.95)],hi=G(l1,38.4), y0=20*RISE;
      tube(at3(lo,y0-.1),at3(hi,lift(l1,38.4)+.25),.6,'column',18,.62,3);
      // Dark stone at the foot.
      const r=[[-1.15,-.6],[1.15,-.6],[1.15,.6],[-1.15,.6]].map(([m,n])=>G(l0+m,35.95+n)).reverse(), ring=area(r)>0?r:[...r].reverse();
      ring.forEach((p,i)=>{const s=wall(p,ring[(i+1)%4]);s.surface(0,s.length,Y+y0-.1,Y+y0+.5,0,uv('pylon'));});
      face([ring[0],ring[3],ring[2],ring[1]].map(p=>at3(p,y0+.5)),uv('pylon'));
    }
  }
  // Upright columns along the north terrace and behind the slanted ones.
  const posts=[]; {
    const h=line(A,B,-1.35); posts.push(G(-6.7,42.6),G(10.6,42.8));
    for(let s=24.5;s<56;s+=6.2)posts.push([h[0][0]+h[1][0]*s,h[0][1]+h[1][1]*s]);
    for(const p of posts)tube(at3(p,F-.1),at3(p,LOW+.1),.42,'column',12);
  }

  // Roof behind a parapet, the small top floor and plant.
  {
    const ring=RING, flatRoof=(r,y,name='roof',w2=12,h2=6)=>clad(r,(a,b)=>[a,Y+y,b],name,w2,h2,[0,1,0],[A[0],A[1]]);
    ring.forEach((p,i)=>{const q=ring[(i+1)%5], s=wall(p,q), back=wall(q,p);s.edge(0,TOP,s.length,TOP,-.5,0,'trim');back.surface(0,s.length,Y+TOP-.9,Y+TOP,.5,uv('trim'));});
    flatRoof(ring,TOP-.9);
    const e=line(A,B)[1], R=(a,b)=>[A[0]+e[0]*a-e[1]*b,A[1]+e[1]*a+e[0]*b];
    const block=(a,b,l,d,h,name,w2,h2,from=TOP-.9)=>{const r=[R(a,b),R(a+l,b),R(a+l,b+d),R(a,b+d)];
      r.forEach((p,i)=>{const s=wall(p,r[(i+1)%4]);s.flat(0,s.length,from,h,name,w2,h2,0,[0,from]);}); flatRoof(r,h);return r;};
    block(24,17,27,14.7,ATTIC,...stone); block(16,20,7,9,21,'louvre',6,3); block(26,35,12,6,21.1,'louvre',6,3); block(41,36,5,4,20.7,'louvre',6,3);
    block(30,20,4,4,23.4,'louvre',6,3,ATTIC); // lift
  }

  // ---- The storey behind the terrace -------------------------------------
  {
    const n=hall.length, w2=hall.map((p,i)=>wall(p,hall[(i+1)%n]));
    const [north,east,se,south,west,front]=w2;
    north.flat(0,24,F,LOW,hallskin,7.6,5.6,0,[0,F]); north.flat(24,north.length,F,LOW,'louvre',6,3);
    north.bar(23.7,24.3,F,LOW,0,.25,'trim');
    for(const s of [east,se])s.flat(0,s.length,F,LOW,...stone);
    south.flat(0,18,F,LOW,...stone); south.flat(18,south.length,F,LOW,'louvre',6,3);
    // Metal slats, cut back above the last panes of the hall.
    const l=west.length, c=l-6;
    west.flat(0,c,F,LOW,'louvre',6,3); west.poly([[c,F],[l,8.9],[l,LOW],[c,LOW]],'louvre',6,3); west.poly([[c,F],[l,F],[l,8.9]],hallskin,7.6,5.6,-.02,[0,F]);
    // Front of the hall.
    const L=front.length, mid=inv(hall[5])[0], s=l2=>mid-l2; // metres from the west end
    front.flat(0,L,F,LOW,hallskin,7.6,5.6,0,[0,F]);
    front.poly([[0,LOW],[s(6.4),LOW],[0,LOW-1.7]],'holes',4,4,.14,[0,LOW-4]); front.edge(0,LOW-1.7,s(6.4),LOW,0,.14,'under',false);
    tube(front.p(.1,Y+F,.12),front.p(1.2,Y+LOW-1.6,.12),.07,'white');
    const a=s(5.9), b=s(-2.8);
    front.bar(a,b,F,F+3.45,0,1.1,'trim'); put(front,a,b,Y+F,Y+F+3.4,1.13,'door');
    front.bar(a-.15,b+.15,F+3.4,F+3.72,0,1.5,'pylon');
    detail(()=>{for(let m=1.9;m<L;m+=1.9)if(m<a||m>b)front.bar(m-.035,m+.035,F,LOW-(m<s(6.4)?1.75*(1-m/s(6.4)):0),0,.14,'frame');});
  }
  // Terrace floor over the whole ground storey.
  clad(base,(a,b)=>[a,Y+F,b],'pave',5.6,2.8,[0,1,0],[A[0],A[1]]);

  // ---- Ground storey -----------------------------------------------------
  const KERB=F+.35, UNDER=4.05;
  { // North side: stone band of the terrace, dark glass and pale posts below.
    const s=wall(base[0],base[1]), l=s.length, back=wall(base[1],base[0]);
    s.flat(0,l,UNDER,KERB,...stone); s.edge(0,KERB,l,KERB,-.3,0,'trim'); back.surface(0,l,Y+F,Y+KERB,.3,uv('trim')); s.edge(0,UNDER,l,UNDER,-.8,0,'under',false);
    s.flat(0,l-2,.05,UNDER,dark,8,4,-.8,[0,.05]); s.surface(0,l,Y-5,Y+.05,-.7,uv('riser')); s.edge(0,.05,l,.05,-.8,-.7,'trim');
    s.flat(l-2,l,-5,UNDER,...stone); s.jamb(l-2,-1,UNDER,-.8,0,'trim');
    for(let m=8;m<l-4;m+=4)s.bar(m-.14,m+.14,.05,UNDER,-.8,-.45,'white');
    const on=m=>{const p=s.p(m,0,-.15);return [[p[0],p[2]],KERB];};
    guard(on(8.6),on(30),.8); guard(on(30),on(l-.2),.8);
    const e=wall(base[1],base[2]), f=wall(base[2],base[3]), g=wall(base[3],base[4]);
    // Plain back walls with a few windows and a gate for deliveries.
    for(const [q,list] of [[e,[[5,9],[11,15],[17,21]]],[f,[[6,12]]],[g,[[6,11],[14,19],[22,27],[36,44]]]]){
      let at=0; const h0=2.2, H=F;
      for(const [a,b] of [...list,[q.length,q.length]]){q.flat(at,a,-5,H,...stone);if(b>a){q.flat(a,b,-5,h0,...stone);q.flat(a,b,4.4,H,...stone);
        q.flat(a,b,h0,4.4,dark,8,4,-.35,[a,1.2]);q.edge(a,h0,b,h0,-.35,0,'trim');q.edge(a,4.4,b,4.4,-.35,0,'under',false);q.jamb(a,h0,4.4,-.35,0,'trim');q.jamb(b,h0,4.4,0,-.35,'trim');}at=b;}
      q.edge(0,H+.01,q.length,H+.01,-1.8,.02,'trim');
    }
  }
  // West side: the band comes down beside the stairs in two flights.
  {
    const s=wall(base[4],foot[1]), l=s.length, dAt=m=>{const p=s.p(m,0);return inv([p[0],p[2]])[1];};
    const slope=(dAt(0)-dAt(l))/l, m=d=>(dAt(0)-d)/slope;        // metres from the south for a depth D
    const line2=[[0,KERB],[m(HEAD),KERB],[m(REST2),20*RISE+.35],[m(REST),20*RISE+.35],[l,.35]], TH=[KERB-UNDER,1.6,1.5,1.5,1.6], end=2.4;
    for(let i=0;i<4;i++){
      const [a,ya]=line2[i],[b,yb]=line2[i+1], u=ya-TH[i], v=yb-TH[i+1];
      s.poly([[a,u],[b,v],[b,yb],[a,ya]],...stone); s.edge(a,ya,b,yb,-.3,0,'trim'); s.edge(a,u,b,v,-.8,0,'under',false);
      // Inner side of the kerb, above the steps.
      const q=[s.p(a,Y+ya,-.3),s.p(b,Y+yb,-.3),s.p(b,Y+yb-1,-.3),s.p(a,Y+ya-1,-.3)];face(q,uv('trim'));
      if(max(u,v)>.1)s.poly([[max(a,i?a:end),.05],[b,.05],[b,max(.06,v)],[max(a,i?a:end),u]],dark,8,4,-.8,[end,.05]);
      const c=n=>{const p=s.p(n,0,-.15);return [p[0],p[2]];};
      guard([c(max(a,.2)),ya],[c(b),yb],i?.95:.8);
    }
    s.surface(end,l,Y-5,Y+.05,-.7,uv('riser')); s.edge(end,.05,l,.05,-.8,-.7,'trim'); s.flat(0,end,-5,UNDER,...stone); s.jamb(end,-1,UNDER,0,-.8,'trim');
    for(let q=end+3.4;q<l-9;q+=3.4){let i=0;while(line2[i+1][0]<q)i++;const [a,ya]=line2[i],[b,yb]=line2[i+1],y=ya+(yb-ya)*(q-a)/(b-a)-TH[i+1]-.02;if(y>.6)s.bar(q-.13,q+.13,.05,y,-.8,-.45,'white');}
    s.jamb(l,-5,.35,0,-.3,'stone');
  }
  // The stairs: 34 steps in two flights, wider towards the top.
  {
    const lines=[line([234.5,4991.7],[245.8,4999.05]),line(WESTEND,WESTFOOT)], ends=(d,e=0)=>{const a=meet(across(d),lines[0]),b=meet(across(d),lines[1]);return e?[a,b]:[b,a];};
    const depth=i=>i<20?FOOT+(REST-FOOT)*i/20:REST2+(HEAD-REST2)*(i-20)/14;
    for(let i=0;i<34;i++){
      const [p,q]=ends(depth(i)), s=wall(p,q), y=i*RISE, y2=y+RISE, dep=(i===33?HEAD+.05:i===19?REST2:depth(i+1)), [p2,q2]=ends(dep);
      s.surface(0,s.length,Y+(i?y:-4),Y+y2,0,uv('riser'));
      if(i===33)continue;
      face([at3(p,y2),at3(q,y2),at3(q2,y2),at3(p2,y2)],uv(i%5===2?'trim':'tread'));
      detail(()=>s.surface(0,s.length,Y+y2-.035,Y+y2,.012,uv('steel')));
    }
    // Rail of brass down the middle.
    const l=.55, pts=[[FOOT-.2,0],[REST,20*RISE],[REST2,20*RISE],[HEAD+.2,F]];
    for(const o of [-.09,.09])for(let i=0;i<3;i++)for(const h of [.95,.6])tube(at3(G(l+o,pts[i][0]),pts[i][1]+h),at3(G(l+o,pts[i+1][0]),pts[i+1][1]+h),.03,'gold');
    for(let d=FOOT;d<HEAD+.3;d+=1.55)tube(at3(G(l,d),climb(d)-.1),at3(G(l,d),climb(d)+.95),.05,'gold');
    // Left side of the flight, a closed wall beside the escalator.
    const s=wall(foot[0],left), L=s.length, along=d=>{const p=meet(across(d),lines[0]);return hypot(p[0]-foot[0][0],p[1]-foot[0][1]);};
    const q=[[0,.35],[along(REST),20*RISE+.35],[along(REST2),20*RISE+.35],[L,KERB]];
    for(let i=0;i<3;i++){
      const [a,ya]=q[i],[b,yb]=q[i+1], c=n=>{const p=s.p(n,0,-.15);return [p[0],p[2]];};
      s.poly([[a,-4],[b,-4],[b,yb],[a,ya]],...stone); s.edge(a,ya,b,yb,-.3,0,'trim');
      face([s.p(a,Y+ya,-.3),s.p(b,Y+yb,-.3),s.p(b,Y+yb-1,-.3),s.p(a,Y+ya-1,-.3)].reverse(),uv('trim')); guard([c(a),ya],[c(b),yb],.95);
    }
    s.jamb(0,-4,.35,-.3,0,'trim');
    // Short closing wall between the stairs and the north terrace.
    const t=wall(left,base[0]); t.flat(0,t.length,-4,KERB,...stone); t.edge(0,KERB,t.length,KERB,-.3,0,'trim');
  }
  // ---- Escalators under a sloping glass roof -----------------------------
  {
    const e=line([234.5,4991.7],[245.8,4999.05])[1], O=foot[0], P=(a,b,y)=>[O[0]+e[0]*a+e[1]*b,Y+y,O[1]+e[1]*a-e[0]*b]; // a along, b away from the stairs
    const M=3.05, HW=1.55, a0=6.2, a1=8, a2=a1+(F-.12)/.577, a3=a2+2.6, y0=.12, walk=[[a0-1.2,y0],[a1,y0],[a2,F],[a3,F]];
    const quad=(p,c,up=1)=>face(up>0?p:[...p].reverse(),Array.isArray(c)?c:uv(c));
    // Ramped plinth.
    quad([P(a0-2.4,M-HW-.3,-.02),P(a0-2.4,M+HW+.3,-.02),P(a0-1.2,M+HW+.3,y0),P(a0-1.2,M-HW-.3,y0)].reverse(),'tread');
    for(let i=0;i<3;i++){
      const [a,ya]=walk[i],[b,yb]=walk[i+1];
      for(const c of [-.72,.72]){
        const n=i===1?4:1; for(let q=0;q<n;q++){const t=v=>[a+(b-a)*v,ya+(yb-ya)*v],[p,yp]=t(q/n),[r,yr]=t((q+1)/n);
          quad([P(p,M+c-.62,yp),P(r,M+c-.62,yr),P(r,M+c+.62,yr),P(p,M+c+.62,yp)],i===1?uv('stairs'):'steel');}
      }
      // Skirts, handrails and the belly of the truss.
      for(const [c,out] of [[-HW,-1],[HW,1]]){
        const f=[P(a,M+c,i?ya-.75:-.6),P(b,M+c,i===0?-.6:yb-.75),P(b,M+c,yb+.2),P(a,M+c,ya+.2)];quad(f,'steel',-out); quad([P(a,M+c,ya+.2),P(b,M+c,yb+.2),P(b,M+c,ya===yb?ya:yb),P(a,M+c,ya)],'steel',out);
      }
      if(i)quad([P(a,M-HW,ya-.75),P(b,M-HW,yb-.75),P(b,M+HW,yb-.75),P(a,M+HW,ya-.75)],'under',-1);
      for(const c of [-HW+.12,-.06,.06,HW-.12]){tube(P(a,M+c,ya+.95),P(b,M+c,yb+.95),.05,'dark');if(Math.abs(c)>1)clear(P(a,M+c,ya+.2),P(a,M+c,ya+.93),P(b,M+c,yb+.93),P(b,M+c,yb+.2));}
    }
    // White steel gate, sloping glass and its cross tubes.
    const q0=a0,q1=a3-.6, H=3.05, H1=F+3.1, roof=t=>H+(H1-H)*t, q=t=>q0+(q1-q0)*t;
    for(const c of [-HW-.12,HW+.12]){
      tube(P(q0,M+c,-.2),P(q0,M+c,H),.09,'white',6); tube(P(q0-.9,M+c,-.2),P(q0-.9,M+c,H),.09,'white',6); tube(P(q0-.9,M+c,H),P(q0,M+c,H),.09,'white',6);
      tube(P(q0,M+c,H),P(q1,M+c,H1),.09,'white',6); tube(P(q1,M+c,F),P(q1,M+c,H1),.08,'white',6);
      tube(P(q(.45),M+c,-.2),P(q(.45),M+c,roof(.45)),.08,'white',6);
      clear(P(q0,M+c,y0+.2),P(q0,M+c,H),P(q(.5),M+c,roof(.5)),P(q(.5),M+c,2.6)); clear(P(q(.5),M+c,2.6),P(q(.5),M+c,roof(.5)),P(q1,M+c,H1),P(q1,M+c,F+.2));
    }
    clear(P(q0-.9,M-HW-.12,H+.1),P(q0-.9,M+HW+.12,H+.1),P(q0,M+HW+.12,H+.1),P(q0,M-HW-.12,H+.1));
    clear(P(q0,M-HW-.12,H+.1),P(q0,M+HW+.12,H+.1),P(q1,M+HW+.12,H1+.1),P(q1,M-HW-.12,H1+.1));
    tube(P(q0-.9,M-HW-.5,H),P(q0-.9,M+HW+.5,H),.11,'white',6);
    for(let i=0;i<=9;i++)tube(P(q(i/9),M-HW-.3,roof(i/9)),P(q(i/9),M+HW+.3,roof(i/9)),.055,'white');
    // Dark pylon with the name, between the escalator and the stairs.
    const pc=[3.2,1.05], r=[[-.12,-.42],[.12,-.42],[.12,.42],[-.12,.42]].map(([a,b])=>{const p=P(pc[0]+a,pc[1]+b,0);return [p[0],p[2]];}), ring=area(r)>0?r:[...r].reverse();
    ring.forEach((p,i)=>{const s=wall(p,ring[(i+1)%4]);s.surface(0,s.length,Y-.5,Y+2.1,0,uv('pylon'));
      if(s.length>.5&&s.out[0]<0)[...'국립한글박물관'].forEach((c,n)=>{for(const t of glyphs[c].split('/'))for(const f of signStrips(t,.75))detail(()=>face(f.map(([a,b])=>s.p(s.length/2-(a-6.8)*.0145,Y+1.9-n*.215+b*.0145,.012)),uv('sign')));});});
    face([ring[0],ring[3],ring[2],ring[1]].map(p=>at3(p,2.1)),uv('pylon'));
  }

  const asset=await pack(k,png), loc=p=>p.map(([a,b])=>[a-x,b-z]);
  const flank=[line([234.5,4991.7],[245.8,4999.05]),line(WESTEND,WESTFOOT)];
  const steps=Array.from({length:17},(_,i)=>{
    const d=i<10?FOOT+(REST-FOOT)*i/10:REST2+(HEAD-REST2)*(i-10)/7;
    return {pts:loc([meet(across(d),flank[0]),meet(across(HEAD+.1),flank[0]),meet(across(HEAD+.1),flank[1]),meet(across(d),flank[1])]),low:Y-4,h:Y+(i+1)*F/17};
  });
  const square=(p,r)=>[[p[0]-r,p[1]-r],[p[0]+r,p[1]-r],[p[0]+r,p[1]+r],[p[0]-r,p[1]+r]];
  const coll=[{pts:loc(base),low:Y-4,h:Y+F},{pts:loc(hall),low:Y+F-.1,h:Y+LOW},{pts:loc(RING),low:Y+LOW,h:Y+TOP},...steps,
    ...posts.slice(0,2).map(p=>({pts:loc(square(p,.4)),low:Y+F-.1,h:Y+LOW})),...[-4,8].map(l=>({pts:loc(square(G(l,35.95),.7)),low:Y+3,h:Y+6}))];
  const e=line(A,B)[1], R=(a,b)=>[A[0]+e[0]*a-e[1]*b-x,A[1]+e[1]*a+e[0]*b-z];
  const far=[farBlock([R(1.5,2),R(58,2),R(58,48.5),R(1.5,48.5)],Y+TOP,0x96928b,Y-6)];
  return {asset,coll,far};
}
