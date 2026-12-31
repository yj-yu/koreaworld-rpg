// Chuncheon City Hall. OpenStreetMap contributors (ODbL), ways
// 942812013, 481318167 and 942812008. +u runs towards the council,
// +v faces the public square. The height, setbacks and colours are
// estimates based on the eight and three storeys and exterior views.
import {addBlob,addBox,addStrut,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,lathe,outward,prism,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {signText} from './lib/hangul-mesh.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const {sin,cos,PI,round,min,max,hypot,floor,ceil,abs}=Math;
const id='chuncheon-city-hall',name='춘천시청',ry=-.8804,x=66350,z=-34943;

// Keep the apron under the low grass terraces and the dry fountain
// in all three terrain modes. Each strip follows a native sample, so
// offline terrain can keep its own elevation. Read the west shoulder
// without moving the sample beside the street. All cells are inside
// the same terrain tile.
{
  const row=q=>[66,-35,q,[],false];
  const hall=row(877),west=row(979),square=row(980),apron=row(872);
  for(let j=6;j<28;j++)for(let i=25;i<50;i++){
    const a=66000+10*(i-2)-x,d=-35000+10*(j-2)-z;
    const u=a*cos(ry)-d*sin(ry),v=a*sin(ry)+d*cos(ry);
    if(v< -6.2||v>89||u< -24.8||u>29.7)continue;
    if(v>=64.7&&(u< -21.8||u>24.88))continue;
    const strip=v<17?hall:v>=77?apron:u< -6&&v>27?west:square;
    const rise=strip===hall?-.024*max(0,v-6):strip===apron?-1.1
      :.082-.011*(v-17)-.028*max(0,v-32)-(strip===west?.077:0);
    strip[3].push([105*j+i-strip[2],round(rise*10)]);
  }
  writeLandmarkPads([hall,west,square,apron]);
}

const rng=mulberry32(942812013);
const skin=civicGlass({seed:481318167,rough:.244,metal:.241});
const {b,lit,setPixel,paint,entrance}=skin;
const {grade,plane,plat,project}=civicGrade(b,ry);
const coll=[],viewColl=[],viewWalls=[],far=[];
const deck=.812,skirt=-6.893,plinth=deck+4.528,tie=deck+8.179;
const story=4.174,roof=tie+6*story+1.718,top=roof+3.416;
const stone=0xd5d6d1,ash=0x969c9e,warm=0xcec6b8,cream=0xe9e8df;
const silver=0xbac6cb,steel=0x6b7c84,frame=0x35454e,dark=0x1a2932;
const copper=0xa95034,cedar=0x7c3829,rail=0x50656a,bronze=0x5a493f;
const green=0x5a7b44,turf=0x7f955b,deep=0x32493e;
const quad=(p,c)=>b.pushQuad(0,...p,c);
const box=(...a)=>addBox(b,...a);
const bar=(p,q,r,c)=>addStrut(b,p,q,r,c);
const slab=(a,d,v,w,h)=>[[a,h,w],[d,h,w],[d,h,v],[a,h,v]];
const panel=(f,a,d,y,h,t)=>[f.at(d,y,t),f.at(a,y,t),f.at(a,h,t),f.at(d,h,t)];
const south=(a,d,v)=>wallFrame([d,v],[a,v]);
const north=(a,d,v)=>wallFrame([a,v],[d,v]);
const west=(v,w,u)=>wallFrame([u,w],[u,v]);
const east=(v,w,u)=>wallFrame([u,v],[u,w]);
function wall(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low===undefined?{}:{low})});
}
function mass(P,y,h,c,cap=ash){
  prism(b,P,y,h,c,{bottom:y>skirt,roofHex:cap});
  wall(P,h,y===skirt?undefined:y);
}
function skyline(a,d,v,w,y,h,c){
  far.push(farBox((a+d)/2,(v+w)/2,d-a,w-v,y,h-y,c,ry));
}

// One atlas for the recessed doors, stone courses and low reflectance
// office glazing. Build the faint bands of hills across the whole face
// before breaking them up at the opening vents and spandrels.
const doors=[6,4].map((leaves,i)=>entrance({left:6+i*126,top:36,leaves,slot:i,glow:.891}));
for(let j=0;j<74;j++)for(let i=0;i<496;i++){
  const joint=(i+(j/18|0)%2*15)%31===0||j%18===0;
  const grain=sin((i/31|0)*5.78+(j/18|0)*7.12)*4+4*rng()-(joint?23:0);
  setPixel(i+8,j+75,[177+grain,171+grain,164+grain],[0,0,0]);
}
const first=158,rows=8,pitch=43,bays=36,bay=14;
for(let i=0;i<bays;i++)for(let j=0;j<rows;j++){
  const on=rng()<.312||(j===rows-1&&rng()<.19);
  const light=(floor(i/3)+2*j)%7<2?[184,204,227]:[238,202,151];
  const blind=rng()<.34?floor(5+22*rng()):0;
  const open=rng()<.36;
  const pane=6*rng()+(i%5===2?7:0);
  for(let k=0;k<pitch;k++)for(let t=0;t<bay;t++){
    const x=i*bay+t,y=k+j*pitch;
    const ridge=211+17*cos(.027*x)+8*sin(.072*x)+4*cos(.131*x);
    const vent=k>19&&k<29;
    const tint=7*cos(.022*x+.01*y)+4*sin(.067*x-.041*y);
    const glint=14+pane+tint+16*(1-y/344)-(y>ridge?11:0);
    const shadow=vent&&open?(t-k*.27>1?19:3):0;
    const tone=glint+(k<blind?18-3*(k%2):0)-shadow;
    const edge=t===0||k===0||k===9||k===19||k===29||k===35;
    let c=[16+.71*tone,54+tone,64+1.21*tone];
    if(k>35)c=[17,40+tint,48+tint];
    if(edge)c=[41,63,71];
    if(vent&&open&&k===28)c=[156,174,176];
    const power=!on||k>35||edge?0:k<blind ? .27 : vent ? .59 : k<9 ? .927 : .768;
    setPixel(4+x,first+y,c,light.map(v=>v*power));
  }
}
function tile(f,y,h,t=.018){
  // Reserve the last 80 columns in this strip for the pavilion floor.
  const n=ceil(f.L/14.535),m=ceil((h-y)/3.72);
  for(let j=0;j<m;j++)for(let i=0;i<n;i++)
    paint(panel(f,i*f.L/n,(i+1)*f.L/n,y+(h-y)*j/m,y+(h-y)*(j+1)/m,t),
      9,9+max(8,min(408,round(f.L/n*28))),76,76+min(70,max(4,round((h-y)/m*19))));
}
function glass(f,y,h,n,m,i=0,j=0,t=.052){
  paint(panel(f,0,f.L,y,h,t),4+i*bay,3+(i+n)*bay,first+j*pitch,first-1+(j+m)*pitch);
}

