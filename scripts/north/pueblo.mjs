// Moored museum exhibit on the Pothong. Local -X points towards the bow,
// +Z towards the quay. The landings are tied to the adjoining river walk.
// The OSM outline fixes the length and heading. The bow rake, stern flare
// and superstructure are estimates from views taken between 2013 and 2019.
import { sin, cos, PI, TAU, min, max, hypot, round, mix, tint, TEX } from './model-kit.mjs';

const both=[-1,1],art=TEX.arch;
const hull=0x969fa8,light=0xb1b8be,iron=0x59636e,dark=0x28303a,waterline=0x522c29;
const rim=0xd3d4cc,rope=0xc7c1ac,coal=0x202429,canvas=0xd2cfc2;
const floor=3.46,upper=6.11,walk=1.78;
const up=([x,y,z],h)=>[x,y+h,z];
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
function patch(x,y,w,h){
  return [uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
}
const mark=patch(3,3,250,76),name=patch(4,84,158,30),panes=patch(173,84,78,62);
const eye=patch(5,121,42,42),screen=patch(49,123,34,37),slots=patch(87,123,78,36);
const paving=patch(3,167,80,86),steel=patch(89,166,75,86);
const tread=patch(173,155,78,41),water=patch(173,205,78,47);
const crop=(q,u,v)=>[mix(q[0],q[1],u),mix(q[0],q[1],v),mix(q[3],q[2],v),mix(q[3],q[2],u)];
function panel(m,x,z,w,y,t,q,col=0xffffff){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],col,art,q);
}
function cap(m,x,z,w,d,h,c,q){
  const a=x-w/2,b=x+w/2,u=z+d/2,v=z-d/2;
  m.face([a,h,u],[b,h,u],[b,h,v],[a,h,v],c,q?art:0,q);
}
// A single flat face is enough for narrow strips under the canopy and
// for slack chain along the rail. Leave at least one packed vertex step.
function strip(m,a,b,w,c){
  m.face(up(a,-w/2),up(b,-w/2),up(b,w/2),up(a,w/2),c);
}
function cable(m,a,b,sag,thick,c,n=6){
  const point=i=>{
    const t=i/n;
    return up(mix(a,b,t),-4*sag*t*(1-t));
  };
  for(let j=0;j<n;j++){
    const p=point(j),q=point(j+1);
    if(thick>.041)m.beam(p,q,thick,c);
    else strip(m,p,q,thick,c);
  }
}
function rails(m,p,q,n,h=1,color=light,wire=false){
  const p1=up(p,h),q1=up(q,h);
  if(!m.near){
    strip(m,p1,q1,.072,color);
    const k=max(1,round(n/3)),dt=.036/hypot(q[0]-p[0],q[2]-p[2]);
    for(let i=0;i<k;i++){
      const a=mix(p,q,i/k-dt),b=mix(p,q,i/k+dt);
      m.face(a,b,up(b,h),up(a,h),color);
    }
    return;
  }
  if(wire)cable(m,p1,q1,.094,.035,iron);
  else m.beam(p1,q1,.054,color);
  for(let i=0;i<n;i++){
    const v=mix(p,q,i/n),t=mix(p,q,(i+1)/n);
    m.beam(v,up(v,h+.053),.046,color);
    for(const r of [.324,.671]){
      const a=up(v,h*r),b=up(t,h*r);
      if(wire)cable(m,a,b,.14,.031,iron,4);
      else strip(m,a,b,.035,color);
    }
  }
}
function railEnd(m,p,h=1){
  if(m.near)m.beam(p,up(p,h+.056),.05,light);
}
function circle(m,x,y,z,r,c,n=10){
  const p=k=>[x+r*cos(k*TAU/n),y+r*sin(k*TAU/n),z];
  for(let i=0;i<n;i++)m.tri(p(i),p(i+1),[x,y,z],c);
}
function lifebuoy(m,x,z,y,r=.34){
  if(!m.near)return;
  const p=(k,u,d)=>[x+r*u*cos(k*PI/8),y+r*u*sin(k*PI/8),z+d];
  for(let i=0;i<16;i++){
    const a=p(i,1,0),b=p(i+1,1,0),c=p(i+1,.603,0),d=p(i,.603,0);
    const e=p(i,.83,.065),f=p(i+1,.83,.065),cord=i%4===2;
    m.face(a,b,f,e,cord?0xc3bdae:0xb3472d);
    m.face(c,d,e,f,cord?0xb2a790:0x98321f);
    m.face(a,b,p(i+1,1,-.088),p(i,1,-.088),0x762e22);
    m.face(c,d,p(i,.603,-.088),p(i+1,.603,-.088),0x7b3126);
  }
}

