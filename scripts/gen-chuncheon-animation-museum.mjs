// Chuncheon Animation Museum, beside Lake Uiam. The robot museum
// beyond the curved end has its own footprint and stays in the map.
// OpenStreetMap contributors (ODbL), way 470513823. Local +z faces
// the approach from the west. The glazing and film frames are new.
import {addBlob,addBox,addStrut,BUCKET,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,letters,outward,parapet,prism,rect,rib,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const name='애니메이션박물관',x=62996,z=-36235,ry=-1.5708;
const entry=7.29,axis=-1.24,step=1.973,plaza=1.56,base=-5.62;
const high=15.676,top=17.486,roof=12.53,hall=-17.25,arc=7.48;
const facade=civicGlass({seed:470513823,base:[27,65,100],occupancy:.38,rough:.229,metal:.177});
const {b,uv,day,night,glass,lit,entrance}=facade;
const {plat,project,grade}=civicGrade(b,ry);
const plan=project([[-55.39,-35.16],[58.84,-35.16],[58.84,10.73],[66.89,10.73],
  [66.89,55.23],[58.96,55.23],[58.96,68.87],[-16.31,68.87],[-16.31,55.23],[-55.39,55.23]]);
const coll=[],viewColl=[],viewWalls=[];
const ivory=0xf1efe6,silver=0xc7cacb,cloud=0xd6d5cc,bone=0xe1ded5,steel=0x93979b;
const lead=0x858b8d,joint=0x76787a,dark=0x434a51,ink=0x263643,glassEdge=0x45667d;
const vermilion=0xdf2c21,ruby=0xba261d,wine=0x971b17,ember=0xe63624;
const brick=0xb9816d,stone=0xbcb6ac,warm=0xb58d78,grey=0xa09e9e,moss=0x7d925b;
const box=(...a)=>addBox(b,...a),rod=(a,d,r,c=steel)=>addStrut(b,a,d,r,c);
const quad=(P,c)=>b.pushQuad(0,...P,c);
const tile=(a,d,p,q,y)=>[[a,y,q],[d,y,q],[d,y,p],[a,y,p]];
const south=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const panel=(f,a,d,y,h,z)=>[f.at(d,y,z),f.at(a,y,z),f.at(a,h,z),f.at(d,h,z)];
function body(P,y,h,c,r=c){
  prism(b,P,y,h,c,{roofHex:r,bottom:y>0});
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(y>0?{low:y}:{})});
}
const block=(a,d,p,q,y,h,c,r)=>body(rect(a,d,p,q),y,h,c,r);

// A continuous entry slope runs from the sliding doors to the plaza.
// The two outer verges meet the lake bank at quite different heights
// on the survey and fallback surfaces. Keep the crossing path clear.
const A=-54.38,B=-44.62,C=-26.74,D=-15.44,E=17.89,F=47.96,G=57.86;
const P=-34.18,Q=-25.89,R=-8.16,S=6.61,U=11.68,V=18.18,W=41.53,Z=54.29;
const H=62.514,I=66.38,tail=67.86;
const us=[A,B,C,D,E,F,G];
// Share the low edge across the slope and both bays of the south path.
// Its fast terrain sits slightly below the bank in the detailed survey.
const lawnG=-1.337,lawnH=-1.602,lawnI=-1.903,pathI=-1.801;
const rows=[
  [P,-1.47,-1.39,-1.81,-1.99,-2.472,-2.91,-3.18],
  [Q,-.573,2.314,2.072,1.691,1.216,.875,-2.771],
  [R,-.885,1.784,1.519,step,step,1.188,-1.981],
  [S,-1.179,1.429,1.402,step,step,1.183,-1.584],
  [U,-1.479,1.317,1.317,step,step,1.161,lawnG],
  [V,-1.5,1.317,plaza,plaza,plaza,1.111,.776],
  [W,-1.268,2.15,plaza,plaza,plaza,1.031,.834],
  [Z,-.521,-.622,-1.079,-1.327,1.786,1.281,-2.664],
];
for(let j=0;j<rows.length-1;j++){
  const [p,...lo]=rows[j],[q,...hi]=rows[j+1];
  for(let i=0;i<us.length-1;i++){
    if(j===6&&i===3)continue;
    const c=i===0||i===5&&j<4||!j||j===6&&i<3?moss:j<3?grey:j>=5?stone:brick;
    grade(us[i],us[i+1],p,q,[lo[i],lo[i+1],hi[i+1],hi[i]],c);
  }
}

