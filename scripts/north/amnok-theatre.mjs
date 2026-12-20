// Provincial art theatre at the far end of the avenue in Sinuiju.
// +Z faces the station. The measured map wings and published 4.5 m bays
// anchor the elevations. Hidden returns, ornament and planting are estimates.
import { TEX, PI, TAU, tint } from './model-kit.mjs';

const { sin, cos, abs, hypot, min, max, round }=Math;
const pearl=0xeae6dc, cream=0xd9d8cd, bone=0xc4c5bf, silk=0xf0eee3,
  sill=0x979d99, stone=0x828984, graphite=0x4f5551,
  strip=0x217366, lip=0x469887, bronze=0x765435, brass=0xc69654,
  gold=0xf3c567, pale=0xffe7a4, white=0xffffff;
const both=[-1,1], stage=2.46, faceZ=49.84, startZ=45.56;

// The atlas has a .009 guard band at both ends of every cell.
function swatch(cell,x,y,r,b) {
  const map=(i,j)=>[(i-2.304)/251.392,1-(j-2.304)/251.392];
  return [cell,[map(x,b),map(r,b),map(r,y),map(x,y)]];
}
const dancers=both.map((s,i)=>swatch(TEX.ivy,5+74*i,5,73+74*i,251));
const door=swatch(TEX.ivy,152,5,252,130),fanlight=swatch(TEX.ivy,152,137,252,173),
  sidelight=swatch(TEX.ivy,152,181,252,251);
const sky=both.map(s=>swatch(TEX.arch,s<0?7:249,4,s<0?249:7,130));
const coffers=swatch(TEX.arch,5,138,163,185),mesh=swatch(TEX.arch,6,194,163,250),
  grille=swatch(TEX.arch,174,139,251,219),gilt=swatch(TEX.arch,182,233,200,245),
  light=swatch(TEX.arch,223,234,245,246);
const casements=[5,89].map(y=>swatch(TEX.dorm,4,y,184,y+77)),
  ashlar=swatch(TEX.dorm,192,5,251,164),pavers=swatch(TEX.dorm,4,173,124,251),
  relief=swatch(TEX.dorm,133,173,251,251);

