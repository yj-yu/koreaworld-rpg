// Serving hatch at the middle bay of the Sariwon folk street food row.
// The framing and table heights match scripts/north/sariwon.mjs.
import {rod} from './north-moorings.js';
import {paper,tile,wood,darkPan,pancake,pavers} from './north-sariwon-ink.js';

const {sin,cos,PI}=Math;
const white=0xfff8e4,cedar=0x895331,walnut=0x63331d,cream=0xf6efe1;
const blue=0x34598d,sky=0x7099b6,metal=0xaaa894,bronze=0xa26942;
const iron=0x323338,coal=0x232729,green=0x436845;
const sides=[-1,1];

function bowl(kit,x,y,z,r,color,band,tea){
  const lip=y+.593*r;
  kit.barrel(x,z,[
    [y,.43*r,band],[y+.116*r,.47*r,color],[y+.331*r,.846*r,color],
    [lip-.018,.985*r,band],[lip-.009,r,color],[lip,r,band],
    [lip,.913*r,color],[lip-.196*r,.756*r,tea]
  ],11);
}

function hatch(kit){
  const x=-2.654;
  kit.front(x,1.484,3.631,2.03,1.567,0xadaea5,tile);
  for(const d of sides){
    kit.box(x+d*1.047,1.473,3.681,.079,1.665,.151,cedar,wood);
    kit.box(x+d*1.006,1.469,3.702,.031,1.542,.064,0xdeceb7);
    kit.box(x,1.474+d*.791,3.689,2.053,.076,.149,walnut,wood);
  }
  kit.box(x,2.218,3.789,2.202,.077,.138,cedar,wood);
  kit.box(x,2.264,3.812,2.238,.017,.196,0xb99862);
  for(const y of [.773,2.184])kit.box(x,y,3.73,2.019,.021,.021,cream);
  // Two opening lights slid up into the top of the frame.
  for(const d of sides){
    const u=x+.491*d;
    kit.front(u,2.024,3.699,.952,.306,0xb7c4bb);
    kit.box(u,1.867,3.727,.988,.036,.037,white);
    for(const e of sides)kit.box(u+.471*e,2.029,3.726,.031,.316,.037,0xe6dcd2);
    kit.box(u,1.904,3.756,.224,.022,.063,metal);
    for(let j=0;j<3;j++){
      const p=u+.12*j-.388;
      kit.face([p,1.89,3.706],[p+.053,1.89,3.706],[p+.412,2.151,3.706],
        [p+.359,2.151,3.706],0xcbd4cc);
    }
  }
  // Blue dish rack, white stack and a red funnel, after the serving hatch photo.
  const u=x+.533;
  for(const d of sides){
    kit.box(u+d*.353,.794,3.784,.032,.19,.232,cedar,wood);
    for(const e of sides)kit.box(u+d*.323,1.255,3.789+e*.119,.022,.699,.025,blue);
  }
  kit.box(u,.907,3.792,.749,.052,.291,cedar,wood);
  for(let j=0;j<3;j++){
    const y=.947+.249*j;
    kit.box(u,y,3.79,.676,.027,.277,blue);
    kit.box(u,y+.047,3.923,.689,.028,.018,sky);
    for(let l=-7;l<=7;l++)kit.box(u+l*.044,y+.021,3.924,.009,.042,.009,blue);
    if(j===0)continue;
    for(const d of sides)for(let k=0;k<(j===2&&d===1?2:4);k++)
      bowl(kit,u+.144*d,y+.019+k*.028,3.799,.109,white,k===2?blue:0xb3b5a8,cream);
  }
  kit.barrel(u-.151,3.764,[[1.601,.012,0xc73b23],[1.684,.017,0xb33925],
    [1.746,.082,0xe54924],[1.756,.082,0x902d1e],[1.699,.022,0x923525]],9);
  const w=x-.508;
  kit.box(w,1.214,3.744,.851,.052,.224,walnut,wood);
  for(const d of sides)
    rod(kit,[w+d*.325,1.031,3.633],[w+d*.325,1.205,3.821],.019,bronze);
  for(let j=0;j<5;j++){
    const b=w-.303+j*.153,h=1.46+j%3*.028;
    const tone=[0x44777b,0xc28c3a,0x787a49,0xc39154,0x36776a][j];
    kit.barrel(b,3.754,[[1.242,.048,tone],[h-.067,.046,tone],[h-.041,.018,tone],
      [h,.018,j%2?white:0xcf422c],[h+.023,.023,cream]],8);
    kit.front(b,h-.139,3.802,.055,.069,j===3?0xc45230:0xe8d2a4);
  }
  {
    const b=-3.451;
    // Keep the kettle clear of the iron and leave room for the turner.
    for(let i=0;i<7;i++){
      const grip=n=>[b+.104*cos(n*PI/7),.946+.187*sin(n*PI/7),3.783];
      rod(kit,grip(i),grip(i+1),i===3?.016:.009,coal);
    }
    kit.barrel(b,3.783,[[.703,.097,iron],[.787,.112,0x588b7b],[.95,.112,0xa9bdb1],
      [.983,.109,0x406452],[1.012,.045,coal],[1.048,.031,coal]],9);
    rod(kit,[b-.092,.898,3.809],[b-.192,1.013,3.805],.024,0x49675f);
  }
}