// Half breadths along the rubbing strip. The museum photographs distinguish
// a raked stem from a broad, rounded transom. The chart outline rounds both.
const sections=[
  [-26.82,.082],[-25.64,.706],[-24.54,1.261],[-23.55,1.728],
  [-22.38,2.256],[-21.04,2.807],[-19.91,3.198],[-18.22,3.744],
  [-17.13,4.026],[-16.68,4.115],[-16.39,4.172],[-16.02,4.241],
  [-15.52,4.338],[-14.81,4.47],[-14.37,4.55],[-12.18,4.727],
  [-9.2,4.864],[-6.94,4.893],[2.02,4.899],[4.13,4.896],[8.3,4.889],
  [11.76,4.858],[14.04,4.817],[16.41,4.708],[18.94,4.49],
  [20.47,4.361],[21.31,4.242],[23.42,3.834],[24.36,3.528],
  [25.31,3.057],[25.94,2.528],[26.36,1.897],[26.62,1.372],
  [26.763,.717],[26.82,.075]
];
function beamAt(x){
  for(let i=1;i<sections.length;i++)if(x<=sections[i][0]){
    const [a,w]=sections[i-1],[b,d]=sections[i];
    return w+(d-w)*(x-a)/(b-a);
  }
  return sections.at(-1)[1];
}
const sheer=x=>max(0,-x-16.68)*.069;
const rib=x=>2.91+sheer(x)*.376+.079*max(0,x-21)/6;
const forecastle=x=>6.156+sheer(x);
const stern=x=>floor+.072*max(0,(x-20.47)/6.35);
function endHeight(x){
  if(x<=-16.68)return forecastle(x);
  if(x<-14.37){
    const t=(x+16.68)/2.31;
    return floor+(6.156-floor)*(1-Math.sqrt(1-(1-t)**2));
  }
  return x>20?stern(x):floor;
}
// All strakes share the same edges at the stem, stern and keel. A few
// small folds break the reflections on the lower stern in the close views.
function strakes(near,x,w,s){
  const shift=max(0,-x-17)*.163-max(0,x-21)*.267;
  const taper=.219+.31*max(0,(x-20)/6.82);
  const line=(y,f,inset=0)=>[x+shift*f,y,s*(w*(1-f*taper)-inset)];
  const bottom=line(-1.32,1),water=line(1.008+.027*sin(x*.46),.246);
  const rubbing=line(rib(x),0),edge=line(endHeight(x),0);
  if(!near)return [bottom,water,rubbing,edge];
  const end=x>23.33&&x<26.36;
  const dent=end?.049+.044*cos((x-23.55)*14.4):0;
  return [bottom,line(.161,.59),water,line(1.572,.103),line(1.844,.067,dent),
    line(2.288,.045,dent*.61),line(2.439,.032,-dent*.491),
    line(rib(x)-.15,.009),rubbing,edge];
}
function plates(m,s,a,b,end=false){
  const [x,w]=a,[u,d]=b,l=strakes(m.near,x,w,s),r=strakes(m.near,u,d,end?-s:s);
  const k=.983+.024*cos(x*6.251);
  const shades=m.near?[0x341e20,waterline,tint(0x65737f,k),tint(0x7c8994,k),
    tint(0x808e97,k),tint(0x83919b,k),tint(0x84939e,k),0x798590,0xffffff]
    :[waterline,0x82909a,hull];
  const top=shades.length;
  for(let j=0;j<top;j++){
    const skin=m.near&&j===top-1;
    m.face(l[j],r[j],r[j+1],l[j+1],shades[j],skin?art:0,skin?steel:undefined);
  }
  if(end)return;
  const p=l[top],q=r[top];
  if(x>=-23.55&&u<=-17.13){
    const t=v=>s>0?(v+23.55)/6.42:1-(v+23.55)/6.42;
    const dot=(v,b,y)=>[v,y,s*(b+.038)];
    // Carry the tail of the numeral across the rubbing strip. Shade its
    // lower part to match the darker plates below the rail.
    const tail=s>0?u>-19.91:x<-21.04;
    const tex=crop(mark,t(x),t(u)),bottom=2.463,height=2.659;
    const y=v=>bottom+height*v;
    const uv=(i,v)=>mix(tex[i],tex[3-i],v);
    const row=(a,b,c)=>m.face(dot(x,w,y(a)),dot(u,d,y(a)),dot(u,d,y(b)),dot(x,w,y(b)),
      c,art,[uv(0,a),uv(1,a),uv(1,b),uv(0,b)]);
    row(tail?.212:.404,1,0xffffff);
    if(tail)row(0,.212,0xdfe3e8);
  }
  if(m.near&&x>=-19.91){
    m.beam(l[top-1],r[top-1],.225,tint(hull,1.059),6);
    if(x>=21.31){
      const weld=v=>[v[0]+.016,v[1],v[2]+.017*s];
      for(const i of [3,5,7])strip(m,weld(l[i]),weld(r[i]),.026,0x747f88);
    }
  }
  if(x<=-17.13||x>=20.47){
    m.face([x,p[1],0],p,q,[u,q[1],0],x<0?0x494344:0x505158);
  }else{
    const a=[x,floor,s*w],b=[u,floor,s*d];
    m.face([x,floor,0],a,b,[u,floor,0],0x55585b);
    if(x>=-16.68&&u<=-14.37){
      const inside=([v,h,z])=>[v,h,z-.101*s];
      m.face(p,q,inside(q),inside(p),light);
      if(u===-14.37)m.tri(inside(p),inside(q),inside(a),iron);
      else m.face(inside(p),inside(q),inside(b),inside(a),iron);
    }
  }
}
function bottom(m){
  const outline=m.near?sections:sections.filter((_,i)=>[0,3,8,9,12,14,17,20,24,25,27,29,31,33,34].includes(i));
  for(const s of both)for(let i=1;i<outline.length;i++)plates(m,s,outline[i-1],outline[i]);
  for(const e of [sections[0],sections.at(-1)])plates(m,1,e,e,true);
  // The name bends around the rounded stern below the rail.
  const xs=[26.62,26.763,26.82,26.82,26.763,26.62],w=[1.372,.717,.075,-.075,-.717,-1.372];
  for(let i=0;i<5;i++){
    const v=j=>(1.372-w[j])/2.744;
    const p=(j,y)=>[xs[j]+.046-.089*(2.867-y),y,w[j]];
    m.face(p(i,2.402),p(i+1,2.402),p(i+1,2.818),p(i,2.818),0xd7dce2,art,crop(name,v(i),v(i+1)));
  }
}
// Fittings carried on the hull. The anchors sit along sloping plate faces.
// Each end of a mooring line passes through a rolled oval rim.
function fairlead(m,x,z,h,w=.49,t=.284){
  if(!m.near)return;
  const p=(i,r,d)=>{
    const a=TAU*i/12;
    return [x+cos(a)*w*r/2,h+sin(a)*t*r/2,z+d];
  };
  for(let i=0;i<12;i++){
    const a=p(i,.779,.019),b=p(i+1,.779,.019);
    if(h<6||i>=6)m.tri(a,b,[x,h,z+.019],0x191d21);
    m.face(a,b,p(i+1,1,.064),p(i,1,.064),tint(iron,.73+.271*sin(i*.524)));
  }
}
function anchor(m,s){
  const x=-24.667;
  m.frame(x,s*(beamAt(x)+.045),s*.469,()=>{
    const point=(u,y,z)=>[u,y,z*s];
    circle(m,.025,4.389,s*.032,.293,iron,m.near?10:6);
    if(m.near){
      circle(m,.025,4.389,s*.067,.234,coal);
      m.beam(point(.026,4.39,.046),point(-.169,4.077,.361),.183,coal,6);
      m.beam(point(-.474,4.338,.36),point(.038,3.736,.371),.172,coal,6);
    }
    // The two black flukes are folded back along the shell.
    const shape=[[0,0],[-.031,-.234],[-.327,-.697],[-.58,-.818],
      [-.619,-.658],[-.48,-.307],[-.147,-.045]];
    for(const [u,y] of [[.118,5.016],[.636,4.416]]){
      const corner=([a,b])=>point(a+u,b+y,.342);
      if(!m.near){
        m.face(corner(shape[0]),corner(shape[2]),corner(shape[4]),corner(shape[5]),coal);
        continue;
      }
      for(let i=0;i<shape.length;i++)m.tri(corner(shape[i]),corner(shape[(i+1)%shape.length]),
        point(u-.353,y-.417,.554),i%2?0x242a30:0x191c21);
    }
  });
}
// Short pale draft numerals on the stem. Follow the taper of the lower
// plates rather than attaching them to the vertical face higher up.
function draft(m,s){
  const spans=[[0,0,1,0],[0,0,0,1],[1,0,1,1],[0,1,1,1],[0,1,0,2],[1,1,1,2],[0,2,1,2]];
  const digits={0:'012456',1:'25',8:'0123456',9:'012356'};
  const x=-25.71,w=beamAt(x),marks=strakes(true,x,w,s);
  const skin=y=>{
    const k=marks.findIndex(p=>p[1]>y),a=marks[k-1],b=marks[k];
    return mix(a,b,(y-a[1])/(b[1]-a[1]));
  };
  for(let j=8;j<=11;j++){
    const chars=String(j);
    for(let n=0;n<chars.length;n++)for(const index of digits[chars[n]]){
      const [a,b,c,d]=spans[+index];
      const p=(u,v)=>{
        const h=.968+(j-8)*.311-.078*v,[X,,Z]=skin(h);
        const t=s*((n-(chars.length-1)*.5)*.137+(u-.5)*.089);
        return [X+t,h,Z+s*(t*.524+.029)];
      };
      const du=b===d?0:.161,dv=a===c?0:.17;
      m.face(p(a-du,b-dv),p(c-du,d-dv),p(c+du,d+dv),p(a+du,b+dv),0xbec4c2);
    }
  }
}
// Each outside stair links the open foredeck and its higher bow platform
// in the silhouette only. Both public gangways have their own walking floor.
function forecastleFittings(m){
  const d=forecastle(-16.68);
  m.box(-16.632,0,.116,8.242,floor,d,hull);
  m.rect(-18.37,0,5.432,8.264,7.06);
  m.block([[-26.82,-.186],[-22.06,-2.59],[-16.67,-4.118],[-16.67,4.118],[-22.06,2.59],[-26.82,.186]],7.05);
  m.beam([-26.56,6.75,0],[-26.56,13.28,0],.092,iron);
  for(const s of both){
    anchor(m,s);
    const p=x=>[x,forecastle(x),s*(beamAt(x)-.042)];
    for(const [a,b,n]of [[-26.72,-23.55,3],[-23.55,-19.91,3],[-19.91,-17.19,2]])rails(m,p(a),p(b),n,.996);
    if(!m.near)continue;
    draft(m,s);
    railEnd(m,p(-17.19));
    for(const x of [-25.48,-17.68]){
      const z=s*beamAt(x),y=forecastle(x)+.05;
      m.frame(x,z,s*(x<-24?.475:.216)+(s<0?PI:0),()=>fairlead(m,0,.028,y,.642,.282));
    }
    m.frame(-16.54,s*3.26,-PI/2,()=>{
      for(const t of both)m.beam([t*.484,d+.133,.067],[t*.484,floor+.026,1.339],.119,light);
      for(let j=1;j<=10;j++){
        const y=d-(d-floor)*j/11;
        m.box(0,1.31*j/11,.938,.204,y-.051,y,0x8d9292);
      }
      for(const t of both){
        m.beam([t*.479,d+.974,-.334],[t*.479,floor+.506,1.347],.061,light);
        m.beam([t*.479,d+.974,-.334],[t*.479,d,-.329],.064,light);
        m.beam([t*.479,floor+.532,1.35],[t*.479,floor,1.35],.056,light);
      }
    });
    m.frame(-16.501,0,PI/2,()=>{
      panel(m,s*1.908,-.021,.417,4.952,5.371,eye);
      m.box(s*2.48,-.023,.165,.144,3.488,6.265,light);
    });
    // Wooden chocks, ventilators and coiled lines on the raised bow.
    m.box(-19.47,s*1.721,2.411,1.141,6.241,6.93,iron);
    m.box(-19.47,s*1.721,2.473,1.201,6.87,7.028,light);
    for(let k=0;k<4;k++)
      m.beam([-18.2,6.76,s*(1.111+.294*k)],[-17.47,6.76,s*(1.111+.294*k)],.373,0x565857,7);
    for(const x of [-23.61,-22.81]){
      const z=s*1.04,y=forecastle(x);
      m.disc(x,z,.147,y-.042,y+.467,iron,7);
      m.disc(x,z,.218,y+.455,y+.52,coal,7);
    }
    m.beam([-26.553,8.927,0],[-25.1,6.76,.716*s],.049,light);
  }
  if(m.near){
    m.beam([-26.58,13.19,-.218],[-26.58,13.19,.218],.093,light);
    m.disc(-26.56,0,.102,13.193,13.277,canvas,6);
    const rail=(u,v)=>rails(m,[-16.78,d,u],[-16.78,d,v],3);
    rail(-2.562,0);rail(0,2.562);
    m.frame(-16.41,-.47,-PI/2,()=>{
      m.box(0,0,.867,.163,floor,5.471,iron);
      m.box(0,.09,.73,.136,floor+.07,5.38,0x677785);
      m.box(.206,.18,.251,.078,4.259,4.319,light);
    });
    for(let j=0;j<2;j++)m.ring(-15.918,1.47+.31*j,.131,.131,floor,.128,.128,4.893,0x316b85,6);
    m.beam([-18.37,6.519,.49],[-18.37,16.545,.49],.061,dark);
    m.box(-20.49,0,2.313,1.828,6.41,6.765,iron);
    m.box(-20.49,0,2.371,1.849,6.764,6.874,hull);
  }
}
function sockets(m,s){
  if(!m.near)return;
  for(const x of [9.706,11.746,14.03,16.215,18.811]){
    const yaw=s*(x<13?-.01:x<15?-.021:-.068);
    m.frame(x,s*beamAt(x),yaw+(s<0?PI:0),()=>{
      if(x===9.706||x===14.03||x===18.811)panel(m,0,.041,.926,3.037,3.334,slots);
      else fairlead(m,0,.035,3.184,.516,.289);
    });
  }
  m.frame(23.853,s*(beamAt(23.853)+.023),-s*.316+(s<0?PI:0),
    ()=>fairlead(m,0,.036,3.203,.438,.252));
  for(let j=0;j<22;j++){
    const x=-9.2+j*1.486;
    const z=s*(beamAt(x)-.02),h=j%2?2.478:2.548;
    circle(m,x,h,z,.064,dark,6);
  }
}
// A short staircase and a folded weather door remain behind the painted
// wheelhouse. Their sides are solid from every public viewing angle.
function door(m,x,z,y,w=.729,h=1.803){
  if(!m.near)return;
  m.box(x,z,w+.077,.118,y+.021,y+h+.079,iron);
  m.box(x,z+.079,w,.069,y+.071,y+h,hull);
  panel(m,x,z+.139,.303,y+h-.763,y+h-.46,eye);
  m.box(x+w*.282,z+.147,.161,.069,y+.81,y+.86,dark);
  for(const t of [.24,1.38])m.box(x-w*.473,z+.14,.129,.082,y+t,y+t+.108,light);
}
function forwardHouse(m){
  const a=-12.046,b=-6.941,w=2.463;
  m.box((a+b)/2,0,b-a,2*w,floor,6.102,hull);
  m.box((a+b)/2,0,b-a+.122,2*w+.164,6.074,6.162,light);
  // Include protruding door and ladder casings and the rail on the roof
  // in the same envelope, so oblique views from the landing clear them.
  m.rect((a+b)/2,0,b-a+.171,2*w+.337,7.327);
  for(const s of both){
    rails(m,[a,6.16,s*w],[b,6.16,s*w],5,1.021,light,true);
    if(!m.near)continue;
    // The jacketed side casings and rungs are visible from the ramp.
    m.frame((a+b)/2,w*s,s>0?0:PI,()=>{
      for(const x of [-2.366,2.36])m.box(x,.065,.086,.093,floor+.021,6.114,light);
      m.box(0,.079,4.86,.083,floor+.119,floor+.238,iron);
      door(m,-1.314,.053,floor);
      for(const x of [1.05,1.788])m.box(x,.188,.056,.054,floor+.02,6.176,light);
      for(let i=0;i<9;i++)m.box(1.419,.194,.732,.081,3.623+.283*i,3.691+.283*i,light);
      for(let j=-2;j<3;j++)cable(m,[j-.46,5.817,.087],[j+.52,5.817,.087],.1,.028,dark,3);
    });
    const z=2.768*s;
    m.rect(-8.131,z,.923,.36,6.207);
    rails(m,[a,floor,s*4.6],[b,floor,s*4.706],5,.911,light,true);
    m.rect((a+b)/2,s*4.684,b-a,.224,4.441);
  }
  rails(m,[a,6.161,-w],[a,6.161,w],5);
  m.tread(-9.505,0,5.21,9.361,floor);
  if(!m.near)return;
  m.frame(a-.063,0,PI/2,()=>{
    lifebuoy(m,1.451,.109,4.627);
    for(const x of [-.84,.02])m.box(x,.149,.059,.301,3.49,4.997,hull);
    for(let k=0;k<4;k++){
      const y=3.57+.439*k;
      m.box(-.41,.155,.926,.309,y,y+.058,light);
      if(k<3)for(const x of [-.626,-.189])m.disc(x,.161,.13,y+.052,y+.374,0x7d8288,7);
    }
  });
  // Rounded inverted air cowl beside the forward wall.
  m.rect(-12.043,.335,1.013,.487,7.951,5.898);
  m.disc(-11.763,.335,.172,5.911,7.48,0x8995a2,9);
  for(let k=0;k<6;k++){
    const p=i=>[-12.051+.288*cos(i*PI/6),7.474+.288*sin(i*PI/6),.335];
    m.beam(p(k),p(k+1),.343,hull,7);
  }
  m.disc(-12.33,.335,.169,6.245,7.483,hull,8);
}

