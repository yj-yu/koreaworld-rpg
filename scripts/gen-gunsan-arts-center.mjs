// Gunsan Arts Center, Jigok-dong. Two halls under folded planes.
// The front of the main hall leans out over the covered drop-off.
// OpenStreetMap contributors (ODbL), ways 859738298 and 884653975.
// The foreground wedge and short link are separate on the local map.
import {addBox,addBlob,addStrut,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,inset,outward,parapet,prism,rect,rib,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=-23928,z=178106,ry=-1.105,name='군산예술의전당';
const main=-15.6,entry=46.51,small=43.934,gate=41.706;
const skirt=-9.35,piazza=.744,low=4.676,upper=5.91,deck=21.022,top=32.614;
const facade=civicGlass({seed:859738298,base:[22,64,68],occupancy:.297,metal:.236,rough:.291,
  amber:[[54,61,63],[231,195,144]]});
const {b,glass,entrance,lit,setPixel,paint}=facade;
const {grade,plane,plat,project}=civicGrade(b,ry);
const coll=[],viewColl=[],viewWalls=[];
const {PI,abs,max,min,floor,round,sin,cos,hypot}=Math;
const rand=mulberry32(859738298);
const chalk=0xede9df,ivory=0xe2ded5,pale=0xd2d0c9,fog=0xb3bbb9,silver=0xc6cccd;
const flint=0xaba59b,sand=0xb8ad9e,tan=0xcabdae,stone=0x736a61,granite=0x575046;
const zinc=0x818c8e,nickel=0x858884,steel=0x536168,carbon=0x363d3f,ink=0x222627;
const cool=0x555a5f,olive=0x758a4f,grey=0x9e9f9e;
const box=(...a)=>addBox(b,...a),rod=(p,q,w,c)=>addStrut(b,p,q,w,c);
const quad=(P,c)=>b.pushQuad(0,...P,c);
const front=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const tile=(a,d,p,q,y)=>[[a,y,q],[d,y,q],[d,y,p],[a,y,p]];
function barrier(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low==null?{}:{low})});
}
function block(P,y,h,c,r=c){
  prism(b,P,y,h,c,{bottom:y>0,roofHex:r});
  barrier(P,h,y===skirt?undefined:y);
}
// End the parking rows at the diagonal walls. Each short return
// covers a free-standing stripe without taking a neighbour's space.
const plan=project([[-58.62,70.13],[-58.62,42.61],[-54.53,36.19],[-52.26,36.49],
  [-50.13,34.45],[-45.78,29.29],[-45.48,12.6],[-47.44,8.82],[-45.34,5.27],
  [-44.77,-43.52],[-15.38,-51.29],[-7.94,-53.51],[7.47,-52.46],
  [32.16,-41.62],[34.53,-43.93],[33.16,-40.53],[44.932,-21.653],
  [58.45,-12.914],[70.838,-17.514],[94.69,7.973],[68.65,33.728],[68.65,56.611],[54.22,70.13],
  // Follow the ends of the old lawn below the apron. A straight
  // setback either paints lines in the planting or costs a space
  // in the row between the two ends.
  [46.31,70.13],[43.62,71.56],[41.36,70.13],[18.86,70.13],
  [17.22,71.5],[12,70.51],[10.26,73.87],[7.01,70.13]]);

// A joint plaza fronts both halls. The cross passage slopes down
// behind the foyers, underneath the bridge. Use the same world planes
// for walking and paving as the streamed hillside changes underneath.
const west=-37.17,east=53.61,apron=55.847,edge=68.417,corner=67.413;
// Use the spare rectangle to the right of the stage windows for
// staggered granite courses. Run the joints down the slope to the road.
for(let j=0;j<96;j++)for(let i=0;i<96;i++){
  const row=floor(j/12),u=(i+row%2*12)%96,col=floor(u/24);
  const joint=j%12===0||u%24===0;
  const stone=((row*11+col*7)%9-4)*2;
  const value=joint?142:197+stone+(j%12===1?9:0)+(i*7+j*3)%4;
  setPixel(360+i,402+j,[value+5,value+2,value-4],[.047*value,.054*value,.064*value]);
}
function court(a,p,q,y,h){
  const pitch=(east-west)/15,m=(h-y)/(q-p);
  plane(rect(a,east,p,q),y-m*p,0,m);
  // Start each row at the same corner. Crop the last course where
  // the narrower passage passes beneath the link.
  for(let i=0;i<15;i++){
    const d=east-i*pitch,u=max(a,east-(i+1)*pitch);
    if(d<=a)break;
    for(let j=0;j<2;j++){
      const v=p+j*(q-p)/2,w=v+(q-p)/2;
      const top=y+(h-y)*j/2,bottom=y+(h-y)*(j+1)/2;
      paint([[u,bottom,w],[d,bottom,w],[d,top,v],[u,top,v]],
        455-95*(d-u)/pitch,455,402,497);
    }
  }
}
court(west,42.84,apron,piazza,piazza);
court(-3.57,32.68,42.84,piazza,piazza);
court(west,apron,edge,piazza,-2.57);
// The corner beyond the recital wing falls below the road shoulder.
// Both the long strip and the diagonal join end at the same height.
const toe=-4.777;
grade(east,corner,31.633,apron,[piazza,toe,toe,piazza],silver);
// Cut the corner parallel to the avenue, before the carriageway.
const dx=(toe-piazza)/(corner-east),dz=(-2.57-piazza)/(edge-apron);
plane([[east,apron],[corner,apron],[east,edge]],piazza-dx*east-dz*apron,dx,dz);
b.pushTri(0,[east,piazza,apron],[east,-2.57,edge],[corner,toe,apron],grey);
grade(-57.015,west,44.17,apron,[-1.564,piazza,piazza,-1.564],pale);
grade(-57.015,west,apron,edge,[-1.564,piazza,-2.57,-2.57],pale);
function slope(a,d,p,w,u,q,y,h){
  const m=(h-y)/(q-p);
  plane([[a,p],[d,p],[u,q],[w,q]],y-p*m,0,m);
  quad([[w,h,q],[u,h,q],[d,y,p],[a,y,p]],silver);
  for(let j=1;j<12;j++){
    const t=j/12,A=a+(w-a)*t,B=d+(u-d)*t,Y=y+(h-y)*t,v=p+(q-p)*t;
    quad([[A,Y+.009,v+.05],[B,Y+.009,v+.05],[B,Y+.009,v],[A,Y+.009,v]],grey);
  }
}
slope(18.278,35.931,23.24,8.21,24.645,32.68,-.769,piazza);
slope(29.483,47.326,7.11,18.278,35.931,23.24,-3.51,-.769);
slope(37.374,58.659,-10.18,29.483,47.326,7.11,-7.09479,-3.51);
for(let i=0;i<41;i++){
  const u=west+2.2*i;
  quad(tile(u,u+.034,u< -3.57?46.41:42.71,apron,piazza+.013),fog);
}
for(let i=0;i<10;i++){
  const v=43.567+i*1.29;
  quad(tile(i<3?-3.45:west,east,v,v+.034,piazza+.015),fog);
}
for(const u of [main,small]){
  const v=u===main?entry:gate;
  for(let i=0;i<7;i++){
    const a=u+(i-3.5)*1.34;
    quad(tile(a,a+1.3,v+.012,apron,piazza+.023),i===3?tan:grey);
  }
}