function panel(m,x,z,w,y,t,c,patch=[]) {
  const l=x-w*.5,r=x+w*.5;
  m.face([l,y,z],[r,y,z],[r,t,z],[l,t,z],c,...patch);
}
function slab(m,x,z,w,d,y,c,patch=[]) {
  const l=x-w*.5,r=x+w*.5,a=z-d*.5,b=z+d*.5;
  m.face([l,y,b],[r,y,b],[r,y,a],[l,y,a],c,...patch);
}
// A horizontal course, optionally closing the coping and soffit. Neighbouring
// courses have no internal coincident faces. Front is the +Z edge.
function course(m,x,z,w,d,y,t,c,top,bottom,patch=[]) {
  const l=x-w*.5,r=x+w*.5,a=z-d*.5,b=z+d*.5;
  const p=[[l,y,b],[r,y,b],[r,y,a],[l,y,a]];
  for(let i=0;i<4;i++){
    const j=(i+1)&3;
    m.face(p[i],p[j],[p[j][0],t,p[j][2]],[p[i][0],t,p[i][2]],c,...patch);
  }
  if(top!=null)slab(m,x,z,w,d,t,top);
  if(bottom!=null)slab(m,x,z,w,d,y,bottom);
}
// Projecting front moulding without a buried back face.
function ledge(m,x,z,w,d,y,t,c,top=c,base=tint(c,.68),patch=[]) {
  panel(m,x,z,w,y,t,c,patch);
  for(const s of both){
    const a=x+s*w*.5;
    m.face([a,y,z],[a,y,z-d],[a,t,z-d],[a,t,z],tint(c,.94));
  }
  if(top!=null)slab(m,x,z-d*.5,w,d,t,top);
  if(base!=null)slab(m,x,z-d*.5,w,d,y,base);
}
function seam(m,x,z,w,y,t,c){panel(m,x,z,w,y,t,c);}
function stripes(m,x,z,w,y,t,c,n) {
  const dx=w/n;
  for(let i=0;i<n;i++)panel(m,x-w*.5+dx*(i+.5),z,dx,y,t,i%2?tint(c,.978):c,ashlar);
  for(let i=1;i<n;i++)seam(m,x-w*.5+dx*i,z+.026,.038,y,t,tint(c,.66));
}
function wingWindows(m,z,count,levels,base,bay,rear) {
  // Four visible floors address the front and five face the rear.
  for(let k=0;k<levels;k++){
    const y=base+5.4*k;
    for(let i=0;i<count;i++){
      const x=bay*(i-(count-1)*.5),wide=bay*.714;
      if(rear&&count===13&&k===0&&abs(x)<7.45){
        const span=wide*.86;
        panel(m,x,z+.141,span+.42,.50,4.26,0x686359);
        panel(m,x,z+.178,span,.56,3.58,0xc3beb2,door);
        panel(m,x,z+.073,span,3.62,4.02,0xe0d5ca,fanlight);
        if(m.near) {
          ledge(m,x,z+.78,span+.53,.84,4.16,4.34,bone);
          for(const s of both)ledge(m,x+s*(span*.5+.13),z+.31,.2,.357,.38,4.12,cream);
          ledge(m,x,z+.227,span+.42,.263,-1.18,.516,sill);
        }
        continue;
      }
      const narrow=rear||i===0||i===count-1;
      const glassH=narrow?2.75:3.28;
      panel(m,x,z+.045,wide,y,y+glassH,narrow?0xe2e1d9:white,casements[(i+k+Number(rear))&1]);
      if(!m.near)continue;
      const d=narrow?.216:.265;
      ledge(m,x,z+d+.09,wide+.38,d+.135,y-.14,y+.036,bone,pearl);
      if(!rear)for(const s of both)ledge(m,x+s*(wide*.5+.067),z+d,.126,d+.03,y-.012,y+glassH+.064,pearl);
      ledge(m,x,z+d+.034,wide+.4,d+.08,y+glassH+.024,y+glassH+.21,cream,bone);
      if(!narrow){
        ledge(m,x,z+.134,wide-.06,.17,y+glassH-.97,y+glassH-.894,bone);
        for(const s of both)seam(m,x+s*wide/6,z+.08,.067,y+.13,y+glassH-.07,0xa09a89);
      }
    }
    if(m.near&&k!==levels-1){
      const h=y+3.9;
      ledge(m,0,z+.164,bay*count+.56,.18,h,h+.17,bone,pearl);
      seam(m,0,z+.06,bay*count+.5,h-.134,h-.015,sill);
    }
  }
  if(m.near){
    for(const s of both){
      const x=s*(count*bay*.5-.125),a=.388,high=base+(levels-1)*5.4+3.38;
      ledge(m,x,z+.286,a,.316,-.68,high+.234,pearl);
      ledge(m,x,z+.344,a+.158,.394,high+.127,high+.458,bone);
    }
  }
}
function roof(m,x,z,w,d,y,c,parapet) {
  course(m,x,z,w,d,y,y+.37,bone,c);
  course(m,x,z,w+.45,d+.45,y+.32,y+.61,pearl,cream,stone);
  course(m,x,z,w+.54,d+.54,y+.61,y+.78,strip,parapet);
  if(!m.near)return;
  // Metal weathering lines over the inset roof. Roof uses one broad face.
  const n=round(w/2.7);
  for(let i=1;i<n;i++)slab(m,x-w/2+i*w/n,z,.045,d-.9,y+.814,tint(parapet,.84));
  for(let i=0;i<2;i++)for(const s of both){
    const q=(i?w:d)*.5-.477;
    course(m,x+(i?s*q:0),z+(i?0:s*q),i?.3:w-1.411,i?d-1.49:.3,y+.74,y+.985,bone,lip);
  }
}
function house(m) {
  // Stepped side returns follow the reversals in the mapped 100 m footprint.
  const a=[ // width, back, front, eave level, wall, upper surface
    [60,-50.78,-30.85,26.79,0xd8d6c9,0xb4b7ad],
    [71.08,-31.19,21.15,21.86,0xdcd9cd,0xb9bcb3],
    [60.42,20.81,startZ,22.675,0xdad9ce,0xb3b8b1]
  ];
  for(const [i,[w,b,f,h,c,r]]of a.entries()){
    const d=f-b,z=(f+b)*.5;
    course(m,0,z,w,d,-3.42,h,c,r);
    course(m,0,z,w+.34,d+.18,-3.58-i*.06,1.18+i*.09,sill,bone);
    m.rect(0,z,w+.49,d+.18,h+.84);
    roof(m,0,z,w+.26,d+.17,h,c,r);
    for(const s of both)m.frame(w*.5*s,z,-s*PI/2,()=>{
      const count=[4,11,5][i],ys=i===0?5:4;
      wingWindows(m,0,count,ys,i===0?1.54:1.72,4.5,i===0);
      if(m.near){
        for(const sign of both) {
          const side=sign*(d/2-.34);
          ledge(m,side,.229,.42,.265,1.1,h+.13,cream,bone);
          // Roof drains with metal hoppers and collars.
          const x=sign*(d/2-.83);
          m.disc(x,.23,.095,-1.19,h-.34,0x798e87,6);
          course(m,x,.23,.32,.33,h-.37,h-.05,strip,lip,sill);
          for(let y=1.74;y<h-1;y+=5.4)course(m,x,.23,.261,.246,y,y+.104,0x91a59f,bone);
        }
      }
    });
  }
  m.frame(0,-50.78,PI,()=>wingWindows(m,0,13,5,1.54,4.5,true));
  if(m.near)for(const s of both){
    // Stone reliefs on the short shoulders between the wings.
    for(const z of [-31.19,21.15])m.frame(32.93*s,z,z<0?PI:0,()=>{
      for(let f=0;f<4;f++){
        const y=1.94+5.4*f;
        ledge(m,0,.2,3.28,.26,y,y+3.26,0xafa996,cream);
        panel(m,0,.244,2.87,y+.25,y+3.02,white,relief);
      }
      ledge(m,0,.34,4.54,.36,20.74,21.02,bone);
    });
  }
  // Higher central volume and the distant stepped ribs above the front eave.
  const w=37.86,d=49.662,cz=-6.04,b=cz-d/2,f=cz+d/2;
  course(m,0,cz,w,d,21.75,29.02,0xd6d3c5);
  course(m,0,cz,w+.37,d+.42,28.39,28.86,pearl,cream,stone);
  course(m,0,cz,w+.68,d+.68,28.88,29.14,strip,0x8a9c92,bone);
  for(const side of both){
    for(const [x,y]of [[17.96,30],[14.32,29.72],[11.97,29.68],[2.01,29.65]]){
      course(m,x*side,f-.08,x>17?1.34:.78,1.22,22.37,y,cream,pearl);
      if(m.near)course(m,x*side,f-.08,x>17?1.47:.898,1.342,y-.23,y+.006,bone);
    }
    // Two triplets of small dark lights in the older avenue view.
    for(const pos of [8.54,10.86,13.23]) {
      const x=side*pos;
      panel(m,x,f+.082,1.382,25.326,27.826,0x817c67,grille);
      if(m.near){
        ledge(m,x,f+.292,1.634,.327,25.176,25.381,bone,pearl);
        ledge(m,x,f+.243,1.644,.28,27.771,27.952,cream);
      }
    }
    if(m.near)m.frame(w/2*side,cz,-side*PI/2,()=>{
      for(let j=0;j<11;j++){
        const x=4.3*(j-5);
        ledge(m,x,.31,.68,.357,22.04,28.5,pearl,bone);
        if(j===10)continue;
        const v=x+2.15;
        panel(m,v,.08,2.33,25.2,27.08,0xabaeaa,grille);
        ledge(m,v,.29,2.52,.325,25.07,25.26,cream);
        ledge(m,v,.23,2.52,.265,27.05,27.2,bone);
      }
    });
  }
  if(m.near){
    for(const s of both){
      course(m,0,cz+s*(d*.5-.61),w-2,.28,29.08,29.41,0x879189,lip);
      course(m,s*(w*.5-.61),cz,.28,d-1.77,29.08,29.38,0x879189,lip);
    }
    for(let j=-5;j<=5;j++)slab(m,3.24*j,cz,.063,d-1.53,29.19,0x687e78);
    for(let i=0;i<5;i++)slab(m,0,b+5+10*i,w-1.55,.065,29.22,0x788985);
  }
}


