// The Yanggakdo Hotel lobby. Local +Z faces the entrance and local -Z
// points towards the lift towers. All internal dimensions are estimates.
// Photos of the central floor and the two older booths are in NORTH_PHOTOS.md.
import { PI, sin, cos, tint, TEX } from './model-kit.mjs';

const pair=[-1,1],floor=.123,upper=5.037;
const milk=0xfff3da,limestone=0xe5d3b4,pale=0xeee3cd,sand=0xd4b38b,rose=0xc18c66;
const espresso=0x442e27,honey=0xd0a963,metal=0x8b7149,glass=0x445453,ash=0xb5aa98;
const brass=0xb0864c,wood=0x814528,walnut=0x5a3223,coal=0x252525;
const lamp=[[.405,.25],[.456,.25],[.456,.75],[.405,.75]];
// Dim stone and brass sample the painted station column in the same
// Pyongyang sheet. A single texel across a floor avoids stretching its
// mortar joints. No light objects or additional maps are needed.
function reflect(y){
  const p=[(160/256-.009)/.982,1-(y/256-.009)/.982];
  return [p,p,p,p];
}
const accent=reflect(194),diffuse=reflect(207),floorGlow=reflect(216.97),dark=reflect(236.96);
const shine=colour=>colour===espresso||colour===walnut?dark:colour===brass||colour===metal?accent:diffuse;
function block(m,x,z,w,d,y,t,c,top=c){
  m.box(x,z,w,d,y,t,c,0,1,1,top);
  m.rect(x,z,w,d,t,y);
}
function tile(m,x,z,w,d,y,c,lit){
  m.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c,lit?TEX.clock:0,lit);
}
function trim(m,x,z,w,d,y,t,c){
  const a=x-w/2,b=x+w/2,j=z-d/2,k=z+d/2;
  m.face([a,y,k],[b,y,k],[b,t,k],[a,t,k],c);
  m.face([a,y,j],[a,y,k],[a,t,k],[a,t,j],tint(c,.916));
  m.face([b,y,k],[b,y,j],[b,t,j],[b,t,k],tint(c,.971));
  tile(m,x,z,w,d,t,c);
}
function rectangle(m,x,z,w,y,t,c){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,TEX.clock,shine(c));
}
function bands(m){
  const x0=-.032,z0=-9.338;
  const p=(i,r)=>[x0+sin(i*PI/48)*r,.167,z0+cos(i*PI/48)*r];
  const rings=[3.411,3.694,4.031,4.527,5.35,6.024];
  const colours=[espresso,milk,rose,limestone,espresso];
  for(let k=1;k<rings.length;k++){
    for(let i=0;i<96;i++){
      const a=rings[k-1],b=rings[k];
      const c=tint(colours[k-1],1-((i*5+k*47)%11)*.006);
      m.face(p(i,a),p(i,b),p(i+1,b),p(i+1,a),c,TEX.clock,shine(colours[k-1]));
    }
  }
  // Clip a diagonal checkerboard to the inner ring.
  const size=.905;
  const xy=(x,z)=>[x0+size*(x-z),.171,z0+size*(x+z)];
  for(let i=-3;i<3;i++)for(let j=-3;j<3;j++){
    let box=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];
    for(let k=0;k<48&&box.length;k++){
      const a=PI*(k+.5)/24,cut=3.417*cos(PI/48);
      const side=([x,z])=>size*((x-z)*sin(a)+(x+z)*cos(a))-cut;
      const inside=[];
      for(let l=0;l<box.length;l++){
        const p=box[l],q=box[(l+1)%box.length],dp=side(p),dq=side(q);
        if(dp<=0)inside.push(p);
        if((dp>0)!==(dq>0)){
          const u=dp/(dp-dq);
          inside.push([p[0]+u*(q[0]-p[0]),p[1]+u*(q[1]-p[1])]);
        }
      }
      box=inside;
    }
    if(box.length<3)continue;
    // Fan from the tile centre. A fan from a clipped edge can collapse
    // to a line after the two centimetre position quantisation.
    const points=box.map(q=>xy(...q));
    const centre=points.reduce((v,p)=>v.map((u,k)=>u+p[k]/points.length),[0,0,0]);
    for(let k=0;k<points.length;k++){
      const p=points[k],q=points[(k+1)%points.length];
      if(Math.hypot(p[0]-q[0],p[2]-q[2])<.032)continue;
      m.tri(centre,q,p,(i+j)%2?0xb3795b:milk,TEX.clock,(i+j)%2?floorGlow:accent);
    }
  }
}
function paving(m){
  m.box(-3.28,-10.79,53.44,17.86,-.558,.031,sand);
  tile(m,-3.28,-10.79,53.44,17.86,floor,0xfff9ee,floorGlow);
  m.tread(-3.28,-10.79,53.44,17.86,floor);
  for(const s of pair){
    const w=s<0?22.988:16.439,x=s*(w/2+7.004);
    m.box(x,-.982,w,1.962,-.526,floor,limestone);
    m.tread(x,-.982,w,1.962,floor);
    tile(m,x,-1.156,w,1.507,.154,0xfff9ee,floorGlow);
    block(m,x,-.211,w,.434,.03,6.068,0x77746b);
    if(!m.near)continue;
    block(m,x,-.472,w,.146,.089,.86,espresso);
    for(let j=0;j<Math.floor(w/2.36);j++){
      const span=w/Math.floor(w/2.36),u=x-w*.5+(j+.5)*span;
      m.box(u,-.472,span-.141,.074,.912,5.55,0x4d5551,TEX.glass,span,4.508);
    }
  }
  block(m,-29.767,-9.853,.482,19.703,.072,6.076,pale);
  block(m,23.221,-9.853,.448,19.703,.072,6.076,pale);
  block(m,-3.28,-19.45,53.44,.512,-.091,12.164,limestone);
  if(!m.near)return;
  for(const x of [-27.84,13.581])rectangle(m,x,-19.144,x<0?3.352:18.491,.052,11.632,pale);
  for(const x of [-25.52,-21,14.17,18.751])tile(m,x,-9.706,.129,18.421,.153,rose);
  tile(m,-3.255,-2.457,52.932,.164,.153,espresso);
  bands(m);
}

