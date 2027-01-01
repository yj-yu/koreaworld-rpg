// North and South Hamgyong. Published bay spans and historical photographs
// give the profiles. The masonry, woodwork and terrain contacts are modeled
// locally. See the place catalogue for the uncertainty of each site.
import {
  DEG, PI, TAU, abs, cos, hypot, max, min, mix, round, sin, TEX, tint,
} from './model-kit.mjs';
import { leaflessWood } from './leafless-wood.mjs';
import { templeCraft } from './temples.mjs';

const pair=[-1,1], red=0x96402e, darkRed=0x792e25, green=0x346b56, turquoise=0x51877b;
const chalk=0xf2d7ad, clay=0xe2caa6, slate=0x615f5a, stone=0xb6b0a3, oak=0x69392b;
const face=(m,x,z,a,build)=>m.frame(x,z,a*DEG,build);
const lift=([x,y,z],h)=>[x,y+h,z];
const plan=([x,,z])=>[x,z];
const patch=(x,y,w,h)=>{
  const p=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
};
const boards=[patch(3.5,3,121,30),patch(131.5,3,121,30)];
const lattice=[patch(3,37,40,91),patch(47,37,40,91)];
const rafter=patch(91.5,37,161,20),tie=patch(91.5,60,161,21);
const lotus=patch(91,84,78,44),balcony=patch(173,84,80,44);
const fieldstone=patch(3,133,182,119);
function panel(m,x,z,w,y,h,art,c=0xffffff){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,TEX.station,art);
}
function generator(n){
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}

// Avoid carrying unseen bottoms and back faces on embedded timber courses.
function course(m,x,z,w,d,y,t,c){
  const a=x-w/2,b=x+w/2,f=z,e=z-d;
  m.face([a,y,f],[b,y,f],[b,t,f],[a,t,f],c);
  m.face([a,t,f],[b,t,f],[b,t,e],[a,t,e],tint(c,1.08));
  for(const u of [a,b])m.face([u,y,e],[u,y,f],[u,t,f],[u,t,e],tint(c,.89));
}
function crown(m,x,z,b,w,d,h,color,n=7){
  const k=Array.from({length:n},(_,i)=>{
    const a=i*TAU/n,r=1+.076*sin(6.314*x+9.73*i);
    return [x+r*w*cos(a),b+h*(.5+.105*sin(i*4.673+x)),z+r*d*sin(a)];
  });
  for(let i=0;i<n;i++) {
    const a=k[i],c=k[(i+1)%n];
    m.tri([x+.07*w,b+h,z],c,a,tint(color,1+.107*cos(3.59*i+x)));
    m.tri([x,b,z],a,c,tint(color,.77));
  }
}
function pine(m,x,z,b,h,a,leaf=false){
  const bend=h*.11,c=cos(a),s=sin(a),hue=leaf?0x799056:0x395c46;
  const p=[x,b-.28,z],q=[x+.43*bend*c,b+max(2.147,h*.36),z+.43*bend*s];
  const tip=[x+bend*c,b+h*.93,z+bend*s];
  m.rect(x,z,.45,.45,b+.68*h);
  if(!m.near){
    if(leaf)leaflessWood(m,p,mix(p,tip,.721),h,.324*h,a,h*.054,oak);
    else m.beam(p,tip,h*.046,oak,3);
    const draw=()=>crown(m,tip[0],tip[2],b+h*.32,h*.36,h*.39,h*.68,hue,5);
    if(leaf)m.foliage(draw);else draw();
    return;
  }
  m.rect(x+bend*.28*c,z+bend*.28*s,h*.081,h*.081,b+h*.811);
  const l=max(1.81,h*.284);
  m.rect(x,z,h*.88,h*.88,b+1.04*h,b+l);
  m.rect(x,z,h*.57,h*.57,b+.834*h,b+max(1.79,l-.45));
  m.rect(x,z,h*.27,h*.27,b+.69*h,b+max(1.68,l-.59));
  if(leaf)leaflessWood(m,p,mix(p,tip,.721),h,.324*h,a,h*.054,oak);
  else{
    m.beam(p,q,h*.055,0x563931,5);
    m.beam(q,tip,h*.038,0x594134,5);
  }
  const leaves=[];
  for(let i=0;i<8;i++){
    const v=i/8,o=a+i*2.41,r=h*(.272-.141*v);
    const base=mix(q,tip,.02+.87*v);
    const elbow=[base[0]+r*.48*cos(o),base[1]+h*(.067+.035*v),base[2]+r*.48*sin(o)];
    const head=[base[0]+r*cos(o),elbow[1]+h*(.054+.012*sin(o)),base[2]+r*sin(o)];
    if(!leaf)m.beam(base,elbow,h*.025,0x5b4134,4);
    if(!leaf)m.beam(elbow,head,h*.018,0x694e3c,4);
    const side=[(elbow[0]+head[0])*.5-r*.44*sin(o),head[1]+.018*h,(elbow[2]+head[2])*.5+r*.44*cos(o)];
    if(!leaf)m.beam(elbow,side,h*.013,0x624535,3);
    leaves.push([head,.23-.082*v],[side,.154-.038*v]);
  }
  leaves.push([tip,.18]);
  const draw=()=>{
    let i=0;
    for(const [[x,y,z],v]of leaves){
      const r=h*v,t=leaf?1.18*r:.69*r,color=tint(hue,.9+.17*sin(++i*5.39+a));
      crown(m,x,z,y-.26*t,r*.94,r*1.08,t,color);
    }
  };
  if(leaf)m.foliage(draw);else draw();
}

