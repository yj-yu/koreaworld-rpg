// Songhwa Street. All surveyed plan coordinates use metres east and
// south from w1052254990. Keep both halves in one frame until packing.
import { TEX, PI, TAU, DEG, sin, cos, hypot, min, max, abs, round, mix, tint } from './model-kit.mjs';

const white=0xffffff,ivory=0xf1f0e8,shell=0xe3e4df,stone=0xd4d1c7,grey=0xa5a7a2,roof=0x909793;
const glass=0x476372,smoke=0x324753,blue=0x729cc0,cyan=0x93bac9,copper=0xb9794a;
const dark=0x36434c,iron=0x616e71,warm=0xe7d4ac,pale=0xc0ccc7;
const signs=[-1,1],G=TEX.ivy,A=TEX.arch,R=TEX.dorm;
const balcony=[G,4,4,148,132,8,8],shaft=[G,152,4,203,132,3,8],slot=[G,207,4,229,132,1,8];
const sweep=[G,233,4,252,132],aperture=[G,4,136,149,251,5,5],weave=[G,152,136,252,252,4,4];
const bays=[A,4,4,124,95],door=[A,131,4,251,95],bronze=[A,4,99,116,164],grille=[A,120,99,192,164];
const strip=[A,195,99,212,164],lamp=[A,216,99,252,128],ice=[A,216,132,252,164];
const paving=[A,4,168,129,252],tiles=[A,132,168,252,252];
const dim=[G,234,8,251,72],flood=[G,234,75,251,132];
const wash=(level,total)=>[G,234,132-128*(level+1)/total,251,132-128*level/total];
const windows=[R,4,4,154,148,6,8],blueBays=[R,160,4,252,148,4,8];
const warmBays=[R,4,152,144,252,4,5],curtain=[R,148,152,252,252,4,5];
const uv=(x,y)=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
function patch([t,x,y,u,v,n=1,h=1],w=n,d=h,seed=0){
  const a=abs(seed*3)%(n-w+1),b=abs(seed*5)%(h-d+1),dx=(u-x)/n,dy=(v-y)/h;
  const l=x+dx*a,r=l+dx*w,p=y+dy*b,q=p+dy*d;
  return [t,[uv(l,q),uv(r,q),uv(r,p),uv(l,p)]];
}
const polar=(x,z,r,theta)=>[x+r*cos(theta*DEG),z+r*sin(theta*DEG)];
const segment=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
const at=([x,z],y)=>[x,y,z];
function line(m,a,b,y,h,c,src){
  m.face(at(a,y),at(b,y),at(b,h),at(a,h),c,...(src?patch(src):[]));
}
function wall(m,x,z,w,y,h,c,src){
  line(m,[x-w*.5,z],[x+w*.5,z],y,h,c,src);
}
function tile(m,x,z,w,d,y,c,src){
  const l=x-w*.5,r=x+w*.5,p=z-d*.5,q=z+d*.5;
  m.face([l,y,q],[r,y,q],[r,y,p],[l,y,p],c,...(src?patch(src):[]));
}
function frame(m,a,b,draw){
  m.frame((a[0]+b[0])*.5,(a[1]+b[1])*.5,Math.atan2(b[1]-a[1],b[0]-a[0]),()=>draw(segment(a,b)));
}
function stack(m,a,b,y,h,c,tex,cols,rows,seed=0){
  const n=tex[5],r=tex[6],nx=max(1,round(cols)),ny=max(1,round(rows));
  for(let i=0;i<nx;i+=n)for(let j=0;j<ny;j+=r){
    const w=min(nx-i,n),d=min(ny-j,r),l=mix(a,b,i/nx),u=mix(a,b,(i+w)/nx);
    const p=y+(h-y)*j/ny,q=y+(h-y)*(j+d)/ny;
    m.face(at(l,p),at(u,p),at(u,q),at(l,q),c,...patch(tex,w,d,seed+j+3*i));
  }
}
function deck(m,x,z,w,d,y,c=stone,grid=4.8){
  m.tread(x,z,w,d,y);
  for(const s of signs){
    wall(m,x,z+s*d*.5,w,-.45,y,grey);
    line(m,[x+s*w*.5,z-d*.5],[x+s*w*.5,z+d*.5],-.45,y,grey);
  }
  if(!m.near)return tile(m,x,z,w,d,y,tint(c,.94));
  const n=max(1,round(w/grid)),j=max(1,round(d/grid));
  for(let i=0;i<n;i++)for(let k=0;k<j;k++)
    tile(m,x+w*((i+.5)/n-.5),z+d*((k+.5)/j-.5),w/n,d/j,y,c,paving);
}
function arc(x,z,r,a,b,n){
  return Array.from({length:n+1},(_,i)=>polar(x,z,r,a+(b-a)*i/n));
}
function ledge(m,a,b,c,d,y,color,tx){
  m.face(at(a,y),at(b,y),at(c,y),at(d,y),color,...(tx?patch(tx):[]));
}
function part(m,x,z,r,d,a,b,n,draw){
  for(let i=0;i<n;i++){
    const u=a+(b-a)*i/n,v=a+(b-a)*(i+1)/n;
    draw(polar(x,z,r,u),polar(x,z,r,v),polar(x,z,d,v),polar(x,z,d,u),i);
  }
}
function rim(m,x,z,r,d,a,b,n,y,h,c,bottom=false){
  part(m,x,z,r,d,a,b,n,(p,q,v,u)=>{
    line(m,p,q,y,h,c);
    ledge(m,p,q,v,u,h,tint(c,.95));
    if(bottom)ledge(m,p,q,v,u,y,tint(c,.71));
  });
}
function planted(m,x,z,w,d){
  m.box(x,z,w,d,-.18,.49,pale);
  m.rect(x,z,w+.1,d+.064,1.416);
  m.turf(()=>tile(m,x,z,w-.16,d-.18,.524,0x728e4d));
}
function post(m,x,z,w,y,h,c){
  m.box(x,z,w,w,y,h,c);
}
function bench(m,x,z,a){
  if(!m.near)return;
  m.frame(x,z,a,()=>{
    m.rect(0,0,2.5,.69,1.06);
    for(const s of signs)post(m,s*.89,0,.17,0,.57,iron);
    m.box(0,0,2.46,.6,.49,.61,0xb48a61);
    m.box(0,-.24,2.46,.115,.613,1.04,0xa77a55);
  });
}
function lantern(m,x,z,angle){
  if(!m.near)return;
  m.frame(x,z,angle,()=>{
    post(m,0,0,.19,-.34,7.3,iron);
    post(m,0,0,.36,-.25,1.17,grey);
    m.rect(0,0,.36,.36,7.5);
    for(const s of signs){
      m.beam([0,6.26,0],[s*1.16,7.37,0],.116,iron);
      m.beam([s*1.16,7.37,0],[s*2.44,7.64,0],.104,iron);
      m.box(s*2.46,0,.95,.32,7.46,7.67,grey);
      tile(m,s*2.46,0,.88,.311,7.43,white,ice);
    }
  });
}
function crown(m,x,z,r,y,h,seed,c,n=6){
  const pt=(i,s)=>{
    const u=(i%n)*TAU/n+seed,d=r*(1+.09*sin(i*2.2+seed))*(s?.706:1);
    return [x+d*cos(u),y+(h-y)*((s?.695:.273)+.07*cos(seed+3*(i%n))),z+d*sin(u)];
  };
  for(let i=0;i<n;i++){
    const a=pt(i,0),b=pt((i+1)%n,0),d=pt(i,1),e=pt((i+1)%n,1);
    m.tri(a,[x,y,z],b,tint(c,.83));
    m.face(a,b,e,d,c);
    m.tri(d,e,[x+.09*r,h,z],tint(c,1.08));
  }
}
function lime(m,x,z,i,r=2.43){
  const h=7.9+sin(i*.84),b=0x645c50;
  const c=[0x668646,0x70944c,0x65804c,0x5f8048][i%4];
  if(m.near)post(m,x,z,.206,-.25,4.8,b);
  else {
    wall(m,x,z,.26,-.25,4.8,b);
    line(m,[x,z-.13],[x,z+.13],-.25,4.8,b);
  }
  m.rect(x,z,.258,.258,5);
  m.rect(x,z,2.08*r,2.08*r,h,3.16);
  if(m.near)for(let j=0;j<3;j++){
    const u=i+j*TAU/3;
    m.beam([x,2.88,z],[x+cos(u)*r*.61,4.87,z+sin(u)*r*.61],.126,b,3);
    m.beam([x+cos(u)*.56,3.69,z+sin(u)*.56],[x+cos(u+.18)*r*.5,6,z+sin(u+.18)*r*.5],.09,b,3);
  }
  m.foliage(()=>crown(m,x,z,m.near?r:r*1.04,3.29,h,i,c,m.near?8:4));
}
// A recess has a solid back, an open apron, and independent shop glazing.
// No interior routes enter a residential wing.
function retail(m,a,b,y,h,i,entry=false){
  const w=segment(a,b);
  if(!m.near)return line(m,a,b,y,h,i%3===1?0x627b80:glass);
  frame(m,a,b,()=>{
    const n=max(1,round(w/4.96));
    const u=w/n;
    wall(m,0,0,w,y,h,smoke);
    for(let j=0;j<n;j++){
      const x=(j+.5)*u-w*.5,useDoor=entry&&j===Math.floor(n/2);
      const paleGlass=(i+j)%4===1?0xc0dbdf:(i+j)%4===2?0xe1c9a9:white;
      wall(m,x,.041,u-.162,y+.16,h-.465,useDoor?white:paleGlass,useDoor?door:bays);
      if(useDoor){
        for(const s of signs)post(m,x+s*u*.085,.107,.053,y+1.35,y+2.09,warm);
        m.box(x,.14,u,.46,h-.68,h-.52,grey);
        tile(m,x,.188,u*.84,.29,h-.711,white,lamp);
      }
      if(j)post(m,x-u*.5,.079,.192,y+.018,h-.35,ivory);
    }
    wall(m,0,.074,w,y,y+.15,iron);
    wall(m,0,.062,w,h-.452,h-.042,i%4?stone:copper);
  });
}

