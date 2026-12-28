// A freestanding print on small casters outside the Hoeryong store.
// Original illustration. See docs/NORTH_PHOTOS.md#hoeryong-store.
import { workshop, footprint, plotHeight } from './north-display-kit.js';
import { rod } from './north-moorings.js';

const {PI,sin,cos}=Math;
const tau=2*PI;
const dark='#152531',light='#fff1c4',vermillion='#bf2a26';
const blue='#265170',gold='#edb73d',skin='#ecac73',warm='#ae5434';

// Draft the captions in a 26 unit square. Three numbers describe
// a circle. Keep the two lines legible without downloading a font.
const forms={
  위:[[9,7,5],[1,17,17,16],[9,17,9,25],[22,1,22,26]],
  대:[[11,3,2,3,2,22,12,22],[15,1,15,25],[15,12,23,12],[23,1,23,26]],
  한:[[5,2,11,2],[1,6,15,6],[8,12,3.4],[19,1,19,18],[19,9,25,9],[6,19,6,25,22,25]],
  당:[[13,2,2,2,2,14,14,14],[19,1,19,15],[19,7,25,7],[13,21,4.3]],
  의:[[9,8,6],[1,21,17,20],[22,1,22,26]],
  령:[[1,2,12,2,12,8,1,8,1,14,13,14],[16,5,22,5],[16,11,22,11],[22,1,22,15],[13,21,4.4]],
  도:[[21,3,5,3,5,14,21,14],[13,14,13,23],[1,23,25,23]],
  따:[[6,3,1,3,1,22,6,22],[14,3,9,3,9,22,15,22],[19,1,19,26],[19,12,25,12]],
  라:[[2,3,12,3,12,12,2,12,2,22,14,21],[19,1,19,26],[19,12,25,12]],
  최:[[6,2,12,2],[1,7,16,7],[9,8,7,13,2,16],[9,11,16,15],[9,16,9,22],[1,23,17,22],[22,1,22,26]],
  후:[[9,2,17,2],[4,6,22,6],[13,12,3.8],[1,19,25,19],[13,19,13,26]],
  승:[[13,1,11,6,4,10],[13,4,22,10],[1,14,25,14],[13,21,4.6]],
  리:[[2,3,13,3,13,12,2,12,2,23,15,22],[22,1,22,26]],
  를:[[5,2,21,2,21,6,5,6,5,10,21,10],[1,14,25,14],[4,18,22,18,22,21.5,4,21.5,4,25,22,25]],
  향:[[5,2,11,2],[1,6,15,6],[8,12,3.4],[19,1,19,15],[19,5,25,5],[19,11,25,11],[13,21,4.4]],
  하:[[5,2,12,2],[1,8,16,8],[9,17,5.6],[19,1,19,26],[19,12,25,12]],
  여:[[8,13,6],[15,8,22,8],[15,18,22,18],[22,1,22,26]],
  앞:[[8,8,5.8],[19,1,19,15],[19,8,25,8],[4,18,22,18],[8,18,8,25],[18,18,18,25],[4,25,22,25]],
  으:[[13,9,7],[1,23,25,23]],
  로:[[5,2,21,2,21,9,5,9,5,16,21,16],[13,16,13,24],[1,24,25,24]],
  '!':[[4,1,4,17],[4,23,1]],
};