// Paths for the eight gold characters on the blue glass. Coordinates are
// on a hundred-unit em. The faces are baked so the sign needs no font.
function lettering(m){
  const ring=(x,y,a,b,n=m.near?20:12)=>Array.from({length:n},(_,i)=>[x+a*cos(i*TAU/n),y+b*sin(i*TAU/n)]);
  const chars=[
    // 평
    [[6,9,49,9],[6,46,49,46],[17,13.5,17,41.5],[38,13.5,38,41.5],
      [82,3,82,55],[56,17,77.5,17],[56,36,77.5,36],ring(49,77,27,15.6)],
    // 안
    [ring(28,29,20,21),[70,3,70,61],[74.5,28,94,28],[18,62,18,91,87,91]],
    // 북
    [[20,3,20,35,80,35,80,3],[24.5,17,75.5,17],[4,50,96,50],[50,54.5,50,66.5],[17,71,80,71,80,96]],
    // 도
    [[84,11,18,11,18,50,84,50],[50,54.5,50,80.5],[4,85,96,85]],
    // 예
    [ring(24,46,17,25),[64,9,64,87],[87,4,87,94],[48,30,59.5,30],[48,58,59.5,58]],
    // 술
    [[16,30,50,5,84,30],[4,42,96,42],[50,46.5,50,55.5],[17,60,81,60,81,77,18,77,18,94,84,94]],
    // 극
    [[17,8,80,8,80,37],[5,50,95,50],[17,67,80,67,80,95]],
    // 장
    [[4,9,52,9],[6,49,28,17,50,49],[71,3,71,55],[75.5,27,94,27],ring(47,77,27,15.6)]
  ];
  // A mitered ribbon with edges of real depth. Keep the thinner strokes at
  // least five packed centimetre pairs wide, including in the distant model.
  function ribbon(points,width,closed,front,depth,tone=gold,caps=true) {
    const len=points.length;
    const edge=(i,j)=>{
      const [a,b]=points[(i+len)%len],[x,y]=points[(j+len)%len],d=hypot(a-x,b-y);
      return [(b-y)/d,(x-a)/d];
    };
    const strip=points.map(([x,y],i)=>{
      const [a,b]=!closed&&!i?edge(i,i+1):edge(i-1,i);
      const [u,v]=!closed&&i===len-1?edge(i-1,i):edge(i,i+1);
      const d=.5*width/max(.45,1+a*u+b*v);
      return both.map(s=>[x+(a+u)*s*d,y+(b+v)*s*d,front]);
    });
    const back=([x,y,z])=>[x,y,z-depth];
    for(let i=0;i<(closed?len:len-1);i++){
      const [a,b]=strip[i],[c,d]=strip[(i+1)%len];
      m.face(a,c,d,b,tone,...gilt);
      if(!m.near)continue;
      for(const [u,v] of [[a,c],[d,b]]){
        const k=(v[0]-u[0])/hypot(v[0]-u[0],v[1]-u[1]);
        m.face(u,v,back(v),back(u),k<-.44?pale:k>.44?bronze:brass);
      }
      if(caps&&!closed&&i===0)m.face(b,a,back(a),back(b),brass);
      if(caps&&!closed&&i===len-2)m.face(c,d,back(d),back(c),bronze);
    }
  }
  for(let j=0;j<chars.length;j++)for(const [k,strokes] of chars[j].entries()){
    const closed=Array.isArray(strokes[0]);
    const xy=closed?strokes:Array.from({length:strokes.length/2},(_,i)=>strokes.slice(i*2,2*i+2));
    const p=xy.map(([x,y])=>[(j-3.5)*1.59+(x-50)*.0131,12.37+(50-y)*.0122]);
    ribbon(p,.112,closed,faceZ+.309+k*.024,.191+k*.024,0xf3c268,false);
  }
  // Stylised lyre-shaped gold device, with shaded scrolls, a foot and strings.
  const z=faceZ+.47;
  for(const s of both){
    const stroke=(p,w,d=0,c)=>ribbon(p.map(([x,y])=>[s*x,y]),w,false,z+d,.325+d,c);
    stroke([[.1,14.76],[.56,14.95],[1.03,15.31],[1.24,15.82],[1.12,16.34],[.86,16.58],[.81,16.88],[.95,17.1],[1.09,17.02]],.176,s*.019);
    stroke([[.48,16.5],[.12,16.96],[.04,17.58]],.169,.077*s);
    stroke([[.21,16.94],[.55,17.12],[.86,17.08]],.096,.133*s,brass);
    stroke([[.47,14.95],[.55,15.13],[.39,15.59],[.34,16.02]],.117,.075,gold);
    if(m.near){
      for(let i=1;i<=3;i++)stroke([[i*.2,15.11+.072*i],[i*.21,16.56-.02*i]],.045,-.196+i*.024,pale);
      stroke([[.63,15.2],[1.04,15.85],[.89,16.19],[.69,16.11],[.71,15.92]],.079,-.047,pale);
    }
  }
  ribbon([[0,15.06],[0,17.03]],.16,false,z+.12,.44,pale);
  ribbon([[-.76,16.53],[.76,16.53]],.104,false,z+.15,.29,gold);
  ribbon([[-.69,15.02],[.69,15.02]],.147,false,z+.18,.38,gold);
  ribbon([[-.61,14.77],[.61,14.77]],.201,false,z+.203,.42,brass);
  ribbon(ring(0,17.56,.18,.18,m.near?14:8),.137,true,z+.143,.39,gold);
  if(m.near) {
    // Shadowed bronze mounts visible obliquely below the raised type.
    for(let j=0;j<8;j++)for(const a of both)course(m,(j-3.5)*1.59+a*.24,faceZ+.091,.103,.16,12.268,12.372,bronze,brass);
    course(m,0,faceZ+.191,.122,.144,14.78,17.61,bronze,brass,bronze);
  }
}
function front(m){
  // The low soffit over the open passage, then the glass upper wall.
  const back=startZ-.22;
  const depth=faceZ-back;
  course(m,0,(faceZ+back)/2,49.5,depth,7.78,21.68,0x687f85,null,0xb9b6a9);
  m.rect(0,(faceZ+back)/2,49.57,depth,23.8,7.78);
  for(const [j,s]of both.entries()){
    panel(m,s*12.375,faceZ+.04,24.75,8.08,20.85,white,sky[j]);
    const x=s*27.31;
    course(m,x,47.82,4.98,5.56,2.395,20.37,cream,silk);
    m.rect(x,47.96,5.25,5.72,20.48);
    // Recessed mosaics and a deeper, bevelled stone surround.
    ledge(m,x,50.73,3.94,.18,3.26,17.98,sill,bone);
    panel(m,x,50.775,3.56,3.46,17.7,white,dancers[j]);
    if(m.near){
      for(const sign of both){
        ledge(m,x+sign*2.158,50.992,.566,.415,2.97,19.98,cream,pearl,sill,ashlar);
        ledge(m,x+sign*1.817,50.87,.071,.153,3.44,17.76,brass);
      }
      ledge(m,x,51.02,4.764,.452,17.95,20.13,bone,silk,sill,ashlar);
      ledge(m,x,51.03,4.85,.466,2.43,3.39,bone,cream,sill,ashlar);
      ledge(m,x,50.818,3.61,.135,17.71,17.867,brass);
      ledge(m,x,50.84,3.62,.19,3.371,3.465,silk);
      ledge(m,x,50.86,4.88,.311,20.168,20.426,pearl);
      for(let i=0;i<4;i++){
        const a=x+(i-1.5)*.84;
        slab(m,a,50.855,.28,.162,17.917,white,light);
      }
      // The inner stone faces close the ends of the colonnade.
      m.frame(s*24.802,47.717,s*PI/2,()=>{
        ledge(m,0,.094,3.413,.142,2.615,7.571,pearl,bone,sill,ashlar);
        ledge(m,0,.114,2.811,.086,3.401,6.686,bronze,brass);
        panel(m,0,.151,2.591,3.55,6.53,white,grille);
        ledge(m,0,.191,2.243,.112,4.357,5.756,bone,pearl,brass,relief);
        ledge(m,0,.296,2.942,.243,6.631,6.892,bronze,brass);
        slab(m,0,.213,2.582,.132,6.573,silk,light);
      });
      // Vertical aluminium joints follow the 44 photographed blue and white strips.
      for(let i=1;i<=22;i++){
        const u=(i===22?.014:24.75-i*1.125)*s;
        if(i===22&&s<0)continue;
        ledge(m,u,faceZ+.105,.056,.101,8.062,20.874,0x658997,0xb8d0d1);
      }
    }
  }
  if(m.near){
    for(let i=1;i<7;i++){
      const y=8.08+i*(20.85-8.08)/7;
      ledge(m,0,faceZ+.078,49.218,.094,y-.018,y+.018,0x658897);
    }
    for(const s of both){
      const x=s*24.757;
      ledge(m,x,faceZ+.144,.081,.169,7.984,20.884,0x9ea9a6);
    }
  }
  lettering(m);
  // Cantilevered cornice with green flashing and a repeat of pale granite panels.
  course(m,0,48.16,50.23,5.16,20.766,21.242,0x62716e,bone,sill);
  course(m,0,48,57.27,6.33,21.148,21.816,cream,pearl,sill);
  course(m,0,48.41,58.5,7.34,21.758,22.289,bone,silk,0x74786f);
  course(m,0,48.367,60.34,7.69,22.199,22.562,pearl,cream,0x87887c);
  course(m,0,48.005,61.48,8.892,22.53,23.904,0xe4e3dc,0xb1b8ac,sill);
  course(m,0,48.41,61.679,8.364,23.846,24.21,strip,lip,sill);

  if(m.near){
    stripes(m,0,52.506,61.45,22.642,23.862,white,47);
    seam(m,0,52.503,61.32,22.57,22.626,silk);
    ledge(m,0,52.63,61.76,.258,23.785,23.875,0x70b29c,lip);
    for(const s of both){
      course(m,s*27.03,48.325,1.17,5.19,20.345,21.191,0xd9d8cd);
      course(m,s*27.014,49.213,1.412,3.766,20.664,20.988,pearl,bone,sill);
      const px=27.13*s;
      slab(m,px,50.59,.794,.559,20.637,white,light);
    }
    for(let j=0;j<15;j++){
      const x=(j-7)*3.806;
      slab(m,x,51.655,3.77,.721,21.727,0xd4cfc1,coffers);
    }
    for(let j=0;j<5;j++)slab(m,0,45.898+j*1.337,58.82,.041,24.254,0x357868);
  }
  course(m,0,50.034,49.942,1.056,7.673,8.209,pearl,bone,sill);
  // Columns have bronze-footed stone bases and support a seven-bay canopy.
  for(let i=0;i<12;i++){
    const x=(i-5.5)*4.5,z=50.411;
    const w=1.037;
    course(m,x,z,w,1.209,stage-.04,7.812,pearl,null,null,ashlar);
    m.rect(x,z,1.273,1.39,7.82);
    if(m.near){
      course(m,x,z,1.23,1.35,stage-.04,stage+.163,stone,bone);
      course(m,x,z,1.164,1.314,stage+.136,stage+.438,bone,silk);
      course(m,x,z,1.135,1.335,7.112,7.392,bone,pearl,sill);
      course(m,x,z,1.312,1.429,7.351,7.792,cream,pearl,sill);
      for(const s of both)seam(m,x+.427*s,51.055,.047,2.97,7.068,0xbabcb7);
    }
  }
  course(m,0,51.632,32.647,3.918,7.483,8.29,cream,0xbabeb5,0x89887d);
  course(m,0,51.508,32.874,4.404,8.162,8.501,pearl,cream,0x9d9f99);
  course(m,0,51.548,32.98,4.557,8.454,8.552,0xafae9c,0xc6c5ba);
  m.rect(0,51.652,32.97,4.353,8.58,7.483);
  if(m.near) {
    stripes(m,0,53.636,32.463,7.588,8.195,white,22);
    ledge(m,0,53.708,32.738,.229,7.431,7.541,0x8d734b);
    for(let i=-3;i<=3;i++){
      const x=i*4.5;
      ledge(m,x,53.764,3.952,.209,7.455,7.73,cream,silk,bronze);
      seam(m,x,53.808,3.729,7.478,7.554,brass);
      slab(m,x,53.166,3.49,.869,7.411,silk,coffers);
      slab(m,x,51.894,3.183,1.495,7.434,white,mesh);
      for(const s of both)course(m,x+1.982*s,52.114,.211,2.94,7.324,7.51,bone,null,sill);
    }
    for(let i=-5;i<=5;i++){
      const x=i*4.5;
      course(m,x,47.715,4.383,3.819,7.707,7.822,0x937c5c,null,0x777364);
      slab(m,x,47.59,4.223,3.521,7.66,0xcec3a8,mesh);
      slab(m,x,47.74,3.579,1.291,7.638,white,coffers);
      for(const s of both)course(m,x+1.705*s,47.638,.091,3.477,7.586,7.791,bronze,null,brass);
    }
  }
}