// The main casing sits flush with the midship plating. The louver, round
// port and long upper rail distinguish this uninterrupted stretch of wall.
function amidships(m){
  const a=-6.94,b=8.3;
  m.box((a+b)/2,0,b-a,9.778,floor,upper,hull);
  m.rect((a+b)/2,0,b-a,9.791,7.194);
  cap(m,.712,0,15.47,9.919,upper+.021,0x79818b);
  for(const s of both){
    const z=s*4.873;
    rails(m,[a,upper,z],[b,upper,z],13,1.031);
    if(!m.near)continue;
    m.frame(.682,s*4.89,s<0?PI:0,()=>{
      for(let j=0;j<5;j++){
        const x=-6.103+3.05*j;
        panel(m,x,.025,3.049,floor-.012,6.106,steel,tint(0xffffff,.962+.038*cos(3*j)));
      }
      panel(m,1.236*s,.074,.29,3.47,3.939,screen);
      panel(m,3.166*s,.082,.496,4.401,4.897,eye);
      m.box(-7.565*s,.034,.092,.112,3.54,6.139,light);
      m.box(0,.047,15.362,.14,6.037,6.168,hull);
    });
    for(const x of [-4.31,-1.56]){
      m.box(x,s*1.872,.892,.823,6.1,6.528,iron);
      m.box(x,s*1.872,.942,.877,6.526,6.616,light);
    }
  }
  rails(m,[a,upper,-4.864],[a,upper,-2.471],2);
  rails(m,[a,upper,2.471],[a,upper,4.864],2);
  m.box(1.936,0,2.56,4.27,6.111,6.576,hull);
  m.beam([.416,6.02,.06],[.416,15.237,.06],.067,iron);
  if(m.near){
    m.disc(.432,.074,.162,6.11,7.619,light,7);
    m.disc(.432,.074,.248,7.561,7.727,dark,7);
    m.beam([-2.62,6.12,-2.33],[-2.62,8.92,-2.33],.228,hull,6);
    m.box(-2.71,-2.34,.694,.36,8.863,9.097,iron);
  }
}
// Three faces across the front, with a dark lower glazing band shaded
// by the angled brow. A second open-sided canopy has independent framing.
function bridge(m){
  const front=3.852,rear=9.5;
  const ring=[[4.594,3.221],[front,2.363],[front,-2.363],[4.594,-3.221],[rear,-3.221],[rear,3.221]];
  const frontAt=(p,h,out=0)=>[p[0]+(p[0]<rear?-out:out),h,p[1]*(1+out*.281)];
  const centre=[6.63,10.324,0];
  for(let k=0;k<ring.length;k++){
    const a=ring[k],b=ring[(k+1)%ring.length];
    const point=(u,h,o=0)=>mix(frontAt(a,h,o),frontAt(b,h,o),u);
    const row=(y,t,o,o2,c)=>{
      m.face(point(0,y,o),point(1,y,o),point(1,t,o2),point(0,t,o2),c);
    };
    row(upper,8.138,-.187,-.209,0x798893);
    row(8.139,8.302,.224,.212,light);
    row(8.312,9.452,.013,.119,hull);
    row(9.453,10.216,.101,.196,0x39474f);
    row(10.178,10.324,.243,.229,0x657078);
    m.tri(point(0,10.324,.229),point(1,10.324,.229),centre,0x526169);
    if(!m.near)continue;
    row(8.118,8.122,-.21,.221,0x586169);
    row(8.306,8.311,.212,.013,iron);
    row(10.169,10.184,.241,.144,dark);
    const n=[2,6,2,5,6,5][k];
    for(const [low,t,u,v] of [[7.012,7.978,-.158,-.167],[9.452,10.18,.159,.244]]){
      if(k===4&&low<8)continue;
      for(let i=0;i<n;i++){
        const l=(i+.086)/n,r=(i+.914)/n;
        const bottom=point(l,low,u),top=point(l,t,v);
        m.face(bottom,point(r,low,u),point(r,t,v),top,low>8?0xe1e3df:0xaaaeb2,art,panes);
        m.beam(point(i/n,low-.049,u),point(i/n,t+.028,v),.067,0x74828b);
      }
      m.beam(point(0,t+.01,v),point(1,t+.01,v),.087,iron);
      m.beam(point(0,low,u),point(1,low,u),.076,0x56616a);
    }
    m.beam(point(0,8.27,.222),point(1,8.27,.222),.076,rim);
    m.beam(point(0,10.283,.231),point(1,10.283,.231),.068,light);
  }
  m.rect(6.683,0,5.725,6.442,10.33,6.062);
  for(const s of both){
    m.frame(6.782,s*3.91,s<0?PI:0,()=>{
      m.box(0,0,3.425,1.809,6.09,6.248,iron);
      m.box(-.19*s,.729,3.365,.273,6.231,7.016,hull);
      m.box(1.701*s,.431,.584,.971,5.07,7.041,hull);
      if(!m.near)return;
      m.box(0,.823,3.853,.169,7.016,7.117,light);
      door(m,1.348*s,-.836,6.191,.661);
      lifebuoy(m,1.359*s,-.563,7.37,.268);
      m.box(-.296*s,.146,2.543,1.658,8.071,8.161,iron);
      m.box(.316*s,.748,.844,.318,8.058,8.333,s>0?0x9d3026:0x1d654c);
      // Narrow awnings on each wing, with sloping corner braces.
      for(const side of both){
        const X=side*1.448-.228*s;
        m.beam([X,-.027+7.021,.753],[X,8.097,.753],.057,hull);
        m.beam([X,8.097,.753],[X,8.361,-.629],.068,iron);
      }
      for(let j=0;j<3;j++){
        const x=-.53+.184*j;
        m.box(x,-.519,.137,.138,6.136,7.672,0x8b969d);
      }
    });
  }
  if(!m.near)return;
  m.box(10.074,0,1.461,5.87,5.166,8.12,0x89959e);
  m.box(10.093,0,1.597,5.971,8.061,8.151,light);
  for(const s of both){
    const a=[8.388,5.341,3.997*s],b=[10.562,8.015,3.997*s];
    for(let j=0;j<13;j++){
      const [x,y,z]=mix(a,b,j/13);
      m.box(x,z,.198,.744,y,y+.066,light);
    }
    for(const t of both){
      const z=s*3.997+t*.4;
      m.beam([8.337,5.32,z],[10.69,8.058,z],.113,iron);
      m.beam([8.372,6.21,z],[10.723,8.951,z],.052,light);
    }
  }
}
// The foremast has a rounded cantilever platform and diagonal struts.
// The after mast has a much smaller head frame. All fittings are fixed
// silhouettes on the museum vessel.
function mast(m,x,foot,tip,fore){
  const thick=fore?.31:.218;
  m.ring(x,0,thick,thick,foot,.147,.147,tip-.81,hull,m.near?10:5);
  m.disc(x,0,.113,tip-.83,tip,dark,m.near?9:4);
  const ashen=0x78858d,y=tip-(fore?1.747:2.283);
  m.beam([x-1.478,y,-.95],[x+1.574,y,.95],.147,iron);
  for(const s of both){
    const q=[x+s*1.389,y,s*.893];
    m.beam([x,y-.673,0],q,.095,ashen);
    if(m.near){
      m.disc(q[0],q[2],.071,y,y+.292,light,6);
      m.disc(q[0],q[2],fore?.113:.316,y+.29,y+.416,dark,7);
    }
  }
  if(!m.near){
    if(fore){
      m.box(x-1.584,0,3.768,1.016,14.707,14.91,iron);
      m.beam([x,13.348,0],[x-3.07,14.785,0],.115,iron);
      m.disc(x-3.018,0,.392,14.875,17.617,iron,5);
      strip(m,[x,18.264,0],[9.673,18.883,0],.066,iron);
    }else m.disc(x,0,.581,19.28,19.396,iron,6);
    return;
  }
  const top=y-.113;
  for(const side of both)m.beam([x+.266,foot,side*.18],[x+.181,top,side*.18],.049,dark);
  const n=round((top-foot)/.301);
  for(let i=1;i<=n;i++){
    const h=foot+(top-foot)*i/n,u=x+.266-.085*i/n;
    m.beam([u,h,-.193],[u,h,.193],.041,iron);
  }
  for(let h=foot+.84;h<y-.1;h+=2.336){
    const r=thick+(.146-thick)*(h-foot)/(tip-foot)+.027;
    m.disc(x,0,r,h,h+.131,iron,7);
    if(h<12.98&&fore){
      m.beam([x-.182,h-.11,0],[x-.925,h-.011,0],.088,iron);
      m.beam([x-.213,h-.496,0],[x-.784,h-.031,0],.065,ashen);
      m.box(x-.771,0,.275,.264,h-.03,h+.142,dark);
    }
  }
  if(fore){
    const a=x-3.05,t=14.889;
    m.box(x-1.562,0,3.178,.926,t-.174,t,iron);
    m.disc(a,0,.974,t-.124,t+.021,ashen,12);
    for(const s of both){
      rails(m,[x-.201,t,s*.441],[a+.684,t,s*.441],3,.717);
      m.beam([x,13.241,s*.131],[a,t-.162,s*.367],.113,iron);
    }
    const p=i=>[a+.963*cos(i*TAU/12),t,.963*sin(i*TAU/12)];
    for(let i=1;i<11;i++)rails(m,p(i),p(i+1),1,.719);
    m.disc(a,0,.227,t,t+.918,iron,8);
    m.ring(a,0,.493,.453,t+.89,.332,.322,17.448,0x535f6a,10);
    m.disc(a,0,.163,17.417,17.767,light,7);
    m.beam([x,15.472,0],[x+1.536,15.848,0],.086,iron);
    m.beam([x,15.842,0],[x+1.91,15.842,0],.12,ashen);
    m.disc(x+1.26,0,.151,15.812,16.353,light,7);
    m.ring(x+1.26,0,.367,.368,16.298,.314,.303,16.968,0x596573,9,null);
    m.ring(x+1.26,0,.314,.303,16.968,.141,.141,17.084,0x627080,9);
  }else{
    m.disc(x,0,.741,19.28,19.384,iron,9);
    for(let i=0;i<8;i++){
      const p=i=>[x+.702*cos(i*PI/4),19.383,.702*sin(i*PI/4)];
      rails(m,p(i),p(i+1),1,.922,iron);
    }
    m.beam([x-.662,tip-.116,0],[x+.64,tip-.116,0],.077,iron);
  }
  for(const s of both){
    const p=[x+.064,top,s*.088],q=[x+(fore?-1.38:2.8),fore?6.13:5.556,s*(fore?2.36:2.88)];
    m.beam(p,q,.038,iron);
  }
  if(fore){
    cable(m,[x,18.264,0],[9.673,18.883,0],.516,.043,iron,9);
    for(const s of both)m.beam([x-3.291,14.797,.619*s],[x-3.086,6.198,s*2.407],.036,iron);
  }
}

