// The blue tractor sits on four measured patches of the hillside.
// See docs/NORTH_PHOTOS.md#taehongdan for field and harvest photographs.
import {rod} from './north-moorings.js';

const {cos,sin,PI,hypot}=Math,tau=2*PI;
const azure=0x368abd,sky=0x50b2d2,rim=0x277694,seal=0x222a2a,edge=0x303533;
const sheet=0xd0d3c4,grey=0x939389,mud=0x57483a,steel=0x575955;
const tyre=0x393737,block=0x49443e,dirty=0x6e5944,bolt=0xb6ad94;
const red=0xcd4121,darkRed=0x912f22,lip=0xee6a35,ochre=0xc4914d;
const white=0xf8f0cb,amber=0xffab21,smoke=0x637572;

// Each piece is rigid. Fit a plane between its axles. The hubs take
// up the residual height at each wheel so the tread meets the soil.
function chassis(frames,kit,ground,x,z,width,front,back){
  const g=(u,v)=>ground(x+u,z+v);
  const l=g(-width,front),r=g(width,front),p=g(-width,back),q=g(width,back);
  const dx=(r+q-l-p)/(4*width),dz=(p+q-l-r)/(2*(back-front));
  const y=(l+r)*.5-front*dz;
  const roll=1/hypot(1,dx),len=1/hypot(dx,1,dz);
  const a=roll,b=dx*roll,c=-dx*len,d=len,e=-dz*len;
  const f=b*e,h=-a*e,k=a*d-b*c;

  const first=kit.count;
  frames.push(g=>{
    const {position:m,normal:n}=g.attributes;
    for(let i=first;i<end;i++){
      const u=m.getX(i),v=m.getY(i),w=m.getZ(i);
      m.setXYZ(i,x+a*u+c*v+f*w,y+b*u+d*v+h*w,z+e*v+k*w);
      const l=n.getX(i),p=n.getY(i),q=n.getZ(i);
      n.setXYZ(i,a*l+c*p+f*q,b*l+d*p+h*q,e*p+k*q);
    }
  });
  let end;
  return {
    point:(u,v,w)=>[x+a*u+c*v+f*w,y+b*u+d*v+h*w,z+e*v+k*w],
    wheel:(u,w)=>g(u,w)-y-u*dx-w*dz,
    finish(){end=kit.count;},
  };
}

function wheel(kit,x,y,z,r,half,tractor=true){
  const side=Math.sign(x),n=r>.62?16:12;
  const pt=(u,radius,j)=>{
    const t=side*j*tau/n;
    return [x+side*u,y+radius*cos(t),z+radius*sin(t)];
  };
  // Discs, steel well, sidewall, crown and the closed inside.
  const lugs=tractor ? .946:.977;
  const skin=[
    [1.08,.164,grey],[.81,.234,steel],[.94,.444,grey],[1.04,.477,bolt],
    [1,.555,tyre],[.91,lugs-.115,block],[.72,lugs,tyre],
    [-.74,lugs,tyre],[-1,lugs-.152,block],[-.92,.39,tyre],
  ];
  for(let i=0;i<n;i++){
    const rows=skin.map(([u,v])=>[pt(u*half,v*r,i),pt(u*half,v*r,i+1)]);
    const last=rows.at(-1);
    kit.face(pt(1.08*half,0,0),...rows[0],null,steel);
    kit.face(pt(-.92*half,0,0),last[1],last[0],null,steel);
    for(let j=1;j<rows.length;j++){
      const [a,b]=rows[j-1],[c,d]=rows[j];
      kit.face(a,c,d,b,skin[j][2],null,.89);
    }
    if(!tractor)continue;
    // Alternating bars across the tyre leave an open channel down the middle.
    for(const s of [-1,1]){
      const t=i+(s<0 ? .24 : 0);
      const q=(u,v,w)=>pt(u*s*half,v*r,t+side*w);
      const row=v=>[q(.048,v,0),q(.886,v,-.38),q(.824,v,-.083),q(.079,v,.219)];
      const low=row(.852),top=row(1);
      const col=(i+3+(s<0?1:0))%n===0||i===n/2?dirty:block;
      const draw=(a,b,c,d,shade)=>s<0?kit.face(a,b,c,d,col,null,shade):kit.face(b,a,d,c,col,null,shade);
      draw(...top,.93);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        draw(low[j],low[k],top[k],top[j],.69);
      }
    }
  }
  if(r>.43){
    for(let i=0;i<6;i++){
      const [u,v,w]=pt(half*.959,.331*r,i*n/6);
      kit.box(u,v,w,.036,.041,.041,bolt);
    }
  }
}

