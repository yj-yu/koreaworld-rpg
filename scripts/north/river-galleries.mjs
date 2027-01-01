// Korean Central History Museum and Korean Art Gallery. Local coordinates
// follow the two wings as mapped. The square lies between their long
// porticoes. The two short fronts and both signs face the avenue to the west.
import { PI, TAU, sin, cos, tint, TEX } from './model-kit.mjs';

const pair=[-1,1], plaster=0xe1d7c2, ashlar=0xc5b6a3, stone=0xb6a993;
const cream=0xf5eddc, wash=0xc1b8a5, cornice=0xe5dbc9, sill=0x99907d;
const bronze=0x443b36, iron=0x56534e, black=0x383737, bronzeLight=0x86735b;
const frame=0xa8afa7, inside=0x44433d, patina=0x77a393, blue=0x4e686a;
const plate=1.05, height=15;
const uv=(x,y)=>[(x-2.304)/251.392,(253.696-y)/251.392];
const rect=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];

// Dark foliate bands crown the faceted granite shafts. The small bosses
// and the stepped rings are estimates from oblique street views.
function column(m,x,z,r,square,light) {
  const y=height-3.1, n=m.near?12:6;
  const color=light?0xddd2be:ashlar;
  const shaft=(d,b,t,c)=>{
    if(square)m.box(x,z,2*d,2*d,b,t,c,m.near?TEX.stone:0,1.72,1.06);
    else {
      for(let i=0;i<n;i++) {
        const point=(j,h)=>[x+d*cos(TAU*(j-.5)/n),h,z+d*sin(TAU*(j-.5)/n)];
        const a=point(i,b), p=point(i+1,b), u=point(i,t), v=point(i+1,t);
        if(m.near&&b<3)m.wall(p,a,v,u,c,TEX.stone,1,12);
        else m.face(p,a,u,v,c);
      }
    }
  };
  m.rect(x,z,2*r,2*r,y+.81);
  shaft(r,plate,y,color);
  if(!m.near){
    m.box(x,z,r*2+.1,r*2+.1,y,y+1.14,bronze);
    return;
  }
  m.box(x,z,2*r+.12,2*r+.12,plate,plate+.21,sill);
  shaft(r+.046,plate+.21,plate+.38,stone);
  shaft(r+.044,y-.074,y+.036,bronzeLight);
  shaft(r+.059,y+.036,y+.852,bronze);
  shaft(r+.13,y+.81,y+.95,iron);
  m.box(x,z,2*r+.37,2*r+.38,y+.95,y+1.19,black);
  for(const v of pair) {
    const dz=z+v*(r+.067);
    // Scrolls are exposed on the outer two bronze panels.
    for(const side of pair){
      const dx=x+side*r*.432;
      for(let i=0;i<9;i++){
        const p=j=>{
          const a=j*.61,rad=.34-j*.024;
          return [dx+side*rad*sin(a),y+.421+rad*cos(a),dz-v*.03];
        };
        m.beam(p(i),p(i+1),.056,bronzeLight,3);
      }
    }
  }
}

function glass(m,x,z,b,w,h,seed) {
  const x0=x-w*.5, x1=x+w*.5,t=b+h;
  // Use a single existing frame from the office texture. The wooden
  // transom and pair of casements stand proud of the glazing.
  m.face([x0,b,z],[x1,b,z],[x1,t,z],[x0,t,z],0xeeeee4,TEX.office,
    rect(32*(seed%7)+3,32*(Math.floor(seed/7)%7)+4,26,23));
  if(!m.near)return;
  m.box(x,z+.082,w+.23,.226,b-.118,b+.052,sill);
  m.box(x,z+.063,w+.11,.17,t-.074,t+.054,wash);
  m.box(x,z+.047,w,.087,t-.84,t-.73,frame);
  for(const s of pair)for(const k of [.256,.491])
    m.box(x+w*k*s,z+.047,.074,.086,b,t,frame);
}

