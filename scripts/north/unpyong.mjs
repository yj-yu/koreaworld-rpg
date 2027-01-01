// Four reported exteriors in Area 4 of Unpyong-ri. Only the forms of
// individual cairns are measured. The group plan and field are estimates.
import {TEX, PI, TAU, DEG, max, min, abs, sin, cos, hypot, tint} from './model-kit.mjs';

const cobbles=TEX.tower, aggregate=TEX.station, marker=TEX.clock;
const grade=z=>.07*z;
const rand=n=>.5+.5*sin(n*71.37+12.1*cos(.77+n*16.211));
const sides=[-1,1];
const uv=(x,y)=>[(x-2.304)/251.392,(253.696-y)/251.392];
const rect=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const skin=rect(8,159,205,90);
const chips=s=>rect(6+35*Math.round(4*rand(s)),6+26*Math.round(3*rand(s+27)),99,65);
const dust=s=>rect(7+18*Math.round(3*rand(s)),163+7*Math.round(2*rand(s+4)),186,67);
const stoneColors=[0xbbb5a9,0xb4a394,0xa69581,0xc8af84,0x8a877c,0x827e7b,
  0x988569,0xd9cbb8,0x88857d,0xc2b398,0xb8afa1,0x6f706b,0xc7b294,0xd3bd9f];
const tone=(s,k=1)=>tint(stoneColors[Math.abs(s|0)%stoneColors.length],k);
const ground=(m,x,z)=>grade(m.org[1]+x*sin(m.angle)+z*cos(m.angle));

// A clipped, tilted top, a dark foot tucked into the bed and individual
// chips in the flank. Small fieldstones use the same shape with fewer sides.
function block(m,x,z,y,w,d,h,angle,color,seed,bevel=false,split=false) {
  const c=cos(angle),s=sin(angle);
  const n=split?8:bevel?6:5;
  const tilt=.35*(rand(seed+2)-.5),lean=.37*(rand(seed+7)-.5);
  function point(u,v,t) {
    const X=x+.5*(u*w*c-v*d*s),Z=z+.5*(u*w*s+v*d*c);
    return [X,y+h*(t+u*tilt+v*lean),Z];
  }
  const a=[],b=[],q=[];
  for(let i=0;i<n;i++) {
    const k=seed*7.35+i,phi=(i+.5+(rand(k)-.5)*.29)*TAU/n;
    const u=cos(phi),v=sin(phi),factor=(.86+.16*rand(k+13))/(split?max(abs(u),abs(v)):1);
    const U=u*factor,V=v*factor,f=(split?.88:.72)+.117*(rand(k+8)-.5);
    a.push(point(U*(bevel?.86:1),V*(bevel?.86:1),-.48-.2*rand(k+5)));
    if(bevel)q.push(point(U,V,.09+.21*rand(k+2)));
    b.push(point(U*f,V*f,.38+.13*rand(k+3)));
  }
  const top=point(.23*(rand(seed+5)-.5),.25*(rand(seed)-.5),split?.478:.56);
  const cut=chips(seed),dark=tint(color,.63),mid=tint(color,.88);
  for(let i=0;i<n;i++){
    const j=(i+1)%n,p=bevel?q:a;
    if(bevel)m.face(a[j],a[i],q[i],q[j],dark);
    m.turf(()=>{
      m.face(p[j],p[i],b[i],b[j],mid,aggregate,cut);
      m.tri(b[j],b[i],top,color,aggregate,cut);
    });
  }
}

// A low flake embedded along a natural split. The underside is buried.
function flake(m,x,z,y,w,d,h,angle,color,s) {
  const c=.5*cos(angle),t=.5*sin(angle);
  function p(u,v,a){return [x+w*u*c-d*v*t,y+h*a,z+d*v*c+w*u*t];}
  const a=p(-1,-.65,-1),b=p(.82,-1,-.66),q=p(1,.67,-.73),r=p(-.75,1,-.94);
  const e=p(-.42,-.25,1),f=p(.48,.24,.63+.37*rand(s)),art=chips(s);
  m.turf(()=>{
    m.tri(a,e,b,color,aggregate,art);
    m.tri(e,f,b,color,aggregate,art);
    m.tri(r,f,e,color,aggregate,art);
    m.tri(r,q,f,color,aggregate,art);
    m.tri(a,r,e,tint(color,.78));
    m.tri(b,f,q,tint(color,.74));
  });
}