// The aft gallery is seen obliquely from the quay. Keep the row of light
// posts in front of a recessed casing and a dark band under its roof.
function gallery(m,s){
  const z=s*4.748;
  const x=8.996,u=20.31,k=5.483;
  const edge=t=>[t,k,s*(beamAt(t)-.074)];
  const xs=[x,10.72,12.72,14.72,16.74,18.75,u];
  for(let i=1;i<xs.length;i++){
    const a=xs[i-1],b=xs[i],p=edge(a),q=edge(b);
    m.face([a,k,3.407*s],p,q,[b,k,3.407*s],0x828b8e);
    m.face(p,q,up(q,-.211),up(p,-.211),light);
    if(m.near)m.face([a,k-.21,s*3.407],up(p,-.21),up(q,-.21),[b,k-.21,s*3.407],0x434b50);
    const d=beamAt(a);
    if(!m.near)continue;
    rails(m,p,q,2,.982);
    m.box(a,p[2],.069,.09,floor,5.374,light);
    for(const j of both)m.tri([a,5.029,p[2]],[a,5.299,p[2]],[a+j*.154,5.299,p[2]],hull);
    m.face([a,floor,d*s],[b,floor,beamAt(b)*s],[b,3.891,beamAt(b)*s],[a,3.891,d*s],hull);
  }
  if(!m.near){
    m.face([x,floor,z],[u,floor,s*4.31],[u,k-.19,s*4.31],[x,k-.19,z],iron);
    rails(m,[x,k,z],[u,k,s*4.31],10,.978);
    for(const a of xs){
      const p=edge(a);
      strip(m,[a-.057,4.623,p[2]],[a+.057,4.623,p[2]],1.378,light);
    }
    return;
  }
  railEnd(m,edge(u));
  m.frame(14.61,3.416*s,s<0?PI:0,()=>{
    for(const v of [-4.51,.062,3.782])panel(m,v*s,.047,.472,4.116,4.588,eye);
    lifebuoy(m,.95*s,.191,4.338,.294);
    m.box(-1.93*s,.347,2.737,.646,3.452,3.958,iron);
    for(let j=0;j<4;j++)m.box(-1.919*s,.349,2.796,.666,3.976+j*.063,4.019+j*.063,0x9a382e);
    for(const j of both)m.box(-1.923*s+1.138*j,.711,.071,.065,3.885,4.236,dark);
    for(let i=0;i<4;i++){
      const x=(1.568+i*.252)*s;
      m.disc(x,.484,.111,3.556,4.526,0x2c5974,7);
      m.ring(x,.484,.111,.111,4.503,.047,.046,4.596,0x417896,7);
    }
    m.box(1.944*s,.611,1.075,.057,4.097,4.148,iron);
    door(m,3.297*s,.039,floor,.689,1.637);
  });
  // The last bay can be seen on foot. Its roof is low, so the post and
  // casing keep visitors on the landing beyond the covered portion.
  m.rect(14.44,3.982*s,11.863,1.681,6.571);
}
function stack(m){
  const x=12.43,z=0;
  m.ring(x,z,1.34,1.095,5.481,1.309,1.026,9.678,0x94a0aa,m.near?15:7);
  m.ring(x,z,1.411,1.135,9.674,1.391,1.143,9.831,0x30343a,m.near?15:7,coal);
  if(!m.near)return;
  for(const s of both)m.frame(x,s*1.092,s<0?PI:0,()=>{
    for(const y of [6.517,7.918,8.939]){
      m.box(0,.137,.723,.138,y,y+.05,iron);
      for(const i of both)m.box(i*.292,.017,.087,.283,y-.047,y+.094,iron);
    }
    m.beam([1.646,5.46,.216],[1.646,7.321,.216],.507,light,8);
    for(let i=0;i<6;i++){
      const p=j=>[2.084-.437*cos(j*PI/6),7.313+.437*sin(j*PI/6),.216];
      m.beam(p(i),p(i+1),.503,hull,8);
    }
    m.disc(2.52,.216,.248,7.029,7.312,hull,8);
    m.disc(2.52,.216,.22,6.946,7.035,dark,8);
  });
}
function aftRail(m,s){
  const x=19.614,z=3.461*s;
  m.beam([x,7.671,z],[x,7.676,0],.111,light);
  const a=[10.343,7.307,s*4.36],b=[21.528,7.786,s*3.335];
  m.beam(a,b,.064,light);
  for(const i of [0,1,3,4,5,7]){
    const p=mix(a,b,i/7);
    m.beam(up(p,-.015),[p[0],i===7?5.701:6.451,p[2]],.049,light);
  }
  m.beam([11.774,5.529,s*4.161],[11.774,7.356,s*4.161],.069,hull);
  m.beam([21.528,5.621,s*2.489],[21.528,6.124,s*3.335],.075,iron);
  m.beam([21.528,6.124,s*3.335],[21.528,7.806,s*3.335],.055,light);
  // The horizontal drum sits back from the rail, with two pale bands
  // and a circular end. It is visible from the middle of the quay.
  const p=d=>[15.341,6.171,s*d];
  m.box(15.33,2.714*s,.811,1.471,5.461,5.863,iron);
  m.beam(p(2.03),p(3.47),.899,0x4d5660,12);
  m.frame(15.341,3.472*s,s<0?PI:0,()=>{
    circle(m,0,6.171,.02,.451,0x4f5963,12);
    circle(m,0,6.171,.041,.113,light,8);
  });
  for(const d of [2.07,2.384,3.143,3.46])
    m.beam(p(d-.028),p(d+.028),d===2.07||d===3.46?.99:.946,light,12);
  // A small fixed ladder faces the open landing.
  m.frame(20.354,3.343*s,-PI/2,()=>{
    for(const t of both)m.beam([.302*t,.014+floor,.078],[.302*t,5.721,.078],.059,light);
    for(let k=0;k<7;k++)m.box(0,.095,.604,.06,3.581+k*.287,3.633+k*.287,light);
    m.rect(0,.072,.713,.126,5.723);
  });
  m.frame(20.878,2.689*s,s<0?PI:0,()=>lifebuoy(m,0,.107,4.432,.297));
}
function afterdeck(m){
  const y=5.483;
  m.box(14.393,0,11.834,6.814,floor,y,0x77838c);
  m.rect(14.351,0,11.92,6.843,6.56);
  m.box(8.637,0,.695,9.712,floor,6.983,hull);
  m.rect(8.639,0,.703,9.662,6.989);
  m.box(19.111,0,2.163,5.816,3.459,5.454,hull);
  m.box(20.478,0,1.641,5.336,3.459,5.618,hull);
  m.rect(20.369,0,1.848,5.4,6.752);
  for(const s of both){
    gallery(m,s);sockets(m,s);
    m.box(19.688,s*3.457,1.213,1.008,y,6.313,light);
    m.rect(19.688,s*3.457,1.27,1.07,7.824,5.433);
    m.beam([19.614,y,3.461*s],[19.614,15.537,3.461*s],.058,iron);
    m.box(19.614,3.467*s,.462,.364,y,7.771,hull);
    if(!m.near)continue;
    aftRail(m,s);
    for(const x of [16.95,20.725]){
      const z=s*(x>20?1.567:1.837);
      const p=([dx,h])=>[x+dx,h,z];
      for(const [a,b] of [[[-.469,y],[-.486,6.79]],[[-.486,6.79],[-.316,7.267]],[[-.316,7.267],[.103,7.519]],[[.103,7.519],[.472,7.436]]])
        m.beam(p(a),p(b),.17,0x7d8b92);
      m.beam([x+.401,7.414,z],[x+.391,6.34,z],.042,iron);
      m.box(x,z,.974,.663,y,6.572,hull);
      m.box(x,z,1.071,.731,6.575,6.679,light);
    }
    m.beam([19.61,y,3.459*s],[19.61,7.699,3.459*s],.158,light);
    m.disc(19.614,s*3.462,.173,7.777,7.942,iron,7);
    m.disc(19.614,s*3.462,.084,7.942,8.029,coal,7);
    panel(m,19.614,s*3.693,.234,7.234,7.468,eye);
  }
  if(m.near){
    m.box(11.156,0,.871,5.902,y,7.873,hull);
    m.box(17.217,0,1.068,1.776,y-.02,6.885,iron);
    for(const z of both)rails(m,[20.269,y,4.229*z],[20.269,y,.064*z],4);
    m.box(15.278,0,2.404,2.894,y,6.121,hull);
    m.box(15.278,0,2.53,2.993,6.106,6.229,light);
  }
  stack(m);
}
function transom(m){
  const outline=[[21.124,2.676],[22.93,2.44],[23.669,2.029],[24.038,1.296],
    [24.203,0],[24.038,-1.296],[23.669,-2.029],[22.93,-2.44],[21.124,-2.676]];
  const t=5.594;
  for(let i=0;i<outline.length-1;i++){
    const pt=k=>[outline[k][0],floor,outline[k][1]];
    const a=pt(i),b=pt(i+1);
    m.face(a,b,up(b,t-floor),up(a,t-floor),i%2?hull:0x919ba5);
    m.tri(up(a,t-floor),up(b,t-floor),[21.05,t,0],iron);
    if(!m.near)continue;
    if([0,1,2,5,6,7].includes(i)){
      const l=mix(a,b,.178),r=mix(a,b,.822),w=Math.hypot(r[0]-l[0],r[2]-l[2]);
      const x=(l[0]+r[0])/2,z=(l[2]+r[2])/2;
      m.frame(x,z,Math.atan2(r[2]-l[2],r[0]-l[0]),()=>{
        const d=min(w,.494);
        panel(m,0,.043,d,4.319,4.319+d,eye);
        m.beam([-d*.547,4.34+d,.028],[d*.547,4.34+d,.028],.043,light);
      });
    }
    cable(m,up(a,1.764),up(b,1.764),.087,.033,iron,3);
  }
  m.block(outline.map(([x,z])=>[x+.043,z*1.021]),5.601);
  // On both sides short ropes enclose the semicircular shaded landing.
  const ts=[21.31,23.42,24.36,25.31,25.94,26.36,26.62,26.82];
  for(const s of both){
    const p=x=>[x,stern(x),s*(beamAt(x)-.055)];
    for(let i=1;i<ts.length;i++){
      if(i===1&&s>0)continue;
      const a=p(ts[i-1]),b=p(ts[i]);
      m.face(a,b,up(b,.428),up(a,.428),hull);
      if(m.near){
        m.beam(up(a,.436),up(b,.436),.078,light);
        if(i<6){
          m.beam(a,up(a,.97),.051,iron);
          cable(m,up(a,.97),up(b,.97),.148,.04,light,4);
        }
      }
    }
    m.frame(26.739,.657*s,-PI/2,()=>fairlead(m,0,.071,3.284,.455,.292));
  }
  const centre=[24.94,5.739,0];
  const canopy=k=>[23.794+2.95*cos(k*PI/10-PI/2),5.626+.028*cos(k*PI),3.394*sin(k*PI/10-PI/2)];
  for(let i=0;i<10;i++){
    const a=canopy(i),b=canopy(i+1);
    m.tri(a,b,centre,i%2?0xc9c8bd:canvas);
    m.face(a,b,up(b,-.067),up(a,-.067),iron);
    if(m.near&&i%2===0){
      m.beam(up(a,-.029),up(centre,-.029),.049,iron);
    }
  }
  m.tri(canopy(10),canopy(0),centre,canvas);
  m.box(23.542,0,.55,6.78,5.551,5.63,canvas);
  // The walking camera tests vertical edges. Subdivide the thin envelope
  // over the radial canvas ribs so it can also find the canopy from below.
  m.rect(24.998,0,3.536,6.838,5.755,5.317);
  for(let i=1;i<6;i+=2)m.rect(23.54+i*.588,0,.588,6.774,5.755,5.317);
  for(let i=1;i<10;i+=2)m.rect(24.998,(i-5)*.618,3.536,.618,5.755,5.317);
  m.beam([26.22,floor,0],[26.22,7.169,0],.055,light);
  if(!m.near)return;
  for(const i of [0,1,3,7,9,10]){
    const a=canopy(i),b=[a[0],3.507,a[2]];
    m.beam(b,up(a,-.026),.046,0x8b949a);
    m.beam(up(a,-.196),up(mix(a,centre,.254),-.062),.046,0x626b76);
    m.rect(a[0],a[2],.068,.068,5.594);
  }
  m.beam([26.149,7.081,0],[26.358,7.231,0],.132,iron);
  m.beam([26.3,7.151,0],[26.393,7.199,0],.121,rim);
  m.frame(24.213,0,-PI/2,()=>{
    m.box(0,.032,.984,.071,3.678,4.664,iron);
    m.box(0,.083,.891,.067,3.723,4.61,hull);
    circle(m,0,4.133,.131,.178,iron);
    circle(m,0,4.133,.154,.151,hull);
    for(let k=0;k<3;k++){
      const p=i=>[.149*cos(i*PI/3),4.132+.149*sin(i*PI/3),.164];
      m.beam(p(k),p(k+3),.036,dark);
    }
    for(const t of both)m.box(-.443,.113,.147,.132,4.108+.327*t,4.215+.327*t,iron);
  });
  cable(m,[26.807,3.281,-.657],[33.094,1.002,-6.926],.566,.051,dark);
  cable(m,[26.809,3.269,.657],[26.914,.488,.893],.332,.041,dark);
}

