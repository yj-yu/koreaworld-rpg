// Office towers round Gongdeok junction in one model with one draw: the headquarters of S-OIL, the Hyosung Building, the white building
// beside it and the KPX Tower.
// Outlines, heights and storeys are mapped (address map of the Ministry of the Interior and Safety, OpenStreetMap contributors, ODbL).
// Bays, bands, louvres, the slanted edge and the roof box follow one photograph on Wikimedia Commons (looked at, never copied), taken from
// a high building south of the junction. Sides it does not show, crowns, doors, blinds and lit rooms are estimates.
import { hash, pack } from './namsan-hotels.mjs';
import { mix, pair } from './severance-towers.mjs';
import { jitter, shops, tools } from './cheonggye-towers.mjs';
import { typed } from './hoehyeon-towers.mjs';

const {floor,hypot,max,min,round}=Math;
export const CENTRE=[-2290,2382];
export const OIL=109.1, HYO=67.6, WHITE=63.3, KPX=72;
export const LEVEL={oil:16.9,hyo:16.4,white:18,kpx:18.2}, BASE=17;
const ring=list=>typed(list.map(([a,b,k])=>[+(a-CENTRE[0]).toFixed(2),+(b-CENTRE[1]).toFixed(2),k]));

// ---- outlines. The kind belongs to the wall that starts at the point ----
export const OILRING=ring([[-2312.4,2567.8,'glass'],[-2323.2,2590.7,'plain'],[-2325.9,2589.4,'glass'],[-2330.3,2598.2,'front'],[-2362.3,2581.4,'louvre'],[-2343.5,2552.1,'glass']]);
export const HYORING=ring([[-2303.8,2310.8,'road'],[-2325.4,2348.5,'end'],[-2348.8,2334.9,'back'],[-2327.3,2297.2,'end']]);
export const WHITERING=ring([[-2263.3,2228.4,'ribs'],[-2273.3,2245,'step'],[-2271,2243.9,'step'],[-2264.6,2247.8,'ribs'],[-2287,2286.6,'end'],[-2301.5,2278.1,'ribs'],[-2287.7,2255.6,'step'],[-2295.9,2251.3,'ribs'],[-2277.6,2219.8,'step']]);
export const KPXRING=ring([[-2239.6,2165.7,'end'],[-2220.5,2176.7,'road'],[-2239.7,2208.2,'end'],[-2258.7,2196.9,'road'],[-2243.7,2170.6,'end']]);
// The roof box of the Hyosung Building: near the southern end and close to the road.
const onHyo=(a,b)=>[-2325.4-CENTRE[0]-.8646*a+.4971*b,2348.5-CENTRE[1]-.5025*a-.8677*b];
export const HYOBOX=ring([[3.2,3],[19.5,3],[19.5,24],[3.2,24]].map(([a,b],i)=>[...onHyo(a,b).map((v,j)=>v+CENTRE[j]),i%2?'':'']));
export const HEIGHTS={hyo:61};

