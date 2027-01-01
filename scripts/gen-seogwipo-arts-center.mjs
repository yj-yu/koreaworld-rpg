// Seogwipo Arts Center on Taepyeong-ro. North is local +z, towards
// the drop-off. OpenStreetMap contributors (ODbL), ways 375045063 and
// 375045064. The flagstones, cladding, lights and gradients are estimates.
import {addBlob,addBox,addStrut,BUCKET,hexToLinear,mulberry32,triNormal} from './lib/heritage-park-kit.mjs';
import {farBox,flat,outward,parapet,prism,rect,toWorld} from './lib/modern-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const name='서귀포예술의전당',x=-37726,z=479302,ry=Math.PI;
const axis=-29,entry=1.981,level=1.91,skirt=-10.3,top=level+22;
const gate=16.4,foot=43,landing=49.6,turn=5.62,ridge=11.674;
const east=-15.91,west=10.74,end=-11.5,side=7.46,lip=-23.54;
const facade=civicGlass({seed:375045063,base:[38,69,80],occupancy:.31,rough:.253,metal:.216,
  amber:[[36,46,50],[118,150,201]]});
const {b,setPixel,paint,glass,lit,entrance}=facade;
// Keep the exact two walking planes of each patch. The planted banks
// share normals along their creases. The cross slope at the drop-off
// uses the same stone pattern as the entrance.
const banks=[];
const {plat,project,grade,plane}=civicGrade({
  pushTri(k,a,d,c,finish){
    if(finish==='lawn')banks.push([a,d,c]);
    else if(finish==='paving')pave(a,d,c);
    else b.pushTri(k,a,d,c,finish);
  },
},ry);
// Leave room for the end stripes of two angled parking spaces
// behind the main hall without opening the rest of the verge.
const plan=project([[-58.82,-59.9],[-41.5,-59.9],[-39,-57.52],[-36.5,-59.9],
  [-21.5,-59.9],[-19,-57.52],[-16.5,-59.9],[13.63,-59.9],[13.63,28.36],
  [23.12,28.36],[23.12,74.17],[-58.82,74.17]]);
const coll=[],viewColl=[],viewWalls=[];
const {sin,cos,PI,min,max,hypot,round,abs}=Math;
const box=(...q)=>addBox(b,...q),rod=(p,q,r,c)=>addStrut(b,p,q,r,c);
const quad=(q,c)=>b.pushQuad(0,...q,c);
const wall=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const flank=(a,d,y,h,u)=>[[u,y,a],[u,y,d],[u,h,d],[u,h,a]];
const slab=(a,d,p,q,y)=>[[a,y,q],[d,y,q],[d,y,p],[a,y,p]];
const mix=(a,d,t)=>a+(d-a)*t;
const lerp=(a,d,t)=>a.map((p,i)=>mix(p,d[i],t));
const cream=0xddd8cb,white=0xebe9df,beige=0xd0c5b6,tan=0xb8aa94,grey=0xa39a8f;
const silver=0xb5bab9,iron=0x788287,bronze=0xa18a6c,slate=0x4c5456,basalt=0x464648;
const ash=0x535252,ink=0x242e32,blue=0x0e5ca1,deep=0x10467b,steel=0x6d7b7d;
const turf=0x7f925a,grass=0x859b60,moss=0x7c8956,teal=0x577b83;
const sand=0xcabdac,gold=0xb38a55,light=0xe6dcc6,earth=0x99846e;
function solid(P,h,low,fall){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low!=null?{low}:{}),...(fall?{fall}:{})});
}
function block(a,d,p,q,y,h,c,r=c){
  box(a,d,y,h,p,q,c);
  if(r!==c)quad(slab(a,d,p,q,h+.009),r);
  solid(rect(a,d,p,q),h,y===skirt?undefined:y);
}

// Barycentric rows retain the diagonal even where all four corners
// have different levels. Each new triangle lies on its parent face.
function divide([a,d,c],n,emit){
  const point=(i,j)=>a.map((p,k)=>p+((d[k]-p)*i+(c[k]-p)*j)/n);
  for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){
    const q=point(i+1,j),r=point(i,j+1);
    emit(point(i,j),q,r);
    if(i+j+1<n)emit(q,point(i+1,j+1),r);
  }
}
function pave(a,d,c){
  // Mirror alternate mats so the stone courses meet at their edges.
  const mirror=t=>1-abs(t%2-1);
  const upper=max(a[2],d[2],c[2])>foot;
  const start=upper?foot:gate,depth=upper?landing-foot:(foot-gate)/4;
  divide([a,d,c],upper?2:4,(...points)=>{
    if(!b.pushTri(BUCKET.WATER,...points,0xffffff))throw Error('Empty stone panel');
    for(const [u,,v] of points)facade.uv.push(
      (405.5+101*mirror(2*(u-band)/(lip-band)))/512,
      (37.5+101*mirror((v-start)/depth))/512);
  });
}