// Continue the approach all the way past the crest of the lawn.
// Let the west path taper out to the north before the parking area.
const aisle=-6.907;
grade(D,aisle,W,Z,[plaza,plaza,1.944,-1.327],moss);
grade(aisle,E,W,Z,[plaza,plaza,1.786,1.944],stone);
grade(D,aisle,Z,tail,[-1.327,1.944,-1.156,-1.061],moss);
grade(aisle,E,Z,tail,[1.944,1.786,-1.36,-1.156],brick);
grade(E,F,Z,tail,[1.786,1.281,-2.271,-1.36],grey);
grade(F,G,Z,tail,[1.281,-2.664,-2.764,-2.271],moss);
// A branch to the south follows the curved gallery, ending before
// the neighbouring museum. Keep the crest out of the approach view.
grade(G,H,U,V,[lawnG,lawnH,.713,.776],moss);
grade(G,H,V,W,[.776,.713,.803,.834],stone);
grade(G,H,W,Z,[.834,.803,-2.93,-2.664],moss);
grade(H,I,U,V,[lawnH,lawnI,pathI,.713],moss);
grade(H,I,V,W,[.713,pathI,-2.473,.803],moss);
grade(H,I,W,Z,[.803,-2.473,-2.998,-2.93],moss);

// Separate heights for the cafe, the entrance range and the gallery.
// Leave the side wall of the entrance visible in the deep return.
const last=-41.364,corner=-25.469,cover=11.12,roofY=roof-.316;
const side=[[last,-24.067],[hall+.017,-24.067],[hall+.017,7.185],[last,-1.591]];
const link=rect(hall,-9.57,-13.438,-7.36);
body(side,base,cover-.247,dark,lead);
parapet(b,side,cover-.247,.247,steel,{t:.174,copeHex:silver});
body(link,base,roofY-.081,cloud,lead);
const lobby=[[hall,-7.36],[arc+.15,-7.36],[arc+.15,entry],[hall,entry]];
body(lobby,base,roofY,ink,lead);
parapet(b,lobby,roofY,.316,cloud,{t:.186,copeHex:silver});
const tower=[[corner,3.49],[hall+.084,4.21],[hall+.084,12.785],[-21.762,12.69],[corner,11.978]];
body(tower,base,roofY+.097,cloud,grey);
parapet(b,tower,roofY+.097,.316,cloud,{t:.184,copeHex:ivory});

// The curve faces both the approach and the path to the robot museum.
// Parameterise it in bays so the outer skin, reveals and signage all
// follow the same return. Only the header projects beyond the red bays.
const N=32,angle=Math.PI/(2*N),rx=35.83,rz=23.217,az=-.61;
const shell=(i,y,depth=0)=>{
  const t=i*angle,s=Math.sin(t),c=Math.cos(t),n=Math.hypot(rz*s,rx*c);
  return [arc+rx*s+depth*rz*s/n,y,az+rz*c+depth*rx*c/n];
};
const skin=(a,d,y,h,z)=>[shell(a,y,z),shell(d,y,z),shell(d,h,z),shell(a,h,z)];
const arcAt=(i,z=0)=>{
  const [u,,v]=shell(i,0,z);
  return [u,v];
};
const curve=Array.from({length:N+1},(_,i)=>i);
const outline=z=>[[arc,-7.361],[43.31,-7.17],...curve.map(i=>arcAt(i,z)).reverse()];
const crown=high-.314;
prism(b,outline(-.84),base,crown,lead,{roofHex:silver});
viewColl.push(coll.length);
coll.push({pts:outward(outline(.118)),h:high});
const levels=16,footing=.884,dy=(high-footing)/levels,level=i=>footing+dy*i;
const shade=(i,j)=>i<13?[ivory,bone,cloud,bone][(i*5+j*3)%4]:[vermilion,ember,vermilion,ruby][(i+j*2)%4];
for(let i=0;i<N;i++){
  const baseZ=i<13?.011:.158,seam=i<13?steel:wine;
  for(let j=0;j<levels;j++){
    if(i>=14&&i<18&&j>=7&&j<13)continue;
    quad(skin(i,i+1,level(j),level(j+1),baseZ),shade(i,j));
    quad(skin(i,i+1,level(j)-.024,level(j)+.029,baseZ+.025),seam);
    quad(skin(i,i+.039,level(j),level(j+1),baseZ+.039),seam);
  }
  // Opaque plinth and coping over the full depth of the skin.
  quad(skin(i,i+1,base,footing,baseZ),i<13?joint:wine);
  quad([shell(i,high,baseZ+.058),shell(i+1,high,baseZ+.058),
    shell(i+1,high,-.917),shell(i,high,-.917)],silver);
  quad(skin(i,i+1,crown,high,-.887).reverse(),joint);
  quad(skin(i,i+1,high-.089,high,baseZ+.049),seam);
  if(i===13||i===N-1||i===0){
    const k=i===N-1?N:i;
    const reveal=[shell(k,base,-.84),shell(k,base,baseZ+.022),shell(k,high,baseZ+.022),shell(k,high,-.84)];
    quad(k===N?reveal.reverse():reveal,seam);
  }
}
for(let i=0;i<N;i++){
  const a=shell(i,high+.179,-.634),d=shell(i+1,high+.179,-.634);
  rod(a,d,.033,steel);
  if(i%2===0)rod(shell(i,high-.042,-.634),a,.043,lead);
}

