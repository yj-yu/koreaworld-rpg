// Roadside poster cases in Hwasong and Rajin. The landscape prints are
// original illustrations. No photographed lettering or artwork is embedded.
import { workshop, footprint } from './north-display-kit.js';

const {PI,cos,sin}=Math;
const chalk='#fff7db',wine='#b82535',sea='#145983',ink='#162f4d';
const stone=[6,399,135,104],metal=[156,399,113,103],plain=[476,446,0,0];
const prints=i=>[8+(i%2)*256,8+Math.floor(i/2)*192,240,176];

// Short hand-lettered place and subject captions. A stroke of length
// three denotes a circle. Keep the same lettering without a Korean font.
const strokes={
  화:[[5,2,12,2],[1,7,16,7],[8.5,14,4],[8.5,18,8.5,24],[1,25,17,23],[21,1,21,27],[21,12,27,12]],
  성:[[9,2,8,8,2,15],[8,7,15,14],[15,8,22,8],[23,1,23,15],[15,22,5]],
  거:[[2,4,13,4,13,13,10,19,3,24],[13,13,23,13],[23,1,23,27]],
  리:[[2,3,14,3,14,12,2,12,2,23,16,22],[23,1,23,27]],
  평:[[2,3,15,3],[5,4,5,15],[12,4,12,15],[2,15,15,15],[17,6,23,6],[17,12,23,12],[23,1,23,16],[15,22,5]],
  양:[[8,8,6],[21,1,21,16],[21,5,27,5],[21,11,27,11],[15,22,5]],
  전:[[1,3,15,3],[9,4,8,9,2,16],[8,8,15,15],[15,8,23,8],[23,1,23,19],[7,19,7,26,24,26]],
  차:[[5,2,12,2],[1,8,16,8],[10,9,9,16,2,24],[9,15,16,23],[21,1,21,27],[21,13,27,13]],
  라:[[2,3,13,3,13,12,2,12,2,23,15,22],[20,1,20,27],[20,12,26,12]],
  선:[[9,2,8,9,2,16],[8,8,15,15],[15,8,23,8],[23,1,23,19],[7,19,7,26,24,26]],
  진:[[1,3,15,3],[9,4,8,9,2,16],[8,8,15,15],[23,1,23,19],[7,19,7,26,24,26]],
  항:[[5,1,12,1],[1,6,16,6],[8,12,3.6],[21,1,21,16],[21,8,27,8],[15,22,5]],
  비:[[3,3,3,23,14,23,14,3],[4,12,14,12],[23,1,23,27]],
  파:[[1,4,15,4],[4,4,4,23],[12,4,12,23],[1,23,15,23],[20,1,20,27],[20,13,26,13]],
  도:[[23,3,5,3,5,15,23,15],[14,16,14,24],[1,25,26,25]],
  목:[[5,2,22,2,22,11,5,11,5,2],[14,12,14,16],[1,17,26,17],[5,22,22,22,22,27]],
  란:[[2,2,13,2,13,8,2,8,2,15,15,15],[20,1,20,19],[21,9,26,9],[7,19,7,26,23,26]],
};

