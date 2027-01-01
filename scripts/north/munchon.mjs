// Street corner in Munchon. The municipal archive photograph gives the
// proportions, balcony sequence and colour. Matching it to this block is
// an estimate. Keep the orientation of the street and adjoining OSM row.
import { PI, sin, cos, tint } from './model-kit.mjs';

const cream=0xe8dac5, plaster=0xe0d5c9, ash=0xb9b0a7, rose=0xb98779;
const ochre=0x995b49, slate=0x56565a, dark=0x3e4544, metal=0x707779;
const blue=0x5d7c91, brick=0xa74939, glass=0xc7d4d7, leaf=0x456039;
const half=PI/2, sides=[-1,1];
function surface(m,x,z,w,h,y,cell,l,t,r,b,col=0xffffff){
  const a=x-w*.5,e=x+w*.5;
  const uv=(u,v)=>[(u-2.304)/251.392,1-(v-2.304)/251.392];
  m.face([a,y,z],[e,y,z],[e,y+h,z],[a,y+h,z],col,cell,[uv(l,b),uv(r,b),uv(r,t),uv(l,t)]);
}
function windowBay(m,x,z,y,w,h,p) {
  const shop=p>7,u=64*(p%4),v=85*Math.floor(p/4);
  surface(m,x,z,w,h,y,7,u+3,v+3,u+61,v+82,shop?0xf0eeee:0xe8dfd5);
  if(!m.near)return;
  m.box(x,z+.052,w+.18,.15,y-.075,y+.008,shop?blue:ash);
  m.box(x,z+.016,w+.05,.089,y+h,y+h+.076,shop?0x7191aa:cream);
}
function stucco(m,x,z,y,w,h,n){
  if(!m.near)return;
  const u=(n%4)*64;
  surface(m,x,z,w,h,y,9,u+3,92,u+61,252);
}
function railing(m,x,z,y,w,n) {
  if(m.near){
    const row=n%4*34;
    m.box(x,z,w,.139,y,y+.81,tint(rose,1.04));
    surface(m,x,z+.083,w-.08,.78,y+.015,8,4,4+row,251,30+row);
    m.box(x,z,w+.035,.19,y+.81,y+.88,cream);
    for(const a of sides)m.box(x+a*(w/2-.074),z-.443,.142,.847,y,y+.87,plaster);
  }else m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+.84,z],[x-w/2,y+.84,z],n%3?rose:plaster);
}
function boxes(m,x,z,y,i) {
  if(!m.near||i%5>1)return;
  const w=.54+.08*(i%4);
  m.box(x,z,w,.24,y,y+.155,i%2?0x856757:0x967368);
  m.foliage(()=>{
    for(let j=0;j<4;j++){
      const a=x+(j-1.5)*w*.227,t=y+.25+.065*cos(j+i);
      m.ring(a,z,.06,.054,y+.145,.124,.094,t,leaf,5);
      if((i+j)%3===0)m.ring(a,z,.043,.04,t,.026,.029,t+.091,i%2?0xcd675f:0xdcad74,5);
    }
  });
}
// The fronts of the upper floors vary in width. The stair strip to the
// left of centre and the broad warm coloured spine break the repetitions.
function highFace(m,w,bays,face) {
  const front=face===0,side=face%2===1;
  const floor=5.52,step=2.81,roof=floor+8*step;
  let x=-w/2;
  for(const [i,width] of bays.entries()){
    const a=x,b=x+width,c=(a+b)/2;
    x=b;
    if(front&&i===6){
      m.box(c,.735,width-.07,1.55,floor-.15,roof+1.24,0xb17e6a);
      m.box(c,1.543,width+.08,.156,roof+.19,roof+1.14,rose);
      for(const side of sides)m.box(c+side*(width/2-.115),1.51,.19,.225,floor,roof+.06,0xc39483);
      for(let n=0;n<4;n++)m.box(c,1.547,width-.47,.083,floor+5*n,floor+5*n+.095,0xb98d7c);
      if(m.near){
        surface(m,c,1.56,width-.68,5.83,roof-7.44,8,91,142,246,250,0xc1b6ad);
        for(let j=0;j<3;j++){
          const y=floor+.65+j*4.52;
          surface(m,c,1.552,width-.67,4.24,y,8,90,141,128,245,0xe7d9cf);
        }
        m.box(c,1.566,width-.62,.16,roof-1.58,roof-1.44,plaster);
      }
      continue;
    }
    if(side&&(i===bays.length-1&&face===1||i===0&&face===3)){
      m.box(c,.46,width-.06,.94,floor,roof,0x86756a);
      if(m.near)for(let j=0;j<4;j++)surface(m,c,.952,width-.15,step*2,floor+j*step*2,8,4,144,81,250,0xb9b0a1);
      continue;
    }
    const stairs=front&&i===2, balcony=(!side||i%2===0)&&face!==2;
    const reach=stairs?1.426:balcony?1.041:.344;
    if(stairs)for(const sign of sides){
      const u=c+sign*(width/2-.124);
      m.box(u,.714,.252,1.474,floor-.406,roof+2.26,plaster);
      m.box(u,1.46,.263,.096,floor,roof+2.27,cream);
    }
    if(m.near) {
      stucco(m,c,.018,floor,width,step*8,(i+face)%4);
      if(!stairs)m.box(a+.087,.235,.174,.475,floor,roof+.066,plaster);
    }
    for(let j=0;j<8;j++){
      const y=floor+j*step,k=face*193+17*i+37*j;
      if(m.near){
        const wide=stairs||width<2.9?.62:.52;
        windowBay(m,c+(balcony&&!stairs?.31:0),.043,y+(balcony?.58:.74),width*wide,1.608,k%8);
        if(balcony&&!stairs&&width>3.4)windowBay(m,a+.57,.038,y+.081,.714,2.11,(k+1)%8);
        if(balcony){
          m.box(c,reach/2,width-.022,reach+.074,y-.117,y+.052,cream);
          m.box(c,reach+.05,width-.03,.097,y-.168,y-.062,ash);
          if(i===0&&!side||i%3===0&&!front){
            m.box(c,reach,width-.21,.154,y+.037,y+.93,plaster);
            for(const sign of sides)m.box(c+sign*(width/2-.173),reach*.48,.15,reach,y+.052,y+.91,plaster);
            if(!i&&front)m.box(c,reach+.08,width*.78,.08,y+.15,y+.822,0xd5c8bb);
          }else railing(m,c,reach,y+.052,width-.21,k);
          if(!side&&face===0&&i!==7)boxes(m,c-.42,reach-.11,y+.931,k+8);
          if(stairs&&j%3!==0) {
            m.box(c,reach+.095,width-.56,.043,y+.242,y+.696,0xe4c6b0);
            for(const sign of sides)m.box(c+sign*.48,reach+.127,.32,.043,y+.358,y+.621,0xa95c47);
          }
        }
      }else{
        if(front||face===1)
          m.face([c-width*.27,y+.56,.068],[c+width*.27,y+.56,.068],[c+width*.27,y+2.19,.068],[c-width*.27,y+2.19,.068],dark);
        if(balcony)railing(m,c,reach,y,width-.128,k);
      }
    }
  }
}
function roof(m,w,d,y) {
  m.box(0,0,w+.49,d+.52,y-.14,y+.19,cream,0,1,1,0x908880);
  m.box(.6,-2.14,9.32,4.41,y+.18,y+1.88,ash);
  m.box(.6,-2.14,9.68,4.7,y+1.88,y+2.09,slate);
  for(const s of sides){
    m.box(0,s*(d/2+.13),w+.56,.211,y+.19,y+1.08,rose);
    m.box(s*w/2,0,.24,d,y+.19,y+1.14,ash);
    if(m.near){
      for(let i=-6;i<=6;i++)m.box(i*2.47,s*(d/2+.253),.14,.084,y+.2,y+1.11,cream);
      for(let i=-4;i<=4;i++)m.box(s*(w/2+.1),i*1.68,.12,.12,y+.19,y+1.29,metal);
    }
  }
  // Light rack and its tapering steel lattice.
  if(!m.near)return;
  m.frame(.996,5.82,.17,()=>{
    const base=y+.19;
    for(const a of sides)for(const b of sides) {
      const line=q=>[a*(.52-.29*q),base+q*5.49,b*(.52-.29*q)];
      m.beam(line(0),line(1),.073,metal);
      for(let j=0;j<6;j++){
        const p=line(j/6),r=line((j+1)/6);
        if(a>0)m.beam(p,[-r[0],r[1],r[2]],.037,metal);
        if(b>0)m.beam(p,[r[0],r[1],-r[2]],.037,metal);
      }
    }
    m.box(0,0,2.19,1.86,base+5.46,base+5.58,metal);
    for(let i=-2;i<=2;i++)for(const sign of sides){
      m.box(i*.414,sign*.721,.35,.361,base+5.608,base+5.94,metal);
      m.box(i*.414,sign*.915,.296,.05,base+5.636,base+5.86,0xe3ddc5);
    }
    m.box(0,0,.067,.067,base+5.91,base+6.87,metal);
  });
  // Only the silhouette of the worn roof characters is certain.
  for(const [i,u] of [-10.446,-3.903,1.52].entries()){
    const h=y+(i===1?2.31:1.087),z=d/2+.114;
    for(const s of sides){
      m.box(u+s*.546,z-.13,.069,.07,y+.22,h+.69,metal);
      m.beam([u+s*.546,y+.22,z-1.32],[u+s*.546,h+.99,z-.13],.083,metal);
    }
    m.box(u,z,1.43,.176,h+.474,h+.683,i===1?ochre:brick);
    m.box(u+.022,z,.224,.186,h+.046,h+1.26,brick);
    m.box(u-.284,z,.809,.171,h+1.178,h+1.399,brick);
    if(i<2)for(const sign of sides)m.beam([u,h+.549,z],[u+sign*.696,h+.128,z],.166,brick);
  }
}
function tower(m){
  const w=30.44,d=16.4,h=28;
  m.frame(-9.78,-1.24,0,()=>{
    m.box(0,0,w,d,4.813,h,plaster);
    m.rect(0,0,w,d,h,4.81);
    const front=[4.71,4.24,3.67,3.72,3.2,2.84,5.48,2.58];
    const flank=[3.53,3.76,3.8,3.49,1.82];
    m.frame(0,d/2,0,()=>highFace(m,w,front,0));
    m.frame(-w/2,0,half,()=>highFace(m,d,flank,1));
    m.frame(0,-d/2,PI,()=>highFace(m,w,[4.91,4.21,4.14,4.07,4.07,4.29,4.75],2));
    m.frame(w/2,0,-half,()=>highFace(m,d,[...flank].reverse(),3));
    roof(m,w,d,h);
  });
}