// Diagonal lights lie under the existing metal roof. The last strip
// ends at the vent, just in front of the tower and its two shafts.
const roofHeight=z=>6.674+Math.max(0,-z-4.332)*.377;
function slopingCeiling(m){
  const back=-19.688,lip=-4.332;
  const y=(z,dy=0)=>roofHeight(z)-.738+dy;
  const outside=-29.54,end=22.992;
  const bands=42;
  m.loft(-3.28,lip/2,53.44,-lip,6.68,5.866);
  tile(m,-3.28,lip/2,53.44,-lip,5.931,limestone);
  if(!m.near){
    m.face([outside,y(lip),lip],[end,y(lip),lip],[end,y(back),back],[outside,y(back),back],milk);
    return;
  }
  for(let i=0;i<bands;i++){
    const z=lip+(back-lip)*(i+.5)/bands;
    m.loft(-3.28,z,53.44,(lip-back)/bands,roofHeight(z),y(z,-.04));
  }
  for(const x of [-29.514,22.985])m.face([x,5.877,lip],[x,5.877,back],[x,y(back,.052),back],[x,y(lip),lip],pale);
  const panel=(x0,x1,z0,z1,colour,dy=0,lit=false)=>{
    const p=(x,z)=>[x,y(z,dy),z];
    m.face(p(x0,z1),p(x1,z1),p(x1,z0),p(x0,z0),colour,lit?TEX.flame:0,lit?lamp:undefined);
  };
  const cols=12,rows=4,dx=(end-outside)/cols,dz=(lip-back)/rows;
  for(let k=0;k<cols;k++)for(let j=0;j<rows;j++){
    const x=outside+k*dx,z=lip-j*dz;
    const frame=(a,c,dy,lit=false)=>panel(x+a,x+dx-a,z-a,z-dz+a,c,dy,lit);
    frame(0,tint(pale,.974+.014*((k+2*j)%3)),.015);
    frame(.656,0xc4a27c,-.032);
    frame(.782,0xf3e0bb,-.073);
    frame(1.007,0x917661,-.109);
    frame(1.184,milk,-.146,true);
    const isRib=j%2===0;
    if(isRib){
      const u=x+dx-.388,v=z-.449;
      panel(u-.067,u+.067,v+.064,v-.064,milk,-.049,true);
    }
    // Sloping copper rails frame the squares in the soffit.
    if(j===0)m.beam([x,y(lip,-.105),lip],[x,y(back,-.105),back],.153,brass);
  }
  for(let i=0;i<rows;i++){
    const z=lip-dz*i;
    m.beam([outside,y(z,-.058),z],[end,y(z,-.058),z],.092,sand);
  }
  for(const z of [-.962,-3.731]){
    trim(m,-3.277,z,52.474,.232,5.694,5.947,pale);
    for(let i=0;i<25;i++){
      const x=-28.388+2.091*i;
      panel(x-.114,x+.114,z+.066,z-.066,milk,-.294,true);
    }
  }
}