// Door leaves are closed. The top landing and the street side of the
// portico remain accessible on either side of a visitor.
function entrance(m,x,z,w) {
  m.box(x,z+.06,w+.31,.156,plate-.05,5.69,inside);
  m.box(x,z+.16,w,.18,plate,5.43,0x574739);
  m.box(x,z+.212,w+.42,.68,5.53,5.79,stone);
  m.box(x,z+.312,w+.67,.82,5.79,5.91,cream);
  if(!m.near)return;
  for(const s of pair) {
    m.box(x+s*(w/2+.07),z+.14,.18,.34,plate,5.62,ashlar);
    for(const i of [.125,.375]) {
      const u=x+w*s*i;
      m.box(u,z+.257,w*.25-.071,.088,plate+.18,plate+.93,0x47382d);
      m.box(u,z+.26,w*.25-.095,.082,plate+1.06,3.81,0x354447);
      m.box(u,z+.259,w*.25-.087,.084,4.05,5.33,0x39474a);
      m.box(u,z+.311,w*.25-.082,.055,4.68,4.75,bronzeLight);
    }
    m.box(x+s*.117,z+.377,.05,.083,1.92,2.67,0xc1a25e);
  }
  m.box(x,z+.3,.09,.132,plate,5.35,bronzeLight);
}

function windowPair(m,u,z,i,door) {
  const w=2.11;
  m.box(u,z+.04,w+.64,.16,1.06,12.96,sill);
  if(door)entrance(m,u,z+.14,3.72);
  else glass(m,u,z+.15,2.47,w,2.7,i);
  glass(m,u,z+.15,7.24,w,4.32,i+17);
  if(!door&&m.near){
    m.box(u,z+.136,w+.43,.086,5.38,7.03,ashlar);
    m.box(u,z+.199,w+.16,.081,5.55,6.89,tint(ashlar,.91));
  }
}

function stairs(m,x,width,bottom=0) {
  const count=6;
  // Widening lower steps run parallel to the square's service road.
  // The rise fits the walking controller even on the return trip.
  for(let j=1;j<=count;j++){
    const t=plate-(plate-bottom)*j/(count+1);
    const w=width+(j-1)*.154,z=j*.414+.014;
    m.box(x,z,w,.42,-1.1,t,wash);
    m.tread(x,z,w,.418,t);
    if(m.near)m.box(x,z+.19,w+.048,.087,t-.057,t+.01,cream);
  }
  for(const side of pair) {
    const u=x+side*(width*.5+.78);
    m.box(u,1.47,.59,2.93,-.71,plate+.016,sill);
    m.box(u,1.47,.68,3,plate+.01,plate+.16,cornice);
    m.rect(u,1.47,.67,3,plate+.16);
  }
}

function edging(m,w,d,z,colour) {
  m.box(0,z,w,d,12.91,14.69,plaster);
  m.box(0,z,w+.46,d+.52,14.57,14.94,cornice);
  m.box(0,z,w+.65,d+.71,14.94,height,colour);
  if(!m.near)return;
  m.box(0,z,w+.23,d+.24,12.93,13.15,patina);
  m.box(0,z,w+.16,d+.17,14.15,14.39,cornice);
  m.box(0,z,w+.24,d+.26,14.38,14.52,sill);
  for(const side of pair) m.box(0,z+side*(d*.5-.09),w,.22,15,15.37,tint(cream,.89));
}