function track(m,x,z,w,d,y,color) {
  m.box(x,z,w,d,-.16,y,color);
  m.tread(x,z,w,d,y);
}
function relief(m,x,z,w,h,y) {
  m.box(x,z,w,.18,y,y+h,brick);
  const a=Math.ceil(w/8.4);
  if(m.near)for(let i=0;i<a;i++){
    const x1=x-w/2+w/a*(i+.5),v=i%2*43;
    surface(m,x1,z+.105,w/a-.047,h-.07,y+.035,9,3,5+v,252,36+v);
  }
}
function arcade(m) {
  const width=41.8,depth=15.6;
  m.box(-7.14,-.96,width,depth,-.31,5.114,0x7792a1);
  m.rect(-7.14,-.96,width,depth,5.19);
  m.box(-7.14,-.96,width+.13,depth+.13,-.14,.697,0x847770);
  // A continuous arcade turns the corner. The bay spacings leave a
  // 2.9 m clear passage, not a row of solid shop boxes.
  const paintBay=(x,w,i,gate=false)=>{
    const u=w/2-.18;
    if(!m.near){
      m.face([x-u,.81,.08],[x+u,.81,.08],[x+u,3.98,.08],[x-u,3.98,.08],0x3b4e5c);
      return;
    }
    m.box(x,.056,w-.094,.18,.77,4.146,ash);
    for(const side of sides){
      const p=x+side*w*.227;
      windowBay(m,p,.158,.849,w*.423,3.154,gate?10:8+(i%2));
      if(!gate)m.box(p,.207,w*.414,.072,.72,1.25,0x87a5b4);
    }
    m.box(x,.125,w+.04,.311,.659,.76,cream);
    m.box(x,.146,w+.04,.326,4.15,4.28,blue);
  };
  const column=(x,z)=>{
    const w=m.near?.319:.356;
    m.box(x,z,w,w,.085,4.366,plaster);
    m.rect(x,z,w,w,4.42);
    if(!m.near)return;
    m.box(x,z,w+.13,w+.13,.076,.63,ash);
    m.box(x,z,w+.067,w+.067,.63,.73,cream);
    m.box(x,z,w+.143,w+.143,4.05,4.368,ash);
    for(const s of sides)m.box(x+s*.093,z+.165,.055,.03,.76,3.98,0xc7beb4);
  };
  const w=width/12;
  m.frame(-7.14,6.84,0,()=>{
    for(let i=0;i<12;i++){
      const c=-width/2+w*(i+.5);
      paintBay(c,w,i,i===4||i===5||i===10);
    }
    for(let i=0;i<=12;i++){
      const c=-width/2+w*i;
      if(i!==5)column(c,2.898);
    }
  });
  m.frame(-28.04,-.96,half,()=>{
    for(let i=0;i<5;i++)paintBay(-depth/2+(i+.5)*depth/5,depth/5,i,i===1);
    for(let i=0;i<=5;i++)column(-depth/2+i*depth/5,2.412);
  });
  m.frame(13.76,-.96,-half,()=>{
    for(let i=0;i<5;i++)paintBay(-depth/2+(i+.5)*depth/5,depth/5,i,i===2);
    for(let i=0;i<=5;i++)column(-depth/2+i*depth/5,1.902);
  });
  if(m.near)m.frame(-7.14,-8.76,PI,()=>{
    for(let i=0;i<10;i++)paintBay(-width/2+width/10*(i+.5),width/10,i,i%4===0);
  });
  m.box(-7.38,-.182,46.25,20.76,4.316,4.912,cream);
  m.box(-7.38,-.182,46.43,20.94,4.91,5.168,0xd8c4b6);
  m.rect(-7.38,-.182,46.43,20.94,5.168,4.316);
  if(m.near) {
    m.box(-7.38,-.182,46.52,21.01,5.071,5.155,plaster);
    for(let i=0;i<11;i++){
      const x=-27.11+3.946*i;
      m.box(x,8.996,.91,.213,4.248,4.312,glass);
      m.box(x,8.996,.96,.239,4.302,4.355,metal);
    }
    m.box(-10.62,8.51,4.97,4.19,4.434,5.622,0x7e7960);
    m.box(-10.62,10.66,4.972,.188,4.592,5.473,0x907659);
    for(const s of sides)m.box(-10.62+2.286*s,10.01,.379,.594,4.357,5.697,0x9a9786);
  }
  relief(m,6.204,9.66,15.508,1.048,5.17);
  m.frame(-30.084,-.46,half,()=>relief(m,0,0,17.2,1.013,5.17));
  m.frame(-17.59,9.836,0,()=>{
    if(m.near){
      m.box(0,0,15.918,.134,5.069,5.397,0xcfc4b9);
      for(let i=0;i<8;i++)m.box(i*2.22-7.76,0,.08,.16,5.399,5.966,metal);
    }
  });
}
function rowFacade(m,w,seed,isBack,endWall=false){
  if(endWall) {
    if(m.near){
      for(let i=0;i<4;i++){
        const y=i?4.016+(i-1)*3.54:.46;
        windowBay(m,.26,.052,y+.65,.938,1.574,(i+1)%8);
      }
      for(let i=1;i<4;i++)m.box(0,.04,w,.084,3.92+(i-1)*3.54,4.02+(i-1)*3.54,ash);
    }
    return;
  }
  if(!isBack){
    m.box(0,.56,w,1.735,3.67,4.076,cream);
    for(let j=0;j<=8;j++){
      const x=w*(j/8-.5);
      m.box(x,1.173,.249,.23,.077,3.72,0xb0937f);
      m.rect(x,1.173,.249,.23,3.72);
      if(j<8&&m.near)windowBay(m,x+w/16,.04,.401,w/8-.352,2.832,j%4===1?10:8);
    }
    if(m.near){
      m.box(0,1.455,w+.14,.138,3.624,3.76,tint(rose,.78));
      for(const sign of sides){
        const u=sign*w*.425;
        m.box(u,0,.076,.091,4.026,14.134,metal);
        m.box(u,.1,.093,.119,4.026,14.134,metal);
      }
    }
  }
  for(let i=0;i<3;i++){
    const y=4.111+i*3.54;
    for(let j=0;j<8;j++){
      const w0=w/8,c=w0*(j-3.5);
      const balcony=!isBack&&[1,2,5,6].includes(j);
      if(m.near) {
        stucco(m,c,.026,y,w0-.003,3.49,3-(i+j+seed)%2);
        windowBay(m,c+(balcony?.39:0),.071,y+.886,1.612,1.727,(i*17+j+seed)%8);
        if(balcony)windowBay(m,c-1.089,.056,y+.08,.781,2.507,(j+seed)%8);
      }else if(!isBack)m.face([c-.88,y+.86,.19],[c+.88,y+.86,.19],[c+.88,y+2.64,.19],[c-.88,y+2.64,.19],dark);
      if(!balcony)continue;
      if(m.near) {
        m.box(c,.615,w0,1.486,y-.104,y+.134,cream);
        const q=j%2?-1:1;
        m.box(c+q*(w0/2-.09),.711,.171,1.464,y+.132,y+3.419,plaster);
        railing(m,c,1.269,y+.158,w0-.08,(i+j+seed)%2?2:0);
        boxes(m,c-.64,1.19,y+1.038,j+seed+i*53);
      }else railing(m,c,1.256,y+.022,w0,1);
    }
  }
}
function lower(m,w,d,seed,wing=false){
  const h=14.623;
  m.box(0,0,w,d,-.244,h,0xd5d3cc);
  m.rect(0,0,w,d,h);
  m.box(0,0,w+.053,d+.053,.123,.377,0x938071);
  m.box(0,0,w+.44,d+.56,h,h+.283,0x897e77,0,1,1,0x767577);
  if(wing) {
    m.box(w/2-5.606,-d/2-7.258,11.235,14.59,-.088,h+.022,0xc1bfbc);
    m.box(w/2-5.606,-d/2-7.258,11.58,14.793,h+.022,h+.296,0x858384);
    m.rect(w/2-5.606,-d/2-7.258,11.235,14.59,h+.296);
    m.frame(w/2,-d/2-7.258,-half,()=>rowFacade(m,14.59,seed,true));
  }
  m.frame(0,d/2,0,()=>rowFacade(m,w,seed,false));
  for(const s of sides)m.frame(s*w/2,0,-s*half,()=>rowFacade(m,d,seed,true,true));
  if(!m.near)return;
  const length=wing?w-11.3:w;
  m.frame((length-w)/2,-d/2,PI,()=>rowFacade(m,length,seed,true));
  for(let i=-3;i<=3;i++){
    const u=i*w/7,y=h+.294;
    for(const s of sides){
      const x=u+s*.47;
      m.box(x,-2.773,.552,.641,y,y+.878,0xbab0a1);
      m.box(x,-2.773,.702,.802,y+.878,y+1.014,metal);
      m.box(x,-2.773,.416,.476,y+1.014,y+1.168,dark);
    }
  }
}

