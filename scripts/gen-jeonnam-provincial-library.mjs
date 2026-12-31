// Jeonnam Provincial Library in Namak, Muan. OpenStreetMap contributors
// (ODbL), way 463672328. Estimated eave profiles, floor levels, paving,
// latticework and panel spacing. The long entrance wall faces Namak-ro.
import {addBox,addStrut,addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {outward,rect,ellipse,farBox,letters,lathe,toLocal} from './lib/modern-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';

const id='jeonnam-provincial-library',name='전라남도립도서관';
const x=-45569,z=306392,ry=3.148593,entry=.814,skirt=-3.297,top=27.416;
const skin=civicGlass({seed:463672328,base:[39,93,109],occupancy:.343,rough:.32,metal:.17});
const {b,paint,glass,entrance,lit,setPixel}=skin;
const {grade,plat,project}=civicGrade(b,ry);
const {cos,abs,PI,max,min,floor,round}=Math;
const rand=mulberry32(463672328);
const limestone=0xddd7c6,cream=0xece6d4,ivory=0xf3eedf,shade=0xb4aa96;
const wood=0x814936,cedar=0x99563d,umber=0x653831,red=0xaa6450;
const tile=0x484950,ash=0x727376,lead=0x3e444c,zinc=0xabb4b3,ink=0x293136;
const metal=0x53616a,bronze=0x645548,stone=0xb3ada4,pave=0xc6c2ba;
const coll=[],viewColl=[],viewWalls=[],far=[];
const box=(...args)=>addBox(b,...args);
const rod=(p,q,r,c)=>addStrut(b,p,q,r,c);
const quad=(p,c)=>b.pushQuad(0,...p,c);
const vertical=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const side=(v,w,y,h,u)=>[[u,y,w],[u,y,v],[u,h,v],[u,h,w]];
const horizontal=(a,d,v,w,y)=>[[a,y,w],[d,y,w],[d,y,v],[a,y,v]];
function block(a,d,v,w,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(rect(a,d,v,w)),h,...(low===undefined?{}:{low})});
}
function mass(a,d,v,w,y,h,c){
  far.push(farBox((a+d)/2,(v+w)/2,d-a,w-v,y,h-y,c,ry));
}
const plan=project(rect(-48.224,48.223,-33.189,30.803));
const black=[0,0,0];

// Keep custom swatches above the first twelve rows of office windows.
// Ribs run down the slope. The short joints are staggered across courses.
for(let j=0;j<144;j++)for(let i=0;i<192;i++){
  const wave=.5+.5*cos((i+.5)*PI/6);
  const joint=(j+(floor(i/12)%2)*9)%18===0;
  const v=60+wave**4*34-(joint?10:0)+rand()*4;
  setPixel(4+i,36+j,[v,v+1,v+6],black);
}
// Interlocking wooden screens on the short ends. Repeating right angles
// turn in alternate directions, with the inner lights behind the slats.
for(let j=0;j<160;j++)for(let i=0;i<128;i++){
  const a=(floor(j/20)%2?127-i:i)%16,k=j%20;
  const bar=k<2||a<2||k===10&&a<12||a===11&&k>=5&&k<=10||
    k===5&&a>=6&&a<=11||a===6&&k<=5||k===15&&a>=6||a===6&&k>=15;
  const t=rand()*11;
  setPixel(209+i,36+j,bar?[145+t,80+t,52+t]:[69+t,54+t,42+t],bar?black:[97,59,27]);
}
// Pale cladding with recessed bed joints. Split long walls to preserve
// the scale of the courses on both sides of the window returns.
for(let j=0;j<144;j++)for(let i=0;i<144;i++){
  const u=floor(i/16),v=floor(j/12);
  const a=(i%16===0||j%12===0?-21:0)+(u*3+v*11)%7+rand()*5;
  setPixel(352+i,36+j,[215+a,209+a,194+a],black);
}
function stonework(Q,width,h){
  const n=min(9,max(1,round(width/1.393))),m=min(12,max(1,round(h/1.06)));
  paint(Q,352,351+16*n,36,35+12*m);
}
// A separate strip holds the narrow cells of the sloping solar awning.
for(let j=0;j<120;j++)for(let i=0;i<168;i++){
  const a=i%24,t=j%30,u=(floor(i/24)+5*floor(j/30))%8;
  const edge=a<2||t<2||a>22||t>28,line=a===12||t===16;
  const v=12-u+j*.08+(line?17:0);
  setPixel(6+i,208+j,edge?[151,166,174]:[36+v,64+v,96+v],black);
}
const screen=Q=>paint(Q,209,336,36,195);
const cells=Q=>paint(Q,6,173,208,327);