// Irregular oval and squarer drifts. The outer edge follows the seven
// percent field grade, while the upper part has slumped to a flatter top.
function mound(m,id,cx,cz,L,W,H,angle,power) {
  const six=id===6,ten=id===10,eight=id===8;
  const rx=L*.5,rz=W*.5;
  m.frame(cx,cz,angle,()=>{
    const floor=(x,z)=>ground(m,x,z);
    function point(a,r){
      const u=cos(a),v=sin(a),f=r*(abs(u)**power+abs(v)**power)**(-1/power);
      const U=u*f,V=v*f;
      const X=rx*(U+(six?-.198:eight?-.216:ten?.061:-.134)*(1-r*r));
      const Z=rz*(V+(id===9?.074*sin(4.72*U+.42)+U*.105:0));
      return [X,Z];
    }
    const peak=grade(cz)+H;
    function relief(a,r,i) {
      const [x,z]=point(a,r),base=floor(x,z),u=x/rx,v=z/rz;
      const envelope=max(0,1-r**(ten?2.72:1.84))**.84;
      const disturb=sin(3*x+.46*z)*.027+sin(3.77*z-x)*.021+.074*(rand(i+id*39)-.5);
      const erosion=(six?.126:eight?.084:ten?.038:.139)*max(0,u+.205);
      const loft=peak-(m.near?(ten?.255:six?.142:eight?.196:.243):(ten?.142:.021))-base+(m.near?0:.076*r);
      const y=base+(loft-H*erosion)*envelope+disturb-.08*r**8;
      return [x,y,z];
    }
    const count=m.near?40:18,levels=m.near?[.19,.36,.53,.67,.81,.926,1]:[.39,.74,1];
    const center=relief(0,0,1),surface=[];
    function facet(a,b,c,color,seed) {
      surface.push([a,b,c]);
      // Metric UVs keep small river cobbles distinct from larger split rock.
      const r=six?2.95:ten?3.89:3.44;
      const X=min(a[0],b[0],c[0]),Z=min(a[2],b[2],c[2]);
      const w=max(a[0],b[0],c[0])-X,d=max(a[2],b[2],c[2])-Z;
      const dx=rand(seed)*max(0,1-w/r),dz=rand(seed+2)*max(0,1-d/r);
      const art=[a,b,c].map(([x,y,z])=>[dx+(x-X)/max(w,r),1-dz-(z-Z)/max(d,r)]);
      m.tri(a,b,c,color,cobbles,art);
    }
    m.turf(()=>{
      let prev;
      for(let j=0;j<levels.length;j++) {
        const f=levels[j]*(m.near?1:1.025);
        const ring=Array.from({length:count},(_,i)=>{
          const phase=i+.2*(rand(id*13+i*3)-.5);
          return relief(phase*TAU/count,f+(rand(i+103*j+91*id)-.5)*(j===levels.length-1?.041:.047),j*count+i);
        });
        for(let i=0;i<count;i++) {
          const n=(i+1)%count,s=i+102*j;
          const color=tint(ten?0xe1dfd5:six?0xe7dcca:0xe2ddd7,(j===levels.length-1?.86:.969)+.075*rand(s));
          facet(ring[n],ring[i],prev?prev[i]:center,color,s);
          if(prev)facet(prev[i],prev[n],ring[n],color,s+17);
        }
        prev=ring;
      }
    });
    const bed=(x,z)=>{
      for(const [[a,b,c],[u,v,w],[e,f,g]]of surface) {
        const h=(u-a)*(g-c)-(w-c)*(e-a);
        const A=((x-a)*(g-c)-(z-c)*(e-a))/h;
        const B=((z-c)*(u-a)-(x-a)*(w-c))/h;
        if(A>=0&&B>=0&&A+B<=1)return max(floor(x,z),b+A*(v-b)+B*(f-b));
      }
      return floor(x,z);
    };

    // The four foundations are closed in the game. The lean of a
    // surviving buttress need not become a step onto a protected tomb.
    const ex=rx*(ten?1.061:1.031),ez=rz*(id===9?1.191:ten?1.107:1.061);
    const shape=[];
    for(let j=0;j<16;j++){
      const a=(j+.5)*TAU/16,u=cos(a),v=sin(a);
      const f=(abs(u)**power+abs(v)**power)**(-1/power);
      shape.push([ex*f*u,ez*f*v]);
    }
    // Nested rings follow the sloping shoulders, keeping the trailing
    // camera above the stones without treating the toe as a sheer wall.
    m.block(shape,grade(cz)+(ten?1.204:1.069));
    for(const [r,h]of [[.845,.794],[.628,1]]){
      const [x,z]=point(0,0);
      m.block(shape.map(([a,b])=>[a*r+x*(1-r*r),b*r+z*(1-r*r)]),grade(cz)+H*h+.073);
    }

    // No. 8 has four corner supports. On No. 9 only the southwest
    // buttress is recorded. No. 10 retains much heavier footing stones.
    if(!six) {
      for(const i of sides)for(const j of sides){
        if(id===9&&(i>0||j<0))continue;
        const x=i*rx*.873,z=j*rz*.826+(id===9?.19:0);
        const s=id*21+i*7+j*3,w=ten?1.43:1.18;
        const foot=floor(x,z);
        if(!m.near) {
          flake(m,x,z,foot+.042,w*1.13,.846,.445,i*j*.24,tone(s),s);
          continue;
        }
        block(m,x,z,foot+.155,w,.66,.645,i*j*.24,tone(s,1.1),s,true,true);
        m.frame(x,z,i*j*.24,()=>m.rect(0,0,w*.92,.675,foot+.657));
      }
      if(ten)for(const j of sides)for(let i=0;i<7;i++) {
        const x=-4.62+1.531*i,z=j*(4.067+.17*sin(13*i+j)),s=602+i+j*9;
        if(!m.near) {
          if(i%2===0)flake(m,x,z,floor(x,z)+.082,2.6,.823,.31,.072*i,tone(s),s);
          continue;
        }
        block(m,x,z,floor(x,z)+.147,1.08+.35*rand(s),.56+.185*rand(s+7),.47+.18*rand(s+6),.25*(rand(s)-.5),tone(s),s,true);
      }
    }

    // Exposed slabs in the surviving drift. The five original roof
    // slabs are not all visible in reference photographs.
    if(ten)for(const [i,x,z,w,d,h,yaw] of [
      [1,2.03,.16,1.97,1.05,.313,1.5],[2,.947,.19,1.86,.98,.303,1.51],
      [3,-.074,.21,1.98,.866,.31,1.63]]) {
      if(m.near)block(m,x,z,bed(x,z)+.118,w,d,h,yaw,tone(31+i*7,.774),i*123,true,true);
      else flake(m,x,z,bed(x,z),w,d,.134,yaw,tone(31+i*7,.774),i*123);
    }

    if(m.near) {
      const bands=ten?9:six?9:7;
      for(let k=1;k<=bands;k++){
        const t=k/bands;
        const steps=Math.ceil((six?65:ten?67:54)*t);
        for(let j=0;j<steps;j++){
          const s=id*10303+k*137+j;
          const a=(j+rand(s+318)*.68)*TAU/steps;
          const f=(k-.26+.457*(rand(s)-.5))/bands;
          const [x,z]=point(a,f);
          if(ten&&x>-.47&&x<2.54&&abs(z-.22)<.93)continue;
          const w=(ten?.443:six?.337:.385)+rand(s+2)*(six?.274:.28);
          const d=w*(.508+.424*rand(s+3));
          const h=d*(.502+.472*rand(s+4));
          const rotation=a+1.53+1.51*(rand(s+7)-.5);
          const color=tone(s,six?1.025:1);
          const y=bed(x,z);
          if((s%5>2||k===bands)&&s%7!==2) {
            block(m,x,z,y-.019,w,d,h,rotation,color,s,s%8===0);
          }else flake(m,x,z,y-.008,w,d,h*.5,rotation,color,s);
        }
      }
      // Toe stones, scattered downhill at the two ends of No. 10.
      const count=ten?56:32;
      for(let i=0;i<count;i++){
        const s=303*id+i;
        const a=i*TAU/count;
        const [x,z]=point(a,1.012+rand(s+1)*(ten?.208*abs(cos(a))**4+.037:.075));
        const w=.133+.242*rand(s+5),d=.731*w;
        flake(m,x,z,floor(x,z)-.019,w,d,.319*w,i*.756,tone(s,.94),s);
      }
    }
  });
}
// The low western setting of No. 6 is 8 m long, the difference between
// the recorded overall length of 22.5 m and the oval's 14.5 m. The width
// is approximate. The function of this rectangular setting remains open.
function apron(m,x,z) {
  m.frame(x,z,0,()=>{
    const w=m.near?8:8.171,d=m.near?7.28:7.62;
    const bed=(x,z)=>ground(m,x,z)+(m.near?.177:.302)+.025*sin(3*x-z);
    const pos=(x,z)=>[x,bed(x,z),z];
    const face=(a,b,c,d,t)=>m.face(a,b,c,d,t,cobbles);
    m.turf(()=>{
      for(let j=0;j<4;j++)for(let i=0;i<4;i++) {
        const ax=w*(i/4-.5),az=d*(j/4-.5),bx=ax+w/4,bz=az+d/4;
        face(pos(ax,bz),pos(bx,bz),pos(bx,az),pos(ax,az),0xeae0d4);
      }
      for(let j=0;j<4;j++){
        const p=[[w/2,-d/2],[w/2,d/2],[-w/2,d/2],[-w/2,-d/2]];
        const [a,b]=p[j],[u,v]=p[(j+1)%4];
        const foot=(x,z)=>[x,ground(m,x,z)-.079,z];
        m.face(foot(u,v),foot(a,b),pos(a,b),pos(u,v),0x8b7c62,aggregate,rect(7,39,234,17));
      }
    });
    // A low seam of packing joins the rectangular edge to the oval.
    // Its exact width is uncertain. Neither part is raised into a stair.
    const joint=(x,z)=>[x,bed(x,z)+.043,z];
    m.turf(()=>{
      for(let j=0;j<4;j++){
        const a=(j-2)*1.093,b=a+1.093;
        face(joint(3.91,b),joint(4.955,b),joint(4.955,a),joint(3.91,a),0xd3c7b7);
      }
    });
    m.rect(0,0,w+.37,d+.4,grade(z+d/2)+.648);
    m.rect(4.292,0,.81,4.36,grade(z+2.2)+.661);
    if(!m.near)return;
    for(let j=0;j<14;j++){
      const Z=(j-6.5)*.335,X=4.028+.284*rand(j+216);
      block(m,X,Z,bed(X,Z)+.011,.55+.25*rand(j),.34+.172*rand(j+5),
        .253+.126*rand(810+j),j*.47,tone(319+j),35+j);
    }
    for(const side of sides)for(let i=0;i<9;i++) {
      const s=44*side+i+175;
      const X=-3.57+i*.897,Z=side*(d*.5-.093+.077*rand(s));
      const W=side*(3.874+.065*rand(s+2)),D=-3.15+i*.79;
      for(const [u,v,a]of [[X,Z,0],[W,D,PI*.5]]) {
        if(u>3.7&&abs(v)<1.25)continue;
        block(m,u,v,ground(m,u,v)+.143,.767+.202*rand(s),.362+.12*rand(s+3),
          .287+.154*rand(s+7),a+.12*(rand(s)-.5),tone(s,1.079),s,true,true);
        const e=u+(a?side*.108:.403),f=v+(a?.398:side*.133);
        block(m,e,f,ground(m,e,f)+.073,.322+.139*rand(s+4),.202+.077*rand(s),.182+.143*rand(s+5),
          a+.73*rand(s),tone(s+63),s+112);
      }
    }
    // Small stream cobbles in a packed interior, with interrupted lines
    // of larger stones still legible in the surface of the setting.
    for(let j=0;j<12;j++)for(let i=0;i<13;i++){
      const s=617+29*j+i,X=-3.545+i*.561+.352*rand(s+9),Z=-3.22+.547*j+.358*rand(s+1);
      if((j===4||j===8)&&i%3!==2)block(m,X,Z,bed(X,Z),.64,.352,.232,.07*sin(s),tone(s),s);
      else flake(m,X,Z,bed(X,Z)-.012,.214+.237*rand(s),.174+.173*rand(s+2),.064+.092*rand(s+7),s,tone(s),s);
    }
  });
}