// Walkable terraces. Restrict the base mesh to its exposed perimeter.
function terrace(m,x,z,w,d,b,t,c=0xcaba9e,rough=true,earth=false){
  const p=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>[x+i*w/2,t,z+j*d/2]);
  m.tread(x,z,w,d,t);
  if(earth)m.face(...p,0xffffff,TEX.ryomyong);
  else m.face(...p,c);
  for(let i=0;i<4;i++){
    const n=m.near?max(1,round((i%2?d:w)/4.95)):1;
    for(let j=0;j<n;j++){
      const a=mix(p[i],p[(i+1)%4],j/n),r=mix(p[i],p[(i+1)%4],(j+1)/n);
      if(!m.near)m.face(lift(a,b-t),lift(r,b-t),r,a,stone);
      else if(rough)m.face(lift(a,b-t),lift(r,b-t),r,a,0xfaf4e9,TEX.station,fieldstone);
      else m.wall(lift(a,b-t),lift(r,b-t),a,r,stone,TEX.stone,5,2);
    }
  }
}
function stair(m,x,z,w,n,run,b,t){
  const h=(t-b)/n,l=x-w/2,r=x+w/2;
  if(!m.near){
    m.face([l,b,z+n*run],[r,b,z+n*run],[r,t,z],[l,t,z],stone);
    for(const u of [l,r])m.tri([u,b,z],[u,b,z+n*run],[u,t,z],0x968e83);
    return;
  }
  for(let j=0;j<n;j++){
    const a=z+j*run,e=a+run,y=t-h*j,c=tint(0xc7bcaa,.99+.044*cos(j*7.76));
    m.tread(x,(a+e)/2,w,run,y);
    m.face([l,y,e],[r,y,e],[r,y,a],[l,y,a],c);
    m.wall([l,y-h,e],[r,y-h,e],[l,y,e],[r,y,e],c,TEX.stone,4,1);
    for(const u of [l,r])m.face([u,b-.08,e],[u,b-.08,a],[u,y,a],[u,y,e],0x9c9287);
    if(n>5&&j<n-1)for(const s of pair){
      const a=x+s*(w*.5+.126);
      course(m,a,e+.001,.142,run-.005,y-.12,y+.012,stone);
    }
  }
}

// The camera checks vertical edges of each obstacle. Cross the undersides
// in both directions so the view also clears beams directly overhead.
function canopy(m,x,z,w,d,low,high,step){
  if(!m.near)return;
  const n=Math.ceil(w/step),k=Math.ceil(d/step);
  for(let i=0;i<n;i++)m.rect(x+w*((i+.5)/n-.5),z,w/n,d,high,low);
  for(let i=0;i<k;i++)m.rect(x,z+d*((i+.5)/k-.5),w,d/k,high,low);
}

// The outer contour follows the same curve as templeCraft.roof. The roof
// tile ends, red bargeboards and paired runs of rafters sit below its edge.
function tiledRoof(m,w,d,y,h,main){
  const W=w/2,D=d/2,lip=min(.27,h*.1),end=W-min(W*.49,D*.5);
  const apex=y+h*1.107;
  templeCraft.roof(m,w,d,y,h,{color:main?0x625e56:slate});
  const sides=[0,90,180,-90];
  for(const a of sides)face(m,0,0,a,()=>{
    const hip=abs(a)===90,x=hip?D:W,z=hip?W:D;
    const eave=q=>[x*q,y+.22*h*q**4-lip,z];
    const n=m.near?(hip?4:6):4;
    const inner=q=>[q*x*.633,y-.753,z*.633];
    for(let i=0;i<n;i++){
      const k=i*2/n-1,l=k+2/n,u=inner(k),v=inner(l);
      const a=eave(k),b=eave(l),c=lift(a,-.169),e=lift(b,-.169);
      if(!m.near){
        m.face(u,v,lift(b,lip),lift(a,lip),0x544039);
        continue;
      }
      m.face(c,e,b,a,0xf9e9cd,TEX.station,rafter);
      m.face(u,v,e,c,0x375446);
      for(let j=0;j<8;j++){
        const p=j/8+.026,q=p+.071;
        m.face(lift(mix(u,v,p),-.05),lift(mix(u,v,q),-.05),
          lift(mix(c,e,q),-.031),lift(mix(c,e,p),-.031),j%2?0x93513a:0x80422e);
      }
      // At close range the ridges are visible above the eaves in profile.
      if(main)for(let k=0;k<7;k++){
        const p=lift(mix(a,b,(k+.5)/7),lip+.018);
        const v=.398,r=h*(.58+.42*v)*v;
        const q=[p[0]*(hip?1-v:1-(W-end)/W*v/.49),y+r+(p[1]-y)*.878,hip?W-(W-end)*v/.49:D*(1-v)];
        if(!hip)q[1]=y+r+(p[1]-y)*.43;
        m.beam(p,q,.099,tint(0x79776e,1+.065*sin(k*8.3)),4);
      }
    }
    if(!hip||!m.near)return;
    for(let i=-4;i<=4;i++){
      const v=1-abs(i)*.095;
      const base=y+h*(.49*(.58+.42*.49)+.22-.113*.49);
      const cap=y+h*(v*(.58+.42*v)+.22-.113*v);
      m.box(D*(1-v)*Math.sign(i),end+.092,i?.091:.163,.07,base-.07,cap-.087,red);
    }
    m.box(0,end,.344,.27,apex-.062,apex+.205,0x59554d);
    m.beam([0,apex+.026,end-.24],[0,apex+.316,end+.152],.11,0x878174);
  });
  const x=.636*W,z=.636*D,b=y-.755;
  m.face([-x,b,z],[x,b,z],[x,b,-z],[-x,b,-z],oak);
  canopy(m,0,0,w+.14,d+.14,b-(main?.61:.66),apex+.314,1.055);
}

