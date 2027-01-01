// Kyungdong Presbyterian Church, Jangchungdan-ro 204: Kim Swoo-geun, 1981. Two
// brick hands folded in prayer, with a tower of two blades toward the street and
// a stair that climbs round the south side to the entrance at the back.
// Sources: one photograph on Wikimedia Commons (Kyungdong_Presbyterian_Church.jpg,
// Seoul Institute, from above the road in the south-west), OpenStreetMap ways
// 772991749 (outline), 768494762 (lot, address) and 768494773 (footway round the
// south side), press texts (about ten buttresses, no cross outside, entrance at the back,
// roof put over the open chapel later). Heights, set-backs, slits and the plan of
// the tower and of the seven southern fins A to G were measured in the photograph
// with a camera fitted to the map, good to about a metre.
// Estimates, seen in no photograph: the whole north side (the south side mirrored),
// fins H, J and K and the entrance bay at the east end, the inner side of the tower,
// the chapel roof, the lower part of the stair wall and everything lit at night.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,hypot,sin,cos}=Math;
// a runs along the axis from the street to the back, b to the south.
const X=2580, Z=377.8, TURN=.052, NORTH=.88, G=32.7;
const P=(a,b)=>[X+a*cos(TURN)-b*sin(TURN),Z+a*sin(TURN)+b*cos(TURN)];
// Inner and outer edge of the stair, from the street court to the landing.
const EDGE=[[[-13.2,11.2],[-16,14]],[[-10.8,13],[-12.2,16.3]],[[-8,14],[-8.4,17.3]],[[-4,14],[-4,17.3]],[[0,13.7],[.4,16.2]],[[4,13],[4.7,15]],[[8,11.4],[9.3,13.7]],
  [[11.4,9.2],[13.5,11.6]],[[13.6,6.4],[16.5,8.2]],[[14,3.3],[17.6,4.2]],[[14,-3.6],[17.6,-3.6]]];
const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
const across=t=>{const i=min(EDGE.length-2,floor(t));return [0,1].map(e=>lerp(EDGE[i][e],EDGE[i+1][e],t-i));};

export function place(heightAt) {
  const g=heightAt(X,Z), pin=P(-17.5,0);
  // Treads lie just over the ground, never lower than the one before.
  const over=t=>{const [p,q]=across(t);return max(...[0,.33,.67,1].map(f=>heightAt(...P(...lerp(p,q,f)))));};
  const last=EDGE.length-1, stair=[]; let from=0, level=null;
  for(let i=0;i<=last*20;i++){
    const t=i/20, y=max(level??-99,floor(over(min(last,t+.05))/.165+1)*.165);
    if(level===null)level=y;
    if(y>level+.01||i===last*20){stair.push([+from.toFixed(2),t,fix(level-G)]);from=t;level=y;}
  }
  // Brick court between the church and the pavement, laid on the ground.
  const rows=[-14,-9.5,-5,-.5,4,8.5,13,16], court=rows.map(b=>[-22.2-b*.16,-17.5,-12.8].map(a=>a===-12.8&&b>4?b>15?-12.6:-10.4:a).map(a=>[fix(a),b,fix(heightAt(...P(a,b))+.05-G)]));
  // Walls start a good metre under the lowest ground at their foot.
  const lows=[1,-1].map(h=>FINS.map(f=>{const [a,b]=lerp(f.l,f.r,.5), y=h>0?b:-b*NORTH;
    return fix(max(-3,min(...[-3,0,3].flatMap(u=>[-2,0,3].map(v=>heightAt(...P(a+u,y+v*h)))))-G-1.2));}));
  return {
    id:'kyungdong-church',near:550,name:'경동교회',english:'Kyungdong Presbyterian Church',gu:'중구',x:X,z:Z,h:fix(G+28.6-g),r:22,
    base:fix(G-g),lows,stair,court,
    tile:'5_0',
    parcels:[{index:21,was:9.8,h:8,tint:[104,86,76],at:[2578.7,377.7],key:'55a45b900204a125b8ae32df6ad5d407e319cb2253eed61e1d3e5db8d1dccfe0',
      pts:[[4,-2.5],[4,2.5],[-4,2.5],[-4,-2.5]].map(p=>P(...p).map(fix))}],
    pins:[{x:fix(pin[0]),z:fix(pin[1]),h:28,name:'경동교회',english:'Kyungdong Presbyterian Church'}],
  };
}