function* paint(T){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const g=canvas.getContext('2d');
  let seed=6182013;
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  function rect(c,x,y,w,h){
    g.fillStyle=c;g.fillRect(x,y,w,h);
  }
  function outline(pts){
    g.beginPath();g.moveTo(pts[0],pts[1]);
    for(let j=2;j<pts.length;j+=2)g.lineTo(pts[j],pts[j+1]);
  }
  function form(c,...p){
    outline(p);g.fillStyle=c;g.closePath();g.fill();
  }
  function line(c,w,...p){
    outline(p);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  function oval(c,x,y,u,v){
    g.beginPath();g.ellipse(x,y,u,v,0,0,tau);g.fillStyle=c;g.fill();
  }
  function caption(title,x,y,w,h,fill,edge){
    g.save();
    g.lineJoin='round';g.lineCap='square';
    const advance=s=>s===' '?13:s==='!'?11:31;
    g.translate(x,y);
    g.scale(w/Array.from(title).reduce((a,b)=>a+advance(b),0),h/29);
    for(const c of title){
      for(const [weight,color] of [[4.92,edge],[3.08,fill]])for(const stroke of forms[c]||[]){
        if(stroke.length===3){
          g.beginPath();g.arc(...stroke,0,tau);
          g.lineWidth=weight;g.strokeStyle=color;g.stroke();
        }else line(color,weight,...stroke);
      }
      g.translate(advance(c),0);
    }
    g.restore();
  }
  rect(light,0,0,512,512);
  g.save();
  g.translate(8,6);g.beginPath();g.rect(0,0,391,500);g.clip();
  rect('#e5a03a',0,0,391,500);
  // Reserve a light fan of rays for the buildings on the skyline.
  for(let i=0;i<19;i++){
    const a=i*.147-2.816;
    form(i%3===1?'#f8cb6f':'#ffdc88',178,330,178+cos(a)*540,330+sin(a)*540,
      178+cos(a+.081)*540,330+sin(a+.081)*540);
  }
  for(let i=0;i<8;i++){
    const x=245+i*21,y=51+i*9+(i%3)*19;
    rect('#c76829',x,y,20,247);
    rect('#f1b259',x+2,y+3,14,247);
    for(let j=0;j<14;j++)rect('#bd682d',x+3,y+10+j*12,12,4);
  }
  line('#a35828',3,283,210,300,42,317,210);
  line('#a35828',2,285,154,310,132,289,116,307,98,294,86,304,72,296,60);
  line('#a35828',3,238,58,378,58,361,49,260,49,248,58);
  line('#a35828',2,356,56,356,127);
  // A folded red field behind the three figures.
  form('#821c1c',-10,189,16,95,80,68,139,29,215,16,247,26,220,168,126,179,76,215,-7,239);
  form(vermillion,-11,115,82,71,152,29,231,20,197,43,149,112,82,136,-11,187);
  form('#ec4b27',-4,145,27,109,78,94,140,45,226,21,138,55,75,110);
  form('#8c2222',162,76,225,23,207,87,177,117);
  // The three tools are stencilled in separate cuts.
  form(gold,74,103,82,95,147,155,138,163);
  form(gold,55,103,78,81,93,79,97,86,66,116);
  form(gold,92,160,84,151,143,105,151,113);
  form(gold,143,108,141,99,131,88,122,83,129,82,143,88,153,99,157,113,150,123);
  form(gold,100,83,107,57,115,80,111,94,111,170,102,170,102,94);
  line('#8b4224',1,101,96,111,96);
  yield;

  function draughtsman(){
    // The draughtsman looks up over the top of the plan.
    g.save();
    g.translate(143,203);g.scale(1.1,1.1);
    form(dark,-28,-20,-21,-36,-4,-43,13,-39,24,-25,25,-8,21,10,11,25,13,36,-16,39,-28,23,-33,0);
    form(warm,-20,-17,8,-30,20,-23,27,-9,23,-6,28,3,25,7,21,21,10,27,-6,18,-19,2);
    form(skin,-13,-17,11,-25,20,-20,23,-12,20,-9,27,1,24,3,24,9,20,18,10,23,-2,13,-6,4);
    form(light,-10,-17,12,-24,20,-19,22,-13,11,-15,-3,-10);
    form(light,0,-5,12,-9,12,-3,8,4,2,6);
    form(light,19,-10,27,1,20,1);
    form(warm,-8,9,7,5,17,9,11,19);
    form(light,12,14,21,12,19,18,13,20);
    line('#482735',2.6,-1,-9,7,-13,14,-13);
    line('#553433',2,4,-6,13,-9);
    oval(dark,10,-7,1.91,2.14);
    line('#843624',1.92,14,9,23,6);
    line(light,1.56,16,10,21,9);
    oval(warm,-15,3,4,7);
    line(skin,2,-16,0,-13,6);
    form(blue,-26,-18,-17,-34,9,-38,22,-27,2,-32,-19,-24);
    form(dark,-21,-2,-14,-15,18,-27,12,-34,-20,-25);
    line('#83a7a8',2,-20,-30,-9,-36,8,-37);
    g.restore();
  }
  // Farmer in the left margin. The head scarf ties behind the collar.
  form('#114859',-13,369,1,268,33,237,81,221,124,242,142,341,118,410,-10,410);
  form('#387e73',-4,289,7,262,40,245,64,256,33,282,21,326);
  form('#e3cb91',33,248,71,228,97,241,63,245,58,260);
  // Slightly turned, with a loose fold of cloth under one ear.
  form('#953c25',17,252,27,199,49,182,74,190,66,234,51,256);
  form('#f4de90',18,239,26,193,46,179,66,181,79,193,52,191,29,226);
  form(vermillion,24,215,33,191,58,181,69,185,44,190);
  form('#322430',32,222,33,196,52,184,74,192,81,208,77,230,69,244,51,234);
  form(warm,37,212,48,194,67,192,77,201,76,218,70,232,62,239,45,226);
  form('#f4b37c',43,202,61,192,73,197,75,215,70,228,63,235,52,229,49,216);
  form(light,43,201,62,193,73,198,72,201,63,198,49,208);
  form(light,50,218,59,210,60,216,57,219);
  form(light,64,204,69,216,63,217);
  form('#c66543',49,220,57,218,60,220,55,225);
  form('#422329',40,201,51,204,62,193,75,197,69,189,52,188);
  line('#43232a',2,49,208,54,204,60,205);
  line('#43232a',2,65,204,70,201,74,202);
  line('#2e2030',2,50,211,60,209);
  line('#2e2030',2,68,207,74,206);
  oval(dark,57,210,1.54,1.89);
  oval(dark,71,207,1.4,1.66);
  line('#ad3624',2.12,59,224,65,224,71,221);
  line(light,1.8,62,227,69,225);
  form('#d5c383',29,219,39,198,43,199,46,226,60,247,40,239);
  line('#5a8279',4,29,222,40,216,45,229,53,235);
  form('#80afa0',26,242,50,237,70,256,69,274);
  form(light,80,240,91,234,85,251,75,254);
  yield;

  // A mill worker and a draughtsman with a rolled site plan.
  form('#172e3c',201,413,209,291,245,252,294,243,320,256,370,294,407,327,401,423);
  form('#4e6748',241,307,268,248,294,265,334,273,388,337,349,371,274,374);
  form('#63865f',307,262,334,262,365,288,384,327,354,286,323,277);
  form('#314039',279,279,304,286,338,346,284,381,252,378);
  form('#253636',267,192,304,182,316,205,302,234,300,256,275,244,263,218);
  form('#93432e',270,202,307,194,316,216,325,224,319,228,314,243,304,249,281,233);
  form('#d58951',279,219,288,200,308,202,315,218,323,223,316,225,312,238,304,244,290,230);
  form('#f3c781',297,210,309,206,314,216,305,213);
  form('#f3c781',296,222,307,216,306,221,302,228);
  form(light,310,216,320,222,313,223);
  oval(warm,280,219,5,7);
  line(skin,2,278,215,282,224);
  form('#30232a',296,216,302,211,310,210,307,214);
  line('#34232b',2,301,218,310,215);
  oval(dark,307,216,1.38,1.71);
  line('#924529',1.3,299,220,304,221);
  form('#442c26',302,233,309,227,317,226,317,230,311,229);
  line('#f0cca1',1.8,308,235,315,232);
  form('#604234',292,233,307,242,314,239,308,246,301,246);
  form('#496854',265,216,271,205,278,208,274,222);
  form('#273c35',263,216,272,185,297,174,317,186,324,198,281,207);
  form('#89a177',269,202,276,184,297,177,313,186,291,186);
  form('#496c58',272,202,299,196,338,194,328,201,292,205);
  line('#efd394',3,274,197,305,193);
  form('#263839',310,200,339,194,332,200,306,206);
  line('#abcb9e',2,277,187,297,178,313,186);
  form(light,278,242,303,251,295,270);
  line('#cf9c4a',3,306,253,282,288);
  for(let j=0;j<3;j++)oval('#eacc81',285,297+16*j,2.1,2.4);
  // A high forearm, an open cuff and a roll silhouetted against the crane.
  form(dark,146,245,207,187,252,105,284,123,249,216,186,297);
  form('#5b8991',157,259,223,165,247,121,273,135,251,191,219,229,199,292);
  form('#bad6bb',158,233,203,188,242,123,249,134,228,184,196,222);
  form(light,240,132,251,106,280,119,273,143);
  form(warm,247,116,251,101,262,98,276,94,285,103,280,118,271,129);
  form('#f9d096',251,110,260,94,277,93,282,99,274,108,262,110);
  line('#805634',4,250,113,301,65);
  line(light,12,252,106,298,63);
  line('#bf875c',3,261,111,305,69);
  form(skin,266,94,272,90,282,102,276,116,271,119,277,103);
  line('#8d4023',2,266,99,273,108);
  line('#8d4023',2,259,105,267,113);
  yield;

  // Cut a bright lapel and rolled plan out of the dark foreground.
  form(dark,0,382,15,314,59,256,120,226,152,214,175,226,194,284,247,317,
    256,391,305,370,346,319,365,361,397,412,4,441);
  form(blue,26,325,49,280,121,236,137,258,99,289,98,344,56,349);
  form('#678b95',38,303,52,274,118,236,94,260,76,281);
  form('#97b7b3',37,292,65,261,118,236,72,268);
  form('#103655',99,277,126,283,151,309,164,336,83,360);
  draughtsman();
  form(light,107,237,150,248,165,240,181,268,172,333);
  form('#385568',97,244,107,241,170,326,131,305,132,286);
  form('#b02025',144,255,158,251,159,266,181,319,167,319,151,269);
  form('#244154',162,247,178,228,203,257,184,307);
  // Wheat on the right and the long diagonal across the bottom.
  for(let i=0;i<5;i++){
    const x=328+i*11,y=245-i*21;
    line('#c99338',3,277,374,x,y);
    for(let j=0;j<5;j++){
      const a=x-4*j,b=y+9*j;
      form('#f4cb67',a,b,a-5,b-10,a-6,b-1,a-3,b+4);
      form(gold,a,b,a+11,b-6,a+8,b+2,a-3,b+7);
    }
  }
  form('#253b36',387,327,370,361,352,363,315,333,330,306,372,325,366,308);
  form('#526e4e',375,310,381,327,365,348,325,326,331,310,367,327);
  form('#8aa077',333,313,370,327,368,333,331,320);
  form(light,322,304,338,311,326,334,311,324);
  form(warm,297,308,302,291,321,294,329,305,319,326,304,321);
  form(skin,295,308,302,291,322,295,324,302,317,318,303,315);
  line(light,3,301,296,306,292,321,296);
  line('#863c28',2.4,301,300,318,305);
  line('#863c28',2.2,298,306,314,312);
  form('#f3bf83',310,294,315,286,325,285,332,301,326,308,320,293);
  form('#a4c3b6',57,354,240,291,287,316,84,377);
  form(light,52,350,245,287,274,310,74,368);
  line('#c89057',4,59,359,220,307);
  oval('#d09b51',62,359,9,11);
  oval(warm,61,360,5,7);
  form('#385363',28,294,76,307,111,339,96,366,52,350,29,331);
  form('#5b8390',29,299,93,333,98,343,69,327,30,314);
  form(skin,95,355,106,336,128,332,139,339,132,359,113,368);
  line(warm,3,113,341,124,360);
  line(warm,3,119,338,131,356);
  line(warm,3,126,335,135,348);
  line(light,3,105,340,120,332);
  form('#a56435',237,306,254,299,264,319,247,333,227,325);
  form(skin,219,304,226,294,253,298,256,316,232,320);
  line(warm,3,228,302,250,304);
  line(warm,3,229,309,254,311);
  form(dark,0,384,144,378,332,363,391,388,391,466,0,466);
  yield;
  caption('위대한 당의 령도따라',19,393,361,36,vermillion,light);
  rect('#f4edda',0,438,391,72);
  caption('최후의 승리를 향하여 앞으로!',8,448,380,43,dark,'#fff4d9');
  // Speckle the print and run two worn varnish marks down the face.
  for(let i=0;i<3300;i++){
    rect(i%4?'#423d2421':'#faf1c654',noise()*391,noise()*500,1+noise()*1.5,1);
    if(i%750===749)yield;
  }
  rect('#ffeeb326',8,4,1,494);rect('#fff3d025',378,4,2,492);
  g.restore();
  // The rest of the sheet carries the worn steel and backing boards.
  rect('#cac5b7',406,0,102,253);
  for(let i=0;i<420;i++){
    const q=i%7?'#3f453d79':'#ede3c4';
    rect(q,406+98*noise(),5+246*noise(),.46+noise()*3,.91+noise());
  }
  rect('#eed4a0',406,258,102,248);
  for(let i=0;i<84;i++){
    const x=403+noise()*107;
    line(i%2?'#473b2833':'#fdf2c342',.62+noise(),x,260,x+.8,391,x-.61,504);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

const legs=[-1,1],painted=[416,6,76,236],backing=[411,267,91,224];
const oxide=0x8d3126,trim=0xb74c35,iron=0x5a4135,black=0x2b2925;

function caster(k,y,steer){
  const radius=.163;
  const l=cos(steer),r=sin(steer),cy=y+radius;
  const hub=(x,h,z)=>[x*l-z*r,cy+h,x*r+z*l];
  function band(section,n=22){
    for(let j=0;j<n;j++){
      const a=j*tau/n,b=(j+1)*tau/n;
      const pt=([q,z],t)=>hub(q*cos(t),q*sin(t),z);
      for(let i=0;i<section.length-1;i++){
        const p=section[i],q=section[i+1];
        k.face(pt(p,a),pt(p,b),pt(q,b),pt(q,a),p[2],null,.84);
      }
    }
  }
  band([[.132,-.029,black],[.151,-.029,0x4b453d],[radius,-.017,0x35332c],
    [radius,.017,0x514e40],[.151,.029,black],[.13,.029,0x82786a],
    [.12,.025,iron],[.115,.011,oxide],[.115,-.011,iron],[.12,-.025,0x847463],
    [.132,-.029,black]]);
  const centre=hub(0,0,0);
  rod(k,hub(0,0,-.077),hub(0,0,.077),.021,0x76604c);
  for(let j=0;j<7;j++){
    const a=tau*j/7;
    rod(k,centre,hub(.12*cos(a),.12*sin(a),0),.0076,oxide);
  }
  for(const side of legs){
    const a=hub(0,.168,.054*side);
    rod(k,hub(0,-.017,.054*side),a,.015,trim);
    rod(k,a,hub(.011,.208,0),.016,iron);
    rod(k,hub(0,0,.062*side),hub(0,0,.081*side),.013,0xbda887);
  }
  k.barrel(0,0,[[cy+.173,.047,iron],[cy+.202,.046,0x775948],
    [cy+.219,.029,0x674635],[.477,.029,iron],[.486,.065]],10);
}

function* carriage(k,grade){
  for(const u of legs)for(const v of legs){
    const x=u*1.571,z=v*.679;
    k.place(x,0,z,0);
    caster(k,grade(x,z),u*1.093+v*.441);
    yield;
  }
  k.place(0,0,0,0);
  for(const y of [.529,.841]){
    for(const s of legs){
      k.box(0,y,.676*s,3.532,.084,.082,oxide,painted);
      k.box(1.728*s,y,0,.072,.084,1.274,trim,painted);
    }
  }
  for(const s of legs){
    const z=.679*s;
    for(const u of legs){
      k.box(1.726*u,.684,z,.067,.243,.069,oxide);
      k.box(1.572*u,.474,z,.154,.036,.111,iron);
      for(const y of [.521,.84]){
        k.box(1.703*u,y,z+.047*s,.094,.073,.019,iron);
        k.box(1.701*u,y,z+.063*s,.028,.026,.021,0xbb8671);
      }
    }
    k.box(1.306*s,.842,0,.07,.086,1.304,0x9f4b36);
    k.box(1.294*s,.533,0,.073,.079,1.303,iron);
    k.box(1.302*s,.983,0,.086,.252,.071,iron);
    rod(k,[1.303*s,.879,-.596],[1.303*s,2.047,-.079],.024,oxide);
    k.box(0,.857,z+.039*s,3.328,.011,.01,0xcd7950);
  }
  for(let j=0;j<9;j++)k.box((j-4)*.391,.9,0,.381,.047,1.42,0x724638,backing);
}

function display(k){
  const width=2.803,height=3.581,bottom=1.081,y=bottom+height/2;
  const right=width/2,top=bottom+height;
  for(let i=0;i<9;i++){
    const x=(i-4)*width/9;
    k.box(x,y,0,width/9-.004,height,.047,i%2?0x95705b:0x926753,backing,.86);
  }
  k.front(0,y,.034,width,height,0xffffff,[8,6,391,500]);
  for(const s of legs){
    k.box((right+.023)*s,y,0,.055,height+.108,.138,black);
    k.box(0,y+s*(height/2+.024),.01,width,.064,.142,0x503a2e);
    k.box((right+.024)*s,y,.071,.024,height+.088,.009,0x8a6148);
    k.box(1.303*s,y,-.067,.061,height+.015,.081,0x794935,painted);
    for(let i=0;i<9;i++){
      const h=bottom+i*height/8;
      k.box((right+.019)*s,h,.078,.021,.019,.014,0xbaa58c);
      k.box(1.301*s,h,-.109,.027,.024,.013,0x857163);
    }
    for(let j=0;j<3;j++){
      k.box(.613*s,bottom+.336+j*1.423,-.064,1.338,.081,.066,0x764d38);
    }
    rod(k,[1.293*s,top-.35,-.123],[0,bottom+1.414,-.128],.023,0x8d6749);
  }
  k.box(0,top+.071,0,2.954,.028,.178,0x65564b);
}

export function createScenery({T,scene,collider,terrain,sites:[shop]}){
  const u=2.913,v=2.984,a=shop.angle*PI/180;
  const x=shop.x+u*cos(a)-v*sin(a),z=shop.z+u*sin(a)+v*cos(a);
  const angle=shop.angle+6.25,s=sin(angle*PI/180),c=cos(angle*PI/180);
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
  let stopped=false,job,row;
  const blocks=[];
  function* build(tile){
    const ground=plotHeight(tx,tz,tile);
    const y=ground(x,z);
    const grade=(a,b)=>ground(x+a*c-b*s,z+a*s+b*c)-y;
    const k=workshop(T,512,[502,511,0,0]);
    yield* carriage(k,grade);
    display(k);
    yield;
    const map=yield* paint(T);
    const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
    row=new T.Mesh(k.finish(),mat);
    row.position.set(x,y,z);
    row.rotation.y=-angle*PI/180;
    row.updateMatrix();row.matrixAutoUpdate=false;
    row.name='KP Hoeryong poster wagon';
    row.castShadow=row.receiveShadow=true;
    const site={x,y,z,angle};
    blocks.push(footprint(site,1.769,-.73,.73,1.001),footprint(site,1.46,-.18,.11,4.75));
    scene.add(row);
    collider?.addExtra(blocks);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(stopped)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline viewer */ }
  });
  return {ready,dispose(){
    if(stopped)return;
    stopped=true;
    job?.return();
    if(!row)return;
    scene.remove(row);
    collider?.removeExtra(blocks);
    globalThis.__koopRest?.discard?.(row.geometry);
    row.geometry.dispose();row.material.map.dispose();row.material.dispose();
    row=null;
  }};
}