// The six-bay hall has plain ties. The shrine uses short green cantilevers
// in three levels, cloud-shaped end plates and corner carvings.
function bracket(m,x,z,y,front){
  for(let i=0;i<3;i++){
    const u=.268+i*.231,h=y+.163*i,w=.42+.176*i;
    course(m,x,z+.366+.143*i,w,.32,h,h+.102,i===1?red:green);
    panel(m,x,z+.393+.143*i,w-.037,h+.005,.093,tie);
    course(m,x,z+u,.161,.12+u,h+.044,h+.158,turquoise);
    panel(m,x,z+u+.017,.196,h+.021,.166,lotus);
    if(front)for(const s of pair){
      m.face([x+s*.068,h+.09,z+u],[x+s*.068,h+.264,z+u+.105],
        [x+s*.068,h+.223,z+u-.27],[x+s*.068,h+.042,z+.07],0xb16739);
    }
  }
}
function finial(m,x,z,y,a){
  face(m,x,z,a,()=>{
    m.beam([0,y,0],[0,y+.401,.787],.161,darkRed,5);
    m.beam([0,y+.412,.655],[0,y+.472,1.097],.155,0x466e51,5);
    m.beam([0,y+.342,.752],[0,y+.36,1.025],.095,0xda9d56);
    m.box(0,.872,.213,.263,y+.44,y+.607,green);
    for(const v of pair){
      m.beam([v*.081,y+.521,.858],[v*.189,y+.804,.542],.057,0xd6af6b);
      m.beam([v*.092,y+.363,.871],[v*.141,y+.346,.64],.052,0xcc8435);
      m.box(v*.112,.926,.042,.065,y+.482,y+.556,0xe4ba7e);
    }
  });
}
function board(m,z,y,n){
  const w=n?1.97:2.47,h=n?.59:.616;
  m.box(0,z,w+.083,.156,y-.04,y+h+.04,0x643425);
  panel(m,0,z+.096,w,y,h,boards[n]);
  course(m,0,z+.14,w+.19,.094,y+h-.015,y+h+.054,0x3d6757);
}
const bays=(w,n)=>Array.from({length:n+1},(_,j)=>w*(j/n-.5));
function column(m,x,z,b,t,r,ornate,open=false){
  if(open)m.rect(x,z,2*r+.05,2*r+.05,t+.611,b);
  if(!m.near){
    if(open)m.disc(x,z,r,b,t,red,5);
    else m.face([x-r,b,z],[x+r,b,z],[x+r,t,z],[x-r,t,z],red);
    return;
  }
  m.ring(x,z,r*1.27,r*1.27,b,r*1.16,r*1.16,b+.14,0x968f82,8);
  m.ring(x,z,r,r,b+.14,r*.926,r*.926,t,red,8);
  m.box(x,z,r*2.09,r*2.09,t-.162,t+.073,ornate?darkRed:oak);
}
function crosspiece(m,w,z,y,n,isMain){
  m.box(0,z,w+.341,.26,y-.104,y+.161,darkRed);
  if(!m.near)return;
  const w0=w/n;
  for(let j=0;j<n;j++){
    panel(m,-w/2+w0*(j+.5),z+.177,w0,y-.097,.234,tie);
    if(isMain)panel(m,-w/2+w0*(j+.5),z+.183,w0,y+.151,.127,tie,0xe5c186);
  }
}
function screen(m,x,z,w,b,h,main){
  const r=w*.5;
  course(m,x,z+.098,w,.124,b,b+h,main?0x35564d:green);
  panel(m,x,z+.118,w-.027,b+.037,h-.066,lattice[main?0:1]);
  for(const s of pair)course(m,x+s*(r-.022),z+.136,.045,.042,b+.029,b+h-.026,main?0x40877b:0x70a492);
  if(main)course(m,x,z+.15,w,.049,b+.219*h,b+.219*h+.044,0x538b72);
}
function hall(m,main){
  const w=main?9:15,d=main?6:7.45,n=main?3:6,b=main?1.28:.34;
  const cap=b+(main?2.474:2.791),eave=cap+(main?1.457:1.044);
  const eaveW=w+(main?4.31:3.88),eaveD=d+(main?4.43:3.88);
  const shaft=main?.205:.173,cream=main?0xe3c098:0xf0d5ad;
  const W=w/2,D=d/2;
  m.rect(0,0,w+2*shaft+.034,d+2*shaft+.034,eave+.2);
  if(main)m.rect(0,0,w+1.737,d+1.737,eave,cap-.29);
  if(main)m.rect(0,0,w+1.211,d+1.211,eave,cap-.448);
  m.box(0,0,w,d,b,cap+.221,cream);
  m.box(0,0,w+.367,d+.367,cap+.206,eave-.374,main?0x64382c:green);
  for(const a of [0,180,90,-90])face(m,0,0,a,()=>{
    const side=abs(a)===90,back=a===180,front=a===0;
    const span=side?d:w,z=side?W:D,count=side?(main?2:3):n;
    const grid=bays(span,count),step=span/count;
    for(let i=0;i<count;i++){
      const left=grid[i],x=left+step*.5,right=grid[i+1];
      if(m.near)column(m,left,z,b,cap,shaft,main);
      else course(m,left,z+shaft*.84,shaft*1.85,shaft,b,cap,red);
      if(main&&m.near) {
        bracket(m,left,z,cap+.131,front||side);
        if(!back)for(const s of pair)bracket(m,x+s*step*.167,z,cap+.14,front);
        else bracket(m,x,z,cap+.14,false);
      }
      const door=front&&(main||i>0&&i<count-1),h=cap-b-.265;
      if(!m.near){
        if(door)m.face([left+shaft,b+.182,z+.06],[right-shaft,b+.182,z+.06],
          [right-shaft,b+h,z+.06],[left+shaft,b+h,z+.06],main?0x335d53:0x628a7b);
        continue;
      }
      const g=step-2*shaft;
      course(m,x,z+.112,g,.145,b+.075,b+.18,darkRed);
      course(m,x,z+.074,step-.11,.109,b+h+.088,b+h+.174,darkRed);
      if(door){
        const k=main?4:2,ht=main?h-.13:h-.621;
        for(let j=0;j<k;j++)screen(m,x+g*((j+.5)/k-.5),z,g/k-.046,b+.175,ht,main);
        if(!main){
          course(m,x,z+.115,g,.069,b+h-.43,b+h-.331,darkRed);
          for(const s of pair)panel(m,x+s*g*.25,z+.081,g*.49,b+h-.315,.35,lattice[1]);
        }
        for(const v of pair){
          m.box(x+v*.079,z+.16,.047,.059,b+1.15,b+1.223,0x452d25);
          m.box(x+v*(g*.5+.015),z+.094,.068,.083,b+.167,b+h+.083,darkRed);
        }
      }else{
        const doorSide=side&&i===(a===90?count-1:0),dir=Math.sign(a);
        if(main){
          const split=doorSide?x+dir*.242:x;
          course(m,split,z+.081,.072,.064,b+.18,b+h,red);
          if(!doorSide)course(m,x+step*.33,z+.081,.072,.064,b+.18,b+h,red);
          course(m,x,z+.071,g,.08,b+h*.54,b+h*.54+.081,red);
          if(doorSide)screen(m,x+dir*(step*.5-shaft-.486),z,.936,b+.17,h-.098,true);
        }else if(doorSide)screen(m,x,z,1.035,b+.16,h-.08,false);
        else{
          const h0=b+.981;
          course(m,x,z+.104,g,.1,h0-.083,h0,red);
          course(m,x,z+.093,g,.1,h0+.802,h0+.885,darkRed);
          for(const v of pair){
            const d=x+v*g*.148;
            panel(m,d,z+.066,g*.294,h0,.79,lattice[1]);
            course(m,x+v*g*.301,z+.085,.039,.082,h0,h0+.814,red);
          }
        }
        if(side)for(let j=1;j<=2;j++){
          const r=left+step*j/3;
          m.disc(r,z+.07,.034,b+.073,b+.143,0x544034,5);
        }
      }
      if(!main){
        course(m,x,z+.168,step-.13,.134,cap+.066,cap+.34,green);
        panel(m,x,z+.184,step-.217,cap+.087,.236,tie);
      }
    }
    crosspiece(m,span,z,cap,count,main);
    if(main&&m.near)finial(m,-span/2,z,cap+.163,-45);
    if(front&&main&&m.near)board(m,z+.943,cap+.041,0);
    if(m.near)course(m,0,z+.483,span+.896,.319,eave-.825,eave-.661,green);
  });
  tiledRoof(m,eaveW,eaveD,eave,main?2.07:2.075,main);
}

