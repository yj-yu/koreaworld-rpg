// A field beside the Posang lane. See NORTH_PHOTOS.md for the
// Manpo harvest sequence and the limits of the placement.
import {footprint,plotHeight,workshop} from './north-display-kit.js';
import {rod} from './north-moorings.js';
import {arm,rings} from './north-arm-poses.js';
import {skinned} from './north-pedestrian.js';

const {PI,abs,sin,cos,hypot,min,max,floor,round}=Math;
const tau=2*PI,degree=PI/180,sides=[-1,1];
const umber=0x65402a,tan=0xbc7444,hide=0xc47a43,sienna=0x955633;
const neck=0xa6643c,mahogany=0x753e2e,mud=0x4a3328,hoof=0x42352e;
const bone=0xe0c8a0,ebony=0x231c1a,lip=0x684639,ink=0x171615;
const brass=0xc7984b,stack=0xcfa651,sisal=0xc2a372,rope=0xac8958;
const cart=0xa48160,plank=0xb09471,pine=0xc5a580,grain=0xefcb86;
const bark=0x755b47,iron=0x665951,steel=0x98918a,joint=0x514a43;
const black=0x24222a,khaki=0x766552,brown=0x6b4835,linen=0xeae0cf;
const red=0xb62d40,berry=0x8b1c38,white=0xfff8ef,navy=0x263147,blue=0x3664a2;
const skin=0xc38a5e,clay=0xa56a49,rose=0xce956f,jeans=0x2c3546;
const scale=128,blank=[510,2,0,0];

// A section lists the centre, two radii perpendicular to the long
// axis and the colour of the strip that ends there. Turn each
// section independently for a lowered head and doubled-back feet.
function sweep(kit,rows,n,axis=0,shade){
  const j=(axis+1)%3,k=(axis+2)%3;
  let prev;
  for(const [step,row] of rows.entries()){
    const [x,y,z,r,h,col]=row;
    const point=t=>{
      const v=[x,y,z];
      v[j]+=r*cos(t);v[k]+=h*sin(t);
      return v;
    };
    const a=Array.from({length:n},(_,m)=>point(m*tau/n));
    for(let m=0;m<n;m++){
      const l=(m+1)%n;
      const hue=shade?.(step,(m+.5)*tau/n)??col;
      if(prev){
        kit.face(prev[m],prev[l],a[l],null,hue);
        kit.face(prev[m],a[l],a[m],null,hue);
      }else kit.face([x,y,z],a[l],a[m],null,hue);
      if(step===rows.length-1)kit.face([x,y,z],a[m],a[l],null,hue);
    }
    prev=a;
  }
}
function bean(kit,x,y,z,a,b,c,color,n=7){
  const row=t=>[x+a*sin(t),y,z,b*cos(t),c*cos(t),color];
  sweep(kit,[-1.42,-.61,.19,.912,1.42].map(row),n);
}
function line(kit,points,r,col){
  for(let i=1;i<points.length;i++)rod(kit,points[i-1],points[i],r,col);
}


// Rigid local frames for the box, axle and each person. Tilt the cart
// on the two wheel contacts. The figures stand upright on their own feet.
function frame(kit,[x,y,z],angle=0,pitch=0,roll=0){
  const c=cos(angle*degree),s=sin(angle*degree);
  const a=cos(pitch),b=sin(pitch),d=cos(roll),e=sin(roll);
  function point([x0,y0,z0]){
    const u=x0*d-y0*e,h=y0*d+x0*e;
    const v=z0*a-h*b;
    return [x+u*c-v*s,y+h*a+z0*b,z+u*s+v*c];
  }
  function face(p,q,r,t,...rest){
    kit.face(point(p),point(q),point(r),t&&point(t),...rest);
  }
  function box(x,y,z,w,h,d,col,art){
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,f=z+d*.5,k=z-d*.5;
    const A=[l,b,f],B=[r,b,f],C=[r,t,f],D=[l,t,f];
    const E=[l,b,k],F=[r,b,k],G=[r,t,k],H=[l,t,k];
    face(A,B,C,D,col,art,.82);face(F,E,H,G,col,art,.82);
    face(B,F,G,C,col,art,.82);face(E,A,D,H,col,art,.82);
    face(D,C,G,H,col,art);face(E,F,B,A,col);
  }
  return {point:kit.point?p=>kit.point(point(p)):point,face,box};
}

const leaf=[310,4,100,120],straw=[418,4,88,120],soil=[136,56,166,36],furrows=[136,99,166,25];
const calico=[4,58,123,66];
const wood=[4,4,224,45],weave=[236,4,66,46];
function* materials(T){
  const width=512,pixels=new Uint8Array(4*width*scale).fill(255);
  function paint([x,y,w,h],ink){
    const low=k=>max(0,min(255,k));
    for(let j=-3;j<h+3;j++)for(let i=-3;i<w+3;i++){
      const u=max(.5,min(w-.5,i+.5))/w,v=max(.5,min(h-.5,j+.5))/h;
      const k=((scale-1-y-j)*width+x+i)*4;
      const grit=((abs(71*i+257*j+97*i*j)+17)%41-20);
      const [r,g,b,a=255]=ink(u,v,grit);
      pixels[k]=low(r);pixels[k+1]=low(g);pixels[k+2]=low(b);pixels[k+3]=a;
    }
  }
  paint(wood,(u,v,grain)=>{
    const knot=hypot((u-.357)*8,v-.49);
    const b=v-.09*cos(5*u)-.05*cos(14*u)+.073*cos(12*knot)*max(0,1.1-knot*1.7);
    const s=222+grain*.52+15*sin(b*66)+6*cos(b*102+7*u)-17*min(1,abs(2*v-1));
    const t=s-(knot<.12?63:knot<.19?27:0)+min(15,u*55);
    return [t+3,t+1,t-4];
  });
  paint(weave,(u,v,g)=>{
    const k=241+g*.381+6*sin(95*v)+6*sin(137*u+cos(7*v));
    return [k+1,k,k-4];
  });
  yield;
  // Repeating blue flowers with small plain selvages on the kerchief.
  paint(calico,(u,v,g)=>{
    const a=u*4+.38*sin(7*v),b=v*2+.33*cos(9*u);
    const x=a-floor(a)-.5,y=b-floor(b)-.5;
    const r=hypot(x,y),t=Math.atan2(x,y);
    const flower=.28+.116*cos(5*t);
    const s=.5*g+12*sin(11*u+v*2);
    if(v<.045||v>.945||r<flower&&r>.113)return [34+s,76+s,141+s];
    if(r<.136||r<flower+.043)return [122+s,163+s,199+s];
    return [239+s,242+s,236+s];
  });
  yield;
  // The pale vein follows a fluted blade, branching to a scalloped
  // edge. Both halves of a leaf share a crease and a strip of light.
  paint(leaf,(u,v,g)=>{
    const x=u*2-1,a=abs(x);
    const width=(.071+.918*sin(PI*v**.783)**.408)*(1+.05*sin(43*v+7*x)+.027*sin(91*v));
    const q=6*v+1.09*a*a+1.19*a+.061*sin(23*v-12*a);
    const rib=a<.012+.127*v||abs(q-round(q))<.05-.024*a;
    const s=194+21*cos(23*a+9*v)+17*sin(19*v-7*x)+g*.777+(rib?52:0);
    const hole=(x-.62)**2+(v-.41)**2*4<.0006||abs(x+.563)+abs(v-.234)*2<.047;
    return [s+3,s+6,s,a<width&&!hole?255:0];
  });
  yield;
  paint(straw,(u,v,g)=>{
    const a=abs(u-.5),b=cos(13*v+u*5);
    const x=10*u+.417*sin(u*13+v*1.47)+.177*cos(7*v+u*31),q=x-floor(x);
    const ridge=sin((3.3+cos(.4*v))*q)*28+16*cos(31*u+4*b);
    const shade=q<.153?33:0;
    const n=192+g*.74+ridge+b*13+min(11,(.4-a)*69)-shade;
    return [n+7,n,n-11];
  });
  paint(soil,(u,v,g)=>{
    const t=u*4+cos(16*v+u*3)*.155+.183*sin(44*u);
    const grit=cos(9*t+sin(9*v+6*u))+sin(72*v+8*u)+cos(9*u+18*v-3*sin(42*v));
    const s=198+g*1.513+grit*6+8*cos(27*v+.74*cos(24*u));
    return [s+4,s,s-7];
  });
  yield;
  function rows(bare){
    paint(furrows,(u,v,g)=>{
      const side=min(1,121*min(u,1-u),44*min(v,1-v));
      const bend=.131*sin(4*v+7*u)+.078*sin(15*v+cos(8*u))+.043*cos(33*u+9*v);
      const p=tau*(u*19+bend);
      const mark=21*cos(p)+7*sin(2*p)-10*cos(p*.5);
      const drift=12*sin(18*u+11*v)+8*cos(51*u-12*v);
      const t=204+g*1.22+drift+side*mark+(1-side)*22;
      const end=min(166*min(u,1-u),31*min(v,1-v));
      const fringe=.492+.364*sin(91*u+8*cos(23*v))+.227*sin(164*u-59*v);
      if(!bare)return [t+3,t,t-6,end<fringe?0:255];
      // In winter the ground shows through the ends of the rows,
      // windswept crests and occasional pockets in the furrows.
      const bank=2.8+1.43*sin(17*u+8*v)+.95*cos(24*v)+.67*sin(39*u-9*v);
      const pool=drift+mark*.517+g*.61+25*cos(13*u+6*v)+15*sin(17*v-9*u);
      const patch=pool+max(0,bank+fringe-end)*34;
      const t0=t+min(53,patch*.71);
      return [t0+4,t0+2,t0-2,patch>37?0:255];
    });
  }
  rows(false);
  yield;
  const map=new T.DataTexture(pixels,width,scale);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  let winter=false;
  function season(bare){
    if(bare===winter)return;
    winter=bare;rows(bare);
    map.needsUpdate=true;
  }
  return {map,season};
}