// Shape the short English desk legend with the same stroke alphabet
// as the brass letters on the porch. It is a fixed sign in the model.
function lettering(m,alphabet,text,x,z,y,spacing){
  for(let i=0;i<text.length;i++){
    const dx=x+(i-(text.length-1)*.5)*spacing;
    const path=alphabet[text[i]]??({C:'6657170601105061',P:'00075766655404'})[text[i]];
    for(const line of path.split(' '))for(let k=3;k<line.length;k+=2){
      const h=spacing/9;
      const a=dx+(+line[k-3]-3)*h,b=y+line[k-2]*h;
      const u=dx+(+line[k-1]-3)*h,v=y+line[k]*h;
      const l=Math.hypot(u-a,v-b);
      if(!l)continue;
      const r=Math.max(.017,h*.48),p=r*(v-b)/l,q=r*(a-u)/l;
      m.face([a+p,b+q,z],[u+p,v+q,z],[u-p,v-q,z],[a-p,b-q,z],milk,TEX.flame,lamp);
    }
  }
}
function reception(m,alphabet){
  const dark=0x34251e;
  block(m,-13.187,-17.46,13.169,3.746,.048,4.426,dark);
  for(let i=0;i<4;i++){
    const x=-18.007+i*3.221;
    if(!m.near){
      m.box(x,-13.357,3.177,1.263,floor,1.28,walnut,0,1,1,honey);
      continue;
    }
    rectangle(m,x,-15.518,2.747,.191,4.152,0x79432e);
    rectangle(m,x,-15.481,2.537,.196,4.085,0x5c3727);
    for(let j=0;j<7;j++)rectangle(m,x,-15.431,2.445,1.441+j*.302,1.477+j*.302,brass);
    for(let j=-3;j<=3;j++){
      const u=x+j*.362;
      rectangle(m,u,-15.446,.031,1.464,3.286,brass);
      rectangle(m,u,-15.361,.142,2.778+j*.171,2.973+j*.171,sand);
    }
    m.frame(x,-13.357,0,()=>{
      block(m,0,0,3.177,1.263,floor,1.231,0x564333);
      m.box(0,0,3.259,1.32,1.226,1.315,0xe4c997);
      rectangle(m,0,.673,2.834,.305,1.209,sand);
      for(const h of [.421,.814])rectangle(m,0,.718,2.83,h,h+.103,brass);
      trim(m,-.511,0,.671,.211,1.311,1.369,coal);
      trim(m,-.511,0,.134,.086,1.36,1.546,ash);
      trim(m,-.511,0,.771,.093,1.508,1.94,coal);
      trim(m,.397,.206,.574,.387,1.315,1.384,0x354a53);
      tile(m,.397,.208,.488,.315,1.417,milk);
      tile(m,.381,.142,.271,.046,1.452,brass);
      m.disc(.987,.166,.094,1.315,1.431,brass,8);
      m.disc(.987,.166,.042,1.429,1.485,milk,6);
    });
  }
  m.box(-13.187,-12.351,4.761,.143,3.284,4.201,0x224e7c);
  if(m.near)lettering(m,alphabet,'RECEPTION',-13.187,-12.246,3.529,.469);
  for(const x of [-19.62,-6.712]){
    block(m,x,-12.682,.448,.476,.109,4.541,0x3f3932);
    m.box(x,-12.682,.492,.518,.344,.507,brass);
  }
}
function liftBank(m,alphabet){
  // The two black shafts follow the spacing of the silver fins on the
  // original tower. The doors are scenery.
  for(const s of pair){
    const x=s*3.092;
    block(m,x,-18.68,1.416,1.352,.092,11.279,0x2d3936);
    if(!m.near)continue;
    for(let j=0;j<6;j++){
      const h=.45+j*1.721;
      rectangle(m,x,-17.973,1.177,h,h+1.593,j%2?0x364644:0x43504d);
      rectangle(m,x,-17.934,1.332,h,h+.056,brass);
      rectangle(m,x,-17.894,.469,h+1.118,h+1.171,pale);
    }
    for(const u of pair)rectangle(m,x+.669*u,-17.936,.051,.375,11.185,ash);
    block(m,x,-18.382,1.659,1.089,.103,.996,espresso);
    for(let j=0;j<3;j++)rectangle(m,x,-17.774,1.655,.221+.239*j,.326+.239*j,brass);
  }
  block(m,0,-18.81,4.517,.989,.093,3.865,0x332f27);
  if(!m.near){
    for(const s of pair)rectangle(m,s*.995,-18.296,1.813,.143,3.363,honey);
    return;
  }
  for(const s of pair){
    const x=s*1.125;
    rectangle(m,x,-18.196,2.018,.227,2.976,brass);
    for(const u of pair){
      rectangle(m,x+u*.457,-18.132,.891,.224,2.902,0xbdb19d);
      rectangle(m,x+u*.457,-18.091,.673,.396,2.791,0xb2a697);
    }
    rectangle(m,x,-18.204,.295,3.107,3.326,0x7b3922);
    rectangle(m,x,-18.145,.115,3.163,3.232,milk);
  }
  rectangle(m,0,-18.875,4.228,4.364,10.813,0xddc8a8);
  rectangle(m,0,-18.826,3.312,6.371,9.787,0xf1e2c8);
  m.frame(0,-18.714,0,()=>{
    const oval=(a,w,h,t)=>[sin(a)*w,8.403+cos(a)*h,t];
    for(let k=0;k<36;k++){
      const a=k*PI/18,b=(k+1)*PI/18;
      m.face(oval(a,.704,.497,0),oval(a,.835,.594,0),oval(b,.835,.594,0),oval(b,.704,.497,0),honey,TEX.clock,accent);
    }
    for(let j=-1;j<=1;j++)rectangle(m,.282*j,.069,.186,8.131,8.176+(2-Math.abs(j))*.221,brass);
    for(let j=-1;j<=1;j++)rectangle(m,0,.048,1.682-.156*Math.abs(j),7.447+j*.125,7.513+j*.125,honey);
    rectangle(m,0,.064,3.971,5.624,6.669,0x90663a);
    rectangle(m,0,.098,3.802,5.689,6.607,0x5a4328);
    lettering(m,alphabet,'YANGGAKDO',0,.134,6.232,.347);
    lettering(m,alphabet,'HOTEL',0,.134,5.82,.307);
  });
}