// Lower walls of black granite. The return on each side of the
// opening follows the line of the upper link, leaving it clear below.
const grand=[[-34.48,entry-.294],[-35.981,9.132],[-13.369,-46.382],
  [2.896,-39.243],[6.99,-48.924],[29.55,-39.032],[43.122,-17.938],
  [27.163,16.424],[13.436,30.233],[-.916,entry-.294]];
const recital=[[18.963,33.613],[31.912,23.587],[37.874,11.735],
  [69.598,-13.974],[78.612,-7.696],[91.484,7.231],[70.56,26.214],
  [52.013,gate-.267],[36.064,gate-.267]];
const end=16.281;
block(grand,skirt,deck-.142,granite,flint);
block(recital,skirt,end-.185,granite,silver);
const outer=[[-34.83,46.612],[-37.063,8.44],[-14.02,-47.07],[2.16,-40.08],
  [6.61,-49.88],[29.98,-39.64],[43.91,-17.98],[27.246,16.681],[14.55,30.52],[-.88,46.612]];
const second=[[18.963,34.032],[31.55,24.53],[37.44,11.56],[69.8,-14.62],[78.85,-8.39],
  [92.1,7.34],[70.95,26.53],[52.32,41.78],[36.04,41.78]];
const frame=(P,i)=>wallFrame(P[i],P[(i+1)%P.length]);
const panel=(f,a,d,y,h,m=0)=>[f.at(d,y,m),f.at(a,y,m),f.at(a,h,m),f.at(d,h,m)];
const rectOn=(f,a,d,p,q)=>[f.at(a,0,p),f.at(d,0,p),f.at(d,0,q),f.at(a,0,q)].map(([x,,z])=>[x,z]);
// The pale skin parts in a stepped ribbon around the stage. Behind
// the joint, smaller windows and a recessed strip of lamps pick out
// the rake of the seating.
// Two upward beams widen towards the roof. The bottom of each
// light follows the rake, leaving the dark granite below it unlit.
for(let i=0;i<144;i++)for(let j=0;j<88;j++){
  const t=1-j/87,u=i%72/71;
  const wash=(x,width)=>Math.exp(-(((u-x)/(.103+.21*t))**2+((t-.153)/width)**2));
  const light=.098+.179*(1-t)+.53*wash(.241,.677)+.414*wash(.728,.593);
  setPixel(354+i,298+j,i<72?[210,208,201]:[226,222,213],
    [227*light,183*light,114*light]);
}
function facing(P,H,Y,skip){
  const Q=outward(P);
  for(let j=0;j<Q.length-1;j++){
    const f=frame(Q,j),{L,at}=f,p=Y[j],q=Y[j+1],n=max(2,round(L/2.25));
    if(skip.includes(j))continue;
    const band=(u,v,t,w,m)=>[at(v,t[1],m),at(u,t[0],m),at(u,w[0],m),at(v,w[1],m)];
    const gap=j>=2&&j<=5&&P===outer;
    const tone=j===4||j===5?ivory:pale;
    quad(band(0,L,[skirt,skirt],[p,q],0),granite);
    if(gap){
      quad(band(0,L,[p,q],[p+2.48,q+2.48],.011),tone);
      glass(band(0,L,[p+2.48,q+2.48],[p+3.42,q+3.42],.028),n,1,7,8);
      rod(at(.031,p+2.44,.064),at(L-.031,q+2.44,.064),.123,steel);
      for(let i=0;i<n;i++){
        const u=i*L/n,y=p+(q-p)*i/n;
        quad(panel(f,u,u+.106,y+2.4,y+3.51,.072),carbon);
      }
    }
    const A=p+(gap?3.42:0),B=q+(gap?3.42:0);
    const start=tone===ivory?426:354;
    paint(band(0,L,[A,B],[H,H],0),start,start+71,298,385);
    for(let i=0;i<n;i++){
      const t=i/n,u=t*L,y=A+(B-A)*t;
      if(i)quad(panel(f,u-.019,u+.019,y,H,.013),fog);
      for(let k=1;k<6;k++){
        const h=H-k*2.286;
        if(h>y+.82)quad(panel(f,u,u+L/n,h,h+.032,.021),fog);
      }
    }
    if(j===1||j===4||j===6){
      const N=min(12,floor((L-1)/1.407));
      for(let i=0;i<N;i++){
        const a=(L-N*1.407)/2+i*1.407,h=H-2.11;
        quad(panel(f,a,a+1.238,h-.952,h,.054),nickel);
        lit(panel(f,a+.071,a+1.167,h-.882,h-.06,.066),'shade');
        for(let k=1;k<=3;k++)quad(panel(f,a+.04,a+1.195,h-.091-k*.212,h-.024-k*.212,.078),zinc);
      }
    }
    barrier(rectOn(f,0,L,-.492,.116),H);
  }
}
facing(outer,deck,[5.53,7.73,11.73,8.04,6.16,5.41,2.496,5.419,5.531,5.537],[8]);
facing(second,end,[5.36,2.23,2.23,4.456,3.754,3.881,6.171,10.142,6.623],[0,7]);
// Short returns have glazing on both storeys.
function display(P,i,y,h,n,k){
  const f=frame(P,i);
  quad(panel(f,0,f.L,skirt,y-.02,.002),granite);
  glass(panel(f,0,f.L,y,h),n,k,23,4);
  for(let j=0;j<=n;j++){
    const a=(f.L-.091)*j/n;
    rib(b,f,a,a+.087,y,h,.01,.117,silver);
  }
  for(let j=0;j<=k;j++){
    const a=y+(h-y-.076)*j/k;
    quad(panel(f,0,f.L,a,a+.075,.123),ivory);
  }
  barrier(rectOn(f,0,f.L,-.657,.195),h);
}
display(outer,8,piazza-.022,deck,15,5);
display(second,0,piazza-.032,end,12,4);
display(second,8,piazza-.019,end-.31,13,4);