// The fallback hillside rises towards the road, but the detailed
// survey rises behind the auditorium. Both ends of a ramp continue
// below the lower surface so that a walker never meets a false edge.
const band=-35.74,outer=-44.71,verge=-58.18,north=72.8;
const path=[[verge,-5.42],[outer,level],[band,level],[lip,level],[east,level]];
for(let i=1;i<path.length;i++){
  const [a,y]=path[i-1],[d,h]=path[i];
  grade(a,d,-2.71,gate,[y,h,h,y],i===1?'lawn':beige);
}
const apron=[
  [gate,level,level],
  [foot,2.877,turn],
  [landing,1.995,turn],
];
for(let i=1;i<apron.length;i++){
  const [p,y,w]=apron[i-1],[q,h,t]=apron[i];
  grade(verge,outer,p,q,[-5.42,y,h,-5.42],'lawn');
  grade(outer,band,p,q,[y,y,h,h],'lawn');
  grade(band,lip,p,q,[y,w,t,h],'paving');
  grade(lip,east,p,q,[w,w,t,t],sand);
}
grade(verge,outer,landing,north,[-5.42,1.995,-3.98,-5.42],'lawn');
grade(outer,band,landing,north,[1.995,1.995,-3.98,-3.98],'lawn');
grade(band,lip,landing,north,[1.995,turn,-3.98,-3.98],'lawn');
grade(lip,west,landing,north,[turn,turn,-3.98,-3.98],'lawn');
grade(east,west,foot,landing,turn,beige);
// Wrap both corners of the landing. Ending the apron at the wall
// left an abrupt drop on a cross-slope approach from the west.
const bank=22.43;
grade(west,bank,29.14,foot,[-.84,-.84,-.84,turn],'lawn');
grade(west,bank,foot,landing,[turn,-.84,-.84,turn],'lawn');
grade(west,bank,landing,north,[turn,-.84,-3.98,-3.98],'lawn');

// Mix olive and darker grass along the slope. The upper edge dries
// in the sun. Sum the normals at shared points to soften the seams.
function plantBanks(){
  const vertices=new Map(),points=[],normals=[],colors=[],indices=[];
  const dark=hexToLinear(0x56613e),pale=hexToLinear(0x98a463);
  for(const face of banks){
    const n=triNormal(...face);
    divide(face,10,(...triangle)=>{
      for(const p of triangle){
        const key=p.map(v=>v.toFixed(4)).join();
        if(!vertices.has(key)){
          const [u,y,v]=p;
          const patch=.48+.19*sin(.72*u+.28*v)+.15*cos(.64*v)+.17*sin(2.1*u-3.7*v);
          const sun=.73+.43*min(1,max(0,.59+y*.14));
          vertices.set(key,points.length);
          points.push(p);
          normals.push([0,0,0]);
          colors.push(lerp(dark,pale,patch).map(k=>k*sun));
        }
        const i=vertices.get(key);
        indices.push(i);
        for(let j=0;j<3;j++)normals[i][j]+=n[j];
      }
    });
  }
  if(b.pushIndexedMesh(BUCKET.MATTE,points,normals,colors,indices)!==indices.length/3)
    throw Error('Missing turf');
}
plantBanks();
// Lower side of the planted verge and south edge of the forecourt.
quad([[verge,-6,-2.71],[outer,-6,-2.71],[outer,level,-2.71],[verge,-5.42,-2.71]],ash);
quad(wall(east,outer,skirt,level,-2.71),basalt);
solid(rect(outer,east,-2.89,-2.71),level);


// One atlas for the hammered metal, the tapering silver return, the
// reflection of the foyer and the paving. Its top and bottom strips
// remain available to the door leaves, lamps and side windows.
const rand=mulberry32(375045064);
for(let i=0;i<512;i++)for(let j=0;j<144;j++){
  const f=i/512,t=j/144,row=Math.floor(j/6),joint=(i+7*row)%31;
  const seam=(j%6===5?-23:j%6===0?10:0)+(joint===0?-15:0);
  const tile=sin((row+1)*73+Math.floor((i+7*row)/31)*122)*4.3;
  const gloss=11*cos(i/384*2*PI)+4*sin(i/384*6*PI)-11*t;
  const colour=tile+seam+gloss+rand()*4;
  const glow=(.53+.47*cos(f*8*PI))*(.29+.71*t)+colour*.002;
  setPixel(i,80+j,[202+colour,164+colour,113+colour],[77*glow,48*glow,24*glow]);
  if(j<60){
    const grey=seam+tile+16*cos(f*4*PI)-17*cos(j*.053);
    setPixel(i,228+j,[139+grey,142+grey,140+grey],[10+grey*.095,13+grey*.09,14+grey*.09]);
  }
}
for(let i=0;i<512;i++)for(let j=0;j<106;j++){
  const u=i/512,t=j/106;
  const beam=abs((u*7.2+.23)%1-.5)<.041,seat=t>.74&&t<.887&&u>.074&&u<.89;
  const truss=abs((t+.023*cos(27*u))-.145)<.013||abs((t-.039*sin(49*u))-.226)<.011;
  const horizon=t>.52+.06*cos(9*u)+.023*cos(28*u);
  const sheen=12*cos(38*u+.21*t)+7*cos(96*u-2*t)+5*cos(19*u+3*t);
  const r=29*(1-t)+sheen-18*horizon+21*beam+23*truss-17*seat;
  const bulb=t<.064&&abs(u*18%1-.5)<.12;
  const glow=bulb?1.36:truss?.89:beam?.22:seat?.16:(t<.13?.42:t<.72?.62:.45)+.08*cos(u*33);
  setPixel(i,292+j,[29+r,60+r,75+r],[206*glow,169*glow,115*glow]);
}

