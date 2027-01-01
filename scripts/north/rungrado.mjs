// Rungrado May Day Stadium. Metres in the local frame of OSM r6365399.
// The actual field is south of the roof centre. Keep the track, seating bowl,
// inner opening and sixteen springings in their own surveyed frames.
import { PI, TAU, cos, sin, abs, min, max, round, hypot, TEX, mix, tint } from './model-kit.mjs';

const ivory=0xf3f1e9,stone=0xd5d1c7,granite=0xb1aea7,pearl=0xe3e5e1;
const silver=0xc9cfd0,steel=0x8b989e,rib=0x77838b,slate=0x505c64,ink=0x27343f;
const ochre=0xda8459,copper=0xc26e42,apricot=0xe69a68,amber=0xe6b27c;
const blue=0x324788,red=0xcf4545,cream=0xf0ece4,white=0xffffff;
const hall=6.16,half=PI/64,step=half*2,sides=[-1,1];
const uv=(x,y)=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
const crop=(l,t,r,b)=>[uv(l,b),uv(r,b),uv(r,t),uv(l,t)];
// An illuminated pane in the existing city window atlas.
const lamp=crop(72.42,9.03,78.24,19.55);
const warm=crop(140.14,8.94,149.83,19.88);
const pane=crop(69.87,5.41,90.19,23.89);
const darkPane=crop(37.91,5.84,57.81,23.66);
const seats=crop(3.14,2.64,252.64,33.76);
const panel=crop(3.71,2.59,252.84,64.59);
const glaze=crop(4.16,3.26,251.19,28.11);
const xp=.325,zp=7.36;
const field=[56.82,94.71,zp,.226];
const rail=[71.29,108.66,6.23,.126];
const aisle=[75.08,112.04,6.23,.117];
const lower=[99.51,135.12,4.18,.047];
const lip=[95.92,131.36,4.42,.056];
const gallery=[100.37,135.82,4.13,.038];
const high=[122.21,152.74,2.98,0];
const facade=[127.82,157.87,2.18,0];
const external=[130.36,160.11,2.18,0];
const ecc=(a,[x,z,v=0,k=0],y,off=0)=>{
  const c=cos(a),s=sin(a);
  return [xp+c*(x*(1+k*s*s)+off),y,v+s*(z*(1+k*c*c)+off)];
};
const top=(p,y)=>[p[0],y,p[2]];
const flat=p=>[p[0],p[2]];
const contour=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const yaw=([x,,z],[u,,v])=>Math.atan2(v-z,u-x);
const span=([x,,z],[u,,v])=>hypot(u-x,v-z);
function frame(m,a,b,fn){
  const q=mix(a,b,.5);
  m.frame(q[0],q[2],yaw(a,b),()=>fn(span(a,b)));
}
function band(m,a,b,r,u,y,t,c,tex=0,patch){
  m.face(ecc(a,r,y),ecc(b,r,y),ecc(b,u,t),ecc(a,u,t),c,tex,patch);
}
function strip(m,a,b,y,t,c,tex=0,patch){
  m.face(top(a,y),top(b,y),top(b,t),top(a,t),c,tex,patch);
}
function plane(m,x,z,w,y,t,c,tex=0,patch){
  strip(m,[x-w/2,0,z],[x+w/2,0,z],y,t,c,tex,patch);
}
function block(m,p,y,low,loft=false){
  if(!m.near)return;
  if(loft)(m.lofts??=[]).push(m.obstacles.length);
  m.block(p.map(flat),y,low);
}
function disk(m,x,z,r,y,c,n=16){
  const p=i=>[x+r*cos(TAU*i/n),y,z+r*sin(TAU*i/n)];
  for(let i=0;i<n;i++)m.tri([x,y,z],p(i),p(i+1),c);
}
function uprightDisc(m,x,y,z,r,c,n){
  const p=i=>[x+r*cos(TAU*i/n),y+r*sin(TAU*i/n),z];
  for(let i=0;i<n;i++)m.tri([x,y,z],p(i),p(i+1),c);
}

// The artificial turf and the eight lane bands follow the two mapped
// surfaces, w1286327185 and r17633282. The sprint chute extends north.
function pitch(m){
  m.frame(xp,zp,.00094,()=>{
    const w=34.361,d=51.982,line=0xedece0;
    const ground=(x,z,a,b,y,c)=>m.face([x-a/2,y,z-b/2],[x+a/2,y,z-b/2],[x+a/2,y,z+b/2],[x-a/2,y,z+b/2],c);
    const arc=(x,z,r,a,b,n,c=line)=>{
      const p=(i,u)=>[x+u*cos(a+(b-a)*i/n),.092,z+u*sin(a+(b-a)*i/n)];
      for(let i=0;i<n;i++)m.face(p(i,r-.084),p(i+1,r-.084),p(i+1,r+.084),p(i,r+.084),c);
    };
    const track=(i,s,t)=>{
      const r=38.222+10.857*t,h=35.327+10.761*t;
      return [r*cos(i),.047,s*(41.174+h*sin(i))];
    };
    const n=m.near?32:16;
    const lanes=m.near?8:1;
    ground(0,0,126.88,190.42,.021,0x668f55);
    for(const s of sides){
      for(let j=0;j<lanes;j++){
        const r=j/lanes,u=(j+1)/lanes,c=j%2?0xbc6755:0xb85e4e;
        for(let i=0;i<n;i++){
          const a=i*PI/n,b=(i+1)*PI/n;
          m.face(track(a,s,r),track(b,s,r),track(b,s,u),track(a,s,u),c);
        }
        ground(s*(38.222+10.857*(r+u)*.5),0,10.857/lanes,82.348,.047,c);
      }
      for(let j=0;j<=lanes;j++){
        const r=j/lanes;
        for(let i=0;i<n;i++){
          const a=i*PI/n,b=(i+1)*PI/n;
          const p=(t,d)=>top(track(t,s,r+d),.073);
          m.face(p(a,-.004),p(b,-.004),p(b,.004),p(a,.004),0xe9c0a9);
        }
        ground(s*(38.222+10.857*r),0,.096,82.317,.073,0xeecabb);
      }
    }
    ground(-43.733,-58.115,10.969,34.744,.054,0xb46151);
    if(m.near){
      for(let i=0;i<=8;i++)ground(-49.098+1.357*i,-58.383,.08,34.274,.084,0xf2d3be);
      for(let i=0;i<8;i++)ground(-48.422+i*1.357,36.115-2.069*i,1.32,.123,.089,line);
      for(const z of [-70.471,40.151])ground(-43.697,z,10.844,.161,.093,line);
    }
    for(let j=0;j<14;j++)ground(0,d*((j+.5)/7-1),68.952,d/7,.057,j%2?0x579055:0x61985a);
    for(const x of [-w,w])ground(x,0,.167,2*d,.086,line);
    for(const z of [-d,0,d])ground(0,z,2*w,.177,.088,line);
    arc(0,0,9.15,0,TAU,m.near?48:20);
    disk(m,0,0,.176,.103,line,10);
    for(const s of sides){
      for(const [a,b] of [[20.16,16.5],[9.16,5.5]]){
        ground(0,s*(d-b),2*a,.145,.093,line);
        for(const k of sides)ground(k*a,s*(d-b/2),.145,b,.094,line);
      }
      arc(0,s*(d-11),9.15,-s*PI/2-.922,-s*PI/2+.922,m.near?16:7);
      if(m.near)disk(m,0,s*(d-11),.157,.099,line,9);
      for(const k of sides){
        const x=k*3.661,z=s*d;
        m.box(x,z,.151,.151,.042,2.553,white);
        m.rect(x,z,.18,.18,2.567);
        if(!m.near)continue;
        const a=k*w,q=PI/2*(k+1);
        arc(a,z,1,q,q+s*k*PI/2,6);
        m.box(a,z,.061,.061,.015,1.636,ivory);
        m.tri([a,1.556,z],[a+.42*k,1.427,z+.16*s],[a,1.272,z],red);
        m.beam([x,2.449,z],[x,.065,z+2.064*s],.071,silver);
        m.beam([x,2.446,z],[x,2.031,z+.883*s],.074,silver);
      }
      m.box(0,s*d,7.476,.146,2.461,2.596,white);
      if(!m.near)continue;
      // Fine strips leave real holes in the mesh, with no transparent draw.
      for(let i=0;i<25;i++){
        const x=7.308*(i/24-.5);
        m.face([x-.023,.061,s*(d+2.052)],[x+.023,.061,s*(d+2.052)],
          [x+.023,2.422,s*d],[x-.023,2.422,s*d],silver);
      }
      for(let i=0;i<10;i++){
        const p=k=>[2.43-2.364*k/10,s*(d+.028+2.028*k/10)];
        const [y,z]=p(i);
        strip(m,[-3.645,0,z],[3.645,0,z],y-.022,y+.022,silver);
      }
    }
  });
}