function* paint(T,coast,closed){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const g=canvas.getContext('2d');
  let state=117;
  const random=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296;
  function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function path(pts){
    g.beginPath();
    g.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
  }
  function form(c,...pts){path(pts);g.closePath();g.fillStyle=c;g.fill();}
  function line(c,w,...pts){path(pts);g.strokeStyle=c;g.lineWidth=w;g.stroke();}
  function oval(c,x,y,w,r=w,a=0){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,r,a,0,2*PI);g.fill();
  }
  function caption(word,x,y,k,color){
    g.save();
    g.translate(x,y);g.scale(k,k);g.lineCap='square';g.lineJoin='round';
    for(const ch of word){
      for(const p of strokes[ch]){
        if(p.length===3){
          g.beginPath();g.arc(...p,0,2*PI);g.lineWidth=3.25;g.strokeStyle=color;g.stroke();
        }else line(color,3.3,...p);
      }
      g.translate(32,0);
    }
    g.restore();
  }
  function sun(x,y,r,c){
    for(let j=0;j<21;j++){
      const a=j*2*PI/21+.063;
      form(c,x,y,x+283*cos(a),y+283*sin(a),x+283*cos(a+.094),y+283*sin(a+.094));
    }
    oval(chalk,x,y,r);
  }
  function cloud(x,y,w){
    oval(chalk,x,y,w,2.47);
    oval(chalk,x+w*.19,y-3,w*.41,5);
    oval(chalk,x+w*.43,y-5,w*.24,7);
  }
  function gull(x,y,w){
    form(chalk,x-w,y-w*.4,x-w*.38,y-w*.36,x,y,x+w*.52,y-w*.58,x+w,y-w*.51,x+w*.52,y-w*.27,x,y+w*.29,x-w*.48,y-w*.19);
  }
  function water(y,c){
    rect(c,0,y,240,176-y);
    for(let j=0;j<41;j++){
      const a=240*random(),v=y+1+random()*(175-y),r=4+random()*23;
      form(j%3?'#8fdabc':chalk,a-r,v,a+r,v-1,a+1,v+1.63);
    }
  }
  function skyline(y,c){
    for(let x=-1;x<240;){
      const h=7+random()*32,w=4+random()*13;
      rect(c,x,y-h,w,h);
      if(h>26)rect(c,x+2,y-h-3,w*.55,4);
      for(let j=4;j<h;j+=5)rect('#d1e6cc',x+1.6,y-j,w*.61,1);
      x+=w+1;
    }
  }

  function avenue(){
    rect('#83c4d9',0,0,240,176);
    sun(61,92,32,'#a7dace');
    cloud(39,61,34);cloud(211,25,27);
    skyline(147,'#417e9f');
    // Two staggered blue-glass crowns with the red arches of Hwasong.
    for(const [x,y,w] of [[98,60,44],[157,23,61]]){
      form(ink,x,y+9,x+w*.72,y,x+w,y+8,x+w+4,154,x-5,154);
      form(chalk,x+1,y+12,x+w*.72,y+3,x+w*.73,152,x-3,152);
      for(let i=0;i<14;i++){
        const a=y+15+(139-y)*i/14;
        form('#26779c',x+4,a,x+w*.68,a-7,x+w*.68,a-3,x+4,a+4);
        form('#729baa',x+w*.76,a-7,x+w-2,a,x+w-2,a+3,x+w*.76,a-4);
      }
      for(let i=0;i<4;i++){
        const d=x+7+i*w*.165;
        line(chalk,1.8,d,y+10,d-1,151);
      }
      form('#1e608d',x+2,y+11,x+6,y-5,x+w*.52,y-14,x+w-5,y-4,x+w-1,y+8,x+w*.68,y+2);
      for(let i=0;i<3;i++){
        const u=x+4+w*.24*i;
        line(wine,3.5,u,y+9,u+2,y-2,u+w*.1,y-10,u+w*.2,y-12,u+w*.29,y-10,u+w*.34,y-5,u+w*.4,y+4);
      }
      line(chalk,2.4,x,y+11,x+w*.72,y+3,x+w,y+9);
    }
    form(ink,0,142,240,124,240,176,0,176);
    form(chalk,41,176,90,143,104,143,196,176);
    form('#db6045',60,176,94,144,96,144,153,176);
    for(let x=-7;x<258;x+=16){
      if(x>51&&x<129)continue;
      const y=143-x*.054;
      line(ink,2.4,x,y+10,x,y-12);
      oval('#237462',x,y-10,9,14);
      oval('#90b844',x-2,y-14,7,11);
    }
    caption('화성거리',11,14,.96,chalk);
    caption('화성거리',10,12,.96,wine);
  }
  function river(){
    rect('#fa9c63',0,0,240,176);
    sun(129,79,51,'#fcb56a');
    cloud(31,35,33);cloud(203,26,40);
    skyline(124,'#425e7b');
    // Stone obelisk, tiers of the podium, and a three-colour flame.
    form(ink,153,114,159,35,174,35,182,114);
    form(chalk,154,114,159,35,168,37,168,115);
    form('#937583',168,37,174,35,182,114,168,115);
    for(let y=43;y<112;y+=7)line('#dbb5a3',.83,159-(y-43)*.064,y,168,y+1);
    rect(ink,156,31,21,5);rect(chalk,155,31,13,5);
    form(wine,158,31,155,23,163,14,164,3,170,13,170,21,175,15,177,24,172,31);
    form('#fbd25c',161,30,160,24,165,18,165,23,169,20,167,29);
    for(let j=0;j<3;j++)rect(ink,144-8*j,108+6*j,45+16*j,7);
    water(124,sea);
    for(let j=0;j<7;j++)rect(chalk,165-j*2,126+6*j,6+j*3,1.66);
    fishingBoat(45,150,.49);
    form('#113853',0,166,28,161,74,177,0,177);
    caption('평양',11,55,1.7,wine);
  }
  function tram(){
    rect('#9bd9d4',0,0,240,176);
    cloud(173,25,48);cloud(28,50,43);
    skyline(109,'#6093a3');
    rect('#6c848d',0,109,240,67);
    form('#cfb082',0,176,213,108,240,108,240,126,135,176);
    for(const x of [63,138])line(ink,3,x,176,233,111);
    line(ink,1.6,4,70,210,-1);line(ink,1.2,35,72,239,5);
    line(ink,3,128,63,102,49,121,26,145,38,128,63);
    line(ink,3,112,28,134,22);
    // The red tram seen from a low three-quarter angle.
    form(ink,60,131,71,64,79,56,164,60,227,106,226,127,113,171,55,159);
    for(const [x,y,r] of [[132,157,9],[152,150,8],[198,132,6],[210,129,5]]){
      oval(ink,x,y,r*.74,r);
      oval('#627886',x,y+1,r*.34,r*.5);
    }
    form(wine,52,70,72,60,158,63,226,107,224,123,116,162,54,154);
    form(chalk,55,71,72,60,157,63,226,107,225,117,114,128,58,127);
    form(ink,64,76,114,71,113,119,70,119);
    form('#4785a0',69,80,110,76,109,112,74,115);
    for(let i=0;i<7;i++){
      const t=i/7,u=(i+.79)/7;
      form(ink,121+101*t,72+35*t,121+101*u,72+35*u,121+101*u,117-4*u,121+101*t,117-4*t);
    }
    line(chalk,3,92,77,94,118);
    form('#7d2634',115,128,225,117,225,123,115,162);
    line(ink,4,62,149,117,154,223,123);
    oval(chalk,78,136,6);oval(chalk,107,137,6);
    form(wine,0,0,107,0,21,85,0,86);
    caption('전차',8,9,.96,chalk);
  }

  function fishingBoat(x,y,k){
    g.save();
    g.translate(x,y);g.scale(k,k);
    line(ink,3,0,-19,0,-61);
    line(ink,1.25,-36,-14,0,-59,41,-11);
    form(ink,-58,-17,1,-11,66,-16,46,0,-39,0);
    form(wine,-48,-8,58,-9,49,-2,-43,-3);
    form(chalk,-25,-14,-23,-28,16,-28,26,-12);
    rect(ink,-27,-30,46,4);
    for(let a=-18;a<16;a+=10)rect(ink,a,-24,8,6);
    form(wine,0,-62,23,-58,0,-53);
    form(chalk,-65,2,52,2,73,-2,61,4,-13,7);
    g.restore();
  }
  function harbour(){
    rect('#f9a959',0,0,240,176);
    sun(153,70,48,'#ffc778');
    cloud(31,69,23);cloud(139,34,52);
    form('#975c56',0,88,21,79,56,91,74,84,89,95,121,89,181,103,230,88,240,86,240,132,0,132);
    skyline(124,'#39556d');
    water(124,sea);
    for(const [x,y,s] of [[85,100,.6],[145,90,.9],[207,85,1.22]]){
      g.save();
      g.translate(x,y);g.scale(s,s);
      line(ink,6,-12,40,-3,-10,4,-10,14,40);
      line(ink,3,0,-17,-44,-42,-73,-37,2,-8,21,-11);
      line(ink,5,-42,-26,19,-7);
      line(ink,2,0,-6,0,-49,19,-9,-7,-13);
      line(ink,1,-69,-35,-69,-5,-73,-4,-72,-34);
      rect(wine,-84,-6,28,11);
      rect(ink,-10,-18,19,12);rect(chalk,-9,-17,7,6);
      g.restore();
    }
    rect(ink,0,120,240,7);
    fishingBoat(59,150,.78);
    gull(117,54,11);gull(93,71,8);
    caption('라진항',11,14,1.14,wine);
  }
  function headland(){
    rect('#83cacc',0,0,240,176);
    sun(154,79,38,'#9ddcca');
    cloud(48,46,42);cloud(205,63,48);
    form(sea,0,94,74,78,123,98,167,110,205,89,240,87,240,123,0,123);
    water(113,'#2789a2');
    form(ink,0,34,35,60,52,95,75,105,127,126,27,134,0,134);
    form('#237665',0,31,34,52,52,93,73,101,97,114,29,102,0,53);
    form('#b6c756',0,36,29,50,45,82,26,60,0,53);
    fishingBoat(149,148,1.15);
    gull(68,29,17);gull(116,56,12);gull(207,83,15);
    caption('라선',145,12,1.32,wine);
  }
  function island(){
    rect('#437eaa',0,0,240,176);
    oval('#ff925b',109,97,58);
    cloud(49,67,41);cloud(182,46,29);
    water(119,'#15587c');
    form('#216760',0,96,31,90,64,111,78,117,165,82,211,101,240,93,240,119,0,119);
    form(ink,28,129,45,111,85,110,105,98,146,94,163,84,194,86,226,121,182,128,106,132);
    form('#d0744d',34,124,47,113,65,112,43,120,82,120,63,126);
    for(const [x,y,w] of [[102,110,19],[152,101,24],[198,101,17],[177,100,31]]){
      line(ink,4,x,y,x-5,y-w*.43,x+1,y-w);
      line(ink,2,x-3,y-w*.54,x+w*.44,y-w*.74);
      for(const [u,v,r] of [[.4,.8,.57],[-.39,.69,.53],[0,1,.65]]){
        oval(ink,x+w*u,y-w*v,w*r,w*.23);
        oval('#32765e',x+w*u,y-w*v-w*.08,w*r*.9,w*.17);
      }
    }
    for(let j=0;j<7;j++)rect('#ffad63',110-j*3,136+5*j,19+random()*19,1.7);
    gull(34,83,13);gull(62,68,9);gull(213,32,21);
    caption('비파도',11,11,1.11,chalk);
  }
  function bloom(){
    rect('#127777',0,0,240,176);
    sun(139,103,0,'#268983');
    for(const [x,y,t] of [[67,119,1.04],[131,141,-.38],[175,116,-1.5],[207,67,-.72],[74,66,.38],[224,133,1.34]]){
      oval(ink,x,y,16,44,t);
      oval('#84ae45',x+3,y-3,13,42,t);
      line('#e6d275',1.3,x+29*sin(t),y-29*cos(t),x-39*sin(t),y+39*cos(t));
    }
    line(ink,8,17,176,62,151,152,87,205,9);
    line(ink,4,88,144,150,110,211,87);
    for(const [x,y,r] of [[144,67,57],[70,115,35],[199,118,25]]){
      for(let j=0;j<9;j++){
        const t=j*2*PI/9,h=r*(j%2?.79:.95);
        const p=x+cos(t)*h*.5,q=y+sin(t)*h*.5;
        oval('#ffb59a',p,q,h*.54,r*.27,t);
        oval(chalk,p+2,q-2,h*.51,r*.26,t);
      }
      oval(wine,x,y,r*.21);
      for(let j=0;j<13;j++){
        const a=j*2*PI/13;
        oval('#ffbd37',x+r*.17*cos(a),y+r*.17*sin(a),r*.049);
      }
      oval('#ffdc50',x,y,r*.086);
    }
    caption('목란',9,12,1.11,chalk);
  }
  rect('#fff',0,0,512,512);
  const art=coast?[harbour,headland,island,bloom]:[avenue,river,tram,bloom];
  for(const [i,draw] of art.entries()){
    const [x,y,w,h]=prints(i);
    // Paint the gasket and paper margins into the same surface. This
    // avoids fighting between close, parallel sheets at the end of the street.
    rect(ink,x-6,y-6,w+12,h+12);
    rect(chalk,x-2,y-2,w+4,h+4);
    g.save();
    g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
    draw();
    form('#ffffff17',101,0,186,0,64,176,-21,176);
    form('#ffffff0f',193,0,205,0,83,176,71,176);
    for(let j=0;j<215;j++)rect(j%2?'#fff2':'#162f4d21',random()*w,random()*h,1.1,.82);
    rect('#27324245',0,0,w,7);
    g.restore();
    yield;
    if(closed())return;
  }
  rect('#e9e8df',0,392,144,120);
  for(let i=0;i<1100;i++)rect(i%4?'#61544d33':'#fff',144*random(),392+120*random(),1+random(),1.4);
  for(let i=0;i<125;i++){
    const l=Math.round(217+28*cos(i*.087)+9*random());
    rect('rgb('+l+','+l+','+l+')',151+i,392,1,120);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}