// w1052254990 is a five-storey podium made of six intersecting circular
// fronts. At the north bend the pavement follows the mapped service road.
const petals=[
  [25.62,19.01,19.26],[-1.82,21.1,19.15],[-25.62,23.39,19.12],
  [-16.72,-1.53,19.1],[-3.16,-23.36,17.62],[10.84,-3.29,19.26]
];
function seam([x,z,r],[u,v,d]){
  const t=hypot(u-x,v-z),w=(t*t+r*r-d*d)/(2*t),k=Math.sqrt(max(0,r*r-w*w));
  return [x+((u-x)*w+(v-z)*k)/t,z+((v-z)*w-(u-x)*k)/t];
}
function podiumEdge(i,delta,n){
  const parts=petals.map(([x,z,r])=>[x,z,r+delta]);
  const p=parts[i],l=seam(parts[(i+5)%6],p),r=seam(p,parts[(i+1)%6]);
  const az=([x,z])=>Math.atan2(z-p[1],x-p[0])/DEG;
  const a=az(l),b=az(r);
  return arc(...p,a,b+(b<a?360:0),n);
}
function baseMall(m){
  const ring=[];
  const y=4.73,floor=3.985,cap=y+4*floor;
  for(let i=0;i<6;i++){
    const n=(i%2===0?2:1)*(m.near?7:4);
    const low=podiumEdge(i,-2.02,n),middle=podiumEdge(i,-.61,n);
    const outer=podiumEdge(i,0,n),edge=podiumEdge(i,.116,n);
    ring.push(...low.slice(0,n));
    for(let j=0;j<n;j++){
      const a=low[j+1],b=low[j],p=middle[j+1],q=middle[j],v=outer[j],u=outer[j+1];
      const guest=j===Math.floor(n*.5)||j===Math.floor(n*.25)&&i===2;
      line(m,a,b,-.65,.16,iron);
      retail(m,a,b,.16,y,j,guest);
      ledge(m,a,b,v,u,y,0xb6b8b4);
      if(!m.near){
        stack(m,u,v,y,cap,ivory,warmBays,segment(u,v)/2.8,4,i+j);
        m.tri(at(u,cap),at(v,cap),[0,cap,0],grey);
        continue;
      }
      if(!(j%2)||guest){
        const [x,z]=mix(a,u,.61);
        const w=guest?.516:.388;
        post(m,x,z,w,-.28,y,shell);
        post(m,x,z,w+.133,-.271,.516,iron);
        m.rect(x,z,w+.15,w+.15,y+.03);
      }
      if(guest){
        frame(m,a,b,w=>{
          wall(m,0,.112,w*.81,3.58,4.13,ivory,bronze);
          wall(m,0,.152,w*.58,3.73,3.84,white,lamp);
          m.box(0,1.05,w-.1,2.17,4.21,4.48,ivory);
          tile(m,0,1.46,w*.64,.496,4.184,white,lamp);
          m.rect(0,1.03,w,2.25,4.68,4.15);
        });
      }
      for(let k=0;k<4;k++){
        const h=y+k*floor;
        const color=k===0&&(i===2||i===1)?0xd3aa7e:ivory;
        line(m,u,v,h,h+.76,color,k===3?flood:dim);
        ledge(m,p,q,v,u,h+.76,grey);
        stack(m,p,q,h+.75,h+floor,k===3?cyan:white,curtain,max(2,round(segment(p,q)/1.43)),1,k+j);
        ledge(m,p,q,v,u,h+floor,0xb5b9b5);
        if((i+j*3+k)%7===1)line(m,edge[j+1],edge[j],h+.4,h+.521,white,strip);
      }
      line(m,edge[j+1],edge[j],cap-.869,cap+.239,ivory);
      line(m,u,v,cap+.241,cap+1.14,pale,grille);
      m.tri(at(u,cap+.26),at(v,cap+.26),[0,cap+.26,0],roof);
      m.rect(a[0],a[1],.28,.28,y);
      m.block([a,b,v,u],cap+.8,y-.09);
    }
  }
  m.block(ring,cap+.8);
  if(!m.near)return;
  // The photographed roof edge has a few short shrubs on the south side.
  for(let i=0;i<12;i++){
    const [x,z]=polar(i<6?-25.6:25.62,i<6?23.4:19.01,16.8,(i%6)*18+(i<6?83:6));
    m.foliage(()=>crown(m,x,z,1.01,cap+.29,cap+2.28+.36*cos(i),i,0x72834a,5));
  }
}