// Centres of the sixteen feet around the outer ring, starting just south of
// the eastern arch. The perimeter is recessed between them, not elliptical.
const supports=[
  [172.92,37.04],[153.54,107.74],[103.48,167.19],[37.97,199.32],
  [-38.55,199.23],[-104.34,166.65],[-149.44,108.4],[-173.36,37.72],
  [-173.33,-39.22],[-152.27,-110.98],[-106.63,-167.78],[-36.82,-199.58],
  [37.87,-198.71],[102.73,-165.96],[150.29,-109.47],[172.66,-38.75],
];
// Eighths of the measured plan length along each arch. Interpolating these
// independently of height preserves the broad feet and the unequal recesses
// above the east and west canopies. Each side shares its terminal pair.
const eaves=[
  [[169.43,-29.93],[158.94,-25.47],[153.64,-14.57],[153.02,-2.35],[154.68,9.68],[159.67,20.79],[168.57,28.48]],
  [[165.34,42.08],[154.57,45.56],[147.47,54.71],[143.77,65.86],[141.85,77.5],[144.62,88.8],[149.96,99.26]],
  [[144.7,109.86],[132.32,110.17],[120.9,115.1],[111.99,123.85],[105.77,134.8],[103.91,147.03],[107.63,158.93]],
  [[94.11,169.22],[84.35,164.11],[73.24,163.62],[62.63,166.92],[53.72,173.67],[47.26,182.63],[44.49,193.21]],
  [[28.17,197.52],[21.82,187.38],[11.23,181.44],[-0.93,179.57],[-13.09,180.76],[-24.1,185.94],[-29.64,196.46]],
  [[-45.83,193.29],[-47.03,181.81],[-52.71,171.63],[-62.27,165.03],[-73.56,161.71],[-85.33,161.51],[-95.33,165.93]],
  [[-109.04,159.1],[-106.18,148.36],[-107.86,137.21],[-113.31,127.31],[-120.91,118.8],[-129.8,112.02],[-140.64,110.23]],
  [[-146.54,99.5],[-143.46,88.99],[-143.97,77.87],[-146.05,66.95],[-149.8,56.53],[-156.14,47.58],[-165.88,42.88]],
  [[-167.07,30.48],[-161.08,20.57],[-157.34,9.61],[-156.27,-1.96],[-157.33,-13.56],[-162.04,-24.18],[-170.06,-31.35]],
  [[-165.93,-45.04],[-155.67,-50.31],[-148.48,-59.33],[-144.72,-70.3],[-143.27,-81.8],[-144.23,-93.27],[-149.55,-103.0]],
  [[-143.78,-113.67],[-133.93,-116.77],[-125.79,-123.23],[-118.52,-130.72],[-113.0,-139.5],[-109.42,-149.29],[-109.33,-159.5]],
  [[-97.01,-168.23],[-86.8,-165.55],[-75.92,-166.24],[-66.05,-170.88],[-56.98,-176.89],[-48.11,-183.18],[-42.21,-192.13]],
  [[-27.99,-197.49],[-19.75,-191.11],[-9.85,-187.52],[0.6,-186.35],[11.04,-187.3],[21.25,-189.99],[30.48,-194.78]],
  [[44.24,-192.92],[44.81,-182.0],[51.56,-173.28],[61.04,-167.41],[71.73,-164.19],[82.98,-163.53],[93.85,-165.52]],
  [[105.58,-157.7],[103.44,-146.55],[105.33,-135.08],[111.02,-125.09],[119.95,-117.68],[130.34,-112.94],[141.87,-112.44]],
  [[148.26,-100.29],[138.33,-92.94],[135.08,-80.81],[137.44,-68.22],[143.2,-56.87],[153.05,-48.84],[165.15,-44.97]],
];
const opening=[72.01,97.04,7.169,.024];
function rim(i,f){
  const pts=[supports[(i+15)%16],...eaves[i],supports[i]];
  const n=pts.length-1,k=min(n-1,Math.floor(f*n)),u=f*n-k;
  const [a,b,c,d]=[pts[max(k-1,0)],pts[k],pts[k+1],pts[min(n,k+2)]];
  return b.map((x,j)=>x+u*.5*(c[j]-a[j]+u*(2*a[j]-5*x+4*c[j]-d[j]+u*(3*(x-c[j])+d[j]-a[j]))));
}
function shell(i,f,v){
  const edge=rim(i,f),arch=sin(f*PI)**.868;
  const angle=TAU*(i+f-.5)/16;
  const r=ecc(angle,opening,0);
  const valley=46.567+5.278*sin(v*PI)-40.407*v**2.854;
  const crest=56.621+4.025*sin(v*PI)-9.421*v**3;
  const y=valley+(crest-valley)*arch;
  return [r[0]*(1-v)+edge[0]*v+2.136*(1-v),y,r[2]*(1-v)+edge[1]*v];
}
// Web members have a narrow upright face plus a return. Full square steel
// tubes are kept for the chords. Both are opaque from inside the bowl.
function web(m,a,b,w,c,angle){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],d=hypot(x,z),l=hypot(d,y);
  if(l<.066)return;
  const v=d>.04?[-z/d,0,x/d]:[cos(angle),0,sin(angle)];
  const u=[y*v[2]/l,(z*v[0]-x*v[2])/l,-y*v[0]/l];
  for(const e of [u,v]){
    const p=(q,k)=>q.map((a,i)=>a+e[i]*k*w*.5);
    m.face(p(a,-1),p(b,-1),p(b,1),p(a,1),e===v?c:tint(c,.884));
  }
}
function canopies(m){
  const n=m.near?16:10,d=m.near?7:4;
  for(let i=0;i<16;i++){
    const a=i*TAU/16;
    const surface=row(d+1,j=>row(n+1,k=>shell(i,k/n,j/d)));
    for(let j=0;j<d;j++)for(let k=0;k<n;k++){
      const [p,q]=[surface[j][k],surface[j][k+1]],u=surface[j+1][k],v=surface[j+1][k+1];
      const c=tint(0xe8e7e2,.946+.053*sin((k+.5)*PI/n)+.011*cos(k*5.51+j));
      m.face(p,q,v,u,c,m.near?TEX.panel:0,panel);
    }
    // Folded aluminium fascia at the outside, a lighter scalloped lip at
    // the oculus, and an open triangulated truss behind each of them.
    for(const outside of [true,false]){
      const v=outside?1:0;
      const e=surface[outside?d:0];
      const offset=outside?-.039:.045;
      // The folded edge turns into the face of the pier at each foot.
      // Tangential offset keeps it readable even where the arch is steep.
      const at=(k,w,z)=>{
        const f=k/n,t=f*PI,p=shell(i,f,v+w);
        if(outside&&(k===0||k===n)){
          // Both chords share the raised shoe. Extending the curved soffit
          // to the floor here would place steel in the pedestrian arcade.
          const r=e[k],d=w*22,shift=cos(t)*(1.086+.137*z);
          return [r[0]+d*cos(a)-shift*sin(a),hall+.312-w*12,r[2]+d*sin(a)+shift*cos(a)];
        }
        const shift=cos(t)*z*(outside?.853:.347);
        const h=e[k][1]-z*(outside?.35+.65*sin(t):1);
        return [p[0]-shift*sin(a),max(hall-.041,h),p[2]+shift*cos(a)];
      };
      for(let k=0;k<n;k++){
        const p=e[k],q=e[k+1],r=at(k,0,1.798),s=at(k+1,0,1.798);
        m.face(p,q,s,r,ivory,m.near?TEX.panel:0,seats);
        const u=at(k,offset,1.798),b=at(k+1,offset,1.798);
        m.face(r,s,b,u,stone,m.near?TEX.panel:0,panel);
        if(!m.near)continue;
        const h=outside?4.875:3.517;
        const x=at(k,offset*1.988,h),y=at(k+1,offset*1.988,h);
        m.beam(x,y,outside?.533:.389,pearl);
        web(m,k%2?u:x,k%2?y:b,.212,silver,a);
        if(outside){
          const edge=(l,r,d)=>{
            const [x,y,z]=mix(l,r,d);
            return [x+.111*cos(a),y,z+.111*sin(a)];
          };
          m.face(edge(p,r,.137),edge(q,s,.137),edge(q,s,.289),edge(p,r,.289),pearl);
          web(m,x,u,.231,pearl,a);
          const j=mix(u,b,.5),c=mix(x,y,.5);
          web(m,j,c,.172,silver,a);
          if(k===n/2||k===n/2-1){
            const l=mix(c,x,.322),r=mix(c,y,.34);
            m.face(top(l,l[1]-.38),top(r,r[1]-.38),top(r,r[1]+.21),top(l,l[1]+.21),white,TEX.office,lamp);
          }
        }else if(k>0&&k<n-1){
          const f=mix(u,b,.5);
          m.face(top(u,u[1]-.66),top(b,b[1]-.66),top(b,b[1]-.131),top(u,u[1]-.131),slate);
          const z=mix(f,b,.61);
          const w=mix(f,u,.61);
          m.face(top(w,w[1]-.736),top(z,z[1]-.736),top(z,z[1]-.265),top(w,w[1]-.265),white,TEX.office,lamp);
        }
      }
    }
    // Radial lattice girders. The valley girder runs all the way down to
    // the concrete shoe and is shared by two neighbouring petals.
    for(const k of m.near?[0,2,4,6,8,10,12,14]:[0]){
      const down=(p,j)=>top(p,max(hall-.018,p[1]-(k===0?4.721:2.516)-1.08*sin(PI*j/d)));
      for(let j=0;j<d;j++){
        const p=surface[j][k],q=surface[j+1][k],r=down(p,j),s=down(q,j+1);
        if(k===0)m.beam(r,s,.921,pearl);
        else web(m,r,s,k%4?.276:.443,silver,a+PI/2);
        if(!m.near)continue;
        web(m,j%2?p:r,j%2?s:q,k%4?.176:.279,steel,a+PI/2);
        if(k===0){
          const t=mix(p,q,.5),u=mix(r,s,.5);
          web(m,r,t,.208,silver,a+PI/2);
          web(m,t,s,.208,silver,a+PI/2);
          web(m,t,u,.166,slate,a+PI/2);
        }
      }
    }
    if(!m.near)continue;
    for(const j of [1,3,5,6])for(let k=0;k<n;k++){
      const p=surface[j][k],q=surface[j][k+1];
      const r=top(p,p[1]-2.173),s=top(q,q[1]-2.173);
      web(m,r,s,.283,silver,a);
      web(m,k%2?p:r,k%2?s:q,.162,steel,a);
    }
  }
}