function slab(m,x,z,w,d,b,t,c,label) {
  const base=[[x-w/2,b,z+d/2],[x+w/2,b,z+d/2],[x+w/2,b,z-d/2],[x-w/2,b,z-d/2]];
  const top=base.map(([u,,v])=>[u,t,v]);
  for(let i=0;i<4;i++) {
    const j=(i+1)%4,ink=label&&i===0;
    m.face(base[i],base[j],top[j],top[i],ink?0xffffff:tint(c,i===0?1:i===2?.89:.946),marker,ink?label:skin);
  }
  m.turf(()=>m.face(...top,tint(c,1.037),marker,skin));
}

// Freestanding marker as seen from the field path. Its small lettering is
// represented by a pattern. No excavation is treated as a visitor entrance.
function board(m,x,z) {
  const c=0xe3edee,h=grade(z);
  m.frame(x,z,-122*DEG,()=>{
    slab(m,0,0,3.465,.73,h-.19,h+.514,0xd8e4e5);
    slab(m,-.555,0,2.096,.365,h+.514,h+2.376,c);
    slab(m,1.367,0,.363,.345,h+.514,h+2.048,c);
    m.rect(0,0,3.465,.73,h+.705);
    m.rect(-.555,.025,2.096,.432,h+2.376);
    m.rect(1.367,.018,.364,.402,h+2.048);
    if(m.near) {
      slab(m,-.555,.219,1.933,.067,h+.847,h+2.317,0xd9decb,rect(6,6,208,138));
      slab(m,1.367,.198,.192,.046,h+.568,h+1.996,c,rect(224,12,27,220));
      // Dark lower arris of the face plate.
      m.face([-1.522,h+.847,.186],[.412,h+.847,.186],[.412,h+.847,.254],
        [-1.522,h+.847,.254],0x78817a);
    }
  });
}

