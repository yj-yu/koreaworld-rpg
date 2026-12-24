// SOMA Museum of Art (Seoul Olympic Museum of Art), Olympic Park, Songpa-gu,
// 2004, by Cho Sung-yong.
// Sources: OpenStreetMap relation 6185424 (main block and the wooden cafe) and
// way 76425914 (dark metal hall), the mapped lots, six photographs on Wikimedia
// Commons (two of the court from the lawn, two from the street with the beam and
// the cafe, one of the long side of the cafe, one of the west entrance) and the
// museum's own pages (galleries round a court, rough concrete, plain wood).
// Estimates: every height (read against doors, rails and stone courses), the
// south side, the roofs, the inner court, the west front south of its first
// window, the plan of the ramps, and the glass storey (drawn 1.4 m wider than mapped,
// after the photographs). In reality the court on the lawn side lies
// about a storey under the park. The map is flat here, so the west wings, the
// cafe and the ramp stand lower against the stone gallery than they do in truth.
// The logo, the banners, the cafe's sign and the sculptures are left out: the
// name is set in plain letters.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,round,abs,sin,ceil}=Math;
// u metres from the west front to the lawn, v metres from the north wall to the south.
const O=[12340.5,5476], U=[.9207,.3902], V=[-.3902,.9207];
const P=(u,v)=>[O[0]+U[0]*u+V[0]*v,O[1]+U[1]*u+V[1]*v];
const rect=(u,U1,v,V1)=>[P(u,v),P(U1,v),P(U1,V1),P(u,V1)];
const GROUND=18.2, DECK=2.4;
// Masses: [u, u, v, v, top].
const M={
  stone:[45,62,5.2,23.4,13.3], glass:[37,57.7,-1.4,5.2,9], second:[6,37,-1.4,8,9.6], cafe:[16,53,-12,-4.6,7.4],
  zinc:[45,60.4,50.6,63.4,11.8], plinth:[45,60.5,23.4,34,6], ledge:[45,52,34,48,6],
  wood:[40,52,24.2,30.2,10.4], raw:[36,48.5,30.2,48,9.6],
  west:[0,16,3.4,27.6,5.6], west2:[-.6,16,29.4,48,5.9], notch:[1.2,16,27.6,29.4,4.6], south:[16,36,34,48,6.3], north:[16,34,8,14,5.3], mid:[34,45,5.2,34,7.4],
};

export function place(heightAt) {
  const [x,z]=P(45,14), base=fix(GROUND-heightAt(x,z)), at=pts=>pts.map(p=>p.map(fix));
  return {
    id:'soma-museum',name:'소마미술관',english:'SOMA Museum of Art',gu:'송파구',x,z,h:fix(base+14.6),r:52,
    levels3:{base},tile:'24_10',
    parcels:[
      {index:17,was:12,h:4,tint:[96,72,56],at:[12374.68,5479.5],key:'63e0105c8f2b876073b9fe00fb0bda2ef29304c861fc8d2ad5bc815747e709b3',pts:at(rect(24,46,-10,-6.4))},
      {index:20,was:13.2,h:8,tint:[190,182,171],at:[12365.6,5499.8],key:'6d38ad4ada9c27a4f291363f03d1e2c514b3652686d15291ebaa60f898e6a5de',pts:at(rect(47.5,56,8,21))},
    ],
    neighbours:[{tile:'24_11',parcels:[
      {index:24,was:12,h:7,tint:[76,79,84],at:[12365.2,5545.98],key:'6d620741d0ff0f03b785fbfc836b089e831024c6904cd4414649520704aacf07',pts:at(rect(47.5,58,53,61))},
    ]}],
    pins:[{x:fix(x),z:fix(z),h:14,name:'소마미술관',english:'SOMA Museum of Art'}],
  };
}

const glyphs={
  소:'61 16/61 b6/67 6a/0a ca',마:'11 71 7a 1a 11/b0 bb/b5 d5',미:'11 71 7a 1a 11/b0 bb',술:'60 23/60 a3/05 c5/65 67/18 a8 aa 1a 1c ac',관:'11 71 74/43 46/16 86/b0 b8/b4 d4/28 2b bb',
  S:'81 21 12 14 25 75 86 89 7a 1a',E:'91 11 1a 9a/15 75',O:'21 71 82 89 7a 2a 19 12 21',U:'11 18 2a 7a 88 81',L:'11 1a 9a',Y:'11 55 91/55 5a',M:'1a 11 57 91 9a',P:'1a 11 71 82 84 75 15',I:'51 5a',
  C:'81 21 12 19 2a 8a',F:'1a 11 91/15 75',A:'1a 51 9a/27 77',R:'1a 11 71 82 84 75 15/55 9a',T:'11 91/51 5a',
};