// Six storeys above the set back first floor and the lower glass hall.
// Leave the light well open through the roof and in the distant model.
const left=-23.748,right=23.608,back=-24.527,face=23.484;
const a=-7.867,d=7.494,v=-9.837,w=6.583;
const well=rect(a,d,v,w);
const slot0=-11.717,slot1=-7.228,slot2=12.196,slot3=17.963;
const reveal=face-.868;
function faces(P,lo,hi,c){
  for(let i=0;i<P.length;i++){
    const f=wallFrame(P[i],P[(i+1)%P.length]);
    quad(panel(f,0,f.L,lo,hi,0),c);
  }
}
function ring(P,lo,hi,c,cap){
  faces(P,lo,hi,c);
  faces([...well].reverse(),lo,hi,frame);
  flat(b,P,hi,cap,{holes:[well]});
  flat(b,P,lo,ash,{up:false,holes:[well]});
}
{
  const notch=right-.727;
  const outline=[
    [left,back],[right,back],[right,-12.523],[notch,-12.523],
    [notch,-8.197],[right,-8.197],[right,face],[slot3,face],
    [slot3,reveal],[slot2,reveal],[slot2,face],[slot1,face],
    [slot1,reveal],[slot0,reveal],[slot0,face],[left,face],
  ];
  ring(outline,tie,roof,dark,ash);
  for(const [u,x,z,k]of [[left,right,back,v],[left,a,v,w],[d,right,v,w],[left,right,w,face]]){
    wall(rect(u,x,z,k),roof,tie);
    skyline(u,x,z,k,tie,roof,'#315666');
  }
  const faceAt=tie+2*story+.243;
  mass(rect(slot2,slot3,reveal-.044,face),faceAt,roof-.018,dark);
  // A thin lip at the top of each pane catches the light. Some vents
  // tilt out below it. The paired jambs leave the copper returns visible.
  function screen(f,n,lo=tie,levels=6,i=0,recessed=false,finish=roof){
    const cap=finish-.023;
    const pitch=f.L/n;
    glass(f,lo+.144,cap,n,levels,i,6-levels);
    // The continuous sill closes the underside of every mullion.
    rib(b,f,-.063,f.L+.063,lo+.012,lo+.193,.015,.296,frame);
    rib(b,f,-.031,f.L+.031,cap-.221,finish+.097,-.063,.196,frame);
    for(let k=0;k<=n;k++){
      const u=k*pitch;
      const depth=recessed ? .123 : k%3===1 ? .271 : .211;
      rib(b,f,u-.055,u+.055,lo+.102,finish+.051,.022,depth,dark,{under:false});
      quad(panel(f,u-.032,u+.032,lo+.136,finish+.017,depth+.012),rail);
    }
    if(recessed)return;
    const height=(cap-lo-.144)/levels;
    for(let j=0;j<levels;j++){
      const y=cap-(j+1)*height;
      rib(b,f,.017,f.L-.017,y+.066,y+.146,.027,.155,frame,{ends:false});
      for(let k=0;k<n;k++){
        if((7*k+13*j+i)%17>2)continue;
        const x0=pitch*k+.182,x1=pitch*(k+1)-.182;
        const base=y+height*.357,lip=y+height*.558;
        const A=f.at(x1,base,.361),B=f.at(x0,base,.361);
        const C=f.at(x0,lip,.081),D=f.at(x1,lip,.081);
        quad([A,B,C,D],(k+j)%3===1?0x618197:0x496475);
        b.pushTri(0,A,D,f.at(x1,base,.074),dark);
        b.pushTri(0,B,f.at(x0,base,.074),C,dark);
        rib(b,f,x0-.013,x1+.013,base-.023,base+.031,.069,.375,silver);
      }
    }
  }
  screen(south(left,slot0,face),8);
  screen(south(slot0,slot1,reveal),3,tie,6,8,true);
  screen(south(slot1,slot2,face),13,tie,6,11);
  screen(south(slot2,slot3,reveal),4,tie,2,24,true,faceAt);
  screen(south(slot2,slot3,face),4,faceAt,4,24);
  screen(south(slot3,right,face),4,tie,6,28);
  screen(west(back,face,left),32,tie,6,2);
  screen(north(left,right,back),32,tie,6,4);
  screen(east(back,-12.523,right),8,tie,6,23);
  screen(east(-12.523,-8.197,notch),3,tie,6,20,true);
  screen(east(-8.197,face,right),21,tie,6,0);
  for(const [f,y]of [[east(reveal,face,slot0),roof],[west(reveal,face,slot3),faceAt],
    [south(notch,right,-12.523),roof]]){
    quad(panel(f,0,f.L,tie+.025,y-.039,.034),copper);
    rib(b,f,.049,f.L-.053,tie+.079,y-.056,.023,.079,cedar);
  }
}

// The light well opens onto a paved court on the low roof. The narrow
// piers carry the office block across the outside terrace.
{
  const x0=-20.723,x1=20.441,z0=-21.161,z1=19.625;
  ring(rect(x0,x1,z0,z1),plinth-.236,tie+.021,frame,steel);
  for(const [p,q,s,t]of [[x0,x1,z0,v],[x0,a,v,w],[d,x1,v,w],[x0,x1,w,z1]])
    wall(rect(p,q,s,t),tie,plinth-.277);
  for(const [f,n]of [[south(x0,x1,z1),28],[north(x0,x1,z0),28],
    [west(z0,z1,x0),28],[east(z0,z1,x1),28]]){
    glass(f,plinth+.169,tie-.122,n,1,8,7);
    for(let i=1;i<n;i++)
      rib(b,f,i*f.L/n-.046,i*f.L/n+.046,plinth+.135,tie-.057,.016,.144,steel);
  }
  for(const f of [south(a,d,v),east(v,w,a),north(a,d,w),west(v,w,d)]){
    glass(f,plinth+.296,roof-.573,11,7,19,0);
    for(let j=0;j<=11;j++){
      const u=f.L*j/11;
      rib(b,f,u-.041,u+.041,plinth+.178,roof-.431,.022,.203,silver);
    }
    for(let i=0;i<=7;i++){
      const y=plinth+.184+(roof-plinth-.745)*i/7;
      rib(b,f,.039,f.L-.039,y-.116,y+.089,.027,i===7 ? .369 : .274,stone);
    }
    rib(b,f,-.043,f.L+.05,roof-.171,roof+.152,-.248,.132,silver);
  }
  for(let i=0;i<6;i++)for(const z of [face-.583,back+.729]){
    const u=left+.862+i*9.129;
    mass(rect(u-.314,u+.314,z-.317,z+.317),plinth-.054,tie+.124,stone);
    box(u-.352,u+.352,plinth+.014,plinth+.311,z-.347,z+.347,steel);
  }
  for(let i=1;i<=4;i++)for(const u of [left+.871,right-.826]){
    const z=back+.769+i*9.288;
    mass(rect(u-.299,u+.299,z-.308,z+.308),plinth-.055,tie+.138,stone);
  }
  for(const k of [-1,1]){
    const u=k*4.365;
    mass(rect(u-1.215,u+1.215,-6.437,3.841),plinth-.09,plinth+.469,stone);
    box(u-1.043,u+1.043,plinth+.381,plinth+.539,-6.288,3.689,turf);
    for(let j=0;j<4;j++){
      const z=-5.237+j*2.535;
      addBlob(b,{x:u,y:plinth+.744,z,rx:.874,ry:.484,rz:.971,
        hex:j%2?green:deep,sub:0,seed:371+17*j+k});
    }
  }
  // The court has its own landing for a descent from above.
  plane(well,plinth);
}