// Door leaves, brass pull bars, perforated safety band and separate
// transoms. A reflection is shared by the leaves of each door unit.
const entrances=[main-6.372,main,main+6.372,small-2.911,small+2.911];
const leaf=.898;
function foyer(a,d,v,centers){
  const bays=round((d-a)/1.47);
  glass(front(a,d,piazza-.011,low,v-.155),bays,2,4,2);
  barrier(rect(a,d,v-.316,v-.084),low);
  viewWalls.push([a,d,v-.234,v+.156,piazza-.27,low+.041]);
  for(let i=0;i<=bays;i++){
    const u=a+i*(d-a)/bays;
    const lead=centers.some(k=>abs(k-u)<2.14);
    box(u-.052,u+.052,lead?3.856:piazza-.019,low,v-.183,v-.053,steel);
  }
  box(a,d,3.91,4.064,v-.188,v-.031,carbon);
  for(const u of centers){
    const slot=entrances.indexOf(u);
    const door=entrance({left:2+slot%4*128,top:36+floor(slot/4)*37,leaves:4,slot,glow:1.012});
    const start=u-2*leaf,finish=u+2*leaf;
    for(let j=0;j<4;j++){
      const x=start+leaf*j,w=j%2?x+.104:x+leaf-.104;
      door(front(x,x+leaf,piazza+.027,piazza+2.676,v+.04),j);
      box(x-.024,x+.024,piazza,piazza+2.678,v+.021,v+.121,steel);
      box(x,x+leaf,piazza+.027,piazza+.121,v+.035,v+.137,zinc);
      box(x,x+leaf,piazza+.948,piazza+1.016,v+.022,v+.122,nickel);
      box(w-.024,w+.024,piazza+.734,piazza+1.479,v+.14,v+.197,flint);
      for(const y of [.755,1.435])box(w-.024,w+.024,piazza+y,piazza+y+.031,v+.02,v+.165,silver);
      for(let k=0;k<6;k++){
        const i=x+.042+k*.148;
        quad(front(i,i+.092,2.12,2.171,v+.054),chalk);
      }
    }
    for(const x of [start-.083,finish+.083]){
      block(rect(x-.089,x+.089,v-.227,v+.306),skirt,3.812,steel);
      quad(front(x-.039,x+.039,piazza+.021,3.657,v+.321),silver);
    }
    barrier(rect(start,finish,v-.14,v+.207),3.556);
    // The camera rises towards the crossbar on a close approach.
    // Include the projecting lintel without moving the walking line.
    viewWalls.push([start-.227,finish+.227,v-.021,v+.309,piazza,3.472],
      [start-.241,finish+.241,v-.071,v+.429,3.287,3.949]);
    block(rect(start-.162,finish+.162,v-.202,v+.305),3.408,3.817,steel);
    box(start-.194,finish+.194,3.748,3.856,v-.238,v+.371,silver);
    lit(front(u-.19,u+.19,3.565,3.62,v+.322),'warm');
  }
}
foyer(-34.48,-.985,entry,entrances.slice(0,3));
foyer(36.18,51.91,gate,entrances.slice(3));
const shade=[[-35.51,44.97],[-.682,44.985],[11.878,32.486],[17.472,35.093],
  [1.438,51.86],[-34.61,51.86]];
block(shade,low,upper,ivory);
block(rect(34.53,53.517,40.41,45.692),low,upper-.27,ivory);
viewWalls.push([-35.16,1.511,46.3,51.931,low-.133,upper+.025],
  [34.52,53.518,41.421,45.724,low-.127,upper-.212]);
for(const [a,d,p,q] of [[-34.328,.876,entry+.839,51.27],[35.838,52.87,gate+.792,45.222]]){
  const n=round((d-a)/2.14);
  for(let j=0;j<n;j++){
    const u=a+(j+.5)*(d-a)/n;
    for(const v of [p,q]){
      box(u-.234,u+.234,low-.068,low+.013,v-.093,v+.093,zinc);
      lit(tile(u-.182,u+.182,v-.067,v+.067,low-.077).reverse(),'warm');
    }
  }
}
// The lower return extends to a point west of the hall. The stair
// parapet runs diagonally past the corner glazing as in the plaza view.
const wedge=[[-55.235,50.38],[-35.479,30.43],[-33.98,45.25],
  [-26.522,46.813],[-47.306,60.191]];
