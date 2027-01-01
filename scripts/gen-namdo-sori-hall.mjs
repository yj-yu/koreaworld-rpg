// Namdo Sori Hall, Muan. OpenStreetMap contributors (ODbL), way
// 488810191. The western portico, flared eaves and stage house are
// estimated from the exterior and published room plans.
import {addBox,addStrut,addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {outward,rect,ellipse,farBox,letters,lathe} from './lib/modern-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';

const id='namdo-sori-hall',name='남도소리울림터';
const x=-45448,z=306392,ry=-1.581796,top=26.526,entry=1.183,skirt=-3.378;
const skin=civicGlass({seed:488810191,base:[48,77,91],occupancy:.356,rough:.29,metal:.18});
const {b,paint,glass,entrance,lit}=skin;
// The door reflections once wrote across the masonry swatch. Both
// door panels and all custom surfaces share this allocation check.
// Keep the top row of lamps and the bottom nine window rows intact.
const occupied=new Uint8Array(512*512);
function setPixel(u,v,rgb,light){
  const k=v*512+u;
  if(u<0||u>=512||v<32||v>=512-9*12||occupied[k])
    throw Error('Overlapping Namdo Sori Hall texture at '+[u,v]);
  occupied[k]=1;
  skin.setPixel(u,v,rgb,light);
}
const {grade,plane,plat,project}=civicGrade(b,ry);
const {cos,sin,abs,PI,max,min,floor,round}=Math;
const rand=mulberry32(488810191);
const clay=0x733e30,wood=0x995b40,cedar=0xa3664a,dark=0x502e2a,plum=0x482824;
const bone=0xe8dfcb,ivory=0xf6ead6,mortar=0xc8bdaa,sand=0xd4d0c7;
const steel=0x4c5157,metal=0x7d8382,silver=0xa4a59f,ink=0x2d3033;
const tile=0x574847,edge=0x856659,ash=0x98928e,stone=0xb8b3a8,pave=0xc8c2b7;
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
// Turn the site boundary in front of the small, separate building at
// the northeast corner. Keep the gap between the two walls unpaved.
const plan=project([[-24.352,-27.886],[-15.569,-27.886],[-15.569,-36.548],
  [18.313,-36.548],[18.313,-16.895],[24.192,-16.895],[24.192,54.802],[-24.352,54.802]]);
const black=[0,0,0];

// Repeat the rolled ribs in the direction of fall on both the long
// and short pitches. The small transverse joints alternate by column.
for(let j=0;j<168;j++)for(let i=0;i<216;i++){
  const ridge=.5+.5*cos((i+.5)*PI/6);
  const seam=(j+floor(i/12)%2*7)%14===0;
  const p=65+ridge**3*53+rand()*5-(seam?19:0);
  setPixel(4+i,36+j,[p+16,p+2,p-2],black);
}
// Staggered horizontal courses, a row of round openings and a
// scalloped return above the tiles. Both gables use the same panel.
for(let j=0;j<112;j++)for(let i=0;i<256;i++){
  const x=i-128,k=round(x/15),y=j-56;
  const hole=abs(k)<=2&&((x-15*k)/3)**2+(y/5)**2<1;
  const slot=j%3===1&&(i+4*(floor(j/3)%2))%8!==0;
  const arch=((i%8-4)/4)**2+((j-92)/6)**2;
  const t=hole?117:j>=86&&j<95?(arch>.53&&arch<1?121:225):slot?104:j%3===0?222:195;
  const r=hole?164:slot?66:22;
  setPixel(234+i,36+j,[t+3,t+1,t-4],[r,round(r*.81),round(r*.54)]);
}
// Square stone cladding. Set the joints back from the rim.
for(let j=0;j<132;j++)for(let i=0;i<160;i++){
  const t=186+rand()*6-((i%16===0||j%12===0)?27:0);
  setPixel(235+i,159+j,[t,t-2,t-6],black);
}
function stonework(Q,width,h){
  const n=min(10,max(1,round(width/1.69))),m=min(11,max(1,round(h/1.09)));
  paint(Q,235,234+n*16,159,158+m*12);
}

// Keep the letter wall and its four downlights together. Each pool of
// light broadens towards the bottom of the letters. Leave a gutter
// below the cladding swatch for the two entrance panels.
for(let j=0;j<132;j++)for(let i=0;i<216;i++){
  const joint=i%12===0||j%12===0;
  const t=188+rand()*5-(joint?27:0);
  const dx=abs((i+.5)%54-27)/54,y=(j-4)/64;
  const spread=.191+1.67*y;
  const cone=y<0?0:max(0,1-y)**1.37*max(0,1-(dx/spread)**2);
  const wash=cone+.224*max(0,1-abs(y-.467)/.374);
  const glow=(joint?.81:1)*119*wash;
  setPixel(4+i,229+j,[t+1,t-1,t-5],[glow,glow*.814,glow*.563]);
}

// The fly tower is taller than the tiled roof. Only the middle
// loading bay runs to the back of the mapped spur.
const width=16.196,frontZ=26.474,rear=-27.139,sill=6.112,beam=11.006;
const wallTop=13.589,base=1.403;
box(-width,width,skirt,wallTop,rear,frontZ,mortar);
mass(-width,width,rear,frontZ,skirt,wallTop,'#bab5a8');
mass(-18.927,18.927,-27.129,29.728,wallTop,14.157,'#634e41');
mass(-10.246,10.246,-18.3,20.68,14.157,18.312,'#765e4e');
mass(-.648,.648,-16.114,20.827,18.312,20.761,'#654d43');
block(-16.467,16.491,-27.317,26.759,wallTop);
{
  const a=-10.706,d=10.751,l=-27.208,w=-14.957,h=top-.317;
  box(a,d,12.742,h,l,w,stone);
  box(a+.118,d-.128,h-.011,h+.097,l+.123,w-.123,metal);
  mass(a,d,l,w,wallTop,top,'#b7b5b2');
  block(a,d,l,w,top,wallTop);
  for(const u of [a,d])box(u-.084,u+.084,h-.116,top,l-.038,w+.042,silver);
  for(const v of [l,w])box(a+.081,d-.084,h-.129,top-.018,v-.116,v+.116,sand);
  for(const [u,r] of [[a,-.103],[-.103,d]]){
    stonework(vertical(u,r,19.634,h,w+.009),r-u,h-19.634);
    stonework(vertical(u,r,13.494,h,l-.018).reverse(),r-u,h-13.494);
  }
  for(const s of [-1,1]){
    const u=s>0?d:a;
    stonework(flip(side(l,w,14.305,h,u+s*.016),s),w-l,h-14.305);
    for(const v of [l+.171,w-.169]){
      box(u-.061,u+.062,13.619,h-.051,v-.131,v+.132,sand);
    }
    // A narrow service window continues around the stage corner.
    const left=max(l+.617,-25.877);
    glass(flip(side(left,left+7.828,15.166,16.639,u+s*.021),s),7,1,13,2);
    box(u-.071,u+.068,15.098,15.208,left-.075,left+7.921,metal);
    for(let i=0;i<4;i++){
      const t=l+1.651+2.327*i;
      quad(flip(side(t,t+.874,22.916,23.681,u+s*.026),s),steel);
      for(let j=0;j<4;j++){
        const y=23.037+j*.149;
        quad(flip(side(t+.044,t+.829,y,y+.047,u+s*.044),s),ash);
      }
    }
  }
  // Drainage channels and grouped mechanical cabinets behind the lip.
  for(const v of [-17.071,-24.982]){
    box(-9.987,10.162,h+.081,h+.129,v-.113,v+.111,steel);
  }
  for(let j=0;j<6;j++){
    const u=-7.925+j*3.143;
    box(u-.87,u+.87,h+.062,h+.205,-21.086,-19.291,sand);
    quad(horizontal(u-.52,u+.51,-20.716,-19.616,h+.22),metal);
  }

  const z=-35.781;
  box(-7.187,7.068,skirt,10.714,z,-26.871,stone);
  block(-7.219,7.134,z-.135,-26.982,10.88);
  mass(-7.19,7.054,z,rear,skirt,10.869,'#aaa69e');
  box(-7.241,7.119,10.621,10.853,z-.068,-27.154,sand);
  stonework(front(-1,-7.187,7.068,0,10.627,-z+.016),14.255,10.62);
  for(const s of [-1,1]){
    const u=s>0?7.068:7.187;
    stonework(end(s,z,-27.139,.031,10.63,u+.018),8.642,10.6);
    glass(end(s,-34.012,-29.387,7.803,9.563,u+.035),5,1,s>0?1:18,7);
    for(const v of [z+.264,-27.446]){
      wing(s,v-.081,v+.084,skirt,10.727,u-.059,u+.087,silver);
    }
    const [a,d]=span(s,7.251,16.124);
    stonework(front(-1,a,d,-.122,11.929,-rear+.042),d-a,12);
    glass(front(-1,a+1.226,d-1.278,5.807,8.829,-rear+.066),5,1,24,6);
    band(-1,a+.112,d-.114,9.624,9.838,-rear-.103,-rear+.139,steel);
    lit(front(-1,a+1.879,a+2.718,3.305,3.422,-rear+.133),'warm');
    const door=s*5.246;
    lit(front(-1,door-.683,door+.69,.112,2.612,-z+.069),'shade');
    band(-1,door-.749,door+.76,2.58,2.792,-z-.18,-z+.114,metal);
  }
  band(-1,-3.324,3.316,-.182,5.294,-z-.129,-z+.119,metal);
  for(let j=0;j<21;j++){
    const y=.173+j*.227;
    quad(front(-1,-3.139,3.131,y,y+.194,-z+.139),silver);
  }
  for(const u of [-3.613,3.607])lit(front(-1,u-.156,u+.157,4.52,4.718,-z+.037),'warm');
}

// The public lobby faces west. Each timber bay carries a low glazed
// wall, a taller reading of the same rhythm upstairs, then an open
// rail in front of a shaded clerestory.
const frontPost=26.963,bay=4.066,arcade=16.302;
for(let i=-4;i<4;i++){
  const a=i*bay+.13,d=a+bay-.26,m=(a+d)/2;
  if(i!==-1&&i!==0){
    glass(vertical(a,d,entry+.13,sill-.168,frontZ+.088),4,1,(i+4)*4,5);
    box(a,d,.066,base,frontZ-.096,frontZ+.137,stone);
    box(a,d,entry+2.74,entry+2.835,frontZ+.036,frontZ+.174,steel);
    for(const u of [m-.991,m+.991]){
      box(u-.036,u+.036,base-.047,sill-.118,frontZ+.047,frontZ+.207,steel);
    }
  }
  glass(vertical(a,d,sill+.31,beam-.254,frontZ+.103),4,1,(i+4)*4+17,4);
  for(const h of [sill+1.082,beam-1.064])
    box(a,d,h,h+.083,frontZ+.087,frontZ+.176,steel);
  quad(vertical(a,d,beam+.241,13.54,frontZ+.137),i%2?bone:dark);
  if(i%2===0){
    glass(vertical(m-1.044,m+1.043,beam+.289,13.451,frontZ+.168),3,1,31+i*4,1);
  }
  for(const u of [m-1.217,m,m+1.217]){
    box(u-.03,u+.032,beam+.223,beam+1.171,27.022,27.106,silver);
  }
  for(const y of [beam+.559,beam+.832,beam+1.172])
    box(a-.167,d+.17,y,y+.049,27.033,27.128,metal);
}
for(let i=-4;i<=4;i++){
  const u=i*bay;
  lathe(b,u,frontPost,[[.439,entry-.146],[.417,entry+.129],[.279,entry+.734],
    [.24,entry+.743],[.219,13.573]], [ash,sand,steel,i%2?wood:cedar],{sides:10});
  box(u-.374,u+.374,sill-.437,sill-.284,26.624,27.308,clay);
  box(u-.317,u+.317,12.805,13.137,26.387,27.513,wood);
  viewColl.push(coll.length);
  coll.push({pts:outward(ellipse(u,frontPost,.352,.352,12)),h:13.562});
}
for(const [y,k,c] of [[sill-.263,.468,wood],[sill+.205,.135,clay],
  [beam-.221,.487,cedar],[12.831,.267,clay],[13.19,.276,wood]]){
  box(-16.557,16.558,y,y+k,26.343,27.177,c);
}
{
  const z=26.613;
  for(const s of [-1,1]){
    const [a,d]=span(s,.618,3.445);
    const leaf=entrance({left:s>0?370:236,top:305,leaves:2,slot:s>0?1:2,glow:1.073,sample:setPixel});
    const m=(a+d)/2;
    for(const [j,l,u] of [[0,a,m],[1,m,d]]){
      leaf(vertical(l,u,entry+.037,entry+2.579,z),j);
      const t=j?l+.179:u-.184;
      box(t-.039,t+.038,entry+.791,entry+1.712,z+.04,z+.156,metal);
      for(const y of [entry+.858,entry+1.611])
        box(t-.033,t+.031,y,y+.056,z-.026,z+.134,silver);
      for(const y of [entry+.121,entry+1.069])
        quad(vertical(l+.043,u-.058,y,y+.123,z+.014),silver);
      for(let n=0;n<6;n++){
        const x=l+.149+n*.203;
        quad(vertical(x,x+.09,entry+1.081,entry+1.179,z+.024),bone);
      }
    }
    for(const t of [a,m,d])box(t-.052,t+.051,entry-.037,entry+2.677,z-.067,z+.096,steel);
    box(a-.068,d+.07,entry-.053,entry+.043,z-.076,z+.182,steel);
    box(a-.064,d+.065,entry+2.566,entry+2.701,z-.063,z+.131,metal);
    lit(vertical(a,d,entry+2.693,sill-.192,z+.015),'lobby');
    for(const [q,r] of [[.267,.613],[3.461,3.932]]){
      lit(vertical(...span(s,q,r),entry+.033,sill-.203,z-.051),'shade');
    }
    box(a-.074,d+.058,sill-1.014,sill-.916,z-.113,z+.116,steel);
  }
  box(-3.682,3.671,entry+2.783,entry+2.934,26.353,26.93,clay);
  // The fascia projects beyond the mullions. Follow it with the
  // camera only, so there is no extra push at the door threshold.
  viewWalls.push([-3.739,3.736,26.332,27.019,entry+2.659,entry+3.027]);
  lit(horizontal(-2.978,2.981,26.722,26.824,entry+2.772).reverse(),'warm');
}

// The foyer glass turns both corners for three bays. On the south
// a pale stone wall at the auditorium interrupts the timber grid.
// At the opposite loading end there is just a pair of punched windows.
for(const s of [-1,1]){
  const pitch=(frontPost+26.889)/13;
  const cut=frontPost-3*pitch;
  for(let i=1;i<=13;i++){
    const v=frontPost-i*pitch,w=v+pitch;
    const u=arcade*s;
    if(i<=3){
      const l=v+.169,r=w-.172;
      for(const [j,y,h] of [[0,base,sill-.156],[1,sill+.117,beam-.239]]){
        glass(end(s,l,r,y,h,width+.049),4,1,9+7*i+j*4+(s+1),i+j);
        wing(s,l,r,y+1.083,y+1.157,width+.021,width+.149,steel);
      }
      wing(s,l,r,.119,base,width-.094,width+.196,stone);
      lathe(b,u,v,[[.412,entry-.128],[.258,entry+.741],[.216,13.384]],[sand,cedar],{sides:9});
      wing(s,v-.296,v+.298,sill-.477,sill-.219,width-.107,width+.398,clay);
    }else{
      const service=(i===10||i===9);
      if(service){
        glass(end(s,v+.587,w-.598,.346,5.692,width+.095),3,1,i*3,8);
        for(const j of [0,1])wing(s,v+.578,w-.586,2.964+j*.228,3.069+j*.228,width-.038,width+.181,steel);
      }else{
        stonework(end(s,v,w,-.193,sill,width+.031),pitch,sill);
      }
      quad(end(s,v,w,sill-.007,beam,width+.029),bone);
      if(i===8||i===9){
        glass(end(s,v+.656,v+2.041,6.672,8.975,width+.047),1,1,s>0?11:18,7);
        wing(s,v+.598,v+2.108,6.551,6.702,width-.033,width+.176,ash);
      }
      wing(s,v-.137,v+.129,service?-.048:sill-.194,13.361,width-.052,width+.226,i%2?wood:clay);
    }
    // Small high vents just below the bracket line.
    quad(end(s,v+.122,w-.117,beam+.026,13.44,width+.053),i%2===0?mortar:dark);
    if(i%2===0)glass(end(s,v+1.238,w-1.242,beam+.211,13.194,width+.082),2,1,16+i,1);
    wing(s,v-.212,v+.227,12.815,13.102,width-.152,width+.783,wood);
  }
  for(const [y,t,col] of [[sill-.252,.271,wood],[sill+.019,.159,clay],
    [beam-.244,.475,clay],[13.042,.337,wood]]){
    wing(s,-27.173,27.198,y,y+t,width-.093,width+.29,col);
  }
  if(s>0){
    const v=cut-6*pitch,w=cut,h=10.841;
    wing(s,v,w,skirt,h,width-.219,16.773,stone);
    block(width-.119,16.862,v-.074,w+.076,h);
    paint(side(v,w,-.219,h,16.789),4,219,229,360);
    wing(s,v-.075,w+.081,h-.085,h+.141,16.131,16.894,sand);
    letters(b,name,{x:16.802,y:7.694,z:(v+w)/2,h:1.394,hex:ink,dir:[0,-1],
      weight:.104,track:.229,depth:.097});
    for(let i=0;i<4;i++){
      const p=v+(i+.5)*(w-v)/4;
      box(16.721,17.063,10.411,10.552,p-.434,p+.437,steel);
      lit(horizontal(16.881,17.039,p-.328,p+.333,10.407).reverse(),'warm');
    }
  }else{
    const a=-12.531,d=10.927;
    wing(s,a,d,skirt,9.814,16.036,16.623,stone);
    for(let j=0;j<4;j++){
      const v=a+(d-a)*j/4,w=a+(d-a)*(j+1)/4;
      stonework(end(s,v,w,.012,9.706,16.645),w-v,9.71);
      glass(end(s,v+.711,w-.701,6.864,8.762,16.683),4,1,8+j*4,3);
    }
    wing(s,a-.085,d+.073,9.674,9.931,16.111,16.741,sand);
    block(-16.738,-16.088,a-.036,d+.024,9.941);
  }
}

// Clipped gables. The main ridge ends over the patterned infill,
// then a third pitch covers the arcade. The outer edges of the two
// long slopes widen at exactly the same rate as that front apron.
function tiledRoof({r,g,ridge,eave,start,tip,lip,small=false}){
  const depth=small?.144:.262;
  const rise=small?.388:.907;
  const half=small?3:5,n=half*2,m=small?4:12;
  const spread=i=>i<=half?i*g/half:g+(r-g)*(i-half)/half;
  const forward=u=>tip+(lip-tip)*max(0,(u-g)/(r-g));
  const height=u=>eave+(ridge-eave)*(1-u/r)**1.668;
  const sill=height(g)-depth-.028,across=small?33:11.25,down=small?56:20;
  function up(u,v){
    const approach=max(0,(v-tip+.44*(lip-tip))/(1.44*(lip-tip)));
    const back=small?0:max(0,1-(v-start)/7.946);
    return rise*((u/r)**2.6*approach**2+.69*(u/r)**3*back**2);
  }
  const pitch=(s,u,v)=>[s*u,height(u)+up(u,v),v];
  const brow=(s,i,k)=>{
    const u=spread(i),x=u*k,v=forward(u);
    return [s*x,height(u)+up(x,v),v];
  };
  const lower=([x,y,z],k=depth)=>[x,y-k,z];
  const strip=(a,b,c)=>{
    quad([lower(a),lower(b),b,a],c);
  };
  const rib=(a,b,c=tile)=>{
    rod(lower(a,-.018),lower(b,-.018),small?.066:.119,c);
  };
  function course(Q,i,j,rows,cols){
    const [p,q,l,t]=Q;
    // Each painted strip spans a whole number of ribs. Carry the
    // height through the joints so the ridges meet at every change
    // of pitch. The timber soffit follows the same four corners.
    const a=36+floor(168*i/rows),d=35+floor(168*(i+1)/rows);
    const phase=(j*cols)%18;
    const x=phase+cols>18?4:4+12*phase;
    paint(Q,x,x+12*cols-1,a,d);
    quad([t,l,q,p].map(v=>lower(v)),j%2?wood:clay);
  }
  // Rounded ends hang from the verge, with a dark return from each
  // lip to the timber. Follow the local pitch at every course.
  function verge(p,q,s){
    const count=small?3:5;
    const at=(t,h,d)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t+h,tip+d];
    for(let j=0;j<count;j++){
      const peak=at((j+.5)/count,.018,small?.059:.102);
      const rim=(k,z)=>at((j+k/4)/count,-.025-(small?.092:.147)*sin(k*PI/4),z);
      const reach=small?.092:.147;
      for(let k=0;k<4;k++){
        const a=rim(k,reach),d=rim(k+1,reach);
        b.pushTri(0,...flip([a,d,peak],s),k===0||k===3?ash:stone);
        quad(flip([a,rim(k,-.022),rim(k+1,-.022),d],s),tile);
      }
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<n;i++){
      const a=spread(i),d=spread(i+1);
      const v0=!small&&i<half?-15.162:start;
      const at=(u,j)=>pitch(s,u,v0+(forward(u)-v0)*j/m);
      for(let j=0;j<m;j++){
        const p=at(d,j+1),q=at(d,j),l=at(a,j),t=at(a,j+1);
        course(s===1?[p,q,l,t]:[q,p,t,l],i,j,n,small?6:(i<half?9:12));
        if(i===n-1){
          strip(...flip([p,q],s),edge);
          rod(lower(p,depth+.051),lower(q,depth+.051),small?.071:.124,clay);
          if(j>0||!small){
            const count=small?5:7;
            for(let k=0;k<count;k++){
              const z=p[2]+(q[2]-p[2])*(k+.5)/count;
              const outer=pitch(s,r,z),inner=pitch(s,r*.861,z);
              rod(lower(inner,depth+.036),lower(outer,depth+.097),small?.053:.087,wood);
            }
          }
        }
      }
      const p=at(a,m),q=at(d,m);
      if(i<half){
        // A deep bargeboard and a narrow white bead trace the gable.
        strip(...flip([p,q],s),dark);
        verge(p,q,s);
        rod(lower(p,depth),lower(q,depth),small?.087:.161,wood);
        const bead=([u,h,v])=>[u,h-depth-(small?.148:.213),v+.016];
        rod(bead(p),bead(q),small?.038:.064,bone);
        const left=[p[0],sill,tip-.077],right=[q[0],sill,tip-.077];
        const t=[p[0],p[1]-depth,tip-.077],l=[q[0],q[1]-depth,tip-.077];
        // Project from the sill so a rising strip never shears a
        // course and the circular trim stays over each opening.
        const panel=s>0?[left,right,l,t]:[right,left,t,l];
        if(!b.pushQuad(1,...panel,0xffffff))throw Error('Gable panel');
        for(const [x,y] of panel){
          skin.uv.push((362.5+x*across)/512,(140.5-(y-sill)*down)/512);
        }
        rib(p,q,edge);
      }else{
        const cols=small?4:8;
        for(let j=0;j<cols;j++){
          const k=j/cols,h=(j+1)/cols;
          const p=brow(s,i+1,k),q=brow(s,i+1,h),t=brow(s,i,k),l=brow(s,i,h);
          course(s>0?[p,q,l,t]:[q,p,t,l],i-half,j,half,small?7:8);
          if(i===n-1){
            strip(...flip([p,q],s),edge);
            rod(lower(p,depth+.017),lower(q,depth+.017),small?.074:.136,clay);
            for(let a=0;a<4;a++){
              const k=(j+(a+.5)/4)/cols;
              rod(lower(brow(s,i-1,k),depth+.013),lower(brow(s,n,k),depth+.083),small?.053:.084,wood);
            }
          }
        }
        rib(p,q,edge);
      }
      // Close the return below the outer roof behind the fly tower.
      if(!small&&i>=half){
        const p=at(a,0),q=at(d,0);
        strip(...flip([q,p],s),tile);
        const low=12.938;
        quad(flip([[p[0],low,start+.231],[q[0],low,start+.231],
          [q[0],q[1]-depth,start+.231],[p[0],p[1]-depth,start+.231]],-s),wood);
        rib(p,q,edge);
      }
    }
  }
  // Recess the light inside a short raised collar. On the smaller
  // porch both the spacing and the relief shrink with the swatch.
  const sides=small?8:12;
  for(let j=-2;j<=2;j++){
    const x=j*15/across,y=sill+48/down,z=tip-.077;
    const ring=(k,a,h)=>[x+a*cos(2*PI*k/sides)/across,y+a*sin(2*PI*k/sides)/across,z+h];
    const outer=k=>ring(k,2.48,-.006),back=k=>ring(k,1.37,-.004);
    const lipEdge=k=>ring(k,1.37,small?.023:.052);
    for(let k=0;k<sides;k++){
      quad([outer(k),outer(k+1),lipEdge(k+1),lipEdge(k)],ash);
      quad([lipEdge(k),lipEdge(k+1),back(k+1),back(k)],dark);
    }
  }
  // Rounded tile caps catch the light along the lower edge. Bring
  // the small caps out from the red fascia to show the dark sockets.
  const count=small?34:76,cap=small?.128:.145;
  for(let i=0;i<=count;i++){
    const x=(2*i/count-1)*(r-cap);
    const h=height(r)+up(abs(x),lip)-depth*.23;
    const ring=(k,m,v)=>[x+m*cos(k*PI/4),h+m*sin(k*PI/4),lip+v];
    for(let k=0;k<8;k++){
      const A=ring(k,cap,.074),B=ring(k+1,cap,.074);
      quad([ring(k,cap,-.139),ring(k+1,cap,-.139),B,A],tile);
      const C=ring(k+1,cap*.744,.091),D=ring(k,cap*.744,.091);
      quad([A,B,C,D],k%2?stone:ash);
      b.pushTri(0,[x,h,lip+.062],D,C,k%2?0x594d47:0x635852);
    }
  }
  // Close the bottom of the gable. From the top stair the patterned
  // panels stay above the roof, with a timber return below the tiles.
  if(small){
    box(-4.741,4.739,5.414,5.724,34.331,34.939,clay);
    box(-4.356,4.353,5.705,5.881,34.336,34.883,wood);
    box(-3.751,3.754,5.876,6.14,34.329,34.766,dark);
    box(-3.547,3.548,6.128,6.304,34.319,34.629,wood);
    for(let i=-9;i<=9;i++){
      const u=i*.435;
      box(u-.082,u+.081,5.502,5.783,34.785,35.013,wood);
    }
  }else{
    box(-10.873,10.857,13.52,15.169,20.937,21.431,clay);
  }
  const t=small?.108:.189,z=small?start:-15.092;
  box(-t,t,ridge-.114,ridge+t,z,tip+.21,tile);
  box(-t*1.56,t*1.56,ridge-.166,ridge+.028,z+.018,tip+.289,edge);
  lathe(b,0,tip-.099,[[t*1.13,ridge],[t,ridge+t],[t*.47,ridge+2.58*t],
    [t*.037,ridge+3.51*t]],small?edge:0x557f75,{sides:8});
}
tiledRoof({r:18.879,g:10.647,ridge:20.391,eave:13.844,start:-27.681,tip:21.581,lip:29.879});
tiledRoof({r:7.184,g:3.467,ridge:8.153,eave:5.516,start:26.432,tip:34.473,lip:36.851,small:true});