function posts(m) {
  for(const [x,z,h]of [[-7.446,-13.34,.84],[-7.446,-4.76,.92],
    [6.38,-13.34,.735],[6.38,-4.76,.812]]) {
    const b=grade(z);
    slab(m,x,z,.165,.155,b-.116,b+h,0xd4bc89);
    m.rect(x,z,.19,.18,b+h);
  }
}
// Node heights on the game grid from the existing track to the field.
// The last row meets the 7 percent site grade at z = -20 m.
const edge=[
  [-29,-22,-16],[-26,-20,-14],[-22,-17,-12],
  [-19,-15,-11],[-15,-14,-12],[-14,-14,-14]
];
function level(x,z) {
  if(z>=-20)return grade(z);
  const u=(x-10)*.1,v=(z+70)*.1,i=Math.floor(u),j=Math.floor(v);
  const a=u-i,b=v-j,P=edge[j][i],Q=edge[j][i+1],R=edge[j+1][i],T=edge[j+1][i+1];
  return .1*(a+b<1?P+a*(Q-P)+b*(R-P):T+(1-b)*(Q-T)+(1-a)*(R-T));
}

// A light path, its margins interrupted by grass. It follows the external
// ground, leaving all navigation to the terrain and the measured footprints.
function trail(m,knots,seed,thin=false) {
  const p=[];
  for(let i=1;i<knots.length;i++){
    const [x,z,w]=knots[i-1],[X,Z,W]=knots[i];
    const n=Math.ceil(hypot(X-x,Z-z)/(m.near?.93:3.2));
    for(let j=0;j<n;j++)p.push([x+(X-x)*j/n,z+(Z-z)*j/n,w+(W-w)*j/n]);
  }
  p.push(knots.at(-1));
  const offsets=m.near?[-1,-.66,.64,1]:[-1,1];
  let prev;
  m.turf(()=>{
    for(let i=0;i<p.length;i++) {
      const [x,z,w]=p[i],a=p[max(i-1,0)],b=p[min(i+1,p.length-1)];
      const dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz);
      const row=offsets.map((k,j)=>{
        const s=seed+5*i+j;
        const q=k*w*(.909+.211*rand(s)),u=x+q*dz/l,v=z-q*dx/l;
        return [u,level(u,v)+(abs(k)===1&&m.near?.008+.028*sin(s):.04),v];
      });
      if(prev)for(let j=1;j<row.length;j++){
        const margin=m.near&&j!==2;
        const c=tint(thin?0xd2c797:m.near?0xdcc6a1:0xd6bf89,.985+.048*rand(seed+5*i));
        const art=dust(seed+i);
        const p=[row[j-1],row[j],prev[j],prev[j-1]];
        if(!margin)m.face(...p,c,aggregate,art);
        else {
          // Carry the centre tint through the inner seam. Feather only
          // the exposed blade of soil at either side of the crossing.
          for(const a of [0,1,3,1,2,3]) {
            const outer=(a===0||a===3)===(j===1);
            const s=seed+7*(a<2?i:i-1)+j;
            m.vertex(p[a],outer?tint(0xc8ce9b,.943+.135*rand(s)):c,aggregate,art[a]);
          }
        }
      }
      if(m.near&&i%3!==0)for(const j of [0,row.length-1]) {
        const [u,,v]=row[j],s=seed*3+i+j;
        if(s%4) grass(m,u,v,level(u,v),.085+.091*rand(s),s);
        else flake(m,u,v,level(u,v)+.01,.15,.092,.049,s,tone(s),s);
      }
      prev=row;
    }
  });
}

