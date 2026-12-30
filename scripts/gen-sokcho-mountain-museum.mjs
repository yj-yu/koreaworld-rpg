// National Mountain Museum, Sokcho. Ground plan informed by OSM way
// 923680035 (OpenStreetMap contributors, ODbL). The operator's floor
// guides and outdoor views inform the arrangement. Details, heights,
// ramp and pond levels are estimated. Only the geometry is exported.
import {addBlob,addStrut,addPolyFrustum,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,prism,parapet,flat,letters,farBox,toLocal,toWorld,tube} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=137872,z=-70593,ry=2.0944,deck=5.68,skirt=-10,top=22.76;
const buildingRing=[[-35.17,-31.01],[-38.58,-12.12],[-28.92,-5.95],[-28.92,-2.02],
  [-10.18,10.14],[-8.28,21.55],[41.31,21.92],[44.24,10.83],[22.79,11.01],
  [21.64,4.21],[30.24,3.87],[23.9,-10.25],[14.24,-7.82]];
const basePlan=buildingRing.map(p=>toLocal(...p,ry));
const projected=pts=>pts.map(p=>toWorld(...p,ry).map(n=>+n.toFixed(4)));
// The stone approach, observation deck and stairs extend past the hall.
const plan=projected([
  [-49.98,62.61],[-45.66,20.22],[-38.23,20.97],[-19.61,-10.71],[-34.36,-47.39],[10.66,-65.5],
  [22.81,-35.28],[20.54,-34.37],[23.95,-25.9],[30.08,-28.36],[30.33,-27.74],[44.29,-15.93],
  [44.46,-16.05],[45.26,-14.91],[44.36,-13.85],[44.2,-13.99],[0.21,16.65],[-2.14,24.91],
  [8.97,26.05],[8.66,29.03],[15.59,26.99],[15.47,30.3],[14.31,32.54],[11,36.12],
  [7.82,37.27],[4.67,68.18],
]);
const facade=civicGlass({seed:923680035,base:[31,91,138],occupancy:.41,rough:.24,metal:.25});
const {b,lit,glass}=facade;
const coll=[],plat=[],viewColl=[],rng=mulberry32(923680035);
const zinc=0x475765,coal=0x182430,lead=0x303f4a,black=0x101921,seal=0x203341;
const bronze=0x705347,copper=0x906758,wood=0x8a5b40,rust=0x9e3730,iron=0x542f2c;
const gold=0xc6a140,brass=0xaf8829,ochre=0x988035,gilt=0xe0c363,toast=0x725338;
const granite=0xb6ab92,sand=0xd8c8a3,ash=0xa29d90,chalk=0xeae5d7,ivory=0xf5f0df;
const pewter=0x7f8e95,steel=0x71818b,silver=0xc2cdd0,leaf=0x546b41,ink=0x203238;
const beam=(a,d,w,c)=>addStrut(b,a,d,w,c);
const pole=(u,v,y,h,r,R,c,n=10)=>addPolyFrustum(b,{cx:u,cz:v,r0:r,r1:R,y0:y,y1:h,sides:n,hex:c});
const face=(P,c)=>b.pushQuad(0,...P,c);
const down=(P,c)=>face(P.toReversed(),c);
const wall=(pts,h,low=skirt)=>coll.push({pts,h,...(low>skirt?{low}:{})});
const solid=(pts,y,h,c,roofHex=c)=>{
  prism(b,pts,y,h,c,{bottom:y>skirt,roofHex});
  wall(pts,h,y);
};
const sign={pushQuad:(_,a,d,e,f)=>lit([a,d,e,f],'white')};

// Each elevation has a different axis. A positive depth is towards
// the observer. Keep the same frame for glazing, lettering and joints.
function elevation([x,z],[X,Z]){
  const L=Math.hypot(X-x,Z-z),c=(X-x)/L,s=(Z-z)/L;
  const P=(u,y,d=0)=>[x+u*c-d*s,y,z+u*s+d*c];
  const point=(u,d=0)=>[x+u*c-d*s,z+u*s+d*c];
  const Q=(l,r,y,h,d=0)=>[P(l,y,d),P(r,y,d),P(r,h,d),P(l,h,d)];
  const tile=(l,r,y,h,d,k)=>face(Q(l,r,y,h,d),k);
  const plan=(l,r,a,d)=>[point(l,a),point(r,a),point(r,d),point(l,d)];
  function block(l,r,y,h,a,d,col){
    prism(b,plan(l,r,a,d),y,h,col,{bottom:true});
  }
  function word(text,u,y,d,h,hex,track=.14,w=.104,light=false){
    const [x,z]=point(u,d);
    letters(light?sign:b,text,{x,y,z,h,dir:[c,s],weight:w,track,depth:.017,hex});
  }
  function screen(l,r,y,h,d,n,j=1,first=0,spacer=0){
    glass(Q(l,r,y,h,d),n,j,first,spacer);
    for(let i=0;i<=n;i++){
      const t=l+i*(r-l)/n;
      tile(t-.036,t+.036,y,h,d+.022,silver);
    }
    for(let i=0;i<=j;i++){
      const t=y+(h-y)*i/j;
      tile(l-.032,r+.032,t-.061,t+.061,d+.04,pewter);
    }
  }
  return {L,P,Q,point,tile,block,plan,word,screen};
}

// A dark folded sheet, made in staggered diagonal courses. Cut each
// strip against the actual edge of the wall before adding the seam.
const sheet=[0x455360,0x384c5c,0x455764,0x3d4e59,0x415461,0x50616c,0x3d515b,0x43505b];
function seam(f,l,r,y,h,d,dir=1,depth=.49){
  const upper=typeof h==='number'?()=>h:h;
  const frame=[[l,y],[r,y],[r,upper(r)],[l,upper(l)]];
  const section=(poly,cut,sign)=>{
    const a=[];
    for(let j=0;j<poly.length;j++){
      const p=poly[j],q=poly[(j+1)%poly.length];
      const k=sign*(p[0]+dir*.88*p[1]-cut),K=sign*(q[0]+dir*.88*q[1]-cut);
      if(k>=0)a.push(p);
      if(k*K<0){
        const t=k/(k-K);
        a.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);
      }
    }
    return a;
  };
  const zone=frame.map(([t,H])=>t+dir*.88*H);
  const pitch=depth*1.33;
  function band(p,q,t,col){
    const poly=section(section(frame,p,1),q,-1).map(([u,h])=>f.P(u,h,d+t));
    if(poly.length===4)face(poly,col);
    else for(let i=2;i<poly.length;i++)b.pushTri(0,poly[0],poly[i-1],poly[i],col);
  }
  for(let k=Math.floor(Math.min(...zone)/pitch);k*pitch<Math.max(...zone);k++){
    const a=k*pitch;
    band(a,a+pitch,0,sheet[Math.floor(rng()*sheet.length)]);
    band(a,a+.035,.012,lead);
    band(a+.035,a+.05,.018,steel);
  }
}