// A cubic spline through the two ends of the hall. The foot, the
// widest part of the projecting eaves and the lip of the inner bowl
// follow different curves. The seam at the front straddles the doors.
const outline=[[axis,1.616],[-37.59,-.45],[-43.54,-5.81],[-47.64,-13.62],
  [-47.19,-24.68],[-43.64,-35.74],[-37.25,-44.83],[-29.17,-51.38],
  [-20.03,-54.04],[-11.06,-52.62],[-5.67,-46.16],[-3.73,-37.33],
  [-5.72,-26.16],[-9.27,-16.39],[-12.74,-8.31],[-20.52,-1.12]];
const N=96;
function spline(i){
  const w=i*outline.length/N,k=Math.floor(w),t=w-k;
  const [a,p,q,d]=[-1,0,1,2].map(n=>outline[(k+n+outline.length)%outline.length]);
  return p.map((v,j)=>v+.5*t*(q[j]-a[j]+t*(2*a[j]-5*v+4*q[j]-d[j]+t*(3*(v-q[j])+d[j]-a[j]))));
}
function section(i){
  const [a,d]=spline(i),[u,v]=spline(i-.25),[m,n]=spline(i+.25);
  const L=hypot(m-u,n-v),dx=(n-v)/L,dz=(u-m)/L,t=2*PI*i/N;
  const front=(.5+.5*cos(t))**4;
  const height=top-3.047*(1-cos(2*t-1.03))-.41*(1-cos(t-.515));
  const glassHead=level+3.81+4.39*front+.62*sin(2*t+.13);
  const fold=glassHead+4.16+1.14*sin(t+.1);
  const band=min(height-.903,fold+1.847+1.523*cos(t-.21));
  const skirtOut=1.22+front*.39,peakOut=2.88+1.22*front;
  const at=(r,h)=>[a+dx*r,h,d+dz*r];
  const lip=at(peakOut-1.53,height);
  const focus=[-26.5,15.61,-25.42];
  const inner=lerp(lip,focus,.392);
  inner[1]=height-1.014-.48*cos(2*t);
  const pan=lerp(inner,focus,.26);
  pan[1]=15.47;
  return {at,pan,inner,lip,glassHead,skirtOut,fold,band,height,peakOut};
}
const rings=Array.from({length:N},(_,i)=>section(i));
const ring=i=>rings[(i+N)%N];
function ribbon(i,F,G){
  const a=ring(i),d=ring(i+1);
  return [F(d),F(a),G(a),G(d)];
}
const base=r=>r.at(.03,level),head=r=>r.at(r.skirtOut,r.glassHead);
const elbow=r=>r.at(r.peakOut,r.fold),shoulder=r=>r.at(r.peakOut-.427,r.band);
const below=r=>r.at(0,skirt),rim=r=>r.lip,inner=r=>r.inner,pan=r=>r.pan;
const contour=F=>rings.map(r=>{const [u,,v]=F(r);return [+u.toFixed(4),+v.toFixed(4)]});
solid(contour(base),level+1.94);
solid(contour(r=>r.at(.49,0)),level+4.16,level+1.94);
solid(contour(head),level+7.64,level+4.16);
solid(contour(elbow),15.47,level+7.64);


// The lower mullions lean away from the stone plinth. Keep their
// bases out of the door openings. Above them, fine horizontal hoops
// turn into the courses of cladding on the auditorium.
for(let i=0;i<N;i++){
  const j=i%12,a=i%16*32,d=a+31;
  const low=i<3||i>=N-3;
  const footLight=r=>r.at(.03,level+.234);
  quad(ribbon(i,below,base),i%5?ash:basalt);
  quad(ribbon(i,base,footLight),slate);
  const first=r=>lerp(footLight(r),head(r),low?.389:0);
  paint(ribbon(i,first,head),a,d,293,low?354:396);
  if(!low&&i%3===0){
    const R=ring(i);
    rod(R.at(.075,level+.091),R.at(R.skirtOut+.037,R.glassHead),.11,iron);
  }
  const edge=r=>lerp(footLight(r),head(r),.571);
  const sill=r=>lerp(footLight(r),head(r),.886);
  for(const F of [edge,sill]){
    const off=(r,h)=>{
      const [x,y,z]=F(r),[u,,v]=r.at(.069,0),[m,,n]=r.at(0,0);
      return [x+u-m,y+h,z+v-n];
    };
    quad(ribbon(i,r=>off(r,-.051),r=>off(r,.05)),ink);
  }
  const rail=ring(i);
  if(!(low&&i!==N-3)){
    rod(rail.at(.101,level+.11),rail.at(rail.skirtOut+.085,rail.glassHead),.049,silver);
  }else rod(lerp(rail.at(.101,level+.11),rail.at(rail.skirtOut+.085,rail.glassHead),.393),
    rail.at(rail.skirtOut+.085,rail.glassHead),.051,silver);
  paint(ribbon(i,head,elbow),j*32,j*32+32,130,222);
  paint(ribbon(i,elbow,shoulder),j*42,j*42+42,229,286);
  paint(ribbon(i,shoulder,rim),j*32,j*32+32,81,221);
  const toe=r=>r.at(r.peakOut+.016,r.fold+.076);
  quad(ribbon(i,elbow,toe),bronze);
  quad(ribbon(i,shoulder,r=>r.at(r.peakOut-.414,r.band+.064)),tan);
  const line=r=>r.at(r.skirtOut+.079,r.glassHead+.093);
  quad(ribbon(i,head,line),gold);
  if(i>=19&&i<=64&&(i+2)%9<5){
    const offset=(r,h,p=.075)=>{
      const P=lerp(shoulder(r),rim(r),.42+(Math.floor(i/9)%2)*.23);
      const [u,,v]=r.at(p,0),[m,,n]=r.at(0,0);
      return [P[0]+u-m,P[1]+h,P[2]+v-n];
    };
    quad(ribbon(i,r=>offset(r,-.151),r=>offset(r,.16)),iron);
    lit(ribbon(i,r=>offset(r,-.109,.098),r=>offset(r,.098,.098)),i%4===2?'frost':'white');
  }
  // The gold roof folds into a cooler lining around the recessed cap.
  paint(ribbon(i,rim,inner),j*32,j*32+32,84,217);
  quad(ribbon(i,inner,pan),i%4?steel:iron);
  const mid=r=>{
    const [x,y,z]=lerp(inner(r),pan(r),.047);
    return [x,y+.056,z];
  };
  quad(ribbon(i,inner,mid),slate);
  if(i%3===0)rod(rail.inner,rail.pan,.056,grey);
  if(i%2===0){
    const A=ring(i),B=ring(i+2);
    const pts=[rim(A),rim(ring(i+1)),rim(B),pan(B),pan(A)];
    solid(pts.map(([u,,v])=>[+u.toFixed(4),+v.toFixed(4)]),max(A.height,B.height),15.39);
  }
}
flat(b,contour(pan),15.47,0x8c999c);
plane(contour(pan),15.47);
// Recessed service roof over the stage, divided by the gantry beams.
for(const [u,z,w,L] of [[-27.07,-18.16,11.45,8.2],[-23.52,-31.48,14.91,12.43]]){
  const a=u-w/2,d=u+w/2,p=z-L/2,q=z+L/2;
  block(a,d,p,q,15.45,15.91,iron,0x9caaac);
  for(let j=0;j<=12;j++){
    const t=mix(a+.079,d-.079,j/12);
    box(t-.047,t+.047,15.91,16.015,p,q,silver);
  }
  for(let j=0;j<2;j++){
    const v=z+(j?.86:-.86);
    box(a+.23,d-.23,15.97,16.25,v-.214,v+.214,ink);
    for(let i=0;i<6;i++){
      const t=a+.34+i*(w-.62)/6;
      quad(slab(t,t+(w-.62)/6-.087,v-.173,v+.173,16.267),teal);
    }
  }
}