// Folded forelegs and a pelvis resting to one side. Deepen the
// brisket between the knees but keep the rib cage off the soil.
function body(kit){
  const rows=[
    [-1.084,.798,-.105,.224,.187,mahogany],
    [-.983,.757,-.076,.299,.206,neck],
    [-.843,.686,-.026,.343,.229,neck],
    [-.741,.607,-.005,.409,.262,tan],
    [-.628,.506,.02,.504,.326,tan],
    [-.482,.483,.019,.492,.374,tan],
    [-.321,.43,.018,.433,.374,hide],
    [-.116,.401,.031,.401,.404,hide],
    [.152,.394,.034,.397,.447,hide],
    [.365,.401,.026,.391,.414,hide],
    [.513,.435,.017,.354,.399,tan],
    [.675,.452,.002,.376,.378,tan],
    [.821,.459,.002,.345,.334,tan],
    [.941,.417,0,.267,.265,sienna],
    [1.028,.355,0,.143,.159,neck]
  ];
  sweep(kit,rows,18,0,(i,t)=>{
    const k=cos(t);
    if(k<-.62)return i<4?mahogany:0x915437;
    if(k<-.34)return i<4?0x85432a:0xb36440;
    if(k>.71)return i<5?0xba7043:i>9?0xc88049:0xd0864f;
    if(k>.32&&i>5&&i<12)return i===6?0xc57942:0xce7f41;
    return rows[i][5];
  });
  // Dewlap, short folds at the base of the neck, tail and tuft.
  sweep(kit,[
    [-1.061,.655,-.068,.071,.084,umber],
    [-.968,.501,-.056,.123,.076,mahogany],
    [-.855,.396,-.037,.163,.082,neck],
    [-.778,.361,-.019,.144,.093,mahogany],
    [-.684,.32,-.009,.16,.125,neck]
  ],7);
  for(const s of sides){
    for(let k=0;k<3;k++){
      const u=.046*k;
      kit.face([-.696-u,.532+u,.266*s],[-.765-u,.512+u,.252*s],
        [-.822-u,.689+u,.239*s-.045],null,k===2?0x8b4a31:0xa65e38);
    }
  }
  const tail=[[.764,.777,.025],[.898,.753,.067],[.971,.661,.129],
    [1.045,.51,.168],[1.087,.327,.209],[1.091,.177,.282],[1.018,.087,.417]];
  line(kit,tail,.033,neck);
  line(kit,[tail.at(-1),[.952,.07,.474],[.842,.049,.542]],.044,umber);
  for(let i=0;i<10;i++){
    const v=.444+.009*i;
    kit.face([.958,.081,v],[.924,.095,v+.016],
      [.751+.052*cos(7*i),.037,v+.122],null,i%3?mud:mahogany);
  }
}

function bovineHead(parent,group){
  const kit=frame(parent,[-.962,.818,-.081],26,-.019,-.056);
  sweep(kit,[
    [-.759,.026,0,.032,.062,0x54403a],[-.735,.018,0,.088,.119,lip],
    [-.709,.01,0,.118,.14,0x5a463a],
    [-.658,.009,0,.126,.148,0x79604d],
    [-.563,.016,0,.12,.141,0x925736],
    [-.455,.078,0,.153,.14,sienna],
    [-.353,.119,0,.186,.159,0xb16b3b],
    [-.262,.162,0,.204,.195,tan],
    [-.164,.168,0,.224,.203,tan],
    [-.044,.129,0,.206,.193,neck],
    [.05,.089,0,.132,.171,mahogany]
  ],14);
  for(const s of sides){
    bean(kit,-.247,.077,s*.131,.113,.111,.065,sienna);
    // Near-black tear line, chestnut iris, pupil and white pin light.
    bean(kit,-.36,.201,s*.147,.055,.034,.026,mud);
    bean(kit,-.372,.207,s*.159,.036,.022,.019,umber);
    bean(kit,-.377,.205,s*.172,.026,.013,.008,ink);
    bean(kit,-.387,.212,s*.179,.0051,.0047,.0034,white,4);
    line(kit,[[-.426,.221,s*.131],[-.37,.241,s*.153],[-.318,.239,s*.172]],.01,0x955934);
    // Muzzle, white whiskers and the dark lower lip.
    bean(kit,-.719,.059,s*.084,.029,.019,.038,0x32211a);
    rod(kit,[-.719,.104,s*.061],[-.68,.091,s*.139],.005,0xb28263);
    line(kit,[[-.733,-.043,0],[-.704,-.049,s*.126],[-.598,-.053,s*.124]],.008,mud);
    for(let i=0;i<5;i++){
      const x=-.68+i*.016,z=(.151-i*.002)*s;
      kit.face([x,.001,z],[x+.004,.009,z],[x-.039,-.025,z+.027*s],null,0xd2af8b);
    }
    const horn=[
      [-.193,.321,.106*s,.067,.062,umber],
      [-.199,.344,.172*s,.066,.058,0x8e6948],
      [-.188,.345,.253*s,.057,.043,0xb69d77],
      [-.191,.348,.327*s,.041,.034,bone],
      [-.218,.366,.389*s,.031,.023,0xb79f82],
      [-.245,.399,.42*s,.017,.016,0x8b7563],
      [-.267,.44,.442*s,.003,.003,0x504136]
    ];
    sweep(kit,s===1?horn:horn.reverse(),9,2);
    group(s<0?'left':'right',kit.point([-.14,.216,.144*s]));
    const ear=[
      [-.14,.216,.144*s,.043,.069,neck],
      [-.12,.234,.216*s,.058,.081,tan],
      [-.082,.209,.304*s,.073,.098,tan],
      [-.055,.182,.391*s,.051,.065,sienna],
      [-.033,.144,.427*s,.012,.019,mahogany]
    ];
    sweep(kit,s===1?ear:ear.reverse(),8,2);
    kit.face([-.19,.165,.236*s],[-.155,.178,.361*s],
      [-.078,.151,.431*s],null,0xc68863);
    kit.face([-.19,.165,.236*s],[-.168,.254,.307*s],[-.155,.178,.361*s],null,0xcd936a);
    group(s<0?'cheek':'brow');
  }
  for(let i=-8;i<=8;i++){
    const w=.014*i;
    kit.face([-.189,.386+.009*cos(3*i),w],[-.242,.382,w+.026],
      [-.331-.055*cos(23*i),.308-.039*sin(i*5),w-.025],null,i%3?sienna:neck);
  }
  const hoop=[];
  for(let i=0;i<=14;i++){
    const t=tau*i/14;
    hoop.push([-.741+.041*cos(t),-.044+.062*cos(t),.068*sin(t)]);
  }
  line(kit,hoop,.006,brass);
  return kit.point(hoop[7]);
}