// A glazed stair tower and a deep balcony share the high prow. Behind
// the stone-coloured insert the roof rises from left to right.
const lobby=elevation(basePlan[10],basePlan[11]);
{
  const f=lobby,{L,P,Q,point,plan,tile,screen,block,word}=f;
  const height=u=>16.55+u*2.18/L;
  const outer=plan(0,L,-14.65,-.38);
  const [a0,d0]=basePlan[10],[a1,d1]=basePlan[11];
  const metric=([x,z])=>((x-a0)*(a1-a0)+(z-d0)*(d1-d0))/L;
  prism(b,outer,skirt,(x,z)=>height(metric([x,z])),lead);
  face([P(0,height(0),-.38),P(L,height(L),-.38),P(L,height(L),-14.65),P(0,height(0),-14.65)],zinc);
  viewColl.push(coll.length);
  wall(outer,18.73);
  const cheek=elevation(point(0,-14.65),point(0,-.37));
  seam(cheek,0,cheek.L,3.01,16.537,.02,-1,.64);
  cheek.screen(10.73,cheek.L,.51,14.92,.059,3,7,8,12);
  for(const n of [6.3,11.02])cheek.tile(10.73,cheek.L,n,n+.129,.101,sand);
  const other=elevation(point(L,-.37),point(L,-14.65));
  seam(other,0,other.L,4.97,18.71,.03,1,.52);
  other.screen(.02,9.13,.26,4.77,.053,6,2,15,7);
  other.screen(.01,9.16,5.42,10.97,.052,7,3,43,2);
  for(let i=0;i<=8;i++)other.tile(i*1.13,i*1.13+.101,5.51,10.98,.113,steel);

  // The full-height window turns the corner and catches the blue
  // reflection down to the walk. Solid returns keep the slot in shadow.
  seam(f,.02,4.77,15.16,height,-.06);
  seam(f,4.77,L,-.31,height,-.06);
  screen(.05,4.56,.31,15.22,-.21,3,8,18,8);
  block(.027,.33,-.41,15.37,-.42,.016,ivory);
  block(4.44,4.77,-.32,15.24,-.4,-.012,lead);
  block(.03,4.71,15.12,15.48,-.39,-.007,black);
  for(let i=1;i<=4;i++){
    const y=.21+i*3.22;
    block(.284,4.51,y,y+.119,-.209,.04,gilt);
  }
  // Chamfered plaster panel above the foyer window.
  face([P(7.98,4.72,.013),P(L,4.72,.013),P(L,11.36,.013),P(9.31,11.36,.013)],chalk);
  for(let i=1;i<=5;i++){
    const y=4.71+1.11*i;
    tile(7.98+.221*i,L,y,y+.019,.028,sand);
  }
  for(const [u,h] of [[5.8,7.91],[13.34,8.29]]){
    block(u-.36,u+.36,h,h+.39,.032,.12,lead);
    tile(u-.311,u+.311,h+.046,h+.342,.14,ink);
  }
  screen(7.65,L,.31,4.85,.069,6,2,0,14);
  for(let i=0;i<=6;i++){
    const u=7.65+i*(L-7.65)/6;
    block(u-.041,u+.041,.287,4.87,.034,.211,ivory);
  }
  for(const u of [9.68,12.27]){
    block(u-.087,u+.087,1.35,2.47,.218,.257,steel);
    tile(u-.037,u+.037,1.39,2.45,.271,ivory);
  }
  for(let j=0;j<5;j++){
    const u=8.11+j*1.47;
    tile(u-.077,u+.077,3.86,4.12,.19,brass);
    lit(Q(u-.052,u+.052,3.923,4.051,.208),'warm');
  }
  for(const y of [1.72,1.878]){
    for(let i=0;i<6;i++){
      const u=7.65+i*(L-7.65)/6+.126;
      tile(u,u+1.06,y,y+.045,.168,silver);
    }
  }
  tile(7.83,L-.09,3.27,3.381,.185,gilt);
  block(7.53,L+.34,4.72,5.19,-.051,1.51,bronze);
  for(let i=1;i<8;i++)tile(7.51+i,7.53+i,4.74,5.17,1.532,toast);
  lit([P(7.81,4.69,.86),P(L,4.69,.86),P(L,4.69,.98),P(7.81,4.69,.98)],'warm');
  viewColl.push(coll.length);
  wall(plan(7.53,L+.34,-.051,1.51),5.19,4.72);
  viewColl.push(coll.length);
  wall(plan(7.61,L,-.52,.219),4.7);

  // Dark recessed glazing, bronze ceiling, red rails and seven soffit lamps.
  const a=6.38,d=L+.62;
  block(a,d,10.826,11.279,-.25,2.34,bronze);
  block(a,d,14.33,14.92,-.28,2.34,bronze);
  block(a,a+.45,11.279,14.33,-.18,2.34,copper);
  screen(a+.46,L-.04,11.27,14.34,.048,7,1,26,7);
  for(let j=0;j<7;j++){
    const u=a+.93+1.281*j;
    lit([P(u-.12,14.302,1.21),P(u+.12,14.302,1.21),P(u+.12,14.302,1.45),P(u-.12,14.302,1.45)],'warm');
  }
  for(let j=0;j<=9;j++){
    const u=a+.43+(d-a-.5)*j/9;
    beam(P(u,11.24,2.18),P(u,12.51,2.18),.038,rust);
  }
  for(const y of [11.47,11.72,11.97,12.22,12.49]){
    const w=y>12.4?.045:.019;
    beam(P(a+.4,y,2.18),P(d-.041,y,2.18),w,rust);
    beam(P(d-.04,y,2.18),P(d-.04,y,.02),w,rust);
  }
  for(let j=1;j<9;j++){
    const u=a+1.07*j;
    tile(u,u+.029,10.856,11.26,2.353,toast);
    tile(u,u+.029,14.35,14.91,2.353,toast);
  }
  wall(plan(a,d,-.25,2.34),14.92,10.826);
  word('국립산악박물관',8.79,16.31,.037,.927,ivory,.196,.108,true);
  word('NATIONAL MOUNTAIN MUSEUM',8.78,15.66,.037,.301,silver,.171,.128);
  const drip=(u,d)=>P(u,height(u)+.035,d);
  beam(drip(0,-.19),drip(L,-.19),.077,steel);
  // A small belay frame at the end of a projecting steel spar.
  const tip=P(1.07,21.65,6.46);
  beam(P(6.49,16.87,-5.22),tip,.113,seal);
  beam(P(4.03,16.92,-4.62),P(5,18.29,-2.07),.066,steel);
  beam(P(5,18.12,-2.08),P(7.15,17.11,-1.01),.062,steel);
  beam(P(1.67,21.45,5.82),P(7.27,17.48,-10.32),.022,coal);
  const loop=[];
  for(let i=0;i<=12;i++){
    const a=Math.PI*i/6;
    loop.push(P(1.09+.29*Math.cos(a),22.134+.56*Math.sin(a),6.44+.13*Math.sin(a)));
  }
  tube(b,loop,.066,gilt,{sides:6});
  beam(P(.89,21.89,6.44),P(1.32,22.47,6.43),.053,gold);
}

// The long hall climbs towards the road along the north-west edge.
// A glass band faces the parking loop. Recessing the end at grade
// leaves four exposed piers and a covered lookout towards the hills.
const gallery=elevation(basePlan[12],basePlan[0]);
const mountain=elevation(basePlan[0],basePlan[1]);
const shoulder=elevation(basePlan[1],basePlan[4]);
const patio=elevation(basePlan[4],gallery.point(-8,-17.3));
const ceiling=10.68;
const hallBack=[shoulder.point(6.99),shoulder.point(6.99,-6.72),shoulder.point(21.27,-6.72),
  shoulder.point(25.51,-11.26),shoulder.point(39.28,-11.26),shoulder.point(43.37,-8.78),patio.point(10.93)];