// The gallery is approached from the hillside at the back. Directly
// beneath the boards is another accessible area between the low columns.
const lower=-4.752,deck=-1.71;
function rail(m,x,z,w,b,n){
  m.rect(x,z,w+.041,.166,b+.846,b-.069);
  m.box(x,z,w,.15,b+.739,b+.821,red);
  m.box(x,z,w,.091,b+.107,b+.303,red);
  if(!m.near)return;
  panel(m,x,z+.064,w,b+.119,.172,balcony);
  face(m,x,z,180,()=>panel(m,0,.062,w,b+.12,.171,balcony));
  for(const u of bays(w,n)){
    const q=x+u;
    m.box(q,z,.083,.101,b+.027,b+.752,chalk);
    m.box(q,z,.122,.135,b+.15,b+.347,0xeee2c7);
    course(m,q,z+.053,.123,.064,b+.659,b+.741,green);
  }
}
function pogwang(m){
  const w=7.8,d=5.6,W=w/2,D=d/2,h=deck+2.658;
  const r=.206,fw=9.72,fd=7.34,f=fd*.5;
  m.loft(0,0,fw,fd,deck,deck-.542);
  m.box(0,0,fw,fd,deck-.267,deck,0x99503a);
  m.face([-fw*.5,deck-.267,f],[-fw*.5,deck-.267,-f],
    [fw*.5,deck-.267,-f],[fw*.5,deck-.267,f],0x733c29);
  if(m.near){
    for(let j=-9;j<=9;j++){
      const z=j*.378;
      m.face([-fw*.5,deck+.016,z],[fw*.5,deck+.016,z],
        [fw*.5,deck+.016,z-.343],[-fw*.5,deck+.016,z-.343],tint(0x9e6444,.99+.036*cos(j*7.61)));
    }
    // Splitting the overhead blockers catches steep third-person views.
    canopy(m,0,0,fw+.12,fd+.12,deck-.973,deck-.016,.738);
    for(const x of bays(w,3))m.box(x,0,.224,fd-.06,deck-.534,deck-.272,oak);
    for(const z of [-D,0,D])m.box(0,z,fw-.122,.185,deck-.453,deck-.291,0x773424);
    for(const x of bays(w,3))m.box(x,0,.21,d+.371,h+.12,h+.81,green);
    for(const z of [-D,0,D])m.box(0,z,w+.687,.212,h+.063,h+.537,darkRed);
    canopy(m,0,0,10.718,8.58,deck+1.979,h+.89,.72);
  }
  for(const a of [0,180,90,-90])face(m,0,0,a,()=>{
    const side=abs(a)===90,span=side?d:w,z=side?W:D,n=side?2:3;
    const p=bays(span,n);
    for(let i=0;i<n;i++){
      const x=p[i];
      column(m,x,z,deck,h,r,true,true);
      column(m,x,z,lower,deck-.434,.226,false,true);
      if(m.near){
        bracket(m,x,z,h+.153,true);
        if(!side)bracket(m,x+.5*span/n,z,h+.15,false);
      }
    }
    if(m.near){
      finial(m,-span/2,z,h+.135,-45);
      if(!a)board(m,z+.938,h-.161,1);
    }
    crosspiece(m,span,z,h,n,true);
    if(a===180){
      for(const s of pair)rail(m,s*2.997,f-.064,3.564,deck,4);
    }else if(side)rail(m,0,fw*.5-.043,fd-.334,deck,8);
    else rail(m,0,f-.047,fw-.166,deck,11);
  });
  m.box(0,0,w+.363,d+.372,h+.296,h+.752,green);
  tiledRoof(m,12.014,9.728,h+1.174,2.214,true);
}