function legs(kit){
  for(const s of sides){
    const fore=s>0?.054:-.109,v=.238*s;
    // Front knee projects forward. Pastern and divided toes point
    // back, underneath the barrel.
    sweep(kit,[
      [-.959+fore,.092,v,.059,.077,sienna],
      [-.879+fore,.123,v,.116,.099,neck],
      [-.716+fore,.186,v,.169,.115,tan],
      [-.593+fore,.295,v,.254,.125,tan],
      [-.51+fore,.342,v,.231,.108,neck],
      [-.417+fore,.242,v,.132,.087,neck]
    ],10);
    sweep(kit,[
      [-.948+fore,.09,v,.056,.065,sienna],
      [-.786+fore,.077,v+.012*s,.092,.074,mahogany],
      [-.481+fore,.074,v+.032*s,.066,.063,sienna],
      [-.355+fore,.078,v+.034*s,.079,.067,0xbd875b],
      [-.258+fore,.071,v+.035*s,.053,.06,0x976446],
      [-.183+fore,.057,v+.035*s,.045,.059,hoof]
    ],8);
    // Stifle projects from the flank. The hock folds back beneath the rump.
    const w=s<0?-.326:.41;
    sweep(kit,[
      [.207,.208,w,.114,.054,sienna],
      [.302,.231,w,.161,.117,tan],
      [.484,.292,w-.03*s,.267,.14,tan],
      [.64,.355,w-.082*s,.361,.168,hide],
      [.763,.326,w-.132*s,.326,.186,hide],
      [.939,.271,w-.19*s,.201,.147,sienna],
      [1.02,.19,w-.22*s,.081,.078,neck]
    ],11);
    if(s===1){
      // One hind foot splays out over the cut stalks.
      sweep(kit,[
        [.481,.246,.359,.137,.094,tan],[.527,.211,.459,.119,.113,hide],
        [.579,.158,.568,.099,.127,neck],[.626,.096,.657,.083,.088,sienna],
        [.621,.083,.707,.064,.074,neck]
      ],9,2);
      sweep(kit,[
        [.126,.058,.781,.053,.06,hoof],[.228,.071,.764,.073,.072,0x96644a],
        [.29,.077,.751,.051,.061,0xb77d53],[.508,.069,.712,.06,.061,0xc38351],
        [.631,.082,.665,.075,.079,sienna],[.683,.079,.65,.06,.063,neck]
      ],8);
      for(const d of sides){
        const l=.778+.032*d;
        sweep(kit,[[.03,.044,l+.032,.027,.023,hoof],[.09,.062,l+.021,.054,.034,0x554434],
          [.159,.063,l,.055,.033,hoof]],7);
      }
      continue;
    }
    sweep(kit,[
      [.057,.078,w,.054,.055,hoof],
      [.175,.069,w+.009*s,.064,.064,hoof],
      [.238,.088,w+.01*s,.067,.069,0xaa7a54],
      [.59,.084,w+.027*s,.08,.072,neck],
      [.787,.086,w+.013*s,.073,.087,sienna],
      [.899,.108,w-.052*s,.091,.086,mahogany]
    ],8);
    for(const d of sides){
      const z=w+.035*d;
      sweep(kit,[[-.017,.056,z,.033,.024,hoof],[.048,.067,z,.056,.037,0x504238],
        [.109,.068,z,.062,.039,hoof]],6);
    }
  }
}

// The tyres are iron hoops, with narrow rectangular spokes radiating
// from a larger wood boss. Keep the hoop and boss at the same centre.
const radius=.551,track=.791;
function wheel(kit,s){
  const u=s*track;
  const p=(x,r,t)=>[u+x*s,r*cos(t),r*sin(t)];
  for(let j=0;j<36;j++){
    const a=tau*j/36,b=tau*(j+1)/36;
    for(const side of sides){
      const h=side*.037;
      kit.face(p(h,radius,a),p(h,radius,b),p(h,radius-.022,b),p(h,radius-.022,a),
        j%4?iron:0x756858);
    }
    kit.face(p(-.037,radius,a),p(.037,radius,a),p(.037,radius,b),p(-.037,radius,b),j%3?steel:0x817e72);
    kit.face(p(-.037,radius-.022,a),p(.037,radius-.022,a),
      p(.037,radius-.022,b),p(-.037,radius-.022,b),joint);
    if(j%3)continue;
    const v=(x,r,d)=>p(x,r,a+d);
    for(const i of sides){
      kit.face(v(.032,.109,.147*i),v(-.032,.109,.147*i),v(-.021,.538,.029*i),v(.021,.538,.029*i),bark);
      kit.face(v(.032*i,.109,.147),v(.032*i,.109,-.147),v(.021*i,.538,-.029),
        v(.021*i,.538,.029),j%2?cart:plank,wood,.74);
    }
    if(j%6===0)rod(kit,p(.064,.106,a),p(.082,.106,a),.011,steel);
  }
  const hub=[[-.108,.092,joint],[-.058,.115,bark],[-.014,.143,cart],
    [.044,.14,plank],[.072,.127,0x927254],[.076,.089,iron],[.104,.078,ebony],
    [.109,.048,steel],[.13,.038,joint]];
  const rows=hub.map(([x,r,color])=>[u+s*x,0,0,r,r,color]);
  sweep(kit,s<0?rows.reverse():rows,14);
  const x=u+s*.143;
  rod(kit,[x,-.013,-.034],[x,.014,.034],.009,steel);
}

function cartFrame(kit,level){
  const u=.024,v=-.064,t=31;
  const c=cos(t*degree),s=sin(t*degree);
  const ground=(i,j)=>level(u+c*i-s*j,v+s*i+c*j);
  let roll=0,l,r;
  // Tilting the axle also displaces each contact patch sideways.
  for(let i=0;i<3;i++){
    const h=radius*sin(roll),d=track*cos(roll);
    l=ground(h-d,0);r=ground(h+d,0);
    roll=Math.atan((r-l)/(2*d));
  }
  const y=(l+r)*.5+radius*cos(roll);
  const base=frame(kit,[u,y,v],t,0,roll);
  const floor=(i,j)=>{
    const [x,,z]=base.point([i,0,j]);
    return level(x,z);
  };
  return {base,bed:frame(base,[0,0,0],0,.089),floor};
}