const hall=[...hallBack,basePlan[4]];
{
  const f=gallery,{L,P,tile,screen,block}=f,M=mountain.L;
  const upper=[f.point(-6.42),basePlan[0],basePlan[1],basePlan[4],f.point(-8,-17.3)];
  const foot=[f.point(-7,-1.28),f.point(L-4.4,-1.28),mountain.point(M-.91,-4.62),basePlan[4],f.point(-7,-17.3)];
  solid(foot,skirt,5.51,ash);
  // Recess a corridor on the second storey. The solid backs, lintels
  // and stair opening leave a walk between the pond and garden.
  solid(upper,5.51,deck-.028,lead,ash);
  solid(upper,ceiling,16.63,lead,pewter);
  solid([...upper.slice(0,3),...hallBack,upper[4]],deck-.03,ceiling,lead);
  flat(b,hall,deck,chalk);
  flat(b,hall,ceiling-.017,ivory,{up:false});
  plat.push({pts:projected(hall),slope:[deck,0,0,0]});
  parapet(b,upper,16.63,.44,zinc,{t:.25,copeHex:silver});
  const floor=elevation(foot[0],foot[1]);
  for(let i=1;i<=17;i++){
    const u=4.23+i*2.49;
    floor.tile(u-.032,u+.032,-2.61,5.39,.031,granite);
    if(i>=8&&i<17){
      floor.screen(u+.57,u+1.66,3.04,4.77,.063,1,2,i,9);
      floor.tile(u+.48,u+1.77,2.91,3.02,.074,silver);
    }
  }
  // An irregular lower edge separates the zinc gallery and the long
  // window. Short voids hold the higher, recessed third-floor lights.
  for(const [l,r,H] of [[.02,8.4,8.09],[8.4,30.06,8.44],[30.06,38.18,7.68],[38.18,L,6.27]]){
    if(H>8){
      screen(l,r,5.73,H,.064,Math.max(4,Math.round((r-l)/1.13)),2,7,15);
      for(let i=0;i<5;i++){
        const t=l+(i+.23)*(r-l)/5;
        tile(t,t+.097,5.82,H,.119,gilt);
      }
    }else{
      tile(l,r,5.54,H,.043,chalk);
    }
    if(l===38.18){
      screen(l,r,6.32,9.04,.032,12,2,18,10);
      seam(f,l,r,9.12,16.59,.127,-1,.626);
      block(l-.11,r,8.971,9.176,.09,.622,bronze);
      for(let j=0;j<9;j++){
        const u=l+j*(r-l-.38)/8;
        block(u,u+.123,6.26,9.02,.061,.65,brass);
      }
    }else{
      const bay=(l,r)=>seam(f,l,r,H,16.59,.16,-1,.626);
      const cuts=l<.1?[[5.24,5.77]]:l<9?[[15.41,16.16],[22.19,22.9],[24.17,25.22]]:[[31.14,31.87]];
      let start=l;
      for(const [a,d] of cuts){
        bay(start,a);
        seam(f,a,d,H,10.41,.16,-1,.626);
        seam(f,a,d,12.89,16.59,.16,-1,.626);
        screen(a+.014,d-.014,10.41,12.89,.049,1,1,32,9);
        block(a-.056,d+.038,12.884,13.009,.17,.43,lead);
        start=d;
      }
      bay(start,r);
      block(l,r,H-.029,H+.12,.114,.393,seal);
    }
  }
  // Cantilever outriggers above the curtain wall.
  for(const u of [7.91,27.63]){
    beam(P(u,8.37,.37),P(u+2.64,14.44,.433),.116,steel);
    beam(P(u+.18,8.37,.375),P(u+2.83,14.44,.44),.062,silver);
  }
  for(let j=0;j<24;j++){
    const a=.14+j*(L-.22)/24;
    tile(a,a+1.273,5.52,5.71,.082,j%4===1?silver:pewter);
  }
  const end=mountain;
  const recess=elevation(foot[1],foot[2]);
  recess.screen(.1,recess.L-.1,.89,5.41,.052,10,3,3,12);
  for(let j=0;j<=3;j++){
    const a=.78+j*(M-1.56)/3,[u,v]=end.point(a,-.696);
    pole(u,v,skirt,5.61,.313,.31,chalk,12);
    wall(ellipse(u,v,.32,.32,10),5.56);
    const p=(x,d)=>end.P(x,5.488,d);
    lit([p(a+.1,-1.62),p(a+.38,-1.62),p(a+.38,-1.31),p(a+.1,-1.31)],'warm');
  }
  seam(end,0,M,5.51,7.71,.69,-1);
  seam(end,0,M,13.86,17.04,.69,-1);
  for(const [a,d]of [[0,1.44],[M-1.44,M]])seam(end,a,d,7.71,13.86,.69,-1);
  end.screen(1.44,M-1.44,7.71,13.86,.047,11,2,27,6);
  end.block(1.39,M-1.39,13.84,14.01,.083,.687,black);
  end.block(1.37,M-1.37,7.62,7.746,.019,.733,black);
  for(const a of [1.443,M-1.467])end.block(a-.04,a+.04,7.63,13.92,.03,.7,black);
  for(let i=0;i<7;i++){
    const a=M*.51+1.112*i;
    end.block(a-.055,a+.055,7.744,13.86,.074,.466,i%2?brass:gilt);
  }
  end.word('국립산악박물관',M*.49,15.35,.755,1.07,ivory,.183,.11,true);
  end.word('NATIONAL MOUNTAIN MUSEUM',M*.49,14.69,.758,.345,ivory,.175,.12);
}