// Local -Z is the nose, towards the road. Separate the black rubber
// seals from the painted bonnet so light can fall between the mirrors.
export function tractor(kit,ground,frames){
  const base=chassis(frames,kit,ground,0,0,.836,-1.425,1.01);
  const {box,face}=kit;
  for(const s of [-1,1]){
    wheel(kit,s*.836,.794+base.wheel(s*.836,1.01),1.01,.809,.231);
    wheel(kit,s*.804,.489+base.wheel(s*.804,-1.425),-1.425,.502,.173);
  }
  // Transmission, steering arms, steps and two blue mudguards.
  box(0,.72,.196,.716,.465,2.46,edge);
  box(0,.77,1.01,1.63,.247,.29,steel);
  box(0,.493,-1.425,1.598,.161,.187,steel);
  box(0,.977,-1.26,.69,.725,1.318,seal);
  box(0,1.457,-1.185,.817,.367,1.509,azure);
  box(0,1.641,-1.185,.821,.036,1.53,sky);
  for(const s of [-1,1]){
    const x=.841*s;
    box(.439*s,1.167,-.946,.194,.268,.492,edge);
    box(.425*s,1.394,-1.364,.042,.153,.857,rim);
    for(let i=0;i<8;i++)box(s*.452,1.39,-1.105-.072*i,.022,.134,.025,seal);
    rod(kit,[s*.424,.675,-.549],[s*.721,.55,-1.52],.024,steel);
    box(x,1.711,1.013,.535,.079,1.367,azure);
    box(s*1.092,1.699,1.013,.049,.137,1.376,sky);
    for(const d of [-1,1]){
      const a=[x-.263,1.736,1.011+.639*d],b=[x+.263,1.736,1.011+.639*d];
      const c=[x+.263,1.323,1.011+.906*d],e=[x-.263,1.323,1.011+.906*d];
      face(a,b,c,e,azure);face(b,a,e,c,rim);
      if(d===1)box(x,1.57,1.818,.245,.103,.074,red);
    }
    for(let j=0;j<3;j++){
      const y=.406+.269*j;
      box(s*(.827-.088*j),y,-.171,.348,.057,.416,j===2?rim:steel);
      box(s*.728,y+.107,-.357,.053,.249,.062,edge);
    }
    box(s*.662,1.67,.65,.105,1.175,1.646,azure);
    box(s*.714,1.811,.236,.031,.415,.596,rim);
    box(s*.747,1.913,.094,.043,.034,.185,seal);
  }
  // The windscreen sits back from the roof. Leave a strip of the
  // instrument cowl, wiper arm and rear window visible on each side.
  box(0,1.176,.669,1.248,.184,1.616,rim);
  box(0,1.563,.609,1.211,.691,1.438,azure);
  box(0,2.277,.644,1.352,1.089,1.552,0x3c555a);
  box(0,2.394,-.147,1.207,.763,.056,smoke);
  box(0,2.354,1.436,1.201,.853,.049,0x4c666c);
  box(0,1.956,-.14,1.276,.079,.094,seal);
  box(0,1.91,1.452,1.287,.094,.092,azure);
  for(const s of [-1,1]){
    for(const z of [-.14,1.434])box(s*.653,2.312,z,.083,1.089,.103,seal);
    box(s*.689,2.359,.932,.069,.97,.056,seal);
    box(s*.699,2.039,.649,.047,.052,1.502,seal);
    box(s*.696,2.504,.35,.055,.483,.859,0x51656a);
    rod(kit,[s*.708,2.683,-.147],[s*.987,2.563,-.293],.017,steel);
    box(s*.98,2.471,-.286,.182,.291,.073,edge);
    box(s*.98,2.471,-.243,.149,.247,.021,smoke);
    box(s*.612,2.813,-.334,.204,.117,.084,white);
    box(s*.625,2.781,1.619,.206,.104,.068,amber);
    box(s*.499,1.069,-1.829,.181,.179,.346,edge);
    box(s*.498,1.069,-2.01,.152,.133,.042,white);
  }
  rod(kit,[-.43,2.022,-.19],[.117,2.446,-.196],.013,seal);
  rod(kit,[-.033,2.213,-.198],[.264,2.686,-.203],.017,seal);
  box(0,2.831,.664,1.571,.113,1.876,seal);
  box(0,2.923,.664,1.623,.121,1.935,sheet);
  box(0,3.001,.625,1.26,.066,1.62,grey);
  // Counterweights, radiator mesh and exhaust pipe.
  box(0,1.261,-1.967,.795,.759,.112,edge);
  for(let j=0;j<10;j++)box(0,.989+j*.066,-2.036,.741,.016,.037,j%3?steel:grey);
  box(0,1.312,-2.071,.222,.058,.032,bolt);
  box(0,.744,-1.991,1.257,.159,.291,seal);
  for(let j=-3;j<=3;j++)box(.096*j,.586,-2.187,.087,.293,.278,steel);
  kit.barrel(.311,-.712,[[1.608,.049,steel],[1.919,.055,seal],[1.992,.081,edge],
    [2.464,.081,edge],[2.515,.043,seal],[2.865,.043,steel]],8);
  rod(kit,[.311,2.844,-.712],[.311,2.952,-.583],.044,edge);
  rod(kit,[.311,2.939,-.598],[.311,2.954,-.579],.039,seal);
  box(0,.499,1.567,.258,.127,.752,steel);
  base.finish();
}