// Fins of one hand from the tower to the back. l, r: ends of the front below the
// eave, L, R: ends of the ridge. steps: slopes [top, foot, how far out].
const FINS=[
  {id:'A',l:[-14.6,3.8],r:[-12.9,6.3],L:[-10.3,1.2],R:[-8.9,3.1],eave:19.4,ridge:21.4,steps:[[6.6,5.5,.8]]},
  {id:'B',l:[-13.4,6.6],r:[-10.9,9.4],L:[-8.6,3.3],R:[-7,5],eave:18.7,ridge:21.3,steps:[[11,9.1,1.3]]},
  {id:'C',l:[-11.2,10.2],r:[-8.75,11.9],L:[-6.7,5.3],R:[-5.3,6.4],eave:17.4,ridge:20.1,steps:[[11.3,9.4,1],[6.5,4.5,1]]},
  {id:'D',l:[-8,12.5],r:[-5,12.75],L:[-4.9,6.6],R:[-3,7],eave:15.8,ridge:19,steps:[[11.2,9.4,.95],[6.5,4.6,.95]]},
  {id:'E',l:[-4.5,12.6],r:[-1.6,12.6],L:[-2.6,7],R:[-.6,7.1],eave:15,ridge:18.2,steps:[[10.7,8.9,.95],[6.1,4.4,.95]]},
  {id:'F',l:[-1.1,12.4],r:[1.9,12.2],L:[-.2,7.1],R:[1.9,6.9],eave:13.9,ridge:17,steps:[[9.7,8,.9],[5.9,4.6,.8]]},
  {id:'G',l:[2.4,12],r:[5.3,11.5],L:[2.3,6.8],R:[4.4,6.3],eave:12.9,ridge:15.9,steps:[[8.7,7,.9],[5.6,4.6,.6]]},
  {id:'H',l:[5.8,11.1],r:[8.4,9.8],L:[4.8,6.1],R:[6.8,5],eave:12.1,ridge:14.9,steps:[[8.2,6.7,.9]]},
  {id:'J',l:[8.9,9.3],r:[11.1,7.4],L:[7.1,4.7],R:[8.3,3.4],eave:11.5,ridge:14.1,steps:[[8,6.6,.8]]},
  {id:'K',l:[11.4,6.9],r:[12.7,4.1],L:[8.5,3.1],R:[9.3,1.4],eave:11.1,ridge:13.6,steps:[[7.9,6.6,.7]]},
];
const LETTERS={경:'11 71 64 26/d0 d7/92 d2/94 d4/57 87 99 8b 5b 49 57',동:'a1 21 24 a4/64 66/06 c6/57 87 99 8b 5b 49 57',교:'21 a1 a5/0a ca/46 4a/86 8a',회:'21 61/03 83/34 54 65 66 57 37 26 25 34/47 4a/0a 8a/b0 bb'};

