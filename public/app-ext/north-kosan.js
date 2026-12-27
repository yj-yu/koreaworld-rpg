// Kosan orchard roads w254651415, w806169398, w806169399 and w254644744.
// The orchard blocks follow the mapped lanes. Row spacing, individual
// trees, boxes and parked equipment are estimates. See NORTH_PHOTOS.md.
import { workshop, footprint, plotHeight } from './north-display-kit.js';

const {sin,cos,PI,min,max,floor,ceil,round,hypot,abs}=Math;
const white=0xffffff,steel=0x8e9898,post=0xe3dfc9,bark=0x695442;
const orchardA=[3,3,184,202],orchardB=[195,3,184,202];
const twig=[385,3,123,101],fruit=[388,110,51,48],basket=[446,110,61,45];
const load=[386,163,79,50],tread=[471,165,34,49];
const earth=[4,215,181,34],blades=[197,214,178,36];
const signs=[-1,1];
const angle=PI/180;

function randomSeries(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
}

function sheet(T){
  const map=new T.DataTexture(new Uint8Array(512*256*4),512,256);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  return map;
}

// Paint the same branch skeleton in every season. Keep the leafy
// sprays and the apples on separate seeds so flowering does not
// move the supporting twigs, even as the user approaches the row.
function paint(map,stage){
  const pixels=map.image.data;
  pixels.fill(0);
  const spring=stage==='spring',bare=stage==='bare',ripe=stage==='ripe';
  const leaf=spring?[0x5e873f,0x759c45,0x91af55,0xa0b85b]:
    stage==='autumn'?[0x898e39,0x829d43,0xa7ac48,0xc19841]:
    [0x345f31,0x527933,0x658e3a,0x87a748];
  function ink(x,y,c){
    const i=((255-y)*512+x)*4;
    pixels[i]=c>>16;pixels[i+1]=c>>8;pixels[i+2]=c;pixels[i+3]=255;
  }
  function rect(x,y,w,h,c){
    for(let i=0;i<w;i++)for(let j=0;j<h;j++)ink(x+i,y+j,c);
  }
  function disc(x,y,r,c){
    const a=round(x),b=round(y),n=floor(r);
    for(let i=-n;i<=n;i++){
      const k=floor(Math.sqrt(max(0,r*r-i*i)));
      for(let j=-k;j<=k;j++)ink(a+i,b+j,c);
    }
  }
  function line(x,y,u,v,r,c){
    const count=ceil(hypot(u-x,v-y))||1;
    for(let i=0;i<=count;i++)disc(x+(u-x)*(i/count),y+(v-y)*(i/count),r,c);
  }
  function apple(x,y,r,red){
    disc(x,y,r,red?0x9d3130:0x6c8825);
    disc(x+.08*r,y-.11*r,r*.86,red?0xdc4937:0xb3c633);
    disc(x+.28*r,y-.41*r,r*.44,red?0xf37a41:0xdada46);
    disc(x+.38*r,y-.51*r,r*.12,0xffdfad);
  }
  const branch=randomSeries(1365),leaves=randomSeries(36069),crop=randomSeries(232);
  // Clip the sprays at their own atlas gutters.
  function spray(x,y,r,art){
    const [u,v,w,h]=art;
    if(x<u+8||x>u+w-8||y<v+8||y>v+h-8)return;
    const a=leaves()*PI;
    for(let i=0;i<5;i++){
      const c=leaf[floor(leaves()*4)],t=i*1.29+a;
      line(x,y,x+cos(t)*r,y+sin(t)*r,r*.364,c);
    }
  }
  function shoots(art,x,y,u,v,r){
    line(x,y,u,v,r,bark);
    for(let k=1;k<=7;k++){
      const q=k/7,t=q*1.23+.12+branch()*.36;
      const a=x+(u-x)*q,b=y+(v-y)*q;
      const l=10+branch()*16;
      const f=a+(k%2?1:-1)*cos(t)*l,g=b-sin(t)*l;
      const [sx,sy,w]=art;
      const i=min(sx+w-7,max(sx+7,f)),j=max(sy+7,g);
      line(a,b,i,j,.7,0x6f563f);
      if(bare)continue;
      for(let z=0;z<=5;z++){
        const p=z/5;
        spray(a+(i-a)*p+(leaves()-.5)*7,b+(j-b)*p+(leaves()-.5)*6,3.2+leaves()*2.04,art);
      }
      if(i<sx+10||i>sx+w-10||j<sy+11)continue;
      if(spring){
        for(let k=0;k<4;k++){
          const x=i+(crop()-.5)*12,y=j+(crop()-.5)*10;
          disc(x,y,1.9,0xffebec);disc(x,y,.55,0xe8b578);
        }
      }else if(crop()<(ripe?.41:stage==='summer'?.29:.08)){
        line(i,j,i,j+5,.5,0x644732);
        apple(i,j+6,2+crop()*1.47,ripe||stage==='autumn');
      }
    }
  }
  for(const art of [orchardA,orchardB]){
    const x=art[0]+art[2]*.5;
    line(x,204,x+.4,160,3,0x574639);
    line(x+.62,190,x-2,74,1.87,bark);
    line(x-2,74,x+4,25,1,0x725643);
    for(const f of signs)for(let i=0;i<10;i++){
      const y=167-i*12.4-branch()*12,r=67*(1-(i/12)**2);
      shoots(art,x,y,x+f*(r+branch()*15),max(14,y-23-branch()*29),i<5?1.25:.92);
    }
  }
  for(const f of signs)for(let i=0;i<4;i++){
    const y=97-i*14;
    shoots(twig,446,y,446+f*(28+branch()*21),max(17,y-21-branch()*24),1.16);
  }
  line(446,103,446,38,1.6,bark);

  if(ripe||stage==='summer'){
    line(413,132,419,112,1,0x67573a);
    apple(413,137,17,ripe);
    line(415,120,402,115,2.1,0x527a2b);
  }
  // Slotted packing boxes, with a dark inside line below the turned lip.
  const ivory=0xf4ede1;
  for(let y=111;y<155;y+=7)rect(446,y,61,2,ivory);
  for(let x=447;x<507;x+=5)rect(x,110,1,45,0xe5ddd0);
  for(const x of [446,466,484,504])rect(x,110,3,45,ivory);
  rect(446,110,61,3,ivory);rect(446,152,61,3,ivory);
  // Leave an open handhold below the upper rail even at a distance.
  for(let j=114;j<122;j++)for(let i=467;i<=485;i++){
    if((j===114||j===121)&&(i===467||i===485))continue;
    pixels[((255-j)*512+i)*4+3]=0;
  }
  if(ripe){
    rect(386,163,79,50,0x723928);
    for(let j=0;j<4;j++)for(let i=0;i<6;i++)
      apple(392+i*13+crop()*1.89,168+j*12+crop()*1.59,5.84,crop()<.91);
    // The upper layer and crate rim shade the fruit underneath.
    for(let j=163;j<213;j++)for(let i=386;i<465;i++){
      const m=4*((255-j)*512+i);
      const f=min(1,(i-385)/9,(465-i)/9,(j-162)/9,(213-j)/9);
      for(let c=0;c<3;c++)pixels[m+c]*=.397+.346*f;
    }
  }
  for(let x=471;x<505;x++){
    const h=48;
    for(let y=0;y<h;y++){
      const t=(y+floor(abs(x-488)*.62))%11;
      ink(x,166+y,t<2?0x232328:t<8?0x474645:0x302f32);
    }
  }
  const soil=randomSeries(900);
  for(let i=4;i<185;i++){
    const n=round(soil()*4);
    for(let j=215+n;j<249-n;j++){
      const v=floor(soil()*24)+min(12,abs(j-232));
      ink(i,j,0x624b35+v*0x10101);
    }
  }
  for(let i=0;i<310;i++){
    const x=203+soil()*165,y=248;
    line(x,y,x+(soil()-.5)*13,y-soil()*28-.83,.78,bare?0x958050:leaf[i%4]);
  }
  rect(473,220,36,34,white);
  map.needsUpdate=true;
}