// The porthole is a real opening in the panels. A ring of radial
// strips joins its inner edge to the surrounding rectangular bays.
const cx=16,cy=level(10),radius=2.077;
const scale=angle*Math.hypot(rx*Math.cos(cx*angle),rz*Math.sin(cx*angle));
const corners=[[14,level(7)],[18,level(7)],[18,level(13)],[14,level(13)]];
const rim=[];
for(let k=0;k<4;k++){
  const [a,p]=corners[k],[d,q]=corners[(k+1)%4];
  for(let j=0;j<12;j++){
    const u=a+(d-a)*j/12,y=p+(q-p)*j/12;
    const t=Math.atan2(y-cy,(u-cx)*scale);
    const point=(r,z)=>shell(cx+r*Math.cos(t)/scale,cy+r*Math.sin(t),z);
    // Match the straight top and bottom edges of adjacent panels.
    const l=Math.floor(u),f=u-l,A=shell(l,y,.158),B=shell(l+1,y,.158);
    const outer=A.map((v,n)=>v+(B[n]-v)*f);
    rim.push({outer,casing:point(radius+.109,.17),
      cap:point(radius+.097,.293),nose:point(radius,.293),back:point(radius,-.475)});
  }
}
for(let i=0;i<rim.length;i++){
  const a=rim[i],d=rim[(i+1)%rim.length];
  for(const [p,q,c] of [['outer','casing',vermilion],['casing','cap',ruby],['cap','nose',wine],['nose','back',dark]])
    quad([a[p],d[p],d[q],a[q]],c);
}
for(let i=0;i<4;i++)for(let j=0;j<3;j++){
  const a=cx+(i-2)*.768,y=cy+(j-1.5)*1.464;
  glass(skin(a,a+.768,y,y+1.464,-.486),1,1,8+i,4+j);
  quad(skin(a,a+.768,y,y+.047,-.437),steel);
}
// Carry the red seams up to the metal ring, without crossing the glass.
for(let i=14;i<=18;i++){
  const inset=Math.sqrt(Math.max(0,(radius+.124)**2-((i-cx)*scale)**2));
  for(const [a,d] of [[level(7),cy-inset],[cy+inset,level(13)]])
    quad(skin(i,i+.038,a,d,.198),wine);
}
for(let j=7;j<=13;j++){
  const y=level(j),inset=Math.sqrt(Math.max(0,(radius+.128)**2-(y-cy)**2))/scale;
  for(const [a,d] of [[14,cx-inset],[cx+inset,18]])quad(skin(a,d,y-.024,y+.028,.192),wine);
}
for(let i=0;i<name.length;i++){
  const k=19.317+i*1.052,t=k*angle,c=rx*Math.cos(t),s=rz*Math.sin(t),n=Math.hypot(c,s);
  const [a,y,v]=shell(k,9.306,.267);
  letters(b,name[i],{x:a,y,z:v,h:1.109,dir:[c/n,-s/n],hex:ivory,weight:.123,depth:.126});
}

