// A common flat-roofed kiosk seen in Pyongyang. Locations, facade
// directions and ground levels live with the map. These fittings are
// illustrative. One packed mesh per booth and one atlas for the whole row.
import { workshop, footprint } from './north-display-kit.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {frame,portrait} from './north-kimchaek-kit.js';

const concrete=[132,84,120,72], pane=[4,84,120,72], wall=[388,172,116,76];
const list=[388,84,116,72], packet=[260,172,120,76], tin=[260,84,120,72];
const roastSign=[4,176,240,64];
const drinkSign=[4,4,240,64], shopSign=[260,4,182,64];
const tau=Math.PI*2;

function paint(T) {
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=256;
  const g=canvas.getContext('2d');
  const fill=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  const disc=(col,x,y,r)=>{
    g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
  };
  const line=(col,width,...points)=>{
    g.lineCap='round';g.lineJoin='round';g.lineWidth=width;g.strokeStyle=col;
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.stroke();
  };
  fill('#fff',0,0,512,256);
  let seed=413;
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
  function grain(rect,n,max,alpha) {
    const [x,y,w,h]=rect;
    for(let i=0;i<n;i++){
      g.globalAlpha=next()*alpha;
      fill(next()>.55?'#fff':'#181a13',x+w*next(),y+h*next(),.6+next()*max,.7+next()*max);
    }
    g.globalAlpha=1;
  }
  function gradient([x,y,w,h],...stops){
    const a=g.createLinearGradient(0,y,0,y+h);
    stops.forEach((s,i)=>a.addColorStop(i/(stops.length-1),s));
    g.fillStyle=a;g.fillRect(x-2,y-2,w+4,h+4);
  }
  gradient(concrete,'#797872','#bbb7a8','#b3ac9f','#9c9486','#706c5d');
  grain(concrete,1200,1.5,.26);
  gradient(wall,'#888c86','#eaebe8','#f8f7f3','#edece7','#bbbcb3');
  for(let i=0;i<32;i++)
    fill('#49473212',388+next()*113,172,1+next()*2,3+next()*19);
  grain(wall,370,1,.12);
  gradient(tin,'#bebfc3','#e0e6eb','#f9fcff','#d7e2df');
  for(let i=263;i<379;i+=12){
    fill('#59615b66',i,82,2,76);
    fill('#ffffffa0',i+2,82,2,76);
  }
  grain(tin,460,1.2,.19);
  // Light from across the street over the deep green half-blinds.
  gradient(pane,'#183232','#49706d','#6b9a8c','#509380','#254f4a');
  for(let i=5;i<124;i+=3)fill('#c3dac128',i,85,1,71);
  for(const x of [21,45,91]){
    line('#c3f3ea19',12,x+20,92,x+5,155);
    line('#edfff22b',1.5,x+30,90,x+15,155);
  }
  fill('#e9e2c7',385,81,122,78);
  fill('#a64030',397,90,98,9);
  for(let j=105;j<151;j+=9) {
    fill('#596050',398,j,20+next()*39,3);fill('#975341',474,j,18,3);
  }
  g.save();g.translate(128,0);
    fill('#eecc87',129,169,126,82);
    for(const y of [175,238])fill('#bd4832',134,y,116,5);
    disc('#da562b',192,201,14);
    for(let i=0;i<3;i++)line(['#7fa591','#316855','#174941'][i],6,137,213+i*8,175,198+i*8,207,216+i*7,247,195+i*10);
  g.restore();

  // The four hand-lettered blocks read "roast sweet potato".
  const [x,y,w,h]=roastSign,ink='#922719';
  gradient(roastSign,'#d5cec1','#fffef4','#fffdf2','#e8e0c9');
  grain(roastSign,440,.9,.14);
  for(const a of [x+4,x+w-4])for(const b of [y+4,y+h-4])disc('#63655e',a,b,1.4);
  g.save();g.translate(x+17,y+9);
  const pen=(...p)=>line(ink,5,...p);
  pen(5,3,34,2,33,15);pen(1,20,40,20);pen(21,21,21,33);pen(7,30,7,43,37,42);
  g.translate(54,0);
  pen(5,6,34,5,33,29);pen(18,21,18,39);pen(1,40,40,39);
  g.translate(54,0);
  pen(5,5,34,4,33,21);pen(1,28,40,27);pen(20,28,20,44);
  g.translate(54,0);
  pen(2,7,21,6,21,37,2,38,2,7);pen(31,2,31,44);pen(32,21,40,21);
  g.restore();
  // A second, smaller card hangs above the roaster.
  fill('#f9ebc9',450,10,54,47);
  const brush=(...p)=>line(ink,2.85,...p);
  brush(457,18,473,18,472,27);brush(455,30,475,30);brush(465,30,465,38);brush(458,37,458,48,473,48);
  brush(480,17,480,32,490,32,490,17);brush(480,24,490,24);
  brush(495,17,495,33);brush(495,24,500,24);brush(484,37,495,37,495,48,484,48,484,37);

  // Brush-like strokes on the enamel plates. No dependency on an installed
  // Korean font or a network font arriving before the first frame.
  function plate(rect,dry) {
    const [x,y,w,h]=rect,ink=dry?'#832f23':'#1e345d';
    fill(dry?'#f8e5bd':'#f1f0e5',x-2,y-2,w+4,h+4);
    for(const a of [x+2,x+w-4])fill(ink,a,y+2,2,h-4);
    for(const b of [y+2,y+h-4])fill(ink,x+2,b,w-4,2);
    for(const a of [x+9,x+w-9])for(const b of [y+9,y+h-9])disc('#666961',a,b,1.7);
    grain(rect,590,.9,.15);
    g.save();g.translate(x+(dry?36:20),y+9);
    const pen=(...args)=>line(ink,3.9,...args);
    const circle=(a,b,r)=>{
      g.beginPath();g.arc(a,b,r,0,tau);g.lineWidth=4;g.strokeStyle=ink;g.stroke();
    };
    const box=(a,b,r,t)=>pen(a,b,r,b,r,t,a,t,a,b);
    const eo=()=>{pen(34,1,34,25);pen(25,13,34,13);};
    if(dry) {
      box(2,8,17,36);pen(25,2,25,43);pen(25,21,35,21);pen(35,1,35,45);
      g.translate(67,0);
      pen(2,5,22,4);pen(13,5,10,15,1,23);pen(11,13,22,22);
      eo();box(8,29,34,44);
    } else {
      pen(8,1,16,2);pen(2,8,22,7);pen(13,8,11,15,2,23);pen(11,14,22,22);
      eo();circle(21,36,8.4);
      g.translate(53,0);
      pen(2,4,21,3,21,12,4,12,4,22,23,21);pen(31,1,31,25);
      pen(31,7,38,7);pen(31,18,38,18);circle(21,36,8.4);
      g.translate(53,0);
      circle(19,10,8.4);pen(1,24,38,24);box(7,30,32,44);
      g.translate(53,0);
      pen(5,4,32,3,32,13,6,13,6,24,34,23);
      pen(12,25,12,39);pen(26,25,26,39);pen(1,40,38,40);
    }
    g.restore();
  }
  plate(drinkSign,false);
  plate(shopSign,true);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

const porcelain=0xf2f0df, chalk=0xe5e7e2, smoke=0x43504b, shade=0x203237;
const steel=0xa6b2af, silver=0xcbd3d0, clear=0xffffff, red=0x983923;
function shell({face,box,front},trim,dry) {
  // Plinth and a slight drip overhang, under a shallow ribbed metal roof.
  box(0,.045,0,3.89,.51,2.46,clear,concrete);
  box(0,.298,0,3.93,.062,2.5,0xd2cec1);
  box(0,.349,0,3.86,.073,2.405,trim);
  box(0,1.494,-.287,3.79,2.236,1.78,porcelain,wall);
  box(0,1.47,-1.177,3.806,2.185,.045,chalk,wall);
  // Narrow folded ribs are shaded separately, including the wall seen
  // through the side lane and the back facing the neighbouring block.
  for(let j=-10;j<=10;j++){
    const x=j*.176;
    box(x,1.47,-1.212,.024,2.18,.033,0xd7dbd6);
  }
  for(const side of [-1,1]){
    const x=side*1.895;
    box(x,1.47,0,.024,2.185,2.39,chalk,wall);
    for(let j=-6;j<=6;j++){
      const z=j*.174;
      if(side===1 && Math.abs(z+.23)<.52)continue;
      box(x+side*.018,1.465,z,.027,2.175,.024,0xd7dad7);
    }
    for(const z of [-1.171,1.171])box(x,1.466,z,.079,2.188,.079,trim);
  }
  // Side service door, return flange, hinges, lever and a slatted vent.
  box(1.924,1.366,-.231,.045,2.01,1.006,trim);
  box(1.957,1.354,-.231,.035,1.973,.939,0xd4d8cd,wall);
  box(1.977,1.803,-.231,.017,.704,.672,smoke);
  face([1.989,1.49,.073],[1.989,1.49,-.535],[1.989,2.113,-.535],[1.989,2.113,.073],clear,pane);
  for(const y of [.65,1.21,2.23])box(1.985,y,.24,.05,.1,.034,steel);
  box(1.988,1.283,-.583,.027,.19,.08,smoke);
  box(2.035,1.31,-.583,.09,.036,.028,silver);
  box(2.07,1.31,-.511,.03,.036,.17,silver);
  box(1.19,2.073,-1.243,.78,.404,.075,smoke);
  for(let j=0;j<6;j++)box(1.19,1.918+j*.062,-1.29,.748,.039,.046,steel);
  box(-1.661,1.414,-1.268,.067,2.5,.09,steel);
  for(const h of [.48,1.6,2.377])box(-1.661,h,-1.274,.118,.06,.122,smoke);

  box(0,2.568,.02,4.11,.096,2.66,0x526860);
  box(0,2.645,.02,4.246,.13,2.814,trim);
  box(0,2.714,.02,4.272,.034,2.834,dry?0x508483:0x35816d);
  box(0,2.746,.02,4.08,.045,2.616,0x849693);
  face([-2.06,2.77,1.34],[2.06,2.77,1.34],[2.06,2.77,-1.3],[-2.06,2.77,-1.3],dry?0x698694:0x6f9994,tin);
  for(let i=-11;i<=11;i++)box(.18*i,2.785,.02,.023,.033,2.624,0x77928f);
  box(0,2.579,1.366,4.256,.025,.055,0x305248);

  // Deep shadow in the opening. The side panels carry the reflections
  // and the two central windows have slid aside to serve the pavement.
  box(0,1.738,.619,3.72,1.242,.055,shade);
  for(const [y,h] of [[.776,.826],[2.423,.241]]){
    box(0,y,1.028,3.765,h,.294,chalk,wall);
    for(let j=-10;j<=10;j++)box(j*.177,y,1.181,.024,h,.026,0xe4e6de);
  }
  for(const sign of [-1,1]){
    box(sign*1.812,1.753,1.045,.154,1.159,.276,0xd8d9cf,wall);
    box(sign*1.755,1.76,1.188,.077,1.264,.076,trim);
  }
  for(const y of [1.149,2.341])box(0,y,1.177,3.552,.069,.092,trim);
  for(const y of [1.202,2.286]){
    box(0,y,1.154,3.467,.069,.096,chalk);
    box(0,y+.037,1.164,3.422,.012,.025,steel);
  }
  for(const s of [-1,1]){
    const x=s*1.287;
    front(x,1.746,1.102,.838,1.049,clear,pane);
    box(x,1.316,1.121,.832,.173,.042,trim);
    box(x,2.165,1.121,.828,.156,.04,dry?0x537c74:0x608d7b);
    for(const u of [.865,1.694]){
      box(s*u,1.744,1.138,.061,1.081,.084,smoke);
      box(s*u,1.744,1.158,.048,1.083,.088,porcelain);
    }
    box(s*.925,1.755,1.197,.038,1.066,.05,silver);
    for(const y of [1.635,1.85])box(s*.941,y,1.242,.023,.025,.063,smoke);
    box(s*.941,1.743,1.273,.025,.24,.024,smoke);
  }
  box(0,1.205,1.132,1.91,.058,.615,0xc6bba1);
  box(0,1.17,1.424,1.94,.04,.049,trim);
  for(const s of [-1,1])box(s*.717,1.085,1.254,.038,.176,.13,steel);
  const width=dry ? .83 : 1.25;
  box(0,2.398,1.215,width+.037,.355,.097,0x55625b);
}

function counter({face,front,box,barrel},dry) {
  front(0,2.398,1.27,dry ? .83 : 1.25,.325,clear,dry?shopSign:drinkSign);
  // Even the near edge of the little price card is inside the sash.
  box(-.499,2.063,1.037,.353,.23,.024,0xbfb493);
  front(-.499,2.063,1.052,.337,.22,clear,list);
  box(-.499,2.176,1.019,.052,.155,.017,0xd4cdba);
  box(-.499,2.259,1.086,.053,.039,.16,steel);
  box(-.496,2.156,1.058,.071,.03,.026,steel);
  // Hardwood shelves and a lip to hold the rows of packages.
  const bottles=[0x39583a,0x9c4e18,0xb98c32,0x28645c,0x772924];
  function bottle(x,y,z,i) {
    const glass=bottles[i%bottles.length],cap=i%2?0xf2d293:0xbd4b2b;
    barrel(x,z,[[y,.035,glass],[y+.045,.039,i%2?0xd8c889:0xf3e9be],
      [y+.124,.039,glass],[y+.165,.038,glass],[y+.198,.018,glass],
      [y+.242,.017,cap],[y+.265,.02]],8);
    // Follow the two front facets. A single flat label cuts through
    // the glass at its centre when seen from the footpath.
    const mark=i%2?0x326557:0xb64423;
    for(const [a,b] of [[-1,0],[0,1]]){
      const at=(k,t)=>[x+.026*k,y+t,z+.0405-.0105*Math.abs(k)];
      face(at(a,.068),at(b,.068),at(b,.102),at(a,.102),mark);
    }
  }
  function pack(x,y,z,i) {
    const paper=[0xc95a39,0xe2aa44,0x3f886f,0xe7d69d,0x6785a4][i%5];
    box(x,y+.069,z,.108,.138,.101,paper);
    box(x,y+.135,z,.11,.012,.112,porcelain);
    if(i%3)front(x,y+.073,z+.052,.091,.067,clear,packet);
    else {
      front(x,y+.073,z+.052,.108,.048,porcelain);
      front(x,y+.077,z+.053,.043,.024,red);
    }
  }
  for(const y of dry?[1.559,1.805]:[1.561]) {
    box(-.494,y,1,.604,.034,.194,0x856445);
    box(-.494,y,1.102,.609,.047,.018,0xb38e63);
    for(let i=0;i<5;i++){
      const x=-.73+i*.118;
      if(dry)pack(x,y+.017,1.009,i+(y>1.6?3:0));
      else bottle(x,y+.017,1,i);
    }
  }
  for(const x of [-.772,-.221])box(x,1.625,.94,.03,.76,.024,0x745944);
  for(let i=0;i<6;i++)bottle(-.734+i*.105,1.234,1.178,i+2);
  if(dry){
    // Shallow rack by the opening with two staggered tiers.
    box(.398,1.296,1.028,.756,.124,.176,0x8f6237);
    box(.398,1.279,1.241,.785,.091,.166,0xb38254);
    for(let j=0;j<6;j++){
      pack(.093+j*.123,1.358,1.043,j);
      pack(.086+j*.123,1.326,1.238,j+3);
    }
    // An enamel vase of paper flowers, with alternating folded petals.
    barrel(-.017,1.012,[[1.234,.05,0x2b6f71],[1.397,.073,0xeac985],[1.421,.075]]);
    for(let j=-1;j<=1;j++){
      const x=-.017+j*.098,y=1.77-.064*Math.abs(j),z=1.032;
      const tip=[x,y,z];
      face([-.03,1.42,1.018],[-.014,1.42,1.018],tip,null,0x689546);
      face([-.03,1.42,1.018],tip,[-.014,1.42,1.018],null,0x5d803a);
      const leaf=(k,r)=>[x+Math.cos(k)*r,y+Math.sin(k)*r,z+.018];
      for(let i=0;i<6;i++) {
        const a=tau*i/6;
        const point=leaf(a+.5,.069),petal=j?0xf69c7f:0xf1c239;
        face(tip,leaf(a,.029),point,null,petal,null,.55);
        face(tip,point,leaf(a+1,.029),null,petal,null,.82);
      }
    }
  } else {
    // A lidded urn with a banded glass reservoir, two taps and drip tray.
    box(.498,1.294,1.104,.413,.118,.355,0x7a2623);
    box(.498,1.534,1.046,.336,.387,.229,0x9c3630);
    box(.498,1.356,1.262,.395,.025,.17,steel);
    for(let i=-4;i<=4;i++)box(.498+i*.036,1.371,1.26,.012,.009,.145,smoke);
    barrel(.498,1.101,[[1.64,.184,red],[1.69,.189,steel],[1.726,.174,0xd37216],
      [1.826,.179,0xe09618],[2.01,.178,0xf2af43],[2.03,.179,0x98b6a7],
      [2.103,.177,steel],[2.134,.191,0x973a2f],[2.17,.188,red],[2.2,.041]],16);
    front(.498,1.866,1.281,.141,.074,clear,packet);
    for(const x of [.421,.575]){
      box(x,1.583,1.221,.047,.054,.162,silver);
      box(x,1.552,1.29,.049,.069,.046,smoke);
      box(x,1.641,1.254,.025,.104,.026,shade);
      box(x,1.691,1.254,.084,.03,.058,x<.5?0xc0442c:0x367f9e);
    }
    for(let j=0;j<2;j++) {
      const x=.04+.103*j;
      barrel(x,1.25,[[1.234,.034,porcelain],[1.337,.045,steel],[1.351,.046]],9);
      for(let i=0;i<4-j*2;i++) {
        const h=1.35+i*.02;
        barrel(x,1.25,[[h,.04,chalk],[h+.014,.045,0xa7c3bb],[h+.02,.046]],9);
      }
    }
  }
}

// Turn the long axis away from the next potato. Cut through the top
// two facets to expose the flesh between strips of blackened skin.
function tuber(k,x,y,z,yaw,i){
  const t=frame(k,[x,y,z],yaw),russet=i%2?0x793a37:0x964039;
  const skin=[0x462228,russet,0x70332a,0x4e2a2a],char=0x37252a;
  rings(t,[[.004,-.029,0,.045,.016],[.002,-.014,0,.076,.029,skin[i%4]],
    [0,.013,0,.082,.033,russet],[-.006,.027,0,.056,.019,0x683128],
    [-.012,.033,0,.024,.006,char]],7);
  function patch(a,b,c,d,tone){
    t.face(a,b,c,null,tone);t.face(a,c,d,null,tone);
  }
  patch([-.043,.022,.025],[.036,.026,.021],[.021,.037,-.009],
    [-.031,.036,-.009],i%3?0xffca64:0x4b2621);
  patch([-.058,.018,.027],[-.029,.011,.034],[-.034,.022,.027],
    [-.052,.025,.022],char);
}

function bowl(k,x,y,z,nuts){
  const {barrel}=k;
  barrel(x,z,[[y,.055,0xc2b8a9],[y+.009,.057,porcelain],[y+.049,.102,0x647e89],
    [y+.058,.109,chalk],[y+.066,.112,0xfbf7e6],[y+.067,.106,0xece6d4],
    [y+.03,.069]],13);
  if(!nuts)return;
  for(let i=0;i<12;i++){
    const a=i*2.4,d=Math.sqrt(i%7)*.031;
    const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d,b=y+(i<7?.03:.057);
    const top=i%3?0xf7c465:0x361b13;
    barrel(u,v,[[b,.012,0x4d2c1e],[b+.011,.019,0x6b3324],
      [b+.023,.017,0x391c13],[b+.029,.011,top],[b+.033,.005]],6);
  }
}

function roast(k){
  const {front,box}=k;
  front(0,2.398,1.27,1.25,.325,clear,roastSign);
  // Three pull-out trays, a heat shield and a slotted vent.
  box(-.553,1.521,.931,.478,.572,.455,0x626564);
  for(let j=0;j<3;j++){
    const z=j===2?1.26:1.16,y=1.36+j*.169;
    box(-.553,y,z-.081,.446,.143,.161,0x333130);
    box(-.553,y,z,.436,.129,.032,steel);
    box(-.553,y-.025,z+.021,.419,.056,.015,0x777575);
    for(const x of [-.647,-.459])box(x,y,z+.043,.019,.035,.065,smoke);
    box(-.553,y,z+.076,.231,.03,.035,0x693f2d);
    for(const x of [-.74,-.366])front(x,y+.026,z+.017,.019,.019,smoke);
  }
  box(-.553,1.806,.963,.493,.028,.51,silver);
  for(let i=0;i<6;i++)box(-.725+.069*i,1.276,1.163,.036,.034,.012,shade);
}

function display(k){
  const {box}=k;
  // A shallow tray rests just behind the edge of the serving ledge.
  box(.577,1.247,1.193,.472,.026,.413,0x925d3e);
  for(const d of [-1,1]){
    box(.577+d*.23,1.283,1.193,.019,.07,.409,0xd7a26b);
    box(.577,1.284,1.193+d*.199,.448,.071,.014,0xc08c57);
  }
  // Slip paper, a narrow shelf and a row of canisters behind the till.
  box(0,2.012,.801,1.619,.031,.267,0x875f3d);
  box(0,2.013,.94,1.624,.047,.022,0xbe9962);
  for(const d of [-1,1]){
    box(d*.766,1.94,.753,.043,.134,.172,steel);
    for(let i=0;i<4;i++){
      const x=d*(.254+i*.134);
      for(let j=0;j<3;j++)box(x,2.052+j*.043,.814,.123,.043,.194,
        [0xbfa46f,0xdac299,0xf1ddaa][j]);
      box(x,2.094,.914,.013,.131,.009,0x845424);
    }
  }
  for(let i=0;i<5;i++){
    const x=.394+i*.095;
    k.barrel(x,.789,[[1.718,.04,0x28544e],[1.746,.041,0xe4c88d],
      [1.852,.042,i%2?red:0x305941],[1.868,.046,steel],[1.885,.044]],9);
  }
  box(.576,1.694,.788,.484,.048,.214,0xb58559);
  box(.576,1.62,.706,.397,.099,.066,0x887057);
  // A card over the oven, right above the serving bowls.
  box(-.394,1.911,1.105,.242,.149,.028,0x794f34);
  k.front(-.394,1.911,1.121,.226,.136,clear,[452,12,50,43]);
  for(const x of [-.479,-.309])rod(k,[x,2.061,1.084],[x,1.963,1.131],.006,0x946641);
  box(-.394,2.054,1.002,.224,.022,.181,steel);
  for(let i=0;i<10;i++){
    const j=i%5;
    tuber(k,.407+j*.085,1.289,i<5?1.099:1.281,75+i*19%27,i);
  }
  for(let i=0;i<4;i++)tuber(k,.454+i*.081,1.343,1.202,73+i*8,i);
  tuber(k,.467,1.384,1.193,28,5);
  tuber(k,.659,1.387,1.235,-23,7);
  for(let i=0;i<3;i++)bowl(k,-.16,1.234+.025*i,1.228,i===2);
}

function server(k,teal){
  const skin=0xe7ad85,vest=teal?0x137678:0xb22323,white=0xfffbee;
  const fold=teal?0x19888b:0xc62c2d;
  const p=frame(k,[.097,0,.928]);
  rings(p,[[0,1.194,-.02,.151,.119],[0,1.343,-.008,.165,.115,vest],
    [0,1.466,.006,.196,.133,fold],[0,1.553,.002,.191,.111,vest],
    [0,1.605,0,.084,.074,vest],[0,1.604,0,.062,.067,white],
    [0,1.675,.029,.051,.05,skin]],12);
  for(const d of [-1,1]){
    // Reflect both the collar and its winding.
    const lapel=(a,b,c,col)=>d===1?p.face(a,b,c,null,col):p.face(c,b,a,null,col);
    const mid=[0,1.417,.145],side=[d*.085,1.571,.098],top=[0,1.598,.087];
    lapel(mid,side,top,white);
    const tip=[d*.043,1.502,.14],edge=[d*.111,1.576,.091];
    const neck=[d*.044,1.612,.076],tab=[d*.009,1.573,.106];
    lapel(tip,edge,tab,0xe6e6df);
    lapel(tab,edge,neck,white);
    rings(p,[[d*.203,1.263,.054,.052,.063],[d*.211,1.298,.049,.061,.073,0xd5d2c6],
      [d*.185,1.464,.003,.066,.076,white],[d*.165,1.535,0,.048,.065,white],
      [d*.159,1.567,0,.021,.022,0xe7e3d9]]);
  }
  p.box(.091,1.481,.124,.081,.043,.009,porcelain);
  p.box(.093,1.487,.13,.053,.007,.006,vest);
  for(const y of [1.363,1.307])p.box(0,y,.112,.014,.014,.009,0xf2c880);
  const neckStart=k.count;
  const head=frame(p,[0,1.725,.042],8,-.184);
  // The shared portrait normally uses a double-sided material.
  // Split the bent lashes and fringe for separate normals here.
  portrait({...head,face(a,b,c,d,col,uv,shade){
    head.face(a,b,c,null,col,uv,shade);
    if(d)head.face(a,c,d,null,col,uv,shade);
    else if(shade==null)head.face(c,b,a,null,col,uv);
  }},skin,0);
  // The side cap is folded to a crest, with pale piping on both edges.
  rings(head,[[0,.069,-.017,.116,.119],[0,.081,-.017,.117,.121,vest],
    [0,.091,-.017,.116,.119,white],[0,.15,-.025,.091,.111,vest],
    [0,.18,-.036,.051,.094,teal?0x449795:0xd43b30],[0,.198,-.046,.011,.08,vest],
    [0,.203,-.047,.003,.071,teal?0x9bd1b9:0xf48d6a]],12);
  const elbowStart=k.count;
  for(const d of [-1,1]){
    const arm=frame(p,[d*.21,1.299,.051],d*23,-1.28);
    rings(arm,[[0,-.032,0,.041,.039],[0,.036,0,.063,.065,white],
      [0,.114,0,.052,.05,0xe7e2cd],[0,.181,0,.042,.041,white],
      [0,.197,0,.047,.04,0xd0d1c0],[0,.214,0,.048,.041,white],
      [0,.214,0,.029,.03,skin],[0,.248,0,.031,.024,skin],
      [-d*.009,.285,0,.044,.026,skin],[-d*.022,.333,0,.033,.021,0xd69876],
      [-d*.03,.348,0,.017,.012,skin]]);
    rod(p,[d*.109,1.381,.296],[d*.087,1.426,.318],.012,skin);
  }
  bowl(k,.097,1.391,1.27,true);
  return [neckStart,elbowStart];
}

// At the counter the seller looks up and tips both forearms about
// the same elbow line. The bowl and fingers stay in the same frame.
// Copy only these vertices, once, when approached during winter.
function greeting(g,[neck,elbow]){
  const {position,normal}=g.attributes;
  const first=neck*3,rest=position.array.slice(first),light=normal.array.slice(first);
  function rotate(start,finish,cy,cz,pitch,yaw){
    const c=Math.cos(pitch),s=Math.sin(pitch),u=Math.cos(yaw),v=Math.sin(yaw);
    for(let i=start;i<finish;i+=3){
      const x=rest[i]-.097,y=rest[i+1]-cy,z=rest[i+2]-cz,d=z*c-y*s;
      const j=first+i;
      position.array[j]=.097+x*u-d*v;
      position.array[j+1]=cy+y*c+z*s;
      position.array[j+2]=cz+x*v+d*u;
      const a=light[i],b=light[i+1],f=light[i+2],h=f*c-b*s;
      normal.array[j]=Math.round(a*u-h*v);
      normal.array[j+1]=Math.round(b*c+f*s);
      normal.array[j+2]=Math.round(a*v+h*u);
    }
  }
  const arms=(elbow-neck)*3;
  return now=>{
    const t=now*.001,lift=.5-.5*Math.cos(t*1.34);
    rotate(0,arms,1.631,.949,lift*.252-.066,.126*Math.sin(t*.826));
    rotate(arms,rest.length,1.299,.979,lift*.142-.036,0);
    for(const buf of [position,normal]){
      buf.clearUpdateRanges();buf.addUpdateRange(first,rest.length);buf.needsUpdate=true;
    }
  };
}

// Local +z points out to the pavement. The collision follows the cabin,
// leaving space below the eaves and in front of the serving ledge.
export function createScenery({T,scene,collider,sites}) {
  const map=paint(T);
  const material=new T.MeshLambertMaterial({map,vertexColors:true});
  const meshes=[],hits=sites.map(p=>footprint(p,1.95,-1.23,1.26,2.8));
  const windows=[];
  for(const {x,z,y,lat,angle,dry} of sites) {
    const kit=workshop(T,256,[510,34,0,0]);
    // Pack the common shell between the two displays. Each season is
    // one continuous index range. The closed shop omits food and staff.
    counter(kit,dry);
    const first=kit.count;
    shell(kit,dry?0x28595e:0x08624b,dry);
    const last=kit.count;
    let open,joints;
    if(!dry){
      roast(kit);
      open=kit.count;
      display(kit);
      joints=server(kit,angle>180);
    }
    const g=kit.finish();
    if(!dry){
      const at=v=>g.index.array.findIndex(i=>i>=v);
      const winterStart=at(first),summerEnd=at(last),closed=at(open);
      g.setDrawRange(0,summerEnd);
      windows.push({g,x,y,z,lat,winterStart,summerEnd,closed,joints});
    }
    const mesh=new T.Mesh(g,material);
    mesh.name=dry?'KP streetside kiosk':'KP drinks kiosk';
    mesh.position.set(x,y,z);
    mesh.rotation.y=-angle*tau/360;
    mesh.receiveShadow=true;
    mesh.updateMatrix();
    mesh.matrixAutoUpdate=false;
    meshes.push(mesh);
    scene.add(mesh);
  }
  collider?.addExtra(hits);
  let season,day;
  function watch(read,hour,pos,now){
    if(!windows.length)return;
    const when=Date.now(),date=Math.floor((when+32400000)/86400000);
    if(read&&(read!==season||date!==day)){
      day=date;season=read;
      for(const booth of windows)booth.winter=read(when,booth.lat,booth.y).k==='bare';
    }
    hour??=globalThis.__game?.clockH?.()??12;
    for(const booth of windows){
      const {g,winter,winterStart,summerEnd,closed,x,z}=booth;
      const start=winter?winterStart:0;
      const end=winter?(hour>=8&&hour<18?g.index.count:closed):summerEnd;
      if(g.drawRange.start!==start||g.drawRange.count!==end-start)g.setDrawRange(start,end-start);
      if(winter&&end===g.index.count&&pos&&(pos.x-x)**2+(pos.z-z)**2<20**2){
        booth.greet??=greeting(g,booth.joints);
        booth.greet(now??performance.now());
      }
    }
  }
  return {watch,dispose(){
    if(!meshes.length)return;
    collider?.removeExtra(hits);
    for(const mesh of meshes){
      scene.remove(mesh);
      mesh.geometry.dispose();
    }
    meshes.length=windows.length=0;
    material.dispose();
    map.dispose();
  }};
}