// Both routes end on open deck. Raised forecastle, enclosed cabins and the
// low-roofed gallery stay out of the walking network. Step the footprint
// of the stern inward so each usable tread stays on the curved deck.
function landings(m){
  m.tread(-13.852,0,3.792,8.395,floor);
  for(const s of both){
    const path=[-15.59,-14.671,-12.439,-12.056];
    const p=x=>[x,floor,s*(beamAt(x)-.116)];
    m.rect(-15.447,s*3.236,.551,1.328,5.124);
    for(let i=1;i<4;i++){
      if(s>0&&i===2)continue;
      const a=path[i-1],b=path[i];
      rails(m,p(a),p(b),i===2?2:1,.91,light,true);
      m.rect((a+b)/2,p(a)[2],b-a,.191,4.431);
    }
    if(s>0)railEnd(m,p(-14.671),.91);
  }
  m.rect(-12.257,0,.434,2.524,4.994);
  m.tread(21.85,0,3.16,7.526,3.48);
  m.tread(23.858,0,.932,6.947,3.5);
  m.tread(24.692,0,.795,6.181,3.5);
  m.tread(25.26,0,.429,5.566,3.52);
  m.tread(25.641,0,.433,4.983,3.52);
  m.tread(26.003,0,.421,3.408,3.52);
  m.rect(21.909,-3.989,3.151,.304,4.437);
  m.rect(20.79,4.152,1.061,.237,4.437);
  m.rect(26.234,0,.202,.314,7.171);
  for(const s of both){
    m.block([[23.417,3.71*s],[24.991,3.064*s],[25.778,2.521*s],[26.462,1.292*s],
      [26.531,0],[26.943,0],[26.961,2.802*s],[23.43,4.461*s]],4.443);
    if(!m.near)continue;
    rails(m,[20.316,floor,s*4.349],[21.313,floor,s*4.193],1,.918,light,true);
    if(s>0)railEnd(m,[21.313,floor,s*4.193],.918);
    m.box(20.321,4.234*s,.126,.128,3.46,5.514,light);
  }
}