// The three round ends of w1052254989 converge on recessed central
// shafts. The main tower has 75 residential bands above the five-storey
// podium. The overall height to the mast tip follows the CTBUH estimate.
const wings=[
  [21.45,18.93,11.07,-57,122.5,[-.63,21.71]],
  [-22.01,20.66,11.03,54.5,232.5,[-15.61,-1.04]],
  [-3.76,-16.08,11.03,195,352,[11.44,-2.7]]
];
const base=20.78,pitch=3.078,top=base+pitch*75;
function flower(m,outer,apron,count,i){
  const c=wing=>Math.max(.029,Math.sin(PI*wing/count))**.548;
  const end=j=>top-23+22.61*c(j),peak=j=>top+2.71+9.29*c(j),spring=j=>144+24.1*c(j);
  for(let j=0;j<count;j++){
    const a=outer[j],b=outer[j+1],u=apron[j],v=apron[j+1];
    const s=spring(j),t=spring(j+1),h=end(j),k=end(j+1);
    m.face(at(a,h),at(b,k),at(b,peak(j+1)),at(a,peak(j)),ivory);
    m.face(at(a,s),at(b,t),at(b,t+5.93),at(a,s+5.93),shell);
    if(!m.near)continue;
    m.face(at(a,h-.44),at(b,k-.44),at(b,k),at(a,h),white);
    m.face(at(u,peak(j)-.22),at(v,peak(j+1)-.22),at(b,peak(j+1)),at(a,peak(j)),white);
    m.face(at(u,top-4.93),at(v,top-4.93),at(v,peak(j+1)-.22),at(u,peak(j)-.22),pale);
    // Open-work slots in the curved white frame above the blue bays.
    for(let l=0;l<4;l++){
      const p=(f,d)=>at(mix(a,b,f).map((x,id)=>x+.039*(x-wings[i][id])/11),s+(t-s)*f+d);
      const f=(l+.18)/4,g=(l+.65)/4;
      m.face(p(f,.81),p(g,.81),p(g,5.21),p(f,5.21),glass);
    }
  }
}
function lobe(m,i){
  const [x,z,r,a,b]=wings[i],n=m.near?12:7;
  const ring=k=>arc(x,z,r+k,a,b,n);
  const glassArc=ring(0),edge=ring(.371),petal=ring(.537);
  const toCenter=[-1.1,6.31];
  for(let j=0;j<n;j++){
    const u=glassArc[j],v=glassArc[j+1];
    const w=segment(u,v);
    stack(m,u,v,base,base+pitch*48,0x88c1e0,balcony,w/2.51,48,j+i*2);
    stack(m,u,v,base+pitch*48,top,0xecf2f4,balcony,w/2.51,27,j+i*3);
    m.tri(at(u,top),at(v,top),at(toCenter,top),roof);
    if(!m.near)continue;
    const p=edge[j],q=edge[j+1];
    for(let k=0;k<75;k++){
      const y=base+pitch*k,h=y+.701;
      ledge(m,u,v,q,p,y,tint(smoke,1.11));
      line(m,p,q,y,h,k<48?i===1?0x81b9d5:0x86bfda:0xe6edef,k<11?wash(k,11):null);
    }
    line(m,u,v,top-.08,top+.71,stone);
    if(j===0||j===n-1){
      const g=j===0?u:v,d=j===0?p:q;
      line(m,g,d,base,top,shell);
    }
  }
  flower(m,petal,ring(-.35),n,i);
  return [glassArc[0],glassArc[n]];
}
function spine(m,a,b,seed,side){
  const w=segment(a,b);
  frame(m,a,b,()=>{
    const z=0;
    const glow=(u,v,h,y,c)=>wall(m,u,v,h,y,c,white,sweep);
    const u=-w*.5;
    // A pale vertical return frames each strip of punched windows.
    const defs=[[0,.087,null],[.087,.297,slot],[.297,.409,null],[.409,.876,shaft],[.876,.96,slot],[.96,1,null]];
    for(const [l,r,t] of defs){
      const left=u+w*l,right=u+w*r;
      const col=l>.4?cyan:ivory;
      if(!t){wall(m,(left+right)*.5,z,right-left,base,top,col);continue;}
      stack(m,[left,z],[right,z],base,top,white,t,t===shaft?2:1,75,seed*5+round(l*10));
    }
    if(!m.near)return;
    for(const [l,r,c]of [[0,.071,ivory],[.307,.408,white],[.921,.974,0xcadbe2]]){
      const x=u+w*(l+r)*.5;
      m.box(x,0,(r-l)*w,.53,base,top+.44,c);
      if(l===.307){
        for(const [y,h] of [[base,base+73],[103,127.7],[150,171.3],[193,220.6],[top-24,top+1.35]])
          glow(x,side*.284,w*.075,y,h);
      }
    }
    for(let j=0;j<5;j++){
      const y=base+pitch*(j*15+.96);
      wall(m,w*.129,side*.031,w*.44,y,y+.38,stone);
    }
  });
}
function tower(m){
  baseMall(m);
  const tips=wings.map((_,j)=>lobe(m,j));
  const topCenter=[-1.1,6.31];
  for(let i=0;i<3;i++){
    const a=tips[i][1],b=tips[(i+1)%3][0],c=wings[i][5];
    spine(m,a,c,i,-1);spine(m,b,c,i+2,1);
    for(const [p,q] of [[a,c],[c,b]])m.tri(at(p,top),at(q,top),at(topCenter,top),roof);
    // Each recessed strip splits into a pair of small, flaring fins.
    for(const edge of [a,b]){
      const n=m.near?6:3,p=mix(edge,c,.09);
      const atRoof=t=>mix(p,c,t);
      const peak=t=>top+2.86+9.39*sin(.93*PI*t)**.67;
      const low=t=>top-2.05-6.27*(1-t)**2;
      for(let j=0;j<n;j++){
        const l=j/n,r=(j+1)/n,u=atRoof(l),v=atRoof(r);
        const offset=pt=>mix(topCenter,pt,1.021);
        const x=offset(u),z=offset(v);
        const y0=low(l)+1.26,y1=low(r)+1.26;
        m.face(at(x,y0),at(z,y1),at(z,peak(r)),at(x,peak(l)),j<n/2?0xc8dce0:ivory,...patch(sweep));
        if(!m.near)continue;
        const h0=peak(l)-1.2,h1=peak(r)-1.2;
        m.face(at(x,low(l)),at(z,low(r)),at(z,y1),at(x,y0),0x6492ad);
        m.face(at(u,top-1.38),at(v,top-1.38),at(v,h1),at(u,h0),pale);
        m.face(at(x,peak(l)),at(z,peak(r)),at(v,h1),at(u,h0),white);
        if(j<4)m.beam(at(x,y0),at(x,peak(l)),.23,ivory);
      }
    }
  }
  m.frame(topCenter[0],topCenter[1],0,()=>{
    m.ring(0,0,8.64,8.64,top,7.12,7.12,top+7.49,pale,m.near?18:9);
    for(let j=0;j<3;j++){
      const a=j*120-102,n=m.near?7:3;
      const p=arc(0,0,8.68,a,a+119.8,n);
      for(let i=0;i<n;i++){
        const h=k=>top+9.91+3.79*sin(PI*k/n);
        m.face(at(p[i],top+4),at(p[i+1],top+4),at(p[i+1],h(i+1)),at(p[i],h(i)),white,...patch(sweep));
      }
    }
    post(m,0,0,m.near?.46:.69,top+7,274,dark);
    for(const s of signs)wall(m,0,s*.36,.57,270.93,273.99,white,lamp);
    if(!m.near)return;
    for(let i=0;i<3;i++){
      const u=i*TAU/3;
      m.beam([1.11*cos(u),top+7.5,1.11*sin(u)],[0,273,0],.136,grey);
    }
    for(let j=0;j<11;j++){
      const y=top+8+j*1.27;
      post(m,0,0,1.52-j*.1,y,y+.123,grey);
    }
  });
}

export function songhwa(m){
  tower(m);
  eastBlock(m);
  avenue(m);
}