// The face seen from the centre of the square. Door bays give onto a
// continuous covered walk. The middle steps appear in the elevated view.
function portico(m,art) {
  const count=12, span=art?60.32:60.66;
  const start=art?.03:.43;
  m.frame(start,0,0,()=>{
    const w=art?82.2:82.54;
    m.box(0,-2.49,w,5.4,-1.14,plate,stone,TEX.stone,1.54,1.1);
    m.tread(0,-2.49,w,5.4,plate);
    edging(m,w+.38,6.44,-2.05,sill);
    for(let i=0;i<=count;i++) {
      const u=(i/count-.5)*span;
      column(m,u,-.91,.796,i===0||i===count,art);
      if(i===count)continue;
      const x=u+.5*span/count;
      windowPair(m,x,-4.92,i,i===4||i===5||i===6);
      if(m.near){
        m.box(x,-1.99,span/count-.28,1.11,12.862,13,plaster);
        m.box(x,-2.89,.62,.62,12.81,12.93,cream,TEX.flame);
      }
    }
    // Photos looking along the arcade show two narrow strips of
    // windows in each solid end. The openings between the columns
    // stop well short of both corners of the building.
    for(const s of pair){
      const width=(w-span)/2-.65, x=(w-width)*.5*s;
      m.box(x,-2.66,width,4.95,plate,13.03,plaster,TEX.stone,1.4,1.02);
      m.rect(x,-2.65,width,4.95,13);
      for(const dx of [-3.35,3.35]){
        const u=x+dx;
        m.box(u,-.13,1.73,.19,plate,12.88,sill);
        glass(m,u,-.013,1.89,1.58,3.14,s>0?3:4);
        glass(m,u,-.013,7.19,1.58,4.62,s>0?10:11);
        m.box(u,-.036,1.74,.23,5.27,6.94,stone);
        m.box(u,-.02,1.51,.25,5.46,6.76,wash);
        m.box(u,.02,1.99,.41,11.82,12.04,plaster);
      }
    }
    stairs(m,-.5*span/count,16.02);
    // Rows of roof floodlights face the square. Stagger the lower
    // struts so that the rack is legible from the river as well.
    rack(m,-.95,art);
  });
}

function rack(m,z,art) {
  const n=art?16:15, span=n*4.32, t=18.86;
  if(!m.near){
    for(const y of [15.6,17.1,18.56])m.box(0,z,span,.22,y,y+.34,iron);
    return;
  }
  for(let i=0;i<=n;i++){
    const x=i*4.32-span*.5;
    m.box(x,z-.14,.16,.15,15,t,iron);
    m.beam([x,15,z-1.79],[x,t-.21,z-.14],.105,iron);
    if(i<n)m.beam([x,15.55,z-.24],[x+4.32,t-.26,z-.24],.079,sill);
  }
  for(let k=0;k<3;k++){
    const y=15.71+k*1.19;
    m.box(0,z-.08,span+.49,.14,y-.071,y+.071,black);
    for(let i=0;i<n*4;i++) {
      const x=(i+.5)*1.08-span*.5;
      m.box(x,z+.12,.62,.45,y+.021,y+.533,iron);
      const a=x-.25,b=x+.25;
      m.face([a,y+.05,z+.42],[b,y+.05,z+.42],[b,y+.49,z+.37],[a,y+.49,z+.37],
        i%5===0?0xedd6a4:0xbfc4bc,i%5===0?TEX.flame:0);
    }
  }
}

// The avenue face and the less photographed river face have a short
// return at each corner. Their raised stone plinth has no street stairs.
function shortFront(m,art,span,dir) {
  const sign=dir*(art?-1:1), n=7, reach=span-5.96;
  const x0=sign*.66;
  m.box(0,-1.6,span+.2,3.54,-2.2,plate,stone,TEX.stone,1.62,1.03);
  m.rect(0,-1.6,span+.2,3.54,plate);
  m.box(0,-1.57,span+.35,3.7,plate-.17,plate+.025,cornice);
  edging(m,span+.17,4.28,-1.79,sill);
  for(let i=0;i<=n;i++) {
    const x=x0+(i/n-.5)*reach;
    column(m,x,-.86,.74,i===0||i===n,art);
    if(i<n)windowPair(m,x+reach/(2*n),-3,i+6,false);
  }
  for(const s of pair){
    const width=(span-reach)/2-.7-s*x0;
    const u=s*(span-width)/2;
    m.box(u,-1.68,width+.08,2.9,plate,13.06,ashlar,TEX.stone,1.68,1.03);
    m.rect(u,-1.61,width+.08,2.91,13);
    if(width>2.34){
      glass(m,u,-.206,2.37,1.89,2.8,2);
      glass(m,u,-.206,7.69,1.89,4.04,10);
    }
  }
}
function rearWing(m,w,d,h) {
  m.box(0,0,w,d,-2.2,h-.8,ashlar,TEX.stone,1.66,1.07);
  m.rect(0,0,w,d,h);
  // High unglazed cheek walls are visible at the ends of either block.
  for(const [y,a,k,c] of [[h-5.7,.2,.14,sill],[h-5.52,.42,.46,cornice],
    [h-4.99,.22,.16,plaster],[h-2.94,.18,.36,stone],[h-1.34,.23,.45,sill],
    [h-1.03,.43,.86,plaster],[h-.62,.46,1.3,cornice],[h-.16,.16,1.53,blue]])
    if(m.near||a>.38)m.box(0,0,w+k,d+k,y,y+a,c);
  if(!m.near)return;
  const n=18, span=w-5, pitch=span/n;
  for(const s of pair)m.frame(0,s*d/2,s>0?0:PI,()=>{
    for(let i=0;i<n;i++){
      const x=(i+.5)*pitch-span/2;
      for(const y of (s>0?[16.27,21.32]:[2.13,7.18,12.23,17.28,22.33])){
        if(y+3.18<h-5.65)glass(m,x,.057,y,2.39,3.18,i+2);
      }
      m.box(x+pitch/2,.119,.31,.39,1.2,h-5.72,stone);
    }
    m.box(0,.17,w,.42,1.04,1.4,sill);
  });
}