const way=[
  [15.1,-63.56,.22],[16.4,-58,.8],[17.44,-49,.763],[18.5,-40,.826],
  [19.31,-32,.85],[18.77,-25,.994],[17.3,-19,1.247],[15.84,-15.1,1.796],
  [14.04,-12.29,2.226],[11.5,-8.3,1.436],[8.8,-5,.887],[6.2,-2.42,.894],
  [4.58,.07,.948],[3.117,4.19,.84],[1.947,9.6,.727],[.95,12.5,.732],
  [-1.59,13.836,.811],[-7.45,14.21,.719],[-15.28,13.72,.874],[-22.58,13.69,.684],
  [-25.29,12.63,.575],[-26.487,10.46,.434],[-26.7,7.1,.24],[-26.4,4.83,.14]
];
const spur=[[4.54,-1.841,.184],[1.77,-1.977,.51],[-3.88,-1.731,.632],[-10,-1.98,.51],
  [-14.26,-1.698,.626],[-21.11,-1.24,.592],[-24.29,-1.53,.336],[-26.12,-1.08,.116]];

// Low foxtail clumps kept outside the core of the footway. Trees and
// herbaceous planting are deliberately sparse in the open field.
function grass(m,x,z,y,h,s) {
  for(let j=0;j<3;j++) {
    const a=s+j*2.36,u=cos(a)*h,v=sin(a)*h;
    const a0=[x-.248*v,y-.025,z+.248*u],b0=[x+.248*v,y-.025,z-.248*u];
    const c=[x+.64*u,y+h*(.64+.437*rand(s+j)),z+.64*v];
    if(j===0) {
      const mid=[x+.143*u-.183*v,y+.49*h,z+.193*v+.183*u];
      m.tri(a0,b0,mid,0x7f8243);
      m.tri(mid,b0,c,0xa8a260);
    }else m.tri(a0,b0,c,j===1?0x73804d:0x818d4d);
  }
}
// Isolated shifts in the turf colour break up the bare soil around a
// cairn, without making a continuous rectangular lawn over the site.
function sod(m,x,z,u,v,s,c) {
  const ring=[];
  for(let i=0;i<8;i++){
    const a=s+i*PI/4,r=.69+.54*rand(s+51*i);
    const X=x+u*r*cos(a),Z=z+v*r*sin(a);
    ring.push([X,level(X,Z)-.012+.041*sin(s+3*i),Z]);
  }
  const hub=[x+.127*u,level(x,z)+.048+.027*rand(s),z];
  // Blend the outer blades into the dark alluvial soil. Keep straw in
  // the middle, with an occasional bent stem breaking its outline.
  const edge=j=>tint(0x6d6f5b,.936+.103*rand(s+j));
  for(let i=0;i<8;i++) {
    const j=(i+1)%8,r=ring[i],t=ring[j];
    m.vertex(t,edge(j),marker,skin[0]);
    m.vertex(r,edge(i),marker,skin[1]);
    m.vertex(hub,tint(c,.769+.094*rand(s+3*i)),marker,skin[2]);
    if(i%3===0){
      const [X,,Z]=r.map((v,i)=>v*.587+hub[i]*.413);
      const y=level(X,Z),h=.09+.127*rand(i+s*7);
      const a=.29*h*cos(s+i),b=.29*h*sin(s+i);
      m.tri([X-a,y+.004,Z-b],[X+a,y-.01,Z+b],[X-.095,y+h,Z+b],tint(c,1.039));
      m.tri([X+b,y,Z-a],[X-b,y+.01,Z+a],[X-.023,y+h*.83,Z-.07],tint(c,.914));
    }
  }
}