const flip=(q,s)=>s>0?q:q.reverse();
const span=(s,a,d)=>s>0?[a,d]:[-d,-a];
const front=(s,a,d,y,h,v)=>flip(vertical(a,d,y,h,v*s),s);
const end=(s,v,w,y,h,u)=>flip(side(v,w,y,h,u*s),s);
function band(s,a,d,y,h,v,w,c){
  box(a,d,y,h,...span(s,v,w),c);
}
function wing(s,v,w,y,h,a,d,c){
  box(...span(s,a,d),y,h,v,w,c);
}
const sill=1.319,head=10.323,belt=11.938,porch=15.466,shoulder=18.581;
const inner=10.182,outer=38.597;
const centerWall=15.13;
box(-37.489,37.489,skirt,shoulder,-14.881,14.881,shade);
block(-inner,inner,-15.463,15.491,shoulder);
mass(-38.56,38.56,-17.305,17.305,skirt,head,'#dcd6c6');
mass(-38.583,38.583,-17.217,17.217,head,shoulder,'#beb8a7');
// The top storey sits well behind the posts. Light catches the cap
// of the guardrail while the lower bar and its uprights stay in shade.
function railing(a,d,face,bays=1){
  const count=round((d-a)/bays/1.43),n=count*bays;
  quad(face(a,d,16.598,16.668,.049),ivory);
  quad(face(a,d,16.218,16.268,.026),zinc);
  for(let i=1;i<n;i++){
    if(i%count===0)continue; // Full-height pier between bays.
    const x=a+(d-a)*i/n;
    quad(face(x-.029,x+.029,porch+.141,16.626,0),zinc);
  }
}
// Tall reading windows behind the limestone fins. Above, the glazing
// narrows to a ribbon and then steps back to leave the loggia open.
for(const u of [-1,1]){
  const [a,d]=span(u,inner,outer),pitch=(d-a)/3;
  box(a+.053,d-.053,skirt,sill,-17.303,17.303,shade);
  box(a+.131,d-.131,sill,shoulder,-16.28,16.28,bronze);
  block(a,d,-17.689,17.703,shoulder);
  for(const s of [-1,1]){
    band(s,a-.014,d+.02,skirt+.031,sill-.169,16.998,17.586,stone);
    band(s,a-.04,d+.046,sill-.166,sill+.021,16.691,17.65,cream);
    band(s,a+.061,d-.076,head-.153,belt,15.968,17.531,limestone);
    band(s,a-.055,d+.041,belt-.063,belt+.121,16.887,17.726,cream);
    band(s,a+.026,d-.031,13.529,13.778,16.133,17.398,ivory);
    band(s,a+.078,d-.075,13.771,porch,16.177,17.597,limestone);
    band(s,a-.115,d+.121,porch-.012,porch+.163,16.024,17.749,cream);
    band(s,a+.027,d-.037,porch+.164,porch+.427,16.272,17.491,lead);
    railing(a,d,(l,r,y,h,p)=>front(s,l,r,y,h,17.4+p),3);
    for(let j=0;j<3;j++){
      const l=a+j*pitch,r=l+pitch;
      const start=l+.648,stop=r-.648;
      glass(front(s,start,stop,sill,head,16.669),8,2,9*j,s>0?0:4);
      // A deep spandrel between the two storeys behind the fins.
      band(s,start-.019,stop+.023,5.639,5.952,16.641,16.726,metal);
      band(s,start,stop,9.724,9.819,16.562,16.784,metal);
      for(let i=1;i<8;i++){
        const p=start+(stop-start)*i/8;
        // The back sits behind the glass. Each end is embedded
        // in a solid belt course. Only the front and returns show.
        const lo=sill-.036,hi=head+.01;
        quad(front(s,p-.099,p+.099,lo,hi,17.246),cream);
        for(const dir of [-1,1]){
          quad(flip(side(...span(s,16.638,17.246),lo,hi,p+dir*.099),dir),cream);
        }
        quad(front(s,p-.036,p+.036,sill+.011,head-.211,17.255),ivory);
      }
      stonework(front(s,l+.084,r-.091,head+.043,belt-.078,17.539),pitch,1.83);
      glass(front(s,l+.199,r-.201,belt+.037,13.539,16.864),8,1,31+8*j,2);
      glass(front(s,l+.228,r-.223,porch+.327,shoulder,16.52),8,1,32+8*j,5);
      // Small ventilation slots in the parapet, grouped between posts.
      for(let k=0;k<4;k++){
        const p=l+(k+.5)*pitch/4;
        quad(front(s,p-.463,p+.462,14.211,14.904,17.613),shade);
        for(let n=0;n<3;n++){
          const x=p+(n-1)*.249;
          quad(front(s,x-.064,x+.068,14.373,14.786,17.628),bronze);
        }
      }
      lit(horizontal(l+3.206,r-3.213,...span(s,16.786,17.094),shoulder-.147).reverse(),'warm');
    }
    for(let j=0;j<=3;j++){
      const p=a+j*pitch;
      const l=j===0?a-.024:p-.639,r=j===3?d+.024:p+.639;
      band(s,l,r,entry-.117,head+.068,16.196,17.596,limestone);
      stonework(front(s,l+.015,r-.016,sill+.018,head-.088,17.609),r-l,8.96);
      band(s,p-.179,p+.179,belt+.033,13.716,16.808,17.442,cream);
      band(s,p-.283,p+.283,porch+.12,shoulder+.933,16.336,17.48,limestone);
    }
    // The deep return beside the recessed central entrance.
    const k=u<0?d:a;
    box(k-.116,k+.116,sill-.089,shoulder,...span(s,14.808,16.599),shade);
  }
}