// The second volume folds around a narrow side entrance. Gold sheets
// stand on both sides of a shallow open staircase over the galleries.
const gardenSide=elevation(basePlan[5],basePlan[6]),wingEnd=elevation(basePlan[6],basePlan[7]);
const inner=elevation(basePlan[7],basePlan[8]),passage=elevation(basePlan[8],basePlan[9]);
const golds=[0xcaa643,0xcfa640,0xc09e3e,0xc5a344,0xc9a447,0xd0ad4d];
function brassSkin(f,start,end,bottom,upper,columns,rows,accent=[]){
  const depth=.063;
  const h=u=>typeof upper==='number'?upper:upper(u);
  for(let j=0;j<columns;j++){
    const a=start+j*(end-start)/columns,d=start+(j+1)*(end-start)/columns;
    const quad=(l,r,y,H,t)=>{
      const P=(p,k)=>f.P(p,bottom+(h(p)-bottom)*k,depth+t);
      return [P(l,y),P(r,y),P(r,H),P(l,H)];
    };
    for(let i=0;i<rows;i++){
      const dark=accent.includes(j)&&i>0;
      face(quad(a,d,i/rows,(i+1)/rows,0),dark?0x665631:golds[(rng()*6)|0]);
      if(i)face(quad(a,d,i/rows,i/rows+.0036,.012),dark?ochre:gilt);
    }
    face(quad(a,a+.023,0,1,.018),iTone(j));
  }
  function iTone(j){return j%4===0?brass:0xdabe60}
}
{
  const f=gardenSide,{L,P,point}=f;
  const plan=[...basePlan.slice(4,9),point(21.57,-10.89)];
  solid(plan,skirt,deck,brass,ash);
  const ramp=a=>a<=16.35?deck:a<25.74?deck+(a-16.35)*3.44/9.39:deck+3.44;
  const parapetHeight=a=>a<=25.74?ramp(a)+1.07:a<38?10.19+(a-25.74)/12.26:11.19+(a-38)*.022;
  const endHeight=parapetHeight(L),ridge=13.76;
  // A brass return frames the recessed double-height window.
  const g=wingEnd,H=u=>endHeight+(ridge-endHeight)*u/g.L;
  const inside=[point(25.74,-.21),point(L-.28,-.21),inner.point(.33,-.36),inner.point(inner.L-.29,-.29),point(25.74,-10.16)];
  prism(b,inside,deck,9.12,ochre,{roofHex:wood});
  wall(inside,9.12,deck);
  const perimeter=inner.L;
  g.screen(.73,6.88,.11,8.66,.156,4,4,40,1);
  g.tile(.07,.77,-2.6,8.77,.144,ochre);
  brassSkin(g,0,g.L,8.64,H,8,1);
  brassSkin(g,6.94,g.L,-2.28,4.92,3,3);
  brassSkin(g,6.94,g.L,5.14,8.64,3,2);
  g.tile(6.94,g.L,4.92,5.14,.079,toast);
  for(const u of [.63,6.9])g.block(u-.127,u+.127,-1.4,8.64,.088,.52,brass);
  g.block(0,7.07,8.59,8.82,.013,.54,ochre);
  face([g.P(g.L,9.09,-.21),g.P(0,9.09,-.21),g.P(0,endHeight,-.21),g.P(g.L,ridge,-.21)],gold);
  face([g.P(0,endHeight,.064),g.P(g.L,ridge,.064),g.P(g.L,ridge,-.211),g.P(0,endHeight,-.211)],gilt);
  // Boards taper to the angled outer wall at the end of the upper deck.
  for(let i=0;i<59;i++){
    const u=25.79+i*.391;
    for(let j=0;j<3;j++){
      const v=-9.86+3.186*j;
      face([P(u,9.143,v+3.176),P(u+.37,9.143,v+3.176),P(u+.37,9.143,v),P(u,9.143,v)],
        [0x97654a,0x8c6046,0x905b40,0x955f46,0x9d7154][(i*7+j*3)%5]);
    }
  }
  for(let i=0;i<8;i++){
    const v=-.5-1.161*i;
    const end=49.2-(v+.5)*.257;
    face([P(48.861,9.141,v),P(end,9.141,v),P(end+.289,9.141,v-1.137),P(48.861,9.141,v-1.137)],i%2?wood:bronze);
  }
  const tip=g.point(g.L,.047);
  wall([basePlan[6],tip,inner.point(.74,-.82),g.point(.83,-.77)],ridge);
  // Tall flush panels along the motor court and the terrace wall.
  const innerCap=u=>ridge-(ridge-10.29)*u/perimeter;
  brassSkin(inner,0,perimeter,-1.38,4.92,13,3,[10]);
  brassSkin(inner,0,perimeter,5.09,innerCap,13,3,[1,2,8]);
  inner.tile(0,perimeter,4.92,5.09,.082,toast);
  for(let j=0;j<13;j++){
    const left=j*perimeter/13,right=(j+1)*perimeter/13;
    face([inner.P(right,9.07,-.256),inner.P(left,9.07,-.256),inner.P(left,innerCap(left),-.256),inner.P(right,innerCap(right),-.256)],golds[j%golds.length]);
    face([inner.P(left,innerCap(left),.07),inner.P(right,innerCap(right),.07),
      inner.P(right,innerCap(right),-.261),inner.P(left,innerCap(left),-.261)],gilt);
  }
  // This return crosses the sightline from the left end of the side door.
  viewColl.push(coll.length);
  wall(inner.plan(0,perimeter,-.29,.062),ridge);
  brassSkin(f,0,16.35,1.02,6.72,11,2);
  brassSkin(f,16.35,25.74,-.33,parapetHeight,6,3);
  brassSkin(f,25.74,38,-.33,parapetHeight,8,3);
  brassSkin(f,38,L,-.33,parapetHeight,8,3);
  for(const [a,d]of [[0,16.35],[16.35,25.74],[25.74,38],[38,L]]){
    const r=parapetHeight(a),h=parapetHeight(d);
    const n=Math.round((d-a)/1.27);
    for(let i=0;i<n;i++){
      const t=a+i*(d-a)/n;
      face([P(t+.033,ramp(t),-.21),P(t,ramp(t),-.21),P(t,parapetHeight(t),-.21),P(t+.033,parapetHeight(t),-.21)],gilt);
      if(i%3===1){
        const y=ramp(t)+.29;
        lit([P(t+.196,y,-.255),P(t+.099,y,-.255),P(t+.099,y+.168,-.255),P(t+.196,y+.168,-.255)],'warm');
      }
    }
    face([P(a,r,.092),P(d,h,.092),P(d,h,-.198),P(a,r,-.198)],gilt);
    face([P(d,deck,-.182),P(a,deck,-.182),P(a,r,-.182),P(d,h,-.182)],gold);
    wall(f.plan(a,d,-.21,.077),Math.max(r,h));
  }
  // Pale stone and dark pebbles form three wandering bands.
  for(let j=0;j<26;j++){
    const a=.28+j*.612,d=a+.611;
    const band=(u,t)=>P(u,deck+.019,t+.48*Math.sin(.57*u)+.13*Math.sin(u*2.11));
    for(const [l,r,c] of [[-9.22,-6.21,ash],[-6.21,-3.79,chalk],[-3.79,-2.28,pewter],[-2.28,-.78,ivory]])
      face([band(a,r),band(d,r),band(d,l),band(a,l)],c);
  }
  for(let i=0;i<22;i++){
    const a=16.35+9.39*i/22,d=16.35+9.39*(i+1)/22;
    const H=ramp(d);
    face([P(a,H,-.19),P(d,H,-.19),P(d,H,-9.21),P(a,H,-9.21)],i%4?wood:bronze);
    face([P(a,ramp(a),-.19),P(a,H,-.19),P(a,H,-9.21),P(a,ramp(a),-9.21)],toast);
    beam(P(a,H+.017,-.21),P(a,H+.017,-9.17),.021,bronze);
  }
  blockTerrace(f,16.35,25.74,-9.26,-9.16,6.93,10.29);
  // Close the upper cheek and the short return beside the stairs.
  face([P(30.97,9.08,-10.39),P(30.97,9.08,-10.97),P(30.97,10.32,-10.97),P(30.97,10.32,-10.39)],brass);
  face([P(25.75,9.09,-9.22),P(25.75,9.09,-10.38),P(25.75,10.32,-10.38),P(25.75,10.32,-9.22)],brass);
  wall(f.plan(25.63,25.79,-10.46,-9.13),10.32,deck);
  // Set back the door from the angled slot on either side.
  const D=passage;
  // Two panes run down to a low rail on the left. Only the right
  // bay has a door, with its own transom and a return at each end of the pull.
  const soffit=4.049;
  glass(D.Q(.025,3.481,.27,soffit,.035),3,2,31,11);
  for(const u of [.025,1.177,2.329,3.481]){
    D.tile(u-.034,u+.034,.27,soffit,.064,silver);
  }
  for(const [y,end] of [[.608,3.504],[1.296,2.366],[1.427,2.366],[3.973,3.504]]){
    D.tile(.013,end,y-.036,y+.036,.089,pewter);
  }
  D.block(2.312,3.51,2.795,2.943,.041,.114,brass);
  for(const u of [2.36,3.455])D.tile(u-.035,u+.035,.58,2.79,.093,pewter);
  D.block(2.451,2.489,1.357,2.164,.105,.142,ivory);
  for(const y of [1.402,2.119])D.block(2.451,2.489,y-.022,y+.022,.041,.105,steel);

  D.block(.006,D.L,soffit,4.82,-.32,1.77,bronze);
  D.tile(.01,D.L,soffit,4.137,1.782,ink);
  for(const u of [1.26,2.53,3.8])D.tile(u-.012,u+.012,4.137,4.82,1.783,iron);
  const lamp=(l,r,a,d,y)=>[D.P(l,y,a),D.P(r,y,a),D.P(r,y,d),D.P(l,y,d)];
  for(const u of [.46,2.88]){
    face(lamp(u-.14,u+.14,1.12,1.4,soffit-.009),seal);
    lit(lamp(u-.082,u+.082,1.18,1.344,soffit-.016),'warm');
  }
  D.tile(.01,D.L,4.73,8.73,.043,chalk);
  for(let j=0;j<=4;j++){
    const u=j*D.L/4;
    D.tile(u-.013,u+.013,4.82,8.73,.063,sand);
  }
  D.tile(.52,2.02,6.48,7.56,.082,ink);
  lit(D.Q(.742,1.784,6.82,7.12,.103),'warm');
  viewColl.push(coll.length);
  // Line up the collision face with the outer edge of the pull.
  wall(D.plan(.01,D.L,-.41,.142),8.74);
  viewColl.push(coll.length);
  // Allow 10 cm below the lamps when the camera lifts under the canopy.
  wall(D.plan(.006,D.L,-.32,1.783),4.82,soffit-.016-.1);
  const join=[basePlan[8],basePlan[9],lobby.point(3.47,-9.9),lobby.point(6.04,-12.71),
    basePlan[4],point(21.57,-10.89)];
  solid(join,skirt,deck-.059,chalk);
  solid([...join.slice(0,4),point(21.56,-15.23),join[5]],deck-.06,8.69,chalk,pewter);
  // From the glazed return to the top of the timber stair.
  const landing=[basePlan[4],basePlan[5],point(16.35),point(16.35,-10.73),patio.point(15.69)];
  plat.push({pts:projected(landing),slope:[deck,0,0,0]});
  surface(f,16.35,25.74,-9.16,-.186,deck,3.44/9.39);
  plat.push({pts:projected(inside),slope:[9.12,0,0,0]});
  blockTerrace(f,25.74,30.97,-10.43,-10.27,10.29,10.33);
  const west=elevation(basePlan[4],basePlan[5]);
  brassSkin(west,0,west.L,1.19,6.63,8,2);
  west.block(0,west.L,6.63,6.74,-.18,.081,gilt);
  west.tile(0,west.L,deck,6.67,-.171,brass);
  wall(west.plan(0,west.L,-.173,.079),6.74);
}
function blockTerrace(f,a,d,l,r,y,h){
  face([f.P(a,deck,l),f.P(d,deck,l),f.P(d,h,l),f.P(a,y,l)],ochre);
  face([f.P(a,deck,r),f.P(d,deck,r),f.P(d,h,r),f.P(a,y,r)],gold);
  face([f.P(a,y,r),f.P(d,h,r),f.P(d,h,l),f.P(a,y,l)],gilt);
  wall(f.plan(a,d,l,r),Math.max(y,h),deck);
}