function blossom(m,x,z,h,s) {
  const w=.129*h,c=cos(s),t=sin(s),y=level(x,z);
  const a=[x-.44*w*c,y-.026,z-.44*w*t],b=[x+.44*w*c,y-.01,z+.44*w*t];
  const p=[x-.23*h*t,y+h,z+.23*h*c];
  const r=[p[0]+.58*w*c,p[1]-.28*h,p[2]+.58*w*t];
  const f=[p[0]-.58*w*c,p[1]-.17*h,p[2]-.58*w*t];
  m.tri(a,b,p,0x828349);
  m.tri(f,r,p,s%2<1?0xd6b55f:0xb9a961);
  m.tri(a,r,[x+.37*h*t,y+h*.54,z-.37*h*c],0x727f46);
}

function crown(m,x,y,z,r,h,c,s,fine) {
  const w=fine?6:4,q=[];
  const top=[x+.163*r,y+h,z-.06*r],base=[x-.1*r,y,z];
  for(let i=0;i<w;i++){
    const a=i*TAU/w+s,t=(fine?1:1.165)*(.815+.26*rand(i+s));
    q.push([x+r*t*cos(a),y+h*(.37+.215*rand(i+2*s)),z+r*t*sin(a)]);
  }
  const p=q.map(([a,b,d],i)=>[x+(a-x)*.702+.16*r,y+h*(.72+.123*rand(i-s)),z+(d-z)*.791]);
  for(let j=0;j<w;j++) {
    const k=(j+1)%w;
    m.tri(q[j],q[k],base,tint(c,.66));
    if(fine)m.face(q[k],q[j],p[j],p[k],tint(c,.89+.132*rand(s+j)));
    const upper=fine?p:q;
    m.tri(upper[k],upper[j],top,tint(c,.947+.17*rand(s+j*7)));
  }
}

