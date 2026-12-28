// Korea Gas Corporation, 120 Cheomdan-ro, Daegu. Site boundary of the
// connected building from OpenStreetMap contributors (ODbL), way 960121300.
// Retain the separate guard building, both streets and the northern pitch.
// Glass courses and folded roof based on the completed building.
import {addBox,addStrut,addBlob,addZelkovaTree,addPolyFrustum} from './lib/heritage-park-kit.mjs';
import {farBox,flat,inset,letters,parapet,prism,rect,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=154557,z=186366,ry=.167,skirt=-10,deck=13.42,eaves=45.9,top=50.18;
const outline=[[-30.85,-63.18],[-55.19,-61.1],[-56.71,-23.52],[-57.27,-9.5],[-75.21,-7.74],
  [-77.8,19.06],[-77.75,19.86],[-75.32,59.93],[-34.7,57.79],[-24.11,22.78],[50.87,22.79],
  [74.91,27.4],[96.4,48.71],[125.82,23.05],[81.37,-12.52],[59.29,-17.37],[-12.47,-16.83],
  [-19.68,-16.64],[-23.64,-47.08],[-31.47,-46.43]];
const projected=P=>P.map(k=>toWorld(...k,ry).map(n=>+n.toFixed(4)));
// Trace the forecourt and the panel roofs as well as the office.
// The notch west of the drive leaves the small neighbouring shed free.
const plan=projected([
  [-79.34,63.88],[-75.92,63.88],[-78.27,25.11],[-79.66,23.57],[-76.51,-9.04],[-58.64,-10.79],
  [-56.56,-62.41],[-29.37,-64.73],[-29.99,-47.98],[-22.41,-48.61],[-18.45,-18.21],[59.33,-18.79],
  [65.37,-18.37],[71.28,-17.23],[82.62,-13.07],[93.35,-6.92],[108.4,4.78],[123.69,19.03],
  [128.37,22.71],[96.16,50.8],[93.41,47.01],[80.76,35.02],[72.81,54.21],[77.46,57.77],
  [78.93,59.69],[80.17,64.32],[78.93,68.95],[77.46,70.87],[73.31,73.26],[70.91,73.58],
  [61.15,72.29],[57.83,89.33],[39.15,89.33],[36.23,71.55],[23.18,76.96],[19.48,77.45],
  [15.78,76.96],[12.34,75.53],[9.38,73.27],[7.12,70.31],[4.16,63.17],[7.12,56.03],
  [12.08,49.56],[7.17,43.17],[6.1,39.17],[6.38,37.1],[11.62,24.44],[-23.74,24.44],
  [-35.67,63.88],[-9.52,63.88],[-9.52,81.36],[-79.34,81.36]
]),coll=[],plat=[];
const facade=civicGlass({seed:960121300,base:[37,89,157],occupancy:.34,rough:.25,metal:.18});
const {b,lit,glass,wrap}=facade;
const steel=0x587081,slate=0x395066,ink=0x213548,white=0xf6f6ee,silver=0xaebfce,pearl=0xe2e5e8;
const sage=0x6a8654,glade=0x788c58,sand=0xc2b5a2,bronze=0x8f6a4a,grit=0x918e86;
const mix=(a,d,t)=>a.map((v,i)=>v+t*(d[i]-v));
const arc=(a,b,c,d,n)=>Array.from({length:n},(_,i)=>{
  const t=i/n,P=mix(a,b,t),Q=mix(b,c,t),R=mix(c,d,t);
  return mix(mix(P,Q,t),mix(Q,R,t),t);
});
const beam=(a,d,r,c)=>addStrut(b,a,d,r,c);
const box=(...args)=>addBox(b,...args);
const face=(P,c)=>b.pushQuad(0,...P,c);
const cap=(P,y,h,c)=>prism(b,P,y,h,c,{bottom:true});
const front=(a,c,y,h,v)=>[[a,y,v],[c,y,v],[c,h,v],[a,h,v]];
const pole=(u,v,y,h,r,R,c,n=10)=>addPolyFrustum(b,{cx:u,cz:v,r0:r,r1:R,y0:y,y1:h,hex:c,sides:n});
// Cool lobby panes and a violet strip for the long return under the eave.
for(let j=0;j<32;j++)for(let i=448;i<512;i++){
  const k=4*(512*j+i);
  facade.day.data.set([163,186,210],k);
  facade.night.data.set([155,137,253],k);
}
for(let j=32;j<140;j++)for(let i=0;i<512;i++){
  if(i%8===0||j%12===8||j%12===6||j%12===7)continue;
  const k=4*(512*j+i);
  facade.day.data[k]+=24;facade.day.data[k+1]+=16;facade.day.data[k+2]-=31;
}
const approach=[...arc(outline[10],[76.41,22.5],[85.59,33.63],outline[12],13),outline[12]];
const rear=[...arc(outline[13],[106.79,4.74],[85.16,-17.23],outline[15],13),outline[15]];
const lobby=[...outline.slice(0,6),[-29.1,19.27],outline[9],[38.3,22.78],[39.12,17.83],
  [57.78,17.83],[57.91,23.17],...approach.slice(2),...rear,...outline.slice(16)];
const capLine=[...outline.slice(0,6),[-29.1,19.27],outline[9],...approach,...rear,...outline.slice(16)];
prism(b,lobby,skirt,-1.76,slate);
wrap(lobby,-1.76,deck-.74,3,{pitch:1.49,floor:31});
const trim=inset(capLine,.59);
cap(trim,deck-.74,deck,pearl);
parapet(b,trim,deck,.42,white,{t:.17});
coll.push({pts:lobby,h:deck-.74},{pts:trim,low:deck-.74,h:deck+.42});
for(const u of [-68,-54.8,-42.15]){
  const foot=rect(u-.65,u+.65,48.16,49.51);
  prism(b,foot,skirt,5.03,pearl);
  coll.push({pts:foot,h:5.03});
}
// A white box projects over the column line of the lower hall. A deep
// opening on the south and six narrower bays to the west expose its scale.
const hall=[outline[5],[-29.1,19.27],outline[9],outline[8],outline[7]];
const base=[outline[5],[-29.1,19.27],outline[9],[-30.53,43.12],[-73.96,44.47]];
// End the glazing at the underside of the projecting hall. A taller
// pane shares the first strip of the white wall at the north return.
const soffit=4.98;
wrap(base,skirt,soffit,1,{pitch:1.46,floor:38});
coll.push({pts:base,h:soffit});
cap(hall,soffit,15.93,pearl);
coll.push({pts:hall,low:soffit,h:16.41});
flat(b,inset(hall,-.44),15.954,sage);
parapet(b,hall,15.93,.48,white,{t:.215});
for(const [a,c] of [[outline[8],outline[7]],[outline[7],outline[5]]]){
  const {L,at:f}=wallFrame(a,c),isWest=a===outline[7];
  const gap=isWest?1.46:8.22,w=isWest?L-gap:L-2.16,n=Math.round((w-gap)/1.39);
  glass([f(w,5.76,.074),f(gap,5.76,.074),f(gap,15.09,.074),f(w,15.09,.074)],n,2,4,31);
  for(let i=0;i<=n;i++){
    const u=gap+(w-gap)*i/n;
    beam(f(u,5.73,.15),f(u,15.05,.15),i%4?.064:.123,i%4?ink:steel);
  }
  for(const y of [5.74,9.88,10.47,15.03])beam(f(gap,y,.18),f(w,y,.18),.132,slate);
  for(const p of [gap-.64,w+.64])beam(f(p,4.98,.24),f(p,15.62,.24),.61,white);
}
for(let i=0;i<5;i++){
  const u=-70.15+i*6.42;
  box(u,u+4.95,15.95,16.18,24.06,36.82,i%2?glade:0x839058);
}
// Eight courses rise over the three-level lobby. Leave two of them open
// at the west, where the office projects out over the auditorium.
const west=-57.25,joint=-15.38,turn=48,end=113,span=(eaves-deck)/8;
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>t*t*(3-2*t);
const fold=u=>top-.18-34.43*smooth(clamp((u-27.6)/63))+1.26*clamp((u-91)/22)**2;
const head=u=>Math.min(eaves,fold(u)-.98);
const lean=(u,y)=>(eaves-y)*.44*clamp((joint-u)/(joint-west));
// The wing bends in plan as well as section. The south edge of the
// office leans towards the forecourt, the north stays upright.
function line(u,y,front,d=0){
  const t=clamp((u-turn)/(end-turn));
  const a=u+lean(u,y)+t*(front?-17.67:11.78);
  const v=front?17.92+.113*(y-deck)+27.82*t*t+d:-15.81+37.75*t*t-d;
  return [a,y,v];
}
const S=(u,y,d)=>line(u,y,true,d),N=(u,y,d)=>line(u,y,false,d);
const edge=(u,y)=>[S(u,y),N(u,y)].map(([a,,v])=>[a,v]);
function glassCourse(P,n,j,k,upperA,upperD){
  const i=facade.uv.length;
  glass(P,n,k,j,2);
  // Trim the curtain wall at the roof without stretching the upper panes.
  facade.uv[i+5]=(512-(2+upperD)*12+.5)/512;
  facade.uv[i+7]=(512-(2+upperA)*12+.5)/512;
}
function wall(a,d,index){
  const start=a<joint?2:0,y=deck+span*start;
  const high=head(a),h=head(d),n=Math.max(1,Math.round((d-a)/1.52));
  const A=(high-y)/span,D=(h-y)/span;
  glassCourse([S(a,y),S(d,y),S(d,h),S(a,high)],n,index*5%50,8-start,A,D);
  glassCourse([N(d,y),N(a,y),N(a,high),N(d,h)],n,(index*7+5)%50,8-start,D,A);
  for(let k=0;k<n;k++){
    const u=a+(d-a)*k/n;
    beam(S(u,y,.12),S(u,head(u),.12),k?.067:.139,k?steel:pearl);
    beam(N(u,y,.085),N(u,head(u),.085),k?.052:.09,k?slate:silver);
  }
  for(let j=start;j<=8;j++){
    const level=deck+span*j;
    if(Math.max(high,h)<level-.15)continue;
    // Cut a horizontal sill where it meets the curved eave.
    const q=Math.abs(h-high)>.001?clamp((level-.15-high)/(h-high)):0;
    const l=high<level-.15?a+(d-a)*q:a,r=h<level-.15?a+(d-a)*q:d;
    if(r-l<.05)continue;
    const bottom=level-.18,above=Math.min(level+.16,eaves);
    face([S(l,bottom,.56),S(r,bottom,.56),S(r,above,.56),S(l,above,.56)],white);
    face([S(l,above,.56),S(r,above,.56),S(r,above),S(l,above)],silver);
    face([S(l,bottom),S(r,bottom),S(r,bottom,.56),S(l,bottom,.56)],ink);
    if(j>start&&j<8){
      const y=bottom+.023,h=above-.032;
      lit([S(l,y,.574),S(r,y,.574),S(r,h,.574),S(l,h,.574)],'frost');
    }
    face([N(r,bottom,.22),N(l,bottom,.22),N(l,above,.22),N(r,above,.22)],silver);
    if(level+1.3<Math.min(high,h)){
      face([S(l,level+.82,.12),S(r,level+.82,.12),S(r,level+1.08,.12),S(l,level+1.08,.12)],slate);
    }
  }
  face([S(a,high),S(d,h),N(d,h),N(a,high)],slate);
}
const seq=(a,c,n)=>Array.from({length:n},(_,i)=>a+(c-a)*i/n);
const cuts=[...seq(west,joint,7),...seq(joint,27.6,7),...seq(27.6,turn,10),
  ...seq(turn,90.6,21),...seq(90.6,end,7),end];
for(let i=0;i<cuts.length-1;i++)wall(cuts[i],cuts[i+1],i);

// Raked west end, two shadow slots in the metal and an open soffit.
const low=deck+span*2;
const edgePoint=(v,y,d=0)=>[west+lean(west,y)-d,y,v];
face([N(west,low),S(west,low),S(west,eaves),N(west,eaves)],pearl);
face([N(west,low),N(joint,low),S(joint,low),S(west,low)],silver);
glass([N(joint,deck),S(joint,deck),S(joint,low),N(joint,low)],21,2,11,31);
for(const v of [-1.2,2.47]){
  const a=low+2.1,d=eaves-2.94;
  face([edgePoint(v,a,.12),edgePoint(v+1.62,a,.12),edgePoint(v+1.62,d,.12),edgePoint(v,d,.12)],ink);
  beam(edgePoint(v,a,.25),edgePoint(v,d,.25),.111,steel);
}
for(const v of [-11,-4,14.71]){
  const u=-34+v*.17;
  for(const side of [-1,1]){
    const p=[u,deck,v],q=[u+side*3.26,low,v];
    beam(p,q,.57,pearl);
    coll.push({pts:rect(Math.min(u,q[0])-.45,Math.max(u,q[0])+.45,v-.45,v+.45),low:deck,h:low});
  }
}
for(let j=2;j<8;j++){
  const y=deck+span*j,h=y+span;
  coll.push({pts:[...edge(west,y+.5*span),...edge(joint,y+.5*span).reverse()],low:y,h});
}
coll.push({pts:[...edge(joint,eaves),...edge(32,eaves).reverse()],low:deck,h:eaves});

// The long name sits directly on the curtain wall between two projecting
// fins. Letter strokes are built in place rather than taken from a logo.
const litType={pushQuad:(_,a,d,c,e)=>lit([a,d,c,e],'white')};
const [hx,,hz]=S(-34.46,44.36,.82);
letters(b,'한국가스공사',{x:hx,y:42.61,z:hz-.04,h:2.49,weight:.159,track:.169,hex:ink,depth:.027});
letters(litType,'한국가스공사',{x:hx,y:42.61,z:hz,h:2.49,weight:.094,track:.169,depth:.027});
// The top canopy bends down to meet the eastern roof garden. Model the
// exposed steel lip, soffit, roof sheet and the illuminated edge separately.
const visor=-34.37;
function roofPoint(u,t,d=0){
  const h=fold(u)+d;
  return mix(S(u,h,1.56),N(u,h,1),t);
}
const roofCuts=[visor,...cuts.filter(t=>t>visor)];
for(let i=1;i<roofCuts.length;i++){
  const a=roofCuts[i-1],d=roofCuts[i];
  const row=(t,h)=>[roofPoint(a,t,h),roofPoint(d,t,h)];
  const [A,D]=row(0,0),[F,C]=row(1,0),[G,H]=row(0,-.96),[P,Q]=row(1,-.96);
  face([A,D,C,F],i%3?pearl:0xd8e2e5);
  face([G,P,Q,H],slate);
  face([G,H,D,A],white);
  face([Q,P,F,C],white);
  beam(A,D,.175,white);
  beam(F,C,.163,silver);
  const lamp=(u,h)=>roofPoint(u,-.006,h);
  lit([lamp(a,-.731),lamp(d,-.731),lamp(d,-.228),lamp(a,-.228)],'sky');
  beam(G,H,.137,silver);
  for(const t of [.14,.81])beam(roofPoint(a,t,.034),roofPoint(d,t,.034),.063,white);
  if(a>37.8){
    // The edge is visible from above the low wing as well as along the
    // street. Recess the roof drains between narrow standing seams.
    for(const t of [.116,.885])face([roofPoint(a,t,.096),roofPoint(d,t,.096),
      roofPoint(d,t+.012,.096),roofPoint(a,t+.012,.096)],steel);
    if(i%2===0)beam(roofPoint(a,.06,.023),roofPoint(a,.95,.023),.078,silver);
  }
  if(i===1)face([P,G,A,F],white);
  if(i===roofCuts.length-1)face([H,Q,C,D],white);
}
// Keep the roof profile in the world collider. Fall runs from the first
// edge of a strip towards the next edge, as on the sloping walkways.
const roofCell=(a,d,low,h,k,plate)=>{
  const edge=u=>(plate?[roofPoint(u,0),roofPoint(u,1)]:[S(u,head(u)),N(u,head(u))]).map(([p,,q])=>[p,q]);
  const highEdge=edge(h>=k?a:d),lowEdge=edge(h>=k?d:a),[p,q]=highEdge.map(v=>v[0]);
  const r=highEdge[0][1],s=highEdge[1][1],[u,v]=mix(lowEdge[0],lowEdge[1],.5);
  const span=Math.abs((q-p)*(v-r)-(s-r)*(u-p))/Math.hypot(p-q,r-s);
  const fall=Math.abs(h-k);
  coll.push({pts:[...highEdge,...lowEdge.reverse()],low,h:Math.max(h,k),...(fall>.01?{fall:[fall,span]}:{})});
};
const spans=[visor,27.6,32,37.8,...seq(42,90.6,14),end];
for(let i=1;i<spans.length;i++){
  const a=spans[i-1],d=spans[i];
  if(a>=32)roofCell(a,d,deck,head(a),head(d),false);
  roofCell(a,d,Math.min(fold(a),fold(d))-.96,fold(a),fold(d),true);
}
// A recessed plant deck behind the open western visor.
for(let i=0;i<9;i++){
  const u=-30.12+i*7.11;
  for(const v of [-11.16,16.69]){
    box(u-.19,u+.19,eaves-.06,fold(u)-.9,v-.21,v+.21,white);
  }
  if(i===8)continue;
  box(u+.51,u+6.67,eaves,eaves+2.12,-5.14,7.77,steel);
  for(let k=0;k<5;k++){
    const y=eaves+.31+k*.32;
    face(front(u+.75,u+6.4,y,y+.14,7.79),ink);
  }
}
for(let i=0;i<2;i++){
  const u=-32+i*34.25;
  for(let j=0;j<4;j++){
    const v=-11.68+j*6.71;
    for(let k=0;k<9;k++){
      const a=u+3.24*k;
      face([[a,50.03,v],[a,49.99,v+5.73],[a+3.14,49.99,v+5.73],[a+3.14,50.03,v]],(k+j)%2?0x274e64:slate);
      for(const z of [v+1.9,v+3.8])face([[a,50.06,z],[a,50.06,z+.073],[a+3.14,50.06,z+.073],[a+3.14,50.06,z]],silver);
    }
  }
}
// Sawtooth screens at the back of the auditorium wing.
const plant=rect(-53.47,-33.75,-57.95,-24.1);
prism(b,plant,deck,deck+1.19,silver);
coll.push({pts:plant,low:deck,h:deck+1.19});
for(let j=0;j<6;j++){
  const v=-55.67+4.78*j;
  for(let i=0;i<4;i++){
    const u=-52.81+i*4.68;
    box(u,u+4.21,deck+1.19,deck+1.9,v,v+3.68,pearl);
    for(let k=0;k<5;k++)flat(b,rect(u+.28,u+3.93,v+.27+.67*k,v+.55+.67*k),deck+1.92,slate);
  }
}

// Triple entrance under the projecting canopy. The glass vestibule fills
// the recess below the second floor. Leave the covered forecourt open.
const porch=rect(39.71,56.29,17.68,22.43);
wrap(porch,.18,5.9,1,{pitch:1.32,floor:31});
cap(porch,5.9,6.43,ink);
coll.push({pts:porch,h:6.43});
for(const u of [42.58,48,53.42]){
  box(u-1.96,u+1.96,.36,4.27,22.44,22.61,ink);
  lit(front(u-1.86,u+1.86,.975,3.97,22.62),'lobby');
  for(let i=0;i<4;i++){
    const a=u-1.84+i*.935;
    glass(front(a,a+.88,.99,3.91,22.64),1,1,43+i,32);
    if(i===1||i===2)box(a+.41,a+.45,1.754,2.464,22.64,22.77,silver);
    box(a,a+.87,1.974,2.074,22.655,22.68,pearl);
  }
  box(u-1.86,u+1.86,4.16,4.32,22.45,22.86,steel);
  lit(front(u-1.76,u+1.76,4.18,4.27,22.87),'warm');
}
box(39.47,56.5,4.73,6.08,22.42,22.76,slate);
letters(litType,'한국가스공사',{x:48,y:4.94,z:22.81,h:.87,weight:.046,track:.113,depth:.016});
const canopy=[[33.25,22.18],[39.42,19.2],[57.67,19.2],[63.06,22.71],[60.74,34.82],[35.38,34.82]];
cap(canopy,6.33,6.96,silver);
flat(b,inset(canopy,-.33),7.004,slate);
cap(inset(canopy,.15),6.76,6.95,pearl);
coll.push({pts:canopy,low:6.33,h:7});
for(let i=0;i<=10;i++){
  const u=36.7+i*2.26;
  box(u-.081,u+.081,6.19,6.35,22.67,34.41,ink);
  lit([[u+.116,6.18,23.12],[u+.116,6.18,33.91],[u-.116,6.18,33.91],[u-.116,6.18,23.12]],'warm');
  if(i>0)flat(b,rect(u-2.14,u-.11,23.41,34.12),7.035,0x688190);
}
for(const u of [37.59,58.41]){
  for(const v of [24.41,31.2]){
    pole(u,v,skirt,2.19,.336,.33,silver);
    for(const s of [-1,1])beam([u,1.98,v],[u+s*1.34,6.33,v],.21,white);
    coll.push({pts:rect(u-.35,u+.35,v-.35,v+.35),h:3.14},
      {pts:rect(u-1.47,u+1.47,v-.24,v+.24),low:3.14,h:6.33});
  }
}
lit(front(35.57,60.61,6.42,6.59,34.866),'sky');

// Match the walking surface to the ramp. In local space the paving falls
// to the south, so both world axes contribute to its height at this yaw.
// The western jamb is 76 cm above the central ground reference.
const level=v=>v<24?.914:v<53?.914-(v-24)*.062:-.884-(v-53)*.098;
function pave(a,c,v,A,C,w,color){
  const poly=[[a,v],[c,v],[C,w],[A,w]],h=level(v),s=(level(w)-h)/(w-v);
  const [du,dv]=toWorld(0,s,ry);
  plat.push({pts:projected(poly),slope:[h-s*v,dv,0,du]});
  prism(b,poly,skirt,(_,z)=>level(z),grit);
  face(poly.map(([x,z])=>[x,level(z),z]).reverse(),color);
}
pave(34.02,62.83,22.34,34.02,62.83,24,sand);
pave(34.02,62.83,24,34.02,64.07,53,sand);
pave(34.02,64.07,53,39.85,57.15,88.5,0xc4b8aa);
function stripe(a,c,v,A,C,w,color,offset=.029){
  face([[a,level(v)+offset,v],[A,level(w)+offset,w],[C,level(w)+offset,w],[c,level(v)+offset,v]],color);
}
for(const [v,w,n] of [[24,53,12],[53,88.5,15]]){
  for(let i=0;i<n;i++){
    const p=v+i*(w-v)/n,q=v+(i+1)*(w-v)/n;
    for(let j=-2;j<=2;j++){
      const u=48+j*2.73;
      stripe(u-1.32,u+1.32,p,u-1.32,u+1.32,q-.061,(i+2*j)%3?0xbabab7:0xd0cec9);
    }
    for(const u of [41.1,54.47]){
      stripe(u,u+.34,p,u,u+.34,q,slate,.044);
      stripe(u+.049,u+.118,p,u+.049,u+.118,q,bronze,.051);
    }
    if(i%2===0)stripe(40.86,55.19,p,40.86,55.19,p+.097,steel,.061);
  }
}
for(const u of [39.04,57.04])for(const v of [33,42,51,60]){
  const y=level(v);
  box(u-.229,u+.229,y-.063,y+1.27,v-.229,v+.229,ink);
  for(const k of [-1,1])lit(front(u-k*.197,u+k*.197,y+.81,y+1.16,v+.238*k),'warm');
  coll.push({pts:rect(u-.23,u+.23,v-.23,v+.23),h:y+1.27});
}

// Drainage channel, tactile surfaces and balustrades on the exposed
// sides of the ramp. Keep the bottom landing open across all three axes.
stripe(40.12,55.88,23.064,40.12,55.88,23.3,ink,.023);
for(let i=0;i<54;i++){
  const u=40.21+i*.292;
  stripe(u,u+.052,23.078,u,u+.052,23.284,steel,.04);
}
for(const u of [42.58,48,53.42]){
  for(let i=-3;i<=3;i++){
    const x=u+i*.328;
    stripe(x-.156,x+.156,23.43,x-.156,x+.156,23.829,0xd6a14a,.03);
  }
}
for(const d of [-1,1]){
  const u=d<0?34.24:62.61,U=d<0?34.24:63.85;
  for(const [a,c,v,w,n] of [[u,U,24,53,13],[U,U-d*1.43,53,60.34,4]]){
    for(const k of [.16,.65,1.09])
      beam([a,level(v)+k,v],[c,level(w)+k,w],k===1.09?.071:.047,k<1?steel:silver);
    for(let i=0;i<=n;i++){
      if(i===0&&v===53)continue;
      const x=a+(c-a)*i/n,z=v+(w-v)*i/n,h=level(z);
      beam([x,h-.05,z],[x,h+1.09,z],.069,steel);
    }
    coll.push({pts:[[a-.08,v],[a+.08,v],[c+.08,w],[c-.08,w]],h:level(v)+1.16});
  }
}

// A round garden between the entrance and the parking shade. Three
// terraces step up towards the meadow beside the western hall.
function ring(u,v,r,n=24){
  return Array.from({length:n},(_,i)=>[u+r*Math.cos(2*Math.PI*i/n),v+r*Math.sin(2*Math.PI*i/n)]);
}
function planter(u,v,r,h,count){
  const P=ring(u,v,r);
  prism(b,P,skirt,h,grit);
  prism(b,inset(P,.18),h,h+.23,sand);
  pole(u,v,h+.23,h+.26,r-.53,r-.53,glade,24);
  coll.push({pts:P,h:h+.27});
  for(const k of [-1,1]){
    for(let i=0;i<5;i++){
      const p=i*.21+k*1.57;
      addBlob(b,{x:u+(r-1.83)*Math.cos(p),z:v+(r-1.83)*Math.sin(p),y:h+.67,
        rx:1.43,ry:.81,rz:1.32,midHex:i%2?0x436343:0x5a7345,sub:0,seed:i*221+52});
    }
  }
  for(let j=0;j<count;j++){
    const p=2*Math.PI*j/count+.731,x=u+r*.57*Math.cos(p),z=v+r*.57*Math.sin(p);
    addZelkovaTree(b,{x,z,y:h+.24,detail:'low',seed:84+j,scale:1.16+.31*(j%2)});
    coll.push({pts:rect(x-.33,x+.33,z-.33,z+.33),h:h+4.26});
  }
}
planter(19.48,63.17,13.44,.02,4);
planter(14.1,39.17,7.16,2.91,2);
planter(26.84,30.56,5.91,2.25,1);
planter(70.16,45.1,5.15,.31,1);
planter(70.91,64.32,8.42,-.42,3);

// Open wire ribs describe two twisting leaves over a shallow basin.
// Vary the width and the pitch to keep a gap between the two tips.
const artX=19.48,artZ=63.17;
pole(artX,artZ,.23,.79,6.61,6.52,sand,32);
pole(artX,artZ,.79,.84,5.83,5.83,0x4f878e,32);
pole(artX,artZ,.84,1.69,2.15,1.76,silver,20);
coll.push({pts:ring(artX,artZ,6.51,16),h:.84},{pts:ring(artX,artZ,2,10),h:3.4},
  {pts:rect(artX-5.2,artX+5.2,artZ-2.55,artZ+3.26),low:3.4,h:7.64},
  {pts:rect(artX-6.61,artX+6.61,artZ-3.71,artZ+1.85),low:7.64,h:10},
  {pts:rect(artX+2.99,artX+6.61,artZ-3.63,artZ+1.25),low:10,h:12.15});
for(const side of [-1,1]){
  const p=(t,q)=>{
    const k=Math.sin(t*Math.PI),a=.26+t*.93;
    const r=k*3.15*q;
    return [artX+side*(.68+t*t*5.71)+Math.cos(a)*r,1.67+t*(side<0?8.31:10.48),
      artZ+side*(k*1.23-t*2.19)+Math.sin(a)*r];
  };
  for(let j=0;j<=8;j++){
    const q=(j-4)*.25;
    for(let i=0;i<12;i++)beam(p(i/12,q),p((i+1)/12,q),j%4?.046:.099,j%4?0x2e9c81:0x316d65);
  }
}
for(let i=0;i<24;i++){
  const a=i*Math.PI/12,c=(i+.91)*Math.PI/12;
  const rim=(a,y)=>[artX+6.58*Math.cos(a),y,artZ+6.58*Math.sin(a)];
  lit([rim(c,.54),rim(a,.54),rim(a,.73),rim(c,.73)],'sky');
}

// Solar parking shelter, open on both long sides. A single fall runs
// south across six steel bents. Keep the original guardhouse to its east.
const parking=rect(-78.51,-10.35,64.71,80.53);
const shade=(u,v,d=0)=>[u,3.65-(v-64.71)*.132+d,v];
// Both materials are double-sided. Separate the dark backing sheet from
// the soffit below, then close the cut ends along the fall.
const depth=.14;
const [nw,ne,se,sw]=parking.map(([u,v])=>shade(u,v));
const [nw0,ne0,se0,sw0]=parking.map(([u,v])=>shade(u,v,-depth));
face([nw,sw,se,ne],ink);
face([nw0,ne0,se0,sw0],silver);
face([nw0,sw0,sw,nw],pearl);
face([se0,ne0,ne,se],pearl);
face([ne0,nw0,nw,ne],pearl);
face([sw0,se0,se,sw],pearl);
coll.push({pts:parking,low:1.38,h:3.65,fall:[2.088,15.82]});
for(let i=0;i<6;i++){
  const u=-75.49+i*12.33;
  for(const v of [67.42,77.82]){
    const p=shade(u,v,-.17);
    beam([u,skirt,v],p,.179,pearl);
    coll.push({pts:rect(u-.18,u+.18,v-.18,v+.18),h:p[1]});
  }
  beam(shade(u,64.79,-.14),shade(u,80.45,-.14),.16,white);
}
for(let j=0;j<5;j++){
  const v=64.92+j*3.11;
  for(let i=0;i<30;i++){
    const u=-78.39+i*2.26,d=u+2.18;
    face([shade(u,v,.048),shade(u,v+3,.048),shade(d,v+3,.048),shade(d,v,.048)],i%3?0x415c86:0x3c5680);
  }
  beam(shade(-78.51,v,.04),shade(-10.35,v,.04),.043,silver);
}
for(const v of [64.71,80.53]){
  beam(shade(-78.51,v),shade(-10.35,v),.17,pearl);
  const h=shade(0,v)[1];
  for(let i=0;i<10;i++)lit(front(-76+i*6.42,-73+i*6.42,h-.134,h+.057,v+.19),'warm');
}
const far=[
  farBox(9.5,2.5,49.76,36.93,skirt,eaves-skirt,'#487ba2',ry),
  farBox(-35.67,2.5,40.64,36.91,low,eaves-low,'#417599',ry),
  farBox(-4.4,2.56,60.5,38.2,eaves,top-eaves,'#d7e1e6',ry),
  farBox(43.78,4.1,19.54,38.1,skirt,43-skirt,'#447b9c',ry),
  farBox(62.03,7,17.21,39.24,skirt,30.58-skirt,'#5c829f',ry),
  farBox(89.76,15.63,51.23,39,skirt,16.57-skirt,'#8faebc',ry,-.56),
  farBox(-52.59,28.11,42.26,59.19,skirt,15.93-skirt,'#bacbd4',ry,.04),
  farBox(-42.07,-35.16,32.73,53.21,skirt,deck-skirt,'#c3c9c9',ry),
];
await writeOffice({id:'daegu-kogas',name:'한국가스공사 본사',title:'Korea Gas Corporation Headquarters, Daegu',
  gu:'대구 동구',x,z,top,deck,dem:98.03,ry,groundOffset:[...toWorld(48,22.43,ry),0],
  treeOffset:toWorld(48.5,55,ry),treeRadius:39,
  plan,excludeYards:true,coll,plat,far,walls:[2,2,0,2,2,1,2,2],radius:139,...facade,glassShadow:true,
  notes:'Original model and window maps by scripts/gen-daegu-kogas.mjs. Footprint from OpenStreetMap contributors (ODbL), way 960121300. Heights, facade details and site grading estimated. See audit/regional-landmarks/daegu-kogas.md.'});
