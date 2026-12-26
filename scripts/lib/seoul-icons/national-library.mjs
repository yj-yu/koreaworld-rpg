// National Library of Korea, Banpo-daero, Seocho-gu: main building and
// librarian training hall (1988), deposit building (2000) and digital library
// (2009).
// Sources: OpenStreetMap ways 256787242 and 301887161 with the mapped lots
// (plans), the library's own facility pages (storeys and use) and about
// twenty photographs on Wikimedia Commons, taken from the lawn, the road
// between the buildings, Banpo-daero and the street to the north. Colours and
// plan of the roofs are from an aerial view of January 2026.
// Estimates: every height (read from photographs against a bay of 8.6 m and
// doors), the north, south and west sides of the main building (drawn like the
// front), the height of the plant rooms on its roof (from their shadow), the south side of the training hall, most of the deposit
// building, the block between them, and the west end of the digital library.
// The lawn over the underground halls is the ground of the map. The library's
// emblem and its banners are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,round,hypot,ceil}=Math;
// Roof of the main building: centre, the way along the front (north to south) and out of it.
const C=[2200.2,7640.8], F=[.3523,.9359], E=[.9359,-.3523], W=89.7, D=62.7;
const M=(s,t)=>[0,1].map(i=>C[i]+F[i]*(s-W/2)+E[i]*(D/2-t));
const rect=(a,b,t,T,c=0)=>c?[M(a+c,t),M(b-c,t),M(b,t+c),M(b,T-c),M(b-c,T),M(a+c,T),M(a,T-c),M(a,t+c)]:[M(a,t),M(b,t),M(b,T),M(a,T)];
// Plant rooms on the roof, metres along the front and in from it, and their height over the terrace.
const PLANT=[[20.5,17],[30,17],[30,28],[57,28],[57,16],[67,16],[67,44.5],[20.5,44.5]], ROOMS=37.6;
const OUT=4.5, BODY=rect(OUT,W-OUT,OUT,D-OUT,1.5), ROOF=rect(0,W,0,D,1.7);
// Training hall, block in the middle, link to the main building, deposit building.
const HALL=[[2303.1,7667.4],[2320.3,7712.6],[2289,7724.4],[2271.8,7679.3]];
const MID=[[2273.9,7684.5],[2284.6,7712.7],[2239.6,7730],[2228.9,7701.8]];
const LINK=[[2232.8,7668.2],[2243.6,7696.4],[2229.4,7701.9],[2218.6,7673.6]];
const STORE=[[2218.3,7704.7],[2232.1,7740.9],[2161.6,7767.8],[2147.7,7731.4]];
// Digital library: u metres from the west, t metres from the lawn to the north.
const LU=58.6, LT=30.6;
const P=(u,t)=>[2238.4+u*.99997-t*.378,7578.9+u*.0077-t*(.99+.0001*u)];
const WING=[[2297.1,7579.4],[2305.6,7606.4],[2295.6,7609.6],[2287.1,7582.6]];

export function place(heightAt) {
  const [x,z]=C, g=heightAt(x,z), at=pts=>pts.map(p=>p.map(fix));
  return {
    id:'national-library',name:'국립중앙도서관',english:'National Library of Korea',gu:'서초구',x,z,
    // Terrace of the main building, floor of the training hall, lawn, doors of the digital library.
    base:fix(41.5-g), south:fix(41.2-g), lawn:fix(39.5-g), door:fix(37.2-g),
    h:fix(79.3-g), r:146, tile:'4_15',
    // A house on the open lawn: photographs show grass there, and the map has none.
    hidden:[{index:38,key:'5508fd8f3b090460ac2c2c39dac0b5c09ccdf58a18533f0040ff88ccd0098c2c'}],
    parcels:[
      {index:104,was:24.5,h:9,tint:[182,180,172],at:[2232.59,7714.99],
        key:'36467a2d9732bff63b35dda2a0f073ce31fea658f226f27fa858f2d3627dcd26',pts:at([[2299,7684],[2307,7706],[2291,7712],[2283,7690]])},
      {index:105,was:12,h:6,tint:[150,150,120],at:[2262.3,7564],
        key:'4bfba5ae1fb42e51986a5097afb9f5ed11e635d1071a009438e5297f56fba0a0',pts:at([P(22,20),P(50,20),P(50,26),P(22,26)].reverse())},
      {index:107,was:12.6,h:22,tint:[190,186,176],at:[2200.2,7640.8],
        key:'265e24cb82753a693026c69279be00568dadeccff116894d21dd7ededd744293',pts:at(rect(14,W-14,14,D-14))},
    ],
    pins:[
      {x:fix(M(W/2,0)[0]),z:fix(M(W/2,0)[1]),h:36,name:'국립중앙도서관',english:'National Library of Korea'},
      {x:fix(P(52,14)[0]),z:fix(P(52,14)[1]),h:18,name:'국립중앙도서관 디지털도서관',english:'National Digital Library'},
    ],
  };
}

const glyphs={
  국:'21 a1 a4/06 c6/66 68/29 a9 ac',립:'11 71 73 13 16 76/b0 b7/28 2c bc b8/2a ba',중:'21 a1/61 25/61 a5/07 c7/67 68/58 88 9a 8c 5c 4a 58',
  앙:'31 51 62 64 55 35 24 22 31/a0 a6/a3 d3/57 87 99 8b 5b 49 57',도:'a1 21 26 a6/66 6a/0a ca',서:'41 17/41 77/d0 db/94 d4',
  관:'11 71 74/43 46/16 86/b0 b8/b4 d4/28 2b bb',디:'71 11 19 79/b0 bb',지:'11 81/41 43 0a/43 8a/c0 cb',털:'61 11 16 66/14 64/b0 b6/74 b4/28 b8 ba 2a 2c bc',
  사:'41 08/44 79/a1 ab/a5 d5',연:'31 51 62 65 56 36 25 22 31/b0 b7/82 b2/84 b4/28 2b bb',수:'61 16/61 b6/08 c8/68 6c',
};