// The two bands below the loggias show elements of the Korean
// alphabet. Lay out the consonants and vowels on a five by five grid.
// Only the glyphs are raised. The stone courses show between them.
const consonants=[
  [31,1,1,1,1],[16,16,16,16,31],[31,16,16,16,31],[31,1,31,16,31],
  [31,17,17,17,31],[17,17,31,17,31],[4,4,10,10,17],[14,17,17,17,14],
  [31,4,4,10,17],[4,31,4,10,17],[31,1,31,1,1],[31,16,31,16,31],
  [31,10,10,10,31],[4,31,14,17,14],
];
const vowels=[
  [4,4,7,4,4],[4,7,4,7,4],[4,4,28,4,4],[4,28,4,28,4],
  [0,4,4,31,0],[0,10,10,31,0],[0,31,4,4,0],[0,31,10,10,0],
  [0,0,31,0,0],[4,4,4,4,4],
];
function alphabet(a,d,marks){
  for(const [i,rows] of marks.entries()){
    const u=a+(d-a)*(i+.5)/marks.length;
    // Straight strokes can share one face across repeated rows.
    for(let j=0;j<5;){
      let bottom=j+1;
      while(bottom<5&&rows[bottom]===rows[j])bottom++;
      const y=10.894+(5-bottom)*.098,h=10.894+(5-j)*.098;
      for(let p=0;p<5;){
        const bit=x=>rows[j]&(16>>x);
        if(!bit(p)){p++;continue;}
        const first=p++;
        while(p<5&&bit(p))p++;
        quad(vertical(u+(first-2.5)*.103,u+(p-2.5)*.103,y,h,17.552),ink);
      }
      j=bottom;
    }
  }
}
alphabet(-37.011,-11.884,consonants);
alphabet(12.012,36.624,vowels);

// The short elevations have a central timber screen in place of
// the middle reading bay. Bring the stone strips around both corners.
for(const s of [-1,1]){
  wing(s,-17.481,17.479,skirt+.291,sill-.077,38.063,38.693,stone);
  wing(s,-17.619,17.611,sill-.139,sill+.069,38.253,38.784,cream);
  wing(s,-17.552,17.545,head-.211,belt+.026,38.39,38.631,limestone);
  wing(s,-17.707,17.773,belt-.059,belt+.113,38.292,38.785,cream);
  wing(s,-17.531,17.541,13.533,porch,38.31,38.656,limestone);
  wing(s,-17.751,17.754,porch-.031,porch+.158,38.292,38.82,ivory);
  glass(end(s,-16.96,16.965,belt+.061,13.599,38.568),28,1,4,7);
  glass(end(s,-16.871,16.872,porch+.136,shoulder,38.591),28,1,6,8);
  for(const t of [-1,1]){
    railing(...span(t,5.039,16.957),(a,d,y,h,p)=>end(s,a,d,y,h,38.682+p));
  }
  for(const a of [-16.389,5.422]){
    const d=a+10.967;
    glass(end(s,a,d,sill,head,38.528),9,2,18,4);
    for(let i=1;i<9;i++){
      const z=a+(d-a)*i/9;
      wing(s,z-.108,z+.108,sill-.143,head-.16,38.462,38.942,cream);
    }
    for(const y of [2.993,5.561,8.123]){
      quad(end(s,a,d,y,y+.077,38.551),zinc);
    }
  }
  screen(end(s,-4.732,4.732,sill+.018,head-.127,38.586));
  for(const v of [-4.723,-2.346,.026,2.366,4.728]){
    wing(s,v-.051,v+.051,sill-.002,head-.206,38.474,38.673,wood);
  }
  for(const y of [1.47,4.236,7.104,9.936]){
    wing(s,-4.762,4.745,y,y+.093,38.545,38.687,umber);
  }
  for(const v of [-16.957,-5.039,5.039,16.957]){
    wing(s,v-.48,v+.48,sill-.033,head+.067,38.264,38.743,limestone);
    stonework(end(s,v-.45,v+.45,sill+.11,head-.314,38.751),.9,8.55);
    wing(s,v-.226,v+.226,belt+.093,13.806,38.229,38.714,cream);
    if(abs(v)>16)wing(s,v-.326,v+.326,porch+.106,shoulder+.321,38.194,38.747,limestone);
  }
  for(let j=-5;j<=5;j++){
    const v=2.911*j;
    quad(end(s,v-.409,v+.409,14.046,14.864,38.664),shade);
    for(const p of [-.208,0,.208])quad(end(s,v+p-.035,v+p+.035,14.171,14.754,38.68),wood);
  }
  block(...span(s,38.586,38.985),-17.573,17.576,shoulder);
}