function gable(m,x,z,w,d,top) {
  const half=w/2, roof=tint(patina,.9), z0=z-d/2, z1=z+d/2;
  for(const s of pair){
    const u=x+s*half, p=[x,top,z1], a=[u,19.51,z1], b=[u,19.51,z0];
    m.face(a,b,[x,top,z0],p,s===1?roof:patina);
    m.tri([x,19.47,z1],a,p,stone);
    if(m.near){
      m.beam(a,p,.24,cornice);
      const steps=Math.ceil(half/.78);
      for(let i=0;i<steps;i++) {
        const k=i/steps,v=x+s*half*k,y=top+(19.51-top)*k;
        m.box(v,z,.052,d,y-.03,y+.041,tint(patina,.78));
      }
    }
  }
  m.box(x,z,.29,d+.14,top-.074,top+.062,0x81b8a0);
}

// Rooflights above the central courts. The three grouped gables on the
// history side differ from the single broad gable across the square.
function clearstorey(m,art,w,d) {
  m.box(0,0,w,d,14.86,19.51,plaster);
  m.box(0,0,w+.62,d+.57,19.41,19.64,patina);
  m.box(0,d*.5,w+.55,.35,19.21,19.63,cornice);
  const n=art?12:13, pitch=(w-.87)/n;
  for(let i=0;i<n;i++){
    const x=(i+.5)*pitch-(w-.87)*.5;
    m.box(x,d*.5+.036,pitch-.27,.15,15.57,19.17,blue);
    if(!m.near)continue;
    for(let j=0;j<9;j++) {
      const a=x+pitch/9*(j-4);
      m.box(a,d*.5+.117,.061,.085,15.63,19.13,frame);
    }
    for(let j=0;j<4;j++)
      m.box(x,d*.5+.113,pitch-.17,.086,15.97+.85*j,16.04+.85*j,frame);
    m.box(x,d*.5+.082,pitch,.34,15.31,15.59,sill);
  }
  for(const s of pair) {
    m.box(s*w*.5,0,.39,d+.57,19.26,19.68,cornice);
    if(m.near)for(let i=0;i<6;i++){
      const z=d*(i-2.5)/6;
      m.box(s*w*.5,z,.13,d/6-.43,15.66,19.12,blue);
      for(let j=-3;j<=3;j++)m.box(s*w*.5,z+j*.63,.198,.074,15.6,19.18,frame);
    }
  }
  const r=20.55;
  if(art)gable(m,0,(r-d)/2,20.05,r,20.31);
  else for(const x of [-15.45,-1.13,13.19])gable(m,x,(r-d)/2,14.32,r,21);
  if(m.near)for(let i=0;i<76;i++){
    const x=(i-37.5)*w/76;
    if(Math.abs(x)<(art?10.14:22.83))
      m.box(x,r/2,.071,d-r,19.59,19.69,0x548678);
    else m.box(x,0,.071,d,19.59,19.69,0x548678);
  }
}