function tree(m,x,z,h,n) {
  const turn=n*3.811;
  m.ring(x,z,.156,.156,.13,.061,.061,h*.76,0x675442,7);
  m.rect(x,z,.245,.245,h*.72);
  const clusters=m.near?7:3;
  for(let j=0;j<clusters;j++){
    const t=j*2.414+turn,f=j===0?0:h*.152;
    const a=x+cos(t)*f,b=z+sin(t)*f,y=h*(j===0?.836:.643+.073*sin(t*4));
    if(m.near)m.beam([x,h*.379,z],[a,y,b],.091,tint(0x66523f,1.13),5);
    m.foliage(()=>{
      const q=h*(m.near?.146:.213),col=tint(leaf,.94+.25*cos(t*1.76));
      m.ring(a,b,q*.62,q*.56,y-q*.79,q,q*.93,y,col,6,null,t);
      m.ring(a,b,q,q*.93,y,q*.451,q*.473,y+q*1.06,tint(col,1.214),6,tint(col,1.37),t);
    });
  }
}
function hedge(m,x,z,w,d,n,flowers=true) {
  m.box(x,z,w,d,.081,.294,0x9f998b);
  m.rect(x,z,w,d,.824);
  m.turf(()=>m.box(x,z,w-.13,d-.13,.293,.348,0x756944));
  const count=m.near?Math.ceil(w/1.238):2,unit=w/count;
  if(m.near)for(let i=0;i<count;i++){
    const u=x+unit*(i-(count-1)/2);
    for(const s of sides){
      const a=u+.21*unit*s,b=z+d*.2*sin(n*13+i);
      m.beam([a,.338,b],[a+.136*s,.67+.054*cos(i*3+n),b+.125],.051,0x735d42);
      m.beam([a+.064*s,.487,b+.052],[a-.144*s,.61,b-.148],.038,0x84633e);
    }
  }
  m.foliage(()=>{
    for(let i=0;i<count;i++){
      const u=x+unit*(i-(count-1)/2),v=.81+.103*sin(i*2.41+n);
      m.box(u,z,unit-.06,d-.166,.344,v,tint(leaf,.87+.18*sin(i*2.17+n)));
      if(m.near) {
        for(const s of sides){
          const a=u+s*unit*.236,b=z+sin(n*6+i)*d*.112;
          m.ring(a,b,unit*.36,d*.39,v-.046,unit*.17,d*.27,v+.14,0x526d3f,5,0x62743f);
          if(flowers&&(i+n)%3!==1)m.ring(a,b+.223,.058,.053,v+.051,.048,.052,v+.169,(s*i+n)%4?0xd4ae91:0xa6555b,4);
        }
      }
    }
  });
}
// The white corner ornament is partly washed out in the picture.
// Keep the rising central form and two low sweeping flanks.
function monument(m) {
  const pale=0xe9e3d6,stone=0xcfc8b8;
  m.frame(-34.37,16.3,.55,()=>{
    m.ring(0,0,4.737,1.901,.138,4.74,1.902,.361,ash,14,stone);
    m.ring(0,0,4.21,1.66,.36,4.07,1.604,.562,pale,16);
    m.ring(0,0,3.161,1.103,.553,2.634,1.129,1.769,pale,9,stone);
    m.rect(0,0,6.064,2.17,1.743);
    const section=[[.81,-2.85,3.344,1.12],[1.53,-2.93,2.731,.92],[2.04,-2.4,2.019,.61],
      [2.361,-2.028,1.488,.523],[2.643,-.633,1.202,.473],[3.041,-.544,.741,.39],
      [3.481,-.739,.449,.353],[3.906,-.632,.074,.245],[4.205,-.655,-.09,.21],[4.46,-.579,-.266,.113]];
    const point=([y,l,r,d],j)=>[(l+r)*.5+cos(j*PI/4)*(r-l)*.5,y,d*sin(j*PI/4)];
    for(let i=0;i<section.length-1;i++)for(let j=0;j<8;j++){
      const p=section[i],q=section[i+1];
      m.face(point(p,j+1),point(p,j),point(q,j),point(q,j+1),j%3?pale:0xe0dbce);
    }
    for(let j=0;j<8;j++)m.tri([-.4,4.493,0],point(section[9],j+1),point(section[9],j),cream);
    if(!m.near)return;
    for(const s of sides){
      const a=[-.112,1.296,s*.93],b=[2.41,1.243,s*.683],c=[.37,2.03,s*.59],d=[-.549,3.794,s*.154];
      m.tri(a,b,d,stone);m.tri(b,c,d,pale);
      m.beam([-.85,1.16,s*.99],d,.192,cream,6);
    }
    m.box(-2.27,.191,1.16,1.503,.666,1.735,pale);
    m.box(-2.27,.951,.722,.061,.925,1.365,0xc9c2ae);
    m.beam([-.516,3.289,.08],[-1.575,3.717,.18],.326,pale);
    m.beam([-1.575,3.717,.18],[-2.008,3.592,.252],.214,stone);
  });
}
function lamp(m,x,z,y,r) {
  m.frame(x,z,r,()=>{
    m.ring(0,0,.147,.148,-.017,.102,.102,y,0x82766a,m.near?8:5);
    m.rect(0,0,.248,.248,y);
    m.box(0,0,.361,.361,.048,.469,metal);
    m.beam([0,y-.234,0],[0,y+.136,.879],.091,slate);
    m.box(0,.837,.408,.641,y-.255,y+.1,dark);
    if(m.near){
      m.box(0,.858,.317,.486,y-.304,y-.254,0xe6ddbe);
      m.beam([0,y-.68,0],[0,y-.139,.674],.063,metal);
      for(let i=0;i<2;i++)m.ring(0,0,.136,.137,y-.822+i*.51,.136,.137,y-.735+i*.51,metal,7);
    }
  });
}
// The camera looks across a low planted corner and a mast. The curve is
// approximate, with an uninterrupted gap to the mapped carriageway.
function verge(m) {
  m.frame(-18.91,47.91,-.501,()=>{
    const n=m.near?38:13;
    // Separate the caps even at the baked two-centimetre precision.
    m.ring(0,0,18.53,7.822,-.13,18.53,7.822,.062,ash,n,0xbcb4a7);
    m.turf(()=>m.ring(0,0,18.222,7.59,.054,18.222,7.59,.126,0x76884e,n,0x718947));
    for(const [i,x] of [-15.4,-11.71,-9.1,-8.03,-2.41,.33,3.75,6.61,9.73,14.25].entries()){
      const z=-(4.62+.72*sin(7*i))*Math.sqrt(1-(x/18)**2);
      const h=.87+.27*cos(i*5)+.27*sin(2*i);
      m.rect(x,z,1.337,1.267,h);
      for(let j=0;j<(m.near?6:2);j++){
        const a=j*2.27+i*1.61,u=x+.65*cos(a),v=z+.556*sin(a);
        const col=tint(leaf,.83+.15*sin(3.2*j+i));
        const y=h*(.791+.193*sin(a*3.764));
        if(m.near)m.beam([x+.18*cos(a),.089,z+.169*sin(a)],[u,y,v],.058,0x69533a);
        // Residual clipped foliage above the soil also reads in winter.
        m.ring(u,v,.28,.274,.104,.372,.352,.104+y*.41,tint(col,.83),5);
        m.foliage(()=>{
          m.ring(u,v,.396,.411,y*.406,.651,.62,y,col,5,null,a);
          m.ring(u,v,.651,.62,y,.266,.28,y+.35,tint(col,1.17),5,tint(col,1.26),a);
        });
      }
    }
  });
  lamp(m,-50.07,67.624,8.483,1.881);
  // Hanging leaves visible above the lamp. The trunk is out of frame.
  m.frame(-47.208,68.812,0,()=>{
    const bark=0x544938;
    m.ring(0,0,.238,.227,-.16,.142,.132,5.28,bark,8);
    m.rect(0,0,.39,.38,5.25);
    for(let j=0;j<7;j++){
      const t=j*2.412, r=2.76+.982*cos(3*j+1);
      const elbow=[.44*r*cos(t),6.83+.315*sin(t*4),.44*r*sin(t)];
      const a=j===0?-3.89:r*cos(t),b=j===0?-3.618:r*sin(t),h=10.49+.68*sin(t*6);
      m.beam([0,3.66+j*.19,0],elbow,.18,bark,5);
      m.beam(elbow,[a,h,b],.09,bark);
      m.foliage(()=>{
        const col=tint(leaf,.79+.107*sin(t*3));
        m.ring(a,b,1.441,1.269,h-.74,1.963,1.795,h+.023,col,7,null,t);
        m.ring(a,b,1.963,1.795,h,.72,.626,h+1.191,tint(col,1.176),7,tint(col,1.28),t);
        if(m.near)for(let i=0;i<16;i++){
          const u=t+i*2.402,x=a+1.72*cos(u),z=b+1.62*sin(u);
          const q=h-1.821-.738*cos(3.437*i+2*j);
          m.ring(x,z,.054,.047,q,.252,.212,h-.19,tint(col,.874+.112*cos(i)),4,null,u);
        }
      });
    }
  });
  if(m.near){
    m.beam([-50.07,8.383,67.624],[-51.763,8.378,66.743],.093,metal);
    m.beam([-50.07,7.998,67.624],[-51.763,8.378,66.743],.062,metal);
    m.box(-51.735,66.756,.477,.396,7.737,8.366,dark);
  }
}
function pavement(m) {
  // The western axis stops short of the through road on the map. Keep
  // the estimated apron inside the scene, separate from the route graph.
  track(m,-45.998,-16.14,8.399,75.938,.036,0x938b82);
  track(m,-37.84,1.12,7.931,36.09,.138,0xc0b8ae);
  track(m,-6.615,2.48,54.492,33.324,.138,0xbdb3a6);
  track(m,59.642,7.1,78.022,24.081,.138,0xc1b9ae);
  track(m,61,-8.177,75.018,6.48,.103,0xb3aba2);
  for(const [x,z,w] of [[-15.67,18.836,52.09],[46.368,18.836,71.936],[90.448,18.836,16.063]]){
    m.box(x,z,w,.31,.134,.192,0xe0d8c4);
  }
  if(!m.near)return;
  for(let i=0;i<33;i++){
    const x=-40+i*4.217;
    m.box(x,14.77,.036,7.75,.137,.147,0xa8a098);
  }
  for(let j=0;j<3;j++)m.box(28.85,14.56+j*1.915,137.391,.043,.139,.149,0xaaa098);
  // Set a stone threshold in front of each entrance.
  for(const x of [-21.91,-10.636,8.26]){
    m.box(x,7.212,2.996,.796,.124,.257,0x94897b);
    m.tread(x,7.212,2.996,.796,.257);
  }
}
export function munchon(m){
  pavement(m);
  arcade(m);
  tower(m);
  m.frame(44.948,-8.41,.0232,()=>lower(m,30.72,13.958,0));
  m.frame(79.524,-4.773,.0358,()=>lower(m,30.52,12.531,3,true));
  monument(m);
  for(const [x,z,w,d,n] of [[-34.56,18.26,4.88,1.079,1],[-22.13,17.21,13.77,1.432,2],
    [6.81,17.38,7.39,1.498,3],[40.44,16.21,14.92,2.644,4],[80.47,16.532,13.837,2.69,5],
    [-36.45,-2.379,2.924,6.094,6]])hedge(m,x,z,w,d,n);
  for(const [x,z,h,k] of [[22.71,3.54,7,1],[37.5,16.44,5.62,2],[75.16,16.12,6.455,3],
    [-35.1,-14.882,7.632,4],[58.36,-21.658,9.24,5],[96.37,-6.156,8.647,6]])tree(m,x,z,h,k);
  lamp(m,-39.721,4.6,6.836,half);
  lamp(m,26.061,17.552,6.541,.18);
  lamp(m,57.211,17.564,6.692,.16);
  verge(m);
  if(!m.near)return;
  for(const [p,q] of [[[-39.721,6.591,4.6],[-26.4,26.483,5.322]],
    [[26.061,6.314,17.552],[57.211,6.476,17.564]]]){
    const at=f=>p.map((v,i)=>v*(1-f)+q[i]*f-(i===1?3.7*f*(1-f):0));
    for(let i=0;i<10;i++)m.beam(at(i/10),at((i+1)/10),.042,dark);
  }
}