// Two banks of doors share the higher middle roof. A stone hood
// shelters the visitor without moving the glass line to the street.
function leaves(s,a,d,slot){
  const v=15.241,w=(d-a)/4;
  // Warm frames at the main entrance face the street.
  const frame=s>0?0xad7746:metal;
  const pane=entrance({left:189+slot*131,top:210,leaves:4,slot,glow:.89});
  for(let j=0;j<4;j++){
    const l=a+w*j,r=l+w,t=j%2?l+.156:r-.156;
    pane(front(s,l,r,entry+.042,entry+2.488,v),s>0?j:3-j);
    for(const y of [.133,1.064]){
      quad(front(s,l,r,entry+y,entry+y+.098,v+.008),zinc);
    }
    for(let k=0;k<5;k++){
      const p=l+.077+(w-.142)*k/5;
      quad(front(s,p,p+.098,entry+1.082,entry+1.142,v+.017),cream);
    }
    band(s,t-.028,t+.025,entry+.748,entry+1.732,v-.051,v+.162,bronze);
    band(s,l-.041,l+.039,entry+.031,entry+2.553,v-.087,v+.087,frame);
  }
  band(s,d-.041,d+.039,entry+.026,entry+2.57,v-.091,v+.083,frame);
  band(s,a-.065,d+.067,entry+2.466,entry+2.616,v-.052,v+.091,frame);
  lit(front(s,a+.024,d-.024,entry+2.629,entry+3.229,v+.013),'lobby');
  band(s,a-.071,d+.073,entry-.037,entry+.059,v-.067,v+.211,lead);
}
for(const s of [-1,1]){
  const r=3.969;
  band(s,-inner,inner,skirt+.232,shoulder,14.572,14.974,lead);
  // The ground floor returns at either end of the automatic doors.
  for(const u of [-1,1]){
    const [a,d]=span(u,r,inner);
    glass(front(s,a,d,entry+.035,entry+3.23,centerWall),5,2,7,3);
    for(let j=0;j<5;j++){
      const p=a+(d-a)*j/5;
      band(s,p-.048,p+.048,entry+.009,entry+3.301,15.057,15.257,zinc);
    }
  }
  leaves(s,-3.968,-.076,s>0?0:1);
  leaves(s,.077,3.969,s>0?0:1);
  // The polished sill and the transoms have different finishes.
  band(s,-10.201,10.21,entry+3.243,entry+3.53,14.874,15.291,metal);
  glass(front(s,-inner,inner,entry+3.376,shoulder,centerWall),16,4,18,6);
  for(let j=-7;j<=7;j++){
    const p=j*inner/8;
    band(s,p-.055,p+.055,entry+3.471,shoulder-.024,15.074,15.218,metal);
  }
  for(const y of [5.58,7.98,10.537,13.744,16.9]){
    band(s,-10.237,10.238,y,y+.107,14.93,15.272,zinc);
  }
  for(const y of [6.072,11.216,15.174]){
    band(s,-10.276,10.265,y,y+.352,14.997,15.337,cream);
  }
  for(const u of [-5.331,5.331]){
    // The round stone shafts continue through the entry hood.
    const v=16.314*s;
    lathe(b,u,v,[[.498,entry-.071],[.498,entry+.254],[.432,entry+.367],
      [.409,19.33],[.549,19.476],[.549,19.728]],cream,{sides:14});
    viewColl.push(coll.length);
    coll.push({pts:outward(ellipse(u,v,.461,.461,14)),h:19.713});
    for(const y of [5.641,10.93,16.233]){
      lathe(b,u,v,[[.447,y],[.447,y+.043]],shade,{sides:14});
    }
  }
}
const canopyBays=[-4.147,-1.443,1.445,4.147],canopyRows=[16.281,19.968];
{
  const y=entry+3.698;
  box(-6.178,6.183,y-.258,y+.882,15.008,21.595,limestone);
  box(-6.292,6.291,y+.88,y+1.009,15.011,21.711,cream);
  box(-6.196,6.203,y-.331,y-.23,15.112,21.633,bronze);
  block(-6.311,6.313,15.031,21.733,y+1.014,y-.356);
  // A rising diagonal sight line can graze the lamps between two
  // standard camera pitches. Reserve the lower edge for the camera.
  viewWalls.push([-6.321,6.326,15.001,21.752,y-.573,y+1.023]);
  // The warm wash on the stone fades towards both edges. Keep the
  // dark lettering separate so its silhouette also reads at night.
  for(let i=0;i<244;i++)for(let j=0;j<32;j++){
    const u=12.316*(i/243-.5);
    const fade=(1-.92*(u/6.158)**4)*(1-.35*(j/31)**2);
    const wash=fade*(.927-.073*cos(PI*u/1.401));
    setPixel(184+i,268+j,[222,216,200],[183*wash,153*wash,109*wash]);
  }
  paint(vertical(-6.157,6.159,y-.212,y+.867,21.601),184,427,268,299);
  letters(b,name,{x:.023,y:y-.042,z:21.604,h:.709,weight:.126,track:.226,depth:.083,hex:'#343e48'});
  for(const v of canopyRows){
    for(const p of canopyBays){
      lit(horizontal(p-.638,p+.637,v-.117,v+.118,y-.343).reverse(),'warm');
    }
  }
}