// The highway case stands clear of the pedestal under a shallow rain
// hood. In the coastal row the frame sits between courses of facing stone.
function display({box,front,face},art,coast){
  const ivory=0xf2f0e9,grey=0xb9b9b4,granite=0x838886,slate=0x4c5254;
  const nickel=0xe2e5e5,white=0xffffff,trim=coast?0x82999c:0xb8bfc0;
  const y=coast?1.408:1.715,w=coast?2.29:2.55,h=w*176/240;
  const top=y+h/2,base=y-h/2;
  box(0,.016,0,3.31,.414,.72,granite,stone,.56);
  box(0,.235,0,3.18,.052,.59,slate);
  box(0,.30,0,3.28,.09,.64,grey,stone);
  for(let j=0;j<6;j++){
    const v=0x999994+(j%3)*0x090908;
    front(-1.375+.55*j,.117,.365,.54,.183,v,stone,.62);
  }
  if(coast){
    box(0,1.369,0,3.15,2.056,.4,granite,stone);
    for(const d of [-1,1]){
      for(let j=0;j<5;j++){
        const l=1.4+.007*(j%2);
        box(l*d,.545+j*.409,0,.326,.401,.482,j%2?0xdfdfde:ivory,stone);
      }
      box(1.254*d,1.373,.229,.058,2.055,.068,grey,stone);
    }
    box(0,2.437,0,3.26,.104,.53,ivory,stone);
    box(0,.415,.211,2.45,.13,.048,grey,stone);
    box(0,2.324,.209,2.45,.136,.042,grey,stone,.55);
  }else{
    for(const d of [-1,1]){
      box(.986*d,.53,0,.375,.39,.4,grey,stone,.64);
      box(.986*d,.402,0,.447,.126,.461,ivory,stone);
      box(.986*d,.683,0,.5,.086,.488,slate);
    }
    box(0,1.702,0,3.018,2.157,.366,grey,stone);
    box(0,1.696,0,2.937,2.116,.409,ivory,stone);
    // A folded edge and slanting sides around the rain hood.
    box(0,2.801,0,2.838,.116,.327,granite,stone,.59);
    box(0,2.891,.032,2.98,.078,.841,ivory,metal,.59);
    box(0,2.943,.032,3.355,.037,.85,trim,metal,.75);
    for(const d of [-1,1]){
      const a=1.49*d,b=1.674*d,r=-.3885,f=.4525;
      const lf=[a,2.852,f],lr=[a,2.852,r],uf=[b,2.93,f],ur=[b,2.93,r];
      const A=[a,2.93,f],B=[a,2.93,r];
      if(d>0){
        face(lf,uf,A,null,ivory);face(lr,B,ur,null,ivory);
        face(lr,ur,uf,lf,trim,metal);
      }else{
        face(lf,A,uf,null,ivory);face(lr,ur,B,null,ivory);
        face(lf,uf,ur,lr,trim,metal);
      }
    }
  }
  // Recessed rear panels, cover strips, and the mount for the picture.
  const back=coast?-.211:-.216;
  box(0,y,back,w+.11,h+.14,.029,granite,stone);
  for(let j=-1;j<=1;j++)box(j*w/3,y,back-.019,w/3-.017,h,.022,grey,stone,.74);
  box(0,y,.221,w+.158,h+.16,.051,slate);
  box(0,y,.253,w+.13,h+.134,.042,ivory,metal,.86);
  const [u,v,pw,ph]=prints(art%4);
  front(0,y,.291,w+.066,h+.066,white,[u-3,v-3,pw+6,ph+6],.94);
  for(const d of [-1,1]){
    const x=d*(w*.5+.055);
    box(x,y,.293,.047,h+.145,.065,trim,metal,.79);
    front(x-.007,y,.327,.013,h+.134,nickel);
    for(const v of [base+.06,top-.06]){
      box(x,v,.334,.029,.029,.017,slate);
      front(x,v,.344,.016,.016,nickel);
    }
    box(0,y+d*(h/2+.056),.291,w+.063,.045,.064,nickel,metal,.62);
  }
  box(0,base-.091,.282,w+.167,.032,.16,trim,metal,.58);
}