function wagon(groundKit,{base,bed,floor}){
  rod(base,[-.916,0,0],[.916,0,0],.066,joint);
  for(const s of sides){
    const a=s*.54;
    bed.box(a,.096,.021,.157,.137,2.31,bark,wood);
    bed.box(a,.104,.077,.166,.153,.119,iron);
    bed.box(a,.112,1.093,.174,.141,.058,iron);
    for(const z of [-.822,.823]){
      bed.box(s*.619,.417,z,.084,.519,.106,cart,wood);
      bed.box(s*.619,.531,z,.095,.097,.114,iron);
      rod(bed,[s*.65,.272,z],[s*.681,.272,z],.019,steel);
    }
    // Three rough side planks and a worn cap rail with tied ends.
    for(let k=0;k<3;k++)bed.box(a,.307+.131*k,-.004,.077,.1244,1.957,
      [0xb39977,0xa28970,0xc9b49b][(k+(s>0?0:1))%3],wood);
    bed.box(a,.673,.006,.133,.099,2.112,plank,wood);
    for(const z of [-.86,-.819,-.782]){
      const i=a+.083*s,j=a-.083*s;
      line(bed,[[i,.617,z],[i,.743,z],[j,.743,z+.019],[j,.617,z+.019]],.014,sisal);
    }
    for(let i=0;i<7;i++){
      const z=-.744+i*.241+.07*cos(i);
      const h=.274+(i%3)*.128+.043*cos(i*23);
      bed.face([a+.041*s,h,z],[a+.041*s,h-.012,z+.081],
        [a+.041*s,h+.011,z+.22],null,0x7d614b);
    }
    // Lowered shafts rest on the actual soil at both tips.
    const toe=base.point([.391*s,0,-3.23]);
    const tip=[toe[0],floor(.391*s,-3.23)+.054,toe[2]];
    const pole=bed.point([a,.113,-1.008]);
    const elbow=bed.point([a*.927,-.029,-2.247]);
    rod(groundKit,pole,elbow,.087,cart);
    rod(groundKit,elbow,tip,.064,plank);
    rod(groundKit,tip,tip.map((v,i)=>i===1?v+.076:v),.067,bark);
  }
  for(const z of [-.872,.88])bed.box(0,.133,z,1.397,.091,.111,bark,wood);
  for(let j=0;j<8;j++)bed.box((j-3.5)*.129,.207,.005,.124,.083,2.036,
    [pine,0xad9473,plank,cart][j%4],wood);
  for(let j=0;j<3;j++)bed.box(0,.309+.131*j,-.949,1.054,.125,.077,plank,wood);
  bed.box(0,.225,1.026,1.011,.061,.1,0xb89a74,wood);
}

// A bag sags off axis, folds over itself at the shoulders and cinches
// tight around a double turn of twine. Keep the ties above the boards.
function sack(kit,pos,w,h,fabric,phase){
  const [x,y,z]=pos;
  const full=[[.016,.571],[.051,.818],[.133,1.025],[.298,1.06],[.351,.954],
    [.411,1.031],[.727,.952],[.832,.849],[.911,.584],[.971,.22],[1,.156],
    [1.029,.21],[1.073,.379]];
  const n=13;
  let last;
  for(const [j,[b,r]] of full.entries()){
    const u=x+.178*b*w*cos(phase),v=z+.272*w*b*sin(phase);
    const row=[];
    for(let k=0;k<n;k++){
      const a=-tau*k/n;
      const pinch=b>.83?.187:.054;
      const size=w*r*(1+.079*sin(3*a+phase)+pinch*sin(7*a+phase+2*b));
      row.push([u+size*cos(a),y+h*(b+(.006+.011*b)*cos(4*a+phase+12*b)),
        v+size*.803*sin(a)]);
    }
    for(let k=0;k<n;k++){
      const t=(k+1)%n;
      const tint=k%7===2?0xc8bca1:fabric;
      if(last){
        kit.face(last[k],last[t],row[t],null,tint,weave,.9);
        kit.face(last[k],row[t],row[k],null,tint,weave,.9);
      }else kit.face([x,y,z],row[t],row[k],null,khaki);
      if(j===full.length-1)kit.face([u,y+h*1.016,v],row[k],row[t],null,0x837962);
    }
    last=row;
  }
  const u=x+.178*w*cos(phase),v=z+.272*w*sin(phase);
  rings(kit,[[u,y+.973*h,v,.228*w,.212*w,rope],[u,y+1.013*h,v,.217*w,.211*w,sisal]],8);
  line(kit,[[u,y+h,v+.173*w],[u+w*.237,y+.948*h,v+.364*w],[u+w*.356,y+.851*h,v+.764*w]],.009,rope);
}

function cargo(bed){
  const goods=[[.172,.233,.595,.284,.584,0xc2c4af,1],
    [-.214,.245,.013,.256,.536,0xe0decb,2.4],[.152,.238,-.52,.262,.549,linen,4.321]];
  for(const [x,y,z,w,h,f,phi] of goods)sack(bed,[x,y,z],w,h,f,phi);
  for(let j=0;j<31;j++){
    const x=-.458+.898*(j%13)/12,z=.837+.124*sin(j*21);
    const h=.252+.008*cos(j*13);
    bed.face([x,h,z],[x+.013,h,z+.002],[x+.067,h+.016,z+.106],null,j%4?stack:grain);
  }
}

// Farm clothes from the harvest sequence. Meet the ground separately at
// the two boots and move the trouser creases towards the leading knee.
const suits=[
  [0x644435,0x785545,0x4d342a,0xc2aa90,skin],
  [red,0xcd3a48,berry,navy,rose],
  [0x49454b,0x56555a,0x3b353b,0x312d38,skin]
];
function clothes(k,id,lift){
  const [coat,light,dark,pants]=suits[id];
  const big=id===0,shift=id===2?.071:.017;
  const w=big?.235:id===2?.224:.206;
  for(const s of sides){
    const x=s*(big?.135:id===1?.177:.103);
    const z=(id===1?.128:-.092)*s,h=lift(x,z);
    const shoe=frame(k,[x,h,z],-9*s);
    rings(shoe,[[0,0,.044,.062,.139],[0,.024,.044,.067,.143,ink],
      [0,.053,.04,.066,.133,black],[0,.081,.03,.064,.12,0x383238],
      [0,.131,-.016,.057,.068,black],[0,.206,-.02,.064,.067,black]]);
    const a=x*.85+.012*s;
    rings(k,[[x,h+.119,z,.082,.097],[x,h+.143,z,.086,.097,pants],
      [x-.014,h+.192,z-.012,.079,.087,pants],[a,.357,z*.93,.093,.095,pants],
      [a,.447,z*.73+.043,.081,.089,pants],[a,.485,z*.72+.046,.088,.103,pants],
      [.101*s,.587,.023,.099,.1,pants],[.09*s,.703,.003,.098,.109,pants],
      [.076*s,.821,-.01,.097,.097,pants]]);
  }
  const zip=[[.736,.162],[.81,.165],[.862,.142],[.891,.16],
    [1.007,.143],[1.162,.156],[1.234,.167],[1.328,.135],[1.386,.089]];
  const radius=[1.021,1.025,.998,.985,.938,1,1.033,1.024,.732];
  const f=t=>shift*t*t;
  const layers=zip.map(([h,d],i)=>[0,h,f(i/8),d,w*radius[i],
    i===1||i===3||i===7?light:coat]);
  sweep(k,layers,12,1);
  for(let j=1;j<layers.length;j++){
    const edge=([,h,z,d],s)=>[s*.011,h,z+d+.003];
    const [a,b]=[layers[j-1],layers[j]];
    k.face(edge(a,-1),edge(a,1),edge(b,1),edge(b,-1),dark);
    if(big&&j>2){
      const [,h,z,d]=b;
      k.box(-.014,h-.007,z+d+.007,.026,.028,.009,0xb39984);
    }
  }
  for(const s of sides){
    const x=w*s*.69;
    rod(k,[x*.881,.887,.129],[x*1.157,.989,.105],.008,dark);
  }
  rings(k,[[0,1.354,shift,.116,.098],[0,1.414,shift,.085,.081,dark],
    [0,1.468,shift,.063,.069,clay]],10);
  rings(k,[[0,1.361,shift,.115,.113],[0,1.39,shift,.126,.108,coat],
    [0,1.421,shift,.118,.106,light],[0,1.422,shift,.088,.081,dark]],10);
  return shift;
}