// White return at the right of the glass lobby. The lower secondary
// arc faces the path around the end of the museum.
function sheets(f,low,high,bays,rows,depth=.036){
  const w=f.L/bays,h=(high-low)/rows;
  for(let i=0;i<bays;i++){
    for(let j=0;j<rows;j++){
      const a=w*i,y=low+j*h;
      quad(panel(f,a,a+w,y,y+h,depth),(i+j)%3===0?bone:ivory);
    }
    const k=w*i;
    rib(b,f,k-.026,k+.032,low,high,depth-.023,depth+.061,steel,{ends:false});
  }
  for(let j=0;j<=rows;j++){
    const y=low+j*h;
    quad(panel(f,0,f.L,y-.037,y+.025,depth+.039),lead);
    quad(panel(f,0,f.L,y+.025,y+.063,depth+.052),silver);
  }
}
sheets(wallFrame(arcAt(0,.022),[arc,entry]),footing,high,8,levels);
sheets(wallFrame([arc,-7.36],[43.31,-7.17]),footing,high,17,levels);
for(const i of [1,2,3])sheets(wallFrame(tower[i],tower[i+1]),1.21,roof+.071,i===1?5:3,12);
sheets(wallFrame(tower[4],tower[0]),1.21,roof+.071,5,12);
const extension=[[40.02,-7.19],[47.476,-6.89],[47.37,-.672],[43.17,-.611],[40.02,-.79]];
body(extension,base,high-.206,cloud,silver);
parapet(b,extension,high-.206,.206,steel,{t:.18,copeHex:silver});
for(const i of [0,1,2])sheets(wallFrame(extension[i],extension[i+1]),.73,high-.219,i===2?2:4,levels);
const outer=curve.slice(24,33).map(i=>arcAt(i,2.032));
const small=[[39.69,arcAt(24)[1]],[38.96,-1.551],[45.279,-1.602],...outer.slice().reverse()];
body(small,base,7.39,cloud,steel);
parapet(b,small,7.39,.219,silver,{t:.124,copeHex:ivory});
for(let i=24;i<32;i++)sheets(wallFrame(arcAt(i+1,2.032),arcAt(i,2.032)),.997,7.39,1,7);

// Slim stacks of film frames run down the glass between the mullions.
// Paint reflections and the perforated edges into the same two maps as
// the shop and the doors. The moving subject is an original bouncing ball.
const random=mulberry32(470513823),frames=15;
const put=(image,x,y,rgb)=>{
  const k=4*(y*512+x);
  for(let j=0;j<3;j++)image.data[k+j]=Math.round(Math.max(0,Math.min(255,rgb[j])));
};
for(let k=0;k<frames;k++){
  const lift=10+random()*19;
  for(let j=0;j<4;j++){
    const warm=random()<.57;
    for(let i=0;i<30;i++)for(let t=0;t<64;t++){
      const x=3+33*k+i,y=77+j*66+t;
      const band=i<4||i>25,hole=band&&(i===1||i===2||i===27||i===28)&&t%8<4;
      const line=t===0||t===63,shadow=i<8&&t>24;
      const q=lift+(.33+.22*Math.cos(.47*k+t*.02))*(64-t)+9*(3-j);
      const shade=shadow?.69:1;
      const color=hole?[151,190,219]:line?[48,73,95]:band?[40,62,91]:
        [q*.42*shade,(q*.79+32)*shade,q*1.19+58];
      const light=warm?[169,118,67]:[52,123,173];
      const power=(line||band&&!hole?.071:hole?.59:j===3?.84:.45)*(.54+.41*Math.cos(.18*k));
      put(day,x,y,color);
      put(night,x,y,light.map(v=>v*power));
    }
  }
}
function film(P,i,j){
  if(!b.pushQuad(BUCKET.WATER,...P,0xffffff))throw Error('Degenerate film panel');
  const x=3.5+i*33,y=77.5+j*66;
  uv.push(...[x,y+63,x+29,y+63,x+29,y,x,y].map(v=>v/512));
}
const glassAt=entry+.122,bay=(arc-hall)/frames;
const bars=[step+.084,4.51,6.993,9.55,roofY-.132];
for(let i=0;i<frames;i++){
  const a=hall+i*bay,d=a+bay;
  for(let j=0;j<4;j++){
    film(south(a,d,bars[j],bars[j+1],glassAt),i,3-j);
    box(a,d,bars[j]-.052,bars[j]+.038,entry+.027,glassAt+.059,glassEdge);
  }
  box(a-.032,a+.038,step,roofY-.09,entry+.036,glassAt+.108,dark);
  if(i%3===0)box(a-.091,a-.034,step,roofY-.09,glassAt-.021,glassAt+.122,steel);
}
box(hall,arc,roofY-.151,roofY+.059,entry+.051,entry+.304,ink);
box(hall-.052,arc+.052,step-.159,step+.143,entry-.188,entry+.279,dark);
viewWalls.push([hall,arc,entry-.063,entry+.291,step,roofY+.053]);