// The mezzanine is reached beside the counter. Keep the floor over
// reception separate from the stairs and the hall below.
function mezzanine(m){
  const centre=-14.316,a=-24.061,n=30,w=3.166,depth=.353;
  const low=-3.355,edge=low-n*depth,step=(upper-floor)/n;
  block(m,-14.063,-15.799,16.789,6.594,upper-.543,upper-.052,sand);
  m.loft(-14.063,-15.799,16.789,6.594,upper,upper-.051);
  tile(m,-14.063,-15.799,16.789,6.594,upper,milk,floorGlow);
  m.box(-14.063,-12.484,16.828,.101,upper-.535,upper-.027,brass);
  // Stairs and guardrails remain solid before the detail stream arrives.
  // Each step needs just the tread and front riser in this mesh.
  if(!m.near){
    m.box(a,-16.523,3.224,5.156,upper-.512,upper,sand);
    for(let k=0;k<n;k++){
      const y=floor+(k+1)*step,z=low-(k+.5)*depth;
      tile(m,a,z,w,depth,y,milk);
      rectangle(m,a,z+depth*.5,w,y-step,y,honey);
    }
    for(const s of pair){
      const x=a+s*(w/2-.047);
      m.face([x,floor,low],[x,upper,edge],[x,upper+1,edge],[x,floor+1,low],wood);
    }
    m.box(-25.673,-16.49,.13,5.172,floor,upper+1.087,wood);
    rectangle(m,centre,-12.764,16.803,upper,upper+1.104,metal);
    for(const [x,z,d] of [[-5.846,-15.934,6.46],[-22.521,-13.354,1.197]])
      m.box(x,z,.142,d,upper,upper+1.104,metal);
    return;
  }
  for(const h of [-.412,-.143])rectangle(m,-14.063,-12.387,16.885,upper+h,upper+h+.071,0xe5d7ae);
  for(let i=0;i<15;i++){
    const x=-21.723+i*1.12;
    m.face([x-.065,upper-.572,-12.904],[x+.065,upper-.572,-12.904],[x+.065,upper-.572,-12.767],[x-.065,upper-.572,-12.767],milk,TEX.flame,lamp);
  }
  const start=-25.673;
  m.box(a,-16.523,3.224,5.156,upper-.512,upper-.019,sand);
  m.loft(a,-16.523,3.224,5.156,upper,upper-.512);
  tile(m,a,-16.523,3.182,5.136,upper,milk,floorGlow);
  for(let k=0;k<n;k++){
    const y=floor+(k+1)*step,z=low-(k+.5)*depth;
    m.box(a,z,w,depth,.036,y,sand,0,1,1,pale);
    m.tread(a,z,w,depth,y);
    tile(m,a,z,w,depth-.012,y+.022,milk,floorGlow);
    rectangle(m,a,z+depth*.5+.017,w,y-.064,y-.021,honey);
  }
  for(const u of pair){
    const x=a+u*(w/2-.047);
    for(const h of [.33,.981]){
      m.beam([x,floor+h,low],[x,upper+h,edge],.081,brass);
      if(u===-1)m.beam([x,upper+h,edge],[x,upper+h,-18.939],.081,brass);
    }
    for(let j=0;j<=n;j+=3){
      const z=low-j*depth,y=floor+j*step;
      m.box(x,z,.066,.066,y-.075,y+1.004,brass);
    }
    for(let j=0;j<n;j++)m.rect(x,low-(j+.5)*depth,.132,depth,floor+(j+1)*step+.971,.03);
  }
  m.rect(start,-16.49,.13,5.172,upper+1.087,.088);
  const balustrade=(x,z,w,angle)=>m.frame(x,z,angle,()=>{
    m.rect(0,0,w,.142,upper+1.104,upper-.059);
    const spans=Math.ceil(w/1.09);
    for(let k=0;k<=spans;k++)m.box(w*(k/spans-.5),0,.053,.068,upper,upper+1.093,brass);
    for(const h of [.168,.452,1.032])m.box(0,0,w,.084,upper+h,upper+h+.064,h===.452?ash:metal);
  });
  balustrade(centre,-12.764,16.803,0);
  balustrade(-5.846,-15.934,6.46,PI/2);
  balustrade(-22.521,-13.354,1.197,PI/2);
  for(let k=0;k<4;k++){
    const x=-19.163+3.545*k;
    trim(m,x,-18.773,3.147,.221,upper,upper+3.931,brass);
    trim(m,x,-18.609,2.948,.161,upper+.114,upper+3.754,walnut);
    rectangle(m,x,-18.484,2.682,upper+.236,upper+3.67,0xb9764e);
    rectangle(m,x,-18.424,.06,upper+.252,upper+3.649,brass);
    for(const u of pair)trim(m,x+u*.216,-18.354,.064,.071,upper+1.026,upper+1.841,honey);
  }
  trim(m,-13.961,-18.656,14.691,.441,9.175,9.469,brass);
  for(let k=0;k<11;k++){
    const x=-20.26+k*1.289;
    m.box(x,-18.532,.939,.56,9.459,9.642,walnut);
    m.ring(x,-18.507,.278,.243,9.568,.582,.395,9.895,k%2?0x40512a:0x506635,6);
  }
}