// Walking planes use world offsets even where the surrounding walls
// follow the yaw of the model. Match the grade at all four corners.
function surface(f,l,r,a,d,y,du=0,dv=0){
  const [x,z]=f.point(l,a),[x1,z1]=f.point(l+1,a);
  const c=x1-x,s=z1-z;
  const u=c*du-s*dv,v=s*du+c*dv;
  const [dx,dz]=toWorld(u,v,ry);
  plat.push({pts:projected(f.plan(l,r,a,d)),slope:[y-u*x-v*z,dz,0,dx]});
}
function paving(f,l,r,a,d,y,colour,du=0,dv=0){
  const h=(t,v)=>y+(t-l)*du+(v-a)*dv;
  const P=(u,v)=>f.P(u,h(u,v),v);
  face([P(l,d),P(r,d),P(r,a),P(l,a)],colour);
  const plan=f.plan(l,r,a,d);
  const [x,z]=f.point(l,a),[X,Z]=f.point(l+1,a);
  prism(b,plan,skirt,(u,v)=>h(l+(u-x)*(X-x)+(v-z)*(Z-z),a+(v-z)*(X-x)-(u-x)*(Z-z)),ash);
  surface(f,l,r,a,d,y,du,dv);
}
function guard(f,l,r,v,a,d){
  const H=u=>a+(u-l)*(d-a)/(r-l);
  const n=Math.ceil((r-l)/1.21);
  for(let i=0;i<=n;i++){
    const u=l+(r-l)*i/n,y=H(u);
    beam(f.P(u,y-.04,v),f.P(u,y+1.04,v),.031,rust);
  }
  for(const h of [.31,.57,.83,1.04])beam(f.P(l,a+h,v),f.P(r,d+h,v),h===1.04?.046:.015,rust);
  wall(f.plan(l,r,v-.048,v+.048),Math.max(a,d)+1.08,Math.min(a,d)-.18);
}

// The shallow reflecting pool faces a two-run outside stair. The first
// floor and terrace meet at the end of the upper landing.
const pond=shoulder,board=1.84;
{
  const f=pond,{P,L,tile,screen,block,plan}=f;
  seam(f,0,L,13.11,16.69,.073,1,.646);
  screen(.13,L-.16,10.89,13.05,.102,24,2,8,16);
  for(const [l,r] of [[0,9.04],[11.86,L]]){
    tile(l,r,5.53,10.88,.069,chalk);
    wall(plan(l,r,-.177,.18),ceiling,5.51);
  }
  tile(9.04,11.86,9.14,10.88,.069,chalk);
  wall(plan(9.04,11.86,-.19,1.28),ceiling,9.13);
  for(let i=1;i<18;i++){
    const u=i*L/18;
    tile(u,u+.027,u>9&&u<11.87?9.39:5.65,10.83,.083,granite);
  }
  screen(12.96,33.51,5.94,9.9,.152,14,2,8,8);
  screen(7.12,9.04,5.69,9.12,.129,2,2,24,11);
  for(const u of [9.04,11.86])block(u-.092,u+.092,5.65,9.16,-.24,.25,bronze);
  for(const u of [7.92,8.19]){
    tile(u-.062,u+.062,6.57,7.61,.217,copper);
    tile(u-.038,u+.038,6.61,7.56,.249,ivory);
  }
  block(6.79,12.16,9.13,9.37,.056,1.28,bronze);
  lit([P(7.19,9.12,.81),P(11.68,9.12,.81),P(11.68,9.12,.89),P(7.19,9.12,.89)],'warm');
  for(let i=0;i<9;i++){
    const u=13.93+i*2.327;
    block(u-.076,u+.076,6.12,9.76,.198,.783,brass);
    if(i%3===1)block(u+.42,u+1.23,6.48,6.67,.17,.646,zinc);
  }
  // Six access bays with paired ventilation sashes and a dark lintel.
  wall(plan(14.87,34.88,-.24,.329),5.56);
  screen(14.87,34.71,1.638,5.451,.125,18,2,7,5);
  for(let i=0;i<=6;i++){
    const u=14.88+i*3.31;
    block(u-.124,u+.124,1.65,5.537,.156,.451,bronze);
  }
  for(const h of [2.32,2.79])tile(14.91,34.71,h,h+.099,.221,silver);
  block(14.87,34.88,5.37,5.892,.034,.595,chalk);
  for(let i=0;i<8;i++){
    const u=15.32+i*2.58;
    lit([P(u,5.35,.29),P(u+.27,5.35,.29),P(u+.27,5.35,.412),P(u,5.35,.412)],'warm');
  }

  const edge=14.96,far=25.18;
  solid(plan(edge,far,.02,13.49),skirt,1.662,granite,0x213e40);
  const wet=(l,r,a,d,h)=>[P(l,h,d),P(r,h,d),P(r,h,a),P(l,h,a)];
  for(let i=0;i<13;i++)for(let j=0;j<16;j++){
    const u=edge+.04+i*.779,v=.35+j*.813;
    lit(wet(u,u+.759,v,v+.793,1.686),'shade');
  }
  for(let i=0;i<5;i++){
    const u=16.14+1.961*i;
    for(const v of [2.18,12.21]){
      face(wet(u-.127,u+.127,v-.127,v+.127,1.692),steel);
      lit(wet(u-.066,u+.066,v-.066,v+.066,1.704),'warm');
    }
  }
  for(const u of [edge+.081,far-.119]){
    block(u-.091,u+.091,1.64,1.836,.49,13.49,ash);
  }
  block(edge,far,1.64,1.82,13.31,13.537,ash);

  // Landing over a random-bond stone wall. The lower stairs stand
  // clear of the water on two round piers.
  paving(f,6.61,edge,0,10.61,deck,granite);
  for(let j=0;j<10;j++){
    const y=deck-.408-j*.402;
    let u=6.61;
    while(u<edge-.02){
      const v=Math.min(u+.43+.83*rng(),edge);
      tile(u+.009,v-.008,y,y+.381,10.635,[sand,granite,ash,0xb4aa98][(4*rng())|0]);
      u=v;
    }
  }
  guard(f,6.63,14.92,10.52,deck,deck);
  const west=elevation(f.point(6.71,10.52),f.point(6.71,.18));
  guard(west,.05,west.L,0,deck,deck);
  const side=elevation(f.point(14.81,.23),f.point(14.81,7.06));
  guard(side,0,side.L,0,deck,deck);
  const edgeRail=elevation(f.point(14.81,9.64),f.point(14.81,10.53));
  guard(edgeRail,0,edgeRail.L,0,deck,deck);
  wall(plan(6.61,edge,.45,10.61),deck-.04);
  for(const [u,h]of [[15.16,5.65],[20.06,3.68]]){
    const [x,z]=f.point(u,8.33);
    pole(x,z,1.627,h,.226,.247,sand,12);
    wall(ellipse(x,z,.246,.246,10),h);
  }
  const A=7.07,D=9.62,mid=3.76;
  for(const [l,r,y,h,n]of [[edge,19.28,deck,mid,12],[19.28,20.86,mid,mid,0],[20.86,far,mid,board,12]]){
    const grad=(h-y)/(r-l);
    surface(f,l,r,A,D,y,grad);
    const p=(u,v,t=0)=>P(u,y+(u-l)*grad+t,v);
    if(n){
      for(let j=0;j<n;j++){
        const u=l+j*.36,H=y-j*.16;
        face(wet(u,u+.36,A,D,H),chalk);
        face([P(u+.36,H-.16,D),P(u+.36,H-.16,A),P(u+.36,H,A),P(u+.36,H,D)],sand);
        face(wet(u+.319,u+.349,A,D,H+.008),granite);
      }
    }else face(wet(l,r,A,D,y),chalk);
    down([p(l,D,-.277),p(r,D,-.277),p(r,A,-.277),p(l,A,-.277)],sand);
    for(const v of [A,D]){
      const strip=[p(l,v,-.277),p(r,v,-.277),p(r,v,.051),p(l,v,.051)];
      face(v===D?strip:strip.reverse(),chalk);
      guard(f,l,r,v,y,h);
    }
  }
  // Timber deck wraps the pond, then falls away into the garden.
  paving(f,far,35.71,.427,13.56,board,wood);
  paving(f,14.96,35.71,13.56,19.07,board,wood);
  for(let i=0;i<63;i++){
    const u=edge+i*.329;
    face(wet(u,u+.017,u<far?13.59:.451,19.04,board+.012),toast);
  }
  const slope=(-4.62-board)/22.81;
  paving(f,14.96,35.71,19.07,41.88,board,leaf,0,slope);
  for(let i=0;i<3;i++){
    const u=25.29+i*1.81;
    face([P(u,board-6.42,41.88),P(u+1.8,board-6.42,41.88),P(u+1.8,board+.033,19.07),P(u,board+.033,19.07)],i%2?granite:ash);
  }
}