block(wedge,skirt,low-.119,steel);
const walkEdge=[[-55.61,50.343],[-35.599,30.056],[-33.742,44.21],
  [-26.252,47.084],[-47.255,60.354]];
display(walkEdge,3,piazza-.42,low-.216,20,2);
display(walkEdge,4,piazza-.52,low-.216,8,2);
block(walkEdge,low-.216,upper+.193,ivory,grey);
const h=frame(walkEdge,3),headwall=u=>upper+.18+max(0,u/h.L-.476)*6.372;
for(let j=0;j<2;j++){
  const a=h.L*[0,.476][j],d=h.L*[.476,1][j];
  const f=(u,m)=>h.at(u,headwall(u)+m,.127);
  quad([f(d,-1.326),f(a,-1.326),f(a,.019),f(d,.019)],chalk);
  rod(f(a,.027),f(d,.027),.158,silver);
  if(j===1){
    const P=rectOn(h,a,d,-.281,.154);
    prism(b,P,upper+.098,(x,z)=>headwall(hypot(x-walkEdge[3][0],z-walkEdge[3][1])),pale);
    barrier(P,headwall(d),low);
  }
}

// A single reflection carries across the sloped glazing. A cut in
// each balcony reveals the sloping stair and its underside. The warm
// lobby lighting follows this interior silhouette at night.
const W=504,H=173;
for(let i=0;i<W;i++)for(let j=0;j<H;j++){
  const u=i/W,v=j/H,col=i%21,row=j%34;
  const stair=.925-.658*u,landing=abs(v-.347)<.017||abs(v-.683)<.017;
  const column=abs((u*6+.172)%1-.5)<.034;
  const slab=landing&&(u<.223||u>.743)||abs(v-stair)<.024&&u>.188&&u<.877;
  const shade=col<2||row<2||slab||column;
  const glow=sin(u*56+j*.019)*2.7+cos(3.86*u)*3.17;
  const sky=51*(1-v)+17*(col<6)+18*sin(4.4*u)+glow;
  const tree=v>.718+.09*cos(17*u)+.047*sin(44*u)+.038*sin(170*u);
  const pane=sky-27*shade-15*tree+6*(j%3===0);
  const colour=[32+pane,92+pane*.96,102+pane*.847];
  const light=(shade?.241:row<4?.992:tree?.412:.818)+.079*cos(i*.057+v*2);
  setPixel(i+3,j+112,colour,[239*light,207*light,143*light]);
}
const edgeL=-34.438,edgeR=-.957;
const rake=(y)=>46.953+2.695*(y-upper)/(deck-upper);
const point=(u,y,d=0)=>[u,y,rake(y)+d];
const face=(a,d,y,h,m=0)=>[point(a,y,m),point(d,y,m),point(d,h,m),point(a,h,m)];
paint(face(edgeL,edgeR,upper-.019,deck),3,506,112,284);
for(let i=0;i<=24;i++){
  const u=edgeL+i*(edgeR-edgeL)/24;
  rod(point(u,upper,.054),point(u,deck,.054),i%4?.066:.168,i%4?silver:ivory);
  if(!(i%4)){
    rod(point(u,upper,.129),point(u,deck,.129),.089,silver);
    for(let k=0;k<6;k++){
      const y=upper+.37+k*2.684;
      box(u-.109,u+.109,y,y+.176,rake(y)-.023,rake(y)+.176,zinc);
    }
  }
}
for(let i=0;i<6;i++){
  const y=upper+.071+(deck-upper-.171)*i/5;
  rod(point(edgeL,y,.051),point(edgeR,y,.051),i%5?.084:.149,silver);
}
for(const [u,s] of [[edgeL,-1],[edgeR,1]]){
  const cheek=[[u,upper,46.111],point(u,upper),point(u,deck),[u,deck,46.111]];
  glass(s>0?cheek.reverse():cheek,2,5,8,9);
  rod([u,deck,46.3],point(u,deck,.08),.185,ivory);
}
for(let k=0;k<5;k++){
  const y=upper+(deck-upper)*k/5,h=y+(deck-upper)/5;
  barrier(rect(edgeL,edgeR,46.021,rake(h)+.191),h,y);
}
glass(front(36.041,52.291,upper-.271,end,gate+.171),12,5,18,6);
for(let i=0;i<=12;i++){
  const u=36.043+i*1.353;
  box(u-.048,u+.048,upper-.274,end,gate+.112,gate+.271,i%3?silver:ivory);
}
for(let i=0;i<6;i++){
  const y=upper-.238+i*2.108;
  box(36.031,52.305,y,y+.074,gate+.125,gate+.285,silver);
}
barrier(rect(36.018,52.361,41.46,gate+.279),end,upper-.358);