// The porch can be crossed from end to end. Doors form the limit of the visit.
// No wording is invented for the small red light above the centre entrance.
function vestibule(m){
  const z=startZ;
  for(let i=-5;i<=5;i++){
    const x=i*4.5,entry=abs(i)<=2;
    const bottom=entry?stage:3.34,w=entry?3.53:2.884;
    const head=entry?5.736:6.324;
    panel(m,x,z+.041,4.392,stage-.031,7.713,entry?0x69665b:0x96958d);
    panel(m,x,z+.085,w+.211,bottom-.069,6.985,0x342e2a);
    panel(m,x,z+.118,w,bottom,head,entry?white:0xeee6d8,entry?door:sidelight);
    if(entry){
      panel(m,x,z+.12,w,head+.071,6.749,white,fanlight);
      m.rect(x,z+.201,w+.91,.45,7.75);
    }else m.rect(x,z+.163,w+.95,.38,7.75);
    if(!m.near)continue;
    for(const s of both){
      const a=x+s*(w*.5+.094);
      ledge(m,a,z+.231,.163,.176,bottom-.042,6.911,entry?bronze:graphite,brass);
      ledge(m,x+s*2.107,z+.293,.221,.315,stage-.026,7.761,cream,bone,stone,ashlar);
      if(!entry){
        ledge(m,x+s*.474,z+.181,.068,.095,3.377,head,graphite);
        continue;
      }
      // Pair of pull handles with mounting disks and kick strips.
      const u=x+.193*s;
      course(m,u,z+.283,.07,.076,3.309,4.553,brass,pale,bronze);
      for(const h of [3.424,4.442]) {
        course(m,u,z+.201,.09,.211,h-.052,h+.052,brass,pale,bronze);
        ledge(m,u,z+.184,.154,.097,h-.114,h+.114,bronze,brass);
      }
      ledge(m,x+s*.063,z+.178,.064,.111,bottom+.049,head-.04,bronze);
      ledge(m,x+s*.872,z+.159,1.505,.069,bottom+.124,bottom+.327,0xab895c,brass);
      ledge(m,x+s*1.651,z+.209,.089,.116,bottom+.045,head-.035,brass);
    }
    if(entry) {
      ledge(m,x,z+.29,w+.311,.321,head+.005,head+.229,bronze,brass);
      ledge(m,x,z+.395,w+.382,.432,stage-.029,stage+.067,0xa59d88,brass);
      ledge(m,x,z+.291,w+.394,.325,6.671,6.875,bronze,brass);
      panel(m,x,z+.173,w-.05,6.946,7.502,0xd5bea1,mesh);
    }else{
      ledge(m,x,z+.322,w+.394,.36,3.18,3.361,bone,silk);
      ledge(m,x,z+.276,w+.241,.273,head-.02,head+.153,bone,cream);
      panel(m,x,z+.152,w+.03,6.528,7.04,0xb6b5ac,grille);
      ledge(m,x,z+.224,w+.05,.232,stage-.039,3.125,0xd0c6b6,bone,sill,relief);
    }
  }
  if(m.near){
    ledge(m,0,z+.372,3.08,.25,6.127,6.702,0x412627,bronze);
    panel(m,0,z+.426,2.873,6.208,6.625,0xa3332f);
    for(let j=-1;j<=1;j++)seam(m,0,z+.469,2.812,6.367+j*.118,6.398+j*.118,0xdc6250);
  }
}