// Three gables. Keep the long ridge straight, then let the roof
// taper more gently as it reaches the eaves. Only the corners kick up.
const liftAt=32.847;
function roofHeight(u,t,eave,ridge,half){
  const b=half?abs(u)/half:max(0,(abs(u)-liftAt)/(41.764-liftAt));
  return eave+(ridge-eave)*(1-t)**1.728+((half?.318:.749)*b**2+.183)*t**5;
}
const wingTop=v=>roofHeight(38.696,abs(v)/20.76,19.516,24.463,0);
function roof(a,d,r,ridge,eave,central){
  const along=central?10:12,across=14;
  const xAt=i=>a+(d-a)*i/along;
  const height=(u,t)=>roofHeight(u,t,eave,ridge,central?d:0);
  const point=(i,t,s,y=0)=>[xAt(i),height(xAt(i),t)+y,s*t*r];
  for(const s of [-1,1]){
    for(let i=0;i<along;i++){
      for(let j=0;j<across;j++){
        const m=j/across,n=(j+1)/across;
        const p=point(i,m,s),q=point(i+1,m,s),w=point(i+1,n,s),v=point(i,n,s);
        // The same number of pan tiles per metre on each of the roofs.
        const roofFace=s===1?[v,w,q,p]:[p,q,w,v];
        const t=floor(143*j/across),k=floor(143*(j+1)/across);
        const y=s>0?36+t:179-k;
        paint(roofFace,4,147,y,y+k-t);
      }
    }
    // Keep every tile repeat on top. The untextured soffit and
    // fascia can span the straight run between the lifted corners.
    for(let i=0;i<along;){
      let end=i+1;
      if(!central&&abs(xAt(i))<=liftAt){
        while(end<along&&abs(xAt(end+1))<=liftAt)end++;
      }
      for(let j=0;j<across;j++){
        const m=j/across,n=(j+1)/across;
        quad(flip([point(i,m,s,-.223),point(end,m,s,-.223),
          point(end,n,s,-.223),point(i,n,s,-.223)],s),shade);
      }
      for(let j=0;j<4;j++){
        const t=1-j*.012,h=-.051-j*.196;
        const P=point(i,t,s,h),Q=point(end,t,s,h);
        const low=j===3?-.208:-.159;
        quad(flip([point(i,t,s,h+low),point(end,t,s,h+low),Q,P],s),j===0?tile:j===3?wood:cedar);
        const inset=1-(j+1)*.012;
        quad(flip([point(i,inset,s,h+low-.045),point(end,inset,s,h+low-.045),
          point(end,t,s,h+low),point(i,t,s,h+low)],s),umber);
      }
      i=end;
    }
    for(let i=0;i<along;i++){
      const p=xAt(i),q=xAt(i+1);
      // Short exposed rafters behind the dark stacked fascia.
      for(const f of [.236,.764]){
        const u=p+(q-p)*f,h=height(u,.951);
        rod([u,height(u,.819)-.394,s*.819*r],[u,h-.517,s*.956*r],.099,wood);
      }
    }
    for(const i of [0,along]){
      const edge=xAt(i),dir=i===0?-1:1;
      for(let j=0;j<across;j++){
        const m=j/across,n=(j+1)/across;
        const a=s*r*m,d=s*r*n;
        // Each of the four verge courses follows the roof profile.
        for(let k=0;k<4;k++){
          const u=edge-dir*k*.151,h=-k*.18-.052;
          const p=height(edge,m)+h,q=height(edge,n)+h;
          quad(flip([[u,q-.164,d],[u,p-.164,a],[u,p,a],[u,q,d]],s*dir),k===0?lead:k===1?cedar:wood);
          const v=u-dir*.151;
          quad(flip([[u,p-.164,a],[v,p-.186,a],[v,q-.186,d],[u,q-.164,d]],s*dir),umber);
        }
      }
      if(!central&&abs(edge)<20)continue;
      const u=central?dir*11.153:dir*38.646;
      const width=central?16.809:16.593;
      for(let j=0;j<across;j++){
        const a=s*j*width/across,d=s*(j+1)*width/across;
        const p=height(u,abs(a)/r)-.173,q=height(u,abs(d)/r)-.173;
        quad(flip([[u,shoulder-.157,d],[u,shoulder-.157,a],[u,p,a],[u,q,d]],s*dir),wood);
      }
    }
  }
  const n=central?14:20;
  for(let i=0;i<n;i++){
    const l=a+(d-a)*i/n-(i===0?.093:0),k=a+(d-a)*(i+1)/n+(i===n-1?.093:0);
    const y=ridge-.135,h=ridge+.283,c=i%2?tile:lead;
    quad(horizontal(l,k,-.224,.224,h),c);
    for(const s of [-1,1])quad(front(s,l,k,y,h,.224),c);
    if(i===0||i===n-1){
      const s=i===0?-1:1;
      quad(flip(side(-.224,.224,y,h,s<0?l:k),s),lead);
      quad(horizontal(l,k,-.224,.224,y).reverse(),lead);
    }
  }
  // The distant mesh preserves both views of the stepped ridge.
  mass(a,d,-r,r,eave-.67,eave+.164,'#854f3e');
  mass(a,d,-r*.72,r*.72,eave+.151,ridge-2.379,'#515258');
  mass(a,d,-r*.36,r*.36,ridge-2.393,ridge+.283,'#44464e');
  block(a,d,-r,r,ridge+.283,eave-.791);
}
box(-38.648,38.647,shoulder-.13,shoulder+.694,-17.831,17.84,shade);
roof(-41.764,-10.28,20.76,24.463,19.516,false);
roof(10.28,41.764,20.76,24.463,19.516,false);
roof(-12.317,12.317,22.341,top-.283,21.121,true);
for(const s of [-1,1]){
  band(s,-10.263,10.261,shoulder+.461,20.741,14.553,15.155,wood);
  glass(front(s,-10.202,10.218,19.318,20.471,15.199),15,1,22,11);
  for(const p of [-9.29,-5.33,0,5.33,9.29]){
    band(s,p-.249,p+.249,shoulder+.482,20.945,14.888,15.471,cream);
  }
  // Extend the lattice from the parapet up to the curved soffit.
  // Project one pattern across the gable so the joints stay level.
  const x=38.72*s,base=porch+.145,half=5.074;
  const headAt=v=>wingTop(v)-.414;
  for(let j=0;j<8;j++){
    const a=s*half*(1-j/4),d=s*half*(1-(j+1)/4);
    const panel=[[x,base,a],[x,base,d],[x,headAt(d),d],[x,headAt(a),a]];
    if(!b.pushQuad(1,...panel,0xffffff))throw Error('Timber panel');
    for(const [,y,v] of panel){
      skin.uv.push((273-63.5*s*v/half)/512,(195.5-159*(y-base)/(headAt(0)-base))/512);
    }
  }
  for(let j=-2;j<=2;j++){
    const v=j*half/2;
    box(x-.089,x+.088,base-.019,headAt(v)+.068,v-.097,v+.098,wood);
  }
  for(const y of [18.466,21.318]){
    wing(s,-half,half,y,y+.092,38.659,38.789,umber);
  }
  // Set the shafts into the 22 cm roof skin at both ends of the
  // upper windows. Their tops follow the pitch above each bay.
  for(const v of [-10.998,-5.039,5.039,10.998]){
    lathe(b,s*38.696,v,[[.247,porch+.073],[.247,wingTop(v)-.118]],limestone,{sides:12});
  }
}