// The elevated foyer joins the two folded fronts. The lower level
// is a through passage. Leave both ends open to the court and hill.
const link=[[9.41,31.581],[14.64,28.214],[28.148,30.82],[20.497,37.481],[10.93,34.826]];
block(link,upper-.42,upper+.537,pale);
block(link,end-1.65,end-.672,ivory);
prism(b,link,upper+.537,end-1.65,steel,{top:false});
for(const k of [1,3]){
  const f=frame(link,k);
  glass(panel(f,0,f.L,upper+.557,end-1.682,.012),9,4,32,9);
  for(let j=0;j<=9;j++){
    const u=(f.L-.086)*j/9;
    rib(b,f,u,u+.086,upper+.441,end-1.581,0,.122,silver);
  }
  for(let i=0;i<5;i++){
    const y=upper+.543+(end-upper-2.293)*i/4;
    quad(panel(f,0,f.L,y,y+.107,.139),chalk);
  }
}
barrier(link,end-.653,upper-.441);
for(const i of [1,3]){
  const f=frame(link,i);
  for(let j=0;j<4;j++){
    const u=f.L*(j+.5)/4,y=upper-.455;
    lit([f.at(u-.33,y,-1.28),f.at(u+.33,y,-1.28),f.at(u+.33,y,-.94),f.at(u-.33,y,-.94)],'warm');
  }
}
// Projecting roof edge with a tiled soffit. A shallow change of angle
// across the wall on the right makes the terrace visible in profile.
const mainRoof=[...outer];
mainRoof[0]=[-36.125,51.606];
mainRoof[9]=[.183,51.606];
const subRoof=[...second];
subRoof[8]=[35.876,43.841];
subRoof[7]=[52.429,43.841];
function crown(P,H,t){
  block(P,H-.254,H+t,ivory,zinc);
  parapet(b,P,H+t,.58,pale,{t:.236,copeHex:silver});
  const Q=outward(P);
  for(let j=0;j<Q.length;j++){
    const f=frame(Q,j),n=max(2,round(f.L/1.65));
    for(let k=1;k<n;k++){
      const u=f.L*k/n;
      quad(panel(f,u-.015,u+.015,H-.243,H+t+.569,.026),fog);
    }
    for(const y of [H+.375,H+1.036,H+t+.313])
      quad(panel(f,0,f.L,y,y+.027,.039),fog);
    rod(f.at(0,H+t+.571,.031),f.at(f.L,H+t+.571,.031),.111,silver);
  }
}
// Carry a thin drip edge out past the stone walls and short glazed returns.
crown(inset(mainRoof,.175),deck,1.938);
crown(inset(subRoof,.175),end,1.591);
for(let k=0;k<26;k++){
  const u=-35.1+1.332*k;
  quad(tile(u,u+.033,49.256,51.524,deck-.268).reverse(),fog);
}
for(let k=0;k<19;k++){
  const u=-33.55+k*1.786;
  lit(tile(u-.116,u+.116,50.681,50.944,deck-.28).reverse(),'warm');
}
const nameFace=frame(mainRoof,8);
const [U,,V]=nameFace.at(nameFace.L*.531,0,.092);
facade.channelLetters(name,{x:U,y:deck+.479,z:V,h:1.17,
  dir:[(mainRoof[8][0]-mainRoof[9][0])/nameFace.L,(mainRoof[8][1]-mainRoof[9][1])/nameFace.L],
  weight:.109,depth:.082,track:.18,hex:carbon},'amber');

// Two woven banners hang on the gallery rail. Their coloured folds
// follow the stage roof angles. Keep the sight line below them open.
function hanging(P,k,u,w,v,y,h,tones){
  const f=frame(P,k);
  const x=t=>u+(1-t)*w;
  const at=(a,b,s)=>f.at(x(a),y+b*h,v+s);
  const band=(a,d,b,c,r,t,z,hex)=>
    quad([at(a,b,z),at(d,c,z),at(d,t,z),at(a,r,z)],hex);
  function ellipseMark(cx,cy,r,depth,hex){
    for(let i=0;i<24;i++){
      const rim=a=>at(cx+r*cos(a)*h/w,cy+r*sin(a),depth);
      b.pushTri(0,at(cx,cy,depth),rim(i*PI/12),rim((i+1)*PI/12),hex);
    }
  }
  rib(b,f,u,u+w,y,y+h,v-.193,v-.021,ivory);
  rod(at(-.021,1,.074),at(1.021,1,.074),.173,silver);
  rod(at(.003,.007,.042),at(.997,.007,.042),.097,nickel);
  band(.019,.981,.019,.019,.982,.982,0,0xece3cf);
  for(let i=0;i<11;i++){
    const d=i/11;
    band(.076,.924,.125+d*.721,.148+d*.721,.128+d*.721,.151+d*.721,.011,0xd7cebb);
  }
  ellipseMark(.557,.605,.247,.023,tones[2]);
  ellipseMark(.584,.61,.212,.034,0xece3cf);
  ellipseMark(.57,.621,.155,.044,tones[3]);
  for(let i=0;i<8;i++){
    const a=.076+i*.106,d=a+.106,hi=t=>.32+.212*sin(5.7*t);
    band(a,d,.142,.142,hi(a),hi(d),.059,tones[i%3]);
    band(a,d,hi(a),hi(d),hi(a)+.025,hi(d)+.025,.067,tones[1]);
    const p=.517+(i%3)*.029;
    band(a,a+.026,p,p+.022,p+.161,p+.174,.084,tones[0]);
  }
  for(const [p,q,r] of [[.088,.59,.902],[.089,.438,.855],[.422,.908,.077]])
    band(p,q,r,r,r+.021,r+.021,.034,tones[0]);
  barrier(rectOn(f,u,u+w,0,v+.159),y+h+.077,y-.07);
}
hanging(link,3,.711,8.327,.318,6.698,7.542,[0x184765,0x459e98,0xd56756,0xecad4f]);
hanging(second,8,3.071,8.806,.456,6.427,8.136,[0x5b4777,0xad597c,0xda9553,0x367779]);
// A balcony joins the two facades. Reflective strips mark the door
// soffit. Along the exposed part of the balcony the narrow rails
// stop at the return wall, short of the performance notices.
for(const [a,d,v,y] of [[-34.1,1.184,51.668,upper],[34.77,53.261,45.491,upper-.27]]){
  const n=round((d-a)/.66);
  for(let i=0;i<=n;i++){
    const u=a+(d-a)*i/n;
    rod([u,y-.012,v],[u,y+1.017,v],.044,i%4===0?steel:zinc);
  }
  for(const t of [.177,.939,1.021])
    rod([a,y+t,v],[d,y+t,v],t<.2?.039:.067,silver);
  barrier(rect(a,d,v-.071,v+.071),y+1.04,y);
  for(let i=0;i<n;i++){
    const u=a+(i+.5)*(d-a)/n;
    quad(front(u-.011,u+.011,low+.018,y-.054,v+.221),fog);
  }
}
facade.channelLetters(name,{x:-15.6,y:4.956,z:51.889,h:.658,weight:.115,
  track:.239,depth:.063,hex:carbon},'amber');