// The long civic lounge sits in front of the office columns. Fold the
// stone edge back at the doors and continue the terrace over the hall.
const front=30.683,entry=29.184,lobby=-2.328,annex=52.369,gate=-18.601;
{
  const jambL=lobby-5.298,jambR=lobby+5.298;
  const lowP=[
    [-24.719,-25.628],[28.224,-25.628],[28.224,28.866],[21.967,28.866],
    [21.967,front],[jambR,front],[jambR,entry],[jambL,entry],
    [jambL,front],[-24.719,front],
  ];
  mass(lowP,skirt,plinth,frame,stone);
  skyline(-24.719,28.224,-25.628,front,-2.137,plinth,'#9f988b');
  skyline(-20.542,20.541,-21.235,19.592,plinth,tie,'#475c63');
  for(const f of [west(-25.628,front,-24.719),north(-24.719,28.224,-25.628),
    east(-25.628,28.866,28.224),south(21.967,28.224,28.866)]){
    tile(f,-3.856,plinth);
    const n=ceil(f.L/2.16);
    glass(f,deck+.417,plinth-.752,n,1,3,7,.051);
    for(let i=0;i<=n;i++){
      const k=f.L*i/n;
      rib(b,f,k-.091,k+.091,deck+.273,plinth-.678,.031,.219,rail);
    }
    rib(b,f,.017,f.L-.012,deck+.244,deck+.439,.023,.328,steel);
    rib(b,f,.031,f.L-.024,plinth-.667,plinth+.205,.015,.376,ash);
    rib(b,f,0,f.L,plinth+.188,plinth+.244,-.334,.403,stone);
  }
  const end=south(-24.719,-12.798,front);
  const side=south(8.142,21.967,front);
  for(const f of [end,side]){
    tile(f,-3.154,plinth);
    const shadow=f===end?cedar:bronze;
    rib(b,f,.433,f.L-.241,deck+.046,plinth-.394,.079,.219,shadow);
    for(let i=0;i<20;i++){
      const k=.514+(f.L-.864)*i/19;
      rib(b,f,k-.045,k+.045,deck+.097,plinth-.437,.177,.326,i%3?copper:cedar);
    }
  }
  for(const f of [south(-12.798,jambL,front),south(jambR,8.142,front)]){
    glass(f,deck+.067,plinth-.012,6,1,25,7);
    for(let i=0;i<=6;i++){
      const k=f.L*i/6;
      rib(b,f,k-.042,k+.042,deck+.024,plinth+.058,.025,.165,frame);
    }
    rib(b,f,.023,f.L-.024,deck+2.893,deck+2.954,.043,.171,rail);
  }
  for(const f of [east(entry,front,jambL),west(entry,front,jambR)])
    tile(f,deck-.546,plinth,.046);
  // Fixed sidelights keep the projecting mullions clear of both
  // outer leaves when approaching the entrance at an angle.
  for(const f of [south(jambL,lobby-3.901,entry),south(lobby+3.901,jambR,entry)]){
    glass(f,deck+.136,plinth-.368,1,1,4,7,.078);
    rib(b,f,.021,f.L-.02,deck+.014,deck+.169,.024,.182,rail);
    for(const k of [.047,f.L-.047])
      rib(b,f,k-.042,k+.042,deck+.155,plinth-.317,.013,.2,steel);
    for(const y of [1.032,1.108])lit(panel(f,.097,f.L-.098,deck+y,deck+y+.033,.105),'frost');
    rib(b,f,.025,f.L-.024,deck+3.021,deck+3.102,.032,.191,rail);
    lit(panel(f,.088,f.L-.087,deck+3.123,plinth-.713,.092),'lobby');
    rib(b,f,.025,f.L-.024,plinth-.727,plinth-.299,.042,.157,frame);
  }
  viewWalls.push([jambL,jambR,entry-.065,entry+.206,deck+.039,plinth-.284]);
  box(-24.837,22.023,plinth-.361,plinth+.034,front-.204,front+.436,ash,0,{bottom:true});
  box(-13.205,8.676,plinth-.436,plinth+.413,entry+.583,front+1.571,dark,0,{bottom:true});
  for(const k of [-1,1]){
    const u=lobby+k*5.13;
    lit(slab(u-4.274,u+4.274,front+.439,front+.655,plinth-.452).reverse(),'warm');
  }
  // A long clerestory aligned with the narrow opening in the facade.
  const x0=12.395,x1=17.403,near=18.622,far=front-.519;
  for(const u of [x0,x1]){
    mass(rect(u-.095,u+.095,near,far),plinth-.021,plinth+1.339,copper);
  }
  for(let i=0;i<7;i++){
    const p=near+i*(far-near)/7,q=near+(i+1)*(far-near)/7;
    lit(slab(x0+.076,x1-.076,p+.031,q-.019,plinth+1.258),i%3?'shade':'sky');
    box(x0-.091,x1+.089,plinth+1.143,plinth+1.323,q-.069,q+.069,frame);
  }
  lit(panel(south(x0,x1,far),0,x1-x0,plinth+.083,plinth+1.242,.118),'frost');
  for(let i=0;i<12;i++){
    const u=-21.219+i*2.521;
    box(u-.046,u+.046,plinth-.027,plinth+.953,front-.806,front-.718,rail);
    if(i<11)box(u-.013,u+2.539,plinth+.877,plinth+.976,front-.812,front-.708,silver);
  }
}

// A backlit transom above two separate sets of doors. The upper
// identification sits above the public square, away from the vents.
for(let j=0;j<9;j++)for(let i=0;i<184;i++){
  const l=(.32+.46*cos((i/184-.5)*PI)**2)*(.69+.31*(j/8));
  setPixel(166+i,502+j,[228,225,219],[227*l,215*l,187*l]);
}
function vestibule(slot,m,v,span,leaves,text){
  const f=south(m-span*.5,m+span*.5,v);
  const h=deck+3.071,bay=span/leaves;
  viewWalls.push([m-span*.5-.352,m+span*.5+.352,v-.039,v+.329,deck+.037,h+.925]);
  for(let i=0;i<leaves;i++){
    const p=i*bay,q=p+bay;
    doors[slot](panel(f,p+.031,q-.031,deck+.071,h,.068),leaves-i-1);
    for(const k of [p+.046,q-.046])rib(b,f,k-.039,k+.039,deck+.038,h+.041,.041,.137,steel);
    for(const [y,c]of [[.173,steel],[.967,silver],[2.642,frame]])
      rib(b,f,p+.066,q-.066,deck+y-.033,deck+y+.032,.059,.129,c);
    const k=p+(i%2 ? .131 : .869)*bay;
    rib(b,f,k-.02,k+.02,deck+.829,deck+1.514,.21,.249,silver);
    for(const y of [.894,1.44])rib(b,f,k-.018,k+.018,deck+y-.021,deck+y+.021,.106,.218,frame);
    if(!(i%2)){
      rib(b,f,q-.241,q+.241,deck+2.756,deck+2.883,.056,.213,dark);
      lit(panel(f,q-.063,q-.035,deck+2.811,deck+2.847,.222),'red');
    }
  }
  for(const k of [-1,1]){
    const u=m+k*(span*.5+.114);
    mass(rect(u-.114,u+.114,v-.033,v+.288),skirt,h+.727,steel);
  }
  rib(b,f,-.269,f.L+.269,h-.016,h+.776,.017,.198,frame);
  paint(panel(f,-.223,f.L+.223,h+.046,h+.72,.222),166,349,502,510);
  signText(b,(u,y,t)=>[u,y,v+t],text,m,h+.161,.437,{d:.251,w:.117,gap:.312,hex:dark});
  rib(b,f,-.271,f.L+.271,h+.734,h+.824,.029,.286,steel);
  for(let i=0;i<leaves;i++){
    const p=m+(i-leaves/2)*bay;
    quad(slab(p+.013,p+bay-.013,v+.299,v+1.277,deck+.014),rail);
    for(let j=1;j<=4;j++)
      quad(slab(p+.021,p+bay-.021,v+.287+j*.182,v+.32+j*.182,deck+.024),frame);
    quad(slab(p+.028,p+bay-.028,v+1.301,v+1.611,deck+.016),0xb79946);
  }
}
vestibule(0,lobby,entry,7.341,6,name);
vestibule(1,annex,gate,5.747,4,'춘천시의회');
const lettering={pushQuad:(_,a,c,d,e)=>lit([a,c,d,e],'white')};
{
  const z=face+.337;
  box(16.118,22.998,roof-2.608,roof-.675,z-.304,z,dark,0,{bottom:true});
  signText(lettering,(u,y,t)=>[u,y,z+t],name,19.562,roof-2.173,1.047,{d:.06,w:.118,gap:.233});
}