export async function build(site) {
  const k=kit(site,[['conc',[158,154,146]],['concd',[112,109,103]],['steel',[150,153,154]],['frame',[44,50,54]],['zincd',[52,55,59]],['name',[208,206,200],[120,116,104]],['orange',[178,74,42],[96,36,18]],
    ['cream',[186,180,170]],['white',[200,200,196]],['plank',[92,64,58]],['back',[70,69,66]]],.62,512);
  const {cell,uv,png,strip,face,put,detail}=k, {x,z}=site, B=site.levels3.base;

  // Rough concrete in shutter panels, 7.2 by 4.8 m: tie holes, stains, joints.
  const raw=n=>(u,v,i,j)=>{
    const a=u*4, b=v*4, seam=a-floor(a)<.022&&floor(a)%2===0||b-floor(b)<.024&&floor(b)%2===0;
    const hx=(a+.5)%1-.5, hy=(b+.5)%1-.5, tie=abs(abs(hx)-.25)<.014&&abs(abs(hy)-.25)<.021;
    const cloud=.5*hash((i>>4)+n*9,j>>4)+.3*hash((i>>3)+n,j>>3)+.2*hash(i>>1,j>>1);
    const run=.05*hash((i>>1)+n*31,3)*hash(i>>1,(j>>5)+n);
    return pair([158,154,146].map(c=>c*(tie?.76:seam?.84:.9+.13*cloud-run)),[5,5,5]);
  };
  cell('rawA',0,0,150,100,raw(1)); cell('rawB',152,0,150,100,raw(4));
  // Pale stone slabs of 1.5 by .6 m in broken bond, 9 by 4.8 m.
  cell('stone',304,0,204,100,(u,v,i,j)=>{
    const w=v*8, row=floor(w), a=u*6+(row%2)*.5+(row%4>1?.25:0), c=floor(a)%6, joint=w-row<.09||a-floor(a)<.03;
    return pair([197,188,177].map(q=>q*(joint?.84:.965+.05*hash(c+3,row+5)+.012*hash(i,j))),[6,6,5]);
  });
  // Upright boards of 14 cm. Dark on the lawn side, bleached in the west. 5 by 4.5 m.
  const boards=(tone,pale,n)=>(u,v,i,j)=>{
    const q=floor(i/4), butt=floor((hash(q,n)*.8+.1)*104), t=hash(q+n*3,j>butt?7:2);
    const gap=i%4===0, grain=.93+.1*hash(i,j>>3);
    return pair(mix(tone,pale,t).map(c=>c*(gap?.66:abs(j-butt)<1?.74:grain)),[5,3,2]);
  };
  cell('wood',0,102,146,106,boards([88,68,55],[106,83,68],1)); cell('bleach',148,102,146,106,boards([122,102,83],[148,128,106],5));
  // Dark metal sheet with upright seams every 40 cm, 6 by 5 m.
  cell('zinc',296,102,124,106,(u,v,i,j)=>{const s=i%8;return pair([77,78,81].map(c=>c*(s===0?.66:s===1?1.24:.96+.05*hash(i>>3,4)+.02*hash(i,j>>2))),[4,4,5]);});
  // Dry rubble of the cafe's foot, 3.4 by 2.8 m.
  cell('rubble',422,102,86,106,(u,v,i,j)=>{
    let a=9,b=9,id=0; const g=u*8,h=v*7;
    for(let p=-1;p<2;p++)for(let q=-1;q<2;q++){const c=floor(g)+p,d=floor(h)+q,cc=(c+8)%8,dd=(d+7)%7,e=Math.hypot(c+.15+.7*hash(cc,dd+3)-g,(d+.15+.7*hash(cc+20,dd))-h);if(e<a){b=a;a=e;id=cc*7+dd;}else if(e<b)b=e;}
    return pair(b-a<.08?[108,102,92]:mix([158,151,136],[190,183,167],hash(id,2)).map(c=>c*(.93+.09*hash(i>>1,j>>1))),[5,5,4]);
  });
  // Tall glass of the hall, two panes, 3 by 4 m. White screens stand behind some of it.
  for(let n=0;n<4;n++)cell('hall'+n,n*66,210,64,86,(u,v,i,j)=>{
    const m=i%30<2, screen=n===1||n===2&&u>.45, lit=n!==3;
    let day=mix([58,68,68],[34,40,38],v); if(v<.12)day=mix(day,[120,124,118],.5);
    if(screen&&v>.1)day=[150,160,154].map(c=>c*(.94-.14*v)); if(hash(floor(u*2)+n*3,1)>.6)day=mix(day,[104,122,124],.3);
    const night=!lit?[13,15,16]:screen?mix([224,216,196],[176,168,150],v):mix([150,142,120],[70,66,56],v);
    return pair(m||v>.975?[42,48,51]:day,m||v>.975?[8,8,8]:night);
  });
  // Glass storey over the doors, two panes, 3.4 by 4.6 m: white blinds high up, a rail, a round column.
  for(let n=0;n<4;n++)cell('high'+n,264+n*61,210,59,86,(u,v,i,j)=>{
    const m=i%28<2, t=v>.66&&v<.685||v<.02||v>.98, p=u*2%1, slab=v<.17;
    let day=mix([96,112,112],[58,70,68],v);
    if(slab)day=[150,156,150]; else if(v<.3)day=p>.25&&p<.75?[172,182,182]:[92,108,112];
    if(n===1&&p>.5&&p<.78&&u>.5&&v>.17)day=[142,152,142]; if(v>.78&&v<.795)day=[136,142,140]; if(v>.86)day=mix(day,[122,122,112],.4);
    const lit=n<2;
    return pair(m||t?[46,54,58]:day,m||t?[8,9,9]:lit?slab?[214,204,176]:mix([176,166,138],[96,90,76],v):[11,14,16]);
  });
  // Windows of the cafe and of the galleries, 3.6 by 3.4 m.
  for(let n=0;n<3;n++)cell('cafe'+n,n*76,298,74,72,(u,v,i,j)=>{
    const m=i%35<2||v<.03||v>.97; let day=mix([128,152,160],[62,80,72],v); if(hash(i>>3,(j>>3)+n)>.62)day=mix(day,[70,92,72],.5);
    return pair(m?[62,68,72]:day,m?[9,9,8]:n===2?[14,16,16]:mix([226,196,146],[132,100,66],v));
  });
  for(let n=0;n<2;n++)cell('band'+n,228+n*102,298,100,40,(u,v,i,j)=>{
    const m=i%24<2; return pair(m?[40,38,36]:mix([54,62,64],[30,34,34],v),m?[6,6,6]:n?[14,14,13]:mix([170,158,130],[104,96,80],v));
  });
  cell('door',432,298,60,72,(u,v,i,j)=>{const m=i%27<3||j<3||abs(v-.32)<.02, h=(abs(i-24)<2||abs(i-32)<2)&&v>.5&&v<.7;
    return pair(m?[52,58,62]:h?[180,184,184]:mix([64,74,76],[36,42,42],v),m?[9,9,9]:mix([210,196,158],[120,110,88],v));});
  cell('roof',0,372,150,80,(u,v,i,j)=>pair([143,142,137].map(c=>c*(j%38===0||i%48===0?.86:.93+.08*hash(i>>3,j>>3)+.03*hash(i,j))),[4,4,4]));
  cell('pave',152,372,100,80,(u,v,i,j)=>{const r=floor(j/8),c=floor((i+(r%2)*8)/16);return pair([138,137,134].map(q=>q*(j%8===0||(i+(r%2)*8)%16===0?.78:.93+.12*hash(c,r))),[5,5,5]);});
  cell('water',254,372,60,60,(u,v,i,j)=>pair(mix([52,62,64],[72,84,86],hash(i>>3,j>>2)),[8,10,12]));
  cell('shutter',316,372,60,60,(u,v,i,j)=>pair([176,178,176].map(c=>c*(j%6===0?.86:1)),[6,6,6]));

  const SIZE={rawA:[7.2,4.8],rawB:[7.2,4.8],stone:[9,4.8],wood:[5,4.5],bleach:[5,4.5],zinc:[6,5],rubble:[3.4,2.8],roof:[9,5],pave:[4,3.2],hall:[3,4],high:[3.45,4.6]};
  const G=(u,y,v)=>{const p=P(u,v);return [p[0],B+y,p[1]];};
  const sides=q=>rect(...q).map((p,i,r)=>strip(p,r[(i+1)%4]));      // north, east, south, west
  // A wall cut into pieces of its drawing, laid from the ground line up.
  const wall=(s,l,r,y,Y,d,name)=>{
    if(!SIZE[name]){s.surface(l,r,B+y,B+Y,d,uv(name));return;}
    const [w,h]=SIZE[name]; let q=0;
    for(let a=l;a<r-.01;q++){const e=min(r,a+w);
      for(let b=y;b<Y-.01;){const n=floor(b/h+1e-6), t=min(Y,(n+1)*h), skin=name==='rawA'&&hash(q+round(s.length),n+9)>.5?'rawB':name;
        put(s,a,e,B+b,B+t,d,skin,0,(e-a)/w,(b-n*h)/h,(t-n*h)/h);b=t;}
      a=e;}
  };
  const row=(s,l,r,y,Y,d,name,count,w)=>{const n=max(1,round((r-l)/w));for(let q=0;q<n;q++)put(s,l+(r-l)*q/n,l+(r-l)*(q+1)/n,B+y,B+Y,d,name+floor(hash(q+round(l*3),round(s.length+y))*count));};
  const flat=([u,U1,v,V1],y,name)=>{const [w,h]=SIZE[name]??[99,99];
    for(let a=u;a<U1-.01;a+=w)for(let b=v;b<V1-.01;b+=h){const c=min(U1,a+w),d=min(V1,b+h);
      face([G(a,y,b),G(a,y,d),G(c,y,d),G(c,y,b)],(([[l,t],,[r,m]])=>[[l,t],[l,m],[r,m],[r,t]])(uv(name,0,min(1,(c-a)/w),0,min(1,(d-b)/h))));}};
  const bar=(s,l,r,y,Y,d,D,c)=>s.extrusion(l,r,B+y,B+Y,d,D,uv(c));
  // Box over a rectangle: levels where each side starts (null for none), thin metal edge, sunk roof.
  const mass=(q,from,Y,skin,{edge='zincd',roof='roof',lip=.35,thick=.3}={})=>{
    const S=sides(q);
    S.forEach((s,i)=>{const y=Array.isArray(from)?from[i]:from; if(y!==null)wall(s,0,s.length,y,Y,0,skin);
      s.extrusion(0,s.length,B+Y,B+Y+.07,-thick,.04,uv(edge));});
    const [u,U1,v,V1]=q, t=thick; flat([u+t,U1-t,v+t,V1-t],Y-lip,roof);
    sides([u+t,U1-t,v+t,V1-t]).forEach(s=>{const [a,,b]=s.p(s.length,0),[c,,d]=s.p(0,0);const n=strip([a,b],[c,d]);n.surface(0,n.length,B+Y-lip,B+Y,0,uv('concd'));});
    return S;
  };
  // Free wall between two points, with a top that may slope: heights over B at both ends.
  const run=([u,v],[a,b],w,lo,[y,Y],skin='rawA')=>{
    const l=Math.hypot(a-u,b-v), du=(a-u)/l, dv=(b-v)/l, n=[-dv*w/2,du*w/2], N=ceil(l/7.2), low=typeof lo==='number'?[lo,lo]:lo;
    for(let q=0;q<N;q++){const f=q/N,g=(q+1)/N, at=(t,s)=>[u+(a-u)*t+n[0]*s,v+(b-v)*t+n[1]*s], h=t=>y+(Y-y)*t, o=t=>low[0]+(low[1]-low[0])*t;
      const T=(t,c)=>{const [p,,r]=uv(skin);const e=min(1,max(0,(c+4.2)/9.6));return [p[0]+(r[0]-p[0])*(t===f?0:min(1,l/N/7.2)),p[1]+(r[1]-p[1])*e];};
      for(const s of [1,-1]){const c=[f,g].map(t=>at(t,s)), ps=[G(c[0][0],o(f),c[0][1]),G(c[0][0],h(f),c[0][1]),G(c[1][0],h(g),c[1][1]),G(c[1][0],o(g),c[1][1])], ts=[T(f,o(f)),T(f,h(f)),T(g,h(g)),T(g,o(g))];
        s>0?face(ps.reverse(),ts.reverse()):face(ps,ts);}
      const [c,d,e,m]=[at(f,-1),at(f,1),at(g,1),at(g,-1)]; face([G(c[0],h(f),c[1]),G(d[0],h(f),d[1]),G(e[0],h(g),e[1]),G(m[0],h(g),m[1])],uv('conc'));
      if(lo>-2||low[0]>-2)face([G(m[0],o(g),m[1]),G(e[0],o(g),e[1]),G(d[0],o(f),d[1]),G(c[0],o(f),c[1])],uv('concd'));
      if(!q)face([G(d[0],o(0),d[1]),G(d[0],h(0),d[1]),G(c[0],h(0),c[1]),G(c[0],o(0),c[1])],uv('conc'));
      if(q===N-1)face([G(m[0],o(1),m[1]),G(m[0],h(1),m[1]),G(e[0],h(1),e[1]),G(e[0],o(1),e[1])],uv('conc'));
    }
  };
  // Steel rail with posts along a sloping line.
  const rail=([u,v],[a,b],y,Y,h=1)=>{
    const l=Math.hypot(a-u,b-v), n=max(1,round(l/1.6)), t=.022, o=[-(b-v)/l*t,(a-u)/l*t], at=f=>[u+(a-u)*f,v+(b-v)*f,y+(Y-y)*f];
    const beam=(f,g,e)=>{const [p,q]=[at(f),at(g)];for(const s of [1,-1]){const k=[G(p[0]+o[0]*s,p[2]+e-.05,p[1]+o[1]*s),G(p[0]+o[0]*s,p[2]+e,p[1]+o[1]*s),G(q[0]+o[0]*s,q[2]+e,q[1]+o[1]*s),G(q[0]+o[0]*s,q[2]+e-.05,q[1]+o[1]*s)];face(s>0?k.reverse():k,uv('steel'));}
      face([G(p[0]-o[0],p[2]+e,p[1]-o[1]),G(p[0]+o[0],p[2]+e,p[1]+o[1]),G(q[0]+o[0],q[2]+e,q[1]+o[1]),G(q[0]-o[0],q[2]+e,q[1]-o[1])],uv('steel'));};
    for(const e of [h,h*.55])beam(0,1,e);
    for(let q=0;q<=n;q++){const [a1,b1,c]=at(q/n);sides([a1-.025,a1+.025,b1-.025,b1+.025]).forEach(s=>s.surface(0,s.length,B+c,B+c+h-.05,0,uv('steel')));}
  };
  const text=(s,mid,y,word,size,pitch,d,ink,bold=1.05,deep=0)=>[...word].forEach((c,q)=>{
    if(c===' ')return; const m=mid+((word.length-1)/2-q)*pitch;
    for(const [D,name] of deep?[[d-deep,'concd'],[d,ink]]:[[d,ink]])for(const line of glyphs[c].split('/'))for(const f of signStrips(line,min(bold,/[A-Z]/.test(c)?1.5:.92)))face(f.map(([a,b])=>s.p(m-(a-(c<'a'?5.5:6.6))*size,B+y+(6+b)*size,D)),uv(name));});
  const steps=([u,U1,v,V1],y,Y,axis)=>{ // rises from the first edge of the axis to the second, signs given by order
    const n=max(1,round(abs(Y-y)/.165));
    for(let q=0;q<n;q++){const h=y+(Y-y)*(q+1)/n, f=q/n;
      const r=axis==='v'?[u,U1,v+(V1-v)*f,V1]:axis==='u'?[u+(U1-u)*f,U1,v,V1]:[u,U1-(U1-u)*f,v,V1];
      const S=sides(r), i=axis==='v'?0:axis==='u'?3:1, w=(axis==='v'?V1-v:U1-u)/n;
      S[i].surface(0,S[i].length,B+(q?h-(Y-y)/n:-1),B+h,0,uv('conc')); S[i].cap(0,S[i].length,B+h,-w,0,uv('cream'));}
  };

  // Stone gallery over the glass hall.
  {
    const [u,U1,v,V1,T]=M.stone, LOW=4.4, IN=3.4, S=mass(M.stone,[LOW,LOW,6,7.4],T,'stone',{edge:'steel'});
    const [N,E]=S, l=E.length;
    // The hall stands back. Concrete fins at both ends.
    wall(N,0,N.length,-3,LOW,0,'rawA');
    row(E,.6,l-.02,.45,LOW,-IN,'hall',4,3); wall(E,.6,l,-3,.45,-IN,'conc');
    E.cap(0,l,B+LOW,0,-IN,uv('cream')); bar(E,0,.6,-3,LOW,-IN,-.05,'conc');
    detail(()=>{const n=round((l-.6)/1.5);for(let q=0;q<=n;q++){const a=.6+(l-.62)*q/n;bar(E,max(.6,a-.04),min(l,a+.04),.45,LOW,-IN,-IN+.13,'frame');}});
    // Kerb wall beside the doors that steps out into the court.
    run([U1-1,v+.75],[U1+1.4,v+.75],.25,-2,[1.25,.95]);
    // Two long skylights with flat concrete lids.
    for(const [a,b] of [[7.6,11.4],[17.4,21.2]]){
      const q=[u+1,U1-1.6,a,b]; sides(q).forEach((s,i)=>i%2?wall(s,0,s.length,T-.35,T+.8,0,'conc'):(wall(s,0,s.length,T-.35,T+.25,0,'conc'),row(s,0,s.length,T+.25,T+.8,-.02,'band',2,4)));
      const o=[q[0]-.5,q[1]+.5,a-.5,b+.5]; sides(o).forEach(s=>s.surface(0,s.length,B+T+.8,B+T+1.05,0,uv('concd'))); flat(o,T+1.05,'roof');
      const d=rect(...o).map(([a,b])=>[a,B+T+.8,b]); face(d,uv('concd'));
    }
  }
  // Glass storey: concrete below with the doors, a wide band of glass above.
  {
    const [u,U1,v,V1,T]=M.glass, L=4.4, S=sides(M.glass), [N,E]=S, l=E.length, D=2.6;
    wall(N,0,N.length,-3,L,0,'rawA'); wall(E,D,l,-3,L,0,'rawA');
    // Deep way in under the north corner.
    wall(E,0,D,3,L,0,'rawA'); E.cap(0,D,B+3,0,-2.2,uv('concd')); E.end(D,B-1,B+3,-2.2,0,uv('conc')); 
    put(E,0,D,B+.3,B+3,-2.2,'door'); {const s=strip(N.p(N.length-2.2,0).filter((_,i)=>i!==1),N.p(N.length,0).filter((_,i)=>i!==1)); const q=strip(s.p(s.length,0,-.3).filter((_,i)=>i!==1),s.p(0,0,-.3).filter((_,i)=>i!==1)); q.surface(0,q.length,B-1,B+3,0,uv('conc'));}
    row(N,0,N.length,L,T-.25,-.12,'high',4,3.45); row(E,0,l,L,T-.25,-.12,'high',4,2.6);
    for(const s of [N,E]){s.cap(0,s.length,B+L,-.12,0,uv('conc'));bar(s,0,s.length,T-.25,T,-.4,.12,'frame');bar(s,-.02,.1,L,T-.25,-.12,.02,'frame');bar(s,s.length-.1,s.length+.02,L,T-.25,-.12,.02,'frame');
      detail(()=>{const w=s===N?1.725:1.3,n=round(s.length/w);for(let q=1;q<n;q++)bar(s,s.length*q/n-.035,s.length*q/n+.035,L,T-.25,-.12,.02,'frame');});}
    flat([u,U1,v,V1],T,'roof');
    text(E,l-1.6,3.4,'소마미술관',.036,.5,.05,'name',1.1);
  }
  // Second stone box behind it, with the mast on its roof.
  {
    const S=mass(M.second,[-3,9,5.3,-3],M.second[4],'stone',{edge:'steel'});
    put(S[1],1.2,2.9,B+9.02,B+9.5,.02,'band1');
    const s=sides([20,20.1,4,4.1]); s.forEach(q=>q.surface(0,.1,B+9.2,B+14.6,0,uv('steel')));
    detail(()=>{for(const [h,w] of [[11.6,.9],[12,.6]])sides([20-w,20+w+.1,4.02,4.08]).forEach(q=>q.surface(0,q.length,B+h,B+h+.05,0,uv('steel')));});
  }
  // Concrete terrace south of the stone box, wooden box and rough wall on it.
  {
    const S=mass(M.plinth,[null,-3,-3,null],M.plinth[4],'rawA',{edge:'conc',lip:1,thick:.25}), l=S[0].length;
    wall(S[0],l-1.55+0,l,-3,4.4,0,'rawA'); wall(S[0],l-1.55,l,4.4,6,0,'rawA'); wall(S[0],l-15.5+13.6-2.0,l-1.55,-3,4.4,0,'rawA');
    mass(M.ledge,[null,-3,-3,null],M.ledge[4],'rawA',{edge:'conc',lip:1,thick:.25});
    const W=mass(M.wood,[5,5,5,7],M.wood[4],'wood'); put(W[1],1.3,4,B+5.02,B+7.6,.02,'shutter'); bar(W[1],1.2,4.1,7.6,7.7,0,.08,'frame');
    const R=mass(M.raw,[5,5,-3,6],M.raw[4],'rawA',{edge:'conc',lip:.6}); put(R[1],15.2,17,B+5.02,B+6.2,.02,'band1');
  }
  // Dark metal hall.
  {
    const F=3.6, S=sides(M.zinc), T=M.zinc[4]; S.forEach(s=>{wall(s,0,s.length,-3,F,-.12,'rawA');s.cap(0,s.length,B+F,0,-.12,uv('back'));});
    mass(M.zinc,F,T,'zinc'); 
    const w=S[3]; put(w,4.6,8.2,B+.05,B+2.9,-.09,'shutter'); bar(w,4.4,8.4,2.9,3.05,-.12,.5,'conc');
  }
  // West front: bleached boards over concrete, with the way in.
  {
    const T=M.west[4], S=mass(M.west,[null,null,null,null],T,'bleach'), W=S[3], l=W.length, a=l-6; // entrance at its north end
    wall(W,a,l,3.1,T,0,'bleach'); W.cap(a,l,B+3.1,0,-5,uv('back')); W.end(a,B-1,B+3.1,0,-5,uv('conc')); W.end(l,B-1,B+3.1,-5,0,uv('conc'));
    row(W,a,l,.75,3.1,-5,'hall',3,3); face([W.p(a,B+.75,-5),W.p(l,B+.75,-5),W.p(l,B-.1,.6),W.p(a,B-.1,.6)],uv('plank'));
    wall(W,a-4.2,a,-.1,T,0,'bleach'); wall(W,a-4.2,a,-3,-.1,-.05,'conc');
    const b=a-4.2; wall(W,0,b,3,T,.5,'bleach'); W.cap(0,b,B+3,.5,-.5,uv('back')); W.cap(0,b,B+T,0,.5,uv('zincd')); W.end(b,B+3,B+T,.5,0,uv('back')); W.end(0,B+3,B+T,0,.5,uv('back'));
    row(W,0,b,1.4,3,-.5,'band',2,4.4); W.cap(0,b,B+1.4,-.5,0,uv('conc')); wall(W,0,b,-3,1.4,0,'rawA'); W.end(b,B+1.4,B+3,-.5,0,uv('back')); W.end(0,B+1.4,B+3,0,-.5,uv('back'));
    wall(S[2],0,16,2,T,0,'bleach'); wall(S[1],0,S[1].length,0,T,0,'rawA'); wall(S[0],0,16,-3,3,0,'rawA'); wall(S[0],0,16,3,T,0,'bleach');
    const n=mass(M.notch,[null,null,null,-3],M.notch[4],'rawA',{edge:'conc'}); put(n[3],.4,1.4,B+.1,B+2.4,.02,'door');
    const Q=mass(M.west2,[1.3,1.3,1.3,1.3],M.west2[4],'bleach'); Q.forEach((s,i)=>{if(i!==1){wall(s,0,s.length,-3,1.3,-.35,'rawA');s.cap(0,s.length,B+1.3,0,-.35,uv('back'));}});
    const w=Q[3]; row(w,4.2,11.4,1.9,4.6,.03,'cafe',3,3.6); bar(w,4,4.2,1.7,4.7,0,.16,'zincd');bar(w,11.4,11.6,1.7,4.7,0,.16,'zincd');bar(w,4.2,11.4,4.6,4.7,0,.16,'zincd');bar(w,4.2,11.4,1.7,1.9,0,.16,'zincd');
    // Wall with the name between the entrance and the cafe.
    run([.15,-4.7],[.15,3.4],.3,-3,[2.8,2.8]); const s=strip(P(0,3.4),P(0,-4.7)); text(s,2.6,2.1,'소마미술관',.052,.72,.03,'name',1.05);
    detail(()=>{bar(s,1.6,4.6,.75,1.7,0,.1,'steel');s.surface(1.7,4.5,B+.82,B+1.62,.11,uv('frame'));});
  }
  // South wing and the wings round the inner court.
  {
    const S=mass(M.south,[0,null,2.6,5.9],M.south[4],'bleach'); wall(S[2],0,S[2].length,-3,2.6,-.4,'rawA'); S[2].cap(0,S[2].length,B+2.6,0,-.4,uv('back'));
    row(S[2],3,17,1.2,2.6,-.38,'band',2,4.6); bar(S[2],18.4-.02,18.42,1.2,2.6,-.4,-.37,'conc');
    mass(M.north,[5.2,null,0,null],M.north[4],'rawA',{edge:'conc'}); mass(M.mid,[null,null,null,0],M.mid[4],'rawA',{edge:'conc'});
    flat([16,34,14,34],.1,'water');
    const [n,e,s,w]=sides([16,34,14,34]);
    // Glass passages look at the court.
    for(const [q,l] of [[n,18],[e,20],[s,18],[w,20]]){const p=q.p(q.length,0,0),r=q.p(0,0,0),i=strip([p[0],p[2]],[r[0],r[2]]); row(i,.6,l-.6,.4,3.4,.06,'hall',3,3.1); bar(i,.4,l-.4,3.4,3.55,0,.2,'frame'); bar(i,0,l,-1,.35,0,1.2,'conc');}
  }
  // Wooden cafe on a foot of rubble.
  {
    const T=M.cafe[4], F=DECK, S=mass(M.cafe,F,T,'wood'), [N,E,So,W]=S;
    S.forEach((s,i)=>{const d=i===2?-.05:-.9, c=i===2?0:.85;
      wall(s,i===2?.9:.85,s.length-.85,-3,F-.22,-.85,'rubble'); bar(s,-.08,s.length+.08,F-.22,F,-1,.08,'white');});
    // Eleven tall panes to the street.
    const a=11.5,b=31; N.surface(a-.1,b+.1,B+F+.2,B+F+3.95,.02,uv('frame')); row(N,a,b,F+.3,F+3.85,.04,'cafe',3,3.55);
    for(const [l,r,y,Y] of [[a-.12,b+.12,F+3.85,F+3.97],[a-.12,b+.12,F+.18,F+.3],[a-.12,a,F+.3,F+3.85],[b,b+.12,F+.3,F+3.85]])bar(N,l,r,y,Y,0,.13,'steel');
    detail(()=>{for(let q=1;q<11;q++)bar(N,a+q*(b-a)/11-.03,a+q*(b-a)/11+.03,F+.3,F+3.85,.03,.12,'steel');});
    // Small openings and the door on the side of the deck. So runs from the east end.
    for(const [l,r,y,Y] of [[3,3.5,1,3.2],[6,7,1.3,2.2],[9.4,10.4,1.3,2.2],[20,24,.9,2.6]]){So.surface(l,r,B+F+y,B+F+Y,.03,uv('band0',0,.2));bar(So,l-.08,r+.08,F+Y,F+Y+.08,0,.1,'white');bar(So,l-.08,r+.08,F+y-.08,F+y,0,.1,'white');}
    put(So,14,16,B+F+.02,B+F+2.5,.03,'door'); bar(So,13.7,16.3,2.5+F,2.62+F,0,.9,'zincd');
    bar(W,2.4,2.5,F,T,0,.03,'zincd');
  }
  // Raised way between cafe and gallery, the beam with the name, the ramp to the lawn.
  {
    flat([12,53,-4.6,-1.4],DECK,'pave'); const [,e,,w]=sides([12,53,-4.6,-1.4]); e.surface(0,e.length,B-1,B+DECK,0,uv('concd')); w.surface(0,w.length,B-1,B+DECK,0,uv('conc'));
    for(const a of [1,2.6])bar(w,a-.05,a+.05,DECK,DECK+1,-.05,.05,'steel'); bar(w,0,3.2,DECK+1,DECK+1.06,-.05,.05,'steel');
    const A=-5.6,C=-2.7;
    flat([53,62,A,C],DECK,'pave'); face(rect(53,62,A,C).map(([a,b])=>[a,B+DECK-.3,b]),uv('concd'));
    for(const v of [A,C])run([55.4,v],[62,v],.25,1.75,[3.75,3.75]);
    run([53,C],[55.4,C],.25,1.75,[3.75,3.75]);
    for(const [a,b] of [[56,A+.6],[56,C-.6],[60.4,A+.6],[60.4,C-.6]])sides([a-.22,a+.22,b-.22,b+.22]).forEach(s=>s.surface(0,s.length,B-1,B+DECK-.3,0,uv('conc')));
    // Pier, then the ramp down to the lawn.
    for(const v of [A,C])run([62,v],[64.6,v],.4,-3,[3.95,3.95]);
    flat([62,64.6,A,C],DECK-.02,'pave');
    const E1=86, h=t=>DECK*(1-t)-.15*t; for(let q=0;q<5;q++){const f=q/5,g=(q+1)/5,a=64.6+(E1-64.6)*f,b=64.6+(E1-64.6)*g; face([G(a,h(f),A),G(a,h(f),C),G(b,h(g),C),G(b,h(g),A)],uv('pave'));}
    for(const v of [A,C])run([64.6,v],[E1,v],.25,-3,[3.5,.95]);
    const s=strip(P(55.4,A-.125),P(62,A-.125)); // seen from the street, west is on the right
    text(s,4.95,2.98,'SOMA',.052,.62,.05,'orange',1.3,.05); text(s,2.05,2.95,'소마미술관',.04,.58,.05,'name',1.2,.05);
    detail(()=>text(s,4.6,2.4,'SEOUL OLYMPIC MUSEUM OF ART',.0105,.122,.03,'orange',1.3));
    // Spacers under the beam and the low wall along the street.
    run([64.8,-8.4],[86,-8.4],.3,-3,[.85,1]);
    // Wooden ramp from the street to the cafe.
    const X=63.4,Y0=-.55; flat([53,55.4,-7.8,A],DECK,'plank'); const q=sides([53,55.4,-7.8,A]); q[0].surface(0,2.4,B+DECK-.2,B+DECK,0,uv('plank'));
    face([G(55.4,DECK,-7.8),G(55.4,DECK,A-.13),G(X,Y0,A-.13),G(X,Y0,-7.8)],uv('plank')); face([G(55.4,DECK-.25,-7.8),G(55.4,DECK,-7.8),G(X,Y0,-7.8),G(X,Y0-.25,-7.8)].reverse(),uv('plank'));
    face([G(55.4,DECK-.25,A-.13),G(55.4,DECK-.25,-7.8),G(X,Y0-.25,-7.8),G(X,Y0-.25,A-.13)],uv('back'));
    for(const [a,b,y] of [[53.2,-7.7,DECK],[55.3,-7.7,DECK],[59,-7.7,1.12]])sides([a-.09,a+.09,b-.09,b+.09]).forEach(s=>s.surface(0,s.length,B-1.4,B+y-.1,0,uv('plank')));
    detail(()=>{rail([53.1,-7.72],[55.4,-7.72],DECK,DECK);rail([55.4,-7.72],[X,-7.72],DECK,Y0);rail([55.4,-5.85],[X,-5.85],DECK,Y0);});
    // Stairs beside the glass storey down to the court.
    steps([53,57.6,-2.5,-1.42],.3,DECK,'w'); run([53,-2.45],[57.6,-2.45],.2,-1,[3.4,1.3]);
  }
  // Court: grey paving one step over the lawn.
  {
    const q=[57.7,64.6,-2.4,34]; flat([57.7,64.6,-2.4,34],.3,'pave'); flat([54.4,57.7,5.4,23.4],.3,'pave'); flat([55,57.7,-1.4,1.3],.3,'pave');
    const S=sides(q); for(const i of [0,1,2])S[i].surface(0,S[i].length,B-3,B+.3,0,uv('conc'));
  }
  // Stairs, small terrace with a store under it, and the long ramp in front of the dark hall.
  {
    const T=3.2,[a,b,v,w]=[52,61,34.02,50.5];
    const f=sides([54.6,b,v+3,w]); wall(f[0],0,f[0].length,-3,T+1,0,'rawA'); const m=f[3].length; wall(f[3],m-4,m,-3,T+1,0,'rawA'); f[3].end(m-4,B+T,B+T+1,0,-.25,uv('conc'));
    f[0].cap(0,f[0].length,B+T+1,-.25,0,uv('conc')); f[3].cap(m-4,m,B+T+1,-.25,0,uv('conc'));
    for(const [s,l,o=0] of [[f[0],f[0].length],[f[3],m,m-4]]){const p=s.p(l,0,-.25),r=s.p(o,0,-.25),i=strip([p[0],p[2]],[r[0],r[2]]);i.surface(0,l-o,B+T,B+T+1,0,uv('conc'));}
    flat([54.85,b,v+3.2,w],T,'pave'); put(f[0],2.4,3.5,B+.3,B+2.5,.03,'door'); f[0].surface(1,1.9,B+1,B+2.2,.05,uv('frame'));
    steps([a,54.5,v,v+7],.3,T,'v'); flat([a,54.85,v+7,w],T,'pave');
    const R=[61.2,63.8], v0=v+7, v1=66, y1=.1, h=t=>T+(y1-T)*t;
    flat([b,R[1],v0-3.9,v0],T,'pave'); for(let q=0;q<5;q++){const s=q/5,t=(q+1)/5,c=v0+(v1-v0)*s,d=v0+(v1-v0)*t;face([G(R[0]-.2,h(s),c),G(R[0]-.2,h(t),d),G(R[1],h(t),d),G(R[1],h(s),c)],uv('pave'));}
    run([R[1],v0-3.9],[R[1],v0],.25,-3,[T+.9,T+.9]); run([R[1],v0],[R[1],v1],.25,-3,[T+.9,y1+.8]); run([b,v0-3.9],[R[1],v0-3.9],.25,-3,[T+.9,T+.9]);
    run([R[0]-.1,w],[R[0]-.1,v1],.25,-3,[h((w-v0)/(v1-v0))+.9,y1+.8]);
    run([b-.1,v0],[b-.1,w],.24,-3,[T+.9,h((w-v0)/(v1-v0))+.9]);
    detail(()=>{rail([R[1],v0],[R[1],v1],T+.9,y1+.8,.35);rail([54.7,v+3.1],[b,v+3.1],T+1,T+1,.35);});
  }

  const asset=await pack(k,png), local=q=>rect(...q).map(([a,b])=>[fix(a-x),fix(b-z)]);
  const solid=(q,Y,low=-4)=>({pts:local(q),low:B+low,h:B+Y});
  const coll=[...Object.entries(M).filter(([n])=>!['stone','cafe','west','glass'].includes(n)).map(([,q])=>solid(q,q[4])),
    solid([45,58.6,5.2,23.4],13.3),solid([58.6,62,5.2,23.4],13.3,4.4),solid([57.7,62,5.2,5.8],13.3),
    solid([37,55.5,-1.4,5.2],9),solid([55.5,57.7,1.2,5.2],9),solid([55.5,57.7,-1.4,1.2],9,3),
    solid([5,16,3.4,27.6],5.6),solid([0,5,9.4,27.6],5.6),solid([0,5,3.4,9.4],5.6,3.1),
    solid([16.9,53,-11.1,-4.6],7.4),solid([0,.3,-4.7,3.4],2.8),solid([12,53,-4.6,-1.4],DECK),
    solid([53,62,-5.6,-2.7],DECK,1.8),solid([55.4,62,-5.75,-5.45],3.75,1.75),solid([53,62,-2.85,-2.55],3.75,1.75),solid([62,64.6,-5.75,-5.4],3.95),solid([62,64.6,-2.9,-2.5],3.95),
    solid([64.8,86,-8.55,-8.25],.9),solid([54.6,61,37,50.5],3.2),solid([61,63.9,37.1,41],3.2),solid([57.7,64.6,-2.4,34],.3)];
  // Ramps and stairs as short blocks that rise by small steps.
  for(let q=0;q<14;q++){const f=q/14,g=(q+1)/14;
    coll.push(solid([64.6+21.4*f,64.6+21.4*g,-5.6,-2.7],DECK*(1-(f+g)/2)),solid([61,63.9,41+25*f,41+25*g],3.2-3.1*(f+g)/2),solid([52,54.5,34+7*f,34+7*g],.3+2.9*g),solid([57.6-4.6*g,57.6-4.6*f,-2.5,-1.4],.3+2.1*g),solid([55.4+8*f,55.4+8*g,-7.8,-5.8],DECK-2.95*(f+g)/2));}
  coll.push(solid([53,55.4,-7.8,-5.6],DECK),solid([52,54.6,41,50.5],3.2),solid([64.6,86,-5.72,-5.48],.9),solid([64.6,86,-2.82,-2.58],.9));
  const F=(q,c,low)=>farBlock(local(q),B+q[4],c,low===undefined?-6:B+low);
  const far=[F(M.stone,0xbdb5ab),F(M.second,0xbdb5ab),F(M.glass,0x5c696b),F(M.cafe,0x5e4538),F(M.zinc,0x4d5054),F([45,60.5,23.4,34,6],0x96928b),F([36,50,24.2,48,9.6],0x96928b),F([0,16,8,48,5.6],0x84694f),F([16,36,34,48,6.3],0x84694f),F([16,45,8,14,5.3],0x96928b)];
  return {asset,coll,far};
}