// Each of the four corners opens to the track. Above the passage, the
// spectator route continues from the raised outer walk to a viewing rail.
const gate=i=>i%16===8;
const cards=i=>i>=27&&i<=37;
const soffit=4.873,ceiling=10.387;
const portalHeight=10.478;
const midRows=m=>m.near?13:3;
const midStart=m=>Math.ceil((portalHeight-6.163)/(18.884-6.163)*midRows(m))/midRows(m);
function passages(m,i,a,b){
  const r=ecc(a,field,0),s=ecc(b,field,0),u=ecc(a,facade,0),v=ecc(b,facade,0);
  if(!gate(i)){
    block(m,[r,s,v,u],34.621);
    return;
  }
  const x=ecc(a,rail,0),z=ecc(b,rail,0);
  const arch=contour(aisle,lower,midStart(m));
  const g=ecc(a,arch,0),j=ecc(b,arch,0);
  block(m,[x,z,j,g],hall,soffit,true);
  block(m,[g,j,v,u],hall,soffit,true);
  block(m,[r,s,z,x],hall,soffit);
  block(m,[g,j,v,u],33.991,ceiling);
  for(const [l,f,h,p] of [[r,x,g,u],[s,z,j,v]]){
    strip(m,l,p,-.113,soffit+.116,stone,m.near?TEX.stone:0);
    strip(m,h,p,hall,ceiling+.142,ivory,m.near?TEX.stone:0);
    m.face(top(f,hall),top(h,hall),top(h,ceiling+.347),top(f,hall+1.078),ochre);
    m.face(top(f,hall+1.078),top(h,ceiling+.347),top(h,ceiling+.536),top(f,hall+1.267),cream);
  }
  const cap=(p,q,h,c)=>m.face(top(p,h),top(q,h),top(v,h),top(u,h),c);
  cap(r,s,soffit,stone);
  m.face(top(x,hall),top(z,hall),top(j,hall),top(g,hall),granite);
  cap(g,j,hall,granite);
  cap(g,j,ceiling,stone);
  strip(m,r,s,soffit,5.458,apricot);
  m.face(top(r,5.458),top(s,5.458),top(z,hall),top(x,hall),pearl);
  strip(m,u,v,soffit,hall,ivory);
  // A safety parapet only at the raised level leaves the lower lane free.
  const [l,f]=[mix(x,g,.031),mix(z,j,.031)];
  strip(m,l,f,hall-.174,hall+1.063,ochre);
  strip(m,mix(x,g,.026),mix(z,j,.026),hall+.986,hall+1.13,ivory);
  block(m,[l,f,mix(z,j,.048),mix(x,g,.048)],hall+1.13,hall-.021);
  if(!m.near)return;
  // Both galleries have recessed light boxes, paired bands on the walls
  // and repeated lintels. Keep the floor ledges above the packed ground.
  for(const [left,right,y,h] of [[r,s,0,soffit],[g,j,hall,ceiling]]){
    const p=(d,k)=>mix(mix(left,u,d),mix(right,v,d),k);
    const line=(d,f,k,b,t)=>m.face(top(p(d,k),t),top(p(f,k),t),top(p(f,b),t),top(p(d,b),t),pearl,TEX.office,lamp);
    if(!y)m.face(top(r,.042),top(s,.042),top(v,.042),top(u,.042),granite,TEX.paving);
    for(const side of [0,1]){
      const inside=t=>side?1-t:t;
      const bar=(k,h,t,c)=>strip(m,p(0,inside(k)),p(1,inside(k)),h,t,c);
      bar(.006,y+.081,y+.48,ashlar);
      bar(.009,y+1.164,y+1.294,copper);
      bar(.009,h-.838,h-.583,ochre);
      bar(.014,h-.59,h-.493,pearl);
      for(let index=0;index<9;index++){
        const k=index/9;
        line(k+.033,k+.081,inside(.196),inside(.266),h-.076);
        const a=p(k,inside(.024)),b=p(k+.009,inside(.024));
        strip(m,a,b,y+.063,h-.097,index%4?stone:apricot);
        strip(m,p(k+.01,side),b,y+.059,h-.129,granite);
      }
    }
    for(let index=0;index<10;index++){
      const s=index/9;
      strip(m,p(s,.005),p(s,.995),h-.317,h-.029,index===0||index===9?apricot:stone);
      strip(m,p(s-.0008,.369),p(s-.0008,.631),h-.264,h-.106,white,TEX.office,warm);
    }
  }
  frame(m,r,s,w=>{
    plane(m,0,.073,w,soffit+.052,5.322,ivory);
    for(const k of sides)plane(m,k*(w/2-.079),.095,.204,.201,5.346,apricot);
  });
}
const ashlar=0x958c7d;
function seatColour(i,k,u){
  const vivid=i%3===0?red:0xc94041;
  const a=i*PI/4+u*1.934+1.603;
  if(k===0){
    const wave=cos(a)+.264*sin(i*.345);
    if(u>.791&&wave>-.241&&wave<.514)return ivory;
    return wave>.201?blue:vivid;
  }
  if(k===1&&u<.553){
    const s=cos(i*PI/4+3.281-u*2.693);
    if(s>.357+u&&u>.401)return ivory;
    if(s>.341+u)return blue;
  }
  return k===2?0xba3b38:vivid;
}
function tier(m,i,a,b,start,end,y,t,k,count){
  // Angular divisions stay fixed around the stair strips while the outer
  // edge length grows. The two courses of seats share one panel texture.
  const n=gate(i)&&k===1?midRows(m):m.near?count:k===0?2:1;
  const slit=m.near?.0125:.006;
  for(let j=0;j<n;j++){
    const f=j/n,g=(j+1)/n,h=y+(t-y)*f,q=y+(t-y)*g;
    if(gate(i)&&(k===0||k===1&&h<portalHeight))continue;
    const l=contour(start,end,f),r=contour(start,end,g);
    const c=seatColour(i,k,(f+g)/2);
    band(m,a,b,l,r,h,m.near?q-.204:q,c,m.near?TEX.panel:0,panel);
    if(m.near)band(m,a,b,r,r,q-.204,q,tint(c,.747),TEX.panel,seats);
  }
  if(gate(i)){
    if(k===0)return;
    if(k===1){
      const f=midStart(m),h=y+(t-y)*f;
      const p=contour(start,end,f);
      band(m,a,b,p,p,10.379,h,apricot);
    }
  }
  if(m.near&&(!gate(i)||k===2)){
    band(m,a,a+slit,start,end,y+.119,t+.119,ivory,TEX.paving,panel);
  }
}
function cardSection(m,i,a,b){
  // An uninterrupted bank on the west side, visible behind the athletics
  // oval during the 2019 preparations. No temporary display or performers.
  const n=m.near?19:3;
  for(let j=0;j<n;j++){
    const p=contour(field,high,j/n),q=contour(field,high,(j+1)/n);
    const y=1.28+32.711*j/n,t=1.28+32.711*(j+1)/n;
    const c=j%3===1?0xb8ad81:0xc2b88c;
    band(m,a,b,p,q,y,t,c,m.near?TEX.panel:0,panel);
  }
  if(m.near){
    band(m,a,a+.014,field,high,1.444,34.122,i%2?0x82b9a1:pearl,TEX.paving);
    for(const k of [.32,.704]){
      const x=contour(field,high,k),z=contour(field,high,k+.012);
      const h=1.53+32.711*k;
      band(m,a+.047,b-.039,x,z,h,h+.358,slate);
    }
  }
  for(const edge of [i===27?a:null,i===37?b:null]){
    if(edge==null)continue;
    const out=[[field,1.271],[rail,hall],[aisle,hall],[lower,18.884],[lip,22.821],[gallery,23.218],[high,33.99]];
    const p=ecc(edge,field,.177);
    for(let j=1;j<out.length;j++)m.tri(p,ecc(edge,...out[j-1]),ecc(edge,...out[j]),steel);
    m.tri(p,ecc(edge,field,1.28),ecc(edge,high,33.991),stone);
  }
}
function grandstand(m){
  for(let i=0;i<64;i++){
    const a=i*step-half,b=a+step;
    passages(m,i,a,b);
    if(!gate(i)){
      band(m,a,b,field,field,-.285,1.114,ochre);
      band(m,a,b,field,field,1.113,1.311,cream);
      if(m.near)strip(m,ecc(a,field,0,-.069),ecc(b,field,0,-.069),.141,.601,slate,TEX.glass,glaze);
    }
    if(cards(i)){
      cardSection(m,i,a,b);
      continue;
    }
    tier(m,i,a,b,field,rail,1.28,hall,0,9);
    tier(m,i,a,b,aisle,lower,6.163,18.884,1,13);
    tier(m,i,a,b,gallery,high,23.128,33.991,2,12);
    if(!gate(i)){
      band(m,a,b,rail,aisle,hall,hall,stone);
      if(m.near&&i%4===2){
        const q=contour(aisle,lower,.322);
        band(m,a+.027,b-.027,aisle,q,6.439,10.54,tint(ochre,.813));
        band(m,a+.034,b-.034,aisle,q,6.503,10.651,slate);
        for(const t of [a+.024,b-.028])band(m,t,t+.004,aisle,q,6.514,10.704,pearl);
      }
    }
    band(m,a,b,lower,lower,18.868,21.423,amber);
    band(m,a,b,lip,lower,21.403,21.403,stone);
    band(m,a,b,lip,lip,21.403,22.859,ivory);
    band(m,a,b,lip,gallery,22.859,23.129,slate);
    if(!m.near)continue;
    const p=ecc(a,lip,0,-.081),q=ecc(b,lip,0,-.081);
    // Scalloped ochre inlay along the projecting upper gallery.
    for(let j=0;j<5;j++){
      const v=k=>21.888+.234*sin((a+step*k/5)*51);
      const l=mix(p,q,j/5),r=mix(p,q,(j+1)/5),d=v(j),e=v(j+1);
      m.face(top(l,d),top(r,e),top(r,e+.368),top(l,d+.368),apricot);
    }
    const t=ecc(a,lower,0,-.119),v=ecc(b,lower,0,-.119);
    if(i%2===0)strip(m,mix(t,v,.291),mix(t,v,.709),18.919,21.126,slate);
    strip(m,t,v,21.156,21.353,ivory,TEX.office,warm);
    if(i%3===0){
      const x=contour(gallery,high,.406);
      band(m,a+.028,b-.027,gallery,x,23.473,27.879,stone);
      band(m,a+.036,b-.035,gallery,x,23.547,27.973,slate);
    }
  }
}