// The long, three storey chamber block faces a second approach. A
// shallow bronze frame masks the ends of the two projecting floors.
const councilRoof=deck+14.741;
{
  const x0=41.794,x1=62.944,z0=-86.114,z1=-17.981;
  const band=deck+4.256,ledge=councilRoof-.768;
  const c=annex;
  mass(rect(x0+.987,x1-.987,z0+.263,gate),skirt,band+.092,rail);
  mass(rect(x0,x1,z0,z1),band,councilRoof,bronze,ash);
  skyline(x0,x1,z0,z1,-1.319,councilRoof,'#6b746e');
  for(const f of [south(x0+.987,c-3.194,gate),south(c+3.194,x1-.987,gate)]){
    glass(f,deck+.189,band-.282,6,1,11,7);
    for(let i=1;i<6;i++){
      const k=f.L*i/6;
      rib(b,f,k-.046,k+.046,deck+.142,band-.163,.042,.192,rail);
    }
  }
  const lobby=south(x0+.993,x1-.993,gate);
  rib(b,lobby,-.1,lobby.L+.1,band-.314,band+.067,.027,4.163,frame);
  viewWalls.push([x0+.862,x1-.862,gate+.061,gate+4.207,band-.329,band+.082]);
  for(const k of [-1,1]){
    const u=c+k*8.731;
    mass(rect(u-.146,u+.146,gate+3.563,gate+3.841),skirt,band-.221,steel);
    lit(slab(u-.647,u+.647,gate+1.269,gate+1.488,band-.337).reverse(),'warm');
  }
  for(const f of [east(z0+.272,gate,x1-.987),west(z0+.272,gate,x0+.987)]){
    glass(f,1.722,band-.256,34,1,0,7);
    for(let i=0;i<18;i++){
      const p=i*f.L/17;
      rib(b,f,p-.124,p+.124,-1.351,band-.196,.021,.312,steel);
    }
  }
  for(const f of [east(z0,z1,x1),west(z0,z1,x0)]){
    for(let i=0;i<2;i++)
      paint(panel(f,f.L*i/2,f.L*(i+1)/2,band+.087,ledge,.059),4+i*3*bay,4+(i*3+22)*bay,first+pitch,first+3*pitch);
    for(let i=0;i<=44;i++){
      const p=i*f.L/44;
      rib(b,f,p-.058,p+.058,band+.012,ledge+.135,.026,i%4 ? .189 : .423,bronze,{under:false});
    }
    for(const y of [band+.197,band+4.931,ledge-.073]){
      rib(b,f,-.098,f.L+.109,y-.198,y+.164,.023,.504,warm);
      rib(b,f,-.131,f.L+.126,y+.127,y+.205,.382,.581,bronze);
    }
  }
  for(const f of [south(x0,x1,z1),north(x0,x1,z0)]){
    glass(f,band+.112,ledge-.034,15,2,16,3,.059);
    for(let i=1;i<15;i++){
      const p=f.L*i/15;
      rib(b,f,p-.041,p+.041,band+.087,ledge,.016,.161,rail);
    }
    for(const u of [0,f.L])rib(b,f,u-.323,u+.323,band-.084,councilRoof+.079,-.435,.548,bronze);
    rib(b,f,-.327,f.L+.326,band-.048,band+.236,-.142,.559,bronze);
    rib(b,f,-.329,f.L+.328,ledge-.031,councilRoof+.124,-.162,.523,warm);
    rib(b,f,-.343,f.L+.339,councilRoof+.077,councilRoof+.24,-.382,.561,ash);
  }
  signText(lettering,(u,y,t)=>[u,y,z1+t],'춘천시의회',58.741,ledge-1.465,.764,{d:.239,w:.114,gap:.198});
  const plant=rect(x0+1.63,x1-1.724,z0+3.47,z0+22.761);
  mass(plant,councilRoof-.109,councilRoof+1.883,ash,warm);
  skyline(x0+1.63,x1-1.724,z0+3.47,z0+22.761,councilRoof,councilRoof+1.883,'#8c9394');
  for(const u of [x0+.18,x1-.18])
    box(u-.191,u+.191,councilRoof-.021,councilRoof+.408,z0+.112,z1-.113,silver);
}

// Ribbed mechanical screens and south facing banks of tilted panels.
function solar(u,v,h,n,rows){
  const dx=2.262;
  for(let j=0;j<rows;j++){
    const z=v+2.793*j;
    for(let i=0;i<n;i++){
      const x=u+dx*i,w=x+dx-.063;
      const H=h+1.029,L=h+.347,s=z+1.838;
      const p=[[x,H,z],[x,L,s],[w,L,s],[w,H,z]];
      quad(p,i%3?0x355267:0x2a4055);
      quad(p.map(([u,y,v])=>[u,y-.047,v]).reverse(),frame);
      quad([[x,H-.069,z],[x,H,z],[w,H,z],[w,H-.069,z]],steel);
      quad([[x,L-.074,s],[w,L-.074,s],[w,L,s],[x,L,s]],silver);
    }
    for(const x of [u+.531,u+n*dx-.531]){
      box(x-.074,x+.074,h-.076,h+.976,z+.088,z+.237,steel);
      box(x-.081,x+.081,h-.078,h+.456,z+1.597,z+1.755,steel);
    }
  }
}
solar(43.369,-57.163,councilRoof,8,6);
solar(43.369,-37.526,councilRoof,8,5);
{
  const cap=rect(-5.146,9.996,-20.337,-13.524);
  mass(cap,roof-.212,top-.154,warm,stone);
  box(-5.384,10.159,top-.221,top,-20.465,-13.367,silver,0,{bottom:true});
  skyline(-5.384,10.159,-20.465,-13.367,roof-.488,top,'#acb5b6');
  const f=south(-5.146,9.996,-13.524);
  for(let i=0;i<4;i++){
    const x=.559+i*3.684;
    rib(b,f,x,x+3.012,roof+.411,top-.584,.031,.132,frame);
    for(let j=0;j<6;j++){
      const y=roof+.577+.371*j;
      quad(panel(f,x+.04,x+2.972,y,y+.123,.146),ash);
    }
  }
  solar(-20.638,-17.524,roof,4,8);
  solar(11.483,-12.86,roof,4,6);
  for(let i=0;i<4;i++){
    const u=-10.923+4.878*i;
    mass(rect(u,u+3.646,10.374,14.491),roof-.091,roof+1.326,silver);
    for(let j=0;j<2;j++){
      const z=11.528+j*1.861;
      lathe(b,u+1.826,z,[[.848,roof+1.287],[.848,roof+1.572],[.698,roof+1.59],[.679,roof+1.369]],
        steel,{sides:10});
      flat(b,ellipse(u+1.826,z,.7,.7,10),roof+1.389,dark);
    }
  }
  for(const f of [north(left,right,back),west(back,face,left),
    east(-8.197,face,right),east(back,-12.523,right),south(left,slot0,face),south(slot1,right,face)]){
    rib(b,f,.259,f.L-.244,roof-.108,roof+.537,-.532,-.245,frame);
    rib(b,f,.215,f.L-.195,roof+.494,roof+.576,-.561,-.226,steel);
  }
}