// On the south, the solar canopy drops towards the park. Fourteen
// racks share the same pitch. Keep a clear passage alongside the doors.
{
  const left=-36.913,right=14.257,panels=14,pitch=(right-left)/panels;
  const lower=-24.171,upper=-17.767,h=5.394,k=10.184;
  const point=(u,t,y=0)=>[u,h+t*(k-h)+y,lower+t*(upper-lower)];
  const frame=(a,d,p,q,y)=>[point(d,p,y),point(a,p,y),point(a,q,y),point(d,q,y)];
  for(let i=0;i<panels;i++){
    const a=left+i*pitch,d=a+pitch;
    quad(frame(a,d,0,1,-.121).reverse(),metal);
    for(let j=0;j<2;j++){
      const p=j*.5,q=p+.5;
      cells(frame(a+.029,d-.028,p+.009,q-.009,0));
      quad(frame(a,d,p,p+.009,.021),zinc);
    }
    quad(frame(a,a+.031,0,1,.016),cream);
    for(let t of [0,.5,1]){
      rod(point(a,t,-.173),point(d,t,-.173),.091,metal);
    }
  }
  box(left-.063,right+.064,h-.241,h+.071,lower-.081,lower+.076,zinc);
  for(let i=0;i<=panels;i+=2){
    const x=left+i*pitch,v=-23.012;
    if(i===10)continue;
    box(x-.128,x+.127,entry-.093,h-.079,v-.127,v+.128,zinc);
    box(x-.271,x+.277,entry-.071,entry+.26,v-.264,v+.257,stone);
    block(x-.269,x+.279,v-.267,v+.261,h+.689);
    for(const d of [.043,.626]){
      rod([x,h-1.522,v],point(x,d,-.151),.114,zinc);
    }
    rod(point(x,0,-.293),point(x,1,-.293),.096,metal);
    if(i<panels){
      const p=x+pitch;
      lit(horizontal(p-.937,p+.926,-21.835,-21.643,6.643).reverse(),'white');
      for(const q of [p-.779,p+.78])rod([q,6.671,-21.734],[q,7.111,-21.734],.038,metal);
    }
  }
  // A lattice girder carries the span over the middle doors. Keep
  // the jambs and both directions of the walking camera clear below.
  const l=left+8*pitch,d=left+12*pitch,v=-23.012;
  for(const t of [h-.088,h+.519])box(l,d,t-.051,t+.054,v-.096,v+.096,metal);
  for(let i=0;i<14;i++){
    const p=l+(d-l)*i/14,q=l+(d-l)*(i+1)/14;
    rod([p,h+(i%2?.507:-.083),v],[q,h+(i%2?-.083:.507),v],.043,zinc);
  }
  block(left-.159,right+.17,lower-.197,upper+.094,k+.183,h-.426);
  // Smaller banks follow the upper slopes, away from both ridges.
  for(const [start,stop,r,eave,ridge] of [
    [-37.414,-13.296,20.76,19.516,24.463],[-9.932,9.892,22.341,21.121,top-.283],
    [13.287,37.317,20.76,19.516,24.463]
  ]){
    const n=6;
    for(let j=0;j<n;j++){
      const a=start+j*(stop-start)/n,d=start+(j+1)*(stop-start)/n;
      const p=(u,t,y=0)=>[u,eave+(ridge-eave)*(1-t)**1.728+.222+y,-r*t];
      const Q=[p(d,.543),p(a,.543),p(a,.139),p(d,.139)];
      cells(Q);
      rod(p(a,.139),p(a,.543),.049,zinc);
      rod(p(a,.543),p(d,.543),.048,zinc);
    }
  }
}