// The post-refit orange bands wrap around a white frame, with an open
// concourse between the middle tiers. Doorways line up with the passages.
function exterior(m){
  for(let i=0;i<64;i++){
    const a=i*step-half,b=a+step,l=ecc(a,facade,0),r=ecc(b,facade,0);
    const p=ecc(a,external,0),q=ecc(b,external,0);
    strip(m,l,r,gate(i)?10.378:-.483,13.814,pearl,m.near?TEX.stone:0);
    strip(m,l,r,13.798,21.558,tint(ochre,.62));
    strip(m,p,q,13.059,15.113,ochre);
    strip(m,p,q,21.344,26.758,pearl);
    strip(m,p,q,26.717,32.862,ochre);
    strip(m,p,q,32.846,34.262,slate);
    band(m,a,b,external,facade,34.269,34.269,ivory);
    band(m,a,b,facade,high,34.233,33.988,stone);
    if(!m.near)continue;
    for(const y of [13.061,15.099,21.337])band(m,a,b,facade,external,y,y,stone);
    frame(m,r,l,w=>{
      if(gate(i)){
        plane(m,0,.079,w-.207,10.562,12.963,copper);
        plane(m,0,.173,3.121,10.908,11.224,ivory,TEX.office,lamp);
      }else{
        plane(m,0,.124,w-.171,6.344,10.206,copper);
        const count=i%2===0?4:3;
        for(const u of row(count,j=>w*((j+.5)/count-.5))){
          plane(m,u,.179,2.568,6.345,9.509,slate,TEX.glass,glaze);
          plane(m,u,.232,.126,6.37,9.536,pearl);
          plane(m,u,.202,2.751,9.488,9.799,silver);
          if(i%2===0)plane(m,u,.088,2.556,.281,3.831,ink,TEX.glass,glaze);
        }
      }
      if(!gate(i))plane(m,0,.104,w-.348,11.295,12.523,0xa77965,TEX.office,crop(6,4.7,189.91,26.19));
      else plane(m,0,.214,w-.377,12.034,12.772,white,TEX.office,crop(6.4,4.7,189.91,26.19));
      plane(m,0,.116,w-.213,15.206,16.719,apricot);
      plane(m,0,.117,w-.18,18.897,19.404,ivory);
      plane(m,0,.118,w-.156,19.491,21.198,tint(ochre,.866));
      plane(m,0,.164,w-.422,18.671,18.907,white,TEX.office,warm);
    });
    frame(m,q,p,w=>{
      plane(m,0,.079,w-.028,13.087,13.406,copper);
      plane(m,0,.081,w-.052,14.82,15.132,apricot);
      plane(m,0,.071,w-.029,22.677,25.187,apricot);
      plane(m,0,.076,w-.022,26.937,27.229,copper);
      plane(m,0,.07,w-.004,30.736,31.146,ivory);
      for(const h of [21.362,26.556,32.681])plane(m,0,.087,w-.03,h,h+.195,white);
      for(let j=0;j<6;j++){
        const x=w*((j+.5)/6-.5);
        plane(m,x,.139,1.339,23.035,24.746,white,TEX.office,(i*7+j*3)%13<3?pane:darkPane);
        plane(m,x,.16,1.078,28.76,29.349,slate);
        if(j%2)continue;
        m.face([x-.391,21.235,-2.327],[x+.391,21.235,-2.327],
          [x+.391,21.235,-.833],[x-.391,21.235,-.833],white,TEX.office,warm);
      }
      m.box(w/2,-1.114,1.121,2.398,15.086,21.421,pearl);
      for(const x of [-.304,.302]){
        plane(m,x*w,-.793,2.166,20.944,21.287,white,TEX.office,warm);
        plane(m,x*w,-.875,2.694,15.451,15.803,amber,TEX.office,warm);
      }
      if(i%4===0){
        m.box(0,-1.17,2.857,2.287,15.09,21.399,ivory);
        uprightDisc(m,0,17.963,.152,.78,0xad7746,12);
        uprightDisc(m,0,18.074,.198,.491,amber,10);
      }
    });
  }
  for(const s of sides)entrance(m,s);
}
function entrance(m,s){
  // Projecting canopies on the raised walk, with separate clearance below.
  m.frame(xp+127.644*s,2.18,-s*PI/2,()=>{
    m.box(0,4.086,32.72,11.72,10.762,12.011,pearl);
    m.box(0,4.163,33.11,11.966,11.878,12.266,marble);
    m.rect(0,4.063,32.72,11.737,12.266,10.762);
    for(const x of [-14.891,-8.936,-2.974,2.974,8.936,14.891]){
      m.box(x,8.427,.735,.735,hall-.082,10.811,ivory);
      m.rect(x,8.427,.813,.813,10.831,hall-.017);
      if(!m.near)continue;
      m.box(x,8.427,.892,.896,hall-.047,hall+.56,granite);
      m.face([x-.36,10.658,3.127],[x+.36,10.658,3.127],[x+.36,10.658,5.642],[x-.36,10.658,5.642],ivory,TEX.office,lamp);
    }
    if(!m.near)return;
    m.box(0,.018,26.998,1.083,hall,10.754,steel);
    m.rect(0,.018,26.998,1.083,10.754,hall-.064);
    for(const x of row(12,i=>(i-5.5)*2.194)){
      plane(m,x,.626,2.064,6.379,9.994,white,TEX.office,darkPane);
      plane(m,x,.723,.118,6.382,10.079,pearl);
      plane(m,x,.721,2.106,9.209,9.369,ivory);
      for(const k of sides)m.box(x+k*.173,.818,.06,.098,7.211,7.875,silver);
    }
  });
}
const marble=0xedeae1;
function clerestory(m){
  for(let i=0;i<16;i++){
    const n=m.near?12:6;
    const p=(j,h,v=0)=>{
      const a=TAU*(i+j/n-.5)/16;
      return ecc(a,high,33.986+h*sin(j*PI/n),v);
    };
    for(let j=0;j<n;j++){
      const u=p(j,11.276,.523),v=p(j+1,11.276,.523);
      m.face(u,v,top(v,v[1]+1.266),top(u,u[1]+1.266),pearl);
      if(!m.near)continue;
      for(const h of [6.523,7.998,9.484])stripBetweenArch(m,p(j,h),p(j+1,h));
      const x=p(j,11.276,1.937),z=p(j+1,11.276,1.937);
      m.face(u,v,z,x,granite);
      if(j%2===1){
        const col=p(j,11.39,1.259);
        m.box(col[0],col[2],.57,.568,33.877,col[1],ochre);
      }
      if(j===6){
        const pier=p(j,11.302,1.339);
        const root=shell(i,.5,0),tip=shell(i,.5,1);
        const d=span(root,tip);
        const v=min(.873,max(.423,span(root,pier)/d));
        const peak=shell(i,.5,v);
        // Small triangular bearings tie the clerestory to the crown.
        m.beam(top(pier,33.88),top(pier,pier[1]+1.279),.962,ochre);
        m.beam(top(pier,pier[1]+.694),top(peak,peak[1]-.246),.882,steel);
        for(const s of sides){
          const q=shell(i,.5+s/7,v);
          web(m,top(pier,pier[1]+.623),top(q,q[1]-.535),.44,pearl,TAU*i/16);
        }
      }
    }
  }
  for(const s of sides)scoreboard(m,s);
  const crown=shell(8,.5,0);
  m.frame(crown[0],crown[2],-PI/2,()=>{
    m.box(0,.742,5.983,1.024,55.984,56.823,0x987340);
    m.ring(0,.351,.466,.467,56.442,1.006,.864,59.267,0xb78649,m.near?14:7);
    m.disc(0,.351,1.154,59.213,59.894,amber,m.near?16:8);
    if(m.near)for(const k of sides){
      m.beam([1.225*k,56.217,1.173],[3.074*k,57.337,1.162],.551,0xb78d55);
      uprightDisc(m,k*2.864,57.026,1.239,.677,amber,16);
      uprightDisc(m,k*2.864,57.026,1.289,.35,0xa87841,12);
    }
  });
}
function stripBetweenArch(m,p,q){
  m.face(p,q,top(q,q[1]+.294),top(p,p[1]+.294),pearl);
}
function scoreboard(m,s){
  m.frame(xp,2.18+s*148.669,s>0?PI:0,()=>{
    for(const x of [-7.851,7.851])m.box(x,-1.298,.862,2.663,32.025,41.113,slate);
    m.box(0,-.496,21.813,1.231,33.919,44.146,ink);
    if(!m.near)return;
    plane(m,0,.177,20.96,34.358,43.719,0x182d42);
    plane(m,0,.243,20.842,35.119,35.366,0x90abb4);
    for(const k of sides){
      for(const i of sides){
        plane(m,k*4.267+i*1.341,.265,.382,36.918,41.652,pearl,TEX.office,lamp);
        plane(m,k*4.267,.267,2.982,39.092+2.36*i,39.51+2.36*i,pearl,TEX.office,lamp);
      }
      plane(m,0,.269,.435,39.021+k,39.454+k,pearl,TEX.office,lamp);
    }
  });
}