// Trailed potato digger. The share at the front leads to an open
// chain of crossbars where soil can fall back through the belt.
export function digger(kit,ground,frames){
  const base=chassis(frames,kit,ground,0,3.741,.993,-.675,.44);
  const {face,box}=kit;
  for(const s of [-1,1]){
    wheel(kit,s*.993,.394+base.wheel(s*.993,.44),.44,.408,.158,false);
    rod(kit,[s*.103,.59,-1.934],[s*.726,.71,-.796],.063,darkRed);
    rod(kit,[s*.096,.577,-1.831],[s*.715,1.225,.242],.019,steel);
    box(s*.761,.548,0,.126,.151,1.954,darkRed);
    const rail=(x,t)=>[s*x,.181+t*.543,-1.091+t*2.109];
    const a=rail(.813,0),b=rail(.813,1),c=[.813*s,1.276,.813],d=[.813*s,1.12,-.376];
    face(a,b,c,d,red);face(d,c,b,a,darkRed);
    rod(kit,b,c,.037,darkRed);rod(kit,c,d,.042,lip);rod(kit,d,a,.042,red);
    for(const t of [.33,.58,.84]){
      const [x,y,z]=rail(.854,t);
      rod(kit,[x,y,z],[x,1.116+t*.122,z-.167],.023,lip);
    }
    rod(kit,rail(.653,0),rail(.653,1),.037,seal);
    box(s*.978,.943,.456,.417,.068,1.014,red);
    box(s*1.151,.947,.433,.038,.12,1.034,darkRed);
    box(s*.943,.918,.982,.113,.076,.033,amber);
  }
  box(0,.391,.44,2.056,.114,.147,steel);
  box(0,.553,-1.818,.291,.135,.473,red);
  rod(kit,[0,.725,-1.844],[0,.454,-.659],.061,ochre);
  box(0,.724,-.788,1.621,.247,.395,red);
  box(0,.862,-.784,1.681,.063,.43,lip);
  box(0,.897,.861,1.585,.338,.084,red);
  box(0,1.079,.854,1.614,.047,.138,lip);
  box(0,.934,.909,.972,.047,.011,white);
  for(let i=0;i<20;i++){
    const t=(i+.537)/20;
    box(0,.218+.546*t,-1.1+t*2.114,1.463,.038,.048,i%3===0?mud:steel);
  }
  for(let j=-6;j<=6;j++){
    const x=j*.108;
    face([x-.046,.204,-1],[x+.046,.204,-1],[x,.094,-1.336],null,grey);
    rod(kit,[x,.762,1.004],[x,.582,1.284],.011,steel);
  }
  base.finish();
  return base.point;
}