function features(k,id){
  const flesh=suits[id][4],shadow=id?0xb87756:clay;
  // A narrower jaw below the cheeks. The front of the face is +Z.
  sweep(k,[
    [0,-.115,.039,.045,.045,shadow],[0,-.094,.03,.073,.069,flesh],
    [0,-.044,.014,.094,.089,flesh],[0,-.011,.008,.099,.094,flesh],
    [0,.014,.003,.098,.093,shadow],[0,.042,.002,.107,.091,flesh],
    [0,.079,-.008,.102,.09,flesh],[0,.113,-.016,.083,.076,flesh]
  ],12,1);
  const tip=[0,-.037,.132],peak=[0,.026,.105];
  for(const s of sides){
    const u=.019*s;
    k.face(peak,[u,-.044,.108],tip,null,flesh);
    k.face([0,-.053,.107],tip,[u,-.044,.108],null,shadow);
    k.face([u*.3,-.047,.117],[u*.971,-.044,.111],[u*.668,-.037,.116],null,lip);
    k.face([0,-.064,.109],[.033*s,-.062,.1],[0,-.075,.108],null,lip);
    const eye=(x,y,z)=>[x*s,y,z];
    const l=eye(.017,.005,.102),r=eye(.055,.006,.089);
    const top=eye(.034,.014,.099),low=eye(.037,.002,.098);
    k.face(l,r,top,null,ebony);
    k.face(l,low,r,null,mud);
    k.face(eye(.014,.026,.108),eye(.046,.029,.096),eye(.066,.024,.091),
      null,mud);
    k.face(eye(.014,.026,.112),eye(.041,.036,.1),eye(.046,.029,.096),
      null,black);
    bean(k,s*.091,-.008,-.009,.017,.036,.022,shadow,5);
  }
  sweep(k,[
    [0,-.053,-.052,.068,.07,black],[0,.034,-.032,.095,.102,black],
    [0,.077,-.015,.124,.103,ebony],[0,.119,-.023,.105,.095,black],
    [0,.14,-.02,.092,.076,0x332930],[.018,.156,-.034,.062,.046,black]
  ],12,1);
  for(const s of sides){
    const a=[.012,.066,.111],b=[.083*s,.044,.052],d=[.089*s,.008,.039];
    k.face(a,b,[.088*s,.086,.052],null,ebony);
    k.face([.083*s,.056,.064],d,[.104*s,.042,-.016],null,black);
    for(let j=0;j<5;j++)k.face([.034*j*s*.482,.078,.105-.009*j],
      [.029*j*s*.482,.049+.009*cos(j+s),.104-.008*j],
      [.037*j*s*.502,.086,.101-.007*j],null,ebony);
  }
}

function hair(k,id){
  if(id===1){
    // A pale tie between two masses of hair.
    bean(k,0,.023,-.132,.064,.043,.051,black);
    rings(k,[[0,-.012,-.171,.033,.039],[0,.004,-.17,.034,.042,linen],
      [0,.01,-.167,.029,.039,white]],8);
    sweep(k,[[.023,-.224,-.241,.032,.041,black],[.008,-.167,-.207,.049,.06,ebony],
      [-.021,-.111,-.201,.057,.063,black],[0,-.046,-.19,.058,.071,black],
      [0,-.005,-.167,.031,.03,black]],9,1);
  }
  if(id!==2)return;
  // A folded kerchief tied at the nape, patterned right round the head.
  const rows=[[.001,-.063,.119,.105],[.038,-.032,.146,.116],
    [.117,-.03,.121,.105],[.176,-.036,.069,.061],[.187,-.047,.017,.02]];
  const pt=(j,m)=>{
    const [h,z,d,r]=rows[j];
    const a=m*tau/12;
    return [r*sin(a),h+max(0,cos(a))*.078*(1-j/4)+.007*cos(3*a),
      z+d*cos(a)];
  };
  for(let i=0;i<12;i++){
    for(let j=0;j<4;j++){
      const tex=[4+(i%6)*20,58+(3-j)*16,20,16];
      k.face(pt(j,i),pt(j,i+1),pt(j+1,i+1),null,white,tex);
      k.face(pt(j,i),pt(j+1,i+1),pt(j+1,i),null,white,tex);
    }
    k.face(pt(4,i),pt(4,i+1),[0,.191,-.035],null,white);
    rod(k,pt(0,i),pt(0,i+1),.008,blue);
  }
  for(const s of sides){
    const t=[0,-.019,-.156];
    k.face(t,[.057*s,-.054,-.147],[s*.104,-.146,-.194],null,white,calico);
    k.face(t,[s*.104,-.146,-.194],[s*.028,-.117,-.216],null,linen,calico);
  }
  bean(k,0,-.046,-.163,.043,.029,.044,linen);
}

// The open bag hangs on folded cloth held behind the back. Its far lip
// slumps outwards. Paint the inner wall a darker unbleached grey.
function openBag(k){
  const point=(t,j)=>{
    const x=.19+.098*sin(t),z=-.368-.024*cos(t);
    const side=.165*sin(t),back=.156*cos(t);
    return [
      [.301+side,.245+.048*cos(t),-.352+back],
      [.244+side*1.121,.382,-.409+back*1.042],
      [.211+side,.61+.136*cos(t),-.397+back],
      [x+side*.688,.753+.191*cos(t),z+back],
      [x+side*.622,.773+.194*cos(t),z+.977*back],
      [x+side*.554,.762+.186*cos(t),z+.819*back],
      [.221+side*.871,.556+.096*cos(t),-.394+back*.786],
      [.264+side,.311+.052*cos(t),-.319+back*.88]
    ][j];
  };
  for(let i=0;i<13;i++){
    const p=j=>point(tau*i/13,j),q=j=>point(tau*(i+1)/13,j);
    for(let j=0;j<7;j++){
      const c=j>4?0xaba08d:j>=2&&j<5?white:i%4?linen:0xd3c8b4;
      k.face(p(j),q(j),q(j+1),null,c,weave);
      k.face(p(j),q(j+1),p(j+1),null,c,weave);
    }
    k.face([.281,.209,-.352],q(0),p(0),null,linen);
    k.face([.264,.253,-.319],p(7),q(7),null,khaki);
  }
}

function slack(kit,a,b,h){
  const path=[];
  for(let j=0;j<=12;j++){
    const t=j/12;
    path.push(a.map((p,i)=>p*(1-t)+b[i]*t-(i===1?h*4*t*(1-t):0)));
  }
  line(kit,path,.007,brown);
}

const hands=[
  [[-.363,1.088,.406],[.52,1.159,.153]],
  [[-.295,.79,.171],[.282,.856,.245]],
  [[.053,.952,-.215],[.181,.966,-.223]]
];
// Local X and Z, turn towards the cart, stature, head turn.
const party=[[-1.11,-.82,-20,1,59],[1.825,-.421,171,.96,-43],
  [2.626,-.121,141,.931,-22]];
function worker(kit,ground,id,group){
  const [x,z,yaw,size,turn]=party[id];
  const level=ground(x,z),base=frame(kit,[x,level,z],yaw);
  const bigger=p=>p.map(v=>v*size);
  const k={
    point:p=>base.point(bigger(p)),
    face:(a,b,c,d,...rest)=>base.face(bigger(a),bigger(b),bigger(c),d&&bigger(d),...rest),
    box:(x,y,z,w,h,d,...rest)=>base.box(x*size,y*size,z*size,w*size,h*size,d*size,...rest)
  };
  const h=clothes(k,id,(u,v)=>{
    const [x,,z]=k.point([u,0,v]);
    return (ground(x,z)-level)/size;
  });
  const skull=frame(k,[0,1.534,h+.007],turn,-.112);
  group('face'+id,k.point([0,1.407,h+.008]));
  features(skull,id);
  hair(skull,id);
  group('sleeve'+id);
  for(const [i,s] of sides.entries()){
    arm(k,[s*.203,1.298,h-.004],hands[id][i],s,suits[id][0],suits[id][4]);
  }
  if(id===2)openBag(k);
  return hands[id].map(k.point);
}
// Irregular pieces of the field west of the lane. The near edge follows
// the bend in w668123611. The opening in the middle is the turning ground.
// The four outside edges are inferred from the seasonal change in cover.
const plots=[
  [-40.1,-25.7,-20.5,-25.4,-18.9,5.26,-39.7,4.68,0],
  [-20.18,-25.4,-6.49,-25.2,-5.94,4.91,-18.4,5.27,1],
  [-5.91,-25.19,17.82,-24.43,18.31,-6.47,-5.82,-6.47,2],
  [6.14,-6.24,18.41,-6.11,18.7,5.31,6.08,5.02,3],
  [19.43,-24.38,37.06,-24.81,37.48,3.34,20.19,5.14,0],
  [37.5,-24.83,52.88,-26.13,52.92,1.91,38.05,3.27,4],
  [53.46,-26.22,75.23,-28.72,75.96,-.62,53.67,1.77,1],
  [-48.51,-56.86,-19.89,-56.66,-20.63,-26.44,-46.37,-26.75,1],
  [-19.51,-56.64,5.67,-56.11,5.81,-25.72,-20.23,-26.43,3],
  [6.15,-56.08,26.62,-56.32,27.67,-25.36,6.61,-25.69,0],
  [27.33,-56.35,49.72,-59.87,52.65,-26.81,28.16,-25.39,2],
  [50.26,-59.91,75.71,-63.37,75.71,-29.44,53.28,-26.91,0],
];

