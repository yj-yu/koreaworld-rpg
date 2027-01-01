// Four surviving landscapes. Coordinates follow each site's sloping approach.
// Anhak has a single visible door. The gaps at Suyang and Chonghae stay unroofed.
import { PI, TAU, sin, cos, abs, min, max, mix, tint, TEX } from './model-kit.mjs';

const signs=[-1,1],seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const white=0xffffff,wood=0x836a55,limestone=0xe9e4d9;
const pine=0x527049,grass=0xa1af66,leaf=0x91ae53,sedge=0xbaa462,moss=0x74854c;
const fracture=[4,4,103,60],courses=[116,4,136,62],straw=[4,74,100,65],dust=[112,74,83,65];
const twig=[203,74,49,65],flags=[4,147,104,41],bark=[116,147,40,41],fall=[164,147,88,41];
const markers=[[4,195,18,57],[28,195,18,57]];
const notices=[[52,195,58,57],[116,195,58,57],[180,195,72,57]];
const polar=(x,y,z,r,a)=>[x+r*cos(a),y,z+r*sin(a)];
const floor=(x,z,w,d,y)=>[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
const front=(x,z,w,y,t)=>[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z]];
function noise(a,b=1){
  const v=24928.73458*sin(164.91*a+74.629*b+.51);
  return v-Math.floor(v);
}
function uv([x,y,w,h],u,v){
  return [(x+w*u-2.304)/251.392,1-(y+h*(1-v)-2.304)/251.392];
}
function panel(m,p,patch,c=white,x=0,y=0,w=1,h=1){
  m.face(...p,c,TEX.station,[uv(patch,x,y),uv(patch,x+w,y),uv(patch,x+w,y+h),uv(patch,x,y+h)]);
}
function triangle(m,p,patch,c,q=[[0,0],[1,0],[.44,1]]){
  m.tri(...p,c,TEX.station,q.map(a=>uv(patch,...a)));
}
function band(m,a,b,c,patch){
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length,p=[a[i],a[j],b[j],b[i]];
    if(patch)panel(m,p,patch,c);
    else m.face(...p,c);
  }
}
function seed(x,z){
  let n=0;
  return ()=>noise(x+.397*n++,z);
}
// A small five-sided scree fragment. A shallow top catches light even at ground level.
function shale(m,x,y,z,w,d,h,c){
  const a=x*7-z*.45,q=seq(5,i=>{
    const u=a+TAU*i/5;
    return [x+w*cos(u),y-h*.17,z+d*sin(u)];
  });
  const tip=[x+w*.17,y+h,z+d*.26];
  for(let i=0;i<5;i++)triangle(m,[q[(i+1)%5],q[i],tip],fracture,tint(c,.83+noise(a,i)*.36));
}
function tuft(m,x,y,z,h,c){
  const r=seed(x,z);
  for(let i=0;i<4;i++){
    const a=(i+r()*.81)*1.571,u=x+h*(r()-.5)*.6,v=z+h*(r()-.5)*.59;
    const w=h*.183+.023,t=h*(.6+.5*r());
    triangle(m,[polar(u,y-.07,v,w,a),polar(u,y-.07,v,-w,a),polar(u,y+t,v,h*.69,a+1.1)],
      straw,tint(c,.84+r()*.4));
  }
}
function canopy(m,x,y,z,r,h,c,n=6){
  if(!m.near)n=min(n,5);
  const a=x*5.4+z,edge=seq(n,i=>polar(x,y+h*(noise(i,a)*.18-.1),z,r*(.75+noise(a,i)*.36),a+i*TAU/n));
  for(let i=0;i<n;i++){
    const j=(i+1)%n,t=tint(c,.86+noise(x+i,z)*.38);
    triangle(m,[edge[j],edge[i],[x-.09*r,y+h*.6,z+.11*r]],twig,tint(t,1.18));
    triangle(m,[edge[i],edge[j],[x+.18*r,y-h*.4,z]],twig,tint(t,.84));
  }
}
// Eccentric trunks and low horizontal pine branches on the windward slope.
function tree(m,x,y,z,h,r,evergreen=false,lean=0,tone=leaf){
  const a=x*2+.37*z,root=[x,y-.42,z],c=evergreen?pine:tone;
  const fork=[x+lean*.47,y+.348*h,z+.12*sin(a)],top=[x+lean,y+.934*h,z+.53*sin(a)];
  const w=min(.562,h*.038),hue=tint(wood,evergreen?.84:.72);
  m.rect(x,z,w,w,y+.48*h);
  if(m.near){
    const circle=(p,r)=>seq(6,i=>polar(...p,r,a-TAU*i/6));
    band(m,circle(root,w*.67),circle(fork,w*.48),hue,bark);
    band(m,circle(fork,w*.48),circle(top,.061),hue,bark);
    for(let i=0;i<4;i++){
      const p=polar(x,y-.2,z,w*1.65,a+i*1.571);
      m.beam(p,mix(root,fork,.199),w*.334,hue,3);
    }
  }else m.beam(root,top,w*.9,hue,3);
  for(let i=0;i<6;i++){
    const b=a+i*2.401,u=i/6;
    const p=mix(fork,top,.04+.74*u);
    const q=polar(p[0],p[1]+h*(evergreen?.09:.145),p[2],r*(.52-.12*u),b);
    const d=polar(q[0],q[1]+h*(evergreen?.095:.159),q[2],r*(.27+.13*noise(i,a)),b+.27);
    const e=polar(q[0],q[1]+h*(evergreen?.086:.123),q[2],r*.45,b-.874);
    if(m.near){
      m.beam(p,q,.105*(1-u*.4),hue,4);
      m.beam(q,d,.066,hue,3);
      m.beam(q,e,.067,tint(hue,.92),3);
    }else{
      const from=mix(root,top,.41+.399*u);
      m.tri([from[0],from[1]-.16,from[2]],from,d,hue);
      m.tri([from[0],from[1]-.11,from[2]],from,e,hue);
    }
    const draw=()=>{
      const t=tint(c,.98+.26*noise(a,i));
      canopy(m,...d,r*(.554-.148*u),h*(evergreen?.129:.254),t);
      canopy(m,...e,r*.37,h*(evergreen?.117:.172),tint(t,.94),5);
    };
    if(evergreen)draw();else m.foliage(draw);
  }
  const crown=()=>canopy(m,...top,r*.58,h*(evergreen?.162:.229),tint(c,1.05));
  if(evergreen)crown();else m.foliage(crown);
}
function bush(m,x,y,z,h,c){
  const a=x*.42+9*z;
  if(m.near){
    for(let i=0;i<3;i++)m.beam([x,y-.09,z],polar(x,y+.61*h,z,h*.4,a+i*2.09),.052,wood,3);
  }
  m.foliage(()=>{
    canopy(m,x,y+.51*h,z,h*.76,h,c);
    for(let i=0;i<3;i++){
      const p=polar(x,y+.39*h,z,h*.61,a+2.09*i);
      canopy(m,...p,h*.441,h*.68,tint(c,1.04),4);
    }
  });
}
// Site-name plaques, including the narrower rounded inventory stones.
function notice(m,x,y,z,t,w=1.29,h=1.03){
  const b=y+.17;
  m.rect(x,z,w+.13,.53,b+h);
  m.box(x,z,w+.25,.77,y-.245,b,0x999487);
  m.box(x,z,w,.342,b-.05,b+h,0xbab7aa);
  if(!m.near)return;
  panel(m,front(x,z+.196,w,b,b+h),notices[t]);
  panel(m,floor(x,z,w,.341,b+h+.024),fracture,0xf1f1ea);
  m.box(x,z+.39,w+.11,.058,b-.109,b-.022,0xd4d0c6);
}
function marker(m,x,y,z,t){
  const w=.238,h=y+1.08;
  m.rect(x,z,.534,.47,h);
  m.box(x,z,.72,.598,y-.16,y+.1,0x8d887d);
  m.box(x,z,w,.164,y+.098,h-.056,0xd6d6d2);
  if(!m.near)return;
  panel(m,front(x,z+.105,w,y+.102,h-.062),markers[t]);
  const p=seq(7,i=>[x+.119*cos(i*PI/6),h-.056+.085*sin(i*PI/6)]);
  for(let i=0;i<6;i++){
    const a=p[i],b=p[i+1];
    m.face([...a,.105+z],[...b,.105+z],[...b,z-.082],[...a,z-.082],0xe8e4d7);
    for(const s of signs)m.tri([...a,z+s*.092],[...b,z+s*.092],[x,h-.057,z+s*.092],0xeae8de);
  }
}
// Anhak-dong. Three mounds in the orchard, with a recessed door in the first.
// The other two shapes have successively flatter crowns and squarer plans.
const orchard=z=>-.031*z;
function mound(m,x,z,w,d,h,kind){
  const n=m.near?36:16,a=kind===2?.53:kind===1?.85:.965;
  const profile=kind===2?
    [[-.075,1.02],[.242,.962],[.69,.847],[.918,.776],[.984,.645],[1,.389]]:
    [[-.061,1.017],[.147,.938],[.315,.835],[.469,.718],[.709,.543],[.867,.363],[.956,.217],[.992,.112]];
  const power=t=>Math.sign(t)*Math.pow(abs(t),a);
  let low;
  for(let i=0;i<profile.length;i++){
    if(!m.near&&i>0&&i%2===0&&i<profile.length-1)continue;
    const [rise,radius]=profile[i];
    const ring=seq(n,j=>{
      const b=j*TAU/n,r=radius*(.98+.038*noise(j,kind));
      let u=w*r*power(sin(b)),v=d*r*power(cos(b));
      if(kind===0&&i<4&&v>0){
        if(j===0)v=min(v,5.245);
        else if(j===1||j===n-1){u=Math.sign(u)*(i<3?1.052:1.257);v=min(v,5.452);}
      }
      const y=orchard(z+v)+rise*h+.081*noise(i,j+x);
      return [x+u,y,z+v];
    });
    if(!low)m.block(ring.map(([u,,v])=>[u,v]),orchard(z)+h);
    else for(let j=0;j<n;j++){
      const k=(j+1)%n;
      const t=tint([0xb6ad81,0xb2b078,0xadaa71][kind],.9+.19*noise(i,j+x));
      panel(m,[low[j],low[k],ring[k],ring[j]],straw,t,j%2*.36,0,.64,1);
    }
    low=ring;
  }
  for(let j=0;j<n;j++)triangle(m,[low[j],low[(j+1)%n],[x,orchard(z)+h+.07,z]],straw,0xbdb888);
  if(m.near)for(let i=0;i<(kind?24:54);i++){
    const b=i*2.3999;
    if(!kind&&cos(b)>.945)continue;
    const r=.944+.189*noise(i,x),u=x+w*r*power(sin(b)),v=z+d*r*power(cos(b));
    tuft(m,u,orchard(v),v,.13+.26*noise(i,z),i%3?grass:sedge);
  }
}
function tombPortal(m,x,z){
  const base=orchard(z),h=base+1.853;
  m.rect(x,z-.326,2.16,.869,h+.19);
  m.box(x,z-.171,1.922,.44,base-.21,h+.042,0x53312d);
  m.box(x,z+.33,2.042,1.106,base-.18,base+.093,0x898278);
  for(const s of signs){
    m.rect(x+s*1.181,z+.737,.397,1.973,h+.156);
    m.box(x+s*.921,z+.021,.237,.731,base-.15,h+.131,0xc0c2be);
    const q=[x+s*.921,base-.121,z+.37],r=[x+s*1.117,base-.121,z+1.788];
    const a=[q[0],h+.139,q[2]],b=[r[0],base+.208,r[2]];
    const outer=p=>[p[0]+s*.342,p[1],p[2]];
    panel(m,[q,r,b,a],fracture,0xaaa99f);
    panel(m,[outer(r),outer(q),outer(a),outer(b)],fracture,0xdddfdb);
    panel(m,[a,b,outer(b),outer(a)],fracture,0xeeeeea);
    m.face(r,outer(r),outer(b),b,0xd7d6d0);
  }
  m.box(x,z-.002,2.48,.79,h,h+.211,0xdcded8);
  if(!m.near)return;
  panel(m,front(x,z+.431,2.49,h+.012,h+.22),fracture,0xe9e9df);
  m.box(x,z+1.066,1.724,.726,base-.216,base+.021,0xb5b3a6);
  panel(m,floor(x,z+1.164,1.735,.519,base+.053),fracture,0xb7b5af);
  for(const s of signs){
    const a=x+s*.392;
    m.box(a,z+.094,.752,.078,base+.108,h-.029,0x603833);
    for(let j=0;j<4;j++)m.box(a+(j-1.5)*.176,z+.14,.14,.039,base+.142,h-.053,tint(0x6e403a,1+j*.044));
    for(const t of [.34,1.445]){
      m.box(a+s*.175,z+.182,.38,.055,base+t,base+t+.068,0x302c26);
      m.box(a+s*.352,z+.224,.064,.063,base+t-.062,base+t+.133,0x494036);
    }
    m.box(x+s*.112,z+.192,.047,.059,base+.748,base+.986,0x897b57);
  }
}
function orchardRow(m,x,z,count){
  for(let i=0;i<count;i++){
    const u=x+.29*noise(i,z),v=z+i*3.91+.43*noise(i,x),y=orchard(v);
    const h=.78+.56*noise(u,v),c=tint(leaf,.69+.26*noise(x,i));
    if(m.near){
      for(let j=0;j<4;j++){
        const a=j*2.421+v,q=polar(u,y+h*.61,v,.334,a),p=polar(u,y+h,v,.52,a+.38);
        m.beam([u,y-.124,v],q,.052,wood,3);m.beam(q,p,.037,wood,3);
      }
    }else m.tri([u-.059,y,v],[u+.059,y,v],[u,y+.78*h,v+.054],wood);
    m.foliage(()=>{
      canopy(m,u,y+h*.694,v,.65,h*.934,c,5);
      canopy(m,u+.34,y+h*.53,v-.2,.405,h*.619,tint(c,1.09),4);
    });
  }
}
export function anhakTombs(m){
  mound(m,-29.54,-.42,8.53,7.38,4.7,0);
  tombPortal(m,-29.54,5.28);
  mound(m,-8.55,-13.37,5.81,5.554,3.35,1);
  mound(m,5.14,-16.88,4.57,5.07,3.13,2);
  // The pair of narrow, worn strips starts between the rows of nursery trees.
  for(let k=0;k<9;k++){
    const z=34-k*4.92;
    for(const s of signs){
      const strip=(v,u)=>[-18.32+.023*(v-22)+.191*sin(.17*v)+u+s*.686,orchard(v)+.067,v];
      const w=.074+.185*noise(k,s),d=.14+.102*noise(s,k);
      const b=z-4.29-.592*noise(z,s);
      panel(m,[strip(z,-w),strip(z,w),strip(b,d),strip(b,-d)],dust,tint(0xbcc272,.865+.165*noise(s,z)));
      if(m.near)for(let j=0;j<9;j++){
        const [u,,v]=strip(z-4.92*noise(s*j,k-1),j%2?d:-w);
        tuft(m,u,orchard(v),v,.082+.082*noise(j,u),j%2?grass:sedge);
      }
    }
  }
  for(const [x,z,n] of [[-42.3,12,7],[-36.6,15.05,6],[-31.2,15.78,6],[-23.21,12.3,7],[-14.77,9.21,7],
    [-9.34,4.4,8],[-4.18,2.27,8],[1.82,3.61,8],[6.33,2.12,9]])orchardRow(m,x,z,n);
  for(const [x,z] of [[-41,1.92],[-17.33,-10.21],[-11.08,-6.96],[-4.24,-7.77],[1.23,-10.44],[9.56,-11.34]]){
    m.box(x,z,.132,.149,orchard(z)-.123,orchard(z)+1.32,0xd6d4bf);
    m.rect(x,z,.151,.17,orchard(z)+1.31);
  }
  for(const [x,z,h,w,p] of [[-42.8,-5.1,9.8,3.64,1],[-38,-13,13.3,4.32,1],[-33,-17.04,10,3.492,1],
    [-24,-12.45,8.95,3.26,0],[-20.67,-16.13,10.8,3.88,0],[-16.82,-19.49,9.3,3.23,1],
    [-10.21,-24.75,12.7,3.38,1],[-4.1,-25.912,11.15,3.3,1],[1.82,-29.6,12.6,3.8,1],[9.34,-27.34,10.2,2.47,0],
    [-5.76,-5.4,5.4,1.9,1],[.72,-9.8,5.5,1.76,1]])
    tree(m,x,orchard(z),z,h,w,!!p,.4*sin(x),0x8d9952);
  for(let i=0;i<7;i++){
    const x=-41.4+i*8.25,z=-32.7+2.24*noise(4,i);
    const y=orchard(z),h=4.96+3.4*noise(x,i);
    const foot=[x,y-.13,z],top=[x+.53,y+h*.92,z];
    m.beam(foot,top,.238,wood,4);
    m.rect(x,z,.21,.21,y+h*.52);
    const c=tint(0x778c48,.867+.262*noise(i,x));
    for(let j=0;j<4;j++){
      const q=polar(x,y+h*(.626+.086*j),z,1.722,j*1.846+x);
      if(m.near)m.beam(mix(foot,top,.26+.095*j),q,.079,wood,3);
      m.foliage(()=>canopy(m,...q,2.477,4.521,tint(c,1+.04*j),5));
    }
    m.foliage(()=>canopy(m,...top,2.741,3.703,c));
  }
  for(let i=0;i<6;i++){
    const x=-41.4+i*9.33,z=-31.3+2.5*noise(4,i);
    bush(m,x,orchard(z),z,2.62,0x9ca15e);
  }
  if(!m.near)return;
  for(let i=0;i<216;i++){
    const x=-42+52*noise(76,i),z=-28+60*noise(62,i),h=.12+.23*noise(i,x);
    tuft(m,x,orchard(z),z,h,i%5===0?sedge:grass);
  }
}
// Broken stone faces leave a dark joint behind each edge. The perimeter
// stones and lintel-free returns are visible in profile from the footpaths.
function faceStone(m,a,b,z,low,high,c,slope=0,weather=1){
  const r=seed(a+low,b+high),w=b-a,h=high-low;
  const cut=()=>.039+.074*r()+.172*weather*r()**5;
  const left=cut(),offset=.047+r()*.099;
  const points=[[left,.021*r()],[1-cut(),.013*r()],[1,.175+.65*r()],
    [1-cut(),.994-.02*r()],[cut(),1-.012*r()],[0,.164+.65*r()]];
  const p=points.map(([u,v])=>{
    const x=a+w*u,y=low+h*v;
    return [x+.038*sin(4.24*y+7.21*x),y+slope*x+.031*sin(6.08*x+11.19*y),
      z+offset+weather*.052*r()];
  });
  const uv0=points.map(([u,v])=>uv(fracture,u,v));
  for(let j=1;j<5;j++)m.tri(p[0],p[j],p[j+1],c,TEX.station,[uv0[0],uv0[j],uv0[j+1]]);
  const back=p.map(([x,y])=>[x,y-.031,z-.02]);
  for(let i=0;i<6;i++){
    const j=(i+1)%6;
    m.face(back[i],back[j],p[j],p[i],tint(c,i>1&&i<5?1.078:.721));
  }
  if(weather>.92&&r()<.79&&h>.22){
    const q=a+left*w;
    const fill=tint(c,.95+r()*.623);
    triangle(m,[[a+.006,low+slope*a+.017,z+.034],[q+.029,low+slope*q+.012,z+.055],
      [a+.011,low+slope*a+h*.23+r()*.056,z+.085]],fracture,fill);
  }
}
const slate=[0x8b8173,0x736d64,0x887a6c,0x665f52,0xc4b5a5,0x91867d,0x8b9082,0x786e69];
const schist=[0xe2dac5,0xc2bfb1,0xb6a994,0xddd8cf,0xdbceae,0xb8b3a9,0xe5dece,0xcdc4b1];
function masonry(m,a,b,z,low,high,slope=0,dark=false,detailed=true){
  const r=seed(a+z,b+low),palette=dark?slate:schist;
  const cols=Math.ceil((b-a)/4.35),rows=Math.ceil((high-low)/2.38);
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const l=a+(b-a)*i/cols,u=a+(b-a)*(i+1)/cols;
    const y=low+(high-low)*j/rows,t=low+(high-low)*(j+1)/rows;
    const p=front((l+u)/2,z,u-l,y,t).map(([x,y,z])=>[x,y+x*slope,z]);
    panel(m,p,courses,m.near&&detailed?0x564939:dark?0xac9d90:0xf8f5ec);
  }
  if(!m.near||!detailed)return;
  for(let y=low;y<high-.01;){
    let t=y+.235+.244*r();
    if(t>high-.22)t=high;
    for(let x=a;x<b-.01;){
      let u=x+(dark?.345:.518)+.786*r()+.215*r();
      if(u>b-.289)u=b;
      const c=palette[Math.floor(r()*palette.length)];
      if(t-y>.398&&r()<.197){
        const mid=(t+y)/2;
        faceStone(m,x+.003,u-.006,z,y+.007,mid-.004,c,slope,.69);
        faceStone(m,x+.003,u-.006,z,mid+.005,t-.007,palette[Math.floor(r()*8)],slope,.64);
      }else faceStone(m,x+.005,u-.006,z,y+.007,t-.007,c,slope,dark?1:.777);
      x=u;
    }
    y=t;
  }
}
// Gently rising section of the surviving south wall at Yonan. The face
// is coursed only on the outside. There is an earth bank on the town side.
const yonanBase=x=>x*.072;
function earthWall(m){
  const grade=yonanBase,h=1.58;
  masonry(m,-22,22,.039,-.13,h,.072,true);
  const rows=[[-8.92,-.074],[-3.446,h],[-.349,h+.047],[.071,h+.017]];
  for(let j=0;j<3;j++)for(let i=0;i<11;i++){
    const a=i*4-22,b=a+4;
    const q=(x,j)=>[x,grade(x)+rows[j][1],rows[j][0]];
    panel(m,[q(a,j+1),q(b,j+1),q(b,j),q(a,j)],j===2?fracture:straw,
      [0xa9ac69,0xaaa373,0x94866d][j]);
  }
  for(const s of signs){
    const a=s*22;
    for(let i=0;i<3;i++){
      const u=rows[i][0],v=rows[i+1][0];
      const p=[[a,grade(a)-.26,u],[a,grade(a)-.26,v],[a,grade(a)+rows[i+1][1],v],[a,grade(a)+rows[i][1],u]];
      panel(m,p,courses,0xa49485);
    }
  }
  // The graded top and grassy rear slope use increasing rectangular landings.
  if(!m.near)return;
  for(let i=0;i<22;i++){
    const x=2*i-21;
    m.tread(x,-1.694,2,3.53,grade(x)+h+.016);
    for(let j=0;j<10;j++){
      const z=-3.46-(j+.5)*.54;
      m.tread(x,z,2,.54,grade(x)+h-(j+.61)*.157+.039);
    }
    const d=.392+.078*noise(i,.45),t=grade(x)+h;
    panel(m,[[x-.954,t-.042,d],[x+.95,t+.081,d],[x+.95,t+.118,-.196],[x-.954,t-.026,-.196]],
      fracture,tint(0xaba091,.87+.175*noise(x,i)));
    panel(m,[[x-.954,t-.227,d],[x+.95,t-.079,d],[x+.95,t+.081,d],[x-.954,t-.042,d]],
      fracture,tint(0x958974,.95+.24*noise(i,x)));
  }
  for(let i=0;i<72;i++){
    const x=43*noise(i,71)-21.5,z=.307+.21*noise(i,x);
    const y=grade(x)+.012;
    shale(m,x,y,z,.11+.116*noise(x,i),.105,.073+.149*noise(z,i),slate[i%8]);
    if(i%2)tuft(m,x,y,z+.062,.162+.132*noise(i,x),sedge);
  }
  // Weeds in the joints, angular fragments and irregular remnants at the ends.
  for(let i=0;i<37;i++){
    const x=43*noise(i,72)-21.5,y=grade(x)+.22+1.19*noise(i,x);
    for(let j=0;j<3;j++){
      const u=x+sin(2.45*j)*.136;
      triangle(m,[[x-.054,y,.163+.03*j],[x+.063,y+.023,.229],[u,y+.12+.11*noise(x,j),.372-.051*j]],
        twig,tint(moss,.96+.416*noise(x,j)));
    }
  }
  for(const s of signs)for(let j=0;j<18;j++){
    const x=(21.66+1.881*noise(s+2,j))*s,z=1.5-7*noise(73,j*s);
    shale(m,x,grade(x),z,.28,.25,.19+.53*noise(j,s),slate[j%8]);
  }
}
export function yonanWall(m){
  earthWall(m);
  notice(m,-1.12,yonanBase(-1.12),1.62,1,1.573,1.06);
  marker(m,2.86,yonanBase(2.86),1.52,1);
  // Paired signs sit under a row of trees on the outer verge.
  for(const [x,z,h,w,l] of [[-21.32,2.414,8.54,3.18,-.86],[-13.91,2.07,10.56,3.85,-.66],
    [-7.96,2.305,9.66,3.926,.293],[1.122,1.12,11.16,4.43,-.34],[8.81,2.316,10.76,3.83,.638],
    [15.664,2.41,10.82,3.53,.33],[20.89,1.45,8.84,3.4,-.91]])
    tree(m,x,yonanBase(x),z,h,w,false,l,0xa2ae4e);
  if(!m.near)return;
  // Each tree drops its own irregular scatter of leaves on the verge.
  for(let i=0;i<268;i++){
    const x=42*noise(i,72)-21,z=.41+4.01*noise(25,i);
    if(i%4===0)tuft(m,x,yonanBase(x),z,.118+.16*noise(x,z),grass);
  }
  m.foliage(()=>{
    for(let j=0;j<811;j++){
      const x=42.71*noise(j,11)-21.2,z=.34+(4.31+1.36*sin(x*.62))*noise(35,j);
      const a=noise(j,z)*TAU,r=.049+noise(j,x)**2*.11,y=yonanBase(x)+.071+.054*noise(x,z);
      const q=seq(4,k=>{
        const p=polar(x,y,z,r*(k%2?.65:1),a+k*PI*.5);
        p[1]+=yonanBase(p[0]-x)+(k%2?.015:0);
        return p;
      });
      panel(m,q,fall,[0xe9b94d,0xa3a667,0xf6e595,0xb4812c,0xf3ce62][j%5]);
    }
  });
  for(let i=0;i<19;i++){
    const x=-20.71+i*2.29+.524*noise(i,137);
    tuft(m,x,yonanBase(x)+1.605,-.201-.307*noise(i,x),.145+.136*noise(x,i),moss);
    tuft(m,x,yonanBase(x)+1.619,-3.167+.49*noise(x,i),.217,sedge);
  }
}
// Suyang. The rising passage slips behind the projecting right return.
// A flat landing is independent of the stone face supporting it.
const hill=z=>-.25*z;
function landing(m,a,b,back,edge,y,patch=flags){
  const w=b-a,d=edge-back;
  m.tread((a+b)/2,(edge+back)/2,w,d,y);
  const n=Math.ceil(w/4.4),k=Math.ceil(d/3.12);
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    panel(m,floor(a+w*(i+.5)/n,back+d*(j+.5)/k,w/n,d/k,y),
      m.near||d<1?dust:patch,d<1?0xb6a68d:m.near?0x948068:0xd2c7b4);
  }
  if(m.near&&d>1)flagstones(m,a,b,back,edge,y);
}
// Loose flags in staggered strips. The adjoining rows follow the same
// meandering joint so gaps show compacted soil rather than an open seam.
function flagstones(m,a,b,back,edge,y){
  const rows=Math.ceil((edge-back)/.759),r=seed(a,back);
  const seam=(x,j)=>back+(edge-back)*j/rows+(j===0||j===rows?0:
    .071*sin(.9*x+j*4.18)+.062*sin(3.27*x-j*.983));
  for(let j=0;j<rows;j++){
    for(let l=a;l<b-.01;){
      let u=l+.571+.758*r()+.165*r();
      if(u>b-.429)u=b;
      const c=tint(schist[Math.floor(r()*8)],.872+.257*r());
      const h=y+.046+.03*r();
      const t=.056+.18*r(),q=.038+.207*r();
      const hull=[[t,.024],[.877+.102*r(),.028+.088*r()],[.992,.42+.318*r()],
        [1-q,.973],[.041+.105*r(),.89+.082*r()],[.012,.448+.307*r()]];
      const slab=hull.map(([f,v])=>{
        const x=l+(u-l)*f;
        return [x,h+.044*(r()-.49),seam(x,j)*(1-v)+seam(x,j+1)*v];
      });
      const st=hull.map(([f,v])=>uv(fracture,f,v));
      for(let k=1;k<5;k++)m.tri(slab[0],slab[k],slab[k+1],c,TEX.station,[st[0],st[k],st[k+1]]);
      band(m,slab.map(([x,,z])=>[x,y-.014,z]),slab,tint(c,.718));
      if(r()>.896)tuft(m,u-.016,y,slab[2][2],.106,moss);
      l=u;
    }
  }
}
// A slab has its own leading edge, joint, and slightly tilted exposed side.
function paving(m,a,b,u,v,y,c){
  const j=noise(a,v)*.146,k=noise(b,u)*.124,t=y+.043+.054*noise(u,a);
  const p=[[a+.036+j*.52,t,v-j],[b-.049,t+.03-k*.38,v-.017-k],[b-.014,t-.017,v-.219],
    [b-.069,t-.025,u+.017+k],[a+.143,t,u+.049],[a+.018,t-.028,u+.232]];
  const q=p.map(([x,,z])=>[x,y-.177,z-.018]);
  const coords=p.map(([x,,z])=>uv(fracture,(x-a)/(b-a),(v-z)/(v-u)));
  for(let i=1;i<5;i++)m.tri(p[0],p[i],p[i+1],c,TEX.station,[coords[0],coords[i],coords[i+1]]);
  band(m,q,p,tint(c,.87),fracture);
}
function stairX(z){
  return -1.854+max(0,min(4.57,(1.314-z)*.511));
}
function slopeSteps(m){
  for(let i=0;i<32;i++){
    const v=11.4-.6*i,u=v-.6,y=hill(u)+.046,x=stairX(v-.3);
    const w=3.497+.189*sin(i*.57);
    m.tread(x,v-.3,w,.6,y);
    panel(m,floor(x,v-.3,w,.6,y),m.near?dust:flags,m.near?0xa99f8f:limestone);
    panel(m,front(x,v,w,y-.21,y),fracture,m.near?0x7c715e:0xb8afa3);
    if(!m.near)continue;
    const rand=seed(i,92);
    for(let a=x-w/2;a<x+w/2-.1;){
      let b=a+.585+.711*rand();
      if(b>x+w/2-.409)b=x+w/2;
      paving(m,a,b,u-.011,v+.136,y,schist[(i+Math.floor(rand()*8))%8]);
      a=b;
    }
    for(const s of signs){
      const a=x+s*(w*.5+.07);
      if(v<1.49&&v>-.78&&s>0)continue;
      if(v<1.88&&s<0)continue;
      const t=y+.138+rand()*.223+(i<15?.158:0);
      const b=.28+.148*rand();
      const lo=floor(a,v-.271,b+.075,.667,y-.36),hi=floor(a+s*.134,v-.239,b,.524,t);
      hi[0][1]-=.093;hi[2][1]+=.073;hi[1][1]-=.154*rand();
      hi[1][0]+=.079;hi[3][2]-=.092;
      if(i<15)m.rect(a,v-.3,b,.6,t);
      const c=schist[Math.floor(rand()*8)];
      band(m,lo,hi,c,fracture);panel(m,hi,fracture,c);
      if(i%3)tuft(m,a+s*.299,hill(v),v-.19,.201,i%2?grass:sedge);
      if(i<15){
        for(let k=0;k<3;k++){
          const p=a+s*(.313+.391*k),q=v-.44+rand()*.373;
          shale(m,p,hill(q),q,.443,.371,.164+.1*rand()+.181*(2-k),schist[Math.floor(rand()*8)]);
          if(k===2)tuft(m,p,hill(q),q,.313+.19*rand(),k%2?grass:sedge);
        }
      }
    }
  }
}
function endWall(m,x,u,v,y,t,sign,detail){
  m.frame(x,(u+v)/2,-PI/2*sign,()=>masonry(m,(u-v)/2,(v-u)/2,0,y,t,0,false,detail));
}
function backWall(m,a,b,z,y,t,detail=false){
  m.frame((a+b)/2,z,PI,()=>masonry(m,(a-b)/2,(b-a)/2,0,y,t,0,false,detail));
}
function crest(m,a,b,z,t){
  if(!m.near)return;
  const rand=seed(a,z);
  for(let u=a;u<b-.01;){
    let v=u+.791+.682*rand();
    if(v>b-.46)v=b;
    const e=z+.257+.071*rand(),h=t+.047+.059*rand();
    const p=[[u+.029,h,e],[v-.018,h+.022,e+.026],[v-.03,h-.038,z-.492],[u+.053,h-.006,z-.445]];
    const c=schist[Math.floor(rand()*8)];
    const q=p.map(([x,,z])=>[x,h-.269,z-.024]);
    panel(m,p,fracture,c);
    panel(m,q,fracture,tint(c,.548));
    band(m,q,p,tint(c,.77));
    u=v;
  }
  // Upright slate edging leans in towards the path in the field photographs.
  for(let x=a;x<b-.05;){
    const w=min(.121+rand()*.225,b-x);
    if(w<.075)break;
    const r=x+w*.5,h=t+.191+.142*rand();
    if(rand()>.105){
      const q=floor(r,z-.114,w,.344,t-.078);
      const p=floor(r-.06,z-.172,w*.83,.242,h);
      p[0][1]-=.024;p[1][2]-=.04;p[3][1]+=.061;
      const c=schist[Math.floor(rand()*8)];
      panel(m,p,fracture,c);
      band(m,q,p,tint(c,.944),fracture);
    }
    x+=w;
  }
}
// The inner ground rises to the ridge. Worn low steps on its shoulder
// follow the short slope behind the masonry instead of filling the pass.
function shoulder(m,a,b,back,top,end,count){
  const rise=(top-hill(end))/(count+1),depth=(back-end)/count;
  let previous=top;
  for(let i=0;i<count;i++){
    const v=back-i*depth,u=v-depth,h=top-rise*(i+1);
    landing(m,a,b,u,v,h,i%3===1?dust:flags);
    backWall(m,a,b,v,h-.024,previous);
    for(const s of signs){
      const x=s>0?b:a;
      endWall(m,x,u,v,hill(v)-.262,h,s,false);
      if(m.near&&i%2===0){
        shale(m,x+s*.19,hill(u),u,.437,.395,.15+noise(a,i)*.415,0xaaa497);
        tuft(m,x-s*.25,h,u+.19,.27,sedge);
      }
    }
    previous=h;
  }
  backWall(m,a,b,end,hill(end)-.18,previous);
}
function suyangRamparts(m){
  const l=-3.948,r=.232,H=4.432,T=3.328;
  // Left wing. Keep the inside a little lower than the outer ledge.
  landing(m,-24.72,l,-3.58,1.18,H);
  masonry(m,-24.72,l,1.18,-.679,H-.098);
  endWall(m,l,-3.58,1.18,-.611,H,1,true);
  crest(m,-24.72,l,1.18,H);
  shoulder(m,-22.46,-5.238,-3.58,H,-10.67,11);
  backWall(m,-24.72,-22.46,-3.58,.51,H);
  backWall(m,-5.238,l,-3.58,.51,H);
  // Low megalithic return at the broken gateway.
  masonry(m,r,6.52,3.58,-1.18,T-.11);
  crest(m,r,6.52,3.58,T);
  for(const [x,u,v]of [[r,1.316,3.58],[2.23,-1.58,1.316],[4.58,-4.19,-1.58]]){
    landing(m,x,6.52,u,v,T);
    endWall(m,x,u,v,hill(v)-.31,T,-1,true);
    backWall(m,x,x===r?2.23:x===2.23?4.58:6.52,u,hill(u)-.31,T,true);
  }
  endWall(m,6.52,.486,3.58,-1.116,T,1,true);
  // A wide path above the second wing is accessible from the back slope.
  masonry(m,6.52,25.48,.486,-.43,T-.126);
  landing(m,6.52,25.48,-4.19,.486,T);
  crest(m,6.52,25.48,.486,T);
  shoulder(m,7.36,23.455,-4.19,T,-8.661,7);
  backWall(m,6.52,7.36,-4.19,.88,T);
  backWall(m,23.455,25.48,-4.19,.88,T);
  // Short eroded ends fade into the flanking hillside.
  for(const [a,s,edge,back,t]of [[-24.72,-1,1.18,-3.58,H],[25.48,1,.486,-4.19,T]]){
    let prev=t;
    for(let i=0;i<7;i++){
      const x=a+(i+.5)*1.18*s,u=back+.16*i,v=edge-.15*i;
      const h=t-(t-.75)*(i+1)/7;
      const l=x-.59,r=x+.59;
      panel(m,floor(x,(u+v)/2,1.18,v-u,h),flags,0xdad1bd);
      masonry(m,l,r,v,hill(v)-.32,h,0,false,i<2);
      backWall(m,l,r,u,hill(u)-.31,h);
      const seam=x-.59*s;
      endWall(m,seam,u,v,h-.11,prev,s,false);
      if(i){
        endWall(m,seam,u-.16,u,hill(u)-.312,prev,s,false);
        endWall(m,seam,v,v+.15,hill(v)-.427,prev,s,false);
      }
      m.rect(x,(u+v)/2,1.18,v-u,h);
      if(m.near){
        for(let k=0;k<3;k++)shale(m,x+.59*(noise(x,k)-.5),h,v-.52-k*.71,.424,.502,.19+.31*noise(i,k),limestone);
      }
      prev=h;
    }
    endWall(m,a+8.26*s,back+.96,edge-.9,-.12,prev,s,false);
  }
  if(!m.near)return;
  for(const [a,b,z,t]of [[-24.3,l-.12,-3.311,H],[6.93,25.47,-3.964,T]]){
    for(let x=a;x<b-.468;x+=.596){
      if(z<-3.6&&x>7.35&&x<23.56||z>-3.6&&x>-22.46&&x<-5.13)continue;
      const q=noise(x,z);
      m.box(x+.281,z,.516,.336,t-.03,t+.169+q*.173,0xafa58d);
    }
  }
}
export function suyangWall(m){
  slopeSteps(m);
  suyangRamparts(m);
  marker(m,.888,hill(10.51),10.51,0);
  notice(m,2.277,hill(10.37),10.37,0,1.528,1.186);
  for(const [x,z,h,r,d,l]of [
    [.794,4.914,8.73,2.353,0,-.272],[3.74,5.76,10.36,2.41,0,.64],
    [-13.64,3.507,8.182,3.425,1,1.46],[-21.02,5.194,10.42,4.84,1,.894],
    [-27.27,-9.22,11.401,3.617,1,-1.342],[12.72,3.142,7.76,3.27,1,-1.138],
    [22.31,4.171,9.147,4.143,1,-.974],[27.76,-9.88,10.51,3.46,1,1.88],
    [-18.46,-15.24,10.94,3.9,1,-1.594],[-7.26,-15.99,8.444,3.548,1,-1.276],
    [9.48,-15.92,7.781,3.33,1,1.49],[20.64,-13.94,10.369,4.152,1,-1.22],
    [-30.8,3.76,11.8,4.47,1,1.86],[30.639,3.24,10.91,3.872,1,-1.29]
  ])tree(m,x,hill(z),z,h,r,!!d,l,0x909452);
  for(const [x,z,h] of [[-5.56,3.49,2.65],[-6.58,5.87,2.42],[-8.5,4.3,2.89],[-14.76,5.73,1.32],
    [-18.41,5.52,2.08],[-25.87,4.1,1.71],[4.59,6.53,1.37],
    [-5.74,8.18,1.829],[-4.972,6.321,1.127],[1.936,7.062,1.533],[2.98,8.135,1.62],
    [-5.573,10.171,1.193],[2.442,5.67,1.013],[6.63,7.44,1.81],[9.69,2.55,2.389],
    [15.41,4.4,1.52],[17.18,4.83,2.17],[25.54,3.68,1.92],[29.34,3.76,1.85],
    [-28.42,1.714,2.34],[-23.55,-6.43,2.71],[24.91,-6.54,2.415],[27.78,-4.54,1.763],
    [-14.72,-17.8,2.4],[-1.28,-19.06,3.49],[8.036,-18.61,2.68],[17.75,-16.81,3.484]])
    bush(m,x,hill(z),z,h,0x909743);
  if(!m.near)return;
  for(let i=0;i<168;i++){
    const x=noise(61,i)*60-30,z=2.14+noise(64,i)*8.73;
    if(x>-4.34&&x<3.71)continue;
    const y=hill(z);
    if(i%3)tuft(m,x,y,z,.27+.223*noise(73,i),i%2?grass:sedge);
    else shale(m,x,y,z,.26+.19*noise(72,i),.37,.261,0xb8af98);
  }
}
// Chonghae, western enclosure. Its eastern edge is an existing road.
// The two lengths shorten towards a roughly five metre break in the west.
// Both the rounded slopes and their collision surfaces come from this profile.
const bankWidth=4.98,bankHeight=2.1,crestWidth=.642,west=-168,corner=170,gate=7.79;
function embankment(m,s,east){
  const n=m.near?28:9,k=m.near?49:14;
  const stations=r=>[
    [west-r,s*(gate-r)],
    ...seq(n-1,i=>[west-r,s*(gate+6+(corner-gate-12)*i/(n-2))]),
    [west-r,s*(corner+r)],
    ...seq(k-1,i=>[west+6+(east-west-12)*i/(k-2),s*(corner+r)]),
    [east+r,s*(corner+r)]
  ];
  const point=(p,y,i,side)=>{
    const u=noise(i,s),w=noise(s,i+21);
    return [p[0]+side*.12*(w-.5),y+.074*(u-.46),p[1]+.17*(w-.5)];
  };
  let previous;
  for(const t of m.near?[0,.298,.72,1]:[0,1]){
    const r=bankWidth+(crestWidth-bankWidth)*t;
    const outer=stations(r),inner=stations(-r);
    inner[0][1]=outer[0][1];
    inner.at(-1)[0]=outer.at(-1)[0];
    const h=t===0?-.105:t*bankHeight;
    const p=outer.map((v,i)=>point(v,h,i,1));
    const q=inner.map((v,i)=>point(v,h,i+27,-1));
    if(previous){
      const [a,b]=previous;
      for(let i=0;i<p.length-1;i++){
        const c=tint(0xabba6b,.966+.112*noise(i,s*.52));
        panel(m,[a[i],a[i+1],p[i+1],p[i]],straw,c);
        panel(m,[b[i+1],b[i],q[i],q[i+1]],straw,tint(c,.957));
      }
      for(const j of [0,p.length-1])panel(m,[a[j],b[j],q[j],p[j]],straw,0xb4ad69);
    }
    if(t===1){
      for(let i=0;i<p.length-1;i++)panel(m,[p[i],p[i+1],q[i+1],q[i]],straw,0xb1ae71);
    }
    previous=[p,q];
  }
  // Nested strips keep the rampart walkable across its width and both corners.
  // A horizontal slice has the same L shape as the exposed banks.
  if(!m.near)return;
  for(let i=0;i<14;i++){
    const r=bankWidth+(crestWidth-bankWidth)*(i+.5)/14,h=bankHeight*(i+1)/14;
    m.tread(west,s*(gate+corner)/2,2*r,corner-gate+2*r,h);
    m.tread((west+east)/2,s*corner,east-west+2*r,2*r,h);
  }
  const r=seed(east,s);
  for(let i=0;i<218;i++){
    const onWest=i<102,u=r(),t=r(),side=r()<.5?-1:1;
    const d=side*(bankWidth+(crestWidth-bankWidth)*t);
    const x=onWest?west+d:west+6+u*(east-west-12);
    const z=onWest?s*(gate+5+u*(corner-gate-10)):s*corner+d;
    const y=t*bankHeight;
    tuft(m,x,y,z,.094+.071*r(),i%3?grass:sedge);
    if(i%5===0)tuft(m,x+.1,y,z+.13,.129,moss);
  }
  // The worn ends of the gate slope down to the field at both corners.
  for(let i=0;i<63;i++){
    const t=r(),d=bankWidth+(crestWidth-bankWidth)*t;
    const x=west+d*(r()*2-1),z=s*(gate-d);
    if(abs(x-west)>1.14)tuft(m,x,t*bankHeight,z,.111+.072*r(),i%3?grass:sedge);
  }
  for(let i=0;i<18;i++){
    const a=gate+3.43+156*r(),w=.543+.79*r();
    const q=(v,u)=>[west+u,bankHeight+.038+s*.011,s*v];
    panel(m,[q(a,-.38),q(a,.292),q(a+w,.16),q(a+w,-.19)],dust,0xb7b975);
  }
  // Thin eroded bands near the gate expose the compacted soil.
  for(let i=0;i<18;i++){
    const a=12.91+32*r(),b=a+.82+2.94*r(),t=.08+.49*r(),side=i%2?1:-1;
    const edge=(v,k)=>[west+side*(bankWidth+.039+(crestWidth-bankWidth)*k),k*bankHeight+.057,s*v];
    panel(m,[edge(a,t+.041),edge(b,t),edge(b-.34,t+.112),edge(a+.27,t+.181)],dust,0xc7af77);
  }
}
// Modest traces of the projecting south bastion and the southwest tower
// platform. No timber structure or reconstructed gateway is placed above them.
function earthBase(m,x,z,w,d,h){
  const point=(inset,y)=>floor(x,z,w-2*inset,d-2*inset,y);
  const a=point(0,-.12),b=point(h*1.7,h+.016);
  for(let j=0;j<4;j++){
    const k=(j+1)%4;
    panel(m,[a[j],a[k],b[k],b[j]],straw,0xa5af63);
  }
  panel(m,b,dust,0xb7b375);
  const n=Math.ceil(h/.149);
  for(let i=1;i<=n;i++){
    const shrink=3.4*h*(i-.5)/n;
    m.tread(x,z,w-shrink,d-shrink,h*i/n);
  }
  if(!m.near)return;
  const r=seed(x,z);
  for(let i=0;i<57;i++){
    const y=h*r(),u=(w/2-1.7*y),v=(d/2-1.7*y);
    const p=x+(i%2?u*(r()<.5?1:-1):u*(r()*2-1));
    const q=z+(i%2?v*(r()*2-1):v*(r()<.5?1:-1));
    tuft(m,p,y,q,.102+.062*r(),i%3?grass:sedge);
  }
}
function fieldDrain(m,x1,x2,z,width){
  const n=Math.ceil((x2-x1)/4);
  for(let i=0;i<n;i++){
    const a=x1+(x2-x1)*i/n,b=x1+(x2-x1)*(i+1)/n;
    const p=(x,s)=>[x,.05,z+s*width*.5+.157*sin(.31*x+s)];
    panel(m,[p(a,1),p(b,1),p(b,-1),p(a,-1)],dust,0xd2bb86);
  }
}
export function cheonghaeWall(m){
  embankment(m,-1,157);
  embankment(m,1,150.1);
  earthBase(m,-166.47,169.13,14.94,14.39,2.535);
  earthBase(m,-122.18,174.047,11.61,14.44,1.846);
  fieldDrain(m,-201,-137,0,2.414);
  fieldDrain(m,128,151,-126,1.656);
  notice(m,139.42,0,-132,2,1.75,1.337);
  for(const [x,z,h,w]of [[144.7,-135.74,7.888,3.27],[132.24,-138.72,7.72,2.88],
    [-157.24,154.57,6.7,2.33],[-180.42,-15.69,6.72,2.84],
    [-179.37,26.59,5.34,2.21],[-176.99,17.76,5.14,2.13],[-154.296,-10.932,5.362,2.26]])
    tree(m,x,0,z,h,w,false,.57,0x9db44f);
  if(!m.near)return;
  for(const s of signs){
    for(let i=0;i<5;i++){
      const x=-179.73+(i%2?1:-1),z=s*(19+26.5*i);
      bush(m,x,0,z,1.022+.421*noise(i,s),0x91a249);
    }
    for(let i=0;i<87;i++){
      const x=-166.2+24*(noise(i,s)-.5),z=s*(1.221+noise(i,s+4)*1.648);
      if(abs(z)<2.7)tuft(m,x,0,z,.083+.114*noise(i,x),i%3?grass:sedge);
    }
    for(let i=0;i<23;i++){
      const x=-166.8+16*(noise(i,s)-.5),z=s*(1.6+noise(i,s+4)*1.07);
      if(abs(z)<2.53)shale(m,x,0,z,.13+.076*noise(i,x),.163,.103,0xb2a08a);
    }
    for(let i=0;i<64;i++){
      const x=west+28.2*(noise(s,i)-.5),z=s*(7.12+45*noise(i,33));
      if(abs(x-west)>5)tuft(m,x,0,z,.276,moss);
    }
  }
  // Short irregular patches on the existing farmland. Leave the channel
  // and the road east of the field in their mapped positions.
  for(let i=0;i<33;i++){
    const x=-159.62+noise(i,72)*3.28,z=18.91+i*3.399;
    for(const s of signs){
      const a=x+1.63*noise(s,i),b=-152.74+1.45*noise(s+35,i);
      panel(m,[[a,.059,z*s+.644],[b,.051,z*s+.395],[b+.418,.046,z*s-.497],[a-.37,.062,z*s-.738]],
        straw,s>0?0xcbac61:0x8ba454);
    }
  }
  for(let i=0;i<11;i++){
    tuft(m,135.52+noise(i,95)*8,0,-133.21+noise(24,i)*2.2,.276,sedge);
  }
}