// Pressed concrete under the eaves. Leave the front steps intact.
export function paving(kit){
  kit.place(0,0,0,0);
  for(let j=0;j<8;j++){
    const u=3.64+j*.349,v=u+.349;
    for(let i=0;i<24;i++){
      const x=(i-12)*1.028,y=x+1.028;
      const hue=j===5?0xc37362:j===0?0xc1ae96:0xd7c4aa;
      kit.face([x,.005,v],[y,.005,v],[y,.005,u],[x,.005,u],hue,pavers);
    }
  }
  // Shallow contact patches under the seating and footings.
  for(const d of sides){
    const a=10.941+.66*d;
    kit.barrel(a,4.827,[[.006,.223,0x857665],[.008,.16,0x675242]],12);
    kit.box(10.941,.007,4.827+d*.397,.707,.002,.198,0x806c5d);
    for(const x of [2.024,5.967,10.011,12.226])
      kit.box(d*x,.007,5.997,.419,.002,.412,0x8e7b68);
  }
  for(const x of [-2.589,5.422]){
    for(const d of sides)kit.box(x+d*.866,.007,4.013,.213,.002,.647,0x715b4b);
  }
  for(const [x,z,r]of [[-11.272,4.159,.337],[-10.397,4.072,.297],[-9.634,4.041,.233]])
    kit.barrel(x,z,[[.006,r*1.194,0x8e7e68],[.009,r,0x685342]],10);
}