// Two planted islands separate the sloping passage from the foyers.
// Leave a clear crossing along the entrance doors and the apron.
let seed=884653975;
const green=[0x607e47,0x446444,0x55764a,0x547145,0x486544,0x4d6f4c];
function growth(x,y,z,r,h,c){
  addBlob(b,{x,y,z,rx:r,ry:h,rz:r*(.718+.173*rand()),midHex:c,
    seed:seed++,sub:0,jit:.137,skyBias:.253});
}
for(const [u,v,s] of [[10.742,44.114,-1],[22.338,43.498,1]]){
  const P=ellipse(u,v,1.671,1.041,16);
  block(P,piazza-.041,piazza+.432,stone,tan);
  prism(b,ellipse(u,v,1.739,1.101,16),piazza+.308,piazza+.463,flint,{roofHex:tan});
  prism(b,ellipse(u,v,1.426,.873,12),piazza+.46,piazza+.517,granite,{roofHex:olive});
  const foot=[u,piazza+.442,v],elbow=[u+.279*s,2.369,v-.124],tip=[u-.284*s,4.91,v+.07];
  rod(foot,elbow,.303,granite);
  rod(elbow,tip,.23,stone);
  for(let i=0;i<6;i++){
    const a=i*PI*2/3+.729,r=1.181-.084*i;
    const x=u+cos(a)*r,z=v+sin(a)*r,y=2.989+.316*i;
    rod(elbow,[x,y,z],.149,stone);
    growth(x,y,z,r*.996,.411+.116*rand(),green[i]);
    growth(x+.151,y+.28,z-.115,r*.723,.274,green[(i+3)%6]);
  }
  growth(tip[0],tip[1],tip[2],1.18,.548,green[4]);
  for(let i=0;i<9;i++){
    const a=PI*i*2/9,r=.321+.135*rand();
    growth(u+.931*cos(a),1.393,v+.438*sin(a),r,r*.85,i%3?green[i%5]:olive);
  }
  barrier(P,piazza+.745);
  barrier(ellipse(u,v,.357,.315,9),5.281,piazza);
  barrier(ellipse(u,v,1.8,1.484,10),5.361,2.534);
}
// Linear inlaid stone strips carry the entrance axes across the plaza.
for(let i=0;i<7;i++){
  const v=47.953+i*1.132;
  for(const [a,d] of [[-30.875,1.634],[3.91,33.435],[34.144,53.24]]){
    const n=round((d-a)/1.263);
    for(let j=0;j<n;j++){
      const x=a+j*(d-a)/n;
      if(abs(x-main)<5.92||abs(x-small)<5.94)continue;
      quad(tile(x,x+(d-a)/n-.041,v,v+.213,piazza+.027),(i+2*j)%5===2?flint:sand);
    }
  }
}
// Service doors face the back court, where the full terrain sits
// below the fallback height. Extend the shutter below both grades.
function shutter(P,k,u,y,end){
  const f=frame(P,k),a=u-2.712,d=u+2.712;
  rib(b,f,a,d,y,end,.036,.169,steel);
  for(const x of [a-.175,d+.175])
    rib(b,f,x-.189,x+.189,y+.051,end+.419,.051,.499,flint);
  for(let i=0;i<28;i++){
    const h=end-.17-i*.327;
    quad(panel(f,a+.032,d-.032,h,h+.061,.198),zinc);
  }
  rib(b,f,a-.442,d+.442,end+.241,end+.624,.011,1.767,chalk);
  for(const x of [u-.916,u+.916]){
    const A=x-.592,B=x+.592;
    lit([f.at(A,end+.225,.624),f.at(B,end+.225,.624),
      f.at(B,end+.225,1.013),f.at(A,end+.225,1.013)],'warm');
  }
  barrier(rectOn(f,a-.371,d+.371,-.124,.476),end+.415);
  barrier(rectOn(f,a-.442,d+.442,-.124,1.781),end+.64,end+.207);
}
shutter(outer,6,9.285,skirt,3.313);
shutter(second,2,22.228,skirt,2.251);