export async function build(site) {
  const k=kit(site,[['wall',[196,191,179]],['trim',[205,201,191]],['shade',[118,116,111]],['sign',[50,68,118],[112,132,186]],['step',[158,155,148]],['slate',[72,77,84]],['white',[202,204,202]],['iron',[96,99,101]],['mull',[126,140,146],[14,16,18]]],.62,512);
  const {cell,uv,png,strip,roof,face,put,box,tiled,detail}=k, {x,z}=site;
  const pt=(name,u,v)=>uv(name,u,u,1-v,1-v)[0];
  const sides=ring=>ring.map((p,i)=>strip(p,ring[(i+1)%ring.length]));

  // Pale granite, 8 by 6 m: courses of 0.75 m, slabs of 0.6 m, uneven tone.
  const slabs=(cols,rows,tone,spread)=>(u,v,i,j)=>{
    const w=v*rows+.5, row=floor(w)%rows, a=u*cols+(row%2)*.5, c=floor(a)%cols;
    const joint=w-floor(w)<.07||a-floor(a)<.075, h=hash(c+7,row+3), warm=hash(c+31,row+11)>.86?-7:0;
    return pair(tone.map((q,n)=>(q+warm*n*.5)*(1-spread+spread*1.6*h)*(joint?.9:1)*(.985+.03*hash(i,j))),[4,4,4]);
  };
  cell('stone',0,0,200,152,slabs(13,8,[203,197,183],.035));
  // Greyer granite of the training hall and the digital library, 9 by 6 m.
  cell('granite',0,156,200,120,slabs(9,6,[184,181,173],.045));
  const sky=v=>mix([134,154,152],[78,98,100],v);
  // Glass between two piers over two storeys, 7.1 by 9.2 m.
  for(let n=0;n<3;n++)cell('bay'+n,204+n*80,0,76,100,(u,v,i,j)=>{
    const c=u*6, r=v*8, q=floor(c), w=floor(r), bar=c-q<.09||r-w<.09, vent=(w===2||w===6)&&q%2===(n%2);
    let day=mix(sky(v),[166,182,180],.55*hash(floor(v*5+u*2+n),n+4)*(1-v));
    if(w===1||w===5)day=mix(day,[70,92,104],.2);
    if(vent&&c-q<.55)day=[44,54,60];
    const lit=hash(n*5+(w>3?2:0),floor(q/3)+9)>.68;
    return pair(bar?[136,146,146]:day,bar?[13,15,17]:lit?mix([206,206,186],[112,112,98],(v*2)%1):[8,12,16]);
  });
  // Row of windows of one storey, 8.6 by 2.1 m.
  for(let n=0;n<3;n++)cell('row'+n,204,104+n*30,160,26,(u,v,i,j)=>{
    const c=u*8, q=floor(c), bar=c-q<.06||j<1, vent=v>.55&&q%2===0;
    let day=mix(sky(v*.8),[42,58,68],v<.35?.55:.12);
    if(vent&&c-q<.6)day=c-q<.36?[40,48,54]:[150,162,166];
    return pair(bar?[126,138,138]:day,bar?[12,14,16]:hash(floor(q/2)+n*7,3)>.62?mix([214,210,184],[126,122,102],v):[8,11,15]);
  });
  // Dark glass of the ground floor, 7.1 by 7.2 m.
  cell('lobby',368,104,100,88,(u,v,i,j)=>{
    const c=u*6, r=v*6, bar=c-floor(c)<.07||r-floor(r)<.06;
    return pair(bar?[84,94,96]:mix([42,54,60],[26,34,36],hash(floor(c),floor(r))*.7+v*.3),bar?[14,14,12]:mix([62,60,50],[136,124,96],v*(.6+.4*hash(floor(c),3))));
  });
  cell('doors',368,196,100,44,(u,v,i,j)=>{
    const c=u*8, f=c-floor(c), bar=f<.1||f>.92||v<.06||v>.95||v>.2&&v<.24;
    return pair(bar?[142,146,144]:v>.58&&v<.63?[150,134,70]:mix([52,64,66],[30,38,40],v),bar?[30,28,24]:mix([224,206,162],[150,132,98],v));
  });
  cell('grass',0,280,124,124,(u,v,i,j)=>{
    const t=.5*hash(i>>1,j>>1)+.3*hash(i>>3,j>>3)+.2*hash(i,j);
    return pair(mix([74,86,50],[106,112,68],t),[3,4,3]);
  });
  cell('roof',128,280,100,60,(u,v,i,j)=>pair([146,146,140].map(q=>q*(i%16===0?.88:.95+.07*hash(i>>2,j>>2))),[3,3,4]));
  // Roofs: pale waterproofing with stains, green paint, brown grit. 12 by 7 m.
  const coat=(tone,spread)=>(u,v,i,j)=>pair(tone.map(q=>q*(1-spread+spread*(.9*hash(i>>4,j>>4)+.7*hash(i>>2,j>>2)+.4*hash(i,j)))*(i%36===0?.94:1)),[4,4,4]);
  cell('pale2',276,444,76,42,coat([206,203,195],.1));
  cell('green',356,444,76,42,coat([88,142,112],.12));
  cell('grit',436,444,60,42,coat([150,121,94],.16));
  // Glass of the digital library: long panes with bright rails, 12 by 10 m.
  for(let n=0;n<2;n++)cell('pane'+n,232+n*128,280,124,124,(u,v,i,j)=>{
    const r=v*10, c=u*6+(n?.5:0), rail=r-floor(r)<.12, seam=c-floor(c)<.03;
    const day=mix([92,108,118],[56,68,76],.5*hash(floor(c)+n*9,floor(r))+.5*v);
    const lit=hash(floor(c/3)+n*4,floor(r/3)+2)>.6;
    return pair(rail?[156,168,174]:seam?[60,76,88]:day,rail?[14,16,17]:lit?mix([190,182,150],[120,112,90],(v*3)%1):[8,12,17]);
  });
  cell('louvre',128,344,60,60,(u,v,i,j)=>pair(j%6<3?[136,140,140]:[52,55,56],[5,5,5]));
  // Entrance glass of the training hall, 13.6 by 8.8 m.
  cell('hall',0,408,124,84,(u,v,i,j)=>{
    const c=u*14, bar=c-floor(c)<.12||v>.38&&v<.4||v>.68&&v<.71||v>.84&&v<.855&&u*7%1>.2;
    return pair(bar?[116,122,118]:mix([62,76,86],[28,34,35],v),bar?[18,17,14]:mix([140,128,100],[188,166,122],v));
  });
  cell('wood',128,408,60,40,(u,v,i,j)=>pair([112,76,60].map(q=>q*(j%5===0?.66:.94+.08*hash(j,3))),[6,3,2]));
  // Light metal panels, 4 by 3 m.
  cell('metal',128,452,100,40,(u,v,i,j)=>pair([190,193,192].map(q=>q*(i%24===0||j%18===0?.84:.98+.03*hash(i>>3,j>>3))),[5,5,6]));
  cell('win',232,408,40,60,(u,v,i,j)=>pair(i<2||i>33||j<2||j>53?[60,62,62]:mix([100,116,124],[50,60,66],v),[9,12,16]));
  cell('strip',276,408,124,30,(u,v,i,j)=>pair(i%15<1||j===17||j<1?[66,74,78]:mix([112,136,146],[58,76,84],v),i%15<1?[9,10,11]:floor(i/30)%3===1?mix([214,206,174],[130,122,98],v):[9,12,16]));

  // Cladding on the grid of its drawing. y in metres over the base o.
  const clad=(s,l,r,y,Y,d,o,name='stone',w=8,h=6)=>{
    for(let a=l;a<r-.01;){const u=floor(a/w+1e-6)*w, e=min(r,u+w);
      for(let b=y;b<Y-.01;){const v=floor(b/h+1e-6)*h, t=min(Y,v+h); put(s,a,e,o+b,o+t,d,name,(a-u)/w,(e-u)/w,(b-v)/h,(t-v)/h); b=t;}
      a=e;}
  };
  const text=(s,mid,y,word,size,pitch,d,ink,back,bold=.95)=>{
    const n=[...word].length;
    [...word].forEach((c,q)=>{const m=mid+(n-1)/2*pitch-q*pitch;
      for(const [dd,name] of back?[[d-.32,back],[d,ink]]:[[d,ink]])for(const line of glyphs[c].split('/'))for(const f of signStrips(line,bold))
        face(f.map(([a,b])=>s.p(m-(a-6.6)*size,y+(6.3+b)*size,dd)),uv(name));});
  };
  const steps=(s,l,r,d,y,n,rise=.15,run=.34,side=.34)=>{
    for(let q=1;q<=n;q++){const a=l-q*side, b=r+q*side, e=d+q*run, Y=y-q*rise;
      s.surface(a,b,Y-(q===n?3:.15),Y,e,uv('step')); s.cap(a,b,Y,e-run,e,uv('trim'));
      if(side){s.end(a,Y-(q===n?3:.15),Y,d,e,uv('shade')); s.end(b,Y-(q===n?3:.15),Y,e,d,uv('shade')); if(q>1){s.cap(a,a+side,Y,d,e-run,uv('step')); s.cap(b-side,b,Y,d,e-run,uv('step'));}}
    }
    s.surface(l,r,y-.15,y,d,uv('step'));
  };

  // Main building. Heights over the terrace.
  {
    const B=site.base, G=7.2, S2=16.4, W5=18.5, B6=20.7, W6=23.4, U=25.4, BAY=8.6, IN=1.6;
    const at=B, S=sides(BODY);
    const elevation=(s,bays,front)=>{
      const l=s.length, w=(bays+.88)*BAY, a=(l-w)/2, b=l-a, m=.44*BAY;
      for(const [p,q] of [[0,a],[b,l]])clad(s,p,q,-6,U,0,at);
      s.end(a,at-6,at+B6,0,-IN,uv('wall')); s.end(b,at-6,at+B6,-IN,0,uv('wall'));
      const cols=Array.from({length:bays+1},(_,i)=>a+m+i*BAY);
      for(const c of cols){
        clad(s,c-.75,c+.75,-6,B6,0,at); s.end(c-.75,at-6,at+B6,-IN-1.8,0,uv('wall')); s.end(c+.75,at-6,at+B6,0,-IN-1.8,uv('shade'));
      }
      const gaps=[[a,cols[0]-.75],...cols.slice(1).map((c,i)=>[cols[i]+.75,c-.75]),[cols[bays]+.75,b]];
      gaps.forEach(([p,q],i)=>{
        const f=min(1,(q-p)/7.1), pick=n=>floor(hash(i+n,bays+(front?2:7))*3), door=front&&i>=3&&i<=5, low=front&&i>5||!front;
        put(s,p,q,at+G,at+S2,-IN,'bay'+pick(1),0,f);
        clad(s,p,q,S2,W5,-IN+.15,at); s.cap(p,q,at+S2,-IN+.15,-IN,uv('shade')); s.cap(p,q,at+W5,-IN,-IN+.15,uv('trim'));
        put(s,p,q,at+W5,at+B6,-IN,'row'+pick(3),0,f*.83);
        // The ground floor stands further back.
        s.cap(p,q,at+G,-IN,-IN-1.8,uv('shade'));
        put(s,p,q,at,at+G,-IN-1.8,'lobby',0,f);
        if(i===0)s.end(a,at,at+G,-IN,-IN-1.8,uv('wall')); if(i===gaps.length-1)s.end(b,at,at+G,-IN-1.8,-IN,uv('wall'));
        if(low){clad(s,p,q,2.5,3.2,-IN-1.5,at);s.cap(p,q,at+2.5,-IN-1.5,-IN-1.8,uv('shade'));s.cap(p,q,at+3.2,-IN-1.8,-IN-1.5,uv('trim'));}
        if(door){
          // Porch of light metal, with glass doors in it.
          box(s,p+.25,q-.25,at+2.85,at+3.2,-IN-1.8,.5,'white');
          for(const e of [p+.25,q-.55])box(s,e,e+.3,at,at+2.85,-IN-1.8,.3,'white');
          put(s,p+.55,q-.55,at,at+2.85,-IN-.9,'doors');
          detail(()=>{for(let e=p+1.2;e<q-1;e+=1.6)s.cap(e,e+.3,at+2.84,-.4,-.7,uv('light'));});
        }
        if(front)detail(()=>{for(const g of [G+4.6])box(s,p,q,at+g-.05,at+g+.05,-IN,-IN+.1,'mull');
          for(let e=1;e<6&&f>.9;e++){const c=p+(q-p)*e/6;box(s,c-.035,c+.035,at+G,at+S2,-IN,-IN+.12,'mull');}});
      });
      // Long balcony band under the windows of the sixth floor.
      clad(s,a,b,B6,W6,1,at); s.cap(a,b,at+B6,1,-IN,uv('shade')); s.cap(a,b,at+W6,-.6,1,uv('trim'));
      s.end(a,at+B6,at+W6,1,0,uv('wall')); s.end(b,at+B6,at+W6,0,1,uv('wall'));
      const n=round(w/BAY); for(let q=0;q<n;q++)put(s,a+w*q/n,a+w*(q+1)/n,at+W6,at+U,-.6,'row'+floor(hash(q,bays)*3));
      s.end(a,at+W6,at+U,0,-.6,uv('wall')); s.end(b,at+W6,at+U,-.6,0,uv('wall')); s.cap(a,b,at+U,0,-.6,uv('shade'));
      return [a,b,cols];
    };
    const [a,b,cols]=elevation(S[0],7,true);
    elevation(S[2],4,false); elevation(S[4],7,false); elevation(S[6],4,false);
    for(const i of [1,3,5,7])clad(S[i],0,S[i].length,-6,U,0,at);
    // Floor of the recess, terrace and the stairs in front of three bays.
    for(const i of [0,2,4,6]){const s=S[i], l=s.length, d=i?.6:2.5; s.cap(0,l,at,-IN-1.8,d,uv('step'));
      clad(s,0,l,-6,0,d,at); s.end(0,at-6,at,d,0,uv('wall')); s.end(l,at-6,at,0,d,uv('wall'));}
    {const s=S[0], l=cols[2]-.9, r=cols[5]+.9; steps(s,l,r,2.5,at,12,.15,.3,0);
      for(const [p,q] of [[l-.5,l],[r,r+.5]])box(s,p,q,at-6,at+.12,2.1,6.2,'wall');
      // Low wall along the edge of the terrace, beside the stairs.
      for(const [p,q] of [[0,l-.5],[r+.5,s.length]]){clad(s,p,q,0,.75,2.5,at);s.cap(p,q,at+.75,2.2,2.5,uv('trim'));const w=strip(s.p(q,0,2.2).filter((_,i)=>i!==1),s.p(p,0,2.2).filter((_,i)=>i!==1));w.surface(0,q-p,at,at+.75,0,uv('wall'));}
      detail(()=>{for(const c of [l+7,r-7])for(let q=0;q<2;q++){const o=c+q*.9;for(const e of [0,3.3])box(s,o,o+.05,at-e*.5-.1,at-e*.5+.9,2.5+e,2.55+e,'pale');
        face([s.p(o,at+.9,2.5),s.p(o,at-.75,5.85),s.p(o+.05,at-.75,5.85),s.p(o+.05,at+.9,2.5)].reverse(),uv('pale'));}});
      // Three flag poles by the north end, without flags.
      for(const e of [6.8,8.4,10]){box(s,e,e+.12,at-3,at+10,4,4.12,'pale');}
    }
    // Soffit between the walls and the edge of the roof.
    BODY.forEach((p,i)=>{const j=(i+1)%8; face([p,BODY[j],ROOF[j],ROOF[i]].map(([a,b])=>[a,at+U,b]).reverse(),uv('shade'));});
    const R=sides(ROOF);
    R.forEach(s=>{const l=s.length;
      clad(s,0,l,U,28.35,0,at); clad(s,0,l,28.75,33.1,.18,at);
      s.surface(0,l,at+28.3,at+28.8,-.45,uv('dark')); s.cap(-.1,l+.1,at+28.35,-.5,0,uv('trim')); s.cap(-.07,l+.07,at+28.75,.18,-.5,uv('shade'));
      s.cap(-.07,l+.07,at+33.1,-.6,.18,uv('trim'));
    });
    const inner=rect(.6,W-.6,.6,D-.6,1.45); sides([...inner].reverse()).forEach(s=>s.surface(0,s.length,at+32.1,at+33.1,0,uv('wall')));
    // Roof deck in panels, with plant rooms that stay under the parapet.
    const deck=(a,b,t,T,y,name='pale2')=>{const q=[M(a,t),M(a,T),M(b,T),M(b,t)].map(([u,v])=>[u,y,v]);face([q[0],q[3],q[2],q[1]].reverse(),uv(name));};
    for(let i=0;i<6;i++)for(let j=0;j<4;j++)deck(1.2+i*(W-2.4)/6,1.2+(i+1)*(W-2.4)/6,1.2+j*(D-2.4)/4,1.2+(j+1)*(D-2.4)/4,at+32.1);
    // Plant rooms round a small yard that opens to the front.
    const L=PLANT.map(([s,t])=>M(s,t)), top=at+ROOMS;
    sides(L).forEach(s=>{tiled(s,0,s.length,at+32.1,top+.2,0,'stone',8,6);s.cap(0,s.length,top+.2,-.3,0,uv('trim'));});
    deck(20.5,67,28,44.5,top,'green'); deck(20.5,30,17,28,top,'green'); deck(57,67,16,28,top,'green');
    for(const p of [22,63])for(const s of sides(rect(p,p+.1,5,5.1)))s.surface(0,.1,at+32,at+35.6,0,uv('iron'));
    text(R[0],R[0].length/2,at+31.05,'국립중앙도서관',.235,3.72,.62,'sign','ink');
  }

  // Training hall: a closed granite block with a deep splayed entrance.
  {
    const A=site.south+.9, H=13, S=sides(HALL), [e,s,w,n]=S, gr=(q,l,r,y,Y,d=0)=>clad(q,l,r,y,Y,d,A,'granite',9,6);
    const windows=(q,m0,m1,step,y,Y,wide,d=.3)=>{ // a wall with a row of narrow windows
      let c=m0; for(let o=m0+step/2;o+wide/2<m1;o+=step){gr(q,c,o-wide/2,y,Y);q.end(o-wide/2,A+y,A+Y,0,-d,uv('shade'));put(q,o-wide/2,o+wide/2,A+y,A+Y,-d,'win');q.end(o+wide/2,A+y,A+Y,-d,0,uv('wall'));
        q.cap(o-wide/2,o+wide/2,A+Y,0,-d,uv('shade'));q.cap(o-wide/2,o+wide/2,A+y,-d,0,uv('trim'));c=o+wide/2;} gr(q,c,m1,y,Y);
    };
    const l=n.length, a=l/2-10.4, b=l/2+10.4, h=8.8, g=5;
    gr(n,0,a,-5,H); gr(n,b,l,-5,H); gr(n,a,b,h,H); gr(n,a,b,-5,-.0);
    const q=(m,d)=>{const p=n.p(m,0,d);return [p[0],p[2]];};
    // Return, small shelf, slanted wall, on either side of the glass.
    for(const run of [[[a,0],[a,-1.6],[a+3.4,-g]].map(p=>q(...p)),[[b-3.4,-g],[b,-1.6],[b,0]].map(p=>q(...p))])
      for(let i=0;i<2;i++){const t=strip(run[i],run[i+1]);clad(t,0,t.length,0,h,0,A,'granite',9,6);}
    put(n,a+3.4,b-3.4,A,A+h,-g,'hall');
    n.cap(a,b,A+h,0,-g,uv('dark')); n.cap(a,b,A,-g,0,uv('step'));
    detail(()=>{for(let i=0;i<5;i++)for(const d of [-1.4,-3.4])n.cap(a+4.4+i*3,a+4.7+i*3,A+h-.02,d,d-.3,uv('light'));
      for(let i=0;i<=7;i++){const c=a+3.4+i*2;box(n,c-.04,c+.04,A,A+h,-g,-g+.14,'mull');}
      box(n,a+3.4,b-3.4,A+2.55,A+2.7,-g,-g+.16,'mull');});
    steps(n,a+1.5,b-1.5,0,A,8,.15,.3,.34);
    for(const o of [e,s,w]){const L=o.length;gr(o,0,L,-5,3.2);if(o===w)gr(o,0,L,3.2,H);else{windows(o,0,L,L/9,3.2,5,1.1);gr(o,0,L,5,7.6);windows(o,0,L,L/9,7.6,9.6,1.1);gr(o,0,L,9.6,H);}}
    S.forEach(o=>box(o,-.05,o.length+.05,A+H,A+H+.18,-.4,.08,'trim'));
    face([HALL[3],HALL[2],HALL[1],HALL[0]].map(([u,v])=>[u,A+H,v]),uv('green'));

    // Middle block, lower.
    const m=sides(MID); for(const i of [1,3]){const o=m[i], L=o.length;gr(o,0,L,-5,2.8);for(let c=0,N=round(L/10);c<N;c++){const p=L*c/N+1,r=L*(c+1)/N-1;gr(o,p-1,p,2.8,5);gr(o,r,r+1,2.8,5);put(o,p,r,A+2.8,A+5,-.3,'strip',0,.7);o.cap(p,r,A+2.8,-.3,0,uv('trim'));o.cap(p,r,A+5,0,-.3,uv('shade'));}gr(o,0,L,5,10);}
    gr(m[2],0,m[2].length,-5,10); m.forEach(o=>box(o,0,o.length,A+10,A+10.18,-.4,.08,'trim'));
    face([MID[3],MID[2],MID[1],MID[0]].map(([u,v])=>[u,A+10,v]),uv('green'));
    // Link over the road, on four legs, clear of the lane.
    const k2=sides(LINK); for(const i of [0,2]){const o=k2[i],L=o.length;gr(o,0,L,5,6.2);gr(o,0,L,8.2,9.4);for(let c=0;c<3;c++)put(o,L*c/3,L*(c+1)/3,A+6.2,A+8.2,-.02,'strip',0,.8);}
    face([LINK[3],LINK[2],LINK[1],LINK[0]].map(([u,v])=>[u,A+9.4,v]),uv('green')); face(LINK.map(([u,v])=>[u,A+5,v]),uv('shade'));
    for(const e of [11,27])for(const i of [0,2]){const c=i?k2[2].length-e:e;box(k2[i],c-.4,c+.4,A-5,A+5,-1.4,-.6,'wall');}

    // Deposit building: piers and light beams to the north, small windows elsewhere.
    const T=sides(STORE), H2=12;
    const o=T[3], L=o.length, N=10;
    put(o,0,L,A+H2-2,A+H2,-1.2,'metal'); clad(o,0,L,H2-1.6,H2,.05,A,'granite',9,6); o.cap(0,L,A+H2-1.6,.05,-1.2,uv('shade'));
    for(let c=0;c<=N;c++){const p=(L-1.7)*c/N;gr(o,p,p+1.7,-5,H2-1.6);o.end(p,A-5,A+H2-1.6,-1.2,0,uv('wall'));o.end(p+1.7,A-5,A+H2-1.6,0,-1.2,uv('shade'));
      if(c<N){const r=(L-1.7)*(c+1)/N, gate=c===3||c===4;
        put(o,p+1.7,r,A-5,A,-1.2,'granite',0,.6);
        if(gate)put(o,p+1.7,r,A,A+3.6,-1.2,'louvre'); else {put(o,p+1.7,r,A,A+1,-1.2,'granite',0,.6,0,.2);put(o,p+1.7,r,A+1,A+3.6,-1.2,'strip',0,.45);}
        put(o,p+1.7,r,A+3.6,A+4.8,-1.2,'metal'); put(o,p+1.7,r,A+4.8,A+7.2,-1.2,'strip',.3,.75); put(o,p+1.7,r,A+7.2,A+8,-1.2,'metal',0,1,0,.4); put(o,p+1.7,r,A+8,A+10.4,-1.2,'strip',.1,.55);
        for(const y of [4.9,6.3,7.7,9.1])box(o,p+1.7,r,A+y,A+y+.4,-1.2,-.35,'white');}}
    for(const i of [0,1,2]){const v=T[i],L=v.length,c=i===1?18:9;gr(v,0,L,-5,2.4);windows(v,0,L,L/c*2,2.4,3.6,2.4);gr(v,0,L,3.6,7.4);windows(v,0,L,L/c,7.4,9.3,1);gr(v,0,L,9.3,H2);}
    T.forEach(v=>box(v,-.05,v.length+.05,A+H2,A+H2+.18,-.4,.08,'trim'));
    for(let i=0;i<3;i++){const g=(f,t)=>[0,1].map(j=>STORE[0][j]+(STORE[3][j]-STORE[0][j])*f+(STORE[1][j]-STORE[0][j])*t);
      face([g(i/3,0),g((i+1)/3,0),g((i+1)/3,1),g(i/3,1)].map(([u,v])=>[u,A+H2,v]),uv(i?'grit':'green'));}
    // Low passage between the two.
    const J=[[2219.2,7707],[2229.7,7703.1],[2233.4,7712.8],[2222.9,7716.8]].slice(); const j=sides([J[0],J[1],J[2],J[3]]); for(const i of [0,2])gr(j[i],0,j[i].length,-5,4);
    face([J[0],J[3],J[2],J[1]].map(([u,v])=>[u,A+4,v]),uv('roof'));
  }

  // Digital library. Heights over the lawn; the grass climbs from t=0 to the crest.
  {
    const Y=site.lawn, CR=19, TOP=12.8, PK=15.2, NO=LT+2.6, TE=5.8, door=site.door-Y;
    const h=t=>t<CR?t*TOP/CR:TOP+(t-CR)*(PK-TOP)/(LT-CR);
    const X=(u,t,y)=>{const [a,b]=P(u,t);return [a,Y+y,b];}, over=(u,t,up=0)=>X(u,t,h(t)+up);
    // Surface on the slope between u,U and t,T, drawn every w metres.
    const lay=(u,U,t,T,name,w,up=0)=>{const f=hypot(1,TOP/CR), r=t<CR?f:1, H=w/r;
      for(let a=u;a<U-.01;a+=w)for(let b=t;b<T-.01;b+=H){const c=min(U,a+w),e=min(T,b+H),p=(c-a)/w,q=(e-b)/H;
        face([over(a,b,up),over(c,b,up),over(c,e,up),over(a,e,up)],[pt(name,0,0),pt(name,p,0),pt(name,p,q),pt(name,0,q)]);}};
    // Upright wall under the slope at u; out is +1 to the east, -1 to the west.
    const cheek=(u,t,T,low,out,name,w,hh,up=0)=>{
      for(let a=t;a<T-.01;){const e=min(T,a+w,a<CR?CR:T), H0=h(a)+up,H1=h(e)+up;
        for(let y=low;y<max(H0,H1)-.01;y+=hh){const y1=y+hh;
          // Clip the panel to the slope, whose upper edge rises to the north.
          const c=(v)=>H1-H0<.01?e:a+(e-a)*min(1,max(0,(v-H0)/(H1-H0)));
          const poly=[]; const push=(t,y)=>{if(!poly.some(p=>Math.abs(p[0]-t)<.02&&Math.abs(p[1]-y)<.02))poly.push([t,y]);};
          if(H1<=y+.02)continue;
          push(c(y),y); push(e,y); push(e,min(y1,H1)); if(H1>y1)push(c(y1),y1); if(H0>y)push(a,min(y1,H0));
          for(let i=1;i+1<poly.length;i++){const tri=[poly[0],poly[i],poly[i+1]]; if(out<0)tri.reverse();
            const area=(tri[1][0]-tri[0][0])*(tri[2][1]-tri[0][1])-(tri[2][0]-tri[0][0])*(tri[1][1]-tri[0][1]); if(Math.abs(area)<.02)continue;
            face(tri.map(([t,v])=>X(u,t,v)),tri.map(([t,v])=>pt(name,(t-a)/w,(v-y)/hh)));}
        } a=e;}
    };
    const E0=LU-3.2, CUT=[10.6,18.2], CT=11.6;    // glass strip on the east edge; the balconies are cut into the grass
    lay(CUT[1]+.9,E0,-3,CR,'grass',10); lay(CUT[0]-2,CUT[1]+.9,CT,CR,'grass',10);
    lay(0,LU,CR,NO,'metal',6,.0);
    lay(E0,LU,-3,CR,'metal',3.2,.25);
    { // inner edge of the strip, seen from the west
      for(const [u,o] of [[E0,-1]])face([X(u,-3,h(-3)),X(u,CR,TOP),X(u,CR,TOP+.25),X(u,-3,h(-3)+.25)],uv('white'));
      face([over(E0,CR,.25),over(LU,CR,.25),over(LU,CR),over(E0,CR)].reverse(),uv('white'));
    }
    // Fascia and soffit of the roof, open on the east and the north.
    const G=LU-2.4, TH=1.1, slope=[[-3,-TH],[CR,-TH],[NO,-TH]];
    for(let i=0;i<2;i++){const [t]=slope[i],[T]=slope[i+1], up=i?0:.25;
      face([X(LU,t,h(t)-TH),X(LU,T,h(T)-TH),X(LU,T,h(T)+up),X(LU,t,h(t)+up)].reverse().map((p,i,q)=>q[3-i]),uv('metal'));
      face([X(G,t,h(t)-TH),X(G,T,h(T)-TH),X(LU,T,h(T)-TH),X(LU,t,h(t)-TH)],uv('shade'));}
    face([X(LU,NO,h(NO)-TH),X(0,NO,h(NO)-TH),X(0,NO,h(NO)),X(LU,NO,h(NO))],uv('metal'));
    const NG=LT-2.6;                              // glass box behind the terrace on the north
    for(let i=0;i<4;i++){const u=LU*i/4,U=LU*(i+1)/4;face([X(u,NG,h(NG)-TH),X(u,NO,h(NO)-TH),X(U,NO,h(NO)-TH),X(U,NG,h(NG)-TH)],uv('shade'));}
    // East front: glass up to the roof, granite and doors under a long canopy.
    const low=-7; cheek(G,-1,NG,door+3.6,1,'pane0',12,10,-TH); 
    const east=strip(P(G,LT),P(G,-1)), L=east.length, L0=LT-NG;
    const pw=(l,r,y,y2,name,w,hh,d=0)=>tiled(east,l,r,Y+y,Y+y2,d,name,w,hh);
    pw(16,L,low,door+3.6,'pane1',12,10); clad(east,0,L0,door+3.6,TE,0,Y,'granite',9,6); clad(east,0,9,low,door+3.6,0,Y,'granite',9,6); put(east,9,16,Y+door,Y+door+2.9,-.4,'doors'); pw(9,16,door+2.9,door+3.6,'pane1',12,4);
    east.surface(9,16,Y+low,Y+door,0,uv('step')); east.cap(9,16,Y+door,-.4,3,uv('step')); east.cap(9,16,Y+door+2.9,0,-.4,uv('shade'));
    box(east,-1,19,Y+door+3.6,Y+door+4.5,0,3.4,'white'); 
    box(east,6,18.5,Y+low,Y+door,0,3.4,'step'); for(let q=1;q<7;q++)box(east,6,18.5,Y+low,Y+door-q*.16,3.4+(q-1)*.34,3.4+q*.34,q%2?'pale':'step');
    // North side on the street: granite with long windows, a terrace, the leaning glass box.
    const north=strip(P(0,LT),P(LU,LT)), N=north.length, gr=(l,r,y,Y2)=>clad(north,l,r,y,Y2,0,Y,'granite',9,6);
    gr(0,N,-9,-2.6); gr(0,N,-.6,1.8); gr(0,N,3.8,TE);
    for(const [y,p,q,g] of [[-2.6,20,50,8],[1.8,14,50,2]]){gr(0,g,y,y+2);put(north,g,p-1,Y+y,Y+y+2,-.15,'louvre');gr(p-1,p,y,y+2);gr(q,N,y,y+2);
      for(let i=0;i<3;i++)put(north,p+(q-p)*i/3,p+(q-p)*(i+1)/3,Y+y,Y+y+2,-.25,'strip');
      north.cap(p,q,Y+y,-.25,0,uv('trim'));north.cap(p,q,Y+y+2,0,-.25,uv('shade'));north.cap(g,p-1,Y+y+2,0,-.15,uv('shade'));north.cap(g,p-1,Y+y,-.15,0,uv('trim'));}
    north.cap(0,N,Y+TE,-LT+NG,0,uv('step'));
    detail(()=>{for(const y of [.55,1.05])box(north,0,N,Y+TE+y,Y+TE+y+.05,-.1,-.05,'pale');for(let c=0;c<N;c+=2.4)box(north,c,c+.05,Y+TE,Y+TE+1.1,-.1,-.05,'pale');});
    // The glass leans out by 0.8 m at the top.
    {const a0=13, n=4; for(let i=0;i<n;i++){const u=a0+(G-a0)*i/n,U=a0+(G-a0)*(i+1)/n,t=h(NG)-TH;face([X(U,NG,TE),X(u,NG,TE),X(u,NG+.8,t+.12),X(U,NG+.8,t+.12)],[pt('pane'+i%2,1,.1),pt('pane'+i%2,0,.1),pt('pane'+i%2,0,.95),pt('pane'+i%2,1,.95)]);}
      face([X(G,NG,TE),X(G,NG+.8,h(NG)-TH+.12),X(G,NG,h(NG)-TH)],uv('pane0').slice(0,3));
      face([X(a0,NG,TE),X(a0,NG+.8,h(NG)-TH+.12),X(a0,NG,h(NG)-TH)].reverse(),uv('pane0').slice(0,3));
      // West of it the roof is carried by slanted posts in front of a granite wall.
      const w=strip(P(0,CR+3),P(a0,CR+3)); clad(w,0,w.length,TE-.2,h(CR+3)-.4,0,Y,'granite',9,6);
      const back=strip(P(a0,CR+3),P(a0,NG)); clad(back,0,back.length,TE-.2,h(CR+3)-.4,0,Y,'granite',9,6);
      face([X(0,CR+3,TE),X(a0,CR+3,TE),X(a0,NG,TE),X(0,NG,TE)],uv('step')); face([X(0,CR+3,h(CR+3)-.5),X(0,NG,h(NG)-TH),X(a0,NG,h(NG)-TH),X(a0,CR+3,h(CR+3)-.5)],uv('shade'));
      for(const u of [2.2,10])for(let i=0;i<4;i++){const c=[[0,0],[.45,0],[.45,.45],[0,.45]],p=c[i],q=c[(i+1)%4],H=h(LT)-TH;
        face([X(u+p[0],LT-1.2+p[1],TE),X(u+q[0],LT-1.2+q[1],TE),X(u+q[0],LT+.4+q[1],H),X(u+p[0],LT+.4+p[1],H)],uv('pale'));}
    }
    // West side.
    cheek(0,-1,CR+3,-7,-1,'granite',9,6);
    {const w=strip(P(0,CR+3),P(0,LT)); clad(w,0,w.length,-9,TE,0,Y,'granite',9,6);
      face([X(0,CR,h(CR)-TH),X(0,NO,h(NO)-TH),X(0,NO,h(NO)),X(0,CR,h(CR))].reverse(),uv('metal'));}
    // Stair block at the west end: pale beams across a dark slot, between white frames.
    const bar=(u,U,up)=>{lay(u,U,-3,CR,'metal',4,up);for(const [q,o] of [[u,0],[U,1]]){const f=[X(q,-3,h(-3)-.2),X(q,CR,TOP-.2),X(q,CR,TOP+up),X(q,-3,h(-3)+up)];face(o?f.reverse():f,uv('white'));}
      face([over(u,CR,up),over(U,CR,up),over(U,CR),over(u,CR)].reverse(),uv('white'));};
    bar(0,1.5,.45); bar(8.4,CUT[0],.45); bar(CUT[1],CUT[1]+.9,.4);
    face([over(1.5,-3,-.6),over(8.4,-3,-.6),over(8.4,CR,-.6),over(1.5,CR,-.6)],uv('dark'));
    for(let q=0;q<9;q++){const t=.5+q*2.05, y=h(t);
      const g=[X(1.5,t,y-.1),X(8.4,t,y-.1),X(8.4,t,y+.85),X(1.5,t,y+.85)]; face(g,uv('trim')); face([X(1.5,t,y+.85),X(8.4,t,y+.85),X(8.4,t+1.1,y+.85),X(1.5,t+1.1,y+.85)],uv('white'));}
    const turn=([p,q,r,t])=>[p,t,r,q];           // for quads that run along the foot first
    // Three balconies behind boards of red-brown wood.
    {const [a,b]=CUT, st=h(CT)/3;
      for(let q=0;q<3;q++){const y=q*st, t=CR*y/TOP+.3, n=CR*(y+st)/TOP+.3, T=n+1.2;
        face([X(a,T,y),X(b,T,y),X(b,T,y+st),X(a,T,y+st)],[pt('strip',0,0),pt('strip',.6,0),pt('strip',.6,1),pt('strip',0,1)]);
        face([X(a,t,y),X(b,t,y),X(b,T,y),X(a,T,y)],uv('step'));
        face([X(a,T,y+st-.25),X(b,T,y+st-.25),X(b,n,y+st-.25),X(a,n,y+st-.25)],uv('shade'));
        // The boards of the next floor, the top one closing against the grass.
        const Y0=y+st-(q===2?1.1:.25), Y1=y+st+(q===2?.1:.95);
        face([X(a,n,Y0),X(b,n,Y0),X(b,n,Y1),X(a,n,Y1)],turn(uv('wood')));
        face([X(a,n,Y1),X(b,n,Y1),X(b,n+.15,Y1),X(a,n+.15,Y1)],uv('white'));
      }
      for(const [u,o] of [[a,1],[b,-1]]){const f=[X(u,-2,-1.4),X(u,CT+2,-1.4),X(u,CT+2,h(CT)+.2),X(u,CT+.2,h(CT)+.2)];face(o>0?f:f.reverse(),uv('wall'));}
      // Dormer above them.
      const u=12.4,U=16.6,d=13.2,H=h(d)+2.1; face([X(u,d,h(d)-.2),X(U,d,h(d)-.2),X(U,d,H),X(u,d,H)],uv('white')); face([X(u+.7,d-.05,h(d)+.6),X(U-.7,d-.05,h(d)+.6),X(U-.7,d-.05,H-.5),X(u+.7,d-.05,H-.5)],turn(uv('strip',0,.35)));
      const e=H*CR/TOP; face([X(u,d,H),X(U,d,H),X(U,e,H),X(u,e,H)],uv('white')); face([X(u,d,h(d)-.2),X(u,d,H),X(u,e,H)],uv('white').slice(0,3)); face([X(U,d,h(d)-.2),X(U,e,H),X(U,d,H)],uv('white').slice(0,3));}
    // Four folded slate fins at the foot of the grass.
    for(let q=0;q<4;q++){const u=22+q*8.8, a=X(u,-.6,-1.5), top=over(u+4,10.2,.35), m=X(u+3.4,-1,1), tip=X(u+8.4,-2.6,-.6), b1=over(u+4.2,5,.05), foot=over(u+5,1.2,.05), a2=over(u,.6,-.4), left=over(u+1.8,5,.02);
      const sl=uv('slate').slice(0,3), dk=uv('dark').slice(0,3);
      face([a,m,top],sl); face([a,tip,m],sl); face([m,b1,top],dk); face([m,foot,b1],dk); face([m,tip,foot],dk); face([a,top,left],sl); face([a,left,a2],sl);}
    // Railing on the crest.
    detail(()=>{for(const y of [.5,1])face([over(9,CR+.4,y),over(LU,CR+.4,y),over(LU,CR+.4,y+.05),over(9,CR+.4,y+.05)],uv('pale'));for(let u=9;u<LU;u+=2.6)face([over(u,CR+.4,0),over(u+.06,CR+.4,0),over(u+.06,CR+.4,1),over(u,CR+.4,1)],uv('pale'));});

    // Low glass front along Banpo-daero, its roof level with the lawn.
    const V=sides(WING), RT=1.9; const [we,ws,ww]=V;
    tiled(we,0,we.length,Y-6,Y+RT-.8,-1.6,'pane1',12,10); tiled(ws,1.6,ws.length,Y-6,Y+RT-.8,-.6,'pane0',12,10); clad(ww,0,ww.length,-4,RT,0,Y,'granite',9,6);
    we.surface(0,we.length,Y+RT-.8,Y+RT,0,uv('metal')); ws.surface(0,ws.length,Y+RT-.8,Y+RT,0,uv('metal')); we.cap(0,we.length,Y+RT-.8,0,-1.6,uv('shade')); ws.cap(0,ws.length,Y+RT-.8,0,-.6,uv('shade'));
    face([WING[3],WING[2],WING[1],WING[0]].map(([u,v])=>[u,Y+RT,v]),uv('step'));
    put(we,15,21,Y-1.7,Y+.85,-1.5,'doors',0,.75); box(we,14.8,15,Y-6,Y+1,-1.6,-1.3,'white'); box(we,21,21.2,Y-6,Y+1,-1.6,-1.3,'white'); box(we,13,23,Y-6,Y-1.7,-1.5,.9,'step');
    detail(()=>{for(const [o,l] of [[we,we.length],[ws,ws.length],[ww,ww.length]]){for(const y of [.35,.7,1.05])box(o,0,l,Y+RT+y-.04,Y+RT+y,-.2,-.15,'pale');for(let c=0;c<l;c+=2.4)box(o,c,c+.05,Y+RT,Y+RT+1.05,-.2,-.15,'pale');}});
    // Glass lift house with the name.
    {const c=[2296.6,7596.6], q=(a,b)=>[c[0]+a*.31+b*.95,c[1]+a*.95-b*.31], r=[q(-2.2,2.2),q(2.2,2.2),q(2.2,-2.2),q(-2.2,-2.2)];
      sides(r).forEach((s,i)=>{put(s,0,s.length,Y+RT,Y+RT+5.6,0,'pane'+i%2,.1,.45,0,.7);box(s,0,.2,Y+RT,Y+RT+5.8,0,.08,'iron');box(s,s.length-.2,s.length,Y+RT,Y+RT+5.8,0,.08,'iron');box(s,0,s.length,Y+RT+5.6,Y+RT+5.8,-.2,.1,'iron');
        if(i===0||i===1)text(s,s.length/2,Y+RT+2.9,'디지털도서관',.045,.62,.05,'light',null,.8);});
      face([r[3],r[2],r[1],r[0]].map(([u,v])=>[u,Y+RT+5.75,v]),uv('metal'));}
    // Sign pillar at the corner of the street.
    {const c=[2297,7552.5], a=Y-9, b=Y-5.6+6, r=[[c[0]+.2,c[1]-.7],[c[0]+.2,c[1]+.7],[c[0]-.2,c[1]+.7],[c[0]-.2,c[1]-.7]];
      sides(r).forEach((s,i)=>{s.surface(0,s.length,a,b,0,uv('dark'));if(i%2===0)[...'디지털도서관'].forEach((t,q)=>text(s,s.length/2,b-1.2-q*.72,t,.05,1,.03,'light',null,.9));});
      face([r[3],r[2],r[1],r[0]].map(([u,v])=>[u,b,v]),uv('grey'));}
  }

  const asset=await pack(k,png), local=pts=>pts.map(([a,b])=>[a-x,b-z]);
  const {base,south,lawn}=site, body=(ring,low,h)=>({pts:local(ring),low,h}), A=south+.9;
  const du=(a,b,t,T)=>[P(a,T),P(b,T),P(b,t),P(a,t)];
  const coll=[body(BODY,base-6,base+25.4),body(ROOF,base+25.4,base+33.1),body(rect(20.5,67,28,44.5),base+32,base+ROOMS),body(rect(20.5,30,17,28),base+32,base+ROOMS),body(rect(57,67,16,28),base+32,base+ROOMS),body(rect(OUT,W-OUT,OUT-3,OUT+3),base-6,base),
    body(HALL,A-5,A+13),body(MID,A-5,A+10),body(LINK,A+5,A+9.4),body(STORE,A-5,A+12),
    body(du(0,LU-2.4,19,LT),lawn-9,lawn+13),body(du(0,LU-2.4,12,19),lawn-6,lawn+9),body(du(0,LU-2.4,6,12),lawn-6,lawn+5),body(du(0,LU-2.4,1.5,6),lawn-6,lawn+1.6),
    body(WING,lawn-6,lawn+1.9)];
  const pale=0xc4beb0;
  const far=[farBlock(local(rect(OUT,W-OUT,OUT,D-OUT)),base+25.4,0x9ea6a4),farBlock(local(rect(0,W,0,D)),base+33.1,pale,base+25.4),farBlock(local(rect(20.5,67,17,44.5)),base+ROOMS,0x7f9a88,base+33),
    farBlock(local(du(0,LU,10,LT)),lawn+13.6,0x8a8f70,-8),farBlock(local(HALL),A+13,0x7f9a88),farBlock(local(STORE),A+12,0x97806a),farBlock(local(MID),A+10,0x7f9a88)];
  return {asset,coll,far};
}