// Build each gangway in its own frame. A row of short hidden treads follows
// the continuous visible ramp to within five centimetres in either direction.
function gangway(m,x,z,u,v,y){
  const d=hypot(u-x,v-z),foot=2.047,steps=17;
  m.frame(x,z,-Math.atan2(u-x,v-z),()=>{
    const h=t=>y+(foot-y)*t/d;
    const p=(s,t,dy=0)=>[s*.931,h(t)+dy,t];
    const n=m.near?7:1;
    for(let i=0;i<n;i++){
      const a=i*d/n,b=(i+1)*d/n;
      m.face(p(-1,b),p(1,b),p(1,a),p(-1,a),m.near?0xffffff:light,m.near?art:0,tread);
    }
    m.face(p(-1,0,-.194),p(1,0,-.194),p(1,d,-.194),p(-1,d,-.194),iron);
    for(const t of [0,d])m.face(p(-1,t),p(1,t),p(1,t,-.194),p(-1,t,-.194),hull);
    m.tread(0,-.226,1.864,.534,y);
    for(let i=0;i<steps;i++){
      const c=(i+.5)*d/steps;
      m.tread(0,c,1.862,d/steps+.014,h(c));
    }
    for(const s of both){
      m.face(p(s,0,.029),p(s,d,.029),p(s,d,-.197),p(s,0,-.197),light);
      const rail=t=>p(s,t,.97);
      m.beam(rail(0),rail(d),.087,m.near?rim:hull,m.near?6:4);
      if(!m.near)continue;
      // Four sections on each handrail also keep the camera close to the
      // player without a tall invisible wall above the low end of the ramp.
      for(let i=0;i<4;i++){
        const a=i*d/4;
        const extension=i===3?.154:0;
        m.rect(.933*s,a+d/8+extension/2,.098,d/4+.023+extension,h(a)+.987);
      }
      m.beam(p(s,0,.021),p(s,d,.021),.067,rim);
      m.beam(p(s,0,.369),p(s,d,.369),.044,light);
      for(let j=0;j<=7;j++){
        const t=d*j/7;
        m.beam(p(s,t,.018),rail(t),j===0||j===7?.065:.044,j%2?light:rim);
        m.beam(p(s,t,-.149),p(s,t,.073),.104,hull);
      }
      // Returned tube ends and two little collars where the rail turns down.
      for(const t of [0,d])for(let i=0;i<5;i++){
        const hook=k=>[.931*s,h(t)+.867+.111*cos(k*PI/5),t+(t===d?1:-1)*.112*sin(k*PI/5)];
        m.beam(hook(i),hook(i+1),.077,i%2?light:rim,5);
      }
    }
    // The bottom step extends round the upper one for a side approach.
    for(const [q,w,l,y0,t] of [[.332,1.046,2.368,walk-.019,1.915],[.2,.512,2.113,1.891,foot]]){
      m.box(0,d+q,l,w,y0,t,iron,0,3,3,0x97524e);
      m.tread(0,d+q,l+.014,w+.019,t);
      if(m.near)m.box(0,d+q+w/2,l+.016,.06,t-.028,t+.027,light);
    }
  });
}