// The glass lobby sits well behind the two side walls. Four leaves,
// a continuous canopy and a separate row of upper windows frame it.
const face=11.56,hood=5.321,cap=7.198,gap=5.33;
const door=entrance({left:3,top:34,leaves:4,slot:0,glow:.939});
for(let i=0;i<4;i++){
  const a=axis+(i-2)*1.462,d=a+1.462;
  door(south(a,d,step+.018,step+2.649,entry+.309),i);
  quad(south(a,d,step+1.093,step+1.196,entry+.341),silver);
  quad(south(a,d,step+.018,step+.081,entry+.348),lead);
}
for(let j=-2;j<=2;j++){
  const k=axis+j*1.462;
  box(k-.046,k+.046,step-.019,step+2.754,entry+.123,entry+.395,steel);
}
box(axis-3.13,axis+3.13,step+2.667,step+2.788,entry+.094,entry+.418,cloud);
box(axis-.253,axis+.253,step+2.62,step+2.748,entry+.393,entry+.478,dark);
lit(south(axis-.013,axis+.043,step+2.651,step+2.691,entry+.489),'red');
for(const s of [-1,1]){
  const u=axis+s*4.123;
  const post=ellipse(u,face-.624,.441,.441,16);
  body(post,step-.142,hood+.069,ivory);
  prism(b,ellipse(u,face-.624,.475,.475,16),step-.012,step+.124,joint);
  prism(b,ellipse(u,face-.624,.461,.461,16),hood-.173,hood+.023,silver);
}
block(axis-gap,axis+gap,entry+.041,face,hood,cap,cloud,steel);
box(axis-gap-.083,axis-.614,hood+.019,cap-.052,face-.28,face+.032,vermilion);
box(axis-.613,axis+gap+.019,hood+.019,cap-.052,face-.274,face+.051,ivory);
box(axis-gap-.097,axis+gap+.103,cap-.103,cap+.034,face-.361,face+.085,steel);
viewWalls.push([axis-3.18,axis+3.18,entry,entry+.499,step,step+2.803],
  [axis-gap-.123,axis+gap+.134,entry,face+.219,hood-.043-.1,cap+.07]);
letters(b,'애니메이션',{x:axis-2.996,y:hood+.507,z:face+.057,h:.697,hex:ivory,weight:.119,depth:.098,track:.184});
letters(b,'박물관',{x:axis+1.971,y:hood+.507,z:face+.077,h:.719,hex:ruby,weight:.119,depth:.098,track:.281});
for(let i=0;i<11;i++){
  const u=axis-4.846+i*.969;
  box(u-.033,u+.033,hood-.043,hood+.026,entry+.149,face-.067,silver);
  if(i===10)break;
  for(const v of [8.406,9.941,11.071])
    lit(tile(u+.341,u+.571,v-.112,v+.109,hood-.024).reverse(),'warm');
}

// Five frames above the threshold. Stretch and squash an unmarked
// sphere through a bounce. A dark lower rail ties the frames together.
const reel=face-.284;
box(axis-4.629,axis+4.629,cap+.014,cap+.115,reel-.159,reel+.136,dark);
for(let i=0;i<5;i++){
  const u=axis+1.916*(i-2),t=i/4;
  const width=i===0||i===4?.378:.289,height=width>.31?.23:.332;
  const y=cap+.141+height+1.08*4*t*(1-t);
  rod([u,cap+.039,reel],[u,y,reel],.032,ink);
  const disc=(k,z,r=1)=>{
    const q=Math.PI*k/9;
    return [u+Math.cos(q)*width*r,y+Math.sin(q)*height*r,reel+z];
  };
  for(let j=0;j<18;j++){
    const a=disc(j,.093),d=disc(j+1,.093);
    quad([disc(j,-.093),disc(j+1,-.093),d,a],silver);
    quad([a,d,disc(j+1,.134,.621),disc(j,.134,.621)],ivory);
    lit([disc(j,.134,.621),disc(j+1,.134,.621),disc(j+1,.173,.069),disc(j,.173,.069)],'white');
    b.pushTri(0,disc(j,.173,.069),disc(j+1,.173,.069),[u,y,reel+.173],ivory);
    b.pushTri(0,disc(j+1,-.093),disc(j,-.093),[u,y,reel-.093],cloud);
  }
  const p=(i-.22)/4;
  if(i)rod([u-.884,y+2.31*(p*(1-p)-t*(1-t))-.132,reel],[u-.441,y-.051,reel],.04,ivory);
}
viewWalls.push([axis-4.623,axis+4.623,reel-.203,reel+.196,cap,cap+1.916]);