// A fixed painted panel, a mountain panorama and a young bugler on the
// history museum. The drawing uses a 740 by 280 working grid. It is
// built in layers to preserve thin features when the mesh is quantized.
function panorama(m) {
  const at=(x,y,z)=>[(x-268)*.0454,15.54+(390-y)*.055,z];
  const layer=(z,c,...p)=>{
    const v=i=>at(p[2*i],p[2*i+1],z);
    for(let j=1;j<p.length/2-1;j++)m.tri(v(0),v(j+1),v(j),c);
  };
  const ridge=(z,c,list)=>{
    for(let i=1;i<list.length;i++){
      const [a,h]=list[i-1],[b,y]=list[i];
      layer(z,c,a,h,b,y,b,390,a,390);
    }
  };
  const night=0x303443, coat=0x39434e, ink=0x202432, slate=0x505666;
  const bronze=0x926345, skin=0xd89c78, light=0xf9d4a5, shadow=0x794238;
  ridge(-.33,0x6a8098,[[-84,259],[39,245],[132,228],[164,244],[201,236],[238,246],
    [286,240],[356,263],[432,228],[501,206],[602,196],[619,224]]);
  ridge(-.29,0xd9e2e3,[[-84,264],[38,249],[130,232],[172,249],[196,240],[247,249],
    [283,244],[361,271],[467,226],[589,202],[609,217]]);
  ridge(-.25,0x7891b2,[[-84,269],[35,258],[118,254],[134,245],[171,254],[194,253],
    [243,266],[280,257],[346,271],[415,260],[583,238],[610,249]]);
  layer(-.19,0x6785ab,72,287,275,276,375,255,188,347,112,347);
  layer(-.15,0xc1d1df,112,341,449,222,488,227,236,390,96,390);
  layer(-.11,0x92aac7,157,340,452,226,421,276,318,372);
  if(m.near) {
    for(const [x,y,w] of [[51,247,83],[80,244,61],[129,232,56],[194,240,70],[282,244,62]]) {
      layer(-.216,0xe8ebec,x,y,x+w*.5,y+24,x-w,y+34);
      layer(-.18,0x97acc0,x,y,x+13,y+23,x-w*.5,y+34);
      layer(-.14,0xbbcad9,x+7,y+13,x+w,y+33,x+17,y+31);
    }
    for(let i=0;i<20;i++) {
      const x=-60+i*13, y=229+Math.abs(sin(i*8.71))*25+i*2.7;
      const fill=[0x243e43,0x365054,0x344c50,0x2e4848][i%4];
      for(let j=0;j<4;j++){
        const a=y+j*13,b=j===3?390:a+31,w=12+j*5;
        layer(-.078+(i%4)*.015,fill,x,a,x+w,b,x-w,b);
      }
    }
  }else layer(-.04,0x32484f,-84,238,155,283,207,326,188,390,-84,390);
  // The sleeve and the coat flare at the base of the cut-out.
  layer(.04,night,354,356,394,272,439,224,478,201,545,201,579,249,564,333,582,389,360,389);
  layer(.067,coat,389,350,401,276,436,232,472,208,497,213,509,304,478,343);
  layer(.079,slate,402,269,416,244,477,205,467,219,437,232,415,267);
  layer(.096,coat,559,320,534,273,523,221,554,191,603,184,653,222,647,236,616,252,576,258);
  layer(.118,night,568,260,577,213,602,192,649,226,644,236,608,250);
  layer(.141,ink,568,247,598,184,582,166,533,187,541,225);
  layer(.184,slate,530,188,569,159,598,185,568,203,539,199);
  layer(.218,ink,469,194,460,180,457,157,468,142,489,133,508,137,521,146,516,158,506,166,486,196);
  layer(.241,skin,475,192,468,174,486,155,499,149,513,156,516,163,524,168,
    518,172,520,176,514,183,515,191,510,195,506,208,495,211,479,205);
  layer(.254,shadow,476,184,506,194,516,188,512,195,505,209,495,206);
  layer(.273,light,490,163,500,152,512,155,516,165,524,168,509,171,510,188,492,181);
  layer(.282,night,463,162,481,147,496,144,518,154,496,151,482,172,471,168);
  layer(.327,ink,493,160,501,156,514,158,505,160);
  layer(.341,ink,495,163,502,160,510,162,502,164);
  layer(.352,ink,511,175,521,172,516,178);
  layer(.203,slate,465,209,473,197,495,209,512,211,497,222);
  layer(.26,ink,371,335,398,243,405,247,390,318);
  // Brass bell, flared lip, glove, fingers and knotted red streamers.
  layer(.298,0x892c36,542,160,580,171,590,202,567,194,533,207,538,171);
  layer(.311,0xb54639,540,174,571,177,588,199,572,190);
  layer(.376,bronze,517,171,579,148,598,132,604,121,616,135,617,153,596,151,522,177);
  layer(.395,0xc39c64,520,172,586,147,603,126,611,145,586,150,523,174);
  layer(.407,0xf3dab0,534,167,587,147,602,141,589,149);
  layer(.421,0xc99759,602,120,613,124,619,134,619,150,615,154,607,145,601,128);
  layer(.447,0x6a4c3f,607,124,615,132,618,146,615,151,611,144);
  layer(.463,shadow,540,155,566,146,581,151,586,171,570,182,553,182);
  layer(.481,skin,543,161,555,153,578,156,573,172,560,180,554,175);
  if(!m.near)return;
  for(let i=0;i<4;i++){
    const x=540+i*9, y=153-[0,2,4,5][i];
    layer(.491+i*.013,shadow,x,y,x+6,y-1,x+13,y+12,x+9,y+17,x+5,y+16,x,y+9);
    layer(.497+i*.013,skin,x,y,x+6,y-1,x+11,y+9,x+7,y+11);
  }
  layer(.182,ink,456,333,486,281,517,207,542,204,518,277,485,349);
  layer(.2,slate,460,332,494,274,521,209,538,205,513,276,482,344);
  for(let k=0;k<4;k++){
    const x=518-10*k,y=219+23*k;
    layer(.212,night,x,y,x+16,y+6,x+15,y+11,x-1,y+5);
  }
  layer(.232,ink,421,310,565,315,567,340,419,331);
  layer(.25,0xa88e69,517,313,535,314,535,340,516,339);
  layer(.266,0x413933,520,316,532,317,532,337,519,336);
  layer(.277,night,429,243,477,245,475,261,457,268,434,258);
  layer(.281,0x987453,455,256,459,256,459,260,455,260);
  layer(.312,shadow,471,173,476,171,483,179,474,175,478,184);
  layer(.367,skin,490,171,498,174,506,173,501,179);
  layer(.371,shadow,512,166,516,168,510,171);
  layer(.373,0x965545,502,163,505,162,505,164);
  layer(.39,light,503,175,508,175,503,182);
  layer(.397,slate,469,143,495,136,515,145,496,140);
  for(const [u,y] of [[-74,267],[36,264],[144,251],[264,260],[383,284],[443,248],[501,189],[562,210],[609,217]]){
    const [x,t]=at(u,y,0);
    m.box(x,-.6,.15,.19,height,t,iron);
    m.beam([x,height,-5.8],[x,t,-.66],.155,iron);
    m.beam([x-2.5,height,-.65],[x,t*.88,-.65],.13,iron);
  }
}

