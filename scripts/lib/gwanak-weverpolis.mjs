// Gwanak Weverpolis (2005) at the crossing of Seoul National University Station: two apartment houses on shop floors of
// green glass between tiled pillars, under a cornice of dark and pale stripes. They face each other across a small court.
// Both outlines are mapped (OpenStreetMap). Window columns, pillars, cornice and colours of the walls to the south west and
// south east follow a street photograph on Wikimedia Commons; the rows of flats, the blue frames and the two storeys that step
// back at the top a second one from above (looked at, never copied). The other walls, storey heights, roofs and lit rooms are
// estimates. No shop names.
import { hash, pack } from './namsan-hotels.mjs';
import { mix, pair } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';

const {floor,round,min,max,hypot}=Math;
// Metres above Gwanak-ro.
export const SHOP=4.6, LOFT=23.6, CORNICE=26, FOOT=29.2, F=3, TOPS=[FOOT+13*F,FOOT+12*F], PEAK=TOPS[0]+2*F;
// Blue frames towards Gwanak-ro: wall, from and to in metres from its left end as seen, storeys.
const FRAMES=[[5,13.9,21.1,6,10],[1,13,25.3,5,9]];
const DEEP=.24, SILL=.75, HEAD=.18;
// Clockwise on the map from the northern corner.
export const FRONT=[[-2206.2,9293.5],[-2197.1,9299.5],[-2202.7,9308],[-2195.8,9312.5],[-2190.1,9303.8],[-2180.4,9310.2],[-2196.2,9334],[-2221.8,9317.1]];
export const REAR=[[-2174.3,9258.7],[-2153.5,9272.8],[-2171.7,9299.5],[-2178.5,9294.9],[-2174,9288.4],[-2180.4,9284],[-2185.1,9290.9],[-2192.7,9285.8]];
// Openings of a wall in metres from its left end as seen: w window, v louvres of a plant balcony.
const w=(...q)=>q.map(([l,r,kind='w'])=>[l,r,kind]);
const STREET=w([1.1,5.5],[6.5,9.4],[10.7,14.8],[15.3,19.5],[20.7,24],[24.6,29.4]);
const SIDE=w([3,7.8],[10.4,12.8],[14.4,17.2,'v'],[18.3,20.6],[21.5,25],[26,27.8]);
const LONG=w([6.8,8.6],[9.3,12.3],[14.5,17.4,'v'],[18.2,19.8],[20.6,24.8],[26.2,30.6]);
const HOUSES=[
  {ring:FRONT,walls:[w([1.4,4.6],[6.2,9.6]),w([2,5],[6.6,8.4]),w([2,6]),w([2,3.8],[5.4,8.4]),w([1.4,4.8],[6.4,10]),SIDE,STREET,SIDE],ribs:{6:[10.05,20.15]},bays:[1,0,0,0,1,3,3,3],pale:[6,2]},
  {ring:REAR,walls:[w([1.2,5.4],[6.4,9.4],[11,14.2],[15.6,18.6],[19.6,23.9]),LONG,w([6.2,7.5]),w([2,5]),w([2,5.6]),w([2.6,5.6]),w([1.2,4],[5.2,8]),LONG],ribs:{0:[10.2,15]},bays:[2,3,1,0,0,0,1,3],pale:[0,2,6]},
];
// The ring d metres further out, with mitred corners.
export function grow(ring,d) {
  return ring.map((p,i)=>{
    const a=ring.at(i-1),b=ring[(i+1)%ring.length], n=(p,q)=>{const l=hypot(q[0]-p[0],q[1]-p[1]);return [(q[1]-p[1])/l,-(q[0]-p[0])/l];};
    const [u,v]=n(a,p),[s,t]=n(p,b),k=d/(1+u*s+v*t); return [p[0]+(u+s)*k,p[1]+(v+t)*k];
  });
}