// The entrance is a complete smaller roof with a narrower gable,
// its own round columns and a pair of transverse timber ties.
// The middle posts divide the two routes to the doors. The other
// four line up with the first full structural bay on either side.
const postRows=[30.685,34.343],porchLights=[];
{
  for(const [i,z] of postRows.entries()){
    for(const u of [-bay,0,bay]){
      lathe(b,u,z,[[.439,entry-.071],[.418,entry+.302],[.393,entry+.548],
        [.292,entry+.597],[.266,4.775],[.351,4.873]], [stone,sand,ash,i%2?cedar:wood,clay],{sides:12});
      // Keep the foot of the pillar broad at shin level. Above the
      // stone the camera can follow the narrower timber cylinder.
      viewColl.push(coll.length,coll.length+1);
      coll.push({pts:outward(ellipse(u,z,.421,.421,16)),h:entry+.566},
        {pts:outward(ellipse(u,z,.289,.289,16)),low:entry+.563,h:4.891});
      for(const [h,q,l] of [[4.756,.438,.109],[4.865,.572,.115],[4.98,.664,.147]]){
        box(u-q,u+q,h,h+l,z-.402,z+.405,h<4.79?dark:wood);
      }
      box(u-.233,u+.235,5.074,5.279,z-.861,z+.885,clay);
    }
    box(-5.079,5.079,4.878,5.148,z-.164,z+.164,clay);
    box(-5.188,5.188,5.14,5.236,z-.214,z+.223,wood);
    for(const u of [-2.049,2.049]){
      porchLights.push([u,z-.291]);
      box(u-.368,u+.369,4.793,4.964,z-.456,z-.12,dark);
      lit(horizontal(u-.311,u+.311,z-.418,z-.164,4.784).reverse(),'warm');
    }
  }
  for(const u of [-bay,0,bay]){
    box(u-.204,u+.211,4.937,5.262,26.606,35.133,clay);
    box(u-.133,u+.139,5.173,5.411,26.571,35.194,wood);
  }
  // A shallow inset behind the beams and narrow lit strips above
  // the glass keep the recess legible from the steps at night.
  box(-4.903,4.907,5.249,5.542,26.591,34.843,dark);
  for(const v of [28.724,32.583]){
    for(const u of [-2.087,2.087]){
      porchLights.push([u,v]);
      quad(horizontal(u-1.562,u+1.561,v-1.567,v+1.569,5.236).reverse(),clay);
      lit(horizontal(u-.318,u+.317,v-.318,v+.319,5.215).reverse(),'warm');
    }
  }
  block(-5.093,5.093,26.522,35.173,5.577,4.763);
  block(-7.171,7.171,26.526,36.838,5.89,5.076);
  viewWalls.push([-5.196,5.196,26.517,35.482,4.669,5.762],
    [-7.241,7.241,26.504,36.968,4.987,5.912]);
  mass(-6.945,6.945,26.539,36.856,4.892,5.831,'#744939');
  mass(-2.863,2.863,26.268,34.478,5.83,7.413,'#73574a');
}