// The southern block is a five-part descending arc behind the shop.
// Angles and changes in height follow parts 1180098740 to 1180098746.
const eX=51.3,eZ=128.97;
function crescent(m){
  const theta=[258.13,283.86,310.19,337.9,365.11,392.56];
  const pieces=[28,25,22,19,16],base=5.55,step=3.24;
  for(let j=0;j<5;j++){
    const a=theta[j],b=theta[j+1],count=pieces[j],top=base+step*(count-1);
    const hole=j===0||j===2,glassWing=j===1||j===3;
    const lo=base+step*(j===0?9:6),hi=lo+step*(j===0?8:7);
    const n=m.near?5:3;
    const ro=62.25,ri=47.65;
    part(m,eX,eZ,58.18,ri,a,b,n,(x,y,d,c,i)=>{
      retail(m,y,x,0,base,i+j,i===0||i===3);
      m.block([x,y,d,c],base+.14);
    });
    part(m,eX,eZ,ro,ri,a,b,n,(p,q,v,u,i)=>{
      const open=hole&&(m.near?i===1||i===2:i===1);
      const t=a+(b-a)*i/n,t1=a+(b-a)*(i+1)/n;
      const z=polar(eX,eZ,58.18,t),w=polar(eX,eZ,58.18,t1);
      const paint=(y,h)=>{
        const rows=round((h-y)/step);
        stack(m,q,p,y,h,white,aperture,segment(p,q)/3.61,rows,j*5+i);
        stack(m,u,v,y,h,white,aperture,segment(u,v)/3.3,rows,j+i);
      };
      if(open){
        paint(base,lo);
        paint(hi,top);
        ledge(m,p,q,v,u,lo,grey);
        ledge(m,p,q,v,u,hi,0x809097);
        line(m,p,q,hi,hi+.34,blue);
        if(i===1)stack(m,p,u,lo,hi,0x82a5bf,blueBays,4,7,j);
        if(i===(m.near?2:1))line(m,v,q,lo,hi,0x96adc0);
      }else paint(base,top);
      ledge(m,p,q,w,z,base,0x929da2);
      ledge(m,p,q,v,u,top,grey);
      m.block([p,q,v,u],top,base-.03);
      if(glassWing&&i>=(m.near?2:1)){
        const y=base+step*(j===1?7:5),h=y+step*8;
        const outside=r=>[polar(eX,eZ,r,t),polar(eX,eZ,r,t1)];
        const panel=(l,r,d,color)=>line(m,...outside(d),l,r,color);
        stack(m,...outside(ro+.259),y,h,white,curtain,2,8,j+i);
        panel(y,y+1.38,ro+.43,copper);
        panel(h-1.38,h,ro+.43,copper);
        if(i===(m.near?2:1)||i===n-1){
          const angle=i===n-1?t1:t;
          const side=i===n-1?-1:1;
          line(m,polar(eX,eZ,ro+.448,angle),polar(eX,eZ,ro+.448,angle+side*.94),y,h,copper);
        }
        if(m.near)for(let k=0;k<8;k++)panel(y+step*k+.5,y+step*k+.74,ro+.35,ivory);
      }
      if(m.near){
        // Outer horizontal rails are proud of the recessed aperture field.
        for(let k=0;k<count-1;k++){
          const y=base+k*step;
          if(open&&y>=lo-.01&&y<hi-.01)continue;
          if(glassWing&&i>=2&&k>=(j===1?7:5)&&k<(j===1?15:13))continue;
          line(m,polar(eX,eZ,ro+.122,t),polar(eX,eZ,ro+.122,t1),y,y+.3,shell);
          line(m,polar(eX,eZ,ri-.122,t),polar(eX,eZ,ri-.122,t1),y,y+.305,shell);
        }
      }
    });
    for(const t of [a,b]){
      const p=polar(eX,eZ,ri,t),q=polar(eX,eZ,ro,t);
      if(t===a&&j!==0)continue;
      const l=t===a||j===4?base:top-3*step;
      stack(m,p,q,l,top,white,windows,5,(top-l)/step,j);
      if(t===a||j===4)line(m,p,polar(eX,eZ,58.18,t),-.49,base,ivory);
      if(m.near&&l===base){
        const r=polar(eX,eZ,ri+3,t+(t===a?-.08:.08)),s=polar(eX,eZ,ro-2.7,t+(t===a?-.08:.08));
        stack(m,r,s,base+.2,top-.1,0x8aaaca,blueBays,3,count-1,2);
      }
    }
    // Narrow stacks of square windows split the different-height wings.
    const pier=(r,t)=>{
      const p=polar(eX,eZ,r,t);
      m.frame(...p,(t-90)*DEG,()=>{
        m.box(0,0,2.43,1.32,base,top+1.35,shell);
        stack(m,[-.87,.681],[.87,.681],base,top,white,slot,1,count-1,j);
        if(m.near)wall(m,0,.701,1.34,base,base+.39,white,strip);
      });
    };
    pier(ro,a+.86);
    if(m.near)pier(ri-.09,b-1);
    rim(m,eX,eZ,ro+.1,ro-1.08,a,b,n,top-.5,top+.67,ivory);
    if(!m.near)continue;
    const y=top+.18;
    part(m,eX,eZ,59.32,50.9,a+.71,b-1.09,4,(p,q,v,u,i)=>{
      line(m,p,q,y,y+2.24,smoke,grille);
      line(m,u,v,y,y+2.25,pale);
      ledge(m,p,q,v,u,y+2.26,stone);
      if(i===0)line(m,p,u,y,y+2.26,stone);
      if(i===3)line(m,v,q,y,y+2.26,stone);
    });
  }
}
function capDome(m,x,z,r,h){
  const n=m.near?18:9;
  m.ring(x,z,r,r,h,r*.72,r*.72,h+1.47,cyan,n);
  m.ring(x,z,r*.706,r*.706,h+1.48,r*.19,r*.19,h+2.32,0xb5d6db,n);
  if(!m.near)return;
  for(let i=0;i<n;i+=2){
    const a=polar(x,z,r,i*360/n);
    m.beam(at(a,h+.05),at([x,z],h+2.62),.097,ivory);
  }
  m.disc(x,z,r*.163,h+2.32,h+2.47,stone,9);
}
function drum(m,x,z,r,y){
  const n=m.near?16:10,canopy=4.71;
  part(m,x,z,r,r-.61,0,360,n,(p,q,v,u,i)=>{
    retail(m,v,u,-.08,canopy,i,i%5===0);
    m.block([u,v,[x,z]],y);
    m.block([p,q,v,u],y,canopy-.22);
    ledge(m,p,q,v,u,canopy,grey);
    stack(m,p,q,canopy,y,0x98b3b7,curtain,3,7,i);
    if(!m.near)return;
    if(i%2===0)post(m,p[0],p[1],.37,canopy,y,ivory);
    line(m,mix([x,z],p,1.007),mix([x,z],q,1.007),y-1.63,y,smoke,grille);
  });
  for(const h of [8.14,15.49,21.64,y]){
    if(!m.near&&h!==y)continue;
    rim(m,x,z,r+.73,r-.18,0,360,n,h-.74,h+.24,ivory,true);
  }
  m.disc(x,z,r+.46,y+.03,y+.34,roof,n);
  capDome(m,x,z,r*.83,y+.37);
}