// The lawn falls in four broad shelves towards the dry fountain.
// Use the free strip next to the door glass for the limestone, grass
// and the rows of dark pavers pierced by flush circular nozzles.
for(let k=0;k<3;k++)for(let j=0;j<32;j++)for(let i=0;i<80;i++){
  const row=floor(i/10),joint=i%10===0||(j+4*(row%2))%8===0;
  const r=rng(),n=3.6*cos(j*.493+i*.026)+3*sin(row*2.65);
  let c,l=0;
  if(k===0){
    const slab=8*sin(5*row+2*floor((j+4*(row%2))/8));
    const shade=slab+n+8*r-39*joint-(i<2?22:3);
    c=[213+shade,210+shade,201+shade];
  }else if(k===1){
    const q=29*r+2*n+7*sin(i*.67);
    c=[98+q,123+q,56+q*.947];
  }else{
    const socket=(i%20-10)**2+(j%16-8)**2;
    const g=n+10*r-15*joint+41*(i%10===1)-12*(i%10===9);
    c=socket<6?[121,162,179]:socket<12?[43,56,63]:[104+g,110+g,112+g];
    if(socket<3)l=.713;
  }
  setPixel(263+83*k+i,36+j,c,[139*l,179*l,214*l]);
}
function course(k){
  return (A,D,C,B)=>{
    const x0=A[0],x1=B[0],y=A[1],h=D[1],z0=A[2],z1=D[2];
    const s=263+k*83;
    // Never split a twisting patch across the simulation diagonal.
    if(A[1]!==B[1]||C[1]!==D[1])return paint([A,D,C,B],s,s+79,36,67);
    const n=max(1,round((x1-x0)/(k===2?4.11:6.41)));
    const m=max(1,round((z1-z0)/(k===2?6.23:8.73)));
    const at=(i,j)=>[x0+(x1-x0)*i/n,y+(h-y)*j/m,z0+(z1-z0)*j/m];
    for(let i=0;i<n;i++)for(let j=0;j<m;j++)
      paint([at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j)],s,s+79,36,67);
  };
}
const paving=course(0),grass=course(1),fountain=course(2);
const drop=-.482;
const U=[-30.526,-25.383,-21.516,-17.881,-14.184,10.651,15.338,19.687,24.263,29.645,34.523];
// The crossing continues under two paper lanterns and six eave lights.
// Sample the same patch on the short ramps at either end of the posts.
// Map the four corners in grade order to keep the walking diagonal.
const pavilion={mid:-18.757,v0:76.038,pitch:2.983,depth:1.755,beam:2.581};
const landingStart=70.413,landingEnd=82.792;
{
  const {mid,v0,pitch}=pavilion;
  for(let i=0;i<=76;i++)for(let j=0;j<=64;j++){
    const u=U[4]-(U[4]-U[2])*j/64,v=landingStart+(landingEnd-landingStart)*i/76;
    const dx=u-mid,dz=v-v0;
    const fall=(x,z)=>1/(1+.351*((x-dx)**2+(z-dz)**2))**2;
    let power=fall(-pitch/2,0)+fall(pitch/2,0);
    for(const x of [-pitch,0,pitch])power+=.311*(fall(x,2.461)+fall(x,-2.461));
    const row=floor(j/8),col=floor((i+3*(row%2))/6);
    const seam=!(j%8)||!((i+3*(row%2))%6);
    const t=7*sin(5*row+2*col)+3*cos(i*5.33-j*7.215)-(seam?24:0);
    const edge=min(1,i/12,(76-i)/12,j/10,(64-j)/9);
    const l=power*edge*(seam?.93:1);
    setPixel(425+i,80+j,[213+t,210+t,201+t],[149*l,89*l,41*l]);
  }
}
function lanternFloor(A,D,C,B){
  const along=P=>425+76*(P[2]-landingStart)/(landingEnd-landingStart);
  const across=P=>80+64*(U[4]-P[0])/(U[4]-U[2]);
  paint([A,D,C,B],along(A),along(D),across(C),across(A));
}
const edge=34.523,D=deck;
const aisle=[
  [-33.587,-1.459,-1.422,-1.354,-1.224,-1.122,-1.065,-1.008,-.983,-.94,-.932,-.94],
  [-24.337,-1.273,-.178,D,D,D,D,D,D,D,D,-.565],
  [-18.857,-1.324,.198,D,D,D,D,D,D,D,D,D],
  [-4.713,-1.562,.294,D,D,D,D,D,D,D,D,D],
  [11.536,-2.062,.146,D,D,D,D,D,D,D,D,D],
  [26.761,-2.858,.089,D,D,D,D,D,D,D,D,D],
  [33.546,-3.184,-.514,.613,D,D,D,D,D,D,D,D],
];
// Each pale nosing is on the same shallow ramp as its grass strip.
// The two paths beside the outer ends continue at a uniform pitch.
for(let j=0;j<4;j++){
  for(const [step,dh]of [[3.037,.042],[3.977,.237],[4.286,.278]]){
    const v=33.546+4.286*j+step;
    const y=D-.278*j-dh,g=D-(v-33.546)*.278/4.286;
    aisle.push([v,-3.184-(v-33.546)*.061,-.514-(v-33.546)*.107,g-.186,g,y,y,g,g,g,
      D-.011*(v-33.546),D-.01*(v-33.546)]);
  }
}
aisle.push(
  [54.368,-4.329,-2.183,-.808,drop,drop,drop,drop,drop,-.211,.512,.588],
  [57.929,-4.782,-2.548,-.967,drop,drop,drop,drop,drop,-.358,.339,.402],
  [70.413,-5.297,-2.872,-.689,drop,drop,drop,drop,drop,-.693,-.447,-.281],
  // A level crossing through both timber bays. Resume the descent
  // at the outer posts.
  [73.528,-5.429,-2.841,-.342,-.342,-.342,-.665,-.665,-.754,-.917,-.813,-.712],
  [79.115,-5.791,-2.882,-.342,-.342,-.342,-1.207,-1.269,-1.546,-1.849,-1.952,-1.961],
  // Carry the approach further down the hill. A short apron hid the
  // doors behind the fountain from a person arriving on foot.
  [82.792,-6.095,-3.441,-1.117,-1.196,-1.563,-1.563,-1.671,-2.113,-2.581,-2.724,-2.799],
  [91.003,-6.631,-5.121,-2.753,-2.895,-2.263,-2.263,-2.471,-3.084,-3.628,-4.137,-4.787],
  [98.718,-7.031,-6.973,-5.811,-4.803,-3.743,-3.743,-4.015,-4.792,-5.386,-6.313,-6.212],
  [105.728,-7.636,-7.325,-6.473,-5.987,-5.339,-5.339,-5.416,-5.681,-5.977,-6.463,-6.396],
  [112.348,-8.133,-7.986,-7.766,-7.593,-7.259,-6.964,-6.861,-6.828,-6.733,-6.693,-6.497],
);
for(let j=1;j<aisle.length;j++)for(let i=0;i<U.length-1;i++){
  const r=aisle[j-1],s=aisle[j],v=r[0],w=s[0];
  if(v>=98.718&&(i===0||i===9))continue;
  let c=paving;
  if(i===0||i===1||i===8)c=green;
  if(i===2&&v>=33.546)c=grass;
  if(i===7&&v>=33.546)c=grass;
  if(i===4&&v>=33.546&&w<51.337)c=w-v>2?grass:w-v>.5?turf:stone;
  if(i===4&&v===57.929)c=fountain;
  if(v>=landingStart&&w<=landingEnd&&(i===2||i===3))c=lanternFloor;
  if(v>=82.79&&i!==4)c=turf;
  if((i===3||i===5)&&v>=33.546&&w<51.337){
    // Keep the ramp at an even grade. Splay only the last handspan
    // where the changing level of each grass shelf meets the path.
    const u=U[i],x=U[i+1],edge=i===3?x-.243:u+.243;
    const h=i===3?i+1:i+2;
    grade(u,edge,v,w,[r[i+1],r[h],s[h],s[i+1]],i===3?paving:ash);
    grade(edge,x,v,w,[r[h],r[i+2],s[i+2],s[h]],i===3?ash:paving);
  }else grade(U[i],U[i+1],v,w,[r[i+1],r[i+2],s[i+2],s[i+1]],c);
}