// The counts and spacing along these field margins are illustrative.
// In winter the branches remain visible behind the four stone drifts.
function thicket(m,x,z,y,h,s) {
  const bark=tint(0x60513e,.89+.22*rand(s)),r=.046*h;
  const p=[x,y-.37,z],q=[x-.029*h,y+.35*h,z+.014*h],u=[x+.031*h,y+.78*h,z];
  const leaf=tint(s%3?0x4b713d:0x375d39,.84+.27*rand(7*s));
  m.beam(p,q,r,bark,m.near?5:3);
  m.beam(q,u,r*.65,bark,3);
  m.rect(x-.07,z+.026,r+.167,r+.17,y+h*.79);
  m.rect(x,z,h*.568,h*.58,y+h*.955,y+max(2.23,h*.321));
  for(let j=0;j<4;j++){
    const a=s+j*2.389,t=j/4;
    const e=[q[0]+.047*h*t,y+(.272+.365*t)*h,q[2]];
    const v=[x+.188*h*cos(a),e[1]+.182*h,z+.188*h*sin(a)];
    const f=[v[0]+.071*h*cos(a+.54),v[1]+.126*h,v[2]+.071*h*sin(a+.54)];
    if(m.near) {
      m.beam(e,v,r*(.461-.15*t),bark,3);
      m.beam(v,f,r*.21,bark,3);
      m.beam(v,[v[0]-.084*h*sin(a),v[1]+.08*h,v[2]+.084*h*cos(a)],r*.208,bark,3);
    }else{
      const d=r*(.704-.22*t);
      m.tri([e[0]-d,e[1],e[2]],v,[e[0]+d,e[1]+d,e[2]+d],bark);
      m.tri([e[0],e[1],e[2]-d],[e[0],e[1]+d,e[2]+d],v,bark);
      m.tri([v[0]-d*.64,v[1],v[2]],f,[v[0]+d*.63,v[1],v[2]+d*.45],bark);
      m.tri([v[0],v[1],v[2]-d*.54],[v[0],v[1]+d*.44,v[2]+d*.57],
        [v[0]-.084*h*sin(a),v[1]+.08*h,v[2]+.084*h*cos(a)],bark);
    }
    m.foliage(()=>{
      crown(m,v[0],v[1]-h*.092,v[2],(.339-.088*t)*h,.465*h,tint(leaf,.931+.138*t),s+3*j,m.near);
    });
  }
  m.foliage(()=>crown(m,x+.035*h,y+.546*h,z,.325*h,.481*h,tint(leaf,1.053),s+19,m.near));
}