// The vestibule of the large hall faces the drive. The smaller
// doors face across the plaza. Use the same rail and transom heights,
// but keep the shallow stone surround clear of the planted ramp.
const mainGlass=entrance({left:5,top:35,leaves:6,slot:0,glow:1.06});
const sideGlass=entrance({left:134,top:35,leaves:4,slot:1,glow:.83});
const cross=east-.29;
function doors(main){
  const pane=main?mainGlass:sideGlass,n=main?6:4,half=n*.577;
  const at=(u,y,v)=>main?[axis+u,level+y,entry+v]:[cross-v,level+y,side+u];
  const point=(u,v)=>{const [a,,d]=at(u,0,v);return [a,d]};
  const face=(a,d,y,h,v)=>[at(a,y,v),at(d,y,v),at(d,h,v),at(a,h,v)];
  function beam(a,d,y,h,p,q,c,barrier=false){
    const [u,m]=point(a,p),[v,w]=point(d,q);
    box(min(u,v),max(u,v),level+y,level+h,min(m,w),max(m,w),c);
    if(barrier)solid(rect(min(u,v),max(u,v),min(m,w),max(m,w)),level+h,level+y);
  }
  const sign=main?blue:silver,inside=main?deep:ink;
  const frame=main?.547:.287;
  // The back plane closes off the auditorium, behind the six leaves.
  beam(-half-.212,half+.212,-.18,3.161,main?-1.55:-.37,-.03,ink,true);
  solid(rect(...(main?[axis-half,axis+half,entry-.087,entry+.185]:
    [cross-.185,cross+.087,side-half,side+half])),level+2.94,level-.106);
  for(let i=0;i<n;i++){
    const a=-half+i*1.154,d=a+1.154,rail=i%2?a+.153:d-.153;
    pane(face(a,d,.033,2.81,.057),i);
    beam(a-.033,a+.033,.037,2.843,.042,.14,iron);
    beam(a,d,.022,.148,.014,.131,steel);
    beam(a,d,2.141,2.211,.042,.117,ink);
    beam(a,d,1.059,1.147,.041,.129,silver);
    beam(rail-.019,rail+.019,.81,1.39,.128,.196,grey);
    for(const y of [.842,1.323])beam(rail-.018,rail+.018,y,y+.038,.026,.159,grey);
    for(let k=0;k<7;k++){
      const t=a+.065+.153*k;
      quad(face(t,t+.071,1.519,1.56,.086),white);
    }
  }
  const span=half+.415;
  for(const s of [-1,1]){
    beam(s*(half+.12)-.151,s*(half+.12)+.151,-.122,3.47,-.39,frame,sign,true);
    beam(s*(half+.053)-.053,s*(half+.053)+.053,.007,2.91,.082,frame+.047,inside);
    if(main){
      beam(s*(half+.29)-.151,s*(half+.29)+.151,-.226,3.054,-1.5,.479,blue,true);
      beam(s*(half+.288)-.103,s*(half+.288)+.103,.133,2.93,.389,.5,0x146fb6);
    }
  }
  const visor=main?.928:.496;
  beam(-span,span,2.815,3.449,main?-1.49:-.39,visor,sign,true);
  beam(-half,half,2.764,2.818,-.193,visor-.043,inside);
  lit([at(-half+.088,2.749,.25),at(half-.088,2.749,.25),
    at(half-.088,2.749,visor-.112),at(-half+.088,2.749,visor-.112)],'warm');
  for(const u of [-half/2,half/2])beam(u-.166,u+.166,2.652,2.791,.242,.42,ink);
  // The camera can swing up to the leading edge before it hits the
  // lintel. These bounds affect its arm only, never a player below it.
  const stop=(a,d,y,h,p,q)=>{
    const [u,m]=point(a,p),[v,w]=point(d,q);
    viewWalls.push([min(u,v),max(u,v),min(m,w),max(m,w),level+y,level+h]);
  };
  stop(-half,half,0,2.84,0,.218);
  stop(-span,span,2.59,3.54,-.17,visor+.131);
  if(main){
    // A bowed fascia and a narrow brass rim sit above the blue doors.
    const cap=u=>3.42+.594*(1-(u/span)**2);
    for(let i=0;i<16;i++){
      const a=mix(-span,span,i/16),d=a+span/8;
      quad([at(a,3.396,visor+.011),at(d,3.396,visor+.011),
        at(d,cap(d),visor+.011),at(a,cap(a),visor+.011)],blue);
      quad([at(a,cap(a),visor+.011),at(d,cap(d),visor+.011),
        at(d,cap(d),-1.06),at(a,cap(a),-1.06)],deep);
      rod(at(a,cap(a),visor+.028),at(d,cap(d),visor+.028),.033,silver);
    }
    facade.channelLetters(name,{x:axis,y:level+3.111,z:entry+visor+.039,h:.585,
      hex:white,depth:.062,weight:.108,track:.245});
    stop(-span,span,3.426,4.092,-.17,visor+.19);
  }else{
    facade.channelLetters('소극장',{x:cross-visor-.013,y:level+2.943,z:side,h:.388,
      hex:ink,depth:.044,weight:.117,track:.217,dir:[0,1]},'amber');
  }
}
doors(true);
doors(false);