export async function gongdeok(site) {
  const k=tools(site,[['louvre',[190,173,146]],['pier',[92,92,94]],['navy',[30,39,49],[6,8,10]],['frame',[70,76,82]],['charcoal',[44,50,56]],['band',[112,120,126]],['white',[232,232,228]],['chalk',[206,206,202]],['tealline',[122,144,150]],['deepteal',[44,62,70],[7,10,11]],
    ['roof',[126,128,126]],['steel',[152,156,158]],['letters',[240,240,238],[250,250,246]],['shade',[84,84,84]],['bench',[214,196,150]]],146,150);
  const {cell,uv,png,put,world,detail,face,each,deck,plain,wrap,rim,inner,tile,sign}=k, G=site.ground;
  const at=({q})=>q.map(world), ground=l=>G+l-BASE;

  // ---- pictures: two bays by two storeys, 62 by 62 ----
  const lamp=q=>mix([214,208,186],[108,108,98],q);
  for(let n=0;n<2;n++){
    // S-OIL: deep blue glass, 4 m panes, a fine line above and below a darker band at every floor.
    cell('deep'+n,n*63,0,62,62,(u,v,i,j)=>{const a=i%31,b=j%31,p=floor(i/31)+n*2,row=floor(j/31)+n*3;
      if(b===8||b===0)return pair([68,82,96],[7,9,11]); if(a<1)return pair([46,62,80],[6,8,10]); if(b<8)return pair(jitter([22,32,43],p,row,.15),[5,7,9]);
      const open=hash(p*3+1,row)>.93&&b>15&&b<24; if(open)return pair([92,132,176],[60,70,80]);
      return pair(mix([48,72,98],[20,33,49],(b-8)/22*.7+.3*hash(p,row)),hash(p,row+7)>.8?lamp((b-8)/22):[7,11,16]);});
    // Hyosung: nearly black glass, four slim panes a bay, a grey band at every floor.
    cell('ink'+n,126+n*63,0,62,62,(u,v,i,j)=>{const b=j%31,p=floor(i/7.8)+n*8,row=floor(j/31)+n*2;
      if(b<3)return pair(b===1?[118,126,132]:[92,100,106],[8,9,10]); if(i%7.8<1)return pair([42,50,58],[6,7,8]); if(b===20)return pair([40,48,56],[6,7,8]);
      const on=hash(floor(p/2),row+5)>.8; return pair(b>20?jitter([26,34,42],p,row,.2):hash(p,row+3)>.92?[86,110,120]:mix([50,66,80],[22,30,40],(b-3)/17*.6+.4*hash(p,row)),b<20&&on?lamp((b-3)/17):[6,8,11]);});
    // KPX: blue green glass, 3 m panes, thin pale lines.
    cell('lagoon'+n,252+n*63,0,62,62,(u,v,i,j)=>{const b=j%31,p=floor(i/15.5)+n*4,row=floor(j/31)+n*2;
      if(b<2)return pair([138,158,164],[9,11,12]); if(i%15.5<1)return pair([66,88,96],[7,9,10]); if(b>22)return pair(jitter([50,74,84],p,row,.15),[6,9,10]);
      return pair(mix([112,144,156],[44,72,84],(b-2)/20*.6+.4*hash(p,row)),hash(p,row+9)>.78?lamp((b-2)/20):[8,12,14]);});
  }
  // Louvres of S-OIL: one storey has a deep beige shelf and five fine ones before dark teal glass.
  cell('blades',378,0,62,62,(u,v,i,j)=>{const b=j%31,row=floor(j/31);if(b<5)return pair(b===4?[126,108,82]:[196,178,148],[12,11,9]);
    const c=(b-5)%5.2; if(c>3.7)return pair(c>4.6?[112,98,78]:[172,157,130],[10,9,8]);
    const p=floor(i/15.5);return pair(i%15.5<1?[34,44,52]:mix([38,70,84],[14,26,36],hash(p,row)*.5+c/8),hash(p,row+2)>.78?[150,146,122]:[6,9,11]);});
  // White building: two bays of 3.7 m. A broad rib, a slim one, dark glass between.
  cell('ribs',441,0,62,62,(u,v,i,j)=>{const a=i%31,b=j%31,row=floor(j/31),rib=a<11||a>18&&a<23;
    if(rib)return pair(a===10||a===22?[186,186,182]:[232,232,228],[9,9,9]); return pair(b<8?[92,94,96]:mix([72,80,88],[34,40,46],(b-8)/22),b>8&&hash(floor(i/31),row+3)>.72?lamp((b-8)/22):[7,8,9]);});
  cell('panel',0,64,62,62,(u,v,i,j)=>pair(i%31<1||j%31<1?[208,208,204]:jitter([231,231,227],i/31|0,j/31|0,.02),[9,9,9]));
  // Its strip of small windows over salmon panels, 2.6 m by two storeys.
  cell('salmon',63,64,30,62,(u,v,i,j)=>{const b=j%31;return pair(i<2||i>27?[214,214,210]:b<11||b>29?jitter([206,146,122],1,j>>2,.05):i===15||b===11?[70,70,70]:mix([70,76,80],[34,38,42],(b-11)/18),i>1&&i<28&&b>11&&b<30&&hash(floor(j/31),4)>.4?lamp((b-11)/18):[6,6,6]);});
  cell('shops',94,64,110,28,shops);
  // Lobby of S-OIL: 17 m by 8 m, tall panes, warm hall behind, granite piers.
  cell('lobby',94,94,110,30,(u,v,i,j)=>{const a=i%55;if(a<9)return pair(jitter([96,96,98],i>>3,j>>3,.05),[14,13,12]);if((a-9)%11.5<1||j===9)return pair([58,66,72],[12,12,12]);
    const q=j/30;return pair(mix([48,60,68],[86,76,62],q*.8+.2*hash(i>>3,j>>2)),mix([214,196,150],[150,124,88],q));});
  // Entrance hall of Hyosung and KPX: 12 m by 6 m.
  cell('hall',205,64,62,30,(u,v,i,j)=>i%31<4?pair([92,96,100],[12,12,12]):i%9<1||j===8?pair([64,72,78],[10,10,10]):pair(mix([70,88,96],[52,56,56],j/30+.3*hash(i>>2,j>>2)),mix([236,222,184],[150,132,98],j/30)));

  // Bays of about w metres between l and r, two to a picture, from y up over n storeys of S.
  const span=(s,l,r,w,y,S,n,pic,seed,only)=>{const c=max(1,round((r-l)/w)),b=(r-l)/c;
    for(let j=0;j<n;j+=2)for(let a=0;a<c;a+=2){const d=min(c,a+2),h=min(2,n-j),t=floor(hash(a+seed,j+3)*4),u=(d-a)/2;
      put(s,l+a*b,l+d*b,y+j*S,y+(j+h)*S,0,only?pic:pic+(t&1),t&2?u:0,t&2?0:u,0,h/2);}};
  // Does the wall start near this place on the map?
  const starts=(s,[X,Z])=>{const [x,z]=world([X-CENTRE[0],Z-CENTRE[1]]),a=s.p(0,0,0),b=s.p(s.length,0,0);return hypot(a[0]-x,a[2]-z)<hypot(b[0]-x,b[2]-z);};

  // ---- S-OIL: glass, with beige louvres round the corner to the junction that end at a slanted edge ----
  {
    const g=ground(LEVEL.oil), q=at(OILRING), f=8.6, n=23, base=g+f, S=4.28, top=base+n*S, end=g+OIL, corner=[-2362.3,2581.4];
    plain(q,G-5,g,'shade'); each(q,(s,i)=>{if(s.length<5)s.surface(0,s.length,g,base-.9,0,uv('pier'));else span(s,0,s.length,8.5,g,(f-.9)/2,2,'lobby',i,true);}); plain(q,base-.9,base,'pier');
    // How far the louvres reach from the corner at height h above the canopy.
    const reach=(h,L)=>min(L-3,4+.107*h);
    each(q,(s,i)=>{const t=OILRING.t[i],L=s.length;
      if(t==='plain'){s.surface(0,L,base,end,0,uv('pier'));return;}
      if(t==='glass'){span(s,0,L,4,base,S,n,'deep',i*9);s.surface(0,L,top,end,0,uv('navy'));return;}
      const near=starts(s,corner), x=a=>near?a:L-a, seg=(a,b)=>[min(x(a),x(b)),max(x(a),x(b))];
      // On the wall to the junction the louvres run on nearly to the other end.
      const edge=h=>t==='front'?reach(h,L):L-reach(h*.55,L)*.9;
      for(let j=0;j<n;j++){const y=base+j*S,e=edge((j+.5)*S),c=max(1,round((L-e)/4)),b=(L-e)/c;
        {const m=Math.ceil(e/8);for(let a=0;a<m;a++){const [l,r]=seg(a*e/m,(a+1)*e/m);put(s,l,r,y,y+S,.02,'blades',0,min(1,e/m/8),0,.5);}}
        for(let a=0;a<c;a+=2){const d=min(c,a+2),[l,r]=seg(e+a*b,e+d*b),k2=floor(hash(a+i,j+3)*4);put(s,l,r,y,y+S,0,'deep'+(k2&1),0,(d-a)/2,k2&2?.5:0,k2&2?1:.5);}
        detail(()=>{const e0=edge(j*S)-.3,[l,r]=seg(-.45,e0);s.extrusion(l,r,y+S-.62,y+S-.05,0,.62,uv('louvre'));for(let m=1;m<5;m++)s.extrusion(l,r,y+(m-.2)*.72,y+(m-.2)*.72+.13,0,.5,uv('louvre'));});
      }
      s.surface(0,L,top,end,0,uv('navy'));
      // The slanted edge stands out as a dark grey pier.
      const D=.75,w=.55,y0=base-2,p=s.p,[l0,r0]=seg(edge(-2)-w,edge(-2)+w),[l1,r1]=seg(edge(top-base)-w,edge(top-base)+w),c=uv('pier');
      face([p(l0,y0,D),p(l1,end,D),p(r1,end,D),p(r0,y0,D)],c);
      face([p(l0,y0,0),p(l1,end,0),p(l1,end,D),p(l0,y0,D)],c); face([p(r0,y0,D),p(r1,end,D),p(r1,end,0),p(r0,y0,0)],c);
      s.cap(l1,r1,end,0,D,c);
    });
    // Canopy over the pavement, a low wall of beige stone in front of the hall.
    each(q,(s,i)=>{if(OILRING.t[i]!=='front')return;s.extrusion(0,s.length,base-.95,base-.35,0,1.7,uv('pier'));
      detail(()=>{const near=starts(s,corner),L=s.length,[l,r]=near?[L*.52,L*.86]:[L*.14,L*.48];s.extrusion(l,r,g-.5,g+2.1,.7,1.1,uv('bench'));});});
    rim(q,end,.35,1.3,'navy'); const c=inner(q,4);plain(c,end-1.3,end+1.6,'frame');deck(c,end+1.6);
  }

  // ---- Hyosung Building: black glass, grey bands, a dark box with the name on the roof ----
  {
    const g=ground(LEVEL.hyo), q=at(HYORING), f=6, n=14, top=g+HEIGHTS.hyo, S=(top-1-g-f)/n, lid=g+HYO;
    plain(q,G-5,g,'shade'); wrap(q,g,g+f-.6,()=>'hall',12); plain(q,g+f-.6,g+f,'band');
    each(q,(s,i)=>span(s,0,s.length,6.2,g+f,S,n,'ink',i*11)); plain(q,top-1,top,'band');
    detail(()=>each(q,s=>{for(let j=0;j<=n;j++)s.extrusion(0,s.length,g+f+j*S,g+f+j*S+.32,0,.16,uv('band'));}));
    rim(q,top,.3,.9,'band');
    const b=at(HYOBOX);plain(b,top-.9,lid,'charcoal');deck(b,lid);
    const O=[-2325.4,2348.5];
    each(b,s=>{const [mx,,mz]=s.p(s.length/2,0,0),[ox,oz]=world([O[0]-CENTRE[0],O[1]-CENTRE[1]]);if(hypot(mx-ox,mz-oz)<15)sign(s,'HYOSUNG',.21,lid-4.9,'letters',.25,0,1.4);});
    // Railing, cooling units beside the box.
    detail(()=>{const u=(a,c,w,d,h)=>{const r=[[a,c],[a+w,c],[a+w,c+d],[a,c+d]].map(p=>world(onHyo(...p)));const o=typedRing(r);plain(o,top-.9,top+h,'steel');deck(o,top+h,'steel');};u(5,27,6,4,2.2);u(13,28,5,8,1.8);u(5,34,5,4,2.4);});
  }

  // ---- the white building: ribs to the road, a blank end with one strip of windows ----
  {
    const g=ground(LEVEL.white), q=at(WHITERING), f=5.4, n=14, top=g+WHITE, S=(top-4-g-f)/n, Y=g+f+n*S;
    plain(q,G-5,g,'shade'); wrap(q,g,g+f-.9,()=>'shops',13,1,i=>WHITERING.t[i]==='step'); each(q,(s,i)=>{if(WHITERING.t[i]==='step')s.surface(0,s.length,g,g+f-.9,0,uv('white'));}); plain(q,g+f-.9,g+f,'white');
    each(q,(s,i)=>{const t=WHITERING.t[i],L=s.length;
      if(t==='ribs'){span(s,.7,L-.7,3.7,g+f,S,n,'ribs',i,true);for(const [a,b] of [[0,.7],[L-.7,L]])s.surface(a,b,g+f,Y,0,uv('white'));
        detail(()=>{const c=round((L-1.4)/3.7),b=(L-1.4)/c;for(let a=0;a<c;a++){const m=.7+a*b;s.extrusion(m+b*.02,m+b*.34,g+f,Y+.5,0,.45,uv('white'));s.extrusion(m+b*.62,m+b*.73,g+f,Y+.5,0,.3,uv('white'));}});}
      else if(t==='end'){const near=starts(s,[-2301.5,2278.1]),[a,b]=near?[2.2,4.8]:[L-4.8,L-2.2];
        tile(s,0,a,g+f,Y,'panel',6,S*2);tile(s,b,L,g+f,Y,'panel',6,S*2);for(let j=0;j<n;j+=2)put(s,a,b,g+f+j*S,g+f+(j+2)*S,-.0,'salmon');}
      else tile(s,0,L,g+f,Y,'panel',6,S*2);
      s.surface(0,L,Y,top,0,uv('white'));});
    rim(q,top,.45,1.1,'white');
    const box=[[-2276,2262],[-2286,2279.5],[-2295,2274.5],[-2285,2257]].map(([a,b])=>world([a-CENTRE[0],b-CENTRE[1]])),o=typedRing(box);plain(o,top-1.1,top+4.2,'chalk');deck(o,top+4.2);
  }

  // ---- KPX Tower: blue green glass, a smooth dark head to the road and a framed loggia on the end ----
  {
    const g=ground(LEVEL.kpx), q=at(KPXRING), f=6, n=15, top=g+KPX, S=(top-1.2-g-f)/n, head=g+f+12*S;
    plain(q,G-5,g,'shade'); wrap(q,g,g+f-.6,()=>'hall',12); plain(q,g+f-.6,g+f,'frame');
    each(q,(s,i)=>{const t=KPXRING.t[i],L=s.length;
      if(t==='road'){span(s,0,L,6,g+f,S,12,'lagoon',i*7);s.surface(0,L,head,top,.12,uv('deepteal'));}
      else span(s,0,L,6,g+f,S,n,'lagoon',i*7);
      if(t==='end'){s.surface(0,L,top-1.2,top,0,uv('deepteal'));if(L>20){ // the loggia: a dark field in a pale frame, two storeys high
        const l=L*.16,r=L*.74,y=g+f+12.4*S,Yy=g+f+14.6*S;s.surface(l,r,y,Yy,.1,uv('navy'));detail(()=>{for(const [a,b,c,d] of [[l,r,y-.25,y],[l,r,Yy,Yy+.25],[l-.25,l,y,Yy],[r,r+.25,y,Yy]])s.extrusion(a,b,c,d,0,.45,uv('steel'));});}}
      detail(()=>{for(let j=0;j<=12;j++)s.extrusion(0,L,g+f+j*S-.02,g+f+j*S+.2,0,.18,uv('tealline'));for(const a of [0,L-.35])s.extrusion(a,a+.35,g+f,top,0,.22,uv('frame'));});});
    rim(q,top,.3,1,'deepteal'); const c=inner(q,4.4);plain(c,top-1,top+2.6,'chalk');deck(c,top+2.6);
  }

  const asset=await pack(k,png);
  const solid=[[OILRING,OIL-1.3,'oil'],[HYORING,HEIGHTS.hyo-.9,'hyo'],[HYOBOX,HYO,'hyo'],[WHITERING,WHITE-1.1,'white'],[KPXRING,KPX-1,'kpx']];
  return {asset,coll:solid.map(([{q},h,l])=>({pts:q,low:-6,h:+(ground(LEVEL[l])+h).toFixed(2)}))};
}
// A ring of world points, turned clockwise on the map.
function typedRing(list){return typed(list.map(p=>[...p,''])).q;}