// Project the furrows onto each triangle of the relief, including the
// diagonal. Interpolate the print coordinates as well as the outline so
// even the long runs stay continuous over changes in the slope.
function grade(kit,paint,poly,level,tint){
  for(let axis=0;axis<3;axis++){
    const key=p=>axis===2?p[0]+p[1]:p[axis];
    let lo=Infinity,hi=-Infinity;
    for(const p of poly){
      const t=key(p);
      lo=min(lo,t);hi=max(hi,t);
    }
    const line=10*(floor((lo+.0001)/10)+1);
    if(hi<line+.0001)continue;
    const left=[],right=[];
    let a=poly[poly.length-1],da=key(a)-line;
    for(const b of poly){
      const db=key(b)-line;
      if(da*db<0){
        const t=da/(da-db),q=a.map((x,i)=>x+(b[i]-x)*t);
        left.push(q);right.push(q);
      }
      if(db<=0)left.push(b);
      if(db>=0)right.push(b);
      a=b;da=db;
    }
    grade(kit,paint,left,level,tint);
    grade(kit,paint,right,level,tint);
    return;
  }
  const point=([,,u,v,s,t])=>{
    paint.push(s,t);
    return [u,level(u,v)+.027,v];
  };
  const area=(a,b,c)=>(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);
  const a=poly[0];
  for(let i=2;i<poly.length;i++){
    const b=poly[i-1],c=poly[i],d=poly[i+1];
    if(area(a,b,c)<.00001)continue;
    const pair=d&&area(a,c,d)>.00001;
    kit.face(point(a),point(b),point(c),pair?point(d):null,tint);
    if(pair)i++;
  }
}

const harvestColors=[0xb9a064,0x8a9642,0xc7a874,0x9a743d,0x768332];
function* plain(kit,level,toXZ){
  const slices=[],start=kit.count,paint=[];
  for(const [i,row] of plots.entries()){
    const [a,b,c,d,e,f,g,h,k]=row;
    const shift=.053*(1+sin(5.16*i)),pitch=.825+.058*(i%4);
    const at=(u,v,s,t)=>{
      const r=s*pitch+(1-pitch)*(i%2?1-t:t);
      // Reverse alternate prints so the winter patches and the ends
      // of the furrows do not repeat across neighbouring plots.
      return [...toXZ(u,v),u,v,i%3===1?1-r:r,(i%2?1-t:t)*(1-shift)];
    };
    const poly=[at(g,h,0,1),at(e,f,1,1),at(c,d,1,0),at(a,b,0,0)];
    const first=kit.count;
    grade(kit,paint,poly,level,harvestColors[k]);
    slices.push(first,kit.count,k);
    yield;
  }
  return {start,paint,slices};
}

// The top part of the soil print carries fine grit at foot level. The
// lower strip spans a parcel, with an unploughed margin on each side.
function colourGround(T,g,{start,paint,slices},season){
  const {uv,color}=g.attributes;
  const [x,y,w,h]=furrows;
  for(let i=0;i<paint.length;i+=2){
    uv.setXY(start+i/2,(x+paint[i]*w)/512,1-(y+paint[i+1]*h)/scale);
  }
  const shades={
    bare:[0xbcb4a6,0xc2b5aa,0xcac2b9,0xafa79a,0xc9beb2],
    spring:[0xb8a66d,0xb79463,0xb4a473,0xab8151,0xc4a979],
    summer:[0x88a44f,0x84993d,0xb3af59,0x6b9032,0x99a53b]
  };
  const swatch=new T.Color();
  return k=>{
    season(k==='bare');
    const palette=shades[k]||harvestColors;
    for(let j=0;j<slices.length;j+=3){
      swatch.setHex(palette[slices[j+2]]);
      const end=slices[j+1];
      for(let n=slices[j];n<end;n++)color.setXYZ(n,swatch.r,swatch.g,swatch.b);
    }
    color.needsUpdate=true;
  };
}

// After the harvest the cut stalks stand in small tied shocks. Wind
// opens the foot and the cut ends fan out above the dark binding.
const shocks=[
  [-9.63,.819,1.046],[-9.81,-1.27,1.211],[-9.65,-3.56,.959],
  [9.839,-2.52,1.11],[13.16,-2.614,.937],
  [-4.37,-14.83,1.221],[.34,-14.91,.992],[4.52,-14.65,1.146],
  [9.76,-14.72,1.19],[14.3,-14.95,1.136],
  [30.35,-35.81,1.391],[35.02,-36.08,1.285],[39.8,-36.23,1.354]
];
function* sheaves({face},ground){
  // Triangulate the bent blades. Reverse the second half of the print
  // so its fibres continue across the diagonal with their own normal.
  const [u,v,w,h]=straw,other=[u+w,v+h,-w,-h];
  function fold(a,b,c,d,col){
    face(a,b,c,null,col,straw);
    face(c,d,a,null,col,other);
  }
  const stalks=[0xc1985e,0xad8152,0xd4ac71,0xc49f63,0xd7b886,0xc29965,0xa07b51];
  for(const [j,[x,z,k]] of shocks.entries()){
    const n=j<5?7:6;
    const y=ground(x,z),lean=.165*sin(6.83*j+1);
    const point=(i,r,h,sway=0)=>{
      const u=tau*i/n+j*.613,b=r*k*(1+.154*cos(3*u+j)+.114*sin(5*u+j));
      const p=x+b*cos(u+sway)+lean*h,q=z+b*sin(u+sway)+.07*h;
      return [p,h?y+h*k:ground(p,q)+.009,q];
    };
    const foot=i=>point(i,.607+.061*cos(j+5*i*tau/n),0);
    const waist=i=>point(i,.358,.472+.076*sin(i*tau/n+j));
    const tie=i=>point(i,.151,.696+.011*sin(j+i*tau/n));
    const knot=i=>point(i,.139,.742+.011*sin(j+i*tau/n));
    const crown=i=>point(i,.167+.089*sin(j+i*tau/n),
      1.008+.127*cos(j+2*i*tau/n)+.046*sin(i*tau/n),-.197);
    for(let i=0;i<n;i++){
      const col=stalks[(i+2*j)%7];
      const a=i+1;
      fold(foot(a),foot(i),waist(i),waist(a),col);
      face(waist(a),waist(i),tie(i),tie(a),col,straw);
      // The rope is part of the silhouette, including the distant rows.
      face(tie(a),tie(i),knot(i),knot(a),0x735330,weave,.58);
      fold(knot(a),knot(i),crown(i),crown(a),col);
      face(crown(a),crown(i),point(i,0,.891),null,0x86633e,straw);
      const blade=point(i+.27,.353+.091*sin(i+j),1.012+.118*cos(i*3.77+j));
      face(knot(i),point(i+.34,.149,.746),blade,null,0xe3bd89,straw);
      // Long dry leaves come loose in the wind. Use both sides of the
      // crease, and let a few stalks stick up above the binding.
      const d=.114*cos(i*3.5+j*.82),h=.326+.141*sin(j+4.97*i);
      const l=point(i-.22,.321,.554),r=point(i+.11,.343,.581);
      const s=point(i-.36,.534,h+d),t=point(i-.183,.557,h);
      fold(l,r,t,s,0xebc77f);
      face(s,t,point(i-.577,.686,.094+h*.273,-.136),null,0xcd9d6d,straw);
    }
    yield;
  }
}