// Approach from the low street. Keep the clay courses on the flat
// apron and grade the grass back into both streamed terrain meshes.
const ground=.564;
{
  const f=lobby,{point,P}=f;
  const court=[basePlan[8],point(.02,-8.802),point(.02,-.347),point(16.84,-.347),
    point(16.84,10.8),point(-12.09,10.8),basePlan[7]];
  prism(b,court,skirt,ground,ash,{roofHex:0xcbab78});
  plat.push({pts:projected(court),slope:[ground,0,0,0]});
  const mat=(l,r,a,d,h,c)=>face([P(l,h,d),P(r,h,d),P(r,h,a),P(l,h,a)],c);
  const clay=[0xe4c785,0xe9cd8d,0xe3bd71,0xd8b574,0xdfb979];
  for(let j=0;j<18;j++){
    const a=.26+j*.579;
    for(let i=-4;i<28;i++){
      const u=i*.592;
      const dark=(i===2||i===3||i===20||i===21)&&j!==13;
      const grey=i%6===0&&j%5===2;
      mat(u,u+.571,a,a+.561,ground+.015,grey?pewter:dark?[0xad6c52,0xca855e][(i+j)%2]:clay[rng()*5|0]);
    }
  }
  // A row of inlaid stones continues around the stair window to the
  // side entrance between the two different facade axes.
  for(let i=0;i<15;i++){
    const v=.41+i*.93;
    face([passage.P(1.21,ground+.028,v+.773),passage.P(2.46,ground+.028,v+.773),
      passage.P(2.46,ground+.028,v),passage.P(1.21,ground+.028,v)],i%4===3?0xbc8560:0xe6c791);
  }
  mat(8.21,13.82,.262,.51,ground+.028,steel);
  mat(8.21,13.82,.363,.414,ground+.036,ink);
  for(let j=0;j<6;j++)mat(10.59+.128*j,10.65+.128*j,.67,10.641,ground+.025,gold);
  mat(-12.05,16.83,10.68,10.8,ground+.016,silver);

  const left=-12.09,right=16.84;
  const clayRise=.35/9.39,fall=(-3.03-.914)/20.51;
  for(const [a,d,y,dv]of [[10.8,20.19,ground,clayRise],[20.19,40.7,.914,fall]]){
    paving(f,left,right,a,d,y,0x46515a,0,dv);
    for(const u of [left+.53,right-.61]){
      const q=(u,v)=>P(u,y+.025+(v-a)*dv,v);
      face([q(u,d),q(u+.127,d),q(u+.127,a),q(u,a)],0xe1bc6b);
    }
    paving(f,-26.81,left,a,d,y-.247*14.72,leaf,.247,dv);
    paving(f,right,26.83,a,d,y,leaf,-.214,dv);
  }
  paving(f,-26.81,left,-.61,10.8,ground-.247*14.72,leaf,.247);
  paving(f,right,26.83,-.35,10.8,ground,leaf,-.214);

  // A two-headed lamp at the kerb. The base is fluted and narrows
  // into two arms. Each fixture shares the lit window atlas.
  const lamp=.19,edge=10.14;
  const [x,z]=point(lamp,edge);
  pole(x,z,ground,ground+.17,.237,.21,lead);
  pole(x,z,ground+.16,ground+1.36,.182,.093,coal);
  pole(x,z,ground+1.32,ground+7.61,.092,.052,seal);
  for(const y of [1.48,5.86,7.55])pole(x,z,y,y+.116,.104,.104,brass);
  for(const s of [-1,1]){
    const t=lamp+.76*s;
    beam(P(lamp,6.62,edge),P(t,7.28,edge),.039,seal);
    beam(P(t,7.28,edge),P(t+s*.37,7.36,edge),.043,seal);
    const [u,v]=point(t+s*.38,edge);
    pole(u,v,7.267,7.448,.269,.171,zinc);
    pole(u,v,7.442,7.538,.171,.036,lead);
    const p=(u,d)=>P(t+s*.38+u,7.254,edge+d);
    lit([p(-.158,-.141),p(.158,-.141),p(.158,.141),p(-.158,.141)],'warm');
  }
  pole(x,z,8.09,8.4,.136,.048,gold);
  wall(ellipse(x,z,.239,.239,8),8.41);
}

// A shallow basin lies below the stone nosing. Extend the lawn
// around the ends of the deck instead of exposing its foundations.
{
  const f=pond,{P,point,plan}=f;
  surface(f,14.96,25.18,.262,13.56,1.686);
  const slope=-6.46/22.81;
  for(const [a,d,y,dv] of [[13.56,19.07,board,0],[19.07,41.88,board,slope]]){
    paving(f,4.16,14.96,a,d,y-10.8*.309,0x677b4c,.309,dv);
    paving(f,35.71,51.39,a,d,y-15.68*.402,0x697845,-.402,dv);
  }
  paving(f,35.71,51.39,.43,13.56,board,0x667344,-.402);
  // Low bank between the raised landing and the deck. The flagstones
  // turn below the return of the red stair rail.
  paving(f,6.42,14.96,10.61,13.56,board,wood);
  paving(f,4.16,6.42,10.61,13.56,board-2.26*.309,leaf,.309);
  for(let i=0;i<26;i++){
    const a=6.43+.326*i;
    const p=(u,t)=>P(u,board+.019,t);
    face([p(a,13.52),p(a+.016,13.52),p(a+.016,10.64),p(a,10.64)],toast);
  }
  // The last rails follow the lower face of the pool. Leave a
  // clear line into the stairs between them.
  for(const [a,d]of [[.651,6.98],[9.74,13.25]]){
    const g=elevation(point(25.27,a),point(25.27,d));
    guard(g,0,g.L,0,board,board);
  }
  for(const [u,d]of [[25.27,6.96],[25.27,9.74]]){
    const [x,z]=point(u,d);
    pole(x,z,board,board+1.16,.078,.078,iron);
    pole(x,z,board+1.142,board+1.283,.125,.039,rust);
    wall(ellipse(x,z,.089,.089,8),board+1.26,board-.06);
  }
}

// A curved retaining bed to the right of the entrance. Use a single
// continuous backing under the boulders on the low resolution hill.
{
  const f=lobby;
  const crest=[[20.88,4.35,1.34],[22.37,7.12,2.19],[24.12,8.49,2.96],
    [26.41,9.36,3.81],[28.27,9.18,4.15],[30.11,8.29,4.56],
    [31.57,6.53,4.84],[32.87,4.61,4.83],[33.72,2.47,4.09],[33.57,.21,3.61]];
  const base=crest.map(([u,v])=>f.point(u,v));
  const edge=crest.map(([u,v])=>f.point(26.95+(u-26.95)*.74,2.92+(v-2.92)*.74));
  const random=mulberry32(40128);
  for(let i=1;i<crest.length;i++){
    const [u,v,h]=crest[i],[a,d,y]=crest[i-1];
    const plan=[base[i-1],base[i],edge[i],edge[i-1]];
    const top=(p,y)=>[p[0],y,p[1]];
    for(let j=0;j<4;j++){
      if((j===1&&i<crest.length-1)||(j===3&&i>1))continue;
      const k=(j+1)%4;
      const p=plan[j],q=plan[k];
      face([top(p,-1.29),top(q,-1.29),top(q,k===0||k===3?y:h),top(p,j===0||j===3?y:h)],0x615849);
    }
    face([top(plan[0],y),top(plan[1],h),top(plan[2],h),top(plan[3],y)],leaf);
    wall(plan,Math.max(y,h)+.54);
    for(let r=0;r<4;r++){
      const H=-.642+(h+.717)*r/3,s=.24+.39*random();
      const [x,z]=f.point(u+(a-u)*s,v+(d-v)*s);
      addBlob(b,{x,y:H,z,rx:1.559,ry:.826+.172*random(),rz:1.22,seed:9731+5*i+r,
        jit:.226,sub:0,hex:[0x948979,0xaca292,0x897f6d,0xc7b89a,0x7d776d][random()*5|0]});
    }
    const [x,z]=edge[i];
    addBlob(b,{x,y:h+.433,z,rx:1.539,ry:.796,rz:1.127,sub:0,jit:.32,
      seed:9031+i,hex:i%2?0x637337:0x4a652e});
  }
}