// The planted roof crosses the smaller hall in one continuous slope.
// Its upper edge is first in each footprint, as used by slopeTop.
// This lets a player climb it from the north and look into the bowl.
const fall=(ridge-turn)/(foot-end),H=v=>ridge-fall*(v-end);
const roof=rect(east,west,end,foot);
prism(b,roof,skirt,(_,v)=>H(v),cream);
solid(roof,ridge,undefined,[ridge-turn,foot-end]);
grade(east,west,end,foot,[ridge,ridge,turn,turn],turf);
const Hnorth=v=>turn-(turn+3.98)*(v-landing)/(north-landing);
function ramp(a,d,p,q,h,off,c){
  quad([[a,h(q)+off,q],[d,h(q)+off,q],[d,h(p)+off,p],[a,h(p)+off,p]],c);
}
function edge(x,p,q,y,h,off,colour){
  quad([[x,y(p)+off,p],[x,y(q)+off,q],[x,y(q)+h,q],[x,y(p)+h,p]],colour);
}
const bridge=-1.36;
ramp(bridge-2.88,bridge+2.88,end,foot,H,.015,slate);
ramp(bridge-2.88,bridge+2.88,landing,north,Hnorth,.015,grey);
for(let i=0;i<52;i++){
  const v=mix(end,foot,i/52),w=mix(end,foot,(i+1)/52);
  for(let j=0;j<6;j++){
    const u=bridge-2.84+j*5.68/6;
    const col=[grey,tan,sand,grey,beige][Math.floor(5*rand())];
    ramp(u,u+.922,v+.014,w-.014,H,.029,col);
  }
  if(i%2===0)for(const [a,d] of [[east+.38,bridge-3.2],[bridge+3.24,west-.44]])
    ramp(a,d,v,w,H,.017,i%4?grass:moss);
}
// Protection above the glass wall and at the far side of the lawn.
function rail(x,p,q,h,off=0){
  const rise=h(p)-h(q),g=(q-p)/max(1,Math.ceil((q-p)/1.96));
  const line=(v,y)=>[x,h(v)+y+off,v];
  for(let i=0;i<=round((q-p)/g);i++){
    const v=p+g*i;
    rod(line(v,-.046),line(v,1.055),.058,iron);
  }
  for(const y of [.345,.682,1.053])rod(line(p,y),line(q,y),y>1?.068:.023,silver);
  solid(rect(x-.07,x+.07,p,q),h(p)+off+1.089,min(h(p),h(q))-.11,rise>0?[rise,q-p]:undefined);
}
for(const [x,s] of [[east,1],[west,-1]]){
  const a=min(x,x+s*.32),d=max(x,x+s*.32);
  ramp(a,d,end,foot,H,.186,silver);
  edge(a,end,foot,H,.186,0,grey);
  edge(d,foot,end,H,.186,0,cream);
  rail(x+s*.17,end,foot,H,.172);
  for(let i=0;i<14;i++){
    const v=end+(i+.16)*(foot-end)/14;
    const q=v+3.82;
    if(x===west||v>=gate)edge(x-s*.029,v,q,H,-1.163,-5.11,beige);
    edge(x-s*.035,v,q,H,-.117,-1.082,cream);
  }
}
rail(bridge-2.935,end,foot-1.39,H);
for(const x of [bridge-3.042,bridge+3.042]){
  ramp(x-.162,x+.162,end,foot,H,.068,silver);
  edge(x-.162,end,foot,H,.068,-.022,iron);
  edge(x+.162,foot,end,H,.068,-.022,iron);
}
// Benches stand clear of the crossing on the right of the ascent.
function bench(x,z){
  const y=H(z);
  for(const v of [z-1.03,z+1.03]){
    box(x-.315,x+.315,H(v)-.036,y+.377,v-.124,v+.124,basalt);
  }
  for(let i=0;i<4;i++){
    const t=x-.33+i*.172;
    box(t,t+.15,y+.366,y+.468,z-1.35,z+1.35,i%2?earth:bronze);
  }
  solid(rect(x-.341,x+.341,z-1.35,z+1.35),y+.47,y-.19);
}
for(const z of [-5.53,5.82,17.19,28.55])bench(3.238,z);