// An inset parapet with an inclined stone coping. Separate supports keep
// the two stair runs walkable without registering a sloping wall as a floor.
function cheek(m,x,z,q,y,t,w){
  const rail=(start,end,base,width,wall,cap)=>{
    const a=x-width*.5,b=x+width*.5;
    const v=[a,start,z],u=[b,start,z],l=[a,end,q],r=[b,end,q];
    const lo=base==null?-.324:start-base,hi=base==null?-.324:end-base;
    m.face(v,u,r,l,cap);
    m.face(u,[b,lo,z],[b,hi,q],r,wall);
    m.face(v,[a,lo,z],[a,hi,q],l,wall);
    if(m.near&&base==null)return;
    m.face([a,hi,q],[b,hi,q],r,l,wall);
    m.face([b,lo,z],[a,lo,z],v,u,wall);
  };
  rail(y,t,null,w,0xb1b2aa,cream);
  if(m.near){
    rail(y+.148,t+.148,.19,w+.175,cream,pearl);
    for(const side of both){
      const a=x+side*(w*.5+.024);
      m.face([a,y-.24,z],[a,t-.24,q],[a,t-.194,q],[a,y-.194,z],sill);
    }
  }
  m.rect(x,(z+q)/2,w+.103,q-z,max(y,t)+.15);
}
function steps(m){
  const edge=54,half=17.72,w=half*2;
  let z=edge;
  for(let i=0;i<15;i++){
    const d=i===7?1.44:.46,q=z+d,y=stage-.16*i,n=m.near?7:1;
    const text=m.near&&i===7?pavers:undefined;
    for(let j=0;j<n;j++){
      const x=(j-(n-1)*.5)*w/n;
      slab(m,x,(z+q)/2,w/n,d,y,i===7?silk:(i*5+j)%4?0xc6c5ba:0xbebeb4,text);
      if(m.near&&j!==0)slab(m,x-w/n*.5,(z+q-.15)/2,.029,d-.15,y+.025,0x92958c);
    }
    panel(m,0,q,w,y-.16,y,i===7?0x949995:0xa4a59d);
    if(m.near){
      slab(m,0,q-.072,w,.095,y+.028,0xe0ddd0);
      seam(m,0,q+.025,w,y-.039,y+.009,0xc1c1b8);
    }
    m.tread(0,(z+q)/2,w+.06,d+.026,y);
    z=q;
  }
  for(const s of both){
    const x=(half+.336)*s;
    cheek(m,x,53.897,57.156,stage+.414,1.723,.718);
    cheek(m,x,57.266,58.612,1.724,1.724,.718);
    cheek(m,x,58.715,z+.062,1.709,.622,.718);
    if(m.near){
      for(const [p,t] of [[57.234,1.925],[58.66,1.91]]){
        course(m,x,p,.936,.288,-.066,t,bone,pearl);
      }
    }
    course(m,x,z+.112,1.024,.855,-.34,.746,0xbabbb1,cream);
    m.rect(x,z+.126,1.024,.882,.89);
    if(m.near){
      course(m,x,z+.112,1.182,.967,.681,.884,pearl,silk,sill);
      ledge(m,x,z+.582,.788,.097,.207,.576,bone,silk,sill,relief);
    }
  }
}
function entranceBase(m){
  // Continuous plinth from the door jambs to the front stair. The side
  // casement bays have an open return behind every pair of columns.
  const d=8.68,z=54-d/2,w=60.996;
  course(m,0,z,w,d,-1.57,stage-.212,0xb4b4aa);
  course(m,0,z,w+.308,d+.074,stage-.239,stage,cream);
  m.tread(0,z,w,d+.028,stage);
  if(m.near){
    // Independent courses of light paving and the darker inlaid border.
    const wx=(w+.308)/12;
    for(let j=0;j<2;j++){
      const dz=j?4.74:d-4.74;
      for(let i=0;i<12;i++){
        slab(m,(i-5.5)*wx,j?49.26+dz/2:45.32+dz/2,wx,dz,stage,j?silk:0xe4e2da,pavers);
      }
    }
    for(const h of [46.43,49.31,52.842,53.374])slab(m,0,h,w-.39,.092,stage+.026,0x888a80);
    for(let i=-6;i<=6;i++)if(i!==0){
      slab(m,4.501*i,47.82,.083,2.653,stage+.03,0x8d8e80);
      slab(m,4.501*i,51.073,.083,3.347,stage+.03,0xa9a998);
    }
  }else slab(m,0,z,w+.308,d,stage,0xc4c1b6);
  // Vertical lip along the outer edge leaves the centre open to the stairs.
  for(const s of both){
    const bound=30.175*s;
    m.rect(bound,49.72,.742,8.937,3.317);
    course(m,bound,49.746,.552,8.739,2.156,3.164,bone,cream);
    course(m,bound,49.746,.726,8.819,3.104,3.303,pearl,silk,sill);
    const mid=s*24.458;
    course(m,mid,53.703,12.203,.546,2.228,3.063,0xb2b2ad,bone);
    course(m,mid,53.707,12.361,.684,3.016,3.208,cream,pearl,sill);
    m.rect(mid,53.702,12.462,.76,3.208);
    if(m.near){
      for(let i=0;i<4;i++){
        const x=s*(19.702+2.866*i);
        ledge(m,x,54.074,2.379,.121,2.548,2.933,0xa8a296,bone);
        panel(m,x,54.121,2.247,2.599,2.891,0xeae2ce,relief);
      }
      for(let j=0;j<4;j++){
        const x=s*(18.396+2.905*j);
        course(m,x,53.786,.325,.82,2.169,3.226,cream,pearl);
      }
      // Side cheek of the raised gallery.
      m.frame(30.435*s,49.746,-s*PI/2,()=>{
        stripes(m,0,.144,8.384,.194,2.32,bone,5);
        ledge(m,0,.272,8.531,.196,2.301,2.472,cream,pearl);
      });
    }
  }
  steps(m);
  // Rear thresholds step out to level ground, between the return walls.
  m.frame(0,-50.78,PI,()=>{
    let a=.19;
    for(let i=0;i<3;i++){
      const h=.54-.18*i,d=i?.409:.913,b=a+d;
      slab(m,0,(a+b)/2,15.018,d,h,cream);
      panel(m,0,b,15.018,h-.18,h,sill);
      m.tread(0,(a+b)/2,15.02,d+.026,h);
      a=b;
    }
    for(const s of both){
      const x=s*7.648;
      course(m,x,1.042,.349,1.864,-.37,.694,sill,bone);
      m.rect(x,1.042,.38,1.864,.713);
      if(m.near)course(m,x,1.042,.409,1.948,.603,.767,bone,cream);
    }
  });
}
// The last eight metres roll gently down to the avenue. Instead of
// extending the level platform into the road grade, clip each tile to the
// local 10 m terrain triangles. Values are decimetres below the plinth,
// sampled after the single court adjustment. Feet stay on the game terrain.
function approach(m){
  const rows=[[0,0,4,5,5,5],[0,0,0,5,5,5],[0,0,0,0,5,5],
    [0,0,0,0,0,5],[0,0,0,0,0,0]];
  const a=136.3*PI/180,c=10*cos(a),s=10*sin(a);
  const at=(i,j)=>[39.031+i*c-(j+1)*s,.033-rows[j][i]/10,78.565+i*s+(j+1)*c];
  const clip=(poly,k,h,side)=>{
    const out=[];
    for(let j=0;j<poly.length;j++){
      const p=poly[j],q=poly[(j+1)%poly.length],inside=side*(p[k]-h)>=0;
      if(inside)out.push(p);
      if(inside!==(side*(q[k]-h)>=0)){
        const l=(h-p[k])/(q[k]-p[k]);
        out.push(p.map((v,i)=>v+(q[i]-v)*l));
      }
    }
    return out;
  };
  // Narrower than the main tiled apron, preserving the two outer turns.
  const span=20.722,start=71.535,end=79.804,cols=m.near?8:4,bands=m.near?2:1;
  const w=2*span/cols,d=(end-start)/bands;
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){
    const u=at(i,j),v=at(i+1,j),q=at(i,j+1),t=at(i+1,j+1);
    for(const tr of [[u,q,v],[q,t,v]])for(let l=0;l<cols;l++)for(let b=0;b<bands;b++){
      const x=l*w-span,z=start+b*d;
      const p=clip(clip(clip(clip(tr,0,x,1),0,x+w,-1),2,z,1),2,z+d,-1);
      const uv=([u,,v])=>[(4+120*(u-x)/w-2.304)/251.392,1-(173+78*(v-z)/d-2.304)/251.392];
      const tone=l===0||l===cols-1?0xbdbbb2:0xe1dfd5;
      for(let n=2;n<p.length;n++){
        const side=[p[0],p[n-1],p[n]];
        const [[a,y],[r,h],[v,t]]=side.map(([x,,z])=>[round(50*x),round(50*z)]);
        if((a-v)*(h-t)===(y-t)*(r-v))continue;
        m.tri(...side,tone,TEX.dorm,side.map(uv));
      }
    }
  }
}