export async function build(site) {
  const k=kit(site,[['shade',[56,45,42]],['slab',[92,74,66]],['nosing',[118,106,96]],['frame',[52,47,44]],['stone',[158,152,140]],['gold',[156,134,78],[34,28,14]],['awning',[86,68,74]],
    ['copper',[104,128,116]],['leaf',[52,62,40]],['iron',[40,40,42]],['coat',[96,101,94]],['script',[46,44,42]]],.92,256);
  const {cell,uv,png,box,put,detail,face}=k, B=site.base;
  const m=masonry(k,P,B), {side,at,plane,sheet,flat,wall,line}=m;

  // Broken bricks: short rough faces, 7.5 cm rows, 3.6 by 2.4 m.
  const rough=(low,high,seed)=>(u,v,i,j)=>{
    const row=floor(j/5), W=248;
    let a=(i+floor(hash(row,seed)*W))%W, n=floor(a/8.267), f=a-n*8.267, wide=hash(n>>1,row+seed*7)>.55;
    if(wide){f=a-(n>>1)*16.533;n=(n>>1)+400;}
    const joint=j%5===4||f<1, t=hash(n,row*3+seed), chip=hash(i+seed,j*5), lip=j%5===0?1.13:j%5===3?.86:1;
    const c=mix(low,high,t).map(q=>q*lip*(.8+.36*chip));
    return pair(joint?low.map(q=>q*(.62+.16*chip)):t>.965?c.map((q,e)=>q*[.72,.7,.72][e]):c,[4,3,3]);
  };
  cell('brick',0,0,252,164,rough([91,75,67],[131,109,98],1));
  cell('warm',254,0,252,164,rough([102,76,67],[144,108,94],2));
  // Chapel roof put on later: standing seams, 6 by 4 m.
  cell('seam',0,166,124,62,(u,v,i,j)=>pair((i%15===0?[70,76,71]:[88,94,87]).map(c=>c*(.93+.1*hash(i>>3,j>>2))),[3,4,4]));
  // Brick paving in herringbone, 2.5 by 1.25 m.
  cell('paving',126,166,124,62,(u,v,i,j)=>{const r=floor(j/5), a=(i+(r%2?5:0))%10;return pair(j%5===0||a===0?[74,58,52]:mix([104,74,64],[126,92,80],hash(floor((i+(r%2?5:0))/10),r)),[4,3,3]);});
  // Glazed doors of the lower hall, dim behind the glass.
  cell('door',254,166,60,62,(u,v,i,j)=>{const bar=i%28<2||j<2||j===16||j>54;return pair(bar?[44,42,42]:mix([58,62,64],[34,36,38],v),bar?[8,7,6]:j<16?[104,82,52]:mix([92,72,46],[40,32,22],v));});
  // Doors at the top of the stair, wood and glass.
  cell('entry',316,166,60,62,(u,v,i,j)=>{const bar=i%14<2||j<2||j>53;return pair(bar?[74,54,42]:mix([62,64,62],[40,40,38],v),bar?[22,14,8]:mix([128,100,62],[70,54,34],v));});
  // Boarded infill of the wide street opening.
  cell('panel',378,166,60,62,(u,v,i,j)=>pair((j%8===0||(i+(floor(j/8)%2)*9)%18===0?[104,86,76]:[128,107,96]).map(c=>c*(.93+.12*hash(i,j))),[4,4,3]));
  // Brick deep in the slots, where little light falls.
  cell('deep',440,166,72,62,(u,v,i,j)=>pair(j%5===4||(i+floor(j/5)%2*5)%10===0?[34,28,26]:mix([44,36,33],[60,49,44],hash(floor((i+floor(j/5)%2*5)/10),floor(j/5))),[2,2,2]));
  const DEEP=['deep',2.04,1.74];
  const BRICK=['brick',3.6,2.4,3.6,.6], WARM=['warm',3.6,2.4,3.6,.6];

  const sub=(p,q)=>p.map((v,i)=>v-q[i]), len=(p,q)=>hypot(p[0]-q[0],p[1]-q[1]);
  // Triangles and quads between two walls whose foot and head differ: p(m, y).
  const between=(p,poly,skin)=>sheet((s,y)=>p(s,y),poly,...skin);
  // Slope between two level edges, each given by its ends and height.
  const slope=(p0,p1,y0,q0,q1,y1,skin)=>{
    const w=len(p0,p1), W=len(q0,q1), c=lerp(p0,p1,.5), C=lerp(q0,q1,.5), S=hypot(len(c,C),y1-y0), e=sub(p1,p0).map(v=>v/w);
    if(W<.05)return;
    sheet((s,t)=>{const [a,b]=lerp(c,C,t/S);return at(a+e[0]*s,b+e[1]*s,y0+(y1-y0)*t/S);},[[-w/2,0],[-W/2,S],[W/2,S],[w/2,0]],...skin);
  };
  // The slots between the fins are closed SLOT metres behind the fronts.
  const SLOT=2;
  const inward=(f,b,d=SLOT)=>lerp(f,b,min(1,d/len(f,b)));
  // Side of a fin from its front corner, which moves with the slopes, to the slot wall.
  const flank=(front,F0,back,y0,y1,first)=>{
    const E=inward(F0,back), l=y=>len(front(y),E);
    const poly=[[0,y0],[0,y1],[l(y1),y1],[l(y0),y0]];     // s counts from the slot wall
    sheet((s,y)=>at(...lerp(E,front(y),Math.abs(s)/l(y)),y),first?poly.map(([s,y])=>[-s,y]).reverse():poly,...BRICK);
  };
  // Slot between two neighbours, each a front corner at the eave, a ridge end and two heights.
  const join=([f,g,e,h],[F,H,E,Y],swap)=>{
    const p=inward(f,g), q=inward(F,H), up=(a,b,y,Y)=>y+(Y-y)*min(1,SLOT/len(a,b))-.35, yp=up(f,g,e,h), yq=up(F,H,E,Y);
    const s=swap?side(...p,...q):side(...q,...p), n=s.length, [a,b]=swap?[yp,yq]:[yq,yp];
    sheet(flat(s),[[0,-3],[0,a],[n,b],[n,-3]],...DEEP);
    plane([at(...p,yp),at(...q,yq),at(...H,Y-.2),at(...g,h-.2)],'deep');
  };
  const slit=(c,w,f,h,q=.22)=>({c,w,f,h,q,floor:'slab',draw:(s,o)=>s.surface(o.a,o.b,B+f,B+h,o.d,uv('iron'))});
  const tread=(a,b)=>{let y=0,near=9;for(const [t0,t1,h] of site.stair)for(const t of [t0,(t0+t1)/2,t1]){const [p,q]=across(t),d=min(...[0,.3,.6].map(f=>len(lerp(p,q,f),[a,b])));if(d<near){near=d;y=h;}}return near<4?y:0;};

  const ridges=[];
  for(const hand of [1,-1]) for(const fin of FINS) {
    const {id,eave,ridge,steps}=fin, warm=BRICK, real=hand>0;
    const to=([a,b])=>[a,hand>0?b:-b*NORTH];
    let [l,r,L,R]=[fin.l,fin.r,fin.L,fin.R].map(to);
    if(hand<0)[l,r,L,R]=[r,l,R,L];              // l, r from the left as seen, on both sides
    const t=sub(r,l).map(v=>v/len(l,r)), n=[-t[1],t[0]];
    // The lots to the north stand close, so the foot spreads less there.
    const outs=steps.map(([,,o])=>o*(real?1:.5));
    // Seen from outside l is on the left for the south: the wall runs from r to l.
    const reach=y=>steps.reduce((s,[top,foot],i)=>s+outs[i]*min(1,max(0,(top-y)/(top-foot))),0);
    const cl=y=>{const o=reach(y);return [l[0]+n[0]*o-t[0]*o*.22,l[1]+n[1]*o-t[1]*o*.22];}, cr=y=>{const o=reach(y);return [r[0]+n[0]*o+t[0]*o*.22,r[1]+n[1]*o+t[1]*o*.22];};
    // The left and right sides, then the ridge slope.
    const base=site.lows[real?0:1][FINS.indexOf(fin)], cuts=[base,...steps.flatMap(([a,b])=>[a,b]),eave].sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i++){
      const [y0,y1]=[cuts[i-1],cuts[i]], sloped=steps.some(([,foot])=>foot===y0);
      flank(cl,l,L,y0,y1,true); flank(cr,r,R,y0,y1,false);
      if(sloped){
        slope(cr(y0),cl(y0),y0,cr(y1),cl(y1),y1,warm);
        // A small rooflight sits on most slopes.
        if(id!=='A'&&!(id>='H'&&i>4)){
          const w=.62, yb=y0+(y1-y0)*.52, yt=y1-.12, s=side(...cr(y0),...cl(y0)), o=reach(yb)-reach(y0), O=reach(yt)-reach(y0), M=s.length/2;
          const p=(q,y,d)=>s.p(M+q*w/2,B+y,d), Y=yt+.08;
          face([p(-1,yb,o+.04),p(-1,Y,o+.04),p(1,Y,o+.04),p(1,yb,o+.04)],uv('iron'));
          for(const q of [-1,1]){const g=[p(q*1.22,yb-.1,o+.12),p(q*1.22,Y,o+.12),p(q*1.22,Y,O-.1)];face(q>0?g.reverse():g,uv('slab').slice(0,3));
            const e=[p(q*1.22,yb-.1,o+.12),p(q*1.22,Y,o+.12),p(q*.86,Y,o+.12),p(q*.86,yb-.1,o+.12)];face(q<0?e:e.reverse(),uv('slab'));}
          face([p(-1.3,Y,o+.22),p(1.3,Y,o+.22),p(1.3,Y+.05,O-.12),p(-1.3,Y+.05,O-.12)].reverse(),uv('copper'));
          face([p(-1.3,Y-.07,o+.22),p(-1.3,Y,o+.22),p(1.3,Y,o+.22),p(1.3,Y-.07,o+.22)],uv('slab'));
        }
        continue;
      }
      const s=side(...cr(y0),...cl(y0)), M=s.length/2, holes=[];
      const under=steps.some(([top])=>top===y0), first=i===1, last=i===cuts.length-1;
      if(last){
        if('ABC'.includes(id))holes.push(slit(M,.17,eave-(id==='A'?2.9:3.8),eave-.8,.3));
        else if('DEF'.includes(id))holes.push(slit(M,.16,eave-1.9,eave-.7,.3));
        else for(const q of [-.45,-.15,.15,.45])s.surface(M+q-.06,M+q+.06,B+eave-1.5,B+eave-.75,.012,uv('iron'));
      }
      if(under&&id!=='A'&&y1-y0>1.4)for(const q of [-.36,.36])s.surface(M+q-.07,M+q+.07,B+y0+.3,B+y0+1.15,.012,uv('iron'));
      if(first&&real){
        const h=tread(...lerp(cl(0),cr(0),.5));
        if(id==='A')holes.push({c:M,w:2,f:0,h:2.35,q:.45,floor:'slab',draw:(q,o)=>put(q,o.a,o.b,B,B+2.35,o.d,'panel')},slit(M+.001,.34,3.3,5.05,.35));
        if(id==='B')holes.push({c:M-1.05,w:.95,f:0,h:3.05,q:.6,floor:'slab',draw:(q,o)=>put(q,o.a,o.b,B,B+3.05,o.d,'door',0,.48)});
        if(id==='C')holes.push({c:M,w:2.1,f:h,h:h+2.4,q:.8,floor:'slab',draw:(q,o)=>put(q,o.a,o.b,B+h,B+h+2.4,o.d,'door')});
        if(id==='D')holes.push({c:M,w:1.7,f:h,h:h+2.3,q:1,floor:'slab',draw:(q,o)=>put(q,o.a,o.b,B+h,B+h+2.3,o.d,'door',0,.9)});
        if('ACD'.includes(id))for(let q=0;q<8;q++){const e=M+(q-3.5)*.27, y=(id==='A'?2.35:h+2.4)+.16; detail(()=>{s.surface(e-.055,e+.055,B+y,B+y+.42,.012,uv('iron'));});}
        if(id==='A')box(s,M-1.2,M+1.2,B+2.35,B+2.5,0,.09,'slab');
        if(id==='C'){
          const y=h+2.42, p=(q,Y,d)=>s.p(M+q*1.32,B+Y,d);
          face([p(-1,y+.52,.02),p(1,y+.52,.02),p(1,y,1.25),p(-1,y,1.25)].reverse(),uv('awning')); face([p(-1,y,1.25),p(1,y,1.25),p(1,y+.42,.02),p(-1,y+.42,.02)].reverse(),uv('shade'));
          face([p(-1,y-.18,1.25),p(-1,y,1.25),p(1,y,1.25),p(1,y-.18,1.25)],uv('awning'));
          for(const q of [-1,1]){const g=[p(q,y-.18,1.25),p(q,y,1.25),p(q,y+.52,.02),p(q,y+.3,.02)];face(q>0?g.reverse():g,uv('awning'));}
        }
      }
      // Two holes on one centre line share the widest cut; keep their own columns.
      const col=holes.map(o=>({...o,c:Math.abs(o.c-M)<.01?M:o.c}));
      wall(s,0,s.length,y0,y1,col,warm,'shade');
    }
    slope(cr(eave),cl(eave),eave,R,L,ridge,warm);
    for(const [c,e,firstSide] of [[cl,L,true],[cr,R,false]]){
      const F=c(eave), D=len(F,e), g=firstSide?-1:1, map=(s,y)=>{const [a,b]=lerp(e,F,s*g/D);return at(a,b,y);};
      const poly=[[0,eave],[0,ridge],[g*D,eave]];
      sheet(map,firstSide?poly.reverse():poly,...BRICK);
    }
    const pts=[[...L,ridge],[...R,ridge]]; ridges.push({hand,order:FINS.indexOf(fin),pts:real?pts:pts.reverse(),near:real?[l,L,eave,ridge]:[r,R,eave,ridge],far:real?[r,R,eave,ridge]:[l,L,eave,ridge]});
    if(real&&id==='B')pylon(cl(0),cr(0));
  }

  // Slim pylon with the name in gilt letters, before the left half of fin B.
  function pylon(l,r){
    const s=side(...r,...l), c=s.length-1.05, w=.74, D=1.25, y=6, Y=7.9;
    sheet((q,h)=>s.p(q,B+h,D),[[c-w,-1],[c-w,y],[c+w,y],[c+w,-1]],...BRICK);
    for(const q of [-1,1]){
      const e=c+q*w, f=(d,h)=>s.p(e,B+h,d);
      sheet((d,h)=>f(q>0?D-d:d,h),[[0,-1],[0,y],[D,y],[D,-1]],...BRICK);
      const g=[s.p(e,B+y,D),s.p(c,B+Y,.0),s.p(e,B+y,0)]; face(q>0?g:g.reverse(),uv('brick',0,.3,.6,0).slice(0,3));
    }
    face([s.p(c-w,B+y,D),s.p(c,B+Y,0),s.p(c+w,B+y,D)],[[0,1],[.5,0],[1,1]].map(([u,v])=>uv('brick',u*.34,u*.34,v*.8,v*.8)[0]));
    [...'경동교회'].forEach((ch,i)=>line(s,ch,c,1,.074,5.1-i*1.08,'gold',D+.05,LETTERS,1.0));
  }

  // Tower: two blades with a deep groove between them, higher toward the back.
  {
    const tri=(poly,way,skin='warm')=>{ // drawn in true scale on its own plane
      const p=poly.map(v=>at(...v)), a=p[0], u=sub(p[1],a), lu=hypot(...u), ux=u.map(v=>v/lu);
      const v0=sub(p[2],a), dot=v0.reduce((s,v,i)=>s+v*ux[i],0), vy=v0.map((v,i)=>v-dot*ux[i]), lv=hypot(...vy), uy=vy.map(v=>v/lv);
      const flat2=p.map(v=>{const d=sub(v,a);return [d.reduce((s,q,i)=>s+q*ux[i],0),d.reduce((s,q,i)=>s+q*uy[i],0)];});
      const nn=[ux[1]*uy[2]-ux[2]*uy[1],ux[2]*uy[0]-ux[0]*uy[2],ux[0]*uy[1]-ux[1]*uy[0]], ok=nn.reduce((s,v,i)=>s+v*[way[0],way[1],way[2]][i],0)>0;
      const g=ok?1:-1, order=ok?flat2:flat2.map(([s,t])=>[-s,t]).reverse();
      sheet((s,t)=>a.map((v,i)=>v+ux[i]*s*g+uy[i]*t),order,skin,3.6,2.4,3.6,.6);
    };
    const Y=25, T=29, low=[7,4.8], out=.9, W=WARM;
    for(const h of [1,-1]){
      const q=(a,b)=>[a,b*h], pts=[q(-16.5,.42),q(-16.5,1.5),q(-14.5,3.35),q(-12.2,3.35)];
      const nrm=[[-1,0],[-.92,.38*h],[-.38,.92*h],[0,h*.55]];
      const foot=pts.map((p,i)=>[p[0]+nrm[i][0]*out*(i===3?0:1),p[1]+nrm[i][1]*out*(i===3?.2:1)*(i===0?0:1)]);
      for(let i=1;i<pts.length;i++){
        const pick=(p,j)=>p[j], [a,b]=h>0?[i,i-1]:[i-1,i];
        const up=side(...pts[a],...pts[b]), dn=side(...foot[a],...foot[b]);
        const holes=i===3?[-.42,-.14,.14,.42].map(e=>slit(up.length/2+e,.11,23.1,23.9)):[];
        wall(up,0,up.length,low[0],i===3?24.2:Y,holes,W,'shade');
        for(const g of [[[...foot[a],low[1]],[...foot[b],low[1]],[...pts[b],low[0]]],[[...pts[a],low[0]],[...pts[b],low[0]],[...foot[a],low[1]]]])tri(g,[0,1,0]);
        wall(dn,0,dn.length,-3,low[1],[],W,'shade');
      }
      // Groove: its cheek, from the front to the wall 1.3 m back.
      const cheek=h>0?side(...pts[0],-15.1,.42):side(-15.1,-.42,...pts[0]);
      wall(cheek,0,cheek.length,-3,Y-.4,[],DEEP,'shade');
      const lip=h>0?side(...foot[0],...pts[0]):side(...pts[0],...foot[0]);
      sheet(flat(lip),h>0?[[0,-3],[0,low[1]],[lip.length,low[0]],[lip.length,-3]]:[[0,-3],[0,low[0]],[lip.length,low[1]],[lip.length,-3]],...W);
      // Top: the slab over the street front, then the one over the outer cheek.
      const E=[-11.7,1.5*h,T], F=[-10.7,3.35*h,28.2], N=[-10.5,3.35*h,27.3], K=[-12.2,3.35*h,24.2], e=[-14.5,3.35*h,Y];
      tri([[-16.5,0,Y],[-16.5,1.5*h,Y],E,[-11.7,0,T]],[0,1,0]);
      tri([[-16.5,1.5*h,Y],e,F],[0,1,0]); tri([[-16.5,1.5*h,Y],F,E],[0,1,0]);
      tri([[-12.2,3.35*h,24.2],[-14.5,3.35*h,24.2],e,F],[0,0,h]); tri([K,F,N],[0,0,h]);
      // Inner side toward the chapel: a lip, the slanted underside, then the wall.
      tri([[-11.7,0,T],E,[-11.5,1.5*h,28],[-11.5,0,28]],[1,0,0]); tri([E,F,N],[1,0,0]); tri([E,N,[-11.5,1.5*h,28]],[1,0,0]);
      tri([[-11.5,0,28],[-11.5,1.5*h,28],[-12.2,1.5*h,24.2],[-12.2,0,24.2]],[1,-.3,0]); tri([[-11.5,1.5*h,28],N,K],[1,-.3,0]); tri([[-11.5,1.5*h,28],K,[-12.2,1.5*h,24.2]],[1,-.3,0]);
      tri([[-12.2,0,17],[-12.2,3.35*h,17],K,[-12.2,0,24.2]],[1,0,0]);
    }
    const s=side(-15.1,.42,-15.1,-.42);
    wall(s,0,s.length,-3,Y-.4,[],DEEP,'shade'); plane([at(-16.5,-.42,Y-.4),at(-16.5,.42,Y-.4),at(-15.1,.42,Y-.4),at(-15.1,-.42,Y-.4)],'shade',[0,-1,0]);
    const f=side(-16.5,.42,-16.5,-.42); wall(f,0,f.length,Y-.4,Y,[],W,'shade');
    // Pale rooflight strip near the top.
    detail(()=>{const p=(a,b)=>at(a,b,Y+(a+16.5)*(T-Y)/4.8+.06);plane([p(-13.4,-.5),p(-13.4,.5),p(-12,.5),p(-12,-.5)],'stone');});
  }

  // Core between the ridges, its low upstand and the chapel roof.
  {
    const south=ridges.filter(q=>q.hand>0).sort((p,q)=>p.order-q.order).flatMap(q=>q.pts), north=ridges.filter(q=>q.hand<0).sort((p,q)=>q.order-p.order).flatMap(q=>[...q.pts].reverse());
    const loop=[...south,...north].reverse();         // clockwise
    const mid=[-1.5,0,17.4], drop=.7;
    loop.forEach((p,i)=>{
      const q=loop[(i+1)%loop.length], l=len(p,q); if(l<.02)return;
      const s=side(p[0],p[1],q[0],q[1]);
      const b=side(q[0],q[1],p[0],p[1]);
      face([b.p(0,B+q[2]-drop),b.p(0,B+q[2]),b.p(l,B+p[2]),b.p(l,B+p[2]-drop)],uv('brick',0,l/3.6,.3,0));
      const tip=at(...mid), a=at(p[0],p[1],p[2]-drop), c=at(q[0],q[1],q[2]-drop);
      const uvs=[[0,1],[0,0],[1,.5]].map(([u,v])=>uv('seam',u,u,v,v)[0]); plane([a,c,tip],uvs);
    });
    for(const h of [1,-1]){
      const row=ridges.filter(q=>q.hand===h).sort((p,q)=>p.order-q.order);
      row.forEach((q,i)=>join(q.far,row[i+1]?.near??[[13,3.3*h],[9.3,1.24*h],10.7,13.6],h<0));
    }
    // Slab between the tower and the first ridge.
    const y=21.4; for(const h of [1,-1])plane([at(-12.2,0,y-.7),at(-12.2,3.2*h,y-1.6),at(-10.3,1.06*h,y),at(-10.3,0,y)],'slab');
  }

  // East end, an estimate: a plain bay with the porch at the top of the stair.
  {
    const y=site.stair.find(v=>v[1]>=9.4)[2], half=3.3, a=13, eave=10.7, s=side(a,-half,a,half), M=half;
    wall(s,0,2*half,-3,8,[{c:M,w:3.6,f:y,h:y+2.7,q:1.5,floor:'slab',draw:(q,o)=>{put(q,o.a,M,B+y,B+y+2.7,o.d,'entry');put(q,M,o.b,B+y,B+y+2.7,o.d,'entry');}}],BRICK,'shade');
    wall(s,0,2*half,8,eave,[-1.2,-.4,.4,1.2].map(q=>slit(M+q,.13,8.6,9.9)),BRICK,'shade');
    box(s,M-2.2,M+2.2,B+y+2.7,B+y+2.95,-.02,1.1,'slab');
    slope([a,-half],[a,half],eave,[9.3,-1.24],[9.3,1.24],13.6,BRICK);
    for(const h of [1,-1]){
      const F=[a,half*h], R=[9.3,1.24*h], D=len(F,R), g=h>0?-1:1, c=()=>F;
      flank(c,F,R,-3,eave,h>0);
      const poly=[[0,eave],[0,13.6],[g*D,eave]]; sheet((s,y)=>at(...lerp(R,F,s*g/D),y),h>0?poly.reverse():poly,...BRICK);
    }
  }

  // Stair: brick treads with pale nosings, and the wall along its outer edge.
  {
    const steps=site.stair, cross=t=>across(t);
    steps.forEach(([t0,t1,y],i)=>{
      const knots=[t0,...EDGE.map((_,j)=>j).filter(j=>j>t0+.02&&j<t1-.02),t1];
      for(let j=1;j<knots.length;j++){
        const [p,q]=cross(knots[j-1]),[P1,Q1]=cross(knots[j]), w=len(p,q), l=(len(p,P1)+len(q,Q1))/2, c=(u,v)=>uv('paving',u,u,v,v)[0], cut=max(1,Math.ceil(l/1.25)), n=Math.ceil(w/2.5);
        for(let e=0;e<cut;e++)for(let d=0;d<n;d++){
          const f=(x,z)=>at(...lerp(lerp(p,P1,z),lerp(q,Q1,z),x),y), [x0,x1,z0,z1]=[d/n,(d+1)/n,e/cut,(e+1)/cut], U=w/n/2.5, V=min(1,l/cut/1.25);
          plane([f(x0,z0),f(x1,z0),f(x1,z1),f(x0,z1)],[c(0,0),c(U,0),c(U,V),c(0,V)]);
        }
      }
      const [p,q]=cross(t0), low=i?steps[i-1][2]:y-.5, s=side(...q,...p);
      s.surface(0,s.length,B+low-.02,B+y,0,uv('slab'));
      if(i)detail(()=>{s.surface(0,s.length,B+y-.05,B+y+.004,.012,uv('nosing')); s.cap(0,s.length,B+y+.004,-.07,.012,uv('nosing'));});
    });
    const level=t=>steps.find(v=>t<=v[1]+1e-6)?.[2]??steps.at(-1)[2];
    for(let j=1;j<EDGE.length-2;j++){
      const o=EDGE[j][1], e=EDGE[j+1][1], s=side(...e,...o), back=side(...o,...e), n=s.length, y=level(j+1)+.85, d=.28, y0=level(j)-1.6;
      sheet(flat(back,0),[[0,y0],[0,y],[n,y],[n,y0]],...WARM); sheet(flat(s,d),[[0,y0],[0,y],[n,y],[n,y0]],...WARM); s.cap(0,n,B+y,0,d+.03,uv('slab'));
      for(const g of [0,n])s.end(g,B+y0,B+y,...(g?[d,0]:[0,d]),uv('slab'));
    }
  }

  // Street court of red brick, planters behind the pavement and the name stone.
  {
    const {court}=site, c=(u,v)=>uv('paving',u,u,v,v)[0];
    for(let i=1;i<court.length;i++)for(let j=1;j<3;j++){
      const [p,q,r,o]=[court[i-1][j-1],court[i-1][j],court[i][j],court[i][j-1]], n=4, l=2;
      for(let e=0;e<n;e++)for(let d=0;d<l;d++){const f=(x,z)=>at(...lerp(lerp(p,q,x),lerp(o,r,x),z));
        plane([f(d/l,e/n),f((d+1)/l,e/n),f((d+1)/l,(e+1)/n),f(d/l,(e+1)/n)],[c(0,0),c(1,0),c(1,.9),c(0,.9)]);}
    }
    const edge=b=>-22.2-b*.16;
    for(const [b0,b1] of [[-13.6,-9.4],[-7.6,-3.2],[-1,2.6],[4.2,8.2]]){
      const ring=[[edge(b1)+1.5,b1],[edge(b1),b1],[edge(b0),b0],[edge(b0)+1.5,b0]], y=.72;
      ring.forEach((p,i)=>{const s=side(...p,...ring[(i+1)%4]);sheet(flat(s),[[0,-1],[0,y],[s.length,y],[s.length,-1]],...WARM);});
      plane(ring.map(p=>at(...p,y)),'slab');
      const g=ring.map(p=>lerp(p,[(ring[0][0]+ring[2][0])/2,(b0+b1)/2],.12));
      g.forEach((p,i)=>side(...p,...g[(i+1)%4]).surface(0,len(p,g[(i+1)%4]),B+y,B+y+.3,0,uv('leaf'))); plane(g.map(p=>at(...p,y+.3)),'leaf');
    }
    const s=side(edge(12.6),12.6,edge(10.2),10.2), n=s.length;
    sheet(flat(s,.2),[[0,-1],[0,1.15],[n,1.15],[n,-1]],...WARM); const bk=side(edge(10.2),10.2,edge(12.6),12.6); sheet(flat(bk,.2),[[0,-1],[0,1.15],[n,1.15],[n,-1]],...WARM);
    s.cap(0,n,B+1.15,-.2,.2,uv('slab')); for(const g of [0,n])s.end(g,B-1,B+1.15,...(g?[.2,-.2]:[-.2,.2]),uv('slab'));
    box(s,.12,n-.12,B+1.15,B+2.1,-.14,.14,'stone'); line(s,'경동교회',n/2,.5,.034,1.81,'script',.152,LETTERS,.95);
    bk.surface(.12,n-.12,B+1.15,B+2.1,.14,uv('stone'));
  }

  const asset=await pack(k,png), x=site.x, z=site.z, local=r=>r.map(p=>P(...p)).map(([a,b])=>[a-x,b-z]);
  // Outline of the fins at their eaves (o=0) or at the foot, clockwise.
  const outline=(foot)=>{const S=FINS.map(f=>{const c=lerp(f.l,f.r,.5), t=sub(f.r,f.l), l=hypot(...t), n=[-t[1]/l,t[0]/l], o=foot?f.steps.reduce((v,q)=>v+q[2],0):0;return [c[0]+n[0]*o,(c[1]+n[1]*o)];});
    return [...[...S].reverse(),...S.map(([a,b],i)=>{const o=foot?.7:0;return [a,-b*NORTH+o];})];};
  const rect=(a,b,c,d)=>[[c,d],[a,d],[a,b],[c,b]], body=(pts,h,l)=>({pts:local(pts),low:B+l,h:B+h}), ring=loop=>loop;
  const blade=[[-10.9,3.3],[-14.6,3.35],[-16.7,1.5],[-16.7,-1.5],[-14.6,-3.35],[-10.9,-3.3]];
  const coll=[body([[13.6,-3.3],[13.6,3.3],...outline(true)],5.5,-5),body([[12.9,-3.2],[12.9,3.2],...outline(false)],11.5,5.4),
    body([[4.4,-5.4],[4.4,5.4],[-3,9.5],[-9.5,8.2],[-13.5,4.2],[-13.5,-4.2],[-9.5,-8.2],[-3,-9.5]],17.4,11.4),body([[-3,-6],[-3,6],[-7,4.8],[-10.3,1.4],[-10.3,-1.4],[-7,-4.8]],20.5,17.3),body(blade,26.5,-5)];
  for(let j=1;j<EDGE.length-2;j++){const o=EDGE[j][1],e=EDGE[j+1][1],l=len(o,e),n=[(e[1]-o[1])/l*-.3,(e[0]-o[0])/l*.3], y=site.stair.find(v=>j+1<=v[1]+1e-6)?.[2]??0;
    coll.push(body([e,[e[0]+n[0],e[1]+n[1]],[o[0]+n[0],o[1]+n[1]],o],y+.85,-3));}
  const tone=0x6a564d, top=0x75665d;
  const far=[farBlock(local(rect(-13.8,-9.4,7.5,9.4)),B+9.2,tone),farBlock(local(rect(-10.5,-11.2,5.5,11.2)),B+7,tone),farBlock(local(rect(7.4,-7,12.8,7)),B+11,tone),
    farBlock(local(rect(-13,-6.8,-3.5,6.8)),B+19.6,top,B+9),farBlock(local(rect(-3.6,-9.4,5.8,9.4)),B+14.6,top,B+9),farBlock(local(rect(-16.5,-2.6,-11.6,2.6)),B+27.4,0x75594e)];
  return {asset,coll,far};
}