// Roof overlook above the exhibition hall. Keep the actual skew of
// the long parapet, including the angled return at its mountain end.
{
  const a=gallery,Y=16.63;
  const sky=[a.point(-6.42),basePlan[0],basePlan[1],basePlan[4],a.point(-8,-17.3)];
  plat.push({pts:projected(sky),slope:[Y,0,0,0]});
  for(let i=0;i<sky.length;i++){
    const f=elevation(sky[i],sky[(i+1)%sky.length]),{L,tile,block}=f;
    for(const y of [17.33,17.64,17.96])
      block(.045,L-.046,y,y+.043,-.189,-.138,y===17.96?silver:pewter);
    const n=Math.ceil(L/1.73);
    for(let k=0;k<n;k++){
      const t=.115+k*(L-.18)/n;
      tile(t-.037,t+.037,17.06,17.96,-.132,zinc);
      tile(t-.034,t+.034,17.06,17.96,-.19,steel);
    }
    wall(f.plan(0,L,-.243,-.034),18,Y-.031);
  }
  // Open observation floor with darker bands at the recessed entry.
  for(let k=0;k<44;k++){
    const u=6.01+k*.927;
    const line=(l,v)=>a.P(l,Y+.021,v);
    face([line(u,-.616),line(u+.9,-.616),line(u+.9,-16.53),line(u,-16.53)],
      [0xbdafa0,0xc3b7aa,0xb8ac9f,0xb1a79d,0xb6ac9e][k%5]);
  }
  for(const d of [-3.39,-12.21,-12.91]){
    const p=(x,v)=>a.P(x,Y+.038,v);
    face([p(6.11,d),p(46.41,d),p(46.41,d-.17),p(6.11,d-.17)],granite);
  }
  // Stair head and louvred vents at the near end. No internal lift.
  const s=elevation(a.point(3.68,-2.91),a.point(3.68,-14.11));
  solid(s.plan(0,s.L,-3.12,0),16.59,19.72,zinc,steel);
  s.screen(.27,4.74,16.69,19.33,.101,4,2,29,15);
  s.block(.173,4.94,19.26,19.47,.037,1.11,bronze);
  for(let i=0;i<18;i++){
    const y=17.08+.114*i;
    s.tile(5.48,10.56,y,y+.044,.052,black);
    s.tile(5.48,10.56,y+.063,y+.098,.066,steel);
  }
  for(const u of [15.9,24.88,33.86,42.84]){
    for(const t of [u+.16,u+2.07])a.block(t,t+.261,Y,17.11,-15.38,-14.84,zinc);
    for(let j=0;j<4;j++){
      const v=-15.43+j*.163;
      a.block(u,u+2.46,17.07,17.19,v,v+.138,wood);
    }
    wall(a.plan(u,u+2.46,-15.43,-14.79),17.19,Y-.03);
  }
}