function paving(m){
  // The apron terminates before either the service loop or the avenue.
  const x=32.1,z=53.058,b=71.54,y=.06;
  m.tread(0,(z+b)/2,2*x,b-z,y);
  course(m,0,(z+b)/2,2*x,b-z,-.521,y,sill);
  const xb=m.near?12:2,zb=m.near?5:1,dx=2*x/xb,dz=(b-z)/zb;
  for(let i=0;i<xb;i++)for(let j=0;j<zb;j++)
    slab(m,(i-(xb-1)*.5)*dx,z+dz*(j+.5),dx,dz,y,i%3===1?0xf4f1ec:white,pavers);
  if(!m.near)return;
  for(const q of [62.5,63.07,69.573,70.155])
    slab(m,0,q,63.72,.184,y+.021,0x929187);
  for(const x of [-27.55,-16.02,-9.6,9.6,16.02,27.55]){
    slab(m,x,66.311,.224,6.31,y+.025,0x85857e);
    for(const a of [63.66,68.94]){
      const d=.459;
      for(const s of both)m.tri([x,y+.041,a-d],[x+d*s,y+.041,a],[x,y+.041,a+d],0x8c8373);
    }
  }
  for(const s of both){
    // Rain grilles set in the paving outside the open middle of the plaza.
    for(const x of [7.29,12.95,21.167,27.02]){
      slab(m,s*x,70.845,2.207,.371,y+.02,0x454e4b);
      for(let i=-8;i<=8;i++)slab(m,s*x+i*.125,70.846,.063,.409,y+.054,0x888880);
    }
  }
}