// Little patches of chaff on the turning headland, all lifted from
// the relief under their corners. No crop or soil extends to the road.
function* litter(kit,h,rand){
  const {face}=kit;
  for(let j=0;j<10;j++){
    const a=-5.764+j*1.156;
    for(let i=0;i<9;i++){
      const back=-6.28+i*1.217;
      const y=(i<3?.019:.012);
      const point=(q,p)=>{
        const x=a+1.156*q,z=back+1.217*p;
        return [x,h(x,z)+y,z];
      };
      const col=i<3||i>6?0x997950:j%3===1?0xaf8c5f:0xb39163;
      face(point(0,1),point(1,1),point(1,0),point(0,0),col,soil);
    }
    yield;
  }
  const debris=[0xd3b478,0xb49465,0xe7cf9f,0x8c6343,0xc6a070];
  // Irregular edge of turned earth meeting the unworked field.
  for(let side=0;side<4;side++){
    for(let i=0;i<56;i++){
      const a=side<2?-5.746+i*.206:-6.257+i*.194;
      const pt=(u,d)=>{
        const x=side<2?a+u:side===2?-5.754-d:5.778+d;
        const z=side<2?(side===0?-6.242-d:4.649+d):a+u;
        return [x,h(x,z)+.026,z];
      };
      const green=i%4?0xa88758:0xb29967;
      face(pt(-.091,0),pt(.312,0),pt(rand()*.278,.144+.434*rand()),null,green,soil);
    }
  }
  // Narrow ridges on both sides of the path to the wagon.
  for(let j=0;j<3;j++){
    const z=2.997+j*.719;
    for(let i=0;i<17;i++){
      if((i===6||i===7)&&j>0)continue;
      const x=-5.31+i*.675;
      for(const s of sides){
        const band=(dx,t)=>{
          const u=x+.34*dx,v=z+t*s*.331;
          return [u,h(u,v)+(t?.022:.074),v];
        };
        face(band(-1,1),band(1,1),band(1,0),band(-1,0),0xa78459,soil,.629);
      }
    }
  }
  for(let j=0;j<524;j++){
    const x=11.74*rand()-5.839,z=-6.21+10.814*rand();
    const length=.191+.253*rand(),a=(j%2?4.6:1.1)+2.14*rand();
    const dx=sin(a),dz=cos(a);
    const p=(w,d,b)=>{
      const u=x+w*dx+d*dz,v=z+w*dz-d*dx;
      return [u,h(u,v)+b,v];
    };
    const start=p(.031,0,.022);
    const a0=p(length*.572,.013,.031+.055*rand());
    const a1=p(length*.437,-.016,a0[1]-h(a0[0],a0[2])+.004);
    // Keep the original seed for the crops. Leave every fourth chip
    // out, and skip the chaff already hidden by the wagon.
    if(j%4===3||abs(x)<.877&&abs(z-.192)<1.469)continue;
    const tint=debris[j%5];
    face(start,a0,a1,null,tint);
    face(a1,a0,p(length,0,.024),null,tint);
    if(j%91===0)yield;
  }
  for(let j=0;j<136;j++){
    const x=-5.42+(j%17)*.638+rand()*.186;
    const z=-3.21+floor(j/17)*.715+rand()*.172;
    if(x>-.531&&x<2||x>-.96&&z>-.77)continue;
    const y=h(x,z);
    const a=[x-.021,y+.021,z+.01],b=[x+.022,y+.026,z-.008];
    const p=[x-.016+rand()*.077,y+.115+.205*rand(),z+.015];
    face(a,p,b,null,stack);
    face(b,[x-.021,p[1]*.437+y*.563,z+.06],p,null,0xc7ab7d);
    face(p,[x+.063,y+.09,z+.112],[x+.072,y+.022,z+.179],null,0xe4c595);
  }
}

function greens(kit,h,rand,x,z){
  const base=h(x,z)+.062;
  const phase=rand()*tau,r=.278+rand()*.109;
  for(let i=0;i<10;i++){
    const a=i*2.4+phase;
    const c=cos(a),s=sin(a),tight=i/10;
    const col=[0x80a443,0x729137,0x889940,0x729945,0x77a355,0x77a044,
      0x91b758,0xacc968,0xa3c259,0xbcd36e][i];
    const span=r*(.974-.66*tight)*(.883+.24*rand());
    const lift=r*(.554+.527*tight+.231*rand());
    const mark=(u,w,y)=>{
      const d=w*r*(.37-.125*tight);
      return [x+c*u*span-s*d,base+lift*y,z+s*u*span+c*d];
    };
    const a0=mark(.024,-.26,0),b0=mark(.024,.26,0);
    const a1=mark(.589,-1,.743),b1=mark(.589,1,.743);
    const a2=mark(1,-.839,.207+tight*.99),b2=mark(1,.839,.207+tight*.99);
    kit.face(a0,b0,b1,a1,col,[leaf[0],64,100,60],.68);
    kit.face(a1,b1,b2,a2,col,[leaf[0],4,100,60],.88);
  }
}

// Alternate the long leaves of standing maize. Each starts in a sheath
// on the stalk, arches towards the sun and droops back to a point.
function maize(kit,h,rand,x,z,dry){
  const a=rand()*tau,H=1.412+.744*rand(),y=h(x,z);
  const lean=(rand()-.5)*.28;
  const p=(u,b,v)=>[x+lean*b+u,y+b*H,z+v];
  const colors=dry?[0xbf9559,0xd7b675,0xd7ad68,0xe2cba0]:
    [0x89983b,0x7fa138,0x8eaf43,0x799032];
  rod(kit,p(0,.003,0),p(0,.952,0),.017,colors[3]);
  for(let i=0;i<9;i++){
    const b=.128+.086*i,t=a+i*3.01+.73*rand();
    const c=cos(t),s=sin(t),span=.358+.388*rand();
    const tip=max(.048,b-(dry?.164:.097)*rand()-.118+i*.027);
    const w=.041+.014*rand(),peak=b+.057+.124*rand();
    const q=(r,v,g)=>p(c*r*span-s*g,v,s*r*span+c*g);
    const m=q(.517,peak,-w),n=q(.517,peak,w);
    kit.face(q(0,b,-.023),q(0,b,.023),n,m,colors[i%4],straw,.73);
    const left=q(.868,peak*.72+.28*tip,-w*.647),right=q(.868,peak*.72+.28*tip,w*.647);
    kit.face(m,n,right,left,colors[i%4],straw);
    const low=q(.987,peak*.322+.678*tip,-w*.253),far=q(.987,peak*.322+.678*tip,w*.253);
    kit.face(left,right,far,low,colors[i%4],straw,.923);
    kit.face(low,far,q(dry?.913:1.071,tip,.026),null,colors[i%4]);
  }
  for(let i=-2;i<=2;i++){
    kit.face(p(-.011,.883,.003),p(.024,.912,-.012),
      p(.083*i,1.013-.041*abs(i)+.019*cos(x*12),.085*cos(i*4)),null,0xc4a458);
  }
}

function* crops(kit,h){
  let seed=337;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  yield* litter(kit,h,rand);
  const start=kit.count;
  for(let i=0;i<3;i++){
    for(let j=0;j<17;j++){
      if((j===6||j===7)&&i>0)continue;
      greens(kit,h,rand,-5.37+j*.675+rand()*.121,2.922+i*.72+rand()*.14);
    }
    yield;
  }
  const stalk=kit.count;
  for(let i=0;i<2;i++){
    for(let j=0;j<21;j++){
      const x=-5.61+j*.558+rand()*.16;
      if(x>0&&x<1.92||rand()<.173)continue;
      maize(kit,h,rand,x,-4.1-i*.813+rand()*.37,rand()<.69);
    }
    yield;
  }
  for(let i=0;i<7;i++)maize(kit,h,rand,-4.911+rand()*.547,-2.48+.666*i,true);
  const cut=kit.count;
  yield* sheaves(kit,h);
  return {start,stalk,cut};
}