// Narrow openings below the balcony turn a second time along the
// north return, clear of the joint between the two facing panels.
for(const [P,k,y,n] of [[outer,8,2.582,8],[second,8,2.647,7]]){
  const f=frame(P,k);
  for(let i=0;i<n;i++){
    const a=(i+.068)*f.L/n,d=(i+.932)*f.L/n;
    rib(b,f,a,d,y-.149,y,-.024,.217,steel);
    lit(panel(f,a+.064,d-.064,y-.124,y-.067,.224),'warm');
  }
  for(const h of [4.17,4.919,5.84]){
    rib(b,f,.137,f.L-.137,h-.271,h+.086,.017,.219,h<4.5?nickel:ivory);
  }
  barrier(rectOn(f,0,f.L,-.086,.227),5.946,y-.16);
}
// Edge lighting and stone coping step down on both faces of the
// small hall. Two recessed vents face the service lane.
for(const [P,k,p,q,r,t] of [[outer,1,7.73,11.73,0,0],[outer,2,11.73,8.04,0,0],
  [outer,5,5.41,2.496,0,0],[outer,6,2.496,5.419,6.134,12.443],
  [outer,7,5.419,5.531,0,0],[second,1,2.23,2.23,0,0],
  [second,2,2.23,4.456,19.009,25.342],[second,5,3.881,6.171,0,0],
  [second,6,6.171,10.142,0,0]]){
  const f=frame(P,k),N=max(2,round(f.L/3.19));
  const at=(x,d,z)=>f.at(x,p+(q-p)*x/f.L+d,z);
  for(let i=0;i<N;i++){
    const u=i*f.L/N,v=u+f.L/N;
    if(u<t&&v>r)continue;
    quad([at(v,-.162,.049),at(u,-.162,.049),at(u,-.024,.049),at(v,-.024,.049)],stone);
    if(i%2===0){
      const a=u+.566,d=v-.566;
      lit([at(d,-.144,.061),at(a,-.144,.061),at(a,-.078,.061),at(d,-.078,.061)],'warm');
    }
    const y=p+(q-p)*u/f.L-.184;
    quad(panel(f,u,u+.028,skirt,y,.021),stone);
  }
}
for(const [k,u] of [[5,6.745],[5,13.239]]){
  const f=frame(second,k);
  const y=8.619,h=end-1.412,a=u-2.326,d=u+2.326;
  rib(b,f,a,d,y,h,.021,.146,flint);
  quad(panel(f,a+.299,d-.299,y+.307,h-.307,.16),pale);
  for(let i=0;i<22;i++){
    const p=y+.373+i*(h-y-.714)/22;
    quad(panel(f,a+.412,d-.412,p,p+.058,.191),fog);
  }
  barrier(rectOn(f,a,d,0,.21),h,y);
}
// The small stair lights follow the gradient beneath the bridge.
for(const [P,k,r] of [[outer,7,9],[second,1,5]]){
  const f=frame(P,k);
  for(let j=0;j<r;j++){
    const a=(j+.135)*f.L/r,d=(j+.84)*f.L/r;
    const t=j/r,y=P===outer?-1.463+t*1.103:-.71-t*.876;
    rib(b,f,a,d,y,y+2.37,.015,.057,stone);
    lit(panel(f,a+.089,d-.084,y+.116,y+2.241,.063),'shade');
    for(let m=0;m<3;m++)quad(panel(f,a,d,y+.128+m*.827,y+.209+m*.827,.082),zinc);
    if(j%2===1)lit(panel(f,a+.166,d-.166,y+2.183,y+2.251,.097),'warm');
  }
}

// Fly towers have long sloping glazed ends. The auditorium axes
// diverge towards the loading yard. Rows on the main roof are divided
// into narrow modules parallel to the stage wall.
function tower(u,v,turn,a,d,y,h,pitch){
  const at=(r,t)=>toWorld(r,t,turn).map((k,i)=>k+(i?v:u));
  const pt=(r,t,H)=>{const [x,z]=at(r,t);return [x,H,z]};
  const bottom=rect(-a,a,-d,d).map(q=>at(...q));
  const back=-d+.413,front=d-pitch;
  const cap=rect(-a,a,back,front).map(q=>at(...q));
  barrier(bottom,h,y);
  flat(b,cap,h,silver);
  const Y=y+.639;
  for(const s of [-1,1]){
    const rear=s===-1,p=rear?back:front,w=d*s;
    for(const j of [-1,1]){
      const X=j*a;
      const cheek=[pt(X,w,y),pt(X,p,y),pt(X,p,h)];
      b.pushTri(0,...(s*j>0?cheek:cheek.reverse()),zinc);
    }
    const panel=[pt(-a,w,y),pt(a,w,y),pt(a,p,h),pt(-a,p,h)];
    glass(rear?panel.reverse():panel,16,6,rear?21:0,rear?14:2);
    for(let i=0;i<=16;i++){
      const r=a*(i/8-1);
      rod(pt(r,w+s*.079,y),pt(r,p+s*.079,h-.154),i%4?.079:.167,silver);
    }
    for(let i=0;i<=6;i++){
      const t=i/6,T=w+(p-w)*t+s*.085,H=y+(h-y-.13)*t;
      rod(pt(-a,T,H),pt(a,T,H),.114,i%3?zinc:pale);
    }
    const e=s*a;
    const side=[pt(e,back,y),pt(e,back,h),pt(e,front,h),pt(e,front,y)];
    quad(s>0?side:side.reverse(),steel);
    const n=round((front-back)/1.286);
    for(let i=1;i<n;i++){
      const r=e+s*.031,t=back+(front-back)*i/n;
      quad([pt(r,t,y),pt(r,t,h-.092),pt(r,t+s*.052,h-.092),pt(r,t+s*.052,y)],zinc);
    }
    for(let j=0;j<4;j++){
      const t=back+(front-back)*(.128+.123*j),r=e+s*.049;
      const sides=[pt(r,t,Y),pt(r,t,Y+1.744),pt(r,t+s*1.871,Y+1.744),pt(r,t+s*1.871,Y)];
      lit(sides,'shade');
      for(let k=0;k<5;k++)rod(pt(r,t,Y+.316*k),pt(r,t+s*1.871,Y+.316*k),.084,nickel);
    }
  }
  for(let i=1;i<16;i++){
    const r=a*(i/8-1);
    quad([pt(r,front,h+.011),pt(r+.042,front,h+.011),pt(r+.042,back,h+.011),pt(r,back,h+.011)],grey);
  }
}
tower(8.74,-13.59,-.432,12.258,18.428,deck+1.914,top,8.762);
tower(59.384,14.086,-.829,8.536,12.514,end+1.567,23.717,5.351);
function rack(u,v,angle,n){
  const corner=(a,d,h)=>{
    const [x,z]=toWorld(a,d,angle);
    return [x+u,h,z+v];
  };
  const y=deck+1.958,R=5.715;
  for(let i=0;i<n;i++){
    const a=(i-n/2)*1.053,d=a+1.031;
    for(let j=0;j<6;j++){
      const p=(j-3)*R/3,q=p+R/3-.026,f=t=>y+.923-.086*t;
      quad([corner(a,q,f(q)),corner(d,q,f(q)),corner(d,p,f(p)),corner(a,p,f(p))],
        (i*5+j)%4===1?0x405465:0x4a6073);
    }
    if(i%4===0){
      for(const t of [-R+.46,R-.46])rod(corner(a,t,y-.021),corner(a,t,y+.9-.086*t),.177,zinc);
      rod(corner(a,-R,y+1.354),corner(a,R,y+.36),.123,silver);
    }
  }
  barrier(rect(-n*.5265,n*.5265,-R,R).map(([a,d])=>[corner(a,d,0)[0],corner(a,d,0)[2]]),y+1.481,y);
}
rack(27.946,-8.872,-1.988,26);