// x runs east to the river. The long front of the museum faces south,
// that of the art gallery faces north. The axial stairs meet the apron
// well before the service roads which run along both edges of the square.
export function gallery(m,art,lettering,standard) {
  const cx=art?90.57:93.14, z=art?80.7:-37.95, dir=art?-1:1;
  const w=art?88.9:93.47, outer=art?38.4:43.38, inset=4.92;
  const span=outer-inset, center=z-dir*(outer+inset)/2;
  if(!art)avenue(m);
  const back=art?10.96:9.92;
  m.box(cx,center,w-6,span,-2.6,13.01,ashlar,TEX.stone,1.65,1.06);
  m.rect(cx,center,w-6,span,13);
  m.frame(cx,center,0,()=>edging(m,w-5.86,span+.09,0,stone));
  m.frame(cx,z,art?PI:0,()=>portico(m,art));
  for(const side of pair){
    m.frame(cx+side*w/2,center,-side*PI/2,()=>{
      shortFront(m,art,span,side);
      if(side<0) {
        if(art){
          m.frame(-.83,-1.12,0,()=>standard(m,2,15.42,30.47,17.08));
          lettering(m,4.46,15.38,.35,22.61,3.6,5);
        }else{
          m.frame(-.86,-.97,0,()=>panorama(m));
          lettering(m,-1.06,15.36,.32,21.27,3.54,4);
        }
      }
    });
    // The inset of the gallery corners leaves two full-height stone
    // returns. Both have a pair of small windows instead of doors.
    const wid=(w-(art?82.2:82.54))/2;
    m.frame(cx+side*(w-wid)/2,z-dir*inset,art?PI:0,()=>{
      m.box(0,-.15,wid,.37,-.31,12.97,ashlar,TEX.stone,1.6,1.1);
      glass(m,0,.08,2.44,1.81,2.73,3);
      glass(m,0,.08,7.48,1.81,4.17,8);
    });
  }
  const rot=art?PI:0;
  m.frame(cx,z-dir*(outer+back/2),rot,()=>rearWing(m,w,back,art?30:32));
  const depth=art?30.76:31.92;
  m.frame(cx,z-dir*(outer-depth/2),rot,()=>clearstorey(m,art,art?64.32:65.48,depth));
}