// Retail galleries face both the landscaped street and the inner court.
// The sector over the mapped access lane remains a clear underpass.
function gallery(m,x,z,r,d,a,b,h,levels,options={}){
  const {over=0,wood=false,outer=true,inner=true,portions=0,ports=[]}=options;
  const n=portions||max(3,round((b-a)*DEG*r/(m.near?6.18:12.2)));
  const y=over||-.29,first=over?y:min(4.76,h-2);
  part(m,x,z,r,d,a,b,n,(p,q,v,u,i)=>{
    const passage=ports.includes(i);
    // A projecting lintel and the paired door pulls on the court side
    // remain in the same collision surface as the shopfront.
    const edge=pt=>inner&&!over&&!passage?mix([x,z],pt,1-.381/d):pt;
    m.block([p,q,edge(v),edge(u)],h+.34,passage?first-.05:over||undefined);
    if(passage){
      // Public covered links keep the two courtyards accessible. Exact
      // ground-floor openings are unknown, so the bays follow the piers.
      ledge(m,p,q,v,u,first,stone);
      for(const [x,z]of [[p,u],[q,v]]){
        line(m,x,z,-.41,first,stone);
        if(!m.near)continue;
        const a=mix(x,z,.22),b=mix(x,z,.81);
        const offset=(x===p?q:p),back=x===p?v:u;
        // The shop glazing and bronze jambs project past the structural
        // wall, including at the inner corners of the passage.
        m.block([x,mix(x,offset,.041),mix(z,back,.055),z],first);
        const xtra=offset.map((v,i)=>(v-x[i])*.013);
        line(m,a.map((v,i)=>v+xtra[i]),b.map((v,i)=>v+xtra[i]),.63,3.78,0xb7b094,bronze);
      }
      if(m.near)frame(m,mix(p,q,.5),mix(u,v,.5),w=>{
        for(let k=0;k<3;k++)tile(m,w*(k-1)*.292,0,1.23,.63,first-.087,white,lamp);
      });
    }
    if(!over&&!passage){
      if(outer)retail(m,q,p,y,first,i,i%4===1);
      if(inner)retail(m,u,v,y,first,i+2,i%5===0);
    }
    if(outer){
      stack(m,p,q,first,h,wood?0xcbb392:0xb1c4c1,curtain,segment(p,q)/2.06,max(1,levels-1),i+1);
      if(wood){
        const theta=j=>a+(b-a)*j/n;
        const l=polar(x,z,r+.21,theta(i)),t=polar(x,z,r+.21,theta(i+1));
        const band=(lo,hi,y,h,c,src)=>line(m,mix(l,t,lo),mix(l,t,hi),y,h,c,src);
        if(x<0){
          // The west rotunda has broad horizontal fascias, with copper
          // panels between bands. Six levels are paired on the outside.
          const bay=(h-first)/5;
          for(let k=0;k<5;k+=2){
            const y=first+bay*k;
            band(0,1,y,y+1.19,ivory,k?dim:sweep);
            if(m.near){
              if(i%3!==0)band(.39,.68,y+1.19,y+2.88,copper,bronze);
              band(0,.114,y+1.19,min(h,y+2*bay),shell);
              const sx=polar(x,z,r+.257,theta(i)),ex=polar(x,z,r+.257,theta(i+1));
              line(m,sx,ex,y+.14,y+.24,white,strip);
            }
          }
        }else if(i<10){
          // The 2024 view from the south shows a pale and dark comb
          // over a long opening beside the bridge, stepped at the ends.
          const lo=first+.16,mid=10.29,high=14.51;
          if(m.near){
            band(0,1,first-.86,first-.34,copper,bronze);
            m.block([polar(x,z,r+.49,theta(i)),polar(x,z,r+.49,theta(i+1)),q,p],h+.33,first-.89);
          }
          const left=i>=1&&i<=4,right=i===6||i===7;
          if(left||right){
            if(m.near)stack(m,l,t,mid,high,0x3c4e65,curtain,3,1,i);
            else band(0,1,mid,high,0x212e43);
          }
          for(let j=0;j<3;j++){
            const m0=j/3+.023,m1=j/3+(i%2?.261:.243);
            const cap=j===1&&i%2?mid+.63:mid;
            band(m0,m1,lo,left||right?cap:h-.18,ivory,m.near?dim:null);
            if(left||right)band(m0,m1,high,h-.18,shell);
            if(!m.near)continue;
            const rib=pt=>polar(x,z,r+.38,theta(i+pt));
            const p=rib(m0);
            const v=mix(l,t,m0);
            const top=left||right?cap:h-.18;
            line(m,p,v,lo,top,grey);
            if(left||right)line(m,p,v,high,h-.18,grey);
          }
        }else{
          const a0=i%3!==2?0:.1,a1=i%3===2?.43:i%2?.85:.72;
          band(a0,a1,first+.72,h-.98,0xd5c7b0,bronze);
          if(m.near&&i%3===2)band(.88,1,first+.72,h-.88,ivory);
        }
      }
    }
    if(inner)stack(m,v,u,first,h,0xc1cccc,curtain,segment(u,v)/2.22,max(1,levels-1),i+1);
    if(over)ledge(m,p,q,v,u,over,grey);
    ledge(m,p,q,v,u,h,roof,m.near?tiles:null);
    if(i===0)line(m,u,p,y,h,pale);
    if(i===n-1)line(m,q,v,y,h,stone);
    if(!m.near)return;
    if(outer&&!(i%3)){
      const t=a+(b-a)*i/n;
      const [u,v]=polar(x,z,r+.123,t);
      post(m,u,v,.293,y,h,ivory);
      if(!over)m.rect(u,v,.35,.35,h);
    }
    if(inner&&!(i%3)){
      const t=a+(b-a)*i/n;
      const [u,v]=polar(x,z,d-.08,t);
      post(m,u,v,.231,y,h,pale);
      if(!over)m.rect(u,v,.25,.25,h);
    }
  });
  const layers=m.near?[first+.36,h]:[h];
  for(const k of layers){
    if(outer)rim(m,x,z,r+.468,r-.13,a,b,n,k-.55,k+.33,ivory,m.near);
    if(inner)rim(m,x,z,d-.46,d+.17,a,b,n,k-.42,k+.23,shell,m.near);
  }
}
function rotunda(m,x,z,r,h,oculus){
  const n=m.near?18:10;
  part(m,x,z,r,oculus,0,360,n,(p,q,v,u,i)=>{
    retail(m,q,p,-.119,4.33,i,i%4===0);
    stack(m,q,p,4.33,h,cyan,curtain,2,1,i);
    ledge(m,p,q,v,u,h,stone);
    line(m,u,v,-.14,h,smoke);
    const edge=p=>mix([x,z],p,1+.192/r);
    m.block([edge(p),edge(q),v,u],h+.27);
    if(m.near)m.block([mix([x,z],p,1+.33/r),mix([x,z],q,1+.33/r),v,u],4.59,3.67);
  });
  rim(m,x,z,r+.213,r-.86,0,360,n,h-.79,h+.284,ivory,m.near);
  rim(m,x,z,oculus-.3,oculus+.7,0,360,n,h-.31,h+.72,shell);
  if(!m.near)return;
  rim(m,x,z,r+.29,r-.44,0,360,n,3.76,4.49,shell,true);
  m.turf(()=>rim(m,x,z,r-1.33,r-4.14,0,360,n,h+.03,h+.14,0x8a9a58));
  for(let i=0;i<8;i++){
    const theta=i*45+25;
    const p=polar(x,z,r-2.8,theta);
    m.foliage(()=>crown(m,...p,1.16,h+.17,h+2.26,i,0x667545,5));
  }
}
function eastBlock(m){
  crescent(m);
  gallery(m,eX,eZ,47.64,34.16,258.13,392.56,21.34,6,{outer:false});
  gallery(m,eX,eZ,34.12,28.72,258.13,392.56,8.92,2,{outer:false});
  gallery(m,eX,eZ,48.56,29,226.18,258.13,10.33,2,{over:6.52});
  gallery(m,eX,eZ,48.54,29.82,199.57,226.18,10.29,2);
  gallery(m,eX,eZ,56.37,35.67,92.2,199.57,20.61,6,{wood:true,ports:[12],portions:16});
  gallery(m,eX,eZ,35.66,29.49,92.2,199.57,8.99,2,{outer:false,ports:[12],portions:16});
  gallery(m,eX,eZ,53.34,28.74,32.56,92.2,9.036,2);
  drum(m,20.21,107.87,11.75,26.82);
  drum(m,73.51,165.1,10.64,26.82);
  rotunda(m,50.61,129.05,17.19,8.26,6.87);
  if(!m.near)return;
  // The roof garden beside the high bridge has a double loop in the
  // aerial photograph. Four low planters lie within that parapet.
  for(let i=0;i<4;i++){
    const a=111+i*22.9,[x,z]=polar(eX,eZ,46,a);
    const r=i%2?6.31:6.88;
    rim(m,x,z,r,r-.85,0,360,16,20.622,20.88,stone);
    m.turf(()=>m.disc(x,z,r-.84,20.64,20.84,0x738446,13));
    m.foliage(()=>crown(m,x,z,2.37,20.86,22.51,i,0x718249,7));
  }
  for(const j of [60,140,225,305]){
    const a=polar(50.61,129.05,14,j);
    m.frame(...a,(j-90)*DEG,()=>m.box(0,0,1.69,2.13,8.31,9.05,grey));
  }
}