// Two independent wood booths. The photographs predate the lobby
// remodelling. They document the equipment but not the booths' location.
function businessCorner(m,alphabet){
  const x0=12.148,z0=-17.966,desk=.988;
  const beige=0xebd098,copper=0xb7763c,black=0x272828;
  const key=0x161918;
  m.frame(x0,z0,0,()=>{
    block(m,0,-.904,4.547,.391,.083,3.176,walnut);
    m.box(0,.289,4.631,2.835,3.061,3.311,wood);
    m.loft(0,.289,4.631,2.835,3.311,3.061);
    for(const u of [-2.184,0,2.184]){
      block(m,u,.313,.185,2.724,.119,2.997,wood);
      rectangle(m,u,1.711,.188,.136,3.277,copper);
      trim(m,u,1.739,.052,.048,.321,3.074,honey);
    }
    for(const s of pair)m.frame(s*1.092,0,0,()=>{
      if(!m.near){
        m.box(0,-.093,1.981,1.062,.1,desk,wood);
        m.box(-.047,1.107,.782,.724,.08,1.173,walnut);
        return;
      }
      rectangle(m,0,-.651,1.976,1.166,2.457,brass);
      rectangle(m,0,-.619,1.861,1.224,2.366,s<0?0x625842:0x796b4b);
      for(let j=-3;j<4;j++)rectangle(m,.253*j,-.582,.039,1.277,2.321,0x9a895f);
      m.box(0,.128,1.278,.253,2.914,3.063,milk);
      m.face([-.577,2.871,.256],[.577,2.871,.256],[.577,2.871,-.066],[-.577,2.871,-.066],milk,TEX.flame,lamp);
      trim(m,0,1.618,1.891,.122,2.726,3.255,espresso);
      lettering(m,alphabet,s<0?'INTERNET':'TEL',0,1.726,2.835,.236);
      block(m,0,-.093,1.981,1.062,.923,desk,wood);
      for(const x of [-.895,.895])block(m,x,-.102,.086,1.022,.082,.926,walnut);
      block(m,.658,-.084,.521,.916,.192,.929,s<0?0x513d2d:wood);
      rectangle(m,.658,.417,.434,.241,.844,walnut);
      for(const h of [.34,.583,.822])rectangle(m,.658,.463,.276,h,h+.041,brass);
      m.rect(-.047,1.107,.782,.724,1.173,.08);
      m.box(-.047,1.107,.739,.685,.548,.654,0xb48856);
      m.box(-.047,1.424,.731,.107,.599,1.294,wood);
      rectangle(m,-.047,1.517,.616,.712,1.197,0xb6875c);
      for(const u of pair)for(const v of pair)m.box(-.047+.297*u,1.107+.256*v,.067,.063,.123,.568,wood);
      tile(m,-.157,-.015,.977,.704,1.021,s<0?0xc6b39b:0xf7da8d);
      if(s===-1){
        // Workstation, keyboard, mouse and tower.
        trim(m,-.161,-.286,.375,.329,1.026,1.081,coal);
        trim(m,-.161,-.382,.126,.085,1.068,1.248,coal);
        trim(m,-.161,-.349,.779,.147,1.158,1.811,black);
        rectangle(m,-.161,-.242,.676,1.236,1.753,0x15262a);
        rectangle(m,-.161,-.187,.606,1.276,1.709,0x213034);
        rectangle(m,.104,-.194,.053,1.177,1.209,0x9eb167);
        trim(m,-.177,.143,.741,.311,1.026,1.089,key);
        for(let j=-1;j<2;j++){
          for(let k=-4;k<=4;k++)tile(m,-.182+k*.074,.121+j*.076,.05,.05,1.108,0x4c4945);
        }
        m.ring(.481,.143,.11,.157,1.028,.078,.112,1.124,black,8);
        m.box(.681,-.261,.421,.585,.993,1.759,black);
        for(let j=0;j<2;j++)rectangle(m,.681,.073,.306,1.528+.077*j,1.576+.077*j,0x574737);
        rectangle(m,.681,.078,.068,1.257,1.319,0x9c6635);
      }else{
        for(let j=0;j<12;j++){
          const x=-.641+j*.089;
          m.tri([x,1.02,.314],[x+.084,1.02,.314],[x+.043,1.02,.416],beige);
        }
        m.box(-.131,-.073,.614,.417,1.028,1.136,beige);
        m.box(-.013,-.282,.347,.124,1.114,1.214,0xc5a371);
        rectangle(m,-.01,-.193,.215,1.156,1.198,black);
        for(let i=-1;i<=1;i++)for(let j=-1;j<=2;j++){
          m.box(-.039+i*.085,-.073+j*.079,.056,.051,1.122,1.171,black);
        }
        m.box(-.337,-.08,.141,.491,1.172,1.239,beige);
        for(const v of [-.269,.121])m.box(-.337,v,.167,.117,1.129,1.234,beige);
        const cord=[[-.337,1.159,.133],[-.421,1.104,.374],[-.463,.943,.511],[-.428,.623,.533],[-.357,.548,.588],[-.314,.636,.557],[-.36,.869,.492]];
        for(let j=1;j<cord.length;j++)m.beam(cord[j-1],cord[j],.049,key);
      }
    });
  });
}