// Four clipped conifers along the history museum, as in the avenue
// photograph. Keep the gaps to the portico walkable. The foliage stays
// on over winter, unlike the deciduous trees along the rest of the road.
function avenue(m) {
  const stem=0x64503d, green=[0x344931,0x39523a,0x425838,0x476139];
  for(const [z,h,r,y] of [[-71.9,7.6,2.21,.17],[-63.28,8.92,2.44,.06],[-54.17,8.55,2.39,0],[-45.71,9.14,2.52,0]]){
    const x=39.81, n=m.near?13:7;
    m.ring(x,z,.226,.228,y-.41,.123,.124,y+h*.62,stem,7);
    m.rect(x,z,.43,.43,y+h*.63);
    const tier=(i,j)=>{
      const a=TAU*i/n+j*.233;
      const width=[.26,.84,.96,.79,.51,.22][j];
      const d=r*width*(1+.082*cos(15*a+z)+.041*sin(9*a+x));
      return [x+d*cos(a),y+h*([.172,.256,.398,.597,.795,.937][j]+.028*sin(a*4+z)),z+d*sin(a)];
    };
    for(let i=0;i<n;i++){
      const a=[x,y+.19*h,z],b=[x+.13,y+h,z-.095];
      m.tri(a,tier(i,0),tier(i+1,0),green[0]);
      for(let j=0;j<5;j++){
        const p=tier(i,j),q=tier(i+1,j),u=tier(i,j+1),v=tier(i+1,j+1);
        const c=tint(green[Math.min(3,j)],1+.052*sin(17*i+z));
        m.face(q,p,u,v,c);
        if(m.near&&j>0) {
          const lip=[(p[0]+q[0])*.565-x*.13, .45*p[1]+.55*q[1]-.12, (p[2]+q[2])*.565-z*.13];
          m.tri(q,p,lip,tint(c,.68));
          m.tri(u,lip,p,tint(c,.935));
          m.tri(q,lip,u,tint(c,1.06));
        }
      }
      m.tri(b,tier(i+1,5),tier(i,5),green[3]);
    }
    if(!m.near)continue;
    m.box(x,z,1.79,1.79,y-.2,y+.013,0x77634d);
    for(const s of pair) {
      m.box(x+s*.91,z,.135,1.94,y-.26,y+.059,stone);
      m.box(x,z+s*.91,1.68,.135,y-.26,y+.059,stone);
    }
    for(let i=0;i<6;i++){
      const a=i*2.4+z;
      m.beam([x,y+1.24,z],[x+1.39*cos(a),y+h*.36,z+1.39*sin(a)],.1,stem);
    }
  }
}