// Level stone at the doors, with shallower returns down to the pavement.
// Tuck all four edges under both versions of the park terrain.
{
  const a=-40.362,d=40.348,v=-25.266,w=23.254;
  const west=a-7.567,east=d+7.546,north=30.525,south=-32.901;
  const bed=-.168;
  grade(a,d,v,w,entry,pave);
  grade(a,d,w,north,[entry,entry,bed,bed],stone);
  grade(a,d,south,v,[bed,bed,entry,entry],stone);
  grade(west,a,v,w,[bed,entry,entry,bed],stone);
  grade(d,east,v,w,[entry,bed,bed,entry],stone);
  grade(west,a,w,north,[bed,entry,bed,bed],stone);
  grade(d,east,w,north,[entry,bed,bed,bed],stone);
  grade(west,a,south,v,[bed,bed,entry,bed],stone);
  grade(d,east,south,v,[bed,bed,bed,entry],stone);
  for(const [l,k,p,q] of [[-37.816,-10.849,17.712,w],[-9.985,9.975,15.477,w],
    [10.822,37.832,17.715,w],[a+.146,d-.128,v+.103,-17.837]]){
    const n=round((k-l)/1.122);
    for(let i=1;i<n;i++){
      const x=l+(k-l)*i/n;
      quad(horizontal(x-.021,x+.022,p,q,entry+.009),ash);
    }
    for(let j=0;j<5;j++){
      const z=p+(q-p)*j/5;
      quad(horizontal(l,k,z,z+.048,entry+.014),shade);
    }
  }
  for(const s of [-1,1]){
    const f=s===1?15.511:17.964;
    const k=s===1?22.491:20.203;
    const paving=horizontal(-4.916,4.917,...span(s,f,k),entry+.019);
    if(s<0)quad(paving,metal);
    else{
      // The eight downlights leave overlapping pools on the terracotta.
      // Shade the same face by day and leave the tactile strips raised.
      for(let j=0;j<48;j++)for(let i=0;i<128;i++){
        const u=-4.916+9.833*i/127,v=f+(k-f)*j/47;
        let glow=0;
        for(const x of canopyBays)for(const z of canopyRows)
          glow+=1/(1+((u-x)**2+(v-z)**2)*.274)**2;
        const t=.77+.23*(j/47)**2,light=glow*(1-(j/47)**7);
        setPixel(196+i,310+j,[162*t,99*t,66*t],[64*light,43*light,26*light]);
      }
      paint(paving,196,323,310,357);
    }
    for(const p of [1.29,2.786,4.264]){
      quad(horizontal(-p-.031,-p+.031,...span(s,f+.073,k-.068),entry+.024),shade);
      quad(horizontal(p-.031,p+.031,...span(s,f+.073,k-.068),entry+.024),shade);
    }
  }
  // Contrast strip and two fields of tactile studs at the front doors.
  for(const u of [-2.355,2.355]){
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){
      const a=u-.936+i*.314,d=15.876+j*.316;
      quad(horizontal(a,a+.288,d,d+.291,entry+.035),0xdab34b);
    }
  }
  const rise=(bed-entry)/(north-w);
  for(const u of [-4.948,-3.54,3.54,4.948]){
    const p=w+.011,z=north-.225;
    quad([[u-.098,entry+rise*(z-w)+.016,z],[u+.098,entry+rise*(z-w)+.016,z],
      [u+.098,entry+.015,p],[u-.098,entry+.015,p]],ivory);
  }
}