// The driver's grip, the brass ring and both ends of the tether
// stay put. Move the ribs subtly, flick the ears independently and
// let the other two workers look from the sacks to each other.
function movement({joints,root},x,z){
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const {face0,face1,face2,left,right,ribs}=joints;
  const pulse=(n,w)=>abs(n)>=w?0:.5+.5*cos(PI*n/w);
  function look(face,id,pan,nod,tip){
    const a=(party[id][2]+party[id][4])*degree,c=cos(a),s=sin(a);
    face.rotation.set(nod*c-tip*s,-pan,nod*s+tip*c,'YXZ');
  }
  let fixed=false;
  return (pos,now)=>{
    const rest=!pos||reduced?.matches||(pos.x-x)**2+(pos.z-z)**2>36**2;
    if(rest&&fixed)return;
    fixed=rest;
    const t=rest?0:now*.001%14,phase=t*tau/14;
    ribs.scale.y=1+.013*sin(4*phase);
    left.rotation.x=.49*pulse(t-3.3,.256)+.318*pulse(t-9.7,.334);
    right.rotation.x=-.384*pulse(t-3.46,.307)-.469*pulse(t-12.1,.265);
    const ox=pulse(t-4.8,2.92),friend=pulse(t-9.1,2.51);
    look(face0,0,.098*sin(phase)+.235*ox,.128*ox,.033*sin(3*phase));
    look(face1,1,.091*sin(phase)+1.738*friend,.037*sin(3*phase),.084*friend);
    look(face2,2,.132*sin(phase)-.212*friend,.144*pulse(t-10.1,.614),.038*sin(2*phase));
    root.updateMatrixWorld(true);
  };
}

function foliage(g,{start,stalk,cut},tint,stacks){
  const data=g.attributes.color;
  const colors=data.array.slice(stalk*3,cut*3);
  const winter=g.index.array.indexOf(start),spring=g.index.array.indexOf(stalk);
  const summer=g.index.array.indexOf(cut);
  g.setDrawRange(0,summer);
  let state,last,stamp,wanted;
  return (read,pos,now=Date.now())=>{
    if(!read)return;
    const day=floor((now+32400000)/86400000);
    if(last!==read||day!==stamp){
      last=read;stamp=day;
      wanted=read(now,41.07,186).k;
    }
    const k=wanted;
    if(state===k||!stacks(k==='autumn',pos))return;
    state=k;
    tint(k);
    g.setDrawRange(0,k==='bare'?winter:k==='spring'?spring:k==='autumn'?g.index.count:summer);
    if(k==='bare'||k==='spring')return;
    const rgb=k==='summer'?[.398,1.072,.367]:[1,1,1];
    for(let i=0;i<colors.length;i++)data.array[3*stalk+i]=min(65535,round(colors[i]*rgb[i%3]));
    data.needsUpdate=true;
  };
}

const rest=[-2.27,.69,41];
function restFrame(kit,ground){
  const [x,z,yaw]=rest,c=cos(yaw*degree),s=sin(yaw*degree);
  const h=(u,v)=>ground(x+u*c-v*s,z+v*c+u*s);
  return frame(kit,[x,h(0,0)+.004,z],yaw,
    Math.atan((h(0,.5)-h(0,-.5))),Math.atan((h(1,0)-h(-1,0))*.5));
}
export function createScenery({T,scene,terrain,collider,sites:[origin]}){
  const {x,z,y,angle}=origin;
  const c=cos(angle*degree),s=sin(angle*degree);
  const tx=floor(x/1000),tz=floor(z/1000);
  const toXZ=(u,v)=>[x+c*u-s*v,z+c*v+s*u];
  const bounds=[],people=[],hay=[];
  let season,laid=false,show=false,mesh,crew,move,job,gone=false;
  const occupied=(boxes,pos)=>pos&&boxes.some(b=>pos.x>b.x0-.48&&pos.x<b.x1+.48&&
    pos.z>b.z0-.48&&pos.z<b.z1+.48);
  function stacks(needed,pos){
    if(needed===laid)return true;
    if(needed&&occupied(hay,pos))return false;
    if(needed)collider?.addExtra(hay);
    else collider?.removeExtra(hay);
    laid=needed;
    return true;
  }
  function* build(ground){
    const lane=workshop(T,scale,blank);
    const cart=cartFrame(lane,ground);
    const {base,bed}=cart;
    for(const s of sides){wheel(base,s);yield;}
    wagon(lane,cart);
    cargo(bed);
    yield;
    const beds=yield* plain(lane,ground,toXZ);
    const ranges=yield* crops(lane,ground);
    const kit=workshop(T,scale,blank);
    const joints=[];
    function group(name,at=[0,0,0]){joints.push([name,at,kit.count]);}
    const ox=restFrame(kit,ground);
    group('ribs',ox.point([0,.041,0]));
    body(ox);
    group('legs');
    legs(ox);
    yield;
    const nose=bovineHead(ox,group);
    const [grip,palm]=worker(kit,ground,0,group);
    slack(kit,nose,grip,.238);
    slack(kit,grip,palm,.21);
    slack(kit,palm,bed.point([-.586,.731,-.819]),.061);
    for(const id of [1,2]){yield;worker(kit,ground,id,group);}
    const shape=(list,p,t,w,d,h)=>{
      const [a,,b]=p,[X,Z]=toXZ(a,b);
      list.push(footprint({x:X,z:Z,y:ground(a,b)+y,angle:angle+t},w,-d,d,h));
    };
    shape(bounds,base.point([0,0,0]),31,.891,1.065,1.376);
    for(const s of sides)shape(bounds,base.point([.486*s,0,-2.11]),31,.102,1.1,.72);
    shape(people,ox.point([.015,0,0]),rest[2],1.002,.483,1.016);
    shape(people,ox.point([-1.293,0,-.235]),rest[2]+26,.44,.298,1.289);
    for(const [x,z,t] of party)shape(people,[x,0,z],t,.255,.204,1.674);
    for(const [u,v,k]of shocks)shape(hay,[u,0,v],0,.396*k,.396*k,1.18*k);
    const {map,season:paint}=yield* materials(T);
    const rig=skinned(T,kit,joints,map,'KP Posang workers',new T.Vector3(-.17,.82,.157),3.821);
    crew=rig.mesh;
    crew.visible=false;
    const mat=crew.material;
    mat.alphaHash=false;mat.alphaTest=.36;
    move=movement(rig,x,z);
    mesh=new T.Mesh(lane.finish(),mat);
    mesh.name='KP Posang harvest';
    season=foliage(mesh.geometry,ranges,colourGround(T,mesh.geometry,beds,paint),stacks);
    for(const item of [mesh,crew]){
      item.position.set(x,y,z);item.rotation.y=-angle*degree;
      item.castShadow=item.receiveShadow=true;
      item.updateMatrix();item.matrixAutoUpdate=false;
      scene.add(item);
    }
    collider?.addExtra(bounds);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    const read=plotHeight(tx,tz,tile);
    job=build((u,v)=>read(...toXZ(u,v))-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* tests and preview */ }
  });
  function watch(read,hour,pos,now=performance.now()){
    if(!mesh)return;
    season(read,pos);
    const light=hour??globalThis.__game?.clockH?.()??12;
    const weather=globalThis.__game?.weather?.mode;
    const work=light>=7&&light<18.5&&weather!=='rain'&&weather!=='snow'&&weather!=='storm';
    if(work!==show){
      if(work&&occupied(people,pos))return;
      if(work)collider?.addExtra(people);
      else collider?.removeExtra(people);
      crew.visible=show=work;
    }
    if(show)move(pos,now);
  }
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(mesh){
      collider?.removeExtra(bounds);
      if(show)collider?.removeExtra(people);
      if(laid)collider?.removeExtra(hay);
      crew.skeleton.dispose();
      for(const item of [mesh,crew]){
        scene.remove(item);
        globalThis.__koopRest?.discard?.(item.geometry);
        item.geometry.dispose();
      }
      mesh.material.map.dispose();mesh.material.dispose();
    }
    mesh=crew=job=move=season=null;
  }};
}