// Join a narrow span using an arbitrary local axis. The two other
// axes are perpendicular to it, even on the inclined control rods.
function rod({face},a,b,r,colour,n=4){
  const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
  const h=hypot(dx,dz),l=hypot(dx,dy,dz);
  const u=h?dz/h:1,v=h?-dx/h:0;
  const point=(p,i)=>{
    const t=(i+.5)*2*PI/n,c=cos(t)*r,s=sin(t)*r/l;
    return [p[0]+c*u+s*dy*v,p[1]+s*h,p[2]+c*v-s*dy*u];
  };
  for(let i=0;i<n;i++)face(point(a,i),point(a,i+1),point(b,i+1),point(b,i),colour,null,.87);
}

function sprig({face},x,z,y,t,width,h,art,c=white){
  const a=cos(t)*width*.5,b=sin(t)*width*.5;
  face([x-a,y,z-b],[x+a,y,z+b],[x+a,y+h,z+b],[x-a,y+h,z-b],c,art,.8);
}

// Closest trees have a round leader and real spurs carrying the fruit.
// Further up each row use two or three intersecting leafy profiles.
function tree(kit,x,z,y,rnd,detail,frames){
  const w=2.64+rnd()*.58,h=2.62+rnd()*.57;
  const t=rnd()*PI,colours=[0xf3f7ec,white,0xebeada,0xe4f2df];
  const c=colours[floor(4*rnd())],art=rnd()>.5?orchardA:orchardB;
  const step=detail?PI/3:PI*.5;
  if(detail<2){
    for(let i=0;i<(detail?3:2);i++)sprig(kit,x,z,y-.059,t+step*i,w,h,i%2?orchardB:art,c);
    return;
  }
  const {boughs,planes,spurs}=frames;
  boughs.push([x,y,z,h,t]);
  for(let i=0;i<3;i++)planes.push([x,z,y-.059,t+step*i,w,h,i%2?orchardB:art,c]);
  rod(kit,[x,y-.06,z],[x+.031,y+h*.76,z],.062,bark,5);
  for(let i=0;i<5;i++){
    const a=t+i*2.38,b=y+.54+i*.279,r=.87-i*.058;
    const u=x+cos(a)*r,v=z+sin(a)*r;
    rod(kit,[x,b,z],[u,b+.34,v],.029,bark,3);
    planes.push([u,v,b+.25,a+1.4,.936,.7,twig]);
    for(let j=0;j<3;j++){
      const ax=u+cos(a+j*1.97)*.213,az=v+sin(a+j*1.97)*.213;
      const s=.136+rnd()*.054;
      const low=b+.196+rnd()*.205,t=a+1.24+j*.48;
      // The centre of the painted apple is at (413,137) in the sheet.
      // Record it once so the near model follows the tree generator.
      spurs.push([ax-s*cos(t)/102,low+s*21/48,az-s*sin(t)/102,s,t,u,b+.34,v]);
    }
  }
}