// Seven stone treads and a pair of longer step-free approaches.
// The sloped walking plane runs through the middle of each tread.
// Outer paving falls below ground before the corner of the next lot.
const left=-18.351,right=18.196,endLeft=-23.711,endRight=23.593;
const upstage=-14.871,level=2.614,landing=42.788,foot=46.433;
const low=.037,lip=-.233,finish=54.384,stair=8.516;
const stepLamps=Array.from({length:4},(_,i)=>landing+.687+i*1.251);
// The roof is open along three sides. The timber shades the inner
// paving during the day. At night each fitting lights the bay below it.
{
  const start=26.495;
  plane(rect(left,right,level,landing),entry);
  quad(horizontal(left,right,level,start,entry),pave);
  quad(horizontal(left,-stair,start,landing,entry),pave);
  quad(horizontal(stair,right,start,landing,entry),pave);
  for(let j=0;j<132;j++)for(let i=0;i<96;i++){
    const u=stair*(i/95*2-1),v=start+(landing-start)*j/131;
    const shade=min(1,max(0,(5.96-abs(u))/2.1))*min(1,max(0,(36.817-v)/3.33));
    const tone=1-.225*shade;
    let light=0;
    for(const [x,z] of porchLights)
      light+=1/(1+((u-x)**2+(v-z)**2)*.346)**2;
    const glow=light*min(1,(stair-abs(u))/2,(landing-v)/3.7);
    setPixel(408+i,159+j,[200*tone,194*tone,183*tone],[70*glow,51*glow,30*glow]);
  }
  paint(horizontal(-stair,stair,start,landing,entry),408,503,159,290);
  grade(left,right,upstage,level,[lip,lip,entry,entry],stone);
  for(const [a,d] of [[endLeft,left],[right,endRight]]){
    const [A,D]=a<0?[lip,entry]:[entry,lip];
    grade(a,d,upstage,level,[lip,lip,D,A],stone);
    grade(a,d,level,landing,[A,D,D,A],stone);
    grade(a,d,landing,finish,[A,D,lip,lip],stone);
  }
  grade(left,-stair,landing,finish,[entry,entry,lip,lip],sand);
  grade(stair,right,landing,finish,[entry,entry,lip,lip],sand);
  grade(-stair,stair,foot,finish,[low,low,lip,lip],pave);
  const run=(foot-landing)/7,rise=(entry-low)/7;
  plane(rect(-stair,stair,landing-.003,foot+.003),entry+landing*rise/run,0,-rise/run);
  for(let i=0;i<7;i++){
    const v=landing+i*run,w=v+run,h=entry-rise*(i+.5);
    const t=i===6?low:h-rise;
    // Unfold each tread and riser across seven rows of the atlas.
    // The recessed lamps on the two sides leave the centre in shadow.
    const row=346+i*7;
    for(let k=0;k<7;k++)for(let j=0;j<248;j++){
      const u=abs(stair*(j/247*2-1)),z=v+min(1,k/4)*run;
      let glow=0;
      for(const lamp of stepLamps)
        glow+=1/(1+((stair-u)/1.396)**2+((z-lamp)/.898)**2)**2;
      const l=glow*(k<5?144:86);
      const rgb=k>=5?[152,146,142]:i%2?[184,179,168]:[200,194,183];
      setPixel(238+j,row+k,rgb,[l,l*.736,l*.449]);
    }
    paint(horizontal(-stair,stair,v,w,h),238,485,row,row+4);
    quad(horizontal(-stair+.03,stair-.03,w-.079,w-.021,h+.014),bone);
    paint(vertical(-stair,stair,t,h,w),238,485,row+5,row+6);
    for(const s of [-1,1])quad(end(s,v,w,-.191,h,stair),stone);
    if(i===0)quad(vertical(-stair,stair,h,entry,v),ash);
    for(let j=-6;j<=6;j++){
      const x=1.266*j+.47*(i%2);
      quad(horizontal(x-.018,x+.018,v+.012,w-.089,h+.009),ash);
    }
  }
  for(const u of [-5.742,-2.781,0,2.791,5.741]){
    quad(horizontal(u-.016,u+.017,27.397,landing,entry+.008),ash);
  }
  for(let j=0;j<20;j++){
    const v=27.52+.791*j;
    quad(horizontal(-7.342,7.338,v,v+.032,entry+.012),ash);
  }
  for(const s of [-1,1]){
    const [a,d]=span(s,.793,3.28);
    quad(horizontal(a,d,26.859,28.141,entry+.017),steel);
    for(let i=0;i<8;i++)for(let j=0;j<2;j++){
      const u=(a+d)/2-1.26+i*.317,v=28.262+j*.319;
      quad(horizontal(u,u+.294,v,v+.296,entry+.031),0xdba454);
    }
    for(const y of [8.193,14.076]){
      const t=y*s;
      quad(horizontal(t-.031,t+.031,27.419,42.674,entry+.014),ivory);
    }
  }
}