// Where the previous building covered the west walk, the street
// builder can now lay a continuous pavement. Meet its inner edge
// with a strip of turf. Both ends return below the terrain before
// the cross streets. Nothing projects onto the carriageway.
{
  const shoulder=([v,y])=>v<=33.546||v>=57.929?y-.126:
    -3.325-.0533*(v-45)+.00089*min(0,v-45)**2;
  for(let j=1;j<aisle.length;j++){
    const a=aisle[j-1],d=aisle[j];
    if(a[0]<33.546||d[0]>57.929)continue;
    // Carry a shallow shoulder under the pavement. Ease the fall
    // into the lawn, then bury the seam with the lower bank.
    const h=shoulder(a),g=shoulder(d);
    grade(-32.186,-31.786,a[0],d[0],[h,h-.021,g-.021,g],green);
    grade(-31.786,-31.214,a[0],d[0],[h-.021,h-.191,g-.191,g-.021],grass);
    grade(-31.214,U[0],a[0],d[0],[h-.191,a[1],d[1],g-.191],green);
  }
}

// Join the side drive to exactly the same cross sections. Stop the
// right edge below grade before the road and the old town blocks.
{
  // Keep the grass verge on the hall side of the mapped gate.
  const X=[edge,40.648,46.508,58.173,63.417,65.084];
  function heights(r){
    const v=r[0],t=r.at(-1);
    if(v< -25.93)return [t,-1.042,-1.114,-1.163,-1.319,-1.418];
    if(v< -19.696)return [t,.135,.484,.486,.074,-1.281];
    if(v< -3)return [t,D,D,D,.137,-1.269];
    if(v<22)return [t,D,.611,.428,.082,-1.253];
    if(v<33)return [t,.418,.232,.119,-.138,-1.245];
    if(v<54)return [t,.159,-.363,-.472,-.269,-1.285];
    if(v<66)return [t,-.416,-.988,-.796,-.712,-1.321];
    return [t,min(-3.672,t-.239),-3.622,-2.419,-1.753,-1.516];
  }
  for(let j=1;j<aisle.length;j++){
    const p=aisle[j-1],q=aisle[j];
    if(p[0]>=98.718)break;
    const a=heights(p),b=heights(q);
    for(let i=0;i<(p[0]>=70?1:X.length-1);i++){
      const color=i===4||p[0]>54?green:p[0]>33&&i>0?ash:paving;
      grade(X[i],X[i+1],p[0],q[0],[a[i],a[i+1],b[i+1],b[i]],color);
    }
  }
}

// Tree grates, seats and lights follow the actual triangle under each
// root. Keep the aisle beside each bank and the central walk clear.
function levelAt(u,v){
  const i=U.findIndex(k=>k>u)-1,j=aisle.findIndex(k=>k[0]>v)-1;
  const p=aisle[j],q=aisle[j+1];
  const a=(u-U[i])/(U[i+1]-U[i]),b=(v-p[0])/(q[0]-p[0]);
  return a>=b?p[i+1]+a*(p[i+2]-p[i+1])+b*(q[i+2]-p[i+2])
    :p[i+1]+a*(q[i+2]-q[i+1])+b*(q[i+1]-p[i+1]);
}
const leaf=[0x45733f,0x78904a,0x496c38,0x8b9e54,0x536f36];
function zelkova(x,z,i,scale){
  const y=levelAt(x,z),bottom=y+.074;
  const trunk=0x654b3a,t=2.338*scale;
  const crown=y+t+.927;
  mass(ellipse(x,z,.327,.327,9),y-.518,bottom,steel,bronze);
  lathe(b,x,z,[[.149,bottom-.014],[.108,y+t]],trunk,{sides:7});
  wall(ellipse(x,z,.142,.142,7),y+t,y-.11);
  for(let j=0;j<3;j++){
    const a=i*2.42+j*PI*2/3;
    const u=x+.658*scale*cos(a),v=z+.611*scale*sin(a);
    bar([x,y+t*(.626+.075*j),z],[u,crown-.283,v],.061,trunk);
    addBlob(b,{x:u,y:crown+.133*sin(i+j),z:v,rx:scale*(.883+.244*rng()),
      ry:.868*scale,rz:1.147*scale,hex:leaf[(i+j)%5],sub:0,seed:2605+i*13+j});
  }
  addBlob(b,{x,y:crown+scale*.618,z,rx:1.142*scale,ry:scale,rz:1.078*scale,
    hex:leaf[(i*2+1)%5],sub:0,seed:5636+i});
}
const trees=[[-10.829,38.832,.969],[9.407,38.821,1.163],[-10.98,45.556,1.129],
  [9.391,43.432,1.098],[9.047,49.828,.824],[-19.616,36.128,1.076],
  [17.973,36.146,1.241],[-19.627,54.957,1.107],[17.967,54.998,1.167],
  [-19.62,64.725,.988],[17.99,65.715,1.264]];
trees.forEach(([u,v,r],i)=>zelkova(u,v,i,r));
for(const [x,z,k]of [[-19.942,45.532,-1],[18.091,45.556,1],[18.068,49.578,1]]){
  const y=levelAt(x,z),u=x+k*.256;
  for(const s of [-1,1]){
    const v=z+.561*s;
    box(x-.26,x+.26,y-.124,y+.383,v-.073,v+.073,steel);
  }
  wall(rect(x-.339,x+.339,z-.729,z+.729),y+.858,y-.199);
  for(let i=0;i<4;i++){
    const p=x-.292+i*.153;
    box(p,p+.134,y+.36,y+.445,z-.723,z+.723,bronze,0,{bottom:true});
  }
  for(const t of [.587,.776])
    box(u-.043,u+.043,y+t-.074,y+t+.074,z-.721,z+.721,cedar,0,{bottom:true});
  for(const v of [z-.537,z+.537])
    box(u-.056,u+.056,y+.401,y+.837,v-.046,v+.046,steel);
}
for(const [x,z]of [[-23.848,38.85],[22.546,38.848],[-23.833,51.675],
  [22.537,52.527],[-23.84,65.725],[22.526,65.701]]){
  const y=levelAt(x,z),u=x+.124;
  mass(rect(x-.087,x+.087,z-.086,z+.086),y-.329,y+3.741,frame);
  box(x-.166,x+.454,y+3.65,y+3.797,z-.181,z+.181,rail,0,{bottom:true});
  lit(slab(u+.003,u+.271,z-.127,z+.127,y+3.636).reverse(),'warm');
}