// Small pale figures flank the stair in the front photograph. Both are
// anonymous studies. The poses, dress folds and features below are inferred.
function performer(m,dress){
  const marble=0xedece1,warm=0xf6f3e5,shade=0xc3c6bc,grey=0xb5b8b2;
  const base=2.885;
  const map=([x,y,z])=>[x,y+base,z];
  // Contoured, gently fluted sections for clothing and heads.
  const form=(profile,c,n=10)=>{
    const circles=profile.map(([x,y,z,w,d,pleat=0])=>Array.from({length:n},(_,i)=>{
      const t=i*TAU/n,flute=1+pleat*(i%2?1:-1);
      return map([x+w*cos(t)*flute,y,z+d*sin(t)*flute]);
    }));
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      for(let k=1;k<circles.length;k++){
        const a=circles[k-1],b=circles[k];
        m.face(a[j],a[i],b[i],b[j],tint(c,(i%3?1:.966)*(k===1?.923:1)));
      }
      m.tri(map(profile[0]),circles[0][i],circles[0][j],shade);
      m.tri(map(profile.at(-1)),circles.at(-1)[j],circles.at(-1)[i],c);
    }
  };
  // Swept arm sections stay perpendicular to each bend at the elbow.
  const sleeve=(sections,c,n=8)=>{
    const unit=p=>p.map(v=>v/hypot(...p));
    const loop=sections.map(([x,y,z,r],j)=>{
      const a=sections[j===0?0:j-1],b=sections[min(j+1,sections.length-1)];
      const [p,q,v]=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
      const [u,w]=unit([-q,p]);
      const rings=[];
      for(let i=0;i<n;i++){
        const t=TAU*(i+.5)/n,ca=r*cos(t),sa=r*sin(t);
        rings.push(map([x+u*ca-w*v*sa,y+w*ca+u*v*sa,z+sa*(p*w-q*u)]));
      }
      return rings;
    });
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      for(let k=1;k<loop.length;k++){
        const a=loop[k-1],b=loop[k];
        m.face(a[i],a[j],b[j],b[i],tint(c,k%2===1?.973:1));
      }
      m.tri(map(sections.at(-1)),loop.at(-1)[i],loop.at(-1)[j],shade);
    }
  };
  const head=dress?.026:-.032,y=dress?1.704:1.747;
  if(!m.near){
    form([[0,.016,0,dress?.372:.243,.23],[.03,1.04,0,.164,.113],[0,1.513,0,.245,.152],[0,1.636,0,.09,.09]],marble,6);
    form([[head,1.602,0,.11,.104],[head,y+.101,0,.116,.138],[head,y+.167,0,.095,.092]],warm,5);
    m.beam(map([.16,1.479,0]),map(dress?[.54,2.212,0]:[.7,1.37,.15]),.139,marble);
    return;
  }
  if(dress){
    // A long skirt swept out on one side, with highlights along each fold.
    form([[-.08,.023,.022,.405,.284,.076],[-.086,.097,.033,.434,.292,.142],
      [-.071,.221,.028,.388,.26,.121],[-.023,.516,.005,.311,.222,.106],
      [.047,.93,-.043,.222,.145,.088],[.051,1.189,-.014,.188,.144,.064],
      [.016,1.343,.02,.183,.132,.029]],marble,26);
    form([[-.08,.061,.027,.454,.31,.096],[-.086,.128,.025,.426,.302,.077]],warm,26);
    form([[.034,1.173,.007,.224,.167],[.028,1.233,.018,.217,.17],
      [.018,1.377,.036,.221,.177],[.011,1.491,.021,.241,.135],[.014,1.55,.001,.124,.112]],warm,14);
    form([[.036,1.208,.008,.243,.187],[.024,1.281,.017,.229,.189]],shade,14);
    sleeve([[.161,1.433,.01,.122],[.272,1.517,.011,.131],
      [.347,1.671,.002,.101],[.39,1.717,-.016,.126],[.484,1.972,-.044,.083],[.509,2.023,-.018,.076]],marble);
    sleeve([[.497,1.992,-.02,.05],[.541,2.095,.017,.064],[.589,2.17,.029,.046],[.599,2.215,.028,.031]],warm,6);
    sleeve([[-.174,1.458,.022,.108],[-.247,1.376,-.028,.124],[-.337,1.296,.023,.146],
      [-.368,1.181,.122,.136],[-.259,1.094,.236,.105],[-.168,1.092,.24,.086]],marble);
    sleeve([[-.20,1.107,.226,.056],[-.133,1.106,.235,.066],[-.046,1.11,.217,.044]],warm,6);
    for(const s of both){
      m.beam(map([s*.083,1.535,.095]),map([.023,1.368,.209]),.048,shade,5);
      m.beam(map([.04,1.371,.202]),map([s*.092+.041,1.112,.229]),.043,cream,5);
    }
  }else{
    // Straight trouser creases and lapels on the other pedestal.
    for(const s of both){
      const d=s*.138,b=s*.086;
      form([[d,.012,b+.033,.091,.181],[d,.094,b+.032,.095,.174],[d,.159,b-.013,.078,.072]],shade,10);
      form([[d,.124,b,.102,.119],[d,.203,b-.015,.117,.13],[d*.78,.464,b+.025,.099,.12],
        [d*.83,.521,b+.026,.132,.128],[.093*s,.817,-.015,.123,.137],[.101*s,.983+s*.023,-.022,.128,.147]],cream,10);
    }
    form([[.014,.861,.017,.247,.151],[.003,.965,0,.242,.153],[-.023,1.176,-.012,.191,.136],
      [-.02,1.352,.024,.249,.172],[-.018,1.495,.013,.279,.144],[-.014,1.556,0,.207,.118],
      [-.021,1.587,.014,.131,.105]],marble,14);
    sleeve([[.198,1.457,.008,.131],[.327,1.391,-.004,.115],[.41,1.342,.036,.104],
      [.5,1.349,.109,.126],[.633,1.401,.161,.082]],warm);
    sleeve([[.591,1.381,.144,.052],[.682,1.422,.178,.065],[.767,1.457,.207,.047],[.812,1.489,.226,.035]],marble,6);
    sleeve([[-.236,1.479,.012,.128],[-.324,1.385,.041,.124],[-.373,1.207,.112,.103],
      [-.301,1.207,.197,.095],[-.18,1.29,.254,.076]],marble);
    sleeve([[-.21,1.266,.241,.055],[-.126,1.316,.245,.063],[-.048,1.383,.196,.051]],warm,6);
    for(const s of both){
      const a=map([s*.11,1.545,.092]),b=map([s*.149,1.418,.158]),c=map([-.012,1.206,.161]);
      m.tri(a,b,c,warm);
      m.beam(a,c,.038,shade,4);
    }
    for(const h of [1.005,1.104,1.204])m.beam(map([-.011,h,.109]),map([-.011,h,.187]),.038,shade,4);
  }
  // The small head is turned towards the stair. A low-relief brow and nose
  // are enough to catch light at this scale, with no portrait likeness.
  m.frame(head,.01,dress?.49:-.461,()=>{
    form([[0,y-.246,-.025,.079,.076],[0,y-.055,.007,.078,.081]],cream,8);
    form([[0,y-.112,.049,.064,.069],[0,y-.039,.032,.109,.111],[0,y+.059,.018,.125,.126],
      [0,y+.094,.001,.109,.107],[0,y+.138,-.01,.069,.07]],warm,12);
    form([[0,y+.027,-.064,.14,.114],[0,y+.124,-.022,.134,.136],[0,y+.168,-.01,.112,.108],
      [0,y+.202,-.021,.065,.063]],cream,12);
    if(dress)form([[0,y+.068,-.149,.062,.078],[0,y+.149,-.124,.088,.105],[0,y+.243,-.123,.061,.07]],cream,8);
    for(const s of both){
      const eye=map([s*.081,y+.03,.109]),nose=map([0,y-.01,.183]);
      m.tri(map([0,y+.047,.137]),eye,nose,s>0?cream:warm);
      m.tri(eye,map([0,y-.027,.133]),nose,shade);
      m.beam(map([s*.027,y+.038,.145]),map([s*.091,y+.029,.095]),.024,grey,4);
    }
  });
}
function statuary(m){
  for(const s of both){
    const x=s*18.628,z=54.933;
    m.rect(x,z,1.752,1.777,4.84);
    course(m,x,z,1.704,1.749,-.317,2.594,0xb7b5ac,cream);
    course(m,x,z,1.787,1.811,2.416,2.789,pearl,silk,sill);
    course(m,x,z,1.351,1.281,2.741,2.912,bone,silk);
    if(m.near){
      ledge(m,x,z+.998,1.435,.165,.326,2.405,0xccc8b8,bone,sill,ashlar);
      for(const a of both)ledge(m,x+a*.715,z+1.036,.102,.274,.265,2.364,bone);
      ledge(m,x,z+1.044,1.621,.197,2.29,2.469,cream,pearl);
    }
    m.frame(x,z,s*.106,()=>performer(m,s>0));
  }
}