function stake(kit,x,z,y,close){
  const h=2.765;
  if(close){
    kit.box(x,y+1.308,z,.099,h+.149,.099,post);
    for(const b of [1.17,2.31])kit.box(x,y+b,z,.112,.046,.112,steel);
  }else{
    sprig(kit,x,z,y-.075,0,.103,h+.075,null,post);
    sprig(kit,x,z,y-.075,PI*.5,.103,h+.075,null,post);
  }
}

// Keep all four mouths of the junction open. Cut the beds back a
// little further at the corner where the hand tractor turns in.
function row(kit,level,f,g,j,rnd,bounds,frames){
  const x=f*(11.46+4.47*j),near=g>0&&f>0;
  const start=near&&j<3?14.2:10.31+.74*rnd();
  const step=3.02+.11*rnd(),n=29-(j%4);
  const yAt=z=>level(x,g*z);
  const detail=near&&j<=2;
  const zAt=i=>start+step*i;
  const last=zAt(n-1);
  bounds(x,g*(start+last)/2,.214,(last-start)/2+.48,3.16);
  let prev;
  for(let i=0;i<n;i++){
    const v=zAt(i),z=v*g,y=yAt(v);
    const close=detail&&i<4;
    tree(kit,x+(rnd()-.5)*.13,z,y,rnd,close?2:j<=8&&i<7?1:0,frames);
    if(i%5===0 || i===n-1){
      const h=level(x+.16,z);
      stake(kit,x+.16,z,h,i===0&&j<4);
      if(prev)for(const a of [1.17,2.31]){
        const [u,t]=prev,w=x+.16;
        kit.face([w,t+a,u],[w,h+a,z],[w,h+a+.019,z],[w,t+a+.019,u],steel);
      }
      prev=[z,h];
    }
  }
  for(let i=0;i<n;i+=2){
    const a=g*(zAt(i)-(i===0?1.25:1.687)),b=g*(zAt(min(n-1,i+1))+1.677);
    const p=(s,v)=>[x+s*.99,level(x+s*.99,v)+.038,v];
    kit.face(p(-1,a),p(1,a),p(1,b),p(-1,b),white,earth);
    if(i<9){
      const w=x+f*(.89+rnd()*.22),z=(a+b)*.5;
      sprig(kit,w,z,level(w,z)-.09,1.39+rnd()*.29,4.62,.33+rnd()*.26,blades);
    }
  }
}