// Open timber pavilion on the west side of the square. The four
// eaves turn up together. The short end beneath each gable is hipped.
{
  const {mid,v0,pitch,depth,beam}=pavilion;
  const ink=0x353d45,jade=0x316b61,clay=0x8b3726,sap=0x6a3222;
  const timber=0x753b2f;
  // Lanterns cast a short amber wash down each post. The tiling,
  // paper lattice and lacquer use the same draw as the office lights.
  for(let j=0;j<9;j++)for(let i=0;i<42;i++){
    const a=i/41,t=j/8;
    const p=10*sin(i*.864)+5*cos(i*1.294)+13*sin(2*PI*a);
    const power=(.19+.61*a)*(1-.63*t);
    setPixel(404+i,502+j,[137+p,57+p*.53,42+p*.34],[152*power,62*power,25*power]);
    const wood=i<3||i>38||i%13<2||j===1||j===7;
    const c=.948-.34*(a-.5)**2;
    setPixel(452+i,502+j,wood?[87,44,27]:[235,206,143],
      wood?[55,29,16]:[242*c,156*c,72*c]);
  }
  for(const s of [-1,1]){
    const v=v0+s*depth;
    for(const u of [mid-pitch,mid,mid+pitch]){
      const y=levelAt(u,v);
      box(u-.226,u+.226,y-.357,y+.211,v-.224,v+.224,ash);
      const at=(i,r,h)=>[u+r*cos(i*2*PI/9),h,v+r*sin(i*2*PI/9)];
      for(let i=0;i<9;i++){
        const t=round(404+30*(.5-.5*s*sin((i+.5)*2*PI/9)));
        paint([at(i+1,.194,y+.188),at(i,.194,y+.188),at(i,.161,beam+.085),
          at(i+1,.161,beam+.085)],t,t+9,502,510);
      }
      wall(rect(u-.198,u+.198,v-.198,v+.198),beam+.066,y-.359);
      box(u-.219,u+.219,beam-.28,beam-.097,v-.194,v+.194,jade,0,{bottom:true});
      box(u-.302,u+.302,beam-.129,beam+.082,v-.284,v+.284,sap,0,{bottom:true});
      box(u-.133,u+.133,beam+.024,beam+.344,v-.736,v+.736,jade,0,{bottom:true});
    }
    box(mid-3.627,mid+3.627,beam+.063,beam+.271,v-.174,v+.174,timber,0,{bottom:true});
    box(mid-3.631,mid+3.631,beam+.189,beam+.24,v-.183,v+.183,0xaf944c);
  }
  for(const u of [mid-pitch,mid,mid+pitch]){
    box(u-.152,u+.152,beam+.115,beam+.424,v0-2.693,v0+2.693,sap,0,{bottom:true});
    for(const v of [v0-2.461,v0+2.461])
      lit(slab(u-.121,u+.121,v-.128,v+.128,beam+.101).reverse(),'warm');
  }
  for(const s of [-1,1]){
    const u=mid+s*pitch/2;
    box(u-.077,u+.077,beam+.313,beam+.486,v0-depth,v0+depth,jade,0,{bottom:true});
    box(u-.23,u+.23,beam+.274,beam+.345,v0-.23,v0+.23,sap,0,{bottom:true});
    const base=slab(u-.195,u+.195,v0-.195,v0+.195,beam+.054);
    const rim=slab(u-.204,u+.204,v0-.204,v0+.204,beam+.293);
    for(let j=0;j<4;j++){
      const i=(j+1)%4;
      paint([base[j],base[i],rim[i],rim[j]],452,493,502,510);
    }
    lit(base.reverse(),'warm');
  }
  // Individual roll and pan tiles share a strip of the window atlas.
  for(let j=0;j<9;j++)for(let i=0;i<38;i++){
    const roll=i%6;
    const t=roll===1?25:roll===2?-22:roll===0?7:0;
    const q=t+cos(i*4.657+j*1.129)*4+(j%4===3?-9:0);
    setPixel(358+i,502+j,[62+q,68+q,77+q],[0,0,0]);
  }
  const shape=[[4.675,3.297,2.971,.381],[3.841,2.369,3.239,.254],
    [3.024,1.426,3.883,.129],[3.328,0,4.971,.198]];
  function at(side,t,i,dy=0){
    const [a,d,y,lift]=shape[i],k=side<2?1:-1;
    const x=side%2?k*a:k*a*t,z=side%2?-k*d*t:k*d;
    return [mid+x,y+lift*t*t+dy,v0+z];
  }
  for(let s=0;s<4;s++){
    const n=s%2?4:6;
    for(let i=0;i<n;i++){
      const a=i*2/n-1,c=(i+1)*2/n-1;
      const P=at(s,a,0),Q=at(s,c,0),A=at(s,a,0,-.187),B=at(s,c,0,-.187);
      quad([A,B,Q,P],ink);
      b.pushTri(0,[mid,3.023,v0],B,A,timber);
      for(let k=0;k<(s%2?2:3);k++)
        paint([at(s,a,k),at(s,c,k),at(s,c,k+1),at(s,a,k+1)],358,393,502,510);
    }
    for(let j=0;j<2;j++)bar(at(s,1,j,.04),at(s,1,j+1,.04),.093,ink);
    if(s%2){
      const tip=at(s,0,3,.198);
      // A slight rake carries the verge beyond the red gable.
      for(let i=0;i<n;i++){
        const P=at(s,i*2/n-1,2),Q=at(s,(i+1)*2/n-1,2);
        b.pushTri(0,P,Q,tip,clay);
      }
      for(const k of [-1,1])bar(at(s,k,2,.013),tip,.108,jade);
    }
  }
  for(let i=0;i<6;i++)
    bar(at(0,i/3-1,3,.086),at(0,(i+1)/3-1,3,.086),.143,ink);
  wall(rect(mid-4.683,mid+4.683,v0-3.312,v0+3.312),5.414,beam+.038);
  skyline(mid-4.566,mid+4.566,v0-3.194,v0+3.194,2.851,3.673,'#465158');
  skyline(mid-3.198,mid+3.198,v0-1.456,v0+1.456,3.671,4.838,'#48515a');
}