function palm(m,x,z,y,h){
  const a=[x,y+.488,z],b=[x+.157,y+.82*h,z-.042];
  m.beam(a,b,.139,0x855536,6);
  for(let i=0;i<11;i++){
    const t=i*2.4017,u=sin(t),v=cos(t),r=h*(.226+.067*(i%3));
    const tone=[0x496531,0x61783b,0x344a2f][i%3];
    const c=[b[0]+u*r*.484,b[1]+.122*h,b[2]+v*r*.484];
    const d=[b[0]+u*r,b[1]-(i%3===2?.135:-.024)*h,b[2]+v*r];
    for(const side of pair){
      const w=[c[0]+side*.147*v,c[1]-.105,c[2]-side*.147*u];
      m.tri(b,w,c,side===1?tone:tint(tone,.836));
      m.tri(d,c,w,tint(tone,side===1?1.124:.939));
    }
  }
}
function planter(m,x,z,r,scale,y=floor){
  if(!m.near){
    m.box(x,z,1.881*r,1.881*r,y,y+.887,walnut,0,1,1,0x486643);
    return;
  }
  m.ring(x,z,r*.739,r*.739,y,r,r,y+.656,walnut,10);
  m.disc(x,z,r+.042,y+.64,y+.719,brass,10);
  m.disc(x,z,r*.913,y+.716,y+.761,espresso,10);
  m.rect(x,z,1.881*r,1.881*r,y+.845,y-.017);
  palm(m,x,z,y,scale);
}
function azaleas(m,x,z,span,height){
  for(let i=0;i<26;i++){
    const t=2.39996*i,rad=Math.sqrt(i/26),u=sin(t),v=cos(t);
    const w=.392-(i%4)*.023;
    const a=x+span*rad*u,b=z+span*rad*v,y=height+.28+.525*(1-rad);
    m.ring(a,b,w,w*.917,height-.072,w*.767,w*.873,y,0x364b27,6,i%2?0x496421:0x5f7438);
    for(let k=0;k<3;k++){
      const dir=t+2*k;
      const x0=a+.159*sin(dir),z0=b+.161*cos(dir),h=y+.067*(k+1);
      const c=[0xae2d58,0xc25291,0xe3677a,0x9a284b][(i*5+k)%4];
      for(let j=0;j<5;j++){
        const ang=dir+j*PI*.4,px=sin(ang),pz=cos(ang);
        m.tri([x0,h-.066,z0],[x0+.141*px+.088*pz,h+.054,z0+.141*pz-.088*px],
          [x0+.146*px-.079*pz,h+.106,z0+.146*pz+.079*px],j%2?c:tint(c,.852));
      }
      m.tri([x0,h+.033,z0-.061],[x0+.065,h+.076,z0+.041],[x0-.059,h+.018,z0+.04],0xebc373);
    }
  }
}
function winterGarden(m){
  // Keep the centre of the floor pattern free. Its position relative
  // to the flowers changes between views of the hall.
  const x=7.953,z=-10.886;
  m.disc(x,z,1.726,.107,.431,0x745036,m.near?22:8);
  if(m.near)m.disc(x,z,1.774,.394,.487,brass,22);
  m.disc(x,z,1.628,m.near?.466:.417,.588,0x3b5025,m.near?22:8);
  m.rect(x,z,3.159,3.159,1.572,.05);
  if(m.near)azaleas(m,x,z,1.25,.572);
  else m.box(x,z,2.215,2.215,.563,1.167,0x376628,0,1,1,0xaa335a);
  for(const [x,z,r,h] of [[-20.898,-12.05,.667,3.597],[-26.958,-4.739,.65,4.135],
    [6.431,-17.311,.708,4.663],[20.651,-3.058,.643,4.25],[-5.458,-16.318,.559,3.278]])planter(m,x,z,r,h);
  planter(m,-7.244,-14.162,.561,3.19,upper);
  planter(m,-20.866,-17.35,.505,3.044,upper);
  if(!m.near)return;
  for(const s of pair){
    const x=s*3.083;
    for(let i=-2;i<=2;i++){
      const k=x+i*.316;
      m.ring(k,-18.348,.143,.256,.97,.231,.343,1.488+(i%2)*.067,i%2?0x425826:0x506732,7);
    }
  }
}
// A small seating area fits between the booths and the windows.
function seating(m,x,z){
  m.frame(x,z,0,()=>{
    const teal=0x35534f;
    tile(m,0,0,4.18,4.974,.151,0x873e2f,floorGlow);
    tile(m,0,0,3.881,4.68,.178,brass,diffuse);
    tile(m,0,0,3.611,4.421,.201,0x6e332e,dark);
    for(const s of pair)m.frame(0,s*1.596,s>0?PI:0,()=>{
      block(m,0,0,3.189,1.109,.127,.528,teal);
      if(!m.near)return rectangle(m,0,-.45,3.18,.527,1.132,teal);
      for(const t of pair){
        trim(m,t*1.488,.024,.236,1.182,.43,.824,0x446661);
        trim(m,t*1.488,.062,.202,1.131,.821,.898,wood);
        trim(m,t*.697,.151,1.322,.911,.492,.699,0x4a6a62);
        trim(m,t*.696,-.453,1.318,.361,.516,1.212,teal);
        trim(m,t*.696,-.256,1.237,.057,.724,1.157,0x56736b);
      }
      rectangle(m,0,.58,2.76,.358,.441,wood);
    });
    block(m,0,0,2.118,.881,.14,.532,wood);
    if(!m.near)return;
    m.box(0,0,2.376,1.083,.531,.644,walnut);
    tile(m,0,0,2.267,.977,.672,0xb79362,diffuse);
    for(const s of pair){
      const x=s*.716,z=s*.19;
      m.disc(x,z,.173,.673,.714,milk,10);
      m.ring(x,z,.073,.073,.711,.104,.107,.899,milk,9);
      m.disc(x,z,.085,.896,.925,0x573221,8);
      m.box(x+s*.125,z,.063,.056,.742,.862,pale);
      tile(m,-.119*s,.206*s,.428,.299,.714,milk);
      tile(m,-.121*s,.128*s,.324,.118,.752,s===1?teal:0xa05b3c);
    }
  });
}
function bellCart(m,x,z){
  m.frame(x,z,-.056,()=>{
    m.rect(0,0,2.037,1.055,2.216,.072);
    if(!m.near){
      m.box(0,0,2.037,1.055,.118,.519,brass);
      for(const s of pair)m.box(.89*s,0,.1,.935,.511,2.131,metal);
      return;
    }
    for(const s of pair)for(const side of pair){
      m.box(s*.798,side*.42,.205,.097,.132,.374,coal);
      m.box(s*.797,side*.42,.097,.207,.282,.421,metal);
    }
    m.box(0,0,2.117,1.097,.387,.489,brass);
    tile(m,0,0,1.998,.964,.526,0x872f22);
    for(const s of pair){
      const v=s*.449;
      m.beam([s*.954,1.062,-.442],[s*.954,1.062,.448],.063,metal);
      for(const t of pair){
        m.beam([t*.967,.463,v],[t*.967,1.828,v],.071,brass);
        m.beam([t*.967,1.81,v],[t*.594,2.191,v],.071,brass);
      }
      m.beam([-.606,2.176,v],[.606,2.176,v],.066,brass);
    }
    for(const x of [-.532,.532])m.beam([x,2.171,-.461],[x,2.171,.46],.059,brass);
    for(const [a,h,c] of [[-.432,1.269,0x6a3223],[.461,1.548,0x37373b]]){
      m.box(a,.052,.746,.441,.494,h,c);
      m.box(a,.045,.289,.105,h+.079,h+.127,wood);
      for(const s of pair){
        m.box(a+s*.094,.046,.066,.081,h-.036,h+.106,wood);
        m.box(a+s*.221,.055,.059,.509,.488,h+.037,brass);
      }
      rectangle(m,a-.164,.323,.125,h-.206,h-.034,milk);
    }
  });
}
function teaLounge(m){
  seating(m,18.853,-13.513);
  seating(m,18.853,-6.142);
  bellCart(m,-13.257,-6.045);
  bellCart(m,-16.115,-6.045);
  if(!m.near)return;
  const x=18.54;
  trim(m,x,-18.826,6.664,.352,.136,4.151,wood);
  rectangle(m,x,-18.617,6.196,.408,3.975,brass);
  rectangle(m,x,-18.576,5.928,.573,3.738,0x83a4ad);
  for(let i=0;i<3;i++){
    const v=-18.53+i*.055,y=.657+i*.081;
    const hill=j=>[x-2.938+j*.245,y+1.397-i*.306+.131*cos(j*3.607+i)+.351*sin(i+j*.452)+.38*(i===0?sin(j*.189):0),v];
    for(let j=0;j<24;j++){
      const a=hill(j),b=hill(j+1);
      m.face([a[0],y,v],[b[0],y,v],b,a,[0x879291,0x617e79,0x476058][i],TEX.clock,floorGlow);
    }
  }
  for(let k=0;k<14;k++){
    const c=[x+1.637,3.166,-18.495],p=a=>[c[0]+.227*sin(a),c[1]+.227*cos(a),c[2]];
    m.tri(c,p(k*PI/7),p((k+1)*PI/7),0xf8d493,TEX.clock,accent);
  }
}
export function hotelAtrium(m,alphabet){
  paving(m);
  slopingCeiling(m);
  reception(m,alphabet);
  liftBank(m,alphabet);
  mezzanine(m);
  businessCorner(m,alphabet);
  winterGarden(m);
  teaLounge(m);
}