// Six spoke-like pairs form r15956496. The first three columns are
// the surveyed midpoint of the outside end and the inward bearing.
const spokes=[
  [-222.77,237.29,7.531,16.33,22.18],[-184.93,176.62,55.058,16.58,21.85],
  [-46.87,269.23,-167.303,16.34,22.16],[-82.86,322.46,-124.214,16.58,21.84],
  [-146.48,338.61,-81.66,16.69,21.68],[-208,300.71,-33.086,16.44,22.03]
];
function vault(m,width,length){
  // The shadows under the white hoops are visible from the opposite
  // side of the road. Leave daylight between individual ribs.
  const n=m.near?8:4,r=width*.5-.52;
  const trace=(i,f,y)=>[length*.5+r*f*cos(PI*i/n),y+7.06*f*sin(PI*i/n),0];
  const zAt=(p,z)=>[p[0],p[1],z];
  for(const end of signs)for(let j=0;j<n;j++){
    const a=zAt(trace(j,1,90.44),end*width*.438),b=zAt(trace(j+1,1,90.44),end*width*.438);
    if(!m.near){
      m.tri(a,b,[length*.5,90.44,end*width*.438],pale);
      if(end===1)m.face(a,b,zAt(b,-width*.438),zAt(a,-width*.438),stone);
      continue;
    }
    m.beam(a,b,.519,stone);
  }
  if(!m.near)return;
  for(let k=1;k<5;k++)for(let j=0;j<n;j++){
    const z=width*(k/5-.5)*.876;
    m.beam(zAt(trace(j,1,90.44),z),zAt(trace(j+1,1,90.44),z),.38,ivory);
  }
  for(let j=0;j<n;j++){
    const a=trace(j,.71,90.47),b=trace(j+1,.71,90.47);
    const z=width*.41;
    m.face(zAt(a,-z),zAt(b,-z),zAt(b,z),zAt(a,z),0x94aab6);
    m.beam(zAt(a,-z),zAt(a,z),.162,grey);
  }
}
function wingBlock(m,w,l,j){
  const z=w*.5,d=l+21.78,high=90.44,low=80.96;
  const cyanSide=j%3===1;
  const coat=cyanSide?0x74a7c2:0xb8794e;
  const gap0=l+3.86,gap1=l+13.78,left=16.62,right=37.14;
  m.rect(d*.5,0,d+.14,w+.452,low);
  m.rect(l*.5,0,l,w,high,low);
  for(const u of signs){
    const p=z*u;
    retail(m,u===1?[.01,p]:[l,p],u===1?[l,p]:[.01,p],-.22,4.91,j,true);
    retail(m,u===1?[l,p]:[d,p],u===1?[d,p]:[l,p],-.22,4.91,j+1);
    const stackSide=(a,b,y,h,n)=>{
      stack(m,[a,p],[b,p],y,h,white,weave,(b-a)/2.86,n,j);
    };
    stackSide(0,l,4.89,high,27);
    stackSide(l,gap0,4.89,low,24);
    stackSide(gap1,d,4.89,low,24);
    stackSide(gap0,gap1,4.89,left,4);
    stackSide(gap0,gap1,right,low,14);
    line(m,[0,p+u*.141],[l,p+u*.141],high-.98,high+.31,ivory);
    line(m,[l,p+u*.141],[d,p+u*.141],low-.92,low+.31,shell);
    wall(m,1.07,p+u*.086,2.12,.11,high+.49,ivory);
    wall(m,d-1.19,p+u*.086,2.33,.16,low+.29,ivory);
    if(!m.near)continue;
    wall(m,l+1.26,p+u*.091,2.42,4.824,low+.427,ivory);
    for(const [x,y,h] of [[2.38,.13,high+.62],[l-1.05,4.78,high+.04],[d-2.44,4.94,low+.31]]){
      m.box(x,p,.657,.61,y,h,ivory);
      if(y<1)m.rect(x,p,.733,.72,h);
      else m.rect(x,p,.72,.71,h,y-.11);
    }
    m.box(gap0,p,.62,.48,left-.392,right+.47,ivory);
    m.box(gap1,p,.62,.48,left-.392,right+.47,ivory);
    m.box((gap0+gap1)*.5,p,gap1-gap0,.49,left-.41,left,ivory);
    m.box((gap0+gap1)*.5,p,gap1-gap0,.49,right,right+.51,ivory);
    for(let k=0;k<7;k++){
      const h=6.8+k*12.35;
      wall(m,l/2,p+u*.11,l-4.87,h,h+.144,shell);
    }
    m.box(l*.5,p+u*.08,l-.4,.82,4.49,4.91,ivory);
    m.rect(l*.5,p+u*.08,l-.34,.89,4.97,4.4);
    tile(m,l*.5,p,l-1.14,.33,4.454,white,lamp);
  }
  for(const x of [0,d,l]){
    const a=[x,-z],b=[x,z],h=x===d?low:high,base=x===l?low:-.63;
    if(x===d){stack(m,a,b,base,h,ivory,windows,6,25,0);continue;}
    line(m,a,b,base,h,ivory);
    if(x===l)continue;
    m.frame(0,0,PI/2,()=>{
      const u=w*.326;
      wall(m,0,.07,2*u,.172,h,coat,m.near&&!cyanSide?bronze:null);
      stack(m,[-u*.557,.141],[u*.557,.141],.173,h-.26,white,blueBays,2,28,j);
      for(const s of signs)wall(m,s*w*.348,.25,1.32,base,h+.29,shell);
      if(!m.near)return;
      for(const s of signs){
        m.box(s*w*.44,.17,.78,.57,-.54,h+.54,ivory);
        m.rect(s*w*.44,.17,.85,.65,h+.56);
        wall(m,s*w*.293,.191,.39,4.37,h-.5,white,strip);
        wall(m,s*w*.348,.301,1.29,.77,26.33,white,sweep);
        wall(m,s*w*.348,.301,1.29,74.21,h+.262,ivory,flood);
      }
      m.rect(0,.137,w-.42,.51,high);
      wall(m,0,.19,3.94,.14,4.04,white,door);
      m.box(0,.44,5.39,1.71,4.07,4.37,shell);
      m.rect(0,.44,5.43,1.78,4.41,4.01);
      tile(m,0,.93,4.33,.31,4.03,white,lamp);
    });
  }
  for(const x of [gap0,gap1])stack(m,[x,-z],[x,z],left,right,0xbccad0,blueBays,6,6,j);
  for(const y of [left,right])tile(m,(gap0+gap1)*.5,0,gap1-gap0,w,y,pale);
  tile(m,l*.5,0,l,w,high,roof);tile(m,(d+l)*.5,0,d-l,w,low,roof);
  if(m.near){
    m.box(l+6.05,0,7.2,7.89,low+.02,low+2.77,grey);
    for(const u of signs)wall(m,l+6.05,u*3.968,6.14,low+.25,low+2.53,white,grille);
    for(let k=0;k<6;k++)m.box(1.66+k*3.29,0,1.69,w-.67,high+.05,high+.22,shell);
  }
  vault(m,w,l);
}
function westBlock(m){
  const x=-134.91,z=247.85;
  gallery(m,x,z,51.59,37.57,309.7,620,14.86,4,{portions:36,ports:[4,20]});
  gallery(m,x,z,59.17,37.61,260,309.7,21.72,6,{wood:true,portions:8,ports:[3]});
  rotunda(m,x,z,21.42,7.94,8.62);
  for(const [j,[u,v,a,w,l]] of spokes.entries())m.frame(u,v,a*DEG,()=>wingBlock(m,w,l,j));
  if(!m.near)return;
  for(let i=0;i<12;i++){
    const theta=21+i*30;
    const p=polar(x,z,30,theta);
    if(i%3===0)lantern(m,...p,theta*DEG);
    else lime(m,...p,i,2.66);
    const u=polar(x,z,34.21,theta+8.71);
    bench(m,...u,(theta+98.71)*DEG);
  }
  for(let i=0;i<12;i++){
    const a=polar(x,z,44.19,323+i*24.74);
    m.frame(...a,(233+i*24.74)*DEG,()=>{
      m.box(0,0,5.2,5.52,14.9,15.28,stone);
      m.turf(()=>tile(m,0,0,4.99,5.22,15.309,0x738c53));
    });
  }
}
export function songhwaWest(m){
  m.frame(134.442885,-255.8895325,0,()=>{
    westBlock(m);
    bridge(m);
    westWalks(m);
  });
}