// Yield after each case and print. A teleport during that work must not
// leave a stale mesh or collider behind at the previous position.
export function createScenery({T,scene,collider,sites}){
  const {x,z,art}=sites[0],coast=art>=4;
  let closed=false,row,hits;
  function* build(){
    const kit=workshop(T,512,plain);
    for(const p of sites){
      if(closed)return;
      kit.place(p.x-x,p.y,p.z-z,p.angle);
      display(kit,p.art,coast);
      yield;
    }
    if(closed)return;
    const map=yield* paint(T,coast,()=>closed);
    if(closed)return;
    const material=new T.MeshLambertMaterial({map,vertexColors:true});
    row=new T.Mesh(kit.finish(),material);
    row.name='KP street posters';
    row.position.set(x,0,z);
    row.receiveShadow=true;
    row.updateMatrix();
    row.matrixAutoUpdate=false;
    hits=sites.map(p=>footprint(p,1.655,-.36,.36,coast?2.49:2.96));
    scene.add(row);
    collider?.addExtra(hits);
  }
  const job=build();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* source-only clients */ }
  return {ready,dispose(){
    if(closed)return;
    closed=true;
    if(!row)return;
    collider?.removeExtra(hits);
    scene.remove(row);
    row.geometry.dispose();
    row.material.map.dispose();
    row.material.dispose();
  }};
}