// An open rooftop frame, legible through its supports from the lake.
// The two rows give the venue name in plain lettering.
const sign=-21.259,southPost=10.882;
for(let j=0;j<2;j++){
  const v=southPost-j*2.381;
  for(let i=-2;i<=2;i++){
    const u=sign+i*1.818;
    box(u-.089,u+.089,roof-.34,top,v-.093,v+.091,steel);
    if(j)continue;
    rod([u,roof+.127,v-2.396],[u,top-.17,v],.067,joint);
    rod([u,top-.083,v-2.39],[u,top-.083,v],.073,steel);
    box(u-.211,u+.211,roof-.287,roof+.106,v-.214,v+.214,lead);
  }
  for(const y of [roof+.37,roof+1.982,roof+3.779,top-.071])
    box(sign-3.717,sign+3.717,y-.04,y+.038,v-.171,v+.151,dark);
}
for(let i=0;i<4;i++)for(let j=0;j<2;j++){
  const u=sign+(i-2)*1.818,v=southPost-j*2.38-.129;
  rod([u,roof+.327,v],[u+1.82,top-.121,v],.029,steel);
  rod([u,top-.121,v-.029],[u+1.82,roof+.327,v-.029],.029,steel);
}
letters(b,'ANIMATION',{x:sign,y:roof+2.438,z:southPost+.159,h:1.022,hex:ivory,weight:.16,depth:.183,track:.09});
letters(b,'MUSEUM',{x:sign,y:roof+.544,z:southPost+.159,h:1.338,hex:ruby,weight:.16,depth:.183,track:.104});

// A shop window and the recessed cafe face the planted end. The
// glass follows the angled wall between the wings.
function range(f,a,d,y,h,n,m,depth=.128){
  const w=(d-a)/n,t=(h-y)/m;
  for(let i=0;i<n;i++){
    const u=a+i*w;
    glass(panel(f,u,u+w,y,h,depth),1,m,(i*5+1)%50,4);
    rib(b,f,u-.037,u+.037,y-.062,h+.057,depth-.042,depth+.093,dark,{ends:false});
  }
  for(let j=0;j<=m;j++)rib(b,f,a,d,y+t*j-.067,y+t*j+.067,depth-.069,depth+.121,glassEdge);
}
const cafe=wallFrame(side[2],side[3]),north=wallFrame(side[3],side[0]),east=wallFrame(side[0],side[1]);
range(cafe,8.567,cafe.L-.228,1.517,5.928,13,2);
sheets(wallFrame(side[3],side[0]),1.529,cover-.14,11,9);
range(north,1.672,north.L-1.49,2.24,5.383,11,2,.246);
range(north,1.434,north.L-.841,7.411,cover-.548,13,2,.241);
range(east,.489,east.L-.347,2.433,6.352,15,2);
range(east,.489,east.L-.347,7.59,cover-.313,15,2);
rib(b,cafe,8.234,cafe.L,5.94,6.396,.037,1.73,steel);
for(let i=0;i<8;i++){
  const k=i*2.076+9.418;
  rib(b,cafe,k-.101,k+.101,6.219,cover-.127,.038,.216,lead);
  lit(panel(cafe,k+.114,k+.197,6.529,cover-.637,.118),'amber');
}
const rear=wallFrame([-9.57,-7.36],[arc,-7.36]);
range(rear,.072,rear.L-.047,2.363,6.05,11,2);
sheets(wallFrame([-9.57,-7.36],[arc,-7.36]),6.248,roofY,10,6);
for(const i of [0,1])sheets(wallFrame(link[i],link[i+1]),1.711,roofY-.109,4,10);
viewWalls.push([last-.423,last+.01,-24.117,-1.575,1.5,cover]);
viewWalls.push([last,hall,-24.384,-24.057,1.98,cover]);
const shadeWall=[[8.21,0],[cafe.L,0],[cafe.L,1.771],[8.21,1.771]].map(([k,r])=>{
  const [u,,v]=cafe.at(k,0,r);
  return [u,v];
});
viewColl.push(coll.length);
coll.push({pts:outward(shadeWall),low:5.932,h:6.411});