// A low masonry enclosure is visible from the bridge, including at the
// stern. The retained surface covers the coarse terrain mesh inside the
// wall. The river beyond it keeps the district's normal water material.
const west=-29.15,east=33.42,back=18,edge=7.21,river=-7.538;
const centre=(west+east)/2,length=east-west;
function basin(m){
  const z=(edge+river)/2,d=edge-river,base=0x667577;
  m.box(centre,river,length,.484,-1.5,.942,base);
  for(const x of [west+.242,east-.242]){
    m.box(x,z+.121,.484,d-.242,-1.502,.944,base);
    if(m.near){
      m.box(x,z+.128,.544,d-.23,.935,1.023,0x888f94);
      m.box(x,z,.572,d-.41,.44,.626,0x394d51);
    }
  }
  if(m.near){
    m.box(centre,river,length,.536,.931,1.02,0x889197);
    m.box(centre,river,length,.542,.35,.619,0x3c5356);
    for(let k=0;k<17;k++){
      const x=west+1.55+k*3.683;
      cap(m,x,river,.035,.532,1.04,iron);
    }
    for(const s of both){
      const x=s<0?-23.417:28.876;
      const p=k=>[x,1.027+.24*sin(k*PI/6),river-.437*cos(k*PI/6)];
      for(let k=0;k<6;k++)m.beam(p(k),p(k+1),.109,coal,5);
      for(const k of [0,6])m.beam(p(k),up(p(k),-.785),.107,coal,5);
    }
  }
  const n=m.near?9:1,k=m.near?3:1,w=(length-.732)/n,h=(d-.356)/k;
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const a=west+.366+w*(i+.5),b=river+.36+h*(j+.5);
    if(m.near)cap(m,a,b,w,h,.56,j===1?0xc5d3d4:0xffffff,water);
    else cap(m,a,b,w,h,.56,0x3e595a);
  }
}
function bollard(m,x,z,s){
  const h=walk+.391;
  m.disc(x,z,.222,walk,walk+.071,coal,8);
  m.disc(x,z,.143,walk+.071,h,0x171d25,8);
  const p=k=>[x+s*.129*(1-cos(k*PI/6)),h+.129*sin(k*PI/6),z];
  for(let k=0;k<3;k++)m.beam(p(k),p(k+1),.291,coal,6);
  m.beam(p(3),[x+s*.409,h+.129,z],.275,0x1b2026,7);
  m.beam([x+s*.395,h+.129,z],[x+s*.453,h+.129,z],.308,coal,7);
  m.frame(x+s*.453,z,-s*PI/2,()=>circle(m,0,h+.129,0,.145,0x272d31,7));
}
// Stone stanchions and the slack black chain stop short of the handrails.
// The high ends of the ramps pass above the lower quay barrier.
function quayEdge(m){
  const z=7.585;
  m.rect(centre,7.522,length,.582,walk+.556);
  if(!m.near)return;
  const posts=[-28.93,-26.691,-24.451,-22.212,-19.972,-17.732,-15.493,
    -11.957,-9.587,-7.217,-4.847,-2.477,-.107,2.263,4.633,7.003,9.373,11.743,
    14.113,16.483,18.853,21.223,24.41,26.639,28.869,31.098,33.206];
  for(let j=0;j<posts.length;j++){
    const x=posts[j],w=.141;
    m.box(x,z,.278,.284,walk,walk+.509,0xccc7be,TEX.stone);
    m.box(x,z,.304,.314,walk+.492,walk+.574,0xcac7bc);
    m.box(x,z+.144,.186,.047,walk+.019,walk+.481,0xbeb9b0);
    m.beam([x-w-.05,walk+.39,z],[x+w+.052,walk+.39,z],.064,iron);
    if(j===0)continue;
    const a=posts[j-1]+w,b=x-w;
    cable(m,[a,walk+.396,z],[b,walk+.396,z],.271,.042,coal);
    // Pick out a few links in each run with a narrow top reflection.
    for(let k=0;k<12;k++){
      const point=i=>[a+(b-a)*i,walk+.412-1.084*i*(1-i),z+.02];
      strip(m,point((k+.152)/12),point((k+.63)/12),.042,iron);
    }
  }
  for(const [x,s] of [[-23.95,1],[-11.296,-1],[11.196,-1],[20.728,-1],[25.17,-1]])
    bollard(m,x,7.493,s);
  for(const [x,y,d,X,Y,Z,sag,col] of [
    [-17.68,6.194,3.91,-23.91,2.148,7.485,.323,rope],
    [-25.48,6.652,-.748,-28.926,1.014,-5.341,.367,dark],
    [-11.548,3.427,4.717,-11.411,2.176,7.496,.467,iron],
    [11.746,3.182,4.849,11.18,2.215,7.479,.211,iron],
    [16.215,3.186,4.769,20.73,2.143,7.503,.314,rope],
    [23.853,3.203,3.765,25.12,2.171,7.468,.289,dark]
  ])cable(m,[x,y,d],[X,Y,Z],sag,.062,col);
}
// The park photograph shows a line of clipped bushes set back from the
// hard paving. Only the crowns change with the deciduous foliage layer.
function shrub(m,x,r){
  const z=17.441,y=walk+.048;
  m.rect(x,z,1.611*r,1.429*r,y+1.598*r);
  const f=(i,radius,dy)=>{
    const a=i*2.398+x;
    return [x+r*radius*cos(a),y+r*dy,z+r*radius*.756*sin(a)];
  };
  for(let k=0;k<3;k++){
    m.beam(f(0,0,0),f(k,.448,1.166),.064,0x67513e);
    m.beam(f(k,.242,.577),f(k+.178,.796,.931),.039,0x5e4c3a);
  }
  m.foliage(()=>{
    const n=10;
    const pt=(i,j)=>{
      const a=TAU*(i%n)/n+j*.197;
      const size=[.478,.916,.883,.526][j]+sin(i%n*19.19+x*43.68+j)*.083;
      const h=[.207,.56,1.133,1.498][j]+cos(i%n*8.6+x*2.3)*.091;
      return [x+cos(a)*r*size,y+r*h,z+sin(a)*r*size*.791];
    };
    const greens=[0x3f5439,0x51643d,0x637649];
    for(let i=0;i<n;i++){
      m.tri(f(0,0,.121),pt(i,0),pt(i+1,0),0x334433);
      for(let j=0;j<3;j++){
        const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1);
        const col=tint(greens[j],.947+.103*sin(i*4.911+x*2+j));
        m.tri(a,b,d,col);m.tri(b,d,c,tint(col,1.061));
      }
      m.tri(f(0,0,1.683),pt(i,3),pt(i+1,3),0x687c4f);
    }
  });
}
function verge(m){
  for(const [a,b] of [[-28.36,-4.653],[5.68,30.924]]){
    const u=(a+b)/2,w=b-a;
    m.box(u,17.445,w,1.109,walk-.033,walk+.041,0xa79c89,0,3,3,0x818350);
    if(!m.near)continue;
    m.tread(u,17.445,w,1.109,walk+.04);
    m.box(u,16.937,w,.101,walk,walk+.083,0xababa3);
    m.box(u,17.932,w,.115,walk-.748,walk+.09,0x93918b);
    for(const x of [a+.088,b-.088])m.box(x,17.439,.104,.974,walk-.021,walk+.078,0xaaa69e);
  }
  if(!m.near)return;
  for(const [x,r] of [[-26.98,.373],[-24.63,.542],[-20.19,.592],[-15.99,.511],
    [-7.112,.466],[9.751,.626],[10.611,.573],[11.452,.58],[19.17,.466]])shrub(m,x,r);
}
function quay(m){
  const z=(edge+back)/2,d=back-edge;
  m.tread(centre,z,length,d,walk);
  m.box(centre,z,length,d,-1.613,walk-.048,0x807e76);
  m.box(centre,edge,length,.167,.439,.821,0x434c4c);
  m.box(centre,edge+.104,length,.332,1.535,walk,0xb5afa3);
  if(m.near){
    const n=19,k=3,w=length/n,u=(d-.274)/k;
    for(let i=0;i<n;i++)for(let j=0;j<k;j++)
      cap(m,west+(i+.5)*w,edge+.274+(j+.5)*u,w,u,walk,0xffffff,paving);
    for(let j=0;j<30;j++){
      const x=west+(j+.5)*length/30;
      m.face([x,.797,7.156],[x+.047,.797,7.156],[x+.047,1.604,7.156],[x,1.604,7.156],iron);
    }
  }else cap(m,centre,z+.137,length,d-.274,walk,0xbebbad);
  verge(m);
  quayEdge(m);
}
export function pueblo(m){
  basin(m);
  quay(m);
  bottom(m);
  forecastleFittings(m);
  forwardHouse(m);
  amidships(m);
  bridge(m);
  mast(m,-8.86,6.132,20,true);
  mast(m,9.72,7.832,21.16,false);
  afterdeck(m);
  transom(m);
  landings(m);
  gangway(m,-13.592,4.411,-13.286,10.916,floor);
  gangway(m,22.426,4.005,23.526,9.898,3.48);
}