// Translucent return between the two halls. Open the stone skin only
// on the plaza side. The back wall of the lobby is behind the glazing.
const low=level+.282,high=level+3.487;
// A steep camera angle looks past the small door lintel. Protect
// the inclined mullions and the projecting rail immediately above.
for(let i=0;i<12;i++){
  const a=-.98+i*1.416,d=a+1.416;
  const y=H(d)-1.241;
  const upper=H(a)-1.241;
  viewWalls.push([east-.226,east,a-.066,d+.066,high-.19,upper+.106]);
  if(d<side-2.11||a>side+2.11){
    glass(flank(a,d,low,high,east-.071),1,1,i+14,1);
    box(east-.127,east-.053,low-.12,high,a-.051,a+.051,iron);
  }
  glass([[east-.067,high,a],[east-.067,high,d],[east-.067,y,d],[east-.067,upper,a]],1,1,i+14,2);
  box(east-.145,east-.049,high-.129,high+.093,a,d,steel);
  rod([east-.132,high,a],[east-.132,upper,a],.059,silver);
}
box(east-.157,east-.043,level-.122,low,-1.21,side-2.4,basalt);
box(east-.157,east-.043,level-.122,low,side+2.4,16.12,basalt);
for(let k=0;k<3;k++){
  const a=16.383+8.68*k;
  for(let i=0;i<5;i++){
    const s=a+i*1.736,d=s+1.707;
    const g=v=>level+(turn-level)*(v-gate)/(foot-gate);
    quad([[east-.071,g(s),s],[east-.071,g(d),d],[east-.071,H(d)-.26,d],[east-.071,H(s)-.26,s]],i%2?cream:0xe3dcd0);
  }
}


// Behind the slope is an open terrace looking back down towards the
// entrance. Side vents and a separate fly tower face the trees.
const rear=-54.44;
const gallery=rect(east,west,rear,end);
prism(b,gallery,skirt,ridge,beige,{top:false});
solid(gallery,ridge);
grade(east,west,rear,end,ridge,turf);
quad(slab(bridge-2.88,bridge+2.88,-17.74,end,ridge+.015),slate);
for(let i=0;i<6;i++)for(let j=0;j<6;j++){
  const u=bridge-2.84+j*5.68/6,v=end-(i+1)*1.039;
  quad(slab(u,u+.922,v+.014,v+1.027,ridge+.029),[grey,tan,sand,beige][(i*3+j)%4]);
}
quad(slab(-3.626,7.32,-22.16,-17.74,ridge+.027),sand);
for(let j=0;j<7;j++){
  const u=-3.413+j*1.672;
  quad(slab(u,u+.062,-22.14,-17.79,ridge+.043),bronze);
}
rail(west-.173,rear,end,()=>ridge);
{
  const v=rear+.17;
  for(const h of [.341,.687,1.041])rod([east,h+ridge,v],[west,h+ridge,v],.047,silver);
  for(let i=0;i<=14;i++){
    const u=mix(east,west,i/14);
    rod([u,ridge,v],[u,ridge+1.05,v],.063,iron);
  }
  solid(rect(east,west,v-.087,v+.087),ridge+1.09,ridge-.052);
}
block(.783,8.18,-47.63,-27.91,ridge-.081,15.68,tan,iron);
parapet(b,rect(.765,8.196,-47.65,-27.894),15.68,.373,cream,{t:.217,copeHex:silver});
solid(rect(.765,8.196,-47.65,-27.894),16.06,15.62);
for(let k=0;k<4;k++){
  const z=-45.12+k*4.84;
  box(2.11,6.88,15.67,16.16,z-1.42,z+1.42,grey);
  for(let i=0;i<11;i++){
    const x=2.26+.413*i;
    quad(slab(x,x+.237,z-1.28,z+1.28,16.179),slate);
  }
  for(const u of [.731,8.229]){
    const s=u<1?1:-1;
    quad(flank(z-s*1.894,z+s*1.894,12.153,15.091,u),ink);
    for(let i=0;i<8;i++){
      const y=12.33+.334*i;
      box(u-.069,u+.069,y,y+.14,z-1.916,z+1.916,bronze);
    }
  }
}
for(let i=0;i<11;i++){
  const a=rear+i*3.898,d=a+3.811;
  for(let j=0;j<3;j++){
    const y=1.07+3.137*j;
    glass(flank(d,a,y,y+2.313,west+.081),2,1,i*2,j);
    box(west+.027,west+.201,y-.113,y+.093,a,d,silver);
  }
  box(west+.016,west+.357,skirt,11.654,a-.093,a+.083,white);
}
for(let i=0;i<7;i++){
  const u=east+.139+i*3.775;
  box(u,u+3.64,1.32,10.81,rear-.134,rear+.046,i%3?beige:tan);
  for(let j=0;j<3;j++){
    const y=1.86+2.894*j;
    glass(wall(u+3.33,u+.37,y,y+1.75,rear-.172),2,1,15+2*i,j);
  }
}