// Short forward-control lorry seen alongside the harvesting crews.
// Its open body has pressed sides, drop latches and a removable tailgate.
export function lorry(kit,ground,frames,heap){
  const base=chassis(frames,kit,ground,-4.32,2.593,.917,-1.756,1.771);
  const {face,box}=kit;
  for(const s of [-1,1]){
    for(const z of [-1.756,1.771]){
      const x=s*.917;
      wheel(kit,x,.473+base.wheel(x,z),z,.483,.171,false);
      box(s*.916,1.008,z,.449,.073,1.131,edge);
      box(s*.916,.757,z+.563,.378,.561,.053,tyre);
    }
    box(s*.432,.828,.082,.143,.228,5.798,edge);
    box(s*.866,.781,.331,.386,.503,.912,s<0?grey:edge);
    box(s*.866,.639,-.602,.44,.089,.719,steel);
    for(const t of [-1,1])box(s*.905+t*.133,.788,.327,.058,.539,.926,steel);
  }
  box(0,.47,1.771,1.81,.211,.209,edge);
  box(0,.47,-1.756,1.81,.165,.179,edge);
  // Two-piece windscreen and quarter lights.
  box(0,1.34,-1.995,2.146,.526,1.556,azure);
  box(0,1.001,-2.518,2.154,.369,.527,rim);
  box(0,.715,-2.663,2.212,.266,.262,azure);
  box(0,1.112,-2.803,1.281,.357,.081,seal);
  for(let i=-2;i<=2;i++)box(0,1.12+i*.069,-2.851,1.232,.018,.022,steel);
  box(0,.743,-2.802,.574,.154,.026,white);
  box(0,1.365,-2.79,2.175,.043,.074,sky);
  box(0,1.616,-1.986,2.173,.064,1.553,rim);
  box(0,2.117,-1.958,2.079,.972,1.403,0x394c50);
  box(0,2.536,-1.962,2.199,.092,1.591,sky);
  box(0,2.592,-1.96,2.053,.071,1.487,azure);
  box(0,2.036,-2.715,.058,.898,.04,seal);
  for(const s of [-1,1]){
    const x=s*.53,corner=s*1.047;
    box(x,2.041,-2.672,.959,.791,.049,0x52656b);
    box(s*.881,1.029,-2.796,.304,.223,.084,steel);
    box(s*.881,1.049,-2.845,.248,.146,.044,white);
    box(s*.893,1.247,-2.808,.207,.092,.051,amber);
    rod(kit,[x-.276,1.659,-2.747],[x+.179,1.86,-2.738],.011,edge);
    rod(kit,[x-.038,1.752,-2.754],[x+.397,1.967,-2.754],.016,seal);
    box(corner,2.091,-2.645,.087,.972,.111,azure);
    box(corner,2.091,-1.257,.087,.972,.233,azure);
    box(corner,2.067,-2.327,.045,.879,.038,seal);
    box(s*1.082,1.433,-1.508,.037,.068,.188,seal);
    box(s*1.136,1.15,-2.188,.034,.089,.101,amber);
    rod(kit,[corner,2.376,-2.668],[s*1.29,2.376,-2.814],.017,edge);
    box(s*1.277,2.224,-2.811,.159,.369,.078,edge);
    box(corner,1.581,1.051,.074,.794,4.195,azure);
    for(let j=0;j<5;j++)box(s*1.102,1.584,-.996+j*1.022,.062,.834,.071,rim);
    for(const y of [1.304,1.545,1.765])box(s*1.08,y,1.048,.041,.058,4.16,rim);
    box(corner,2.017,1.066,.122,.078,4.194,sky);
    box(s*.788,1.033,3.129,.335,.155,.077,edge);
    box(s*.788,1.044,3.172,.255,.108,.027,red);
    box(s*.567,1.211,3.161,.242,.093,.124,grey);
  }
  box(0,1.14,1.056,2.206,.118,4.214,steel);
  box(0,1.918,-1.028,2.178,1.488,.086,rim);
  box(0,1.587,3.12,2.126,.811,.084,azure);
  for(let j=-2;j<=2;j++)box(j*.478,1.6,3.163,.059,.739,.071,rim);
  // An uneven crown and a shallow trough along each edge of the load.
  const profile=[[-.992,1.818],[-.724,1.986],[-.279,2.157],[.125,2.214],[.591,2.061],[.992,1.86]];
  const row=(i,j)=>{
    const [x,y]=profile[i];
    return [x,y+.092*sin(i+j*4)-.194*(j===0||j===5),-.977+j*.801];
  };
  // Wrap the tray once, with continuous texels even on its slopes.
  const [u,v,w,h]=heap;
  const cut=i=>w*i/5,across=i=>h*(profile[i][0]-profile[0][0])/1.984;
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const art=[u+cut(j),v+h-across(i+1),w/5,across(i+1)-across(i)];
    face(row(i,j),row(i,j+1),row(i+1,j+1),row(i+1,j),0xfff1ce,art);
  }
  base.finish();
  // Keep the same diagonal and ground tilt for the loose crop.
  return Array.from({length:6},(_,i)=>Array.from({length:6},(_,j)=>base.point(...row(i,j))));
}
