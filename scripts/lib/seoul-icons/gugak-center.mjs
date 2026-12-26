// Umyeondang (1988), the small hall of the National Gugak Center, Seocho-dong.
// Sources: one photograph on Wikimedia Commons (National Gugak Center in
// Seocho-gu, Seoul, South Korea.jpg, 2012), the OpenStreetMap way 303947130 for
// the size and the mapped lot for the place. The photograph names the centre and
// not the hall. It was matched to the east wall of Umyeondang: its bays fill the
// mapped length exactly, and only from there does the view past the right hand
// end cross the road to low houses.
// Measured in the photograph: the east wall (bays, 0.5 m courses, warm bands,
// recess, windows), the dark brick frieze, the letters and the eaves.
// Estimates: the south, west and north sides (the same bays), the plain doors in
// the south, the heights of the roof (its colours, a green
// border round a pale deck, are from an aerial view of January 2026), the level of the forecourt, which is flat
// in reality and a slope on this terrain, and the lit rooms.
// The emblem beside the name is left out. No free photograph of Yeakdang or of
// the Gugak Museum was found, so their lots keep their plain blocks.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max}=Math;
// Centre, and the ways to the east and to the south along the walls.
const C=[2780.9,9791], E=[.9363,-.3512], S=[.3512,.9363], LEVEL=69.3;
const HE=18.6, HS=18.3;                     // half sizes, west to east and north to south
const P=(e,s)=>[C[0]+E[0]*e+S[0]*s,C[1]+E[1]*e+S[1]*s];
// Clockwise from the north-east corner, moved outwards by m: sides east, south, west, north.
const ring=(m=0)=>[P(HE+m,-HS-m),P(HE+m,HS+m),P(-HE-m,HS+m),P(-HE-m,-HS-m)];
const CORNICE=11, FRIEZE=11.85, COPING=13.25, NECK=14.2, TOP=16.1, IN=-.12, DEEP=-.45;

export function place(heightAt) {
  const [x,z]=C, g=heightAt(x,z), base=fix(LEVEL-g), R=ring(.7);
  // Height of the ground over the base, every metre along each side.
  const ground=R.map((a,i)=>{const b=R[(i+1)%4], n=36;
    return Array.from({length:n+1},(_,q)=>fix(heightAt(a[0]+(b[0]-a[0])*q/n,a[1]+(b[1]-a[1])*q/n)-LEVEL));});
  return {
    id:'gugak-center',near:600,name:'국립국악원 우면당',english:'National Gugak Center, Umyeondang',gu:'서초구',x,z,h:fix(base+TOP),r:27,
    levels3:{base,ground},
    tile:'5_19', bare:[['5_19',[3]]],
    parcels:[{index:3,was:16,h:8,tint:[158,153,142],at:[2780.8,9790.8],
      key:'df01e356d0fb21d6189bd40d03699e267517a57062bbe45d946bfaf0621d0692',pts:[P(11,-11),P(11,11),P(-11,11),P(-11,-11)].map(p=>p.map(fix))}],
    pins:[{x:fix(x),z:fix(z),h:fix(base+TOP),name:'국립국악원 우면당',english:'National Gugak Center, Umyeondang'}],
  };
}

const glyphs={
  국:'21 a1 a4/06 c6/66 68/29 a9 ac',립:'10 70 73 13 16 76/b0 b7/28 2d bd b8/2a ba',
  악:'31 51 62 64 55 35 24 22 31/a0 a6/a3 d3/28 a8 ac',원:'31 51 62 63 54 34 23 22 31/06 86/46 48/c0 c9/97 c7/29 2b bb',
};