// Beyond the stairs the bank rises from the path. The square seat at
// the side of the shrine carries the small sloping information stone.
function gardens(m){
  for(const [x,z,y,h,a,b]of [
    [-13.752,3.8,0,8.21,1.63],[-17.233,.89,0,10.11,4.12],[-19.899,4.258,0,8.35,3.89],
    [-16.879,8.092,0,7.992,2.73],[-7.81,-5.28,.94,9.28,4.68],
    [8.145,-4.91,.94,8.28,5.2],[7.89,3.294,.94,6.561,5.384,true],
    [-17.171,27.752,0,6.82,2.45,true],[-21.96,28.03,0,4.91,3.75,true],
    [4.227,27.136,0,6.932,.889,true],[6.727,23.465,0,6.37,1.1,true],
    [2.316,28.055,0,5.052,.023],[-13.805,42.307,lower,6.65,3.4],
    [7.212,39.757,lower,9.02,.842],[-14.435,38.115,lower,5.412,2.04],
  ])pine(m,x,z,y,h,a,b);
  if(!m.near)return;
  for(const a of [-3.171,2.97]){
    m.rect(a,6.861,.551,.431,.512);
    m.foliage(()=>crown(m,a,6.861,-.131,.42,.39,.72,0x657631));
  }
  face(m,4.899,6.632,-2,()=>{
    m.rect(0,0,1.484,.516,.801);
    course(m,0,.255,1.481,.512,0,.181,0xa59e8b);
    m.box(0,0,1.35,.233,.176,.771,0xbcb4a0);
    course(m,0,.148,1.274,.052,.222,.732,0xcfc6af);
    const rng=generator(61);
    for(let i=0;i<6;i++)for(let j=0;j<5;j++){
      const x=-.461+.203*j,y=.298+.064*i;
      m.face([x,y,.166],[x+.103+rng()*.087,y,.166],[x+.145,y+.025,.166],[x,y+.025,.166],0x958770);
    }
  });
  m.box(6.1,6.621,.194,.134,0,.87,0xc1b6a2);
  m.rect(6.1,6.621,.257,.215,.893);
}
function cornerBanks(m){
  // The grass slopes in front of the six-bay hall flank the central
  // stair. End the left bank before the side approach from the road.
  for(const [l,r] of [[-24.984,-11.792],[-8.702,-2.98],[.02,9.61]]){
    const b=deck-.038;
    m.face([l,b,32.512],[r,b,32.512],[r,-.013,28.907],[l,-.013,28.907],0x829347);
    for(const x of [l,r])m.tri([x,b,32.512],[x,-.013,28.907],[x,b,28.907],0x718444);
    m.face([l,lower-.31,32.512],[r,lower-.31,32.512],[r,b,32.512],[l,b,32.512],
      0xf0e6ca,TEX.station,fieldstone);
    m.rect((l+r)/2,30.705,r-l,3.61,-.04);
  }
  const x=-1.48;
  for(const s of pair) {
    const a=x+4.961*s;
    m.rect(a,34.264,1.043,3.665,deck+.786);
    if(m.near){
      for(let j=0;j<5;j++){
        const z=32.966+j*.62;
        m.foliage(()=>crown(m,a,z,deck-.231,.49,.61,.97,0x637944));
      }
    }
    const u=x+s*2.032;
    m.rect(u,35.613,1.213,.689,deck+.682,deck-.051);
    if(m.near)crown(m,u,35.67,deck-.15,.71,.362,.883,0x466535);
  }
  // Hillside soils cut away behind the ridge. A low stone course closes
  // the back of the platform without raising the adjoining map terrain.
  const c=-7.92,w=35.45;
  m.rect(c,-6.634,w,.493,1.61);
  m.box(c,-6.634,w,.51,-1.5,1.617,0x908b75,TEX.stone,1.04,.39);
  const l=c-w/2,r=c+w/2;
  m.face([l,1.559,-6.739],[r,1.559,-6.739],[r,2.186,-14.422],[l,2.186,-14.422],0x66723d);
  m.rect(c,-10.594,w,7.69,2.188);
  for(const x of [l,r])m.face([x,-1.6,-6.739],[x,-1.6,-14.422],
    [x,2.186,-14.422],[x,1.559,-6.739],0x697543);
  m.face([l,2.186,-14.422],[r,2.186,-14.422],[r,-1.6,-14.422],[l,-1.6,-14.422],0x728149);
}

// Forest above the retaining stones and on either side of the clearing.
// Only deciduous clusters belong to the separate seasonal vertex range.
function woodline(m){
  const unit=generator(1682);
  const cluster=(x,z,b,h,leaf)=>{
    const unit=generator(round((x+35)*173+z*511));
    const color=leaf?0x607d39:0x32553e,k=h*.611;
    const top=[x+(unit()-.5)*1.317,b+h-.69,z+(unit()-.5)*1.317];
    if(leaf)leaflessWood(m,[x,b-.53,z],mix([x,b,z],top,.755),h,.367*h,x,h*.043,0x5f4035,true);
    else m.beam([x,b-.53,z],top,h*.041,0x5f4035,4);
    m.rect(x,z,.461,.461,b+h*.79);
    m.rect(x,z,h*1.116,h*1.116,b+h,b+h*.157);
    if(!m.near){
      const draw=()=>crown(m,x,z,b+h*.277,h*.41,h*.36,h*.813,color,5);
      if(leaf)m.foliage(draw);else draw();
      return;
    }
    const parts=[];
    for(let j=0;j<6;j++){
      const a=j*2.42+x,d=h*(.142+.092*unit());
      const y=b+k+h*.062*(j-2.39),p=[x+cos(a)*d,y,z+sin(a)*d];
      if(!leaf)m.beam([x,y-h*.194,z],p,h*.025,0x644333);
      parts.push([...p,h*(.263+.103*unit())]);
    }
    parts.push([...top,h*.254]);
    const draw=()=>{
      for(const [x,y,z,d]of parts){
        const p=leaf?1.52:.93;
        crown(m,x,z,y-p*d*.42,d,d*.87,d*p,tint(color,.86+.29*unit()),6);
      }
    };
    if(leaf)m.foliage(draw);else draw();
  };
  for(let i=0;i<12;i++){
    const x=-24.58+i*3.023;
    cluster(x,-8.28-unit()*4.51,1.492,9.445+unit()*3.042,i%3!==0);
  }
  for(const s of pair)for(const [z,y]of [[-3,-.3],[3,-.43],[8.5,-1.41],[13,-2.81],
    [16.5,-3.47],[20,-4.32],[25,-4.83],[29,-5.1],[34,-5.12],[38,-5.18]]){
    const x=s<0?-31.47-unit()*1.73:15.83+unit()*2.211;
    cluster(x,z+unit(),y,6.13+unit()*3.38,unit()<.52);
  }
  if(!m.near)return;
  for(const q of [-1,1])for(let i=0;i<12;i++){
    const x=q<0?-25.617:9.852,z=7.24+i*1.852;
    const foot=-(z-6.272)*.242;
    m.rect(x,z,1.209,2.631,1.275);
    m.box(x,z,.345,1.853,foot,.172,0x898672);
    m.foliage(()=>crown(m,x,z,.059,.631,1.305,.86+.353*unit(),0x677b42,7));
  }
  const grit=generator(67);
  for(let i=0;i<202;i++){
    const x=-23+31.83*grit(),z=8.31+20.17*grit(),t=.094+grit()*.22;
    m.tri([x,.023,z],[x+t,.022,z+.022],[x+.75*t,.024,z+.106],grit()>.5?0xc5b296:0xdac6a6);
  }
}