// Raised beds retain the difference in grade beside the stair.
// Keep the return rails outside the walking lane of each ramp.
for(const s of [-1,1]){
  const p=42.431,q=52.561,a=8.421,d=12.603;
  const y=entry+.311,h=.612;
  const [x0,x1]=span(s,a,d);
  quad(vertical(x0,x1,-.178,h,q),stone);
  quad(vertical(x0,x1,entry-.027,y,p).reverse(),stone);
  for(const u of [a,d]){
    const x=s*u;
    quad(flip([[x,-.163,q],[x,-.163,p],[x,y,p],[x,h,q]],u===a?-s:s),stone);
    rod([x,y,p],[x,h,q],.104,bone);
  }
  quad([[x0,h,q],[x1,h,q],[x1,y,p],[x0,y,p]],0x76904c);
  block(x0-.059,x1+.059,p-.082,q+.126,y+.13);
  for(const [z,t] of [[p,y],[q,h]])box(x0-.079,x1+.081,t-.092,t+.077,z-.091,z+.089,sand);
  for(let i=0;i<8;i++){
    const v=p+.673+i*1.253,u=s*(a+.526+rand()*.175);
    addBlob(b,{x:u,y:y+(h-y)*(v-p)/(q-p)+.127,z:v,rx:.492,ry:.331,rz:.644,
      sub:0,hex:i%2?0x6a8e49:0x558349,seed:1801+i});
  }
  for(let i=0;i<2;i++){
    const v=p+(i===0?2.135:7.794),u=s*(10.562+rand()*.294);
    const top=y+(h-y)*(v-p)/(q-p)+3.224+rand()*.564;
    rod([u,top-3.915,v],[u,top-.269,v],.127,clay);
    for(let j=0;j<5;j++){
      const k=j*PI*.5;
      const q=[u+cos(k)*(j===4?.073:1.043),top+(j===4?.737:rand()*.472),v+sin(k)*.97];
      rod([u,top-1.794+j*.109,v],q,.057,wood);
      addBlob(b,{x:q[0],y:q[1]+.41,z:q[2],rx:1.536,ry:.967,rz:1.437,sub:1,
        hex:[0x82a947,0x729840,0x508247,0x5c9048,0x8baa54][j],seed:840+i*11+j});
    }
    viewWalls.push([u-1.196,u+1.194,v-1.176,v+1.179,top-.404,top+1.731]);
  }
  // Recessed step lamps on the inward faces of both planting beds.
  for(const [i,v] of stepLamps.entries()){
    const t=i===3?.318:entry-(entry-low)*i/3+.116;
    wing(s,v-.206,v+.21,t-.103,t+.091,a-.039,a+.071,metal);
    lit(end(-s,v-.153,v+.151,t-.067,t+.048,-a+.045),'warm');
  }
  const v=landing+.023,w=finish-1.711;
  const floor=z=>entry+(lip-entry)*(z-landing)/(finish-landing);
  const u=s*17.686;
  for(let j=0;j<=8;j++){
    const z=v+(w-v)*j/8;
    box(u-.038,u+.039,floor(z)-.076,floor(z)+.949,z-.042,z+.041,metal);
  }
  for(const h of [.464,.941])rod([u,floor(v)+h,v],[u,floor(w)+h,w],.061,silver);
  block(u-.066,u+.066,v-.074,w+.071,entry+.985);
}
await writeOffice({id,name,title:'Namdo Sori Hall',gu:'전남 무안군',
  x,z,ry,top,deck:entry,dem:2.6,groundOffset:[0,0,0],plan,coll,plat,viewColl,viewWalls,
  treeOffset:[0,0],treeRadius:19.635,far,excludeYards:true,preserveYardRows:true,
  walls:far.map(()=>0),radius:61,...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Timber foyer, tiled portico, stone steps, planted ramps and stage tower generated by scripts/gen-namdo-sori-hall.mjs. OpenStreetMap contributors (ODbL), way 488810191. Roof section, entry and details are estimates. See audit/regional-landmarks/namdo-sori-hall.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [0,22,19.461,'객석'],[-12,14,12.17,'북측'],[12,14,11.712,'남측'],
  [0,42,13.797,'현관'],[-14,43,14.342,'북측 경사로'],[14,43,14.298,'남측 경사로'],
  [0,-21,17.556,'무대'],[11,-17,11.329,'무대 남측'],[-10,-16,11.282,'무대 북측']
]);