// Way 1123421138. The two bridgeheads have public stair flights set
// outside the private blocks. Their precise layout is an estimate.
const walkY=9.48,bridgeHalf=4.14,ceiling=13.39;
const heads=[[-79.305,221.087,-8.78,1],[6.652,172.499,-47.92,-1]];
function flights(m,raised){
  const width=raised?3.4:4.37,half=width/2,start=-bridgeHalf+.033,rise=.156;
  let dist=start;
  for(let j=0;j<4;j++){
    const first=dist,h=walkY-rise*(15*j+1),count=15;
    for(let i=0;i<count;i++){
      const d=i===14&&j<3?1.24:.32;
      const v=h-i*rise,over=raised&&j<3;
      if(m.near){
        // The top tread stays flush with the vertical edge of the loft.
        const extra=j===0&&i===0?.052:0;
        tile(m,0,dist-d*.5+extra*.5,width+.038,d+extra+.044,v,shell);
        wall(m,0,dist-d,width,v-rise,v,grey);
        tile(m,0,dist-d+.044,width-.19,.071,v+.026,ivory);
        if(over){
          m.loft(0,dist-d*.5,width,d+.019,v,v-.32);
          tile(m,0,dist-d*.5,width,d+.016,v-.32,grey);
          wall(m,0,dist-d,width,v-.517,v-.32,iron);
        }else m.tread(0,dist-d*.5,width,d+.004,v);
      }
      dist-=d;
    }
    const lo=h-rise*(count-1),lower=dist+(j<3?.92:0);
    if(!m.near){
      m.face([-half,h,first],[half,h,first],[half,lo,lower],[-half,lo,lower],stone);
      if(j<3)tile(m,0,(lower+dist)*.5,width,lower-dist,lo,shell);
    }
    for(const s of signs){
      const x=s*half;
      const open=raised&&j<3;
      m.face([x,open?lo-.41:-.37,dist],[x,open?h-.48:-.37,first],[x,h+.31,first],[x,lo+.31,dist],pale);
      m.beam([x,lo+.974,lower],[x,h+1.113,first],.139,iron);
      m.rect(x,(first+dist)*.5,.212,first-dist,h+1.21,open?lo-.41:undefined);
      if(!m.near)continue;
      m.beam([x,lo+.32,lower],[x,h+.39,first],.199,ivory);
      for(let i=0;i<=4;i++){
        const t=i/4,y=h+(lo-h)*t;
        post(m,x,first+(lower-first)*t,.076,y+.18,y+.992,iron);
      }
      if(j<3){
        m.beam([x,lo+.974,lower],[x,lo+.974,dist],.139,iron);
        m.beam([x,lo+.31,lower],[x,lo+.31,dist],.19,ivory);
      }
    }
  }
  deck(m,0,dist-1.853,6.41,3.71,.12,ivory,2.52);
}
function lobby(m,side,raised){
  const w=3.9,d=bridgeHalf,back=-side*w;
  if(raised){
    m.box(0,0,2*w+.04,2*d+.051,8.72,walkY,stone);
    m.loft(0,0,2*w+.04,2*d+.051,walkY,8.72);
    m.box(0,0,1.72,4.69,-.44,8.75,stone);
    m.box(0,0,2.78,5.34,7.31,8.68,ivory);
    m.rect(0,0,1.83,4.83,8.78);
    m.rect(0,0,2.89,5.47,8.72,7.16);
  }else{
    m.box(0,0,2*w,2*d,-.29,walkY,stone);
    m.tread(0,0,2*w,2*d,walkY);
  }
  // The west end doubles as a street-level shop.
  if(!raised)for(const s of signs){
    wall(m,0,s*(d+.042),7.78,.08,4.21,white,bays);
    wall(m,0,s*(d+.044),7.78,4.37,8.52,white,bronze);
    if(m.near)m.box(0,s*(d+.069),7.63,.51,4.18,4.42,ivory);
  }
  if(!raised)for(const s of signs)m.frame(s*(w+.065),0,-s*PI/2,()=>{
    wall(m,0,.019,8.12,.089,4.15,white,door);
    wall(m,0,.023,8.12,4.27,8.54,white,bays);
  });
  m.box(0,0,8.31,8.56,ceiling,14.17,ivory);
  m.rect(0,0,8.4,9.02,14.18,13.11);
  m.rect(0,0,8.09,8.997,9.46,8.49);
  if(!raised){
    m.rect(0,0,8.08,8.534,8.45);
    m.rect(0,0,8.094,9,4.48,4.12);
  }
  m.rect(0,d-.096,w*2,.43,ceiling,walkY-.13);
  m.rect(back,0,.44,d*2,ceiling,walkY-.13);
  m.frame(back,0,PI/2,()=>wall(m,0,0,d*2,walkY,ceiling,0xa5b7bf,curtain));
  wall(m,0,d-.112,w*2,walkY,ceiling,white,bays);
  for(const s of signs){
    const x=s*3.03;
    m.box(x,-d+.07,1.77,.41,walkY,ceiling,smoke);
    m.rect(x,-d+.07,1.82,.49,ceiling,walkY-.08);
    if(m.near)wall(m,x,-d-.156,1.48,walkY+.17,ceiling-.28,white,grille);
  }
  if(!m.near)return;
  for(const s of signs){
    const a=side*s;
    post(m,a*3.73,d-.24,.41,raised?8.72:-.07,ceiling,ivory);
    tile(m,0,s*1.76,4.12,.57,ceiling-.05,white,lamp);
    m.box(0,s*(d+.021),8.03,.594,8.54,9.43,ivory);
    m.box(0,s*(d+.14),8.04,.399,13.16,13.52,smoke);
  }
}
function pier(m,a,b){
  frame(m,a,b,w=>{
    m.rect(0,0,w*.56,1.84,8.79);
    m.box(0,0,w*.54,1.77,-.67,7.09,shell);
    m.box(0,0,w*.7,2.17,7,7.91,stone);
    m.box(0,0,w-.05,2.292,7.89,8.76,ivory);
    if(!m.near)return;
    m.box(0,0,w*.59,2.02,-.71,.78,grey);
    m.rect(0,0,w*.6,2.1,.849);
    m.rect(0,0,w,2.38,8.8,6.9);
    for(const s of signs){
      m.beam([s*w*.22,5.84,0],[s*w*.44,8.12,0],.622,stone);
      wall(m,0,s*.911,w*.42,.79,6.91,pale,bronze);
    }
  });
}
function bridge(m){
  const end=(i,x,d)=>{
    const [u,v,phi,side]=heads[i];
    return [u+side*x*cos(phi*DEG)-d*sin(phi*DEG),v+side*x*sin(phi*DEG)+d*cos(phi*DEG)];
  };
  const mid=[end(0,3.87,0),[-69.67,219.6],[-55.36,215.91],[-39.97,210.01],
    [-29.44,204.46],[-19.92,198.18],[-12.52,192.2],[-4.95,185.38],end(1,3.87,0)];
  const edges=mid.map(([x,z],i)=>{
    if(i===0||i===mid.length-1){
      const k=i?1:0;
      return [end(k,3.87,-bridgeHalf),end(k,3.87,bridgeHalf)];
    }
    const before=mid[i-1],after=mid[i+1];
    const a=Math.atan2(z-before[1],x-before[0]),b=Math.atan2(after[1]-z,after[0]-x);
    const d=bridgeHalf/cos((b-a)/2),t=(a+b)/2;
    return signs.map(s=>[x-s*d*sin(t),z+s*d*cos(t)]);
  });
  for(let i=0;i<edges.length-1;i++){
    const [a,b]=edges[i],[c,d]=edges[i+1];
    // The miter is a convex quadrilateral, shared by the deck and
    // walkable roof. A small overlap seals centimetre rounding at joints.
    const points=[a,c,d,b];
    const stretch=(p,q)=>mix(p,q,-.021/segment(p,q));
    if(m.near)(m.lofts??=[]).push(m.obstacles.length);
    m.block([stretch(a,c),stretch(c,a),stretch(d,b),stretch(b,d)],walkY,8.72);
    m.block(points,14.02,ceiling-.103);
    ledge(m,a,c,d,b,walkY,shell,m.near?paving:null);
    ledge(m,a,c,d,b,8.72,stone);
    ledge(m,a,c,d,b,ceiling,shell);
    ledge(m,a,c,d,b,14.02,0x91adaf);
    for(const [p,q,u,v]of [[a,c,b,d],[d,b,c,a]]){
      line(m,p,q,8.72,walkY+.58,ivory);
      line(m,p,q,walkY+.58,walkY+1.06,smoke);
      line(m,p,q,ceiling-.5,ceiling,smoke);
      line(m,p,q,ceiling,14.02,shell);
      m.block([p,q,mix(q,v,.031),mix(p,u,.031)],ceiling,walkY-.12);
      if(!m.near)continue;
      const f=mix(p,u,-.011),g=mix(q,v,-.011);
      line(m,f,g,walkY+.48,walkY+.595,white,strip);
      line(m,f,g,ceiling-.281,ceiling-.09,white,lamp);
      line(m,f,g,8.741,9.056,ivory,sweep);
      const n=max(2,round(segment(p,q)/2.4));
      for(let j=0;j<n;j++){
        const t=mix(p,q,j/n);
        post(m,...t,j===0?.235:.109,walkY+.5,ceiling,j===0?iron:glass);
        // On the 2024 street photo, diagonal pairs sit between square
        // posts above the parapet. Alternate the offsets at the crossing.
        const v=mix(p,q,(j+1)/n);
        if(!(j%2)){
          m.beam(at(t,walkY+1.02),at(v,ceiling-.396),.086,smoke);
          m.beam(at(mix(f,g,j/n),ceiling-.396),at(mix(f,g,(j+1)/n),walkY+1.02),.088,iron);
        }
      }
      m.beam(at(f,walkY+1.089),at(g,walkY+1.089),.109,pale);
    }
    if(m.near)frame(m,mid[i],mid[i+1],w=>{
      const n=max(2,round(w/2.63));
      for(let j=0;j<n;j++){
        const t=w*((j+.5)/n-.5);
        tile(m,t,0,.156,8.238,ceiling-.035,0x899798);
        tile(m,t,.01,.074,8.236,ceiling-.062,0xc8d0c9);
      }
      for(const s of signs){
        tile(m,0,s*1.814,w-.253,.34,ceiling-.078,0x829293);
        tile(m,0,s*1.814,w-.567,.139,ceiling-.106,white,lamp);
        tile(m,0,s*2.492,w-.058,.083,walkY+.03,0xad8d72);
        m.box(0,s*2.49,w-.432,.17,8.51,8.72,grey);
      }
    });
  }
  // No supports at the two points directly over the avenue.
  for(const i of [1,3,6,7])pier(m,...edges[i]);
  pier(m,...edges[2].map((p,j)=>mix(p,edges[3][j],.28)));
  for(const [x,z,theta,d]of heads)m.frame(x,z,(theta+(d===1?180:0))*DEG,()=>{
    flights(m,d===-1);
    lobby(m,-1,d===-1);
    const length=d===1?10.36:3.36;
    m.box(3.73+length*.5,0,length,6.88,8.79,13.89,glass);
    m.rect(3.73+length*.5,0,length,6.88,13.92,8.71);
    for(const s of signs){
      wall(m,3.73+length*.5,s*3.473,length,9.51,13.36,white,curtain);
      wall(m,3.73+length*.5,s*3.475,length,8.77,9.51,ivory);
    }
  });
}