// Concentric pale bands are let into the central forecourt. The dark
// fill and rings lie on the same flat patch, clear of the ramp seams.
const centre=[.82,31.71],ring=(r,n=84)=>ellipse(...centre,r,r,n);
const surface=plaza+.027;
flat(b,ring(9.417),plaza+.011,dark);
flat(b,ring(.561,36),surface,ivory);
for(let j=0;j<6;j++){
  const a=1.093+j*1.479;
  flat(b,ring(a+.543),surface,bone,{holes:[ring(a)]});
}
const ramp=v=>step-Math.max(0,Math.min(1,(v-U)/(V-U)))*(step-plaza);
const pave=(a,d,p,q,h)=>[[a,ramp(q)+h,q],[d,ramp(q)+h,q],[d,ramp(p)+h,p],[a,ramp(p)+h,p]];
for(const [p,q,n] of [[entry,U,8],[U,V,13]]){
  for(let i=0;i<n;i++){
    const v=p+(q-p)*i/n,r=p+(q-p)*(i+1)/n;
    quad(pave(D,arc,v,v+.018,.013),joint);
    const k=axis-.313;
    quad(pave(k,k+.619,v+.017,r-.013,.022),0xd7a741);
    for(let j=0;j<3;j++){
      const u=k+.086+j*.178;
      quad(pave(u,u+.057,v+.057,r-.053,.03),0xf1c05e);
    }
  }
  for(let i=0;i<19;i++){
    const u=D+i*1.194;
    quad(pave(u,u+.028,p,q,.012),0x8e6b5e);
  }
}
quad(tile(axis-.313,axis+.306,V,22.242,surface),0xd7a741);
for(const [a,d] of [[-15.213,-9.16],[10.617,17.681]]){
  quad(tile(a,d,V+.02,W,plaza+.023),warm);
  for(let j=0;j<38;j++){
    const v=V+.246+j*.611;
    quad(tile(a,d,v,v+.024,plaza+.042),joint);
    if(j%4===0)quad(tile(a,d,v+.026,v+.147,plaza+.044),stone);
  }
}
// Keep the centre of the spiral and the routes between it and both
// columns free. Low seats face the plaza, with the taller trees set
// back towards the cafe and the short southern return.
function shrub(u,y,v,r,h,seed){
  addBlob(b,{x:u,y,z:v,rx:r,ry:h,rz:r*.871,midHex:[0x789b4b,0x6d893e,0x55804a,0x809647][seed%4],
    seed:13391+seed,sub:0,jit:.127});
}
function garden(u,v,y,w,d,seed,tree){
  const a=u-w/2,k=u+w/2,p=v-d/2,q=v+d/2;
  block(a,k,p,q,y-.334,y+.581,joint,stone);
  box(a-.023,k+.023,y+.553,y+.638,p-.021,q+.026,cloud);
  box(a+.149,k-.149,y+.62,y+.711,p+.151,q-.239,moss);
  for(let j=0;j<3;j++)box(a+.073,k-.085,y+.623,y+.708,q-.376+j*.148,q-.254+j*.148,0x94603a);
  for(let j=0;j<Math.floor(w/.647);j++)
    shrub(a+.394+.603*j,y+.916,v-.112,.46,.369+.281*random(),seed+j);
  if(!tree)return;
  const h=y+tree;
  for(let j=0;j<4;j++){
    const t=j*2.51,r=.721-j*.131;
    const end=[u+r*Math.cos(t),h-.622+j*.302,v+r*Math.sin(t)];
    rod([u,h-1.693+j*.19,v-.126],end,.076,0x754937);
    shrub(...end,1.006,.838,seed+j+2);
  }
  // The open space above a low seat is still open to a close camera.
  block(u-.111,u+.111,v-.236,v+.017,y+.589,h-.246,0x715243);
}
garden(-20.526,18.92,plaza,5.22,2.648,63,4.294);
garden(-11.848,21.293,plaza,3.292,1.267,73,0);
garden(-17.31,36.4,plaza,1.84,1.23,96,3.821);
garden(15.236,36.4,plaza,1.84,1.23,86,3.733);
garden(40.68,20.31,1.233,4.583,2.124,93,3.657);
garden(50.67,14.02,1.062,2.237,1.237,105,0);
garden(33.88,22.371,1.312,1.831,1.153,122,0);

// Recessed bollard lights in the sides of the raised beds.
for(const [u,v,y] of [[-20.526,20.25,plaza],[-11.848,21.931,plaza],
  [40.68,21.382,1.233],[50.67,14.645,1.062]]){
  for(const t of [-.66,.66]){
    box(u+t-.181,u+t+.181,y+.147,y+.376,v-.057,v+.038,dark);
    lit(south(u+t-.132,u+t+.132,y+.192,y+.314,v+.057),'warm');
  }
}