// OSM w1208042484 through w1208042651 describe 28 staircases, each
// consisting of three short flights and two landings. The fifth field is
// the lowest tread above the local datum, fitted to the 10 m terrain.
const steps=[
  [161.54,101.53,176.65,110.9,-.24],[150.11,124.41,164.98,134,-.15],
  [118.03,165.72,128.97,180.27,-.01],[98.72,180.98,107.59,196.82,.5],
  [75.32,194.68,82.06,211.5,.87],[50.76,204.35,55.09,222.13,.5],
  [25.64,210.46,27.45,228.42,.66],[-28.02,209.16,-31.43,227.63,.61],
  [-51.94,203.75,-57.14,221.57,.62],[-77.1,193.83,-84.69,210.3,.99],
  [-100.65,180.09,-110.63,195.29,.7],[-119.46,165.51,-130.58,179.09,.42],
  [-152.29,123.28,-167.02,132.94,.39],[-163.28,101.41,-178.68,110.15,.79],
  [-163.5,-99.02,-177.42,-102.79,.47],[-152.54,-121.87,-166.24,-126.31,.23],
  [-119.67,-163.22,-129.28,-171.8,.12],[-100.2,-179.03,-108.44,-188.54,.115],
  [-76.81,-192.15,-82.93,-203.09,.47],[-51.02,-201.5,-55.45,-213.91,.15],
  [-26.88,-207,-29.24,-219.97,.23],[27.28,-206.8,30.02,-219.68,.43],
  [51.26,-201.26,56.61,-213.35,.52],[76.41,-190.67,83.11,-201.91,1.04],
  [99.19,-177.94,108.22,-187.5,.65],[118.57,-162.5,129.04,-170.79,.3],
  [151.67,-120.21,166.12,-125.46,.12],[162.6,-98.14,177.58,-101.73,.01],
];
function stairs(m,[x,z,u,v,h],w){
  const angle=Math.atan2(x-u,v-z),d=hypot(u-x,v-z);
  m.frame(x,z,angle,()=>{
    const n=3*Math.ceil((hall-h)/.559);
    const landing=d*.081,apron=.511,run=(d-2*landing-apron)/n,dy=(hall-h)/n;
    const r=w*.5;
    if(m.near){
      let p=0;
      for(let i=1;i<=n;i++){
        const y=hall-dy*i;
        // Let the full player radius clear the first rise on sloped terrain.
        const b=p+run+(i===n?apron:i%(n/3)?0:landing);
        m.face([-r,y,p],[r,y,p],[r,y,b],[-r,y,b],i%3?stone:pearl);
        plane(m,0,p,w,y,y+dy,granite);
        m.tread(0,(p+b)*.5,w,b-p,y);
        p=b;
      }
    }else m.face([-r,hall,0],[r,hall,0],[r,h,d],[-r,h,d],stone);
    plane(m,0,d,w,h-1.373,h,granite);
    for(const s of sides){
      const p=(x,v,y)=>[s*x,y,v];
      const l=r+.292;
      m.face(p(l,0,-1.365),p(l,d,h-1.373),p(l,d,h+.195),p(l,0,hall+.21),granite);
      m.face(p(r,0,hall-.61),p(r,d,h-.651),p(r,d,h+.195),p(r,0,hall+.21),stone);
      m.face(p(l,0,hall+.21),p(l,d,h+.195),p(r,d,h+.195),p(r,0,hall+.21),pearl);
      plane(m,s*(r+.146),d,.292,h-1.373,h+.195,stone);
      m.rect(s*(r+.146),d/2,.287,d,hall+.841);
      if(!m.near)continue;
      const post=t=>p(r+.139,t*d,hall+(h-hall)*t+.857);
      web(m,post(.009),post(.991),.104,steel,0);
      for(const t of [.009,.328,.672,.991]){
        const q=post(t);
        web(m,q,top(q,q[1]-.754),.104,silver,0);
      }
    }
  });
}
// A continuous elevated annulus. The loft polygons are distinct from
// ground treads so both the forecourt and the sheltered arcade are usable.
function raisedWalk(m){
  const rim=[];
  const point=(p,id=-1)=>rim.push({p,id,a:Math.atan2((p[2]-1.74)/211.67,p[0]/186.91)});
  for(let i=0;i<steps.length;i++){
    const [x,z,u,v]=steps[i],k=Math.atan2(x-u,v-z);
    // The south-east flight clears a small outbuilding immediately east.
    const w=i===4?3.793:i===17?4.634:6.047;
    for(const s of sides)point([x+s*w*.5*cos(k),hall,z+s*w*.5*sin(k)],i);
    stairs(m,steps[i],w);
  }
  for(let i=0;i<64;i++){
    const a=step*i;
    if(abs(sin(a))<.398||i%16===0||[8,24,40,56].includes(i))point([186.91*cos(a),hall,211.67*sin(a)+1.74]);
  }
  rim.sort((a,b)=>a.a-b.a);
  const bottom=5.076;
  for(let i=0;i<rim.length;i++){
    const {p,id,a}=rim[i],{p:q,id:next,a:b}=rim[(i+1)%rim.length];
    const r=ecc(a,facade,hall,-.712),s=ecc(b,facade,hall,-.712);
    m.face(p,q,s,r,pearl,m.near?TEX.paving:0);
    m.face(top(p,bottom),top(q,bottom),top(s,bottom),top(r,bottom),stone);
    strip(m,p,q,bottom,hall,granite);
    block(m,[r,s,q,p],hall,bottom,true);
    if(id>=0&&id===next)continue;
    const x=mix(p,r,.009),z=mix(q,s,.009);
    strip(m,p,q,hall,hall+1.011,stone,m.near?TEX.stone:0);
    strip(m,x,z,hall,hall+1.011,granite);
    m.face(...[p,q,z,x].map(t=>top(t,hall+1.011)),pearl);
    block(m,[p,q,z,x],hall+1.011,hall-.031);
    const count=max(1,round(span(p,q)/16.7));
    for(let j=0;j<count;j++){
      const t=(j+.5)/count;
      const l=mix(mix(p,q,t),mix(r,s,t),.049);
      m.frame(l[0],l[2],yaw(p,q),()=>{
        m.box(0,0,1.284,1.55,-1.873,bottom+.064,pearl);
        m.rect(0,0,1.364,1.573,bottom);
        if(!m.near)return;
        m.box(0,0,1.554,1.821,3.812,bottom+.026,stone);
        m.box(0,0,1.848,2.226,4.534,bottom+.076,marble);
        plane(m,0,-.866,.27,2.847,3.581,white,TEX.office,lamp);
        m.face([-.55,4.978,7.886],[.55,4.978,7.886],[.55,4.978,9.013],[-.55,4.978,9.013],white,TEX.office,lamp);
      });
    }
  }
}
// Cast sports reliefs at the springings. Paired shoulders and pelvis,
// elbows and wrists, knees and feet are measured in the plane of a roundel.
// The barbell and racket face the west approach in the exterior photos.
const emblems=[
  // Weightlifting
  [[0,1.471],[0,.878],[0,-.544],[-.879,1.46],[-1.199,2.01],[.887,1.47],[1.214,2.01],
    [-.666,-1.329],[-.788,-2.391],[.707,-1.381],[.951,-2.391]],
  // Tennis
  [[-.387,1.274],[-.476,.724],[.022,-.564],[-1.149,1.713],[-.729,2.019],[.305,.493],[1.146,1.064],
    [-.381,-1.55],[-1.427,-1.73],[.939,-1.203],[1.336,-2.102]],
  // Running
  [[.942,1.235],[.566,.809],[-.279,-.437],[-.53,.684],[-1.135,.084],[1.26,.404],[1.712,1.174],
    [-.981,-1.491],[-2.1,-.762],[.972,-.495],[1.112,-1.444]],
  // Football
  [[-.616,1.348],[-.5,.646],[-.119,-.571],[-1.192,.414],[-1.985,.501],[.211,1.138],[.821,1.313],
    [-.341,-1.482],[-.556,-2.382],[.913,-.593],[1.716,.113]],
  // Basketball
  [[.431,1.178],[.299,.581],[-.169,-.632],[-.761,.411],[-1.516,1.112],[1.029,1.327],[1.217,1.974],
    [-.466,-1.635],[-1.48,-2.034],[.846,-.217],[1.413,-1.144]],
  // Javelin
  [[.445,1.28],[.29,.729],[-.053,-.668],[-.912,1.302],[-1.371,1.292],[1.023,.816],[1.932,1.161],
    [-.931,-1.042],[-1.718,-1.875],[.949,-1.209],[1.479,-2.128]],
];
function sport(m,kind,y,z){
  const bronze=0x643b28,shadow=0x472d22,gold=0xb77446;
  const [head,s,h,l,w,r,t,k,f,b,d]=emblems[kind];
  const limb=(a,b,u,v,c=bronze)=>{
    const [dx,dy]=[b[0]-a[0],b[1]-a[1]],len=hypot(dx,dy);
    const p=(q,n)=>[q[0]-dy*n/len,q[1]+y+dx*n/len,z];
    m.face(p(a,u),p(b,v),p(b,-v),p(a,-u),c);
    z+=.023;
  };
  const chain=(a,b,c,u,v,h,tint)=>{
    limb(a,b,u,v,tint);
    limb(b,c,v+.021,h,tint);
  };
  const move=([x,y],a,b)=>[x+a,y+b];
  chain(move(s,-.19,0),l,w,.185,.142,.091,shadow);
  chain(move(h,-.194,.062),k,f,.246,.181,.099,shadow);
  limb(f,move(f,-.207,.167),.124,.094,shadow);
  limb(head,s,.128,.162);
  const a=move(s,0,.015),p=move(h,0,-.109),u=mix(s,h,.656);
  chain(a,u,p,.417,.272,.399,bronze);
  limb(move(a,-.127,-.026),move(u,-.156,.072),.041,.012,gold);
  chain(move(s,.249,0),r,t,.199,.151,.094);
  chain(move(h,.178,.025),b,d,.253,.186,.098);
  limb(d,move(d,.281,-.023),.123,.074);
  uprightDisc(m,head[0],head[1]+y,z,.314,shadow,9);
  z+=.035;
  uprightDisc(m,head[0]+.046,head[1]+y-.019,z,.263,bronze,8);
  for(const q of [w,t])uprightDisc(m,q[0],q[1]+y,z,.122,bronze,5);
  z+=.032;
  if(kind===0){
    limb([-2.091,2.031],[2.091,2.031],.068,.068);
    for(const q of sides){
      for(const x of [1.503,1.821])limb([x*q,1.714],[x*q,2.317],.106,.106,shadow);
    }
  }else if(kind===1){
    limb(t,[1.449,1.455],.079,.054);
    for(let i=0;i<10;i++){
      const point=i=>[1.704+.492*cos(TAU*i/10),1.742+.54*sin(TAU*i/10)];
      limb(point(i),point(i+1),.059,.059);
    }
    uprightDisc(m,.837,y+2.336,z,.139,shadow,7);
  }else if(kind===3||kind===4){
    const [x,h]=kind===3?[2.303,.302]:[1.366,2.368];
    uprightDisc(m,x,y+h,z,.367,shadow,10);
    uprightDisc(m,x-.069,y+h+.09,z+.039,.202,bronze,7);
  }else if(kind===5)limb([-2.657,1.116],[2.177,1.733],.047,.044,shadow);
}
function roundels(m){
  const order=[2,3,4,5,0,2,4,0,1,3,5,4,1,3,2,5];
  for(const [i,[x,z]] of supports.entries()){
    const a=Math.atan2((z-1.74)/211.67,x/186.91);
    m.frame(x,z,a-PI/2,()=>{
      const cy=hall+3.704,haunch=hall+1.072;
      m.rect(0,-1.081,7.445,6.257,cy+3.713,hall-.04);
      m.box(0,-1.139,7.314,6.093,hall-.052,haunch,stone);
      if(!m.near){
        uprightDisc(m,0,cy,1.908,3.552,ochre,10);
        return;
      }
      m.box(0,-1.373,3.406,5.017,haunch-.023,cy+1.864,slate);
      m.box(0,-1.321,6.892,5.449,haunch-.316,haunch+.123,ivory);
      const n=24;
      const pos=(k,r,d)=>[r*cos(k*TAU/n),cy+r*sin(k*TAU/n),d];
      for(let j=0;j<n;j++){
        const p=pos(j,3.716,2.019),q=pos(j+1,3.716,2.019);
        m.face(p,q,pos(j+1,3.716,.737),pos(j,3.716,.737),stone);
        m.face(p,q,pos(j+1,3.196,1.889),pos(j,3.196,1.889),ivory);
        m.tri([0,cy,.722],pos(j,3.716,.722),pos(j+1,3.716,.722),stone);
      }
      uprightDisc(m,0,cy,1.886,3.218,0xe7965c,n);
      sport(m,order[i],cy,1.942);
    });
  }
}

export function rungrado(m){
  pitch(m);
  grandstand(m);
  exterior(m);
  clerestory(m);
  raisedWalk(m);
  canopies(m);
  roundels(m);
}