// Compact evergreen masses at the stairs, with smaller deciduous crowns
// and a narrow planted verge on either side of the public approach.
function crown(m,x,y,z,w,h,d,col,n){
  const pt=(i,s,t)=>{
    const a=(i+.23)*TAU/n,b=1+.091*sin(7*x+12.419*i+3.27*z);
    return [x+w*s*b*cos(a),y+h*(t+.097*sin(2.71*i+z)),z+d*s*b*sin(a)];
  };
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const a=pt(i,1,-.25),b=pt(j,1,-.25);
    const light=tint(col,i%2?.94:1.067);
    m.tri([x,y-h,z],a,b,tint(light,.72));
    if(m.near){
      const c=pt(i,.764,.568),e=pt(j,.764,.568);
      m.face(b,a,c,e,light);
      m.tri([x+.033,y+h,z],e,c,tint(light,1.14));
    }else m.tri([x,y+h,z],b,a,light);
  }
}
function clipped(m,s){
  const x=21.349*s,z=56.335;
  const xx=25.516*s;
  course(m,xx,55.28,12.257,2.697,-.563,1.204,0xb9b9b0,cream);
  course(m,xx,55.312,12.591,2.844,1.082,1.417,pearl,0xd5d5c9,sill);
  m.rect(xx,55.277,12.69,2.886,1.42);
  if(m.near){
    for(let i=0;i<7;i++) {
      const u=s*(20.18+1.787*i);
      ledge(m,u,56.787,1.635,.143,.186,.991,bone,cream,sill,ashlar);
    }
    ledge(m,xx,56.82,12.75,.23,1.119,1.231,sill,cream);
  }
  // Small light stone planters, in front of the longer plinth.
  course(m,x,z,3.794,2.214,-.393,1.519,bone,cream);
  course(m,x,z,4.067,2.592,1.385,1.637,pearl,0x696345,sill);
  m.rect(x,z,4,2.488,3.033);
  if(m.near){
    for(let i=0;i<2;i++)for(const a of both)
      course(m,x+(i?a*1.889:0),z+(i?0:a*1.134),i?.18:3.327,i?2.518:.168,1.544,1.784,cream,silk);
    for(const a of both){
      m.beam([x+a*.34,1.579,z],[x+a*.98,2.343,z-.249],.107,0x574b35,5);
      m.beam([x+a*.61,1.913,z-.074],[x+a*.323,2.697,z+.278],.093,0x68583a,5);
    }
    for(let j=0;j<12;j++){
      const a=j*TAU/12;
      crown(m,x+1.053*cos(a),2.373+.266*sin(j*3.246+s),z+.553*sin(a),
        .498+.137*sin(a+1),.365+.099*cos(j+3),.373,[0x285534,0x335b36,0x285236,0x456d41][j%4],6);
    }
    crown(m,x-.279,2.619,z-.012,1.045,.578,.661,0x416539,7);
  }else crown(m,x,2.463,z,1.635,.704,.822,0x2c5331,8);
}
function garden(m,s){
  const x=29.843*s,z=64.632;
  course(m,x,z,3.683,5.587,-.284,.422,bone);
  m.rect(x,z,3.86,5.835,.609);
  for(const dir of both){
    course(m,x+dir*1.787,z,.226,5.694,.33,.598,pearl,0xe2e1d1);
    course(m,x,z+dir*2.747,3.317,.233,.318,.562,cream,pearl);
  }
  m.turf(()=>slab(m,x,z,3.422,5.371,.478,0x789047));
  const bark=0x756650,branch=0x615344;
  m.ring(x,z,.191,.145,.433,.056,.051,4.423,bark,m.near?8:5);
  m.rect(x,z,.423,.397,4.57);
  if(m.near){
    for(let i=0;i<9;i++){
      const a=i*2.413+s,p=[x+cos(a)*.538,3.158+.169*i,z+.556*sin(a)];
      const q=[x+cos(a)*1.074,3.893+i*.171,z+1.218*sin(a)];
      m.beam([x,2.537+i*.174,z],p,.069,branch,5);
      m.beam(p,q,.043,bark);
      const r=[p[0]+.347*cos(a-1),p[1]+.576,p[2]+.426*sin(a-1)];
      m.beam(p,r,.04,branch);
      m.foliage(()=>crown(m,q[0],q[1],q[2],.825,.896,.902,[0x528443,0x619948,0x728f3c][i%3],7));
    }
    // Pale lower trunk and low green shrubs.
    m.ring(x,z,.206,.167,.47,.164,.145,1.29,0xd5d2bc,8,null);
    for(const dz of [-1,1]){
      for(let i=0;i<5;i++){
        const u=x+(i-2)*.605;
        crown(m,u,.741+.075*sin(i*3.7),z+dz*(2.162+.137*cos(i*5)),.45,.288,.388,i%2?0x678353:0x4d7045,6);
      }
    }
  }
  m.foliage(()=>crown(m,x+.098,4.873,z,m.near?1.204:1.784,1.382,m.near?1.28:1.768,0x688d41,m.near?9:7));
}
function avenueLamp(m,s){
  // Green swan-neck brackets and banded blue feet in the avenue photograph.
  const x=s*30.136,z=60.889,post=0x398172;
  m.rect(x,z,.57,.564,6.496);
  m.disc(x,z,.272,-.087,.297,stone,m.near?8:5);
  m.ring(x,z,.199,.199,.273,.12,.12,1.834,0x377a9d,m.near?9:5);
  m.ring(x,z,.102,.102,1.768,.071,.071,6.34,post,m.near?8:5);
  if(m.near){
    for(const y of [.47,1.399,1.682,1.939,5.839])
      m.disc(x,z,y<1?.227:y<1.74?.164:.138,y,y+.107,cream,9);
    m.disc(x,z,.123,6.118,6.391,post,8);
    m.ring(x,z,.113,.113,6.369,.059,.059,6.547,brass,8);
    const path=[[0,5.445],[.072,5.724],[.249,5.953],[.545,6.091],[.901,6.181],[1.408,6.229],[1.846,6.216]];
    const ribs=path.map(([r,y],j)=>{
      const a=path[max(0,j-1)],b=path[min(path.length-1,j+1)];
      const dx=b[0]-a[0],dy=b[1]-a[1],t=.044/hypot(dx,dy);
      return [[x-s*(r-dy*t),y+dx*t,z],[x-s*r,y,z+.044],[x-s*(r+dy*t),y-dx*t,z],[x-s*r,y,z-.044]];
    });
    for(let i=1;i<path.length;i++)for(let j=0;j<4;j++){
      const a=ribs[i-1],b=ribs[i],k=(j+1)&3;
      m.face(a[j],a[k],b[k],b[j],post);
    }
  }else m.beam([x,5.784,z],[x-s*1.871,6.26,z],.129,post);
  const u=x-s*1.982;
  m.ring(u,z,.438,.193,6.052,.326,.148,6.238,0x99b2a9,m.near?10:5);
  slab(m,u,z,.631,.222,6.011,white,light);
}

export function sinuijuTheatre(m){
  house(m);
  front(m);
  vestibule(m);
  paving(m);
  approach(m);
  entranceBase(m);
  statuary(m);
  for(const side of both){
    clipped(m,side);
    garden(m,side);
    avenueLamp(m,side);
  }
}