function meadow(m) {
  // Slope anchors are sampled in metres from the unmodified game grid.
  const woods=[[-78,74,7.98,8.4],[-75,70,7.2,7.43],[-67,70,7.07,8.88],
    [-63,83,9.4,10.3],[-54,69,6.77,9.61],[-48,66,6.2,9.96],[-42,72,7.16,10.85],
    [-36,69,6.54,8.27],[-30,66,5.94,9.44],[-24,74,6.94,8.15],
    [55,3,.72,7.87],[59,8,.92,7.81],[67,8,.92,9.72]];
  woods.forEach((t,i)=>thicket(m,...t,13+i));
  for(const [x,z,y]of [[-41,27,1.49],[-40,31,1.7],[-35,32,1.8],[72,12,1.10],[76,14,1.2]]){
    m.turf(()=>crown(m,x,y-.17,z,1.17,1.04,0x688047,x,m.near));
    m.rect(x,z,1.36,1.427,y+.86);
  }
  for(const [x,z,y]of [[-45,25,1.45],[-38,36,2.2],[-34,33,1.9],[-31,34,2],[-24,33,1.9],
    [-66,71,7.24],[-59,72,7.35],[-51,71,7.09],[-44,68,6.5],[-37,67,6.29],[-29,68,6.21],[-22,68,6.08]]) {
    const tall=z>55,h=(tall?3.55:.92)*(.81+.64*rand(x+z));
    const w=h*(tall?1.17:1.43);
    m.turf(()=>crown(m,x,y-.684*h,z,w,1.289*h,0x68723e,x+z,m.near||tall));
    m.foliage(()=>crown(m,x+.36,y-.369*h,z-.117,w*.935,1.415*h,0x57703c,x-z,m.near));
    m.rect(x,z,w*1.21,w*1.19,y+h*.82);
  }
  m.turf(()=>{
    if(!m.near) {
      for(let i=0;i<21;i++) {
        const x=-27.1+i*1.448,z=18.37+.627*sin(i*.52);
        const y=grade(z),h=.418+.348*rand(i);
        m.tri([x-.916,y-.046,z],[x+.743,y-.076,z-.17],[x+.061,y+h,z+.3],0x82844b);
        m.tri([x-.127,y-.072,z-.762],[x+.186,y-.06,z+.575],[x-.308,y+h*.913,z],0x92914d);
      }
      return;
    }
    // Sparser straw and broken sod among the stone mounds.
    for(const [x,z,w,d]of [[-8,6.15,7.425,5.419],[-.53,-9.05,6.28,3.82],
      [-17.58,-9.3,6.79,3.89],[15.67,7.42,7.97,6.82],[-19.25,6.15,4.14,3.98]]){
      for(let i=0;i<32;i++){
        const a=i*TAU/32,s=x*41+i,r=.946+.265*rand(18+s);
        const u=x+cos(a)*w*r,v=z+sin(a)*d*r;
        if(i%2===0)sod(m,u,v,.517+rand(s),.33+.403*rand(s+9),s,i%3?0x889557:0x9fa765);
        for(let j=0;j<3;j++){
          const X=u+.497*(rand(s+j+21)-.5),Z=v+.498*(rand(s+j+34)-.5);
          grass(m,X,Z,grade(Z),.101+.089*rand(s-j),s+j);
        }
      }
    }
    // Wind-blown stems at the edge of the cultivated patch.
    for(let i=0;i<58;i++){
      const x=-27.76+.523*i,z=18.37+.644*sin(i*.198);
      if(i%4===0)sod(m,x,z,1.47,.714,i,0x87934f);
      for(let j=0;j<3;j++) {
        const u=x+.47*rand(i*11+j),v=z+.728*(rand(i*7+j)-.5);
        grass(m,u,v,grade(v),.26+.32*rand(i*5+j),i*6.583+j);
        if((i+j)%3===0)blossom(m,u,v,.47+.42*rand(i*9+j),i*22+j);
      }
    }
    for(let i=0;i<66;i++){
      const x=11.13+4.08*rand(i+212),z=-17.72+11.239*rand(i+42);
      if(x>12+(z+13)*-.445)continue;
      grass(m,x,z,grade(z),.091+.087*rand(i),i);
    }
    for(const [x,z]of [[-28,-15],[-16.5,-16.76],[-13,-3],[-1,-14],
      [4,-14],[6,-14.92],[11,-17],[21,-17],[20,-10],[16,-5],[26,1],[26,8],
      [26,13],[-8,16],[11,11.35],[-25,9.136],[-11,11.02]]){
      sod(m,x,z,1.32,.69,x*z,0x949f59);
      for(let j=0;j<12;j++){
        const s=x+77*j,u=x+1.867*(rand(s)-.5),v=z+1.63*(rand(s+1)-.5);
        const h=.107+.073*rand(s+2);
        grass(m,u,v,grade(v),h,s);
      }
    }
  });
}
export function unpyongCairns(m) {
  // Main axis east-west. The square setting adjoins the west end.
  mound(m,6,-8,6.15,14.5,10.5,1.95,0,2);
  apron(m,-19.25,6.15);
  mound(m,8,-.53,-9.05,12,7,1.5,0,4.35);
  mound(m,9,-17.58,-9.3,13,7,1.5,0,3.07);
  // Recorded inner rectangle and NE-SW fall. A few stones extend the
  // surviving loose toe to about 17 m along that axis.
  mound(m,10,15.67,7.42,13.5,9,1.52,-45*DEG,4.12);
  board(m,9.76,-12.5);
  posts(m);
  trail(m,way,147);
  trail(m,spur,983,true);
  meadow(m);
}