export function* shops(kit){
  kit.place(0,0,0,0);
  // New paper faces fit between the existing posts. Never put one over the door handles.
  for(const x of [-8.011,0,8.011]){
    for(const s of sides){
      if(x||s>0){
        const p=x+s*2.624;
        kit.front(p,1.511,3.615,2.104,1.687,white,paper);
        for(const j of [-1,0,1])kit.box(p+.977*j,1.513,3.639,.042,1.681,.038,cedar);
        kit.box(p,.723,3.667,2.218,.038,.142,walnut,wood);
      }
      for(const f of sides)
        kit.front(x+s*.557,1.469+.389*f,3.603,.891,.747,white,paper);
      kit.box(x+s*.552,1.47,3.628,.884,.033,.053,cedar,wood);
    }
    yield;
  }
  hatch(kit);yield;
  // Deep iron rim around the existing plate. The near edge stays low for the turner.
  kit.barrel(-2.986,4.016,[[.781,.316,iron],[.792,.313,coal],[.797,.299,iron]],20);
  for(let i=0;i<20;i++){
    const a=i*PI/10,b=(i+1)*PI/10;
    const p=(t,h)=>[-2.986+.301*cos(t),h,4.016+.301*sin(t)];
    kit.face(p(a,.795),p(b,.795),p(b,.806),p(a,.806),metal,darkPan);
  }
  kit.box(-2.591,.696,4.4,2.218,.041,.053,cedar,wood);
  kit.box(-2.583,.613,4.397,2.074,.073,.041,walnut,wood);
  for(const x of [-3.488,-1.691]){
    kit.box(x,.621,4.418,.024,.107,.011,bronze);
    kit.box(x,.646,4.426,.019,.018,.013,metal);
  }
  const x=-1.691;
  for(let i=0;i<3;i++)bowl(kit,x,.699+i*.039,4.145,.093,cream,blue,white);
  for(let i=0;i<4;i++){
    const j=4.027+.021*i;
    rod(kit,[-2.018,.834,j],[-1.846,1.063,j+.011*i],.006,bronze);
  }
  kit.barrel(x,3.838,[[.701,.057,0xb6b687],[.889,.056,white],[.919,.026,0xac6c3b],[.947,.025,0x9f2f22]],8);
  yield;
  // A carved tray under the rice cakes and a dipper by the covered jars.
  for(const s of sides)kit.box(5.143,.761,4.012+s*.249,1.199,.067,.038,cedar,wood);
  for(let i=0;i<5;i++){
    kit.box(4.652+.245*i,.754,4.253,.022,.058,.055,bronze);
  }
  kit.box(5.59,.71,4.377,1.979,.016,.051,0xa98965);
  for(let j=0;j<3;j++){
    const r=[.449,.392,.304][j],w=[-11.272,-10.397,-9.634][j],z=[4.159,4.072,4.041][j];
    kit.barrel(w,z,[[1.89*r,r*.722,0x87674a],[2.016*r,.831*r,walnut],[2.055*r,.802*r,bronze],[2.118*r,.361*r,walnut]],12);
  }
  bowl(kit,-10.391,.857,4.135,.142,0xd7ad65,bronze,0xbe894f);
  rod(kit,[-10.339,.89,4.14],[-10.119,1.198,4.101],.018,bronze);
}

// Keep the garnish flush with each side, including the side turned onto the iron.
export function cake(kit,x,y,z,r,seed,reverse=false){
  const n=18;
  let k=3571*seed;
  const rand=()=>((k=k*16807%2147483647)/2147483647);
  const edge=Array.from({length:n},(_,i)=>{
    const a=i*2*PI/n,l=r*(.936+.097*rand());
    return [x+l*cos(a),z+l*sin(a)];
  });
  for(let i=0;i<n;i++){
    const j=(i+1)%n,[u,v]=edge[i],[a,b]=edge[j];
    kit.face([u,y,v],[a,y,b],[a,y+.019,b],[u,y+.019,v],i%4?0xd69640:0xb9772e);
    kit.face([x,y+.019,z],[a,y+.019,b],[u,y+.019,v],null,0xe4a249);
    if(reverse)kit.face([x,y,z],[u,y,v],[a,y,b],null,0xc88732);
  }
  const glaze=(t,color)=>kit.face([x-r,t,z+r],[x+r,t,z+r],[x+r,t,z-r],[x-r,t,z-r],color,pancake);
  glaze(y+.01942,0xfff9da);
  if(reverse)glaze(y-.00042,0xd99448);
  for(let i=0;i<24;i++){
    const a=rand()*PI*2,l=(.12+.688*rand())*r;
    const u=x+l*cos(a),v=z+l*sin(a),w=.003+.009*rand(),h=.002+.006*rand();
    const t=y+.01997+rand()*.00068;
    kit.face([u-w,t,v+h],[u+w,t,v+h],[u+w+h,t,v-h],[u-w+h,t,v-h],
      i%5?i%3?green:0xe2d896:0xc95e34);
  }
}