// Wheel axis along X. Two sidewalls, inset yellow hub, rubber tread
// with diagonal ribs and a cap on the outside of each axle.
function wheel(kit,x,y,z,r,d,side,small){
  const rim=small?0xd0d8d3:0xd8ad55,rubber=0x323236;
  const n=small?10:14,u=x+d*side/2,v=x-d*side/2;
  const point=(p,s,i)=>[p,y+s*r*cos(i*2*PI/n),z+s*r*sin(i*2*PI/n)];
  for(let i=0;i<n;i++){
    const next=i+1;
    kit.face(point(v,1,i),point(u,1,i),point(u,1,next),point(v,1,next),white,tread);
    kit.face(point(v,1,i),point(v,1,next),[v,y,z],null,rubber);
    for(const [h,k,c] of [[1,.88,0x292a30],[.88,.49,rubber],[.49,.41,rim]]){
      const a=u+(h===.88?.019:0)*side,b=u+(k===.88?.019:0)*side;
      kit.face(point(a,h,i),point(a,h,next),point(b,k,next),point(b,k,i),c);
    }
    kit.face(point(u,.41,i),point(u,.41,next),[u+.013*side,y,z],null,small?0x979f98:0xb98539);
    if(!small){
      for(const q of signs)
        kit.face(point(x,1.046,i),point(x+q*d*.535,1.031,i+.41),
          point(x+q*d*.535,1.012,i+.67),point(x,1.016,i+.24),0x292930);
    }
  }
  rod(kit,[u,y,z],[u+side*.059,y,z],r*.172,steel,7);
  kit.box(u+side*.061,y,z,.011,r*.184,r*.184,rubber);
}

function crate(kit,rails,x,y,z,full){
  rails.push([x,y,z,!!full]);
  const w=.597,d=.391,h=.286,t=y+h,ivory=0xf2eddf;
  const a=x-w*.5,b=x+w*.5,f=z+d*.5,k=z-d*.5;
  const rim=[[a,f],[b,f],[b,k],[a,k]];
  for(let i=0;i<4;i++){
    const [u,v]=rim[i],[l,r]=rim[(i+1)%4];
    kit.face([u,y,v],[l,y,r],[l,t,r],[u,t,v],white,basket,.81);
    const inner=(u,v)=>[u+(x-u)*.108,t,v+(z-v)*.124];
    kit.face([u,t,v],[l,t,r],inner(l,r),inner(u,v),ivory);
    // Fruit below the top layer shows through the slats. This piece
    // of the same texture goes clear when the boxes are empty.
    const wall=(p,q,s)=>[p+(x-p)*s,y+.017,q+(z-q)*s];
    const front=(p,q)=>[p+(x-p)*.152,t-.032,q+(z-q)*.152];
    kit.face(wall(u,v,.084),wall(l,r,.084),front(l,r),front(u,v),0xe7b9a6,
      u===l?[389,169,49,33]:[387,171,77,33],.71);
  }
  const deck=(y,c,art)=>kit.face([a,y,f],[b,y,f],[b,y,k],[a,y,k],c,art);
  deck(y,0xbcb5a2);
  deck(t-.032,white,load);
  if(full)full.push([x,t,z]);
}