export async function weverpolis(site) {
  const k=civicKit(site,[['trim',[164,160,150]],['frame',[186,190,186]],['steel',[104,132,142]],['black',[26,30,32]],['stripe',[56,50,48]],['cream',[184,177,162]],['side',[157,158,156]],['rib',[192,187,175]],['blue',[112,144,164]],['coat',[72,112,108]],['navy',[34,50,84]],['deep',[66,112,152]]],
    {glass:0x5f9a92,opacity:.44,lights:2,units:300,rough:.5});
  const {cell,uv,png,strip,roof,put,tiled,world,detail,pane,face,write,box}=k, g=site.ground, at=q=>world([q[0]-site.x,q[1]-site.z]);

  // Windows of flats: white frames, sashes at the sides, a rail across the lower third. Three widths, four pictures each.
  const WINDOWS={wide:[0,606,60,3],mid:[0,652,44,2],slim:[0,700,22,1]};
  for(const [name,[X,Y,W,parts]] of Object.entries(WINDOWS))for(let n=0;n<4;n++)cell(name+n,X+n*(W+2),Y,W,44,(u,v)=>{
    const edge=u*W<1.6||u*W>W-1.6||v<.045||v>.95, rail=v>.62&&v<.66, x=parts===3?u<.24?u/.24:u<.76?(u-.24)/.52:(u-.76)/.24:u*parts%1;
    const post=parts>1&&(x<.05||x>.95), side=parts===3?(u<.24||u>.76):u>.5, room=n*7+parts;
    let day=mix([134,164,164],[58,84,88],v*.8+.2*hash(room,floor(u*parts)));
    const cloth=hash(room,3)>.45&&!side, blind=hash(room,5)>.6&&v<.3;
    if(cloth)day=mix(day,[168,184,178],.45+.12*(floor(u*W/2)%2)); if(blind)day=[158,170,166];
    if(side&&v<.62&&parts===3)day=mix(day,[96,92,84],.45);
    const on=n===1||n===2&&parts!==2, warm=mix([244,218,168],[126,98,62],v);
    return pair(edge||rail||post?[182,186,182]:day,edge||rail||post?on?[70,60,44]:[5,6,7]:on?warm.map(c=>c*(cloth?.8:1)):[8,11,14]);
  });
  cell('louvre',90+184,494,44,44,(u,v)=>{const a=v*22%1;return pair(a<.4?[44,48,50]:[78,82,84],[4,4,4]);});
  // Concrete panels, 12 m by one storey, and pillar tiles, 1.6 m by 6.4 m.
  for(const [n,[name,c]] of [['cream',[186,179,164]],['side',[158,159,157]]].entries())cell('wall'+name,252,540+n*70,248,66,(u,v,i,j)=>{
    const joint=u*8%1<.012||v<.02, rain=.05*hash(i>>1,3)*(1-v); return pair(c.map(q=>q*(joint?.84:.965+.05*hash(floor(u*8),n)+.02*hash(i,j)-rain)),[4,4,4]);});
  cell('tile',252,680,40,144,(u,v)=>pair([142,166,180].map(q=>q*(u*2%1<.06||v*8%1<.05?.78:.95+.08*hash(floor(u*2),floor(v*8)))),[5,6,7]));

  for(const [h,{ring,walls,ribs,bays,pale}] of HOUSES.entries()) {
    const pts=ring.map(at), each=(q,fn)=>q.forEach((p,i)=>{const s=strip(p,q[(i+1)%q.length]);fn(s,s.length,i);});
    // ---- shop floors ----
    const storeys=5, S=(LOFT-SHOP)/storeys;
    // The street worker puts the front shop roof at 43.44 m, 1.46 m below
    // the curtain wall. Return the opaque band a little inside that roof,
    // clear of the street facade. The rear roof already reaches the glass.
    const foot=g+SHOP-(h?0:1.6);
    if(!h) {
      const inset=grow(pts,-.06);
      for(const [i,[x,z]] of pts.entries()){
        const j=(i+1)%pts.length, [u,v]=pts[j], [a,b]=inset[i], [c,d]=inset[j];
        face([[a,foot,b],[x,g+SHOP,z],[u,g+SHOP,v],[c,foot,d]],uv(bays[i]?'coat':'side'));
      }
    }
    each(pts,(s,L,i)=>{
      const n=bays[i], seed=h*90+i*11;
      if(!n){tiled(s,0,L,g+SHOP,g+CORNICE,0,'wallside',12,F);return;}
      for(let j=0;j<storeys;j++){
        const y=g+SHOP+j*S,Y=y+S;
        for(let a=0,q=0;a<L-.05;a+=12,q++)put(s,a,min(L,a+12),y,Y,-.6,'room'+floor(hash(seed+q,j)*8),0,(min(L,a+12)-a)/12);
        s.cap(0,L,Y,0,-.6,uv('black'));
        pane([s.p(0,y,0),s.p(0,Y,0),s.p(L,Y,0),s.p(L,y,0)],'glass');
        // Each storey has a band of clear panes between two bands of coated ones.
        s.surface(0,L,y,y+S*.3,.012,uv('coat')); s.extrusion(0,L,Y-.14,Y+.1,0,.2,uv('steel'));
        detail(()=>{for(const t of [.3,.62])s.extrusion(0,L,y+S*t-.04,y+S*t+.04,0,.13,uv('steel'));const m=round(L/1.25);for(let c=0;c<=m;c++)s.surface(max(0,L*c/m-.03),min(L,L*c/m+.03),y,Y,.03,uv('steel'));});
      }
      // An open loft behind the pillars under the cornice.
      s.cap(0,L,g+LOFT+.1,-1.5,0,uv('grey'));
      for(let c=0;c<=n;c++){
        const wide=c===0||c===n?1.5:1.35, a=min(L-wide,max(0,L*c/n-wide/2)), r=a+wide;
        s.extrusion(a,r,foot-.1,g+CORNICE,-.2,.5,uv('blue'));
        for(let y=foot-.1;y<g+CORNICE-.05;y+=6.4){const Y=min(g+CORNICE,y+6.4);put(s,a,r,y,Y,.512,'tile',0,1,0,(Y-y)/6.4);}
        if(c&&c<n)for(const [y,o] of [[21.4,.72],[22,.86],[22.7,.7]])s.extrusion(a-.18,r+.18,g+y,g+y+.22,.4,o,uv('frame'));
      }
    });
    each(grow(pts,-1.4),(s,L)=>s.surface(0,L,g+LOFT-.2,g+CORNICE+.2,0,uv('black')));
    // Cornice of stripes that runs round the house.
    {let y=CORNICE; for(const [d,q,name] of [[.75,.6,'cream'],[.55,.35,'stripe'],[.85,1.3,'cream'],[.62,.35,'stripe'],[1.05,.6,'trim']]){
      const out=grow(pts,d); each(out,(s,L)=>s.surface(0,L,g+y,g+y+q,0,uv(name)));
      each(pts,(s,L)=>{s.cap(-.6,L+.6,g+y+q,-.1,d,uv(name));s.cap(-.6,L+.6,g+y,d,-.1,uv(y===CORNICE?'trim':'black'));}); y+=q;}}
    // ---- flats ----
    const N=h?12:13, TOP=TOPS[h], frame=FRAMES[h];
    // One wall of n storeys from y0 up: openings from the right end as seen, a blue frame between two storeys.
    const flats=(s,L,open,wall,n,y0,seed,blue)=>{
      let run=0; const Y=y0+n*F, inside=(l,r,j)=>blue&&j>=blue[3]&&j<blue[4]&&l>L-blue[2]-.1&&r<L-blue[1]+.1;
      const plain=(a,b)=>{if(b-a>2.4)for(let j=0;j<n;j++)tiled(s,a,b,y0+j*F,y0+(j+1)*F,0,'wall'+wall,12,F);else s.surface(a,b,y0,Y,0,uv(wall));};
      for(const [l,r,kind] of open){
        plain(run,l); run=r;
        for(let j=0;j<n;j++){
          const y=y0+j*F, lo=y+SILL, hi=y+F-HEAD, name=r-l>3.8?'wide':r-l>2.2?'mid':'slim', c=uv(inside(l,r,j)?'deep':wall);
          s.surface(l,r,y,lo,0,c); s.surface(l,r,hi,y+F,0,c);
          put(s,l,r,lo,hi,kind==='v'?-.5:-DEEP,kind==='v'?'louvre':name+floor(hash(seed+round(l),j*3+n)*3.999));
          detail(()=>{s.cap(l,r,lo,-DEEP,.05,uv('frame'));s.cap(l,r,hi,0,kind==='v'?-.5:-DEEP,uv('black'));
            if(kind==='v'||r-l>3.8)s.surface(l+.05,r-.05,lo+.92,lo+.98,.02,uv('frame'));});
        }
        detail(()=>{for(const [a,flip] of [[l,0],[r,1]]){const q=[s.p(a,y0,0),s.p(a,Y,0),s.p(a,Y,-.5),s.p(a,y0,-.5)];face(flip?q:q.reverse(),uv(wall==='cream'?'trim':'grey'));}});
      }
      plain(run,L);
      detail(()=>{for(let j=1;j<=n;j++)s.extrusion(0,L,y0+j*F-.09,y0+j*F+.03,0,.055,uv(wall==='cream'?'rib':'grey'));});
      if(blue){const [,a,b,from,to]=blue, y=y0+from*F-.3, top=y0+to*F+.2;
        for(const m of [L-a,L-b])s.extrusion(m-.3,m+.3,y,top,-.05,.32,uv('deep')); s.extrusion(L-b-.3,L-a+.3,top,top+.6,-.05,.36,uv('deep'));}
    };
    const turned=(list,L,from=0,to=L)=>list.map(([l,r,kind])=>[L-r-from,L-l-from,kind]).sort((a,b)=>a[0]-b[0]).filter(([l,r])=>l>.2&&r<to-from-.2);
    each(pts,(s,L,i)=>{
      flats(s,L,turned(walls[i],L),pale.includes(i)?'cream':'side',N,g+FOOT,h*50+i*9,frame[0]===i?frame:null);
      for(const a of ribs[i]??[])s.extrusion(L-a-.32,L-a+.32,g+FOOT,g+TOP,-.05,.34,uv('rib'));
      if(h||i!==6)s.extrusion(0,L,g+TOP,g+TOP+1.1,-.35,.1,uv('rib'));
    });
    roof(grow(pts,-.3),g+TOP+.25,uv('concrete').slice(0,3));
    // Two storeys of the front house step back from the crossing, with rails round their terraces.
    if(!h){
      const s=strip(pts[6],pts[7]), L=s.length, depth=15;
      for(const [j,a,b] of [[0,3.6,L-1.2],[1,5.8,L-3.2]]){
        const y=g+TOP+j*F, q=[s.p(a,0,0),s.p(b,0,0),s.p(b,0,-depth),s.p(a,0,-depth)].map(([x,,z])=>[x,z]);
        each(q,(t,l,i)=>flats(t,l,i===0?turned(walls[6],L,a,b):i===2?turned(w([2,5.4],[7,9.4],[11,14.4],[16,19.4]),l):turned(w([5.4,8.6]),l),i===1||i===3?'side':'cream',1,y,71+j*20+i,null));
        for(const m of ribs[6])if(L-m>a&&L-m<b)s.extrusion(L-m-.32,L-m+.32,y,y+F,-.05,.34,uv('rib'));
        roof(q,y+F,uv('concrete').slice(0,3)); each(q,(t,l)=>t.extrusion(0,l,y+F,y+F+.5,-.3,.1,uv('rib')));
        const p=j?3.6:0, e=j?L-1.2:L;
        for(const [m,n] of [[p,a],[b,e]]){if(n-m<.3)continue;s.extrusion(m,n,y,y+.35,-.3,.1,uv('rib'));detail(()=>{for(const t of [.6,.85,1.1])s.extrusion(m,n,y+t-.03,y+t+.03,-.12,-.06,uv('frame'));});}
      }
    }
    // Lift house and water tank on the roof, low and set back.
    {const [A,B]=h?[pts[0],pts[1]]:[pts[6],pts[7]], c=site.cores[h].map((v,i)=>v-[site.x,site.z][i]), u=[B[0]-A[0],B[1]-A[1]], l=hypot(...u), e=u.map(v=>v/l), [cx,cz]=world(c), y=g+(h?TOP:PEAK)+.02;
      const rect=(a,b,A2,B2)=>[[a,b],[A2,b],[A2,B2],[a,B2]].map(([s,t])=>[cx+e[0]*s-e[1]*t,cz+e[1]*s+e[0]*t]);
      box(rect(-5,-3.6,5,3.6),y,y+3.4,'side','grey'); box(rect(-3.5,-2.6,3,2.6),y+3.4,y+5.6,'cream','grey');
      detail(()=>{for(let q=0;q<2;q++)box(rect(5.6+q*1.6,-2.4,6.8+q*1.6,-.4),y+.2,y+1.6,'steel','black');});}
  }
  // The name in plain letters on the cornice, towards the crossing and along Gwanak-ro.
  const text='관악위버폴리스', K=.1;
  for(const [ring,i,left] of [[FRONT,6,19],[FRONT,5,9],[REAR,1,11]]){const s=strip(at(ring[i]),at(ring[(i+1)%8]));write((m,y)=>s.p(s.length-left-m,y,1.0),text,K,g+CORNICE+1.05,uv('navy'));}
  const asset=await pack(k,png), flat=q=>q.map(([a,b])=>[a-site.x,b-site.z]);
  return {asset,coll:[FRONT,REAR].map((r,i)=>({pts:flat(r),low:g+SHOP-6,h:g+TOPS[i]}))};
}