// A pattern of small basalt and limestone pavers in the entrance mat.
// The original stone colours alternate in broad, offset chevrons.
const grid=[0x888380,0xb7ab9c,0xd6c8b6,0xa19990,0xd3c8b7,0xbfb3a4];
for(let j=0;j<104;j++)for(let i=0;i<104;i++){
  const a=Math.floor(i/8),d=Math.floor(j/8);
  const s=grid[(a+2*d+Math.floor(a/4)+Math.floor(d/6))%6];
  const line=i%8===0||j%8===0?-31:i%8===1||j%8===1?12:0;
  setPixel(i+404,j+36,[16,8,0].map(k=>(s>>k&255)+line),[0,0,0]);
}
for(let i=0;i<5;i++)for(let j=0;j<3;j++){
  const a=outer+(east-outer)*i/5,d=outer+(east-outer)*(i+1)/5;
  const p=-2.71+(gate+2.71)*j/3,q=-2.71+(gate+2.71)*(j+1)/3;
  paint(slab(a,d,p,q,level+.021),405,506,37,138);
}
for(const u of [axis-3.981,axis+3.981]){
  quad(slab(u-.117,u+.117,3.069,gate,level+.042),bronze);
  for(let i=0;i<10;i++){
    const v=3.874+i*1.258;
    quad(slab(u-.129,u+.129,v,v+.238,level+.061),slate);
    lit(slab(u-.071,u+.071,v+.053,v+.183,level+.074),'warm');
  }
}
for(let j=0;j<4;j++){
  const q=2.932+.357*j;
  quad(slab(axis-3.331,axis+3.331,q,q+.271,level+.049),basalt);
}


// A retaining seat runs along the planted side of the drop-off.
// The breaks line up with paths down the hillside. Keep the trunks,
// standards and edges away from the crossing and from both doors.
const lawn=v=>level+max(0,v-gate)*(2.877-level)/(foot-gate);
const walkUp=v=>level+max(0,v-gate)*(turn-level)/(foot-gate);
const leaf=[0x748e4d,0x4d7551,0x7a904b,0x527146,0x455d40];
let seed=375045063;
function shrub(x,y,z,r,h,stone=false){
  addBlob(b,{x,y,z,rx:r,ry:h,rz:r*(.78+.36*rand()),sub:0,seed:seed++,jit:stone?.203:.131,
    midHex:stone?[slate,basalt,ash][seed%3]:leaf[seed%5],skyBias:stone?.153:.272});
}
for(const [x,v,L] of [[-42.18,11.55,2.372],[-42.18,22.71,5.33],
  [-42.18,31.84,6.142],[-38.96,31.73,5.28],[-36.35,11.37,2.24]]){
  const y=lawn(v),a=x-.581,d=x+.581,p=v-L/2,q=v+L/2;
  block(a,d,p,q,y-.451,y+.415,basalt,ash);
  for(let i=0;i<6;i++){
    const w=p+i*L/6;
    box(a-.059,d+.059,y+.419,y+.531,w+.014,w+L/6-.014,grey);
  }
  box(a+.058,d-.058,y+.522,y+.566,p+.132,q-.132,earth);
  const n=Math.floor(L/.493);
  for(let i=0;i<n;i++){
    const w=p+.353+(L-.706)*i/(n-1);
    shrub(x+(rand()-.5)*.35,y+.715,w,.458+.14*rand(),.26+.372*rand());
  }
}
for(const [x,z] of [[-43.431,25.369],[-43.11,29.45],[-38.96,34.64],[-36.46,12.753]]){
  for(let k=0;k<3;k++){
    const r=k===0?.581:.341;
    shrub(x+.48*(k-1),lawn(z)+r*.327,z+(k%2?-.334:.17),r,r*.947,true);
  }
}
// Three plain fabric banners above the basalt bases. Give each fold
// a small lean towards the road, keeping the attachment edge straight.
for(let i=0;i<3;i++){
  const u=-39.27,z=20.71+i*2.43,y=lawn(z),peak=y+10.48+(i===1?.837:0);
  block(u-.275,u+.275,z-.275,z+.275,y-.21,y+.451,slate);
  rod([u,y+.345,z],[u,peak,z],.083,silver);
  rod([u-.04,peak-.121,z],[u+1.99,peak-.121,z],.039,iron);
  solid(rect(u-.078,u+.078,z-.078,z+.078),peak,y+.293);
  function flag(k,t){
    const a=k/7;
    return [u+.042+a*1.891,peak-.129-t*2.48-.132*a+.082*a*cos(a*5+t*3),
      z+a*(.145+.058*t)*sin(a*7.8+t*3.1+i)];
  }
  for(let k=0;k<7;k++){
    const stripe=.669+.084*sin(k*.71);
    for(const [a,d,c] of [[0,stripe,[0xca7751,0x43749a,0xa76b45][i]],
      [stripe,stripe+.054,cream],[stripe+.054,1,[0xc75e42,0x295375,0xd5a65a][i]]]){
      const cloth=[flag(k,d),flag(k+1,d),flag(k+1,a),flag(k,a)];
      quad(cloth,c);
      quad([...cloth].reverse().map(([u,y,v])=>[u,y,v-.012]),c);
    }
  }
}
// Luminous studs make the walk to the roof readable after dusk.
for(let i=0;i<28;i++){
  const p=gate+i*.95,q=p+.907;
  ramp(lip+.319,east-.411,p,q,walkUp,.018,[sand,0xcbc0ae,beige][i%3]);
  for(const u of [lip+.236,east-.352])ramp(u-.055,u+.055,p,q,walkUp,.038,iron);
  if(i%4===1){
    const u=lip+.658,v=p+.362,y=walkUp(v);
    box(u-.168,u+.168,y-.042,y+.138,v-.177,v+.177,slate);
    lit(slab(u-.106,u+.106,v-.126,v+.126,y+.147),'warm');
  }
}
for(const t of [10.486,19.784,31.88,33.63]){
  const r=1.112;
  for(let j=0;j<7;j++){
    const v=t+.259*j,y=lawn(v)-.28+.057*rand();
    shrub(-44.17+.18*cos(j),y+.412,v,.292+.039*j,r*(.163+.16*rand()));
  }
}