export async function build(site) {
  const k=kit(site,[['stone',[176,170,157]],['under',[104,99,91]],['frame',[84,81,75],[12,11,10]],['steel',[128,131,132]],['concrete',[136,135,130]],['fascia',[168,168,164]],['letter',[206,207,205],[196,198,196]],['edge',[126,130,136],[70,72,74]],['unit',[176,174,162]],['vent',[60,61,60]]],.78,512);
  const {cell,uv,png,strip,roof,face,put,box,detail}=k, {x,z}=site, {base:B,ground}=site.levels3;

  // Granite in courses of half a metre, slabs of 0.77 m. 6.16 by 6 m, without the warm bands.
  const granite=(rows,tone,spread)=>(u,v,i,j)=>{
    const c=u*8, r=v*rows, a=floor(c), b=floor(r), joint=c-a<.04||r-b<.06;
    const h=hash(a*3+1,b*5+2), warm=hash(a+17,b+40)>.8?3:0;
    return pair(tone.map((q,n)=>(q+(n===2?-warm:n===0?warm*.3:0))*(1-spread+2*spread*h)*(joint?.84:1)*(.985+.03*hash(i>>1,j>>1))),[4,4,4]);
  };
  cell('granite',0,0,248,232,granite(12,[172,168,158],.022));
  cell('warm',0,236,248,24,granite(1,[170,157,142],.035));
  cell('band',0,264,248,36,(u,v,i,j)=>{ // stained cornice, 6.16 by 0.85 m
    const c=u*8, joint=c-floor(c)<.045||j===16, run=hash(i>>1,3)*.12*(1-v*.4)+hash(i>>3,5)*.08;
    return pair([158,151,136].map(q=>q*(1.03-run)*(joint?.8:1)),[4,4,4]);
  });
  // Dark brick with patches that stand out by half a brick, 6 by 1.4 m.
  cell('brick',252,0,248,62,(u,v,i,j)=>{
    const row=floor(j/3), a=i+(row%2)*4, c=floor(a/8), q=floor(i/31), low=hash(q,8)*24, up=i%31>4&&i%31<24&&j>low&&j<low+26;
    const joint=j%3===2||a%8===7, light=hash(c+5,row+9)>.975, edge=up&&(j>=low+23||i%31===23);
    return pair((light?[112,111,107]:[72,71,71]).map(n=>n*(joint?1.22:.82+.36*hash(c,row))*(edge?.62:up?1.08:1)),[3,3,3]);
  });
  // Dark glass, four panes across and five up, 2.9 by 3.4 m.
  for(let n=0;n<4;n++)cell('win'+n,252+n*62,66,58,92,(u,v,i,j)=>{
    const c=u*4, r=v*5, a=floor(c), b=floor(r), bar=c-a<.07||c-a>.95||r-b<.07;
    const blind=n===1&&b>2||n===2&&b<2, h=hash(a+n*7,b+n*3);
    let day=mix([66,64,60],[42,41,40],.25+.5*h+.25*(r-b)); if(blind)day=mix(day,[122,117,104],.35);
    const lit=n===3||n===1&&b>1;
    return pair(bar?[88,85,79]:day,bar?[10,9,8]:lit?mix([176,156,116],[104,90,66],(r-b)*.6+h*.4):[7,8,10]);
  });
  cell('shutter',252,162,122,92,(u,v,i,j)=>pair(j%6===5?[92,90,78]:i%10===0?[124,121,106]:[154,151,133].map(q=>q*(.96+.06*hash(i>>3,j>>3))),[4,4,4]));
  cell('door',378,162,60,92,(u,v,i,j)=>{ // pair of glass doors, 2.9 by 2.4 m
    const c=u*4, bar=c-floor(c)<.12||c-floor(c)>.9||v<.05||v>.94||v>.17&&v<.2, grip=v>.4&&v<.68&&abs2(c%2);
    return pair(grip?[150,150,146]:bar?[92,89,83]:mix([62,62,60],[40,40,39],v),bar?[12,11,9]:mix([190,170,126],[126,110,80],v));
  });
  cell('grille',442,162,58,44,(u,v,i,j)=>pair(j%4<2?[178,176,164]:[92,92,86],[4,4,4]));
  cell('slab',0,304,248,120,(u,v,i,j)=>pair([190,191,186].map(q=>q*(.94+.05*hash(i>>3,j>>3)+.04*hash(i>>5,j>>5))),[3,3,4]));
  // Green sheet of the slope, a joint every 1.2 m.
  cell('border',252,322,248,60,(u,v,i,j)=>pair([112,138,118].map(q=>q*(i%15===0?.82:.94+.05*hash(i>>3,j>>3)+.05*hash(floor(i/15),2))),[3,4,3]));
  cell('eaves',252,258,248,60,(u,v,i,j)=>pair([128,126,120].map(q=>q*(i%62===0?.86:.94+.05*hash(i>>3,j>>2)+.05*hash(i>>5,2))),[4,4,4]));

  const walls=ring().map((p,i,r)=>strip(p,r[(i+1)%4]));
  // Granite on its own grid, with the three warm courses.
  const WARM=[3,6.5,9.5], W=6.16;
  const clad=(s,l,r,y,Y,d=0)=>{
    const cuts=[y,...WARM.flatMap(v=>[v,v+.5]),...[-6,0,6,12]].filter(v=>v>=y&&v<Y-.01).sort((a,b)=>a-b).filter((v,i,a)=>!i||v>a[i-1]);
    cuts.forEach((b,i)=>{const t=cuts[i+1]??Y, warm=WARM.some(v=>b>v-.01&&b<v+.49), f=warm?b-(WARM.find(v=>b>v-.01&&b<v+.49)):0, o=floor(b/6+1e-6)*6;
      for(let a=l;a<r-.01;){const u=floor(a/W+1e-6)*W, e=min(r,u+W);
        if(warm)put(s,a,e,B+b,B+t,d,'warm',(a-u)/W,(e-u)/W,f*2,(f+t-b)*2);
        else put(s,a,e,B+b,B+t,d,'granite',(a-u)/W,(e-u)/W,(b-o)/6,(t-o)/6);
        a=e;}
    });
  };
  const side=(s,m,y,Y,d,D)=>{ // a return between two depths, with the warm courses
    const cuts=[y,...WARM.flatMap(v=>[v,v+.5]).filter(v=>v>y+.01&&v<Y-.01)], w=Math.abs(d-D)/W;
    cuts.forEach((b,i)=>{const t=cuts[i+1]??Y, warm=WARM.some(v=>b>v-.01&&b<v+.49);
      s.end(m,B+b,B+t,d,D,uv(warm?'warm':'granite',.01,.01+w,1,warm?0:1-min(1,(t-b)/6)));});
  };
  // Panes of 0.67 m, so five rows fill 3.35 m from the head down.
  const HEAD=10.25, ROW=3.35;
  const window=(s,l,r,y,Y,d,seed)=>{
    for(let t=Y,q=0;t>y+.02;t-=ROW,q++){const b=max(y,t-ROW);
      put(s,l,r,B+b,B+t,d,'win'+floor(hash(seed,q*3+1)*4),0,1,1-(t-b)/ROW,1);}
    detail(()=>{const n=4;for(let q=1;q<n;q++){const m=l+(r-l)*q/n;s.surface(m-.03,m+.03,B+y,B+Y,d+.07,uv('frame'));s.end(m-.03,B+y,B+Y,d+.07,d,uv('frame'));s.end(m+.03,B+y,B+Y,d,d+.07,uv('frame'));}
      for(let t=Y-.67;t>y+.1;t-=.67)s.surface(l,r,B+t-.03,B+t+.03,d+.05,uv('frame'));});
    for(const m of [l,r-.07])s.surface(m,m+.07,B+y,B+Y,d+.1,uv('frame'));
    s.end(l+.07,B+y,B+Y,d,d+.1,uv('frame')); s.end(r-.07,B+y,B+Y,d+.1,d,uv('frame'));
    s.surface(l,r,B+Y-.07,B+Y,d+.11,uv('frame')); s.cap(l,r,B+Y-.07,d+.11,d,uv('frame')); s.surface(l,r,B+y,B+y+.12,d+.14,uv('frame')); s.cap(l,r,B+y+.12,d,d+.14,uv('frame'));
  };
  // Opening in a bay whose face is l to r: stone round it and its reveals.
  const reveal=(s,l,r,a,b,y,Y,low,deep=DEEP)=>{
    clad(s,l,a,low,CORNICE,IN); clad(s,b,r,low,CORNICE,IN); clad(s,a,b,Y,CORNICE,IN);
    if(y>low+.01){clad(s,a,b,low,y,IN); s.cap(a,b,B+y,deep,IN,uv('stone'));}
    side(s,a,y,Y,IN,deep); side(s,b,y,Y,deep,IN); s.cap(a,b,B+Y,IN,deep,uv('under'));
  };

  walls.forEach((s,i)=>{
    const L=s.length, bay=4.58, pier=3.07, end=(L-4*bay-3*pier)/2, g=ground[i];
    const over=(l,r)=>{let h=-9;for(let q=0;q<=36;q++){const m=L*q/36;if(m>l-1&&m<r+1)h=max(h,g[q]);}return h;};
    const lows=min(...g)-3;
    // Piers.
    for(let q=0;q<5;q++){
      const l=q?end+q*bay+(q-1)*pier:0, r=q===0?end:q===4?L:l+pier;
      clad(s,l,r,lows,CORNICE);
      if(q)side(s,l,lows,CORNICE,IN,0); if(q<4)side(s,r,lows,CORNICE,0,IN);
    }
    for(let q=0;q<4;q++){
      const l=end+q*(bay+pier), r=l+bay, m=(l+r)/2, wide=q===1||q===2, w=wide?1.8:1.46, a=m-w, b=m+w, h=over(l,r);
      if(i===0&&q===1){
        // Bay with the deep recess: a box window over it, a shutter and a steel door in it.
        const D=IN-1.2, y=6.65, c=2.65;
        clad(s,l,a,lows,CORNICE,IN); clad(s,b,r,lows,CORNICE,IN); clad(s,a,b,HEAD,CORNICE,IN); clad(s,a,b,lows,0,IN);
        side(s,a,y,HEAD,IN,DEEP+.2); side(s,b,y,HEAD,DEEP+.2,IN); s.cap(a,b,B+HEAD,IN,DEEP+.2,uv('under'));
        window(s,a,b,y,HEAD,DEEP+.2,3);
        side(s,a,0,y,IN,D); side(s,b,0,y,D,IN);
        s.cap(a,b,B+y,IN,D,uv('under')); s.cap(a,b,B,D,IN,uv('steel'));
        window(s,a,b,c+.5,y,D,8);
        box(s,a,b,B+c-.02,B+c+.5,D,D+.55,'steel');
        // The shutter ends beside the door, which stands in the return.
        put(s,a,b,B,B+c,D,'shutter');
        detail(()=>{
          s.end(a+.02,B+.05,B+2.1,D+.35,D+1.1,uv('steel')); s.end(a+.025,B+.95,B+1.05,D+.92,D+1,uv('vent'));
          for(const [p,w,h] of [[1,.95,.85],[2.15,1.15,1.25],[3.45,.12,.9]]){const o=a+p-.1;if(o+w>b)continue;
            box(s,o,o+w,B+.14,B+h,D+.2,D+.8,'unit'); put(s,o+.08,o+w-.08,B+.24,B+h-.1,D+.81,'grille');
            box(s,o+.05,o+w-.05,B,B+.14,D+.3,D+.7,'vent');}
        });
      }else{
        // On the slope the panes start over the ground, on a course of the stone.
        const door=i===1&&wide, link=i===2&&wide;
        let y=door?floor(h*2)/2:max(.1,Math.ceil((h+.35)*2)/2);
        if(link)y=max(y,7);
        if(door){
          const o=h+.12, H=o+2.5;
          reveal(s,l,r,a,b,o,HEAD,lows); window(s,a,b,H+.25,HEAD,DEEP,q+i*4+20);
          put(s,a,b,B+o,B+H,DEEP,'door',0,1); put(s,a,b,B+H,B+H+.25,DEEP+.05,'steel');
          s.cap(a,b,B+H,DEEP+.05,DEEP,uv('under')); box(s,a-.35,b+.35,B+H,B+H+.2,DEEP,1.3,'steel');
          for(let t=0;t<2;t++)box(s,a-.4,b+.4,t?B+lows:B+o-.15,B+o-.15*t,t?1.2:IN,1.2+t*.35,'stone');
        }else{reveal(s,l,r,a,b,y,HEAD,lows); window(s,a,b,y,HEAD,DEEP,q+i*4+20);
          // Two panes stand open, as in the photograph.
          if(i===0&&q===0)detail(()=>{for(const [o,t] of [[a+.05,4.9],[b-.75,4.9]]){const f=[s.p(o,B+t,DEEP+.06),s.p(o,B+t-.58,DEEP+.42),s.p(o+.68,B+t-.58,DEEP+.42),s.p(o+.68,B+t,DEEP+.06)];
            face([f[1],f[0],f[3],f[2]],uv('frame'));face(f,uv('frame'));}});}
      }
    }
    // Under the cornice the bays stand back a little.
    for(let q=0;q<4;q++){const l=end+q*(bay+pier);s.cap(l,l+bay,B+CORNICE,0,IN,uv('under'));}
    // Cornice in two steps, brick frieze, thin coping.
    for(let a=-.24;a<L+.2;a+=W){const b=min(L+.24,a+W);put(s,a,b,B+CORNICE,B+FRIEZE,.24,'band',0,(b-a)/W);}
    s.cap(-.24,L+.24,B+CORNICE,.24,-.1,uv('under')); s.cap(-.24,L+.24,B+FRIEZE,-.1,.24,uv('stone'));
    detail(()=>box(s,-.1,L+.1,B+CORNICE-.12,B+CORNICE,0,.1,'under'));
    for(let a=0;a<L-.1;a+=6){const b=min(L,a+6);put(s,a,b,B+FRIEZE,B+COPING,0,'brick',0,(b-a)/6);}
    box(s,-.09,L+.09,B+COPING,B+COPING+.14,-.35,.09,'fascia');
    // Bricks that stand out of the frieze.
    if(i<2)detail(()=>{for(let a=.7,q=0;a<L-1.4;a+=.95+.7*hash(q,i),q++){if(i===0&&a<10)continue;const y=FRIEZE+.15+.75*hash(q,i+4),w=.45+.4*hash(q,i+8);
      s.surface(a,a+w,B+y,B+y+.28,.05,uv('brick',.05,.05+w/6,.55,.35)); s.cap(a,a+w,B+y,.05,0,uv('vent')); s.end(a+w,B+y,B+y+.28,.05,0,uv('vent')); s.end(a,B+y,B+y+.28,0,.05,uv('vent'));}});
  });

  // Gutter behind the frieze, the neck of the roof and the eaves with raised corners.
  {
    const inner=ring(-.98), R=ring(-.3);
    R.forEach((p,i)=>{const j=(i+1)%4;face([p,R[j],inner[j],inner[i]].map(([a,b])=>[a,B+COPING+.02,b]),uv('under'));});
    inner.forEach((p,i)=>{const s=strip(p,inner[(i+1)%4]);s.surface(0,s.length,B+COPING,B+NECK,0,uv('under'));});
    // Point along a side of the eaves: f metres from its start on the wall line, m outwards.
    const cut=L=>[0,.6,1.3,2.2,3.4,L/3,L/2,L*2/3,L-3.4,L-2.2,L-1.3,L-.6,L];
    const lift=(m,L)=>{const t=max(0,1-min(m,L-m)/3.4);return .34*t*t;};
    const line=(i,m,y,rise,push=0)=>{const q=ring(m), a=q[i], b=q[(i+1)%4], L=Math.hypot(b[0]-a[0],b[1]-a[1]), dx=(b[0]-a[0])/L, dz=(b[1]-a[1])/L, c=cut(L);
      return c.map(t=>{const u=lift(t,L)*rise, o=push*u, end=t<L/2?-1:1, e=(t===0||t===L)?o:0;return [a[0]+dx*(t+end*e)+dz*o,B+y+u,a[1]+dz*(t+end*e)-dx*o];});};
    for(let i=0;i<4;i++){
      const a=line(i,-.98,NECK,0), b=line(i,.42,14.6,.8,.3), c=line(i,.7,14.98,1,.45), d=line(i,.35,15.04,.9,.3), e=line(i,-4.4,15.6,0);
      const n=a.length-1;
      for(let q=0;q<n;q++){
        const u=uv('eaves',q/n,(q+1)/n), t=uv('border',q/n,(q+1)/n);
        face([a[q],b[q],b[q+1],a[q+1]],u);
        face([b[q],c[q],c[q+1],b[q+1]],uv('fascia'));
        face([c[q],d[q],d[q+1],c[q+1]],uv('fascia'));
        face([d[q],e[q],e[q+1],d[q+1]],t);
      }
    }
    // Low hipped roof to a flat deck.
    const lo=ring(-4.4), hi=ring(-9);
    lo.forEach((p,i)=>{const j=(i+1)%4;face([[p[0],B+15.6,p[1]],[hi[i][0],B+TOP,hi[i][1]],[hi[j][0],B+TOP,hi[j][1]],[lo[j][0],B+15.6,lo[j][1]]],uv('slab'));});
    roof(hi,B+TOP,uv('slab').slice(0,3));
  }

  // Name of the centre on the frieze, near the north end. The letters stand off the brick.
  {
    const s=walls[0], size=.09, word='국립국악원';
    [...word].forEach((c,q)=>{const m=8.75-q*1.93;
      for(const line of glyphs[c].split('/'))for(const [d,name] of [[.1,'edge'],[.26,'letter']])for(const f of signStrips(line,c==='원'&&line.length>12||c==='립'?.92:1.12))
        face(f.map(([a,b])=>s.p(m-(a-6.8)*size,B+12.55+(6.6+b)*size,d)),uv(name));});
  }

  // Low granite wall in front of the south half of the east side. Its top climbs with the ground.
  {
    const s=walls[0], L=s.length, a=19.6, d0=2.3, d1=2.6, g=ground[0], at=m=>g[min(36,max(0,Math.round(m)))], n=4;
    const top=m=>max(.83,at(m)+.62);
    for(let q=0;q<n;q++){const l=a+(L-a)*q/n, r=a+(L-a)*(q+1)/n, yl=B+top(l), yr=B+top(r), u=uv('granite',.02,.7,1,.62);
      face([s.p(l,B-3,d1),s.p(l,yl,d1),s.p(r,yr,d1),s.p(r,B-3,d1)],u);
      face([s.p(r,B-3,d0),s.p(r,yr,d0),s.p(l,yl,d0),s.p(l,B-3,d0)],u);
      face([s.p(l,yl,d0),s.p(r,yr,d0),s.p(r,yr,d1),s.p(l,yl,d1)],uv('stone'));}
    s.end(a,B-3,B+top(a),d1,0,uv('granite',.02,.45,1,.4)); s.end(a+.3,B-3,B+top(a),0,d0,uv('granite',.02,.45,1,.4));
    s.cap(a,a+.3,B+top(a)+.005,0,d0,uv('stone')); s.end(L,B-3,B+top(L),d0,d1,uv('stone'));
  }

  const asset=await pack(k,png), local=p=>p.map(([a,b])=>[a-x,b-z]);
  const low=min(...ground.flat()), coll=[{pts:local(ring()),low:fix(B+low-4),h:fix(B+15.2)}];
  // The low wall of the forecourt, in two lengths as it climbs.
  for(const [l,r] of [[19.6,28],[28,36.6]]){const s=walls[0], q=[[l,2.6],[r,2.6],[r,2.3],[l,2.3]].map(([m,d])=>{const p=s.p(m,0,d);return [p[0],p[2]];});
    coll.push({pts:local(q),low:fix(B+low-4),h:fix(B+max(.83,ground[0][floor((l+r)/2)]+.62))});}
  return {asset,coll,far:[farBlock(local(ring()),B+11.8,0xa8a296,B+low-4),farBlock(local(ring(-.2)),B+13.4,0x55534f,B+11.7),farBlock(local(ring(.5)),B+15.4,0xb4b5b0,B+13.3)]};
}
const abs2=c=>c>.76&&c<.86||c>1.2&&c<1.3;