// Standing seams on the lower roofs trace the stage access and stop
// short of the parapet. Intake fans, louvers and service rails catch
// the light above the roofline on the two oblique approaches.
function air(u,v,y,angle,units){
  const pt=(r,t,h)=>{
    const [a,d]=toWorld(r,t,angle);
    return [u+a,h,v+d];
  };
  const base=rect(-units*1.257,units*1.257,-1.233,1.233).map(([a,d])=>[pt(a,d,0)[0],pt(a,d,0)[2]]);
  block(base,y-.023,y+.42,steel,cool);
  for(let i=0;i<units;i++){
    const t=(i+.5-units/2)*2.514;
    const p=rect(t-1.19,t+1.19,-1.113,1.113).map(([a,d])=>[pt(a,d,0)[0],pt(a,d,0)[2]]);
    block(p,y+.414,y+1.622,fog,pale);
    const [a,,d]=pt(t,0,0);
    prism(b,ellipse(a,d,.918,.918,12),y+1.609,y+1.777,zinc,{roofHex:carbon});
    for(let k=0;k<6;k++){
      const bl=(r,s,h)=>[a+r*cos(k*PI/3+s),y+h,d+r*sin(k*PI/3+s)];
      quad([bl(.17,-.02,1.788),bl(.196,.538,1.819),bl(.867,.218,1.833),bl(.769,-.078,1.819)],nickel);
    }
    prism(b,ellipse(a,d,.189,.189,10),y+1.772,y+1.869,silver);
    for(const k of [0,2]){
      const f=frame(p,k);
      for(let j=0;j<5;j++){
        const h=y+.573+j*.186;
        quad(panel(f,.155,f.L-.131,h,h+.082,.021),cool);
      }
    }
    barrier(ellipse(a,d,.951,.951,8),y+1.87,y+1.621);
  }
}
air(-17.514,14.662,deck+1.938,-.434,5);
air(62.316,30.361,end+1.591,.655,3);
for(const [a,d,p,q,Y] of [[-32.771,-.355,16.7,45.813,deck+1.938],
  [32.456,50.812,30.691,39.991,end+1.591]]){
  const n=round((d-a)/1.031);
  for(let i=0;i<n;i++){
    const u=a+(i+.5)*(d-a)/n;
    quad(tile(u,u+.049,p,q,Y+.027),steel);
  }
  for(let i=0;i<4;i++){
    const v=p+(i+.451)*(q-p)/4;
    quad(tile(a,d,v,v+.208,Y+.065),silver);
  }
}

// Keep the gap under the short gallery in the distant silhouette too.
const far=[
  farBox(-17.634,28.29,34.241,36.23,skirt,deck+2.49-skirt,'#c3cdc9',ry),
  farBox(1.161,-10.84,54.463,62.124,skirt,deck+2.411-skirt,'#c1bfba',ry,-.432),
  farBox(-17.62,48.68,34.416,4.211,upper,deck-upper,'#4a777d',ry),
  farBox(-17.512,48.332,36.11,6.029,deck,2.43,'#e2ded5',ry),
  farBox(8.74,-13.59,24.516,36.856,deck+1.94,top-deck-1.94,'#8796a2',ry,-.432),
  farBox(-39.935,48.117,18.118,20.423,skirt,upper-skirt,'#a9b6b8',ry,.534),
  farBox(17.692,32.82,15.34,4.32,upper-.462,end-upper-.19,'#688588',ry,-.284),
  farBox(54.42,16.87,29.938,67.148,skirt,end+2.043-skirt,'#c8c7bf',ry,-.891),
  farBox(43.81,37.586,16.77,9.161,skirt,end+2.116-skirt,'#80979b',ry),
  farBox(59.384,14.086,17.072,25.028,end+1.569,23.717-end-1.569,'#818f9c',ry,-.829),
];
await writeOffice({id:'gunsan-arts-center',name,title:'Gunsan Arts Center',gu:'전북 군산시',
  x,z,ry,dem:20.74,top,deck,groundOffset:[...toWorld(main,entry,ry),0],plan,
  coll,viewColl,viewWalls,plat,far,walls:far.map(()=>0),radius:102,
  treeRadius:24,treeOffset:toWorld(-15.52,48.37,ry),excludeYards:true,preserveYardRows:true,groundsByOutline:true,
  ...facade,shareVertices:true,packColors:true,glassShadow:true,
  notes:'Original geometry and glazing in scripts/gen-gunsan-arts-center.mjs. OpenStreetMap contributors (ODbL), ways 859738298 and 884653975. Heights, sloping frames, bridge and roof equipment estimated. See audit/regional-landmarks/gunsan-arts-center.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-38.42,44.539,18.32,'서편 전시장'],[-17.84,20.17,19.539,'대공연장'],
  [-14.22,-5.32,21.36,'객석 뒤'],[8.51,-23.12,23.64,'무대'],
  [14.056,7.86,23.62,'공연장 동측'],[16.3,32.346,16.611,'연결동과 통로'],
  [40.831,32.148,17.33,'소공연장 로비'],[54.32,17.642,17.492,'소공연장'],
  [72.14,4.79,16.593,'소공연장 무대'],[44.39,49.83,16.62,'소공연장 진입로'],
  [14.57,52.63,18.273,'광장'],
]);