// Folded sedum roof over the underground car park. Sample the same
// diagonal on the roof and on the landing surface for a flying player.
{
  const x0=36.756,x1=44.568,x2=61.942,x3=64.482;
  const z0=35.241,z1=60.389,z2=65.199;
  const zRise=(4.679-1.653)/(z1-z0);
  const left=(u,v)=>4.679-zRise*(v-z0)-.014*(u-x0);
  function bank(u,x,v,w,f,c){
    const a=f(u,v),b=f(x,v),d=f(x,w),e=f(u,w);
    grade(u,x,v,w,[a,b,d,e],c);
    const y=min(a,b,d,e);
    wall(rect(u,x,v,w),y);
  }
  // Short sections keep the low end of the wall below the planted top.
  for(let i=0;i<10;i++){
    const p=z0+(z1-z0)*i/10,q=z0+(z1-z0)*(i+1)/10;
    bank(x0,x1,p,q,left,0x87975b);
    bank(x1,x3,p,q,left,0x738453);
  }
  const apron=(u,z)=>left(u,z1)-.043*(z-z1);
  bank(x1,x2,z1,z2,apron,0x6a8051);
  const P=[[x0,z0],[x3,z0],[x3,z1],[x2,z1],[x2,z2],[x1,z2],[x1,z1],[x0,z1]];
  const h=(x,z)=>z<=z1?left(x,z):apron(x,z);
  prism(b,P,skirt,h,ash,{top:false});
  function trim(x,v,u,z,s=.068){
    const p=h(x,v),q=h(u,z);
    bar([x,p+.155,v],[u,q+.155,z],s,stone);
  }
  for(let i=0;i<P.length;i++){
    const [u,v]=P[i],[x,z]=P[(i+1)%P.length];
    const f=wallFrame(P[i],P[(i+1)%P.length]);
    const a=h(u,v),d=h(x,z);
    const at=(x,y)=>f.at(x,y,.045);
    quad([at(f.L,d-.263),at(0,a-.263),at(0,a+.143),at(f.L,d+.143)],warm);
    trim(u,v,x,z,.114);
    const n=ceil(f.L/2.335);
    for(let j=1;j<n;j++){
      const t=j/n,k=t*f.L;
      quad(panel(f,k-.018,k+.018,-2.41,a+(d-a)*t-.274,.021),steel);
    }
  }
  trim(x0,z0,x1,z1,.126);
  trim(x1,z1,x3,z0,.126);
  // A raised, tapering stone cheek cuts across the longer slope.
  const fin=P=>P.map(([u,v,r])=>[u,h(u,v)+r,v]);
  const high=fin([[x1,z1,.119],[x1,45.492,1.244],[x3,z0,.194]]);
  const low=high.map(([u,,v])=>[u,h(u,v)-.058,v]);
  const dv=(high[0][1]-high[1][1])/(z1-45.492);
  const du=(high[2][1]-high[0][1]-dv*(z0-z1))/(x3-x1);
  plane(high.map(([x,,z])=>[x,z]),high[0][1]-du*x1-dv*z1,du,dv);
  b.pushTri(0,...[...high].reverse(),0x8c975f);
  for(let i=0;i<3;i++){
    const j=(i+1)%3;
    quad([high[i],low[i],low[j],high[j]],ash);
    bar(high[i],high[j],.079,stone);
  }
  const walk=south(x1,x2,z2);
  for(let j=0;j<9;j++){
    const p=walk.L*(j+.5)/9;
    rib(b,walk,p-.808,p+.808,.048,.821,.013,.122,rail);
    for(let k=0;k<4;k++)
      quad(panel(walk,p-.741,p+.741,.139+k*.167,.205+k*.167,.14),dark);
  }
  skyline(x0,x3,z0,z1,-1.241,3.749,'#707e58');
}

// Shallow glass roof along the side drive. The inner girder bears
// on the plinth. Keep the line of slender posts clear of the doors.
{
  const u=28.171,x=38.337,z=-9.643,w=21.916,h=plinth-.332;
  const centre=(u+x)/2;
  wall(rect(u,x,z,w),h+.214,h-.316);
  for(const k of [u+.11,centre,x-.131])
    box(k-.116,k+.116,h-.274,h+.101,z-.123,w+.117,steel,0,{bottom:true});
  for(const v of [-8.351,-1.645,4.417,12.35,20.597]){
    const p=x-.619;
    mass(rect(p-.115,p+.115,v-.121,v+.121),skirt,h-.066,rail);
    box(p-.696,x-.117,h-.373,h-.222,v-.168,v+.168,steel,0,{bottom:true});
    for(const y of [h-.264,h-.132])
      bar([p,y-1.214,v],[p-1.758,y,v],.049,rail);
  }
  for(let i=0;i<=21;i++){
    const p=z+(w-z)*i/21,q=z+(w-z)*(i+1)/21;
    box(u,x,h-.127,h+.177,p-.058,p+.058,stone,0,{bottom:true});
    if(i===21)break;
    for(const a of [u+.103,centre]){
      const d=a+4.989;
      lit(slab(a,d,p+.046,q-.046,h+.054),i%3?'frost':'shade');
      lit(slab(a,d,p+.046,q-.046,h-.067).reverse(),i%3===1?'frost':'shade');
    }
    if(i%3===1)lit(slab(u+1.167,x-1.219,p-.052,p+.052,h-.152).reverse(),'white');
  }
  skyline(u,x,z,w,h-.105,h+.135,'#85a3a7');
}

// The long display uses an original river and mountain silhouette.
// The name stays on the door transom and on the office block.
{
  const y=plinth-.386,z=front+1.602;
  const f=south(-13.133,8.598,z);
  for(let i=0;i<156;i++)for(let j=0;j<9;j++){
    const wave=.862*sin(i*.157)+.517*sin(i*.376);
    const ridge=3.245+wave+1.092*cos(i*.032);
    const c=(i-109)**2+(j-2.81)**2<7?[240,204,121]
      :j<ridge?[146-j*7,189+j*3,202]
      :j<4.241+wave*.454?[76,132,149]
      :j<5.628+wave*.785?[33,84,92]
      :j===6&&i%13<8?[159,190,187]
      :[57+3*j,125+2*j,155+wave*7];
    setPixel(i+4,j+502,c,c.map(v=>v*.617));
  }
  paint(panel(f,0,f.L,y,plinth+.369,0),4,159,502,510);
  viewWalls.push([-13.205,8.676,entry+.574,z+.021,plinth-.457,plinth+.433]);
}

// The generated block covers both real buildings. Taper the exclusion
// behind the offices to leave the buildings at the foot of the hill.
// Follow the eastern drive around the gate beside the raised bank.
const plan=project([[-31.963,-36.114],[30.251,-36.114],[34.338,-91.224],
  [69.569,-91.224],[69.569,14.31],[65.19,24.422],[65.19,38.918],
  [69.569,47.253],[69.569,69.142],[38.142,102.824],[30.583,113.457],
  [-26.611,113.457],[-31.963,102.824],[-31.963,59.154],[-32.288,58.262],
  [-32.288,33.221],[-31.963,32.462]]);
await writeOffice({id,name,title:'Chuncheon City Hall',gu:'강원 춘천시',
  x,z,ry,top,deck,dem:105,plan,coll,plat,viewColl,viewWalls,far,
  walls:far.map(()=>0),radius:131,treeRadius:21.56,
  excludeYards:true,preserveYardRows:true,groundsByOutline:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Chuncheon City Hall and city council. Generated by scripts/gen-chuncheon-city-hall.mjs. OpenStreetMap contributors (ODbL), ways 942812013, 481318167 and 942812008. Estimated heights, curtain walls, terraces, pavilion, paths and planting. See audit/regional-landmarks/chuncheon-city-hall.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-12.926,-14.874,17.295,'본관 북동쪽'],[14.233,-13.164,20.917,'본관 뒤뜰'],
  [-12.174,10.312,19.287,'본관 남서쪽'],[15.479,11.596,20.153,'업무동'],
  [-2.328,31.844,19.927,'본관 현관'],[-18.738,30.187,12.638,'서쪽 산책로'],
  [18.383,29.474,12.619,'동쪽 산책로'],[.683,48.563,21.613,'잔디 마당'],
  [-4.081,65.326,21.334,'바닥 분수'],[11.463,66.454,13.716,'광장 진입로'],
  [-18.765,76.091,7.825,'광장 기와지붕'],
  [49.921,45.261,17.614,'주차장 지붕'],[53.364,57.619,15.926,'주차장 앞'],
  [52.369,-20.182,17.581,'의회 현관'],[52.361,-37.659,16.728,'의회동 앞'],
  [52.482,-58.17,16.981,'의회동 중앙'],[52.169,-77.166,16.923,'의회동 뒤'],
]);