// The mapped bicycle parking strip on Namak-ro is 22.5 m long.
// The point tile used to supply three banks. Keep their centres,
// hoop spacing and nine parked bicycles when the library takes over.
function cycleParking(east){
  const point=(u,h,v)=>{
    const [a,d]=toLocal(east+u-x,306372.2+v-z,ry);
    return [a,entry+h,d];
  };
  const bay=i=>7.1*(i/9-.5);
  for(let i=0;i<10;i++){
    const u=bay(i);
    // Two folded strips meet at each bend of a steel hoop.
    const arch=(du,r)=>[
      point(u+du,-.042,-.36-r),point(u+du,.78+r,-.36-r),
      point(u+du,.78+r,.36+r),point(u+du,-.042,.36+r)
    ];
    for(const [a,d]of [[arch(0,.024),arch(0,-.024)],[arch(-.024,0),arch(.024,0)]]){
      for(let k=0;k<3;k++)quad([a[k],d[k],d[k+1],a[k+1]],zinc);
    }
  }
  // Positions, turns and offsets from the old rack layout (look 19).
  for(const [i,direction,shift,c]of [[1,1,-.033,ivory],[2,-1,.046,0x54875b],[4,1,-.023,0xbe4032]]){
    const at=(u,h,v)=>point(bay(i+.5)+direction*u,h,shift+direction*v);
    const rubber=0x282c2d;
    // The sidewall and the tread meet along the outer edge. The
    // crossed spokes pass on opposite sides of the wheel centre.
    for(const v of [-.52,.53]){
      const rim=(u,r,t)=>at(u,.33+r*cos(t),v+r*Math.sin(t));
      for(let j=0;j<12;j++){
        const a=PI*j/6,d=PI*(j+1)/6;
        quad([rim(0,.284,a),rim(0,.33,a),rim(0,.33,d),rim(0,.284,d)],rubber);
        quad([rim(-.021,.33,a),rim(.021,.33,a),rim(.021,.33,d),rim(-.021,.33,d)],rubber);
      }
      for(const k of [-1,1]){
        const u=.004*k;
        quad([at(u,.118,v+k*.204),at(u,.126,v+k*.212),
          at(u,.542,v-k*.204),at(u,.534,v-k*.212)],shade);
      }
    }
    const rear=[.33,-.52],hub=[.29,-.08],seat=[.782,-.224],head=[.827,.32];
    for(const [a,d,u]of [[rear,seat,-.014],[rear,hub,.014],[seat,head,.014],
      [hub,head,-.014],[hub,[.946,-.272],.012],[[.33,.53],[1.019,.24],-.012]]){
      rod(at(u,...a),at(u,...d),.023,c);
    }
    // Opposed cranks, two tread plates and the two crossed strips
    // of the kickstand. The stand rests on the level stone.
    for(const s of [-1,1]){
      const y=.29+s*.116,v=-.08+s*.116;
      rod(at(0,...hub),at(s*.081,y,v),.022,zinc);
      const edge=u=>[at(s*u,y+.014,v+.043),at(s*u,y+.014,v-.043)];
      quad(flip([...edge(.067),...edge(.178).reverse()],-s),ink);
    }
    const foot=u=>[at(-.016+u,.29,-.08),at(-.214+u,-.006,-.268)];
    quad([...foot(-.012),...foot(.012).reverse()],metal);
    quad([at(-.016,.29,-.096),at(-.214,-.006,-.284),
      at(-.214,-.006,-.252),at(-.016,.29,-.064)],metal);
    rod(at(-.265,1.019,.24),at(.265,1.019,.24),.021,ink);
    const saddle=(s,y)=>[at(s*.081,y,-.401),at(s*.043,y,-.146)];
    const [p,q]=saddle(-1,.97),[l,k]=saddle(1,.97);
    quad([p,q,k,l],bronze);
    const [p0,q0]=saddle(-1,.922),[l0,k0]=saddle(1,.922);
    for(const face of [[p0,q0,q,p],[q0,k0,k,q],[k0,l0,l,k],[l0,p0,p,l]])quad(face,bronze);
  }
  const bounds=[[-3.6,-.92],[3.6,-.92],[3.6,.92],[-3.6,.92]];
  viewColl.push(coll.length);
  coll.push({pts:outward(bounds.map(([u,v])=>toLocal(east+u-x,306372.2+v-z,ry))),h:entry+1.046});
}
for(const east of [-45553.9,-45546.4,-45538.9])cycleParking(east);

// The left planters bookend the racks. Leave space to walk past
// either end and behind the bicycles. The opposite wing retains
// two longer beds. Give each group of flowers the same pitch.
const beds=[[-36.747,4],[-10.303,1],[15.071,5],[33.639,5]];
for(const [i,[u,count]] of beds.entries()){
  const v=17.959,half=.479+(count-1)*.394;
  box(u-half,u+half,entry-.097,entry+.207,v-.21,v+.218,shade);
  quad(horizontal(u-half+.045,u+half-.045,v-.168,v+.172,entry+.214),bronze);
  block(u-half-.019,u+half+.019,v-.224,v+.236,entry+.698);
  for(let j=0;j<count;j++){
    const x=u+.004+(j-(count-1)/2)*.788;
    addBlob(b,{x,y:entry+.354+rand()*.102,z:v,rx:.57,ry:.337,rz:.227,
      sub:0,hex:j%2?0x728145:0x4b6b36,seed:582+5*i+j});
    addBlob(b,{x:x+.062,y:entry+.634+rand()*.09,z:v+.048,rx:.281,ry:.17,rz:.15,
      sub:0,hex:(j+i)%3===0?0xdf8168:0xc0494d,seed:481+5*i+j});
  }
  if(i===0||i===3){
    // Thin street saplings. The fork and crowns vary between the two ends.
    const lean=i===0?.152:-.107,h=i===0?3.571:3.249;
    rod([u,entry,v],[u+lean,h,v],.081,wood);
    for(let j=0;j<3;j++){
      const p=[u+lean+(j-1)*.673,h+(j===1?.711:.047),v+.04];
      rod([u,h-1.31+j*.151,v],p,.039,wood);
      addBlob(b,{x:p[0],y:p[1]+.331,z:p[2],rx:.796,ry:1.12,rz:.621,
        sub:0,hex:j===1?0x799b4e:0x588156,seed:2151+i*3+j});
    }
  }
}

await writeOffice({id,name,title:'Jeonnam Provincial Library',gu:'전남 무안군',
  x,z,ry,top,deck:entry,dem:2.6,groundOffset:[0,0,0],plan,coll,plat,viewColl,viewWalls,
  treeOffset:[0,1],treeRadius:19.861,far,excludeYards:true,preserveYardRows:true,
  walls:far.map(()=>0),radius:61,...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Raised gables, solar canopy, reading windows and timber screens generated by scripts/gen-jeonnam-provincial-library.mjs. OpenStreetMap contributors (ODbL), way 463672328. Roof section, panel layout, entry details and planting are estimates. See audit/regional-landmarks/jeonnam-provincial-library.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-28,1,18.838,'동쪽'],[28,1,18.818,'서쪽'],[0,15,16.171,'현관'],
  [-27,14,15.287,'동측 정원'],[27,14,15.287,'서측 정원'],
  [1,-14,16.871,'후문'],[-26,-14,17.696,'차양'],[26,-13,15.278,'서측']
]);