export function pukchongKwangje(m){
  // OSM w674164422, w674164421 and w674164420 share one downhill axis.
  terrace(m,-7.88,11.25,35.34,35.30,-5.37,0,0xd1bda0,true,true);
  terrace(m,-.47,-.08,20.46,12.56,-.081,.94,0xc7b699,false);
  terrace(m,0,0,12.54,9.45,.914,1.28,0xd7c6ab,false);
  stair(m,0,6.201,2.873,5,.375,0,.94);
  stair(m,0,4.727,1.934,2,.327,.94,1.28);
  hall(m,true);
  face(m,-14.31,20.79,0,()=>{
    terrace(m,0,0,18.617,10.45,-.093,.34,0xdac4a1,false);
    stair(m,0,5.227,2.093,2,.297,0,.34);
    hall(m,false);
  });
  // The two access levels remain independent under the pavilion.
  terrace(m,-3.26,40.18,24.92,8.92,lower-.914,lower,0xadad7d);
  terrace(m,-1.48,34.27,9.92,3.516,lower-.28,deck,0xc9b290);
  stair(m,-1.48,28.9,2.998,10,.361,deck,0);
  stair(m,-10.23,28.901,3.02,27,.365,lower,0);
  cornerBanks(m);
  face(m,-1.48,39.7,0,()=>pogwang(m));
  gardens(m);
  woodline(m);
}

// The southern arc of 五國城址, way 1188696876. Interpolate along its
// measured plan. The last columns sample the local game terrain and the
// cross slope, both relative to the site datum of 595 m.
const trace=[
  [-127.23,-12.9,-4.563,-0.095],
  [-120.78,-9.51,-4.198,-0.086],
  [-112.47,-8.32,-3.518,-0.079],
  [-104.16,-7.14,-2.843,-0.055],
  [-95.85,-5.96,-2.156,-0.057],
  [-87.54,-4.78,-1.805,-0.074],
  [-79.23,-3.59,-1.592,-0.071],
  [-70.93,-2.41,-1.351,-0.078],
  [-62.62,-1.23,-1.16,-0.081],
  [-54.31,-0.05,-0.89,-0.081],
  [-49.03,-2.99,-0.536,-0.092],
  [-43.76,-5.93,-0.223,-0.1],
  [-35.47,-7.79,0.126,-0.105],
  [-27.19,-9.64,0.499,-0.124],
  [-21.65,-6.91,0.306,-0.125],
  [-16.11,-4.18,0.127,-0.125],
  [-10.57,-1.45,-0.121,-0.165],
  [-3.94,-0.54,-0.575,-0.175],
  [2.7,0.37,-1.084,-0.182],
  [9.33,1.28,-1.592,-0.182],
  [14.47,-0.79,-1.418,-0.188],
  [19.62,-2.86,-1.233,-0.188],
  [24.94,-8.68,-0.746,-0.033],
  [30.27,-14.51,-0.957,-0.025],
  [35.59,-20.34,-1.029,-0.036],
  [40.91,-26.17,-1.356,-0.08],
  [46.24,-32,-1.674,-0.095],
  [51.56,-37.82,-1.811,-0.089],
  [59.71,-39.61,-2.987,0.118],
  [67.79,-38.83,-4.103,0.097],
  [75.88,-38.06,-5.155,0.093],
  [83.97,-37.28,-6.218,0.059],
  [92.06,-36.51,-7.201,0.021],
  [99.47,-37.12,-8.031,-0.005],
  [106.89,-37.73,-8.625,-0.031],
  [114.3,-38.33,-9.233,-0.049],
  [121.72,-38.94,-9.571,-0.059],
  [129.13,-39.55,-10.015,-0.103],
  [136.55,-40.16,-10.469,-0.096],
];
const chips=[0x9d9989,0xb4aa94,0x948d80,0x827f73,0xa8a092,0x9c998f,0x887e6f];
const first=trace[0][0],last=trace[trace.length-1][0];
const slitL=-16.422,slitR=-15.863;
const gap=1.98;
function ridge(x){
  let j=1;
  while(j<trace.length-1&&trace[j][0]<x)j++;
  const a=trace[j-1],b=trace[j];
  return mix(a,b,(x-a[0])/(b[0]-a[0]));
}
function ledge(x){
  const [u,z,b,g]=ridge(x),v=ridge(x-1.6),w=ridge(x+1.6);
  const dx=w[0]-v[0],dz=w[1]-v[1],h=hypot(dx,dz);
  const nx=-dz/h,nz=dx/h;
  const slope=(w[2]-v[2]-g*dz)/dx;
  // Uncertain broken sections follow the silhouette of the surviving
  // photographs. No gatehouse or conjectural continuous parapet is added.
  const a=min(1,(x-first)/13.46,(last-x)/17.84);
  const edge=min(1,(abs(x)-gap)/6.2);
  const fall=1-.64*Math.exp(-(((x+61.2)/5.02)**2))-.37*Math.exp(-(((x-37.7)/7.11)**2));
  const y=3.632+.316*sin(.186*x+.3)+.476*cos(.063*x+.451)+.098*sin(x*1.21);
  const height=.428+(y-.428)*a*fall*(.177+.823*edge);
  const width=1.06+.083*cos(.411*x)+.045*sin(.932*x);
  return {u,z,b,height,width,nx,nz,grade:nx*slope+nz*g};
}
function masonry(s,side,h,relief=0){
  const w=side*(s.width-.317*min(1,max(0,h/s.height))+relief);
  return [s.u+w*s.nx,s.b+h,s.z+w*s.nz];
}
function grit(m,q,dx,dz,r,h,a,c){
  // An embedded irregular angular stone. Most of the cluster lies below
  // grade so only the rough top and the split edges rise from the trail.
  const point=(v,i,y)=>{
    const p=a+i*TAU/5,t=r*v*(1+.13*cos(3.461*i+a));
    return [q[0]+dx+t*cos(p),q[1]+y,q[2]+dz+t*.709*sin(p)];
  };
  const tip=[q[0]+dx+r*.15,q[1]+h,q[2]+dz-r*.105];
  for(let i=0;i<5;i++){
    const p=point(.793,i,h*(.48+.121*cos(i+a)));
    const t=point(.793,(i+1)%5,h*(.48+.121*cos((i+1)%5+a)));
    m.face(point(1,(i+1)%5,-.248),point(1,i,-.248),p,t,tint(c,.827+.048*sin(3*i)));
    m.tri(p,t,tip,tint(c,1+.094*cos(i+a)));
  }
}