// The operator shows a pale second-floor hall with a rock outcrop,
// curved red handrail and pointed pendant lights. The public route
// through it is an estimate. Neither exhibition rooms nor lifts open.
{
  const m=pond,{P,plan,point}=m,f=patio;
  const panes=(a,d,edge,n)=>{
    const back=elevation(edge.point(d,-.201),edge.point(a,-.201));
    const {Q,tile,L}=back;
    tile(0,L,deck,ceiling,0,ivory);
    tile(0,L,deck,deck+.14,.046,ink);
    for(let i=0;i<n;i++){
      const l=.09+i*(L-.12)/n,r=l+(L-.12)/n-.08;
      lit(Q(l,r,6.03,8.48,.032),i%3===1?'frost':'sky');
      tile(l,r,7.13,7.24,.051,ivory);
      tile(l,r,6.11,6.23,.05,pewter);
      lit(Q(l,r,8.57,9.64,.036),i%2?'frost':'shade');
    }
  };
  panes(7.03,8.97,m,2);
  panes(11.94,35.95,m,15);
  panes(.02,4.29,f,3);
  panes(7.82,10.89,f,2);
  for(let j=1;j<hallBack.length;j++){
    const g=elevation(hallBack[j-1],hallBack[j]),{L,tile}=g;
    tile(0,L,deck,ceiling,.027,chalk);
    tile(0,L,deck,deck+.105,.062,ink);
    tile(0,L,10.09,10.32,.052,bronze);
    const n=Math.ceil(L/1.39);
    for(let i=1;i<n;i++){
      const a=i*L/n;
      tile(a,a+.018,deck+.1,10.11,.049,ash);
    }
    if(j===2||j===4)for(let i=0;i<2;i++){
      const a=1.51+i*6.82;
      tile(a,a+2.33,deck,8.81,.073,toast);
      tile(a+.14,a+2.19,deck,8.54,.089,wood);
      tile(a+1.14,a+1.177,deck,8.54,.117,bronze);
      for(const u of [a+1.03,a+1.283])tile(u,u+.038,6.46,7.12,.143,silver);
      lit(g.Q(a+.85,a+1.46,9.11,9.27,.097),'amber');
    }
  }
  const tile=(l,r,v,d,y,c)=>face([P(l,y,d),P(r,y,d),P(r,y,v),P(l,y,v)],c);
  for(let i=0;i<21;i++){
    const a=7.05+i*1.38;
    for(let j=0;j<5;j++){
      const v=-6.68+1.313*j;
      tile(a,a+1.355,v,v+1.286,deck+.013,[0xddd4c5,0xdad2c4,0xd8d2c6,0xdfd7ca][i*3+j&3]);
    }
  }
  for(const v of [-1.722,-3.76])tile(8.03,36.02,v,v+.079,deck+.03,granite);

  // The outer wall has a recessed doorway between a pair of shadows
  // under the eaves. The two thresholds meet the paving at grade.
  seam(f,0,f.L,10.59,16.65,.069,-1,.632);
  // A deep bronze frame leans out over the pebble garden. The clear
  // gap between its uprights follows the same opening as the hall.
  for(const [l,r] of [[0,4.29],[7.82,14.79]]){
    f.tile(l,r,deck-.07,10.61,.047,chalk);
    wall(f.plan(l,r,-.197,.193),10.61,5.55);
    for(let i=1;i<9;i++){
      const y=deck+i*.537;
      f.tile(l,r,y,y+.017,.062,0xbfbab3);
    }
    for(let x=l+.38;x<r;x+=1.03)f.tile(x,x+.014,deck,10.62,.073,granite);
    f.tile(l,r,5.83,6.01,.161,ash);
  }
  for(const u of [9.22,11.33,13.17]){
    f.screen(u-.39,u+.39,6.27,9.73,.165,1,3,31,13);
    f.block(u-.529,u+.529,6.19,6.28,.118,.34,silver);
    f.block(u-.688,u+.688,8.96,9.28,.061,1.21,brass);
    f.tile(u-.65,u+.651,9.207,9.28,1.227,gilt);
  }
  f.tile(4.29,7.82,9.23,10.63,.062,chalk);
  const reach=y=>1.44+(y-deck)*.19;
  const trim=(u,y)=>f.P(u,y,reach(y));
  for(const [l,r] of [[3.67,4.29],[7.82,8.44]]){
    for(const u of [l,r]){
      const p=[f.P(u,deck,.016),trim(u,deck),trim(u,9.27),f.P(u,9.27,.016)];
      face(u===l?p:p.reverse(),u===4.29||u===7.82?toast:copper);
    }
    for(let j=0;j<6;j++){
      const y=deck+j*.601,h=y+.593;
      face([trim(l,y),trim(r,y),trim(r,h),trim(l,h)],j%2===0?bronze:copper);
    }
    wall(f.plan(l,r,-.113,1.86),9.31,deck-.09);
  }
  f.block(3.67,8.44,9.27,9.88,-.26,reach(9.86),bronze);
  wall(f.plan(3.67,8.44,-.23,reach(9.86)),9.87,9.21);
  f.tile(3.67,8.44,9.77,9.88,reach(9.86)+.031,copper);
  for(const u of [4.29,7.82])f.block(u-.104,u+.104,deck,9.27,-.21,.266,silver);
  lit([f.P(4.57,9.24,1.32),f.P(7.54,9.24,1.32),f.P(7.54,9.24,1.48),f.P(4.57,9.24,1.48)],'warm');
  // On the terrace, the short end of the boardwalk runs from the
  // portal to a long bench-width strip following the brass wall.
  for(let i=0;i<28;i++){
    const a=i*.351;
    face([f.P(4.387,deck+.031,a+.332),f.P(7.76,deck+.031,a+.332),
      f.P(7.76,deck+.031,a),f.P(4.387,deck+.031,a)],i%4?wood:bronze);
  }
  const G=gardenSide;
  for(let i=0;i<39;i++){
    const a=2.08+i*.364;
    face([G.P(a,deck+.043,-.297),G.P(a+.35,deck+.043,-.297),
      G.P(a+.35,deck+.043,-2.07),G.P(a,deck+.043,-2.07)],i%3?wood:bronze);
  }
  f.tile(14.79,f.L,deck-.05,10.64,.071,chalk);
  for(let i=0;i<7;i++){
    const u=15.11+i*1.34;
    f.tile(u,u+.024,deck+.03,10.54,.129,sand);
  }
  f.block(14.59,23.33,10.52,10.71,-.04,.29,steel);
  f.block(.06,14.82,10.52,10.71,-.04,.29,steel);
  f.screen(1.84,13.32,10.81,12.21,.112,10,1,35,17);
  for(let i=0;i<16;i++){
    const u=.19+i*1.51;
    f.block(u-.046,u+.046,10.7,12.12,.201,.267,rust);
  }
  for(const h of [11.09,11.48,11.83,12.12])
    f.block(.19,22.84,h,h+.033,.264,.302,rust);
  // Narrow stone bridge across the join between the two local axes.
  const joins=[basePlan[4],patio.point(18.31),gardenSide.point(16.35,-9.79),gardenSide.point(-.87,-9.79)];
  flat(b,joins,deck+.007,sand);
  plat.push({pts:projected(joins),slope:[deck,0,0,0]});

  // Five courses of angular rock under a round light well. Offset the
  // ridges separately so the overhang grows towards the top.
  const centre=32.61,depth=-6.54,N=17,rad=(k,r,h)=>P(centre+r*Math.cos(k*2*Math.PI/N),h,depth+r*Math.sin(k*2*Math.PI/N));
  const strata=[0x855c44,0x594135,0x704e38,0x876953,0xad8156,0x6b4d3b,0xaa8066,0x956646];
  let last;
  for(let j=0;j<=5;j++){
    const ring=[];
    for(let i=0;i<N;i++){
      const a=i+.26*Math.sin(j+i),r=1.14+.191*j+.21*Math.sin(i*7.16)+rng()*.263;
      ring.push(rad(a,r,j===0?deck:j===5?ceiling:deck+.99*j+.54*(rng()-.51)));
    }
    if(j)for(let i=0;i<N;i++){
      const k=(i+1)%N;
      b.pushTri(0,last[k],last[i],ring[i],strata[8*rng()|0]);
      b.pushTri(0,last[k],ring[i],ring[k],strata[8*rng()|0]);
    }
    last=ring;
  }
  // Fissures and ledges alternate along the face of each rib. The
  // smaller chunks retreat inside the rail, even at the widest seam.
  const stone=mulberry32(35001);
  for(let k=0;k<14;k++){
    const a=(k+.21*stone())*N/14;
    for(let j=0;j<3;j++){
      const r=1.22+.345*j+.133*Math.sin(4*k+j*1.35);
      const [x,y,z]=rad(a+.32*Math.sin(k+j*2.3),r,6.32+1.53*j+.48*stone());
      addBlob(b,{x,y,z,rx:.441+.135*stone(),ry:.91+.28*stone(),rz:.522+.155*stone(),
        seed:14*j+k+99031,sub:0,jit:.28,hex:[0x926744,0xa7704b,0x7a523d,0xab7b5a,0x6e5645][(k+j*4)%5]});
    }
  }
  const [u,v]=point(centre,depth);
  wall(ellipse(u,v,2.841,2.841,18),ceiling,deck-.1);
  for(let i=0;i<N;i++){
    const rail=(j,r,h)=>rad(j,r,h);
    const arc=(r,h,t,y,c)=>face([rail(i,r,h),rail(i+1,r,h),rail(i+1,t,y),rail(i,t,y)],c);
    const tube=(r,h,w,c)=>{
      arc(r+w,h,r+w,h+w,c);arc(r-w,h+w,r-w,h,c);
      arc(r+w,h+w,r-w,h+w,c);
    };
    tube(2.83,deck+1.121,.052,wood);
    for(const y of [6.02,6.41,6.67])arc(2.83,y,2.83,y+.021,rust);
    beam(rail(i,2.83,deck+.01),rail(i,2.83,deck+1.14),.041,rust);
    arc(3.29,deck+.033,2.27,deck+.033,sand);
    arc(3.33,deck+.033,3.26,deck+.033,bronze);
    if(i%3===0){
      const p=(h,z)=>P(centre+2.26*Math.cos(i*2*Math.PI/N)+h,deck+.071,depth+2.26*Math.sin(i*2*Math.PI/N)+z);
      lit([p(-.096,.096),p(.096,.096),p(.096,-.096),p(-.096,-.096)],'warm');
    }
    arc(3.29,10.49,2.47,10.49,chalk);
    if(i%3===0){
      const p=(h,z)=>P(centre+2.26*Math.cos(i*2*Math.PI/N)+h,deck+.071,depth+2.26*Math.sin(i*2*Math.PI/N)+z);
      lit([p(-.096,.096),p(.096,.096),p(.096,-.096),p(-.096,-.096)],'warm');
    }
    arc(3.29,10.49,3.29,ceiling,ivory);
    lit([rad(i,2.47,10.491),rad(i+1,2.47,10.491),rad(i+1,2.47,10.65),rad(i,2.47,10.65)],'warm');
  }
  for(const a of [13.88,19.96,25.76,38.33]){
    const [x,z]=point(a,a<24?-5.87:-6.31);
    pole(x,z,deck,ceiling,.257,.257,ivory,12);
    wall(ellipse(x,z,.263,.263,10),ceiling,deck-.12);
  }

  // Pendants, each made of eight curved white panels. A slim line of
  // recessed lights runs around the cantilever at the far end.
  for(const a of [10.71,16.48,22.25,28.02,36.57]){
    const point=(i,h,r)=>P(a+r*Math.cos(i*Math.PI*.25),h,-2.76+r*Math.sin(i*Math.PI*.25));
    for(let i=0;i<8;i++){
      lit([point(i+1,9.22,.031),point(i,9.22,.031),point(i,10.21,.613),point(i+1,10.21,.613)],'white');
      face([point(i+1,10.21,.613),point(i,10.21,.613),point(i,ceiling,.74),point(i+1,ceiling,.74)],ivory);
    }
  }
  for(let i=0;i<13;i++){
    const x=8.67+i*2.541;
    for(const d of [-.81,-4.67])
      lit([P(x,10.639,d),P(x+.164,10.639,d),P(x+.164,10.639,d+.164),P(x,10.639,d+.164)],'white');
  }
}

function mass(f,l,r,a,d,h,hex,y=skirt){
  const [x,z]=f.point((l+r)/2,(a+d)/2);
  const [u,v]=f.point(0),[U,V]=f.point(1);
  return farBox(x,z,r-l,d-a,y,h-y,hex,ry,Math.atan2(v-V,U-u));
}
const far=[
  mass(lobby,0,lobby.L,-14.65,0,17.64,'#3e5669'),
  mass(gallery,-7,gallery.L,-15.45,-.61,16.91,'#405668'),
  mass(gardenSide,0,31,-10.64,0,7.86,'#b6943b'),
  mass(gardenSide,31,50.64,-10.71,0,11.57,'#c69e42'),
  mass(lobby,6.38,16.1,-.22,2.34,14.91,'#8f6755',10.83),
  mass(lobby,.89,1.31,6.23,6.67,top,'#dbb14d',21.53),
  mass(pond,6.61,14.96,.4,10.61,5.68,'#b6ab92'),
];
await writeOffice({id:'sokcho-mountain-museum',name:'국립산악박물관',title:'National Mountain Museum, Sokcho',
  gu:'강원 속초시',x,z,ry,top,deck,dem:55.46,groundOffset:[20,-10,0],
  treeOffset:toWorld(1,2,ry),treeRadius:53.41,plan,coll,plat,viewColl,far,excludeYards:true,preserveYardRows:true,
  walls:far.map(()=>0),radius:99,
  ...facade,shareVertices:true,repeatedPixels:true,glassShadow:true,
  notes:'Original metal cladding, gold wing, galleries, overlook and approach built by scripts/gen-sokcho-mountain-museum.mjs. OpenStreetMap contributors, ODbL, way 923680035. Heights, facade and exterior circulation estimated. See audit/regional-landmarks/sokcho-mountain-museum.md.'});