// A standing reel in the cafe garden. The scene is visible through
// the five gaps between spokes, including when the wheel is backlit.
const hub=[-11.89,plaza+1.964,21.194];
const point=(i,r,d)=>[hub[0]+r*Math.cos(i*Math.PI/15),hub[1]+r*Math.sin(i*Math.PI/15),hub[2]+d];
box(hub[0]-.317,hub[0]+.317,plaza+.65,plaza+.814,hub[2]-.18,hub[2]+.181,0x865527);
for(let j=0;j<30;j++){
  const k=j+1;
  for(const [r,t] of [[.074,.237],[1.078,1.223]]){
    quad([point(j,r,.162),point(j,t,.162),point(k,t,.162),point(k,r,.162)],0xb67e33);
    quad([point(k,r,-.162),point(k,t,-.162),point(j,t,-.162),point(j,r,-.162)],0xa57138);
    quad([point(j,t,-.162),point(k,t,-.162),point(k,t,.162),point(j,t,.162)],0x895128);
    quad([point(j,r,.162),point(k,r,.162),point(k,r,-.162),point(j,r,-.162)],warm);
  }
  if(j%6===0)rod(point(j,.176,0),point(j,1.155,0),.112,0xb57324);
}
viewWalls.push([hub[0]-1.24,hub[0]+1.24,hub[2]-.181,hub[2]+.181,plaza+.701,hub[1]+1.234]);

// Narrow dark cover strips follow the long roof seams. The ribs on
// top of the hall are visible through the open sign frame.
for(let i=0;i<16;i++){
  const j=i*2,a=arcAt(j,-1.157),d=arcAt(j+2,-1.157);
  const A=[a[0],-6.81],D=[d[0],-6.81];
  flat(b,[A,D,d,a],crown+.023,i%2?cloud:silver);
  rod([a[0],crown+.041,A[1]],[a[0],crown+.041,a[1]],.029,steel);
}
for(let i=0;i<8;i++){
  const u=hall+.643+i*3.042;
  quad(tile(u,u+.054,-6.735,entry-.73,roofY+.038),joint);
}
for(const v of [-19.781,-16.273,-12.775,-9.291])
  quad(tile(last+.691,hall-.774,v,v+.053,cover-.203),joint);

const far=[
  farBox(-29.29,-10.53,24.064,26.996,base,cover-base,'#8d969e',ry),
  farBox(-21.339,6.929,8.302,11.455,base,roof-base,'#d6d4cb',ry),
  farBox(-4.89,.021,24.79,14.63,base,roof-base,'#486782',ry),
  farBox(17.137,7.66,19.48,29.624,base,high-base,'#e0ded3',ry),
  farBox(32.42,4.86,11.24,23.82,base,high-base,'#d4372d',ry),
  farBox(40.713,-.494,5.39,12.682,base,high-base,'#c92e24',ry),
  farBox(45.01,-3.917,4.79,6.249,base,high-base,'#e0ded3',ry),
  farBox(axis,9.425,2*gap,4.27,hood,cap-hood,'#d6c9bf',ry),
  farBox(sign,southPost,7.449,.293,roof+.541,top-roof-.541,'#ba5c52',ry),
];
await writeOffice({id:'chuncheon-animation-museum',name,title:'Chuncheon Animation Museum',gu:'강원 춘천시',
  x,z,ry,dem:77.32,top,deck:roof,groundOffset:[...toWorld(axis,entry,ry),0],plan,
  coll,viewColl,viewWalls,plat,far,walls:far.map(()=>0),radius:91,
  treeRadius:24.57,treeOffset:toWorld(0,23.91,ry),excludeYards:true,preserveYardRows:true,
  ...facade,shareVertices:true,packColors:true,glassShadow:true,
  notes:'Original museum, paving and light maps by scripts/gen-chuncheon-animation-museum.mjs. OpenStreetMap contributors (ODbL), way 470513823. Estimated scale, cladding, ornament and grades. See audit/regional-landmarks/chuncheon-animation-museum.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-32.315,-13.621,16.13,'호숫가'],[-24.39,-1.04,16.27,'카페'],[-8.58,-1.14,13.84,'전시실'],
  [14.308,5.64,18.721,'회랑'],[29.23,6.22,16.192,'곡면'],[40.83,-.49,11.25,'별실'],
  [-54.36,28.383,5.669,'북쪽 보도'],[-51.633,-14.31,3.357,'후면 보도'],
  [-51.74,-29.77,6.588,'뒤뜰'],[-44.879,-33.426,5.609,'후면 통로'],
  [-21.79,49.592,4.884,'서쪽 보도'],[-12.816,60.632,7.461,'주차장 진입'],
  [-.41,55.81,8.317,'정문 길'],[14.347,60.48,9.888,'횡단 통로'],
  [29.283,55.105,13.621,'남쪽 길'],[44.23,55.162,13.178,'남쪽 광장'],
  [56.177,51.34,10.872,'연결로'],[60.874,26.619,10.861,'별관 보도'],
  [64.647,40.12,4.441,'보도 모서리'],[15.706,69.236,2.307,'진입로 끝'],[-8.183,52.071,2.818,'광장 모서리'],
]);