// Broad end faces and narrow stone wedges produce the broken profile.
// Joints in a run are intentionally staggered at each change of course.
function splitBlock(m,a,b,c,d,dir,tone,s){
  const project=(v,w,h=0)=>[v[0]+dir[0]*w,v[1]+h,v[2]+dir[1]*w];
  const p=project(a,s*.76),q=project(b,s),r=project(c,s*.731,-.026),t=project(d,s*.807,-.015);
  const face=patch(191+19*(s-.05),135+27*(1-3.11*s),53,32);
  m.face(p,q,r,t,tone,TEX.station,face);
  m.face(t,r,c,d,tint(tone,.945));
  m.face(b,c,r,q,tint(tone,.486));
  m.face(a,p,t,d,tint(tone,.535));
}
function courses(m,l,r,side,rng,n){
  // Wind the same joint past the boundaries of the underlying wall
  // sections. Each row has its own spacing and uneven fracture plane.
  function edge(x,j,k){
    if(j===0)return 0;
    if(j===n)return 1;
    return (j+.247*sin(j*3.54+4.112*x)+.139*cos(2.715*x-j*1.19)+k)/n;
  }
  for(let j=0;j<n;j++){
    let x=l;
    while(x<r-.1){
      const w=j===0||j===1?.894:.688;
      const span=w*(.521+rng()*.957),next=x+span>r-.293?r:x+span;
      const inset=.019+rng()*.012;
      const u=x+inset,v=next-.014,p=min((next-x)*.41,.179);
      const qa=x<l+.05?0:p*(rng()-.46),qb=next>r-.05?0:p*(rng()-.54);
      const U=ledge(u),V=ledge(v),S=ledge(u+qa),T=ledge(v+qb);
      const base=masonry(U,side,edge(u,j,.018)*U.height);
      const last=masonry(V,side,edge(v,j,.023)*V.height);
      const cap=masonry(S,side,edge(S.u,j+1,-.023)*S.height);
      const other=masonry(T,side,edge(T.u,j+1,-.035)*T.height);
      const color=chips[Math.floor(rng()*chips.length)];
      const relief=(j?.105:.168)+rng()*.127;
      splitBlock(m,base,last,other,cap,[side*U.nx,side*U.nz],tint(color,1.117),relief);
      x=next;
    }
  }
}
function openingTrim(m,side){
  const a=ledge(slitL),b=ledge(slitR);
  const rng=generator(side<0?1136:32516);
  for(const [lo,hi,n]of [[0,1.661,5],[2.166,min(a.height,b.height),6]]){
    for(let j=0;j<n;j++){
      const u=lo+j*(hi-lo)/n,v=lo+(j+1)*(hi-lo)/n;
      const l=masonry(a,side,u),r=masonry(b,side,u);
      splitBlock(m,l,r,masonry(b,side,v-.023),masonry(a,side,v-.029),
        [side*a.nx,side*a.nz],tint(chips[(j+2)%7],1.127),.129+.094*rng());
    }
  }
}
function topCourse(m,l,r,rng){
  const A=ledge(l),B=ledge(r),length=hypot(l-r,A.z-B.z);
  const n=max(1,round(length/(abs(l)<42?.663:1.204)));
  for(let i=0;i<n;i++){
    const x=l+(r-l)*(i+.007)/n,t=l+(r-l)*(i+.983)/n;
    const p=ledge(x),q=ledge(t);
    const c=chips[Math.floor(rng()*chips.length)];
    const a=masonry(p,-1,p.height-.122,.025),b=masonry(p,1,p.height-.094,.075);
    const d=masonry(q,-1,q.height-.138,.075),e=masonry(q,1,q.height-.083,.042);
    const h=.047+rng()**2*.238;
    const P=masonry(p,-1,p.height+h*.91,-.061),Q=masonry(p,1,p.height+h*.73,-.047);
    const R=masonry(q,1,q.height+h*.63+.032,-.14),S=masonry(q,-1,q.height+h+.036,-.072);
    m.face(a,b,Q,P,tint(c,.697));m.face(b,e,R,Q,c);
    m.face(e,d,S,R,tint(c,.701));m.face(d,a,P,S,tint(c,.889));
    m.face(P,Q,R,S,tint(c,1.09));
    if(abs(x)<34&&rng()<.21)grit(m,mix(mix(P,Q,.37),mix(R,S,.5),.524),0,0,.19+rng()*.178,.14+rng()*.109,rng()*PI,c);
  }
}
function ridgeWall(m,x1,x2,rng){
  // One opening passes through the full wall in both directions.
  const aperture=x1===slitL&&x2===slitR;
  const a=ledge(x1),b=ledge(x2),h1=a.height,h2=b.height;
  const length=hypot(a.u-b.u,a.z-b.z),nearFocus=abs(x1)<41.5;
  const tones=[0xf1efeb,0xe2ddd6,0xecebe4,0xf8f3eb];
  const lip=1.662,lintel=2.166;
  const footA=-.75-abs(a.grade)*1.49,footB=-.75-abs(b.grade)*1.49;
  const outline=[];
  for(const side of pair) {
    const A=masonry(a,side,footA),B=masonry(b,side,footB);
    const D=masonry(a,side,h1),C=masonry(b,side,h2);
    const uv=min(178,181*length/6.5);
    const tinting=abs(x1)<26?0x978e85:tones[Math.floor(rng()*4)];
    const cut=patch(4+(180-uv)*rng(),136,uv,115);
    const pos=(l,r,low,high)=>{
      if(!m.near)m.face(l,r,high,low,0x918a7c);
      else m.face(l,r,high,low,tinting,TEX.station,cut);
    };
    if(aperture){
      pos(A,B,masonry(a,side,lip),masonry(b,side,lip));
      pos(masonry(a,side,lintel),masonry(b,side,lintel),D,C);
    }else pos(A,B,D,C);
    if(side===1)outline.push(plan(B),plan(A));
    else outline.push(plan(A),plan(B));
    if(!m.near)continue;
    if(length<.65)continue;
    const count=round(length*(nearFocus?.673:.288));
    for(let i=0;i<count;i++){
      const s=ledge(x1+(x2-x1)*(.053+.9*rng()));
      const radius=.19+.269*rng();
      const distance=(s.width+.179+radius*(rng()-.127))*side;
      const q=[s.u+s.nx*distance,s.b+s.grade*distance-.089,s.z+s.nz*distance];
      grit(m,q,0,0,radius,radius*(.6+rng()),rng()*PI,chips[Math.floor(rng()*chips.length)]);
    }
  }
  m.block(outline,max(a.b+h1,b.b+h2)+.213);
  const A=masonry(a,-1,h1),B=masonry(b,-1,h2);
  const D=masonry(a,1,h1),C=masonry(b,1,h2);
  m.face(A,B,C,D,0x988e7e);
  if(m.near)topCourse(m,x1,x2,rng);
  if(aperture){
    for(const s of [a,b]){
      m.face(masonry(s,-1,lip),masonry(s,1,lip),masonry(s,1,lintel),masonry(s,-1,lintel),0x5c5447);
    }
    for(const v of [lip,lintel]){
      m.face(masonry(a,-1,v),masonry(b,-1,v),masonry(b,1,v),masonry(a,1,v),v===lip?0x837969:0x594d40);
    }
  }
}
function stoneRuin(m,x,sign,rng){
  const s=ledge(x),h=s.height;
  // Broken returns taper into heaps at the two ends and at the breach.
  m.face(masonry(s,1,-.94),masonry(s,-1,-.94),masonry(s,-1,h),masonry(s,1,h),0xf8eadc,TEX.station,fieldstone);
  m.rect(x+sign*.168,s.z,.894,2.27,s.b+h+.283);
  if(!m.near)return;
  const n=abs(x)>100?7:14;
  for(let j=0;j<n;j++){
    const off=(rng()-.5)*2.092,size=.168+rng()*.21;
    const z=s.z+s.nz*off,dx=sign*(.058+rng()*.518);
    const a=[s.u+s.nx*off+dx,s.b+off*s.grade+(.84*h)*(1-j/n),z];
    grit(m,a,0,0,size,size*1.105,rng()*PI,chips[j%chips.length]);
  }
}
function brush(m,rng,x,side){
  const p=ledge(x),d=side*(1.32+rng()*.69);
  const u=p.u+p.nx*d,z=p.z+p.nz*d,b=p.b+p.grade*d-.134;
  const a=rng()*PI;
  for(let j=0;j<6;j++){
    const k=a+j*2.39996,h=.283+.461*rng(),c=j%2?0x817745:0x777b41;
    const q=cos(k),r=sin(k);
    m.tri([u+q*.17-r*.071,b,z+r*.17+q*.071],[u+q*.17+r*.071,b,z+r*.17-q*.071],
      [u+q*h*.712,b+h,z+r*h*.712],tint(c,.927+.172*rng()));
  }
}
function hillside(m){
  // Low scrub grows in uneven patches beside the ridge. Each root is
  // fitted to the decoded ground and kept away from the two footpaths.
  const rng=generator(1188696);
  const shrubs=[
    [-16,-25,1.24],[-21,-22,1.584],[6,-15,.769],[23,6,-3.034],
    [-10,14,-2.847],[-47,13,-2.253],[-49.4,11.5,-2.039],
    [-36.4,-26,1.31],[-27.8,-24,1.454],[-10,-21,1.606],
    [31,-32,-.618],[24,-34,-.451],[9,-24,.358],[15,-26.8,-.022],
    [-26,10,-2.036],[-36,13.6,-2.453],[-29.7,7,-1.6],[-54.2,11.1,-1.898],
  ];
  m.foliage(()=>{
    for(const [x,z,y]of shrubs){
      const a=rng()*PI,h=.62+rng()*.65;
      for(let i=-2;i<=2;i++){
        const f=(1-abs(i)*.144)*(.926+rng()*.221);
        const u=x+.604*i*cos(a),v=z+.604*i*sin(a);
        crown(m,u,v,y-.49,.767*f,.571*f,.49+h*f,tint(0x63713c,.907+.212*rng()),5);
      }
    }
  });
}
export function hoeryongUndu(m){
  const rng=generator(476);
  // Keep the OSM alignment at every bend. The section is a fragment of
  // the south wall, with the two exposed faces stepping down the ridge.
  if(m.near)for(const side of pair){
    const relief=generator(side===1?374:1749);
    courses(m,-27.19,slitL,side,relief,14);
    openingTrim(m,side);
    courses(m,slitR,-7.9,side,relief,12);
    courses(m,-7.9,-gap,side,relief,8);
    courses(m,gap,7.4,side,relief,8);
    courses(m,7.4,14.47,side,relief,14);
    courses(m,14.47,side===1?24.94:18.8,side,relief,13);
  }
  for(const [x0,x1]of [[first,-gap],[gap,last]]){
    const anchors=[x0,...trace.map(q=>q[0]).filter(x=>x>x0&&x<x1),x1];
    if(x0<0){
      const drop=anchors.findIndex(x=>x>slitL);
      anchors.splice(drop,1,slitL,slitR);
    }
    for(let i=1;i<anchors.length;i++){
      const l=anchors[i-1],r=anchors[i];
      const w=hypot(r-l,ridge(r)[1]-ridge(l)[1]);
      const n=Math.ceil(w/(m.near?(abs(l)<32?2.531:4.89):7.468));
      const u=j=>j===0?l:j===n?r:l+(r-l)*j/n;
      for(let j=0;j<n;j++)ridgeWall(m,u(j),u(j+1),rng);
    }
    stoneRuin(m,x0,-1,rng);stoneRuin(m,x1,1,rng);
    if(m.near)for(let x=x0+.353;x<x1;x+=.797+rng()*1.334)brush(m,rng,x,rng()>.39?1:-1);
  }
  if(m.near)hillside(m);
}