function harvest(kit,level,bounds,full,rails){
  const {box,face}=kit,red=0xbe342a,blue=0x2161a0,shade=0x293538;
  const green=0x2a7a55,mint=0x5ba276,cream=0xffefd5;
  const x=13.46,z=11.54,y=level(x,z),rear=z-2.72;
  bounds(x,z-1.44,.83,2.084,1.42);
  // Worn apron and the two ruts leading back to the lane.
  const bed=(a,b,l,r,c)=>{
    const p=(i,j)=>[i,level(i,j)+.021,j];
    kit.face(p(a,l),p(b,l),p(b,r),p(a,r),c,earth);
  };
  for(const s of signs){
    const u=x+s*.66;
    bed(u-.17,u+.17,5.25,z-.09,0xc0ac89);
  }
  for(let i=0;i<4;i++){
    const a=10.37+2.041*i,t=7.73+.22*cos(i);
    bed(a,a+2.039,t,10.91+.447*sin(i),0xfff6e7);
  }
  // Water-cooled single-cylinder engine, fuel cap, grille, exhaust.
  box(x,y+.34,z,.36,.24,.746,blue);
  box(x,y+.492,z,.451,.101,.877,0x244870);
  box(x,y+.69,z+.092,.418,.302,.654,red);
  box(x,y+.84,z+.089,.398,.07,.635,0xcc4735);
  kit.barrel(x,z+.224,[[y+.868,.061,steel],[y+.902,.052]],8);
  box(x,y+.68,z+.426,.399,.293,.048,0xbbbcb1);
  box(x,y+.68,z+.454,.347,.222,.021,shade);
  for(let i=0;i<6;i++)box(x,y+.593+.035*i,z+.467,.347,.011,.012,steel);
  for(const s of signs){
    box(x+s*.218,y+.692,z+.181,.021,.118,.278,shade);
    for(let i=0;i<5;i++)box(x+s*.234,y+.69,z+.071+i*.053,.012,.128,.014,steel);
    box(x+s*.139,y+.839,z+.422,.097,.079,.049,cream);
  }
  kit.barrel(x-.132,z-.14,[[y+.857,.026,shade],[y+.917,.027,steel],
    [y+.931,.059,shade],[y+1.188,.059,steel],[y+1.2,.027,shade],[y+1.316,.027]],7);
  rod(kit,[x-.134,y+.51,z-.369],[x-.342,y+.69,z-.343],.023,shade);
  // Blue drawbar, bend in the handles, the two brakes and their levers.
  box(x,y+.387,z-1.08,.118,.112,1.616,blue);
  box(x,y+.324,z-.12,.925,.106,.115,shade);
  for(const s of signs){
    const u=x+.444*s;
    wheel(kit,u,level(u,z-.116)+.334,z-.116,.342,.208,s,false);
    box(u,y+.745,z-.133,.253,.056,.585,blue);
    rod(kit,[x+s*.121,y+.413,z-.348],[x+s*.353,y+1.014,z-1.064],.039,blue,6);
    rod(kit,[x+s*.353,y+1.014,z-1.064],[x+s*.353,y+1.028,z-1.522],.029,blue,5);
    rod(kit,[x+s*.353,y+1.028,z-1.372],[x+s*.353,y+1.032,z-1.565],.036,shade,6);
    rod(kit,[x+s*.353,y+.988,z-1.305],[x+s*.353,y+.956,z-1.526],.015,steel);
  }
  box(x,y+.982,z-1.03,.72,.046,.052,blue);
  box(x,y+.767,z-1.875,.713,.105,.347,shade);
  box(x,y+.566,z-1.875,.128,.341,.112,green);
  // Green two-wheeled trailer. Leave one place in its top row empty.
  box(x,y+.318,rear,1.406,.126,.127,shade);
  for(const s of signs){
    box(x+s*.43,y+.462,rear,.103,.218,.175,steel);
    box(x+s*.398,y+.473,rear,.099,.121,1.495,shade);
    box(x+s*.315,y+.312,z-1.756,.292,.053,.421,green);
    rod(kit,[x,y+.386,z-1.065],[x+s*.323,y+.333,z-1.767],.048,green);
    rod(kit,[x,y+.373,z-.045],[x+s*.438,y+.727,z-.269],.029,blue);
    rod(kit,[x+s*.364,y+.726,z+.062],[x+s*.246,y+.416,z+.073],.031,blue);
    box(x+s*.309,y+.629,z-.258,.077,.153,.054,blue);
    box(x+s*.305,y+.601,z-.227,.103,.044,.042,cream);
    rod(kit,[x+s*.31,y+.542,z-.244],[x+s*.174,y+.446,z-.263],.029,shade);
    rod(kit,[x+s*.343,y+.978,z-1.288],[x+s*.179,y+.451,z-.453],.012,shade,3);
  }
  rod(kit,[x+.071,y+.39,z-.762],[x+.18,y+.779,z-.947],.019,steel);
  box(x+.18,y+.786,z-.947,.05,.068,.05,red);
  box(x,y+.244,z+.162,.23,.083,.491,shade);
  box(x,y+.554,rear,1.342,.108,1.484,green);
  for(const s of signs){
    const u=x+s*.705;
    wheel(kit,u,level(u,rear)+.294,rear,.302,.144,s,true);
    box(x+s*.66,y+.757,rear,.055,.358,1.502,green);
    box(x+s*.66,y+.937,rear,.082,.043,1.546,mint);
    for(let i=-1;i<=1;i++)box(x+s*.702,y+.747,rear+i*.592,.04,.353,.045,mint);
    box(x,y+.757,rear+s*.731,1.333,.351,.052,green);
    box(x,y+.944,rear+s*.736,1.392,.04,.069,mint);
    box(x+s*.52,y+.581,rear-.769,.119,.073,.052,red);
    for(let j=-1;j<=1;j++){
      crate(kit,rails,x+s*.304,y+.612,rear+j*.437,j===0&&s>0?full:null);
      if(s<0||j!==0)crate(kit,rails,x+s*.304,y+.907,rear+j*.437,full);
    }
  }
  for(const [u,v,n] of [[11.52,9.61,3],[12.19,9.61,2],[11.48,10.091,1],
    [12.15,10.091,2],[11.597,10.564,1],[16.224,9.03,3],[16.889,9.085,2],
    [17.523,9.048,3],[16.24,9.544,1],[16.88,9.546,1],[17.541,9.53,2]]){
    const base=level(u,v);
    for(let i=0;i<n;i++)crate(kit,rails,u,base+.293*i,v,i===n-1?full:null);
  }
  bounds(11.86,10.075,.689,.717,.91);
  bounds(16.87,9.29,.981,.482,.9);
}