// Low banks of azaleas mark the terrace without cutting across
// either side of the ramp. Low lights run beside the flags below.
for(const u of [-5.076,6.09]){
  const p=-17.34,q=-12.38;
  block(u-.473,u+.473,p,q,ridge-.066,ridge+.51,basalt,grey);
  box(u-.34,u+.34,ridge+.49,ridge+.567,p+.139,q-.139,earth);
  for(let j=0;j<9;j++)shrub(u+.16*cos(j*3.14),ridge+.773,p+.433+.509*j,.465,.42+.24*rand());
}
for(let k=0;k<11;k++){
  const p=-10.71+4.724*k,q=p+2.94;
  const u=bridge-3.436;
  ramp(u-.144,u+.144,p,q,H,.113,slate);
  lit([[u-.092,H(q)+.133,q],[u+.092,H(q)+.133,q],
    [u+.092,H(p)+.133,p],[u-.092,H(p)+.133,p]],'warm');
}
for(let i=0;i<8;i++){
  const u=-2.968+i*1.276;
  quad(slab(u,u+1.183,-22.04,-21.511,ridge+.051),0xb1a599);
}
for(let i=0;i<20;i++){
  const v=foot+(landing-foot)*i/20;
  const u=lip+1.28+i*1.58;
  quad(slab(lip+.044,east-.042,v,v+.032,turn+.012),grey);
  quad(slab(u,u+.032,foot,landing,turn+.015),grey);
}
// Straight slices keep the two peaks visible after the close model
// leaves the view. The colonnade across the entrance remains dark.
const far=[
  farBox(-2.58,-32.96,26.65,42.96,skirt,ridge-skirt,'#c4bcb2',ry),
  farBox(4.52,-37.77,7.4,19.72,ridge,4.39,'#b8aa94',ry),
  farBox(-28.5,-15.42,35.1,34.68,skirt,9.87-skirt,'#434f54',ry),
  farBox(-23.75,-36.3,35.57,24.65,skirt,9.87-skirt,'#535252',ry),
];
for(let i=0;i<6;i++){
  const v=end+(i+.5)*(foot-end)/6;
  far.push(farBox(-2.585,v,26.65,(foot-end)/6,skirt,H(v)-skirt,'#899568',ry));
}
for(const [u,v,w,L,h] of [[-29,1.5,23,7.3,22.83],[-29,-6.8,38,9.3,top],
  [-28.3,-17.1,45.5,11.3,21.86],[-26.1,-28.34,46.6,11.18,19.26],
  [-23.36,-39.19,41.44,10.52,21.83],[-21.49,-48.38,30.82,7.87,23.26],
  [-19.82,-53.5,17.34,2.4,22.25]]){
  far.push(farBox(u,v,w,L,9.79,h-9.79,'#c29d74',ry));
}
await writeOffice({id:'seogwipo-arts-center',name,title:'Seogwipo Arts Center',gu:'제주 서귀포시',
  x,z,ry,dem:54.86,top,deck:ridge,groundOffset:[...toWorld(axis,entry,ry),0],plan,
  coll,viewColl,viewWalls,plat,far,walls:far.map(()=>0),radius:97,
  treeRadius:23.32,treeOffset:toWorld(axis,13.21,ry),excludeYards:true,preserveYardRows:true,
  ...facade,shareVertices:true,packColors:true,glassShadow:true,
  notes:'Original model and surface maps by scripts/gen-seogwipo-arts-center.mjs. OpenStreetMap contributors (ODbL), ways 375045063 and 375045064. Contours, entrances and site grading estimated. See audit/regional-landmarks/seogwipo-arts-center.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-29.43,-14.43,23.49,'대극장 앞쪽'],[-24.13,-34.96,24.81,'대극장 뒤쪽'],
  [-5.53,-42.15,20.89,'무대'],[-2.55,-15.69,18.33,'옥상'],
  [-1.722,8.57,20.42,'소극장'],[-.83,34.27,19.17,'잔디 지붕'],
  [-9.51,54.52,22.33,'단풍길'],[-31.34,40.16,18.58,'전당 앞길'],
  [-40.19,4.76,15.84,'광장 동편'],[-59.88,77.11,3.63,'동쪽 산책로'],
  [-60.66,64.89,3.42,'동쪽 모퉁이'],
]);