// A pale verge follows the mapped public walks. Keep the built-in paths
// and carriageways above the coloured edging, including the bridge exits.
function verge(m,points,width=3.92){
  if(!m.near)return;
  const ends=points.map(([x,z],i)=>{
    const p=points[max(0,i-1)],q=points[min(points.length-1,i+1)];
    const l=hypot(q[1]-p[1],q[0]-p[0]);
    const dx=(q[0]-p[0])/l,dz=(q[1]-p[1])/l;
    return signs.map(k=>[x-k*width*.5*dz,z+k*width*.5*dx]);
  });
  for(let i=1;i<points.length;i++){
    const [a,b]=ends[i-1],[u,v]=ends[i],n=max(1,round(segment(a,u)/5.34));
    for(let j=0;j<n;j++){
      const l=j/n,r=(j+1)/n;
      ledge(m,mix(a,u,l),mix(a,u,r),mix(b,v,r),mix(b,v,l),.048,ivory,paving);
    }
    for(const [p,q,s,t] of [[a,u,b,v],[b,v,a,u]])
      ledge(m,p,q,mix(q,t,.047),mix(p,s,.047),.061,pale);
  }
}
function lawn(m,p){
  const [a,b,c,d]=p;
  m.turf(()=>ledge(m,a,b,c,d,.026,0x85a25a));
}
function gardenDisk(m,x,z,r){
  const n=m.near?21:10;
  m.disc(x,z,r,-.33,.447,stone,n);
  m.turf(()=>m.disc(x,z,r-.28,.452,.57,0x86a155,n));
  m.block(arc(x,z,r+.07,0,360,18).slice(0,18),1.84);
  if(!m.near)return;
  rim(m,x,z,r+.046,r-.426,0,360,n,.17,.676,ivory,true);
  for(let j=0;j<7;j++){
    const p=polar(x,z,.57*r,j*360/7);
    const c=[0xc47764,0xba5a48,0xf0cd87][j%3];
    m.foliage(()=>crown(m,...p,.738,.51,1.14,j,0x6d8d4f,5));
    for(let i=0;i<3;i++){
      const [u,v]=polar(...p,.278,i*120);
      m.foliage(()=>tile(m,u,v,.267,.276,1.082,c));
    }
  }
  m.foliage(()=>crown(m,x,z,.921,.516,1.82,2,0x537641));
}
function hedge(m,x,z,w,d,a,i){
  if(!m.near)return;
  m.frame(x,z,a*DEG,()=>{
    planted(m,0,0,w,d);
    const n=max(2,round(w/1.41));
    for(let j=0;j<n;j++){
      const p=(j+.5)*w/n-w/2;
      m.foliage(()=>crown(m,p,0,.761,.514,1.18+.217*sin(i+j),i+j,0x799451,5));
    }
  });
}
function avenue(m){
  // Inset apron and the main lobby in the middle of the southern arc.
  deck(m,-2.17,41.88,23.02,7.46,.121,ivory);
  deck(m,-19.75,42.47,12.14,3.44,.121,ivory);
  deck(m,16.7,40.15,14.711,8.49,.121,ivory);
  if(m.near){
    for(const x of [-10.92,7.49]){
      m.box(x,41.19,.78,2.53,.12,.789,ivory);
      m.rect(x,41.19,.81,2.59,1.6);
      m.rect(x,41.19,1.55,1.62,1.61,.691);
      m.foliage(()=>crown(m,x,41.19,.754,.69,1.56,3,0x779354));
    }
    for(const x of [-1.82,2.86])tile(m,x,42.64,.076,5.47,.153,grey);
    for(const s of signs)bench(m,17.62*s,41.21,0);
  }
  // Circular pavement at footway 1131979773.
  if(m.near){
    const x=-9.99,z=82.72,n=20;
    // Way 1131979774 runs through the centre of this circle, so
    // the motif stays flush and can be crossed in both directions.
    m.disc(x,z,6.89,-.31,.048,stone,n);
    rim(m,x,z,5.01,4.4,0,360,n,.052,.07,ivory);
    rim(m,x,z,3.91,3.71,0,360,n,.052,.07,0xb78e65);
  }
  verge(m,[[-48.9,46.6],[-45.1,45.8],[-40.2,47.4],[-26,55.6],[-16.2,59.3],[-8.5,60.9],[-.9,61.7],[5.3,63.5],[9,65.6],[19.6,83.5],[9,91.5],[1.8,98.4],[-4,110.8],[-10.9,112.5],[-16,115.3],[-19.2,120.3],[-19.2,125],[-17.7,130],[-13.2,134.4],[-8.8,135.3],[-6.6,143.9],[-4.5,150.7],[-1.8,157]]);
  verge(m,[[-45.05,58.52],[-41.3,71.5],[-40.6,75.1],[-41.5,96.2],[-42.7,111.4],[-41.4,118.9],[-38.6,123],[-19.8,150.3],[-10.2,164],[-2.1,175.4],[1.3,173.3],[14.7,194.2]],3.37);
  verge(m,[[-41.3,71.5],[-32.5,72.5],[-15.6,80.4]],3.82);
  verge(m,[[-9.5,76.7],[-14.4,65],[-16.2,59.3]],3.73);
  lawn(m,[[-38.8,76],[-21.4,83.1],[-32.7,107.4],[-38.7,106.5]]);
  lawn(m,[[-33.1,118.6],[-23,117.4],[-22.5,138.2],[-32,125.3]]);
  lawn(m,[[-18.63,79.17],[-29.13,74.12],[-22.28,61.43],[-17.44,62.76]]);
  lawn(m,[[-8.72,64.12],[5,66.52],[14.51,82.48],[.08,84.3]]);
  for(const [i,[x,z]]of [[-47.13,70],[-45.71,83],[-46.26,96],[-47.35,108],[-45.35,118],
    [-36.78,131],[-29.47,141.37],[-21.81,152.12],[-36.46,68.04],[-27.97,64.74],[-21.75,68.43],
    [-4.22,67.01],[3.92,71.86],[9.34,81.38],[7.41,102.27],[-13.17,107.09],[-24.14,98.81],[-32.58,92.4]].entries())
    lime(m,x,z,i,2.016+.183*cos(i));
  for(const [x,z]of [[-38,83.64],[-37.86,108.3],[-17.97,144.44],[4.2,97.74]])lantern(m,x,z,.49);
  hedge(m,-31.17,79.39,8.8,1.73,20,1);
  hedge(m,-12.15,102.85,9.54,1.85,-53,4);
  hedge(m,-25.11,124.45,9.52,1.62,70,2);
  for(const [x,z,a]of [[-37.13,98.3,88],[-19.4,89.92,54],[-16.71,72.24,152],[-14.74,120.65,103],[-8.19,116.61,-31]])
    bench(m,x,z,a*DEG);
}
function westWalks(m){
  for(const [x,z,r]of [[-160.14,175.1,2.74],[-147.43,167.8,1.92],[-103.11,177.63,2.17]])
    gardenDisk(m,x,z,r);
  verge(m,[[-150.45,187.72],[-144.5,187.7],[-129.1,187.6],[-116.9,189.9],[-109.5,192.4],[-105.1,194.4],[-94,201.5],[-82.5,214.4],[-74.3,209.5],[-61,201.3],[-93.6,154.4]],3.69);
  verge(m,[[-143.1,168.3],[-134,167.9],[-116.2,171.4],[-106.3,175.7]],3.59);
  verge(m,[[-74.3,209.5],[-92.2,182.4],[-96.1,179.3],[-99.4,178.3]],3.64);
  verge(m,[[-61,201.3],[-56.8,212.5],[-47.9,226.4],[-43.9,232.8],[-40.4,230.9]],3.29);
  lawn(m,[[-157.29,158.21],[-103.49,159.12],[-108.78,179.84],[-151.8,179.73]]);
  lawn(m,[[-87.72,175.37],[-71.74,153.24],[-50.16,187.34],[-62.87,197.52]]);
  lawn(m,[[-69.41,228.14],[-54,221.74],[-37.33,246.09],[-57.7,242.58]]);
  for(const [i,[x,z]]of [[-97.82,151.67],[-82.29,154.22],[-74.18,166.38],[-64.34,178.33],[-54.16,189.69],
    [-44.1,201.9],[-33.23,219.33],[-25.23,231.04],[-15.66,244.2],[-138.21,159.42],[-130.35,157.01],
    [-119.35,157.36],[-107.48,156.11],[-119.13,181.35],[-132.76,181.29],[-139.77,176.68],
    [-84.48,208.49],[-71.53,226.58],[-62.71,239.14],[-48.35,244.9],[-93.51,248.7]].entries())
    lime(m,x,z,i,2.31);
  for(const [x,z]of [[-127.7,184.33],[-109.57,166.35],[-84.91,190.64],[-57.1,195.42],[-60.75,228.28]])lantern(m,x,z,.94);
  hedge(m,-125.27,175.79,11.44,1.76,9,2);
  hedge(m,-70,182.87,9.1,1.49,56,1);
  hedge(m,-48.9,236.88,6.37,1.51,28,3);
  for(const [x,z,a]of [[-139.65,184.29,8],[-129.36,164.84,4],[-94.07,192.41,42],[-61.78,232.49,54]])
    bench(m,x,z,a*DEG);
}