// The last layer stands a few centimetres proud of the rim. The
// lower layer uses the same dappled fill as the fruit in the trees.
function apples({face},full,caps){
  const rnd=randomSeries(159);
  for(const [x,y,z] of full){
    for(let j=0;j<3;j++)for(let i=0;i<4;i++){
      if(rnd()<.26)continue;
      const u=x+(i-1.5)*.121+(rnd()-.5)*.032,v=z+(j-1)*.111+(rnd()-.5)*.027;
      const r=.048+rnd()*.008,b=y-.031,h=b+r*(.28+rnd()*.5);
      const colour=rnd()<.13?0xc2cf3a:rnd()<.6?0xd94229:0xb2292c;
      caps.push([u,b,v,r,h,colour]);
      const p=(k,f,t)=>[u+cos(k*PI*.4+v)*f*r,t,v+sin(k*PI*.4+v)*f*r];
      const bottom=k=>p(k,1,b-.003),rim=k=>p(k,.722,h+.456*r);
      for(let k=0;k<5;k++){
        face(bottom(k),rim(k),rim(k+1),bottom(k+1),colour,null,.87);
        face(rim(k),[u,h+r*.52,v],rim(k+1),null,colour);
      }
    }
  }
}

export function createScenery({T,scene,collider,sites:[origin],terrain}){
  const {x,z,angle:a}=origin,c=cos(angle*a),s=sin(angle*a);
  const tx=floor(x/1000),tz=floor(z/1000),blocks=[];
  let job,mesh,cut,stopped=false,stage='summer',season,day;
  const spurs=[],boughs=[];
  const crates={rails:[],caps:[]};
  let closePacking=false;
  function packing(active){
    if(closePacking===active)return;
    closePacking=active;
    range();
  }
  let first=0,roundFruit=false,pruned=false;
  function detail(active){
    roundFruit=active;
    range();
  }
  function prune(active){
    pruned=active;
    range();
  }
  function canPrune(){
    return !!mesh&&(roundFruit||stage!=='ripe'&&stage!=='summer');
  }
  function range(){
    if(!mesh)return;
    const g=mesh.geometry,skip=pruned&&canPrune()?first:roundFruit?spurs.length*6:0;
    g.setDrawRange(skip,(stage==='ripe'&&!closePacking?g.index.count:cut)-skip);
  }
  function watch(read,now=Date.now()){
    if(!read||stopped)return;
    const d=floor((now+32400000)/86400000);
    if(read===season&&day===d)return;
    season=read;day=d;
    const {k,a}=read(now,38.8675,178);
    const month=new Date(now+32400000).getUTCMonth();
    // The September harvest precedes the local autumn leaf colour.
    const next=(k==='autumn'&&!(a>.56))||(k==='summer'&&month>=8&&month<=9)?'ripe':k;
    if(next===stage)return;
    stage=next;
    if(mesh){
      paint(mesh.material.map,next);
      range();
    }
  }
  function* assemble(level){
    const kit=workshop(T,256,[492,235,0,0]),rnd=randomSeries(163543);
    function bounds(u,v,w,d,top){
      let low=level(u,v),high=low;
      for(let i=0,n=ceil(d/2);i<=n;i++){
        const h=level(u,v-d+2*d*i/n);
        low=min(low,h);high=max(high,h);
      }
      blocks.push(footprint({x:x+u*c-v*s,z:z+u*s+v*c,y:low,angle:a},w,-d,d,top+high-low));
    }
    kit.place(0,0,0,a);
    const full=[];
    const frames={spurs,boughs,planes:[]};
    harvest(kit,level,bounds,full,crates.rails);
    yield;
    for(const f of signs)for(const g of signs)for(let j=0;j<16;j++){
      row(kit,level,f,g,j,rnd,bounds,frames);
      if(j%4===3)yield;
    }
    const start=kit.count;
    apples(kit,full,crates.caps);
    for(const [x,y,z,s,t] of spurs){
      sprig(kit,x+s*cos(t)/102,z+s*sin(t)/102,y-s*21/48,t,s,s,fruit);
    }
    for(const args of frames.planes)sprig(kit,...args);
    const geo=kit.finish(),map=sheet(T);
    // Flat apples, flat canopies, permanent geometry and full crates.
    // The canopy only replaces the flat fruit after the spurs are ready.
    const indices=geo.index.array,n=(spurs.length+frames.planes.length)*6;
    first=n;
    if(n){
      const cards=indices.slice(-n);
      indices.copyWithin(n,0,indices.length-n);
      indices.set(cards);
    }
    cut=indices.indexOf(start);
    geo.setDrawRange(0,stage==='ripe'?geo.index.count:cut);
    paint(map,stage);
    const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.37});
    mesh=new T.Mesh(geo,mat);
    mesh.name='KP Kosan apple orchard';mesh.position.set(x,0,z);
    mesh.receiveShadow=true;mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(blocks);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(stopped)return;
    const at=plotHeight(tx,tz,tile);
    job=assemble((u,v)=>at(x+u*c-v*s,z+u*s+v*c));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  function dispose(){
    if(stopped)return;
    stopped=true;
    if(!mesh){job?.return();return;}
    collider?.removeExtra(blocks);
    scene.remove(mesh);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=job=null;
  }
  return {ready,watch,detail,prune,dispose,packing,
    get crates(){return mesh?crates:null;},
    get boughs(){return mesh?boughs:null;},
    get canPrune(){return canPrune();},
    get stage(){return stage;},
    get ripe(){return !!mesh&&stage==='ripe';},
    get spurs(){return mesh?spurs:null;},
    get fruit(){return !!mesh&&(stage==='summer'||stage==='ripe');}
  };
}
