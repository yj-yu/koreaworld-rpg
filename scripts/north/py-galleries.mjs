// Original theatre exteriors. Local +Z faces the court on the OSM ways
// w31962713, w371157599 and w253893727. Returns and heights are estimated
// from the projections of public photographs onto the mapped footprints.
import { PI, TAU, TEX, abs, sin, cos, min, max, hypot, add, diff, mix, scale, tint } from './model-kit.mjs';

const sides=[-1,1], white=0xffffff, ivory=0xfaf6e9, stone=0xe7e1d4, ash=0xb7b4ac;
const granite=0xd1cdc4, zinc=0xd5dcdf, silver=0xebedec, lead=0x777f83, charcoal=0x363d40;
const gold=0xd7af70, brass=0x936b40, grass=0x788a46, hedge=0x516537;
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const bays=(w,n)=>seq(n,i=>w*((i+.5)/n-.5));
const at=([x,z],y)=>[x,y,z];
const radial=(r,a)=>[r*sin(a),r*cos(a)];
const up=([x,y,z],d)=>[x,y+d,z];
function patch(x,y,w,h) {
  const u=q=>(q-2.304)/251.392,v=q=>1-u(q);
  return [[u(x),v(y+h)],[u(x+w),v(y+h)],[u(x+w),v(y)],[u(x),v(y)]];
}
const aqua=patch(3,3,90,71),glassDoors=patch(97,3,86,70),oak=patch(187,3,66,71);
const prism=patch(3,78,130,77),lobby=patch(137,78,54,77),sash=patch(195,78,58,77);
const flautist=patch(3,159,105,48),clef=patch(112,159,38,48),rosette=patch(155,160,43,46);
const rolled=patch(202,159,51,48),posters=[patch(3,211,42,42),patch(48,211,43,42)];
const tile=patch(96,211,49,42),blockGlass=patch(206,211,14,42);
const wash=patch(224,212,5,16),warm=patch(232,212,6,16),frost=patch(224,212,5,7);
const lamp=patch(241,213,5,15),cool=patch(248,213,5,15),led=patch(225,232,27,21);
function face(m,x,z,w,y,h,uv,c=white){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,uv?TEX.tower:0,uv??undefined);
}
function run(m,a,b,fn){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  m.frame((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(dz,dx),()=>fn(hypot(dx,dz)));
}
function block(m,x,z,w,d,y,t,c=stone,tex=TEX.panel,bay=2.6,row=1.35){
  m.box(x,z,w,d,y,t,c,m.near?tex:0,bay,row);
}
function row(m,x,z,w,y,t,n,uv,c=white){
  for(const u of bays(w,n))face(m,x+u,z,w/n,y,t-y,uv,c);
}
function paving(m,x,z,w,d,y,c=granite,pitch=1.52){
  m.wall([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],
    c,m.near?TEX.paving:0,w/pitch,d/(pitch*.75));
}
function terrace(m,x,z,w,d,t,y=-.44,c=granite){
  const corners=[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]];
  for(let i=0;i<4;i++){
    const a=corners[i],b=corners[(i+1)%4];
    m.wall(at(a,y),at(b,y),at(a,t),at(b,t),c,m.near?TEX.stone:0,(i%2?d:w)/1.58,(t-y)/.63);
  }
  paving(m,x,z,w,d,t,c);
  m.tread(x,z,w,d,t);
}
function steps(m,x,z,w,d,y,base,n){
  const a=x-w/2,b=x+w/2,dy=(y-base)/n,dz=d/n;
  if(m.near)for(let i=0;i<n;i++){
    const h=y-i*dy,v=z+dz*i;
    m.face([a,h,v],[b,h,v],[b,h,v+dz],[a,h,v+dz],i%2?granite:stone);
    m.wall([a,h-dy,v+dz],[b,h-dy,v+dz],[a,h,v+dz],[b,h,v+dz],ash,TEX.stone,w/1.88,1);
    m.tread(x,v+.5*dz,w,dz,h);
  }
  else m.face([a,y,z],[b,y,z],[b,base,z+d],[a,base,z+d],granite);
  for(const u of [a,b]){
    m.face([u,y,z],[u,base,z+d],[u,base-.37,z+d],[u,base-.37,z],ash);
    if(m.near)m.beam([u,y+.08,z],[u,base+.08,z+d],.19,stone);
  }
}
function lights(m,x,z,w,y,n,uv=lamp,r=.31){
  if(!m.near)return;
  for(const u of bays(w,n)){
    const a=x+u-r,b=x+u+r;
    m.face([a,y,z-r],[b,y,z-r],[b,y,z+r],[a,y,z+r],white,TEX.tower,uv);
  }
}
function entrance(m,x,z,w,y,h,n=1){
  row(m,x,z,w,y,y+h,n,glassDoors);
  if(!m.near)return;
  for(let i=0;i<=n;i++)m.box(x+w*(i/n-.5),z+.06,.13,.18,y,y+h,zinc);
  m.box(x,z+.06,w+.21,.21,y+h-.08,y+h+.09,silver);
  m.box(x,z+.07,w,.15,y+h*.756,y+h*.785,zinc);
  for(const u of bays(w,n*2))for(const s of sides){
    const p=x+u+s*.126;
    m.beam([p,y+.87,z+.13],[p,y+1.32,z+.13],.052,gold);
    for(const t of [.9,1.28])m.beam([p,y+t,z],[p,y+t,z+.14],.043,brass);
  }
}
function showbill(m,x,z,y,w,h,i){
  m.box(x,z,w+.11,.12,y-.07,y+h+.05,charcoal);
  face(m,x,z+.096,w,y,h,posters[i%2]);
}
function crown(m,x,z,r,h,y,c){
  m.ring(x,z,r*.58,r*.56,y,r,r*.87,y+h*.48,tint(c,.86),8,null);
  m.ring(x,z,r,r*.87,y+h*.48,r*.44,r*.43,y+h,c,8);
}
// Keep the courtyard tree line and clipped lawns through the LOD change.
// Four sloping faces above and below each crown suffice at street distance.
function distantTree(m,x,z,h,y,c,evergreen=false){
  const v=y+h*(evergreen?.42:.63),r=h*(evergreen?.322:.433);
  const t=y+h*(evergreen?.082:.31),k=evergreen?.94:.83;
  const p=[[x-r,v,z],[x,v,z+r*k],[x+r,v,z],[x,v,z-r*k]];
  for(let i=0;i<4;i++){
    m.tri(p[i],p[(i+1)%4],[x,y+h,z],c);
    m.tri(p[i],p[(i+1)%4],[x,t,z],tint(c,.75));
  }
  if(!evergreen){
    m.tri([x-.21,y-.17,z],[x+.21,y-.17,z],[x,v,z],0x644d3f);
    m.tri([x,y-.17,z-.21],[x,y-.17,z+.21],[x,v,z],0x644d3f);
  }
}
function tree(m,x,z,h,y=0,c=0x50683d){
  if(!m.near)return distantTree(m,x,z,h,y,c);
  m.ring(x,z,h*.031,h*.03,y-.25,h*.017,h*.017,y+h*.66,0x634a39,6,null);
  m.rect(x,z,h*.058,h*.058,y+h*.65);
  crown(m,x,z,h*.255,h*.57,y+h*.43,c);
  for(const s of sides){
    const t=y+h*(s<0?.42:.53);
    m.beam([x,y+h*.29,z],[x+h*.18*s,t+.36,z-h*.05*s],h*.031,0x634a39);
    crown(m,x+h*.17*s,z-h*.04*s,h*.21,h*.37,t-.12,tint(c,1+s*.08));
  }
}
function lawn(m,x,z,w,d,y=0){
  if(!m.near)return paving(m,x,z,w,d,y+.18,grass);
  m.box(x,z,w,d,y-.18,y+.13,granite);
  m.box(x,z,w-.4,d-.4,y+.124,y+.18,grass);
}
function topiary(m,x,z,w,d,y=0){
  m.box(x,z,w,d,y-.17,y+.89,0x455834);
  if(m.near){
    m.box(x,z,w-.35,d-.32,y+.87,y+1.11,hedge);
    m.rect(x,z,w,d,y+1.1);
  }
}
function urn(m,x,z,r,y=0){
  if(!m.near)return;
  m.disc(x,z,.61*r,y-.04,y+.25*r,ash,10);
  m.ring(x,z,.48*r,.48*r,y+.22*r,r,r,y+.73*r,stone,12,null);
  m.disc(x,z,1.02*r,y+.71*r,y+.84*r,ivory,12);
  crown(m,x,z,r*.91,r*.53,y+.81*r,hedge);
  for(let i=0;i<7;i++){
    const [u,v]=radial(.7*r,i*TAU/7);
    m.disc(x+u,z+v,.14*r,y+1.1*r,y+1.24*r,i%2?0xb64136:0xe59651,5);
  }
  m.rect(x,z,r*1.66,r*1.66,y+1.23*r);
}
function globe(m,x,z,y,r){
  m.ring(x,z,.42*r,.42*r,y-r,r,r,y,ivory,7,null);
  m.ring(x,z,r,r,y,.36*r,.36*r,y+r,white,7);
  for(const a of [0,PI/2,PI,PI*1.5])m.frame(x,z,a,()=>face(m,0,r,1.28*r,y-.54*r,1.08*r,lamp));
}

// The glass ribbon rises from the square side wings to the middle of the
// cylindrical foyer. Each of the precast blades has its own recessed reveal.
function eastDrum(m){
  const r=41.2,h=31.82,n=m.near?46:24;
  m.frame(-.32,16.1,0,()=>{
    const edge=a=>10.73+11.58*max(0,cos(a))**1.16;
    for(let i=0;i<n;i++){
      const a=(i/n-.5)*PI,b=((i+1)/n-.5)*PI;
      const p=radial(r,a),q=radial(r,b),u=edge(a),v=edge(b);
      const green=Math.round(43*sin(a)**2);
      const c=tint(((255-green)<<16)|0xff00|(255-green),.98+.02*sin(17*a));
      const L=at(p,u),R=at(q,v),A=at(p,h),B=at(q,h);
      m.face(at(p,7.21),at(q,7.21),R,L,c,TEX.tower,
        patch(3+15*(i%5),4,15*min(2,(n-i)),max(14,(u+v-14.42)*2.24)));
      m.face(L,R,B,A,0x455660);
      m.tri([0,h,0],B,A,0xb5bdc1);
      m.face(A,B,up(B,.29),up(A,.29),silver);
      const l=mix(L,R,.069),t=mix(R,L,.069),k=mix(A,B,.069),j=mix(B,A,.069);
      const off=radial(.41,(a+b)*.5);
      const project=([x,y,z])=>[x+off[0],y,z+off[1]];
      m.face(project(l),project(t),project(j),project(k),tint(silver,.965+.033*cos(31*a)),TEX.tower,frost);
      if(m.near){
        m.face(l,project(l),project(k),k,0x86919a);
        m.face(t,project(t),project(j),j,0x86919a);
        m.face(project(l),project(t),t,l,lead);
        m.face(project(k),project(j),j,k,zinc);
      }
    }
    m.box(0,-17.44,82.38,34.88,7.21,h,0x485462);
    m.box(0,-17.44,82.92,35.08,h-.03,h+.29,silver);
    for(const s of sides)m.frame(s*r,-17.41,-s*PI/2,()=>{
      row(m,0,.04,34.82,7.21,10.74,4,aqua,0xc1fbd0);
      for(const x of bays(34.82,m.near?12:7))
        m.box(x,.21,m.near?2.53:4.48,.47,10.73,h,silver);
    });
  });
  // The higher volume above the auditorium is largely hidden from the street.
  block(m,-1.45,7.21,42.2,47,31.66,32.6,zinc);
  m.box(-1.45,7.21,42.55,47.36,32.46,32.83,0xa1adb0);
  block(m,-.13,56.37,20.54,5.42,15.62,33.62,zinc);
  for(const s of sides){
    m.box(s*9.25-.13,59.08,2.07,.49,15.71,33.78,silver);
    if(m.near)m.box(s*6.37-.13,59.33,.52,.43,15.73,33.73,zinc);
  }
  const z=59.14;
  row(m,-.13,z,16.64,15.72,33.52,2,aqua);
  face(m,-.13,z+.054,3.21,23.77,5.27,clef);
  if(m.near){
    m.beam([.19,24.9,z+.15],[-.59,27.37,z+.15],.089,gold,6);
    m.beam([-.59,27.37,z+.15],[.13,28.59,z+.15],.105,gold,6);
  }
}
function eastWings(m){
  // Back of house. The U-shaped three-storey rehearsal block surrounds an
  // open court. Its two arms meet the short wings of the taller stage house.
  const wing=(x,z,w,d,h,c=stone,tex=TEX.office)=>{
    m.rect(x,z,w,d,h);
    block(m,x,z,w,d,-.61,h,c,tex,3.18,3.93);
    m.box(x,z,w+.28,d+.28,h-.15,h+.32,silver);
    if(m.near)m.box(x,z,w+.15,d+.15,-.17,.74,ash);
  };
  wing(-2.06,-100.49,125.55,13.26,11.46);
  wing(-59.44,-71.36,10.78,45.1,11.38);
  wing(55.96,-70.96,10.03,45.63,11.38);
  wing(-48.5,-53.49,11.16,5.16,8.34,zinc,TEX.panel);
  wing(45.67,-52.51,12.02,5.03,8.34,zinc,TEX.panel);
  for(const s of sides){
    const x=s<0?-34.83:31.18,z=s<0?-52.98:-51.62,w=s<0?16.03:17.03,d=s<0?20.01:19.57;
    wing(x,z,w,d,31.83,stone,TEX.panel);
    if(m.near){
      const windows=span=>{
        for(const u of bays(span,6))for(let j=0;j<5;j++){
          const y=12.79+j*3.89;
          face(m,u,.055,1.03,y,2.23,lobby);
          face(m,u,.095,1.28,y-.14,.15,null,ivory);
        }
      };
      m.frame(x+s*w/2,z,-s*PI/2,()=>windows(d));
      m.frame(x,z-d/2,PI,()=>windows(w));
    }
  }
  wing(-2.11,-57.33,49.62,6.48,15.72,zinc,TEX.panel);
  for(const s of sides){
    const x=s<0?-38.95:35.12,z=s<0?-31.02:-30.02,w=s<0?24.28:24.87;
    wing(x,z,w,24.08,34.15,silver,TEX.panel);
    m.frame(x+s*w/2,z+1.29,-s*PI/2,()=>{
      block(m,0,0,20.37,1.03,.04,35.43,ivory);
      m.rect(0,0,20.37,1.03,35.43);
      row(m,0,.57,16.8,4.43,35.31,2,aqua,0x9ec9ba);
      entrance(m,0,.6,6.5,.05,3.1);
      m.box(0,1.94,17.16,4.21,3.65,4.57,silver);
      lights(m,0,2.93,14.3,3.61,5);
      if(m.near)for(const u of sides){
        m.disc(7.45*u,3.16,.29,-.17,3.71,silver,8);
        m.rect(7.45*u,3.16,.59,.59,3.71);
        m.box(8.07*u,.62,.18,.32,4.46,35.43,silver);
        m.box(9.78*u,.58,.58,.45,.03,35.43,ivory);
      }
    });
  }
  block(m,-2.08,-35.61,49.59,37.85,-.54,46.13,zinc,TEX.panel,4.96,3.61);
  m.box(-2.08,-35.61,49.99,38.18,46.04,46.5,silver);
  m.rect(-2.08,-35.61,49.59,37.85,46.5);
  if(m.near){
    for(const s of sides){
      for(const x of bays(49.6,10))
        m.box(x-2.08,-35.61+s*18.98,.23,.36,s<0?15.91:32.46,46.38,lead);
      for(const z of bays(37.86,8))
        m.box(-2.08+s*24.83,z-35.61,.33,.22,34,46.38,lead);
      m.box(s<0?-47.15:44.74,s<0?-18.91:-17.94,4.85,.21,7.15,33.97,ivory);
    }
  }
}
function theatreArcade(m,s){
  // Side entrance on each return. The east projection is picked out by its
  // own footprint on w829242741.
  const x=s<0?-45.44:55.52,z=s<0?.2:-1.29;
  if(s>0){
    block(m,49.22,z,12.61,18.08,-.55,9.24,zinc);
    m.rect(49.22,z,12.61,18.08,9.24);
    m.box(49.2,z,13.03,18.53,9.15,9.59,silver);
  }
  m.frame(x,z,-s*PI/2,()=>{
    face(m,0,.08,16.57,.05,5.82,lobby);
    entrance(m,0,.17,8.64,.05,3.09,2);
    m.box(0,2.16,17.21,4.76,5.21,6.69,zinc);
    if(!m.near)return;
    m.box(0,2.16,17.38,4.95,6.58,6.86,silver);
    lights(m,0,3.04,14.7,5.17,6);
    for(const p of [-7.32,7.32]){
      m.disc(p,3.48,.43,-.19,5.23,silver,10);
      m.rect(p,3.48,.84,.84,5.23);
    }
  });
}
function eastEntry(m){
  terrace(m,0,60.36,62.48,14.04,1.56);
  steps(m,0,67.38,54.67,4.72,1.56,.04,10);
  block(m,0,56.29,56,6.41,1.18,8.41,charcoal,TEX.glass);
  m.rect(0,56.29,56,6.41,8.41);
  m.box(0,48.18,62.41,11.73,7.2,7.81,zinc);
  block(m,0,54,62.5,23.18,7.63,9.18,zinc);
  block(m,0,60.18,62.57,10.96,8.23,15.99,silver);
  face(m,0,65.72,61.28,8.65,6.48,frost,0x9ebbd0);
  face(m,0,65.77,14.43,9.42,4.97,flautist);
  // Relief on a blue ground. The brass ribbons stand proud of the painted
  // panel so the frontal motif still casts a thin shadow at an oblique angle.
  for(const s of sides){
    m.box(s*30.94,65.64,.74,.55,8.35,15.84,silver);
    m.box(s*17.91,65.83,17.76,.16,9.76,10.01,0xae9268);
    m.box(s*10.16,65.82,7.43,.14,10.61,10.87,brass);
  }
  m.box(0,65.69,62.64,.53,7.74,8.67,silver);
  m.box(0,65.69,62.64,.57,15.12,15.98,silver);
  if(m.near){
    for(let i=0;i<4;i++){
      const a=[-1+i*.52,12.13-i*.35,65.91],b=[2.23+i*.34,11.7-i*.36,65.96];
      const c=[6.48-i*.18,12.63-i*.43,65.95];
      m.beam(a,b,.125,gold,5);
      m.beam(b,c,.115,i%2?gold:brass,5);
    }
    m.beam([-6.75,13.01,65.99],[-2.17,12.52,65.99],.12,gold,6);
    for(const s of sides){
      for(let i=0;i<4;i++){
        const x=s*(14.23+i*3.95),y=11.36+((i+1)%3)*1.18;
        m.beam([x,y-.48,65.88],[x,y+.48,65.88],.11,gold);
        m.beam([x-.53,y+.19,65.88],[x+.52,y+.24,65.88],.09,brass);
      }
      for(const v of [60.91,63.91])lights(m,s*7.04,v,12.19,7.56,4,cool,.37);
    }
  }
  for(const s of sides){
    for(const u of [15.91,27.08]){
      const x=u*s;
      block(m,x,63.36,2.11,4.04,1.53,7.71,silver);
      m.rect(x,63.36,2.11,4.04,7.71);
      if(m.near)for(let i=1;i<=6;i++)
        m.box(x,63.36,2.18,4.1,1.52+i*.87,1.67+i*.87,0xa2a8ab);
    }
    block(m,s*21.5,60.88,9.32,2.86,1.52,7.81,charcoal,TEX.glass);
    m.rect(s*21.5,60.88,9.32,2.86,7.81);
    row(m,s*21.5,62.36,9.33,1.62,7.61,2,lobby);
    if(m.near){
      for(let j=0;j<6;j++)showbill(m,s*21.5+(j-2.5)*.97,62.46,3.08,.87,1.19,j);
      urn(m,s*29.35,66.18,1.13,1.56);
      block(m,s*29.29,69.69,3.83,4.62,-.55,1.61,stone,TEX.stone);
      m.rect(s*29.29,69.69,3.83,4.62,1.61);
    }
  }
  row(m,0,59.55,30.22,1.55,7.7,8,lobby);
  for(const x of [-6.62,0,6.62])entrance(m,x,59.65,5.01,1.56,3.13);
  m.box(0,61.73,30.53,5.34,6.37,6.95,zinc);
  lights(m,0,62.66,25,6.31,9,lamp,.25);
  if(m.near)for(const x of bays(29.04,12))
    m.box(x,59.6,.085,.09,4.71,6.4,zinc);
}
function eastCourt(m){
  if(m.near)paving(m,0,77.34,68.8,10.35,.043,0xc6bdac,2.36);
  for(const s of sides){
    const x=s<0?-64.52:53.42,cz=s<0?17.52:33.29;
    lawn(m,x,cz,s<0?20.14:12.87,s<0?60.38:37.44);
    for(let i=0;i<6;i++)tree(m,x+s*(i%2?1:-1.5),cz+(i-2.5)*(s<0?9.99:5.85),5.1+(i%3)*.53,.1);
    const mid=s<0?-17.27:17.91,v=s<0?119.16:120.28;
    lawn(m,mid,v,9.76,11.98);
    topiary(m,mid,v,7.06,7.21,.16);
    if(m.near)for(const j of sides)crown(m,mid+j*1.82,v,1.7,.74,1.17,0x718844);
    lawn(m,s*50.16,119.18,21.36,11.61);
    if(m.near){
      for(let i=0;i<4;i++)crown(m,s*(42.15+i*5.37),120.84,1.43,1.38,.16,0x50683d);
      paving(m,s*14.54,97.62,22.16,15.84,.044,0xc6beac,2.33);
      paving(m,s*14.54,119.29,22.16,13.86,.044,0xc6beac,2.33);
    }
    lawn(m,s*47.14,69.28,22.64,23.21);
    lawn(m,s*46.27,97.88,24.01,16.08);
    for(let i=0;i<4;i++){
      tree(m,s*(39.28+i*5.27),60.66+i%2*5.3,4.2+i*.21,.09);
      if(!m.near)continue;
      crown(m,s*(36.95+i*5.86),78.29,1.33,1.1,.13,hedge);
      const x=s*(32.73+i*1.36);
      m.disc(x,80.51,.23,-.2,.39,ash,7);
      m.beam([x,.28,80.51],[x,4.91,80.51],.093,white);
      const a=[x,4.78,80.51],b=[x,1.71,80.51];
      const c=[x+s*.6,4.64,80.23],d=[x+s*.61,1.59,80.23];
      m.face(a,b,d,c,0x366da1);
      m.face(c,d,[x+s*1.13,1.68,80.48],[x+s*1.14,4.74,80.48],0x4d9fcb);
      m.rect(x,80.51,.25,.25,4.91);
    }
    topiary(m,s*45.97,103.72,21.54,2.21,.14);
    for(const z of [94.41,100.06])topiary(m,s*35.72,z,2.04,5.11,.14);
    if(m.near)for(const z of [78.44,101.11]){
      const x=s*33.48;
      m.rect(x,z,.39,.39,11.62);
      m.disc(x,z,.39,-.16,.56,ash,8);
      m.ring(x,z,.17,.17,.46,.105,.105,8.81,lead,7,null);
      m.beam([x,8.78,z],[x+s*.58,10.53,z],.16,lead);
      m.beam([x+s*.58,10.53,z],[x+s*1.02,11.28,z],.157,lead);
      m.beam([x+s*.86,10.96,z],[x+s*1.62,11.82,z],.43,charcoal,6);
      m.box(x+s*1.09,z,.44,.3,11.01,11.17,ivory);
      lights(m,x+s*1.09,z,.47,10.99,1,cool,.18);
    }
  }
}
export function eastTheatre(m){
  block(m,-1.17,17.72,88.55,72.91,-.71,7.29,zinc);
  m.rect(-1.17,17.72,88.55,72.91,7.29);
  for(const s of sides){
    const x=s<0?-38.23:37.17,z=s<0?53.51:54.69,w=s<0?14.28:12;
    block(m,x,z-6.14,w,12.31,-.44,10.42,silver);
    m.rect(x,z-6.14,w,12.31,10.42);
    if(m.near)for(let i=1;i<=9;i++)
      m.box(x,z+.04,w+.06,.1,i-.09,i+.07,0xa1acb2);
    theatreArcade(m,s);
  }
  eastWings(m);
  eastDrum(m);
  eastEntry(m);
  eastCourt(m);
}

// Mansudae People's Theatre. The south driveway and stair are separate
// from the public doors under the scalloped metal canopies on both sides.
function crownRing(m,r,y,h,n){
  // Two broad rolled rings. Each standing seam follows the bent sheet
  // through the shoulder, retaining its narrow silhouette in the far mesh.
  const profile=m.near?[[r-1.28,y],[r-.18,y+h*.21],[r+.21,y+h*.63],[r-.08,y+h*.86],[r-.94,y+h]]
    :[[r-1.28,y],[r+.12,y+h*.59],[r-.94,y+h]];
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n;
    const point=(u,[radius,t])=>at(radial(radius,u),t);
    for(let j=1;j<profile.length;j++){
      const p=profile[j-1],q=profile[j];
      const c=tint(silver,.97+.028*sin(i*5.3));
      const t0=(p[1]-y)/h,t1=(q[1]-y)/h;
      const uv=y>37?patch(225,232+21*(1-t1),27,21*(t1-t0))
        :j===1?led:patch(202,159+48*(1-t1),m.near?12.75:51,48*(t1-t0));
      m.face(point(a,p),point(b,p),point(b,q),point(a,q),c,TEX.tower,uv);
    }
    const t=profile.at(-1);
    m.tri([0,y+h,0],point(a,t),point(b,t),zinc);
  }
}
function curtain(m){
  const n=m.near?128:48,r=43.62,h=34.48;
  m.block(seq(64,i=>radial(40.57,TAU*i/64)),13.37);
  m.ring(0,0,40.63,40.63,2.56,40.63,40.63,4.23,ash,n,null);
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n,k=(a+b)/2;
    const p=radial(r+(i%2?.12:0),a),q=radial(r+(i%2?0:.12),b);
    const u=radial(40.57,a),v=radial(40.57,b);
    const strip=(left,right,y,t,c,uv)=>m.face(at(left,y),at(right,y),at(right,t),at(left,t),c,uv?TEX.tower:0,uv);
    const opaque=abs(cos(k))>.882;
    const lower=m.near?patch(137+(i%3)*18,78,18,77):lobby;
    strip(u,v,4.18,8.46,white,lower);
    strip(u,v,8.46,10.1,silver);
    strip(u,v,10.1,12.56,white,lower);
    m.face(at(u,12.56),at(v,12.56),at(q,12.56),at(p,12.56),ash);
    strip(p,q,12.56,14.74,silver,frost);
    if(opaque){
      m.wall(at(p,14.74),at(q,14.74),at(p,30.24),at(q,30.24),white,m.near?TEX.panel:0,1,14);
    }else{
      const index=i%64;
      const bay=index===38||index===42?6:index===40||index===44||index===47?7:(3*i+Math.floor(i/4))%6;
      const uv=m.near?patch(3+bay*16.25,78,16.25,77):prism;
      strip(p,q,14.74,30.24,tint(white,.965+.035*cos(i*1.74)),uv);
      if(m.near&&abs(cos(k))>.793){
        const s=radial(r+.18,a),t=radial(r+.18,b);
        for(let j=0;j<6;j++)strip(s,t,16+j*2.16,16.48+j*2.16,0x708683);
      }
    }
    strip(p,q,30.24,h,tint(silver,.962+.038*cos(i*.86)),frost);
    m.tri([0,h,0],at(q,h),at(p,h),zinc);
    if(m.near){
      const l=radial(r+(i%2?.16:.04),a-.00077),v=radial(r+(i%2?.16:.04),a+.00077);
      strip(l,v,30.23,h,lead);
      strip(l,v,12.61,14.7,0xa9adaf);
    }
  }
  // These white mullions continue down past the ribbon windows.
  for(let i=0;i<(m.near?56:28);i++){
    const a=TAU*i/(m.near?56:28);
    if(abs(cos(a))>.886||abs(cos(a))<.28)continue;
    const [x,z]=radial(40.91,a);
    m.disc(x,z,.396,3.11,12.62,silver,m.near?9:5);
    m.rect(x,z,.74,.74,12.62);
  }
  crownRing(m,38.26,34.43,4.14,m.near?136:48);
  crownRing(m,32.48,38.51,3.49,m.near?128:44);
}
function shoulder(m,s){
  // Each of the four metal blades steps back into the one beside it.
  // Its foot flares gently into the paved forecourt.
  const n=m.near?4:2;
  const profile=m.near?[[3.64,4.14],[5.19,2.8],[7.31,1.47],[9.43,.58],[11.56,.18],[13.69,0],[32.72,0]]
    :[[3.64,4.14],[9.43,.58],[13.69,0],[32.72,0]];
  for(let i=0;i<n;i++){
    const angle=s*(.153+i*.279/n),width=s*.279/n;
    const point=(a,h,d,back=false)=>{
      const [x,z]=radial(back?39.91:46.47-i*.36+d,a);
      return [x+s*d*(i+1)/n*.63,h,z];
    };
    for(let j=1;j<profile.length;j++){
      const [y,d]=profile[j-1],[t,e]=profile[j];
      const a=point(angle,y,d),b=point(angle+width,y,d),c=point(angle,t,e),v=point(angle+width,t,e);
      const uv=patch(224,212+16*(32.72-t)/29.08,5,16*(t-y)/29.08);
      m.face(a,b,v,c,0xd9dcdf,TEX.tower,uv);
      if(m.near){
        m.face(a,c,point(angle,t,e,true),point(angle,y,d,true),i?0x9ea3a6:zinc,TEX.tower,frost);
        m.face(b,v,point(angle+width,t,e,true),point(angle+width,y,d,true),0xbcbfc2,TEX.tower,frost);
        const count=Math.max(1,Math.round((t-y)/1.061));
        for(let k=0;k<count;k++){
          const distance=d+(e-d)*k/count+.047,height=y+(t-y)*k/count;
          const p=point(angle,height,distance),q=point(angle+width,height,distance);
          m.face(p,q,up(q,.043),up(p,.043),0xa0a7ac);
        }
      }
      if(j===1)m.block([a,b,point(angle+width,y,d,true),point(angle,y,d,true)].map(([x,,z])=>[x,z]),32.72);
      if(j===profile.length-1)m.face(c,v,point(angle+width,t,e,true),point(angle,t,e,true),zinc);
    }
  }
}
function ceremonialDoor(m){
  for(const s of sides){
    shoulder(m,s);
    m.frame(6.79*s,45.4,-s*PI/2,()=>{
      block(m,0,0,9.92,1.14,4.14,9.88,silver);
      m.rect(0,0,9.92,1.14,9.88);
      if(m.near)row(m,0,.607,9.57,4.24,8.98,5,blockGlass);
    });
    m.disc(s*5.76,49.92,.26,4.18,9.49,zinc,10);
    m.rect(s*5.76,49.92,.49,.49,9.49);
  }
  // A low canopy under the tall blank panel, including its raised lip.
  block(m,0,46.56,14.62,12.34,9.16,10.27,silver);
  m.box(0,52.29,11.47,1.03,10.18,11.11,silver);
  m.box(0,52.87,11.43,.16,10.18,10.39,lead);
  lights(m,0,50.79,10.09,9.12,6,cool);
  m.box(0,41.83,13.12,4.25,10.17,32.26,0xede8e4);
  face(m,0,44.03,13.12,10.21,22.05,frost,0xd3d6d9);
  if(m.near){
    for(const x of bays(11.1,5))face(m,x,44.08,.058,10.24,22.02,null,0x9da4a8);
    for(let j=0;j<20;j++)face(m,0,44.1,13.06,10.67+j*1.061,.057,null,0xa7abaf);
    face(m,0,40.64,12.16,4.23,4.91,lobby);
    entrance(m,0,40.78,9.38,4.2,3.57,2);
  }
  terrace(m,0,46.5,12.14,12.92,4.2,3.66);
}
function canopy(m){
  const count=5,w=4.59,k=m.near?8:3;
  for(const u of bays(w*count,count)){
    for(let i=0;i<k;i++){
      const p=t=>[u+w*(t-.5),8.87+5.6*t*(1-t),50.24];
      const a=p(i/k),b=p((i+1)/k),c=[b[0],b[1]-.44,40.19],d=[a[0],a[1]-.44,40.19];
      m.face(a,b,c,d,silver);
      const l=up(a,-.12),r=up(b,-.12);
      m.face(l,r,up(c,-.12),up(d,-.12),0xabb5b6);
      if(!m.near)continue;
      m.beam(a,b,.15,white);
      m.beam(d,a,.082,zinc);
      const v=[a[0],8.78,50.17],t=[b[0],8.78,50.17];
      m.beam(v,r,.064,silver);
      m.beam(v,t,.089,silver);
      if(i>0)m.beam(l,v,.052,lead);
    }
    if(m.near){
      m.beam([u-w/2,8.84,40.16],[u-w/2,8.82,50.18],.159,silver);
      for(const z of [43,46.84])lights(m,u,z,w-.2,9.32,1);
    }
  }
  for(const u of [-10.93,-6.75,6.75,10.93]){
    m.disc(u,48.22,.194,4.16,8.86,silver,8);
    m.rect(u,48.22,.39,.39,8.86);
    if(m.near)for(const s of sides)m.beam([u,8.08,48.22],[u+s*.74,8.83,49.47],.088,zinc);
  }
}
function sideDoor(m){
  terrace(m,0,44.69,26.47,10.42,4.2,2.83);
  steps(m,0,49.9,19.34,3.22,4.2,3.24,6);
  block(m,0,39.99,20.12,2.48,4.11,8.62,charcoal,TEX.glass);
  m.rect(0,39.99,20.12,2.48,8.62);
  entrance(m,0,41.28,19.77,4.2,3.92,4);
  canopy(m);
  if(m.near)for(const s of sides){
    m.box(s*12.34,42.61,.37,4.04,4.2,8.6,silver);
    m.rect(s*12.34,42.61,.37,4.04,8.6);
    urn(m,s*11.58,47.22,.85,4.2);
    m.beam([s*9.61,4.91,49.55],[s*9.61,4.15,53.02],.084,lead);
    for(const [y,z] of [[4.2,49.57],[3.38,52.98]])m.beam([s*9.61,y,z],[s*9.61,y+.77,z],.075,lead);
  }
}
function mansudaeRear(m){
  block(m,3.87,-44.21,20.72,28.91,2.25,12.68,silver,TEX.office);
  m.rect(3.87,-44.21,20.72,28.91,12.68);
  m.box(3.87,-44.21,21.21,29.29,12.61,13.14,zinc);
  if(m.near)m.frame(3.78,-58.72,PI,()=>entrance(m,0,.01,6.62,4.19,3.29));
  // Two short links to the adjacent, independently mapped building.
  const link=(a,b,w)=>{
    run(m,a,b,d=>{
      block(m,0,0,d,w,8.14,11.74,zinc,TEX.glass,2.44,3.57);
      m.rect(0,0,d,w,11.74,8.14);
      m.box(0,0,d+.02,w+.21,11.69,w>4?12.17:12.09,silver);
    });
  };
  link([13.96,-44.53],[30.42,-44.53],4.41);
  link([27.33,-23.05],[36.5,-35.51],4.25);
  link([33.27,-35.67],[50.11,-35.67],3.04);
}

function branchLight(m,x,z,y){
  if(!m.near)return;
  m.disc(x,z,.23,y-.25,y+.38,lead,7);
  m.disc(x,z,.092,y+.31,y+5.65,0x466058,7);
  m.rect(x,z,.33,.33,y+5.67);
  for(let i=0;i<6;i++){
    const a=i*TAU/6;
    const [p,q]=radial(1.16,a);
    const h=i%2?4.05:5.62;
    m.beam([x,y+h-.89,z],[x+p,y+h,z+q],.082,0x49665d);
    globe(m,x+p,z+q,y+h+.23,.24);
  }
  globe(m,x,z,y+5.8,.27);
}
function stairGarden(m,s){
  // A raised walk and stone balustrade frame the stair. The sloped planter
  // between them follows the interruptions of the actual flights.
  const x=s*21.01,u=s*30.77;
  terrace(m,u,88.61,14.78,16.91,4.04,-.25);
  block(m,u,95.06,14.83,4.38,-.28,3.82,ash,TEX.stone);
  for(const [dx,w] of [[-4.57,3.44],[3.26,1.02]]){
    face(m,u+s*dx,97.31,w,.08,2.73,null,charcoal);
    if(m.near)face(m,u+s*dx,97.34,w-.09,.11,2.55,dx>0?lobby:blockGlass,0x787d7d);
  }
  m.box(u,96.8,15.04,1.52,3.58,4.04,stone);
  m.tread(u,97.26,14.78,.56,4.04);
  for(const [v,d,y,t] of [[80.22,5.62,4.1,4.1],[85.84,4.07,4.1,2.82],[89.91,1.46,2.82,2.82],
    [91.37,4.58,2.82,1.38],[95.95,1.45,1.38,1.38],[97.4,4.08,1.38,.1]]){
    const a=18.88*s,b=23.16*s;
    m.face([a,y,v],[b,y,v],[b,t,v+d],[a,t,v+d],grass);
    for(const w of [a,b]){
      m.face([w,y,v],[w,t,v+d],[w,-.41,v+d],[w,-.41,v],ash);
      if(m.near)m.beam([w,y+.1,v],[w,t+.1,v+d],.26,stone);
    }
    m.rect(x,v+d/2,4.45,d,y+.09);
    if(m.near)for(let i=0;i<3;i++){
      const h=y+(t-y)*(i+.5)/3;
      m.box(x,v+d*(i+.5)/3,3.84,.46,h-.16,h+.23,i%2?hedge:grass);
    }
  }
  if(!m.near)return;
  for(const z of [80.89,84.14])urn(m,x,z,1.04,4.17);
  for(const x of bays(14.59,9))m.box(u+x,97.04,.21,.33,4.02,4.84,stone);
  m.box(u,97.05,14.87,.41,4.78,4.91,ivory);
  m.box(u,97.05,14.87,.31,4.18,4.29,stone);
  m.rect(u,97.04,14.87,.37,4.9);
  for(const dz of bays(16.14,9))m.box(u+s*7.21,88.65+dz,.34,.23,4.04,4.84,stone);
  m.box(u+s*7.21,88.65,.36,16.58,4.78,4.93,ivory);
  m.rect(u+s*7.21,88.65,.36,16.58,4.95);
  const edge=u+s*7.21,tip=edge+s*3.32;
  // The outside coping steps down to the lower court.
  m.beam([edge,4.04,97.14],[tip,.24,97.14],.29,ivory);
  for(let i=0;i<6;i++){
    const x=edge+s*3.32*(i+.5)/6,t=4.04-(i+.5)*3.8/6;
    block(m,x,97.14,.558,.39,-.21,t,ash,TEX.stone);
    m.rect(x,97.14,.56,.39,t+.16);
  }
  // A low guard separates the sloping planting bed from the terrace.
  m.box(u-s*7.21,91.96,.32,9.41,4.03,4.5,stone);
  m.rect(u-s*7.21,91.96,.32,9.41,4.54);
}
function parterre(m,x,z,y){
  lawn(m,x,z,18.02,13.32,y);
  topiary(m,x,z-4.06,15.38,1.47,y+.18);
  topiary(m,x,z+4.14,15.38,1.47,y+.18);
  for(const s of sides){
    tree(m,x+s*5.15,z,4.77,y+.12,0x567846);
    if(m.near)for(const i of [-1,1])crown(m,x+.99*s,z+1.05*i,1.62,.91,y+.22,i<0?0xa5564e:0xb9924c);
  }
  if(!m.near)return;
  for(const v of bays(16.5,5)){
    const u=x+v;
    m.box(u-1.65,z+6.16,.42,.42,y+.13,y+1.44,stone);
    m.beam([u-1.65,y+.81,z+6.17],[u+1.65,y+.81,z+6.17],.073,zinc);
    m.beam([u-1.65,y+1.14,z+6.17],[u+1.65,y+1.14,z+6.17],.077,zinc);
    globe(m,u-1.65,z+6.16,y+1.55,.165);
    for(let i=0;i<8;i++){
      const point=i=>[u+sin(i*PI/4)*.47,y+.9+cos(i*PI/4)*.47,z+6.12];
      m.beam(point(i),point(i+1),.065,silver);
    }
  }
  m.box(x+8.25,z+6.16,.42,.42,y+.13,y+1.44,stone);
  m.rect(x,z+6.16,16.78,.41,y+1.47);
}
function mansudaeCourt(m){
  const x=.14,w=37.32;
  terrace(m,x,82.92,w,5.84,4.04,2.85);
  steps(m,x,85.84,w,4.07,4.04,2.76,8);
  terrace(m,x,90.64,w,1.46,2.76);
  steps(m,x,91.37,w,4.58,2.76,1.32,9);
  terrace(m,x,96.675,w,1.45,1.32);
  steps(m,x,97.4,w,4.08,1.32,.04,8);
  for(const s of sides){
    stairGarden(m,s);
    // The mapped lawns above the sloping ends of the two terrace walls.
    lawn(m,s*51.84,75.6,16.11,6.31,4);
    for(let j=0;j<3;j++)tree(m,s*(47.01+4.36*j),76.97-(j%2)*2.38,5.71+.48*j,4.08);
    if(m.near){
      for(const [u,v] of [[45.61,73.83],[49.31,77.31],[55.12,74.13],[57.81,76.43]])
        crown(m,s*u,v,1.51,1.17,4.16,0x52663a);
      branchLight(m,s*44.87,78.16,4.06);
    }
    branchLight(m,s*29.21,54.42,4);
    branchLight(m,s*21.14,66.19,4);
    branchLight(m,2.61+s*51.32,31.16,3.33);
    const west=s<0;
    m.frame(west?-83.6:101.8,west?48.4:31.74,-s*PI/2,()=>{
      const y=west?4:1.6;
      parterre(m,0,0,y);
      branchLight(m,10.55,3.22,y);
    });
    if(m.near)for(const x of [12.98,16.23])urn(m,s*x,84.65,.72,4.04);
    for(const j of [-1,1])tree(m,s*(29.35+j*3.97),49.47+j*1.65,4.78+j*.82,3.9);
  }
  if(m.near)paving(m,1.55,64.51,24.61,8.73,4.045,granite,1.66);
}
export function peoplesTheatre(m){
  m.frame(2.59,12.41,0,()=>{
    curtain(m);
    m.frame(0,0,.024,()=>ceremonialDoor(m));
    for(const s of sides)m.frame(0,0,-s*PI/2,()=>sideDoor(m));
  });
  mansudaeRear(m);
  mansudaeCourt(m);
}

// Moranbong Theatre. Its front pediment and the higher fly tower behind it
// break into short horizontal shoulders before the eaves turn up at the ends.
function trace(m,points,w,c,sides=4){
  for(let i=1;i<points.length;i++)m.beam(points[i-1],points[i],w,c,sides);
}
function spire(m,x,z,y,h){
  m.ring(x,z,.45,.45,y-.18,.21,.21,y+.13*h,0x325656,9);
  m.ring(x,z,.18,.18,y+.12*h,.064,.064,y+.77*h,0x405b57,7,null);
  if(m.near){
    m.disc(x,z,.24,y+.16*h,y+.24*h,0x6d7970,9);
    m.disc(x,z,.14,y+.71*h,y+.79*h,brass,8);
  }
  m.ring(x,z,.144,.144,y+.76*h,.034,.034,y+h,0x3e5653,7);
}
function roofSheet(m,a,b,d){
  const nx=m.near?Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/4.25):1;
  const nz=m.near?Math.ceil(d/4.17):1;
  const point=(t,v)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,d*(v-.5)];
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const p=point(i/nx,j/nz),q=point((i+1)/nx,j/nz);
    const k=point(i/nx,(j+1)/nz),r=point((i+1)/nx,(j+1)/nz);
    m.face(p,k,r,q,white,TEX.tower,tile);
  }
  if(m.near)for(const z of bays(d,Math.ceil(d/.83))){
    const ridge=(p,t)=>[p[0],p[1]+(t?.01:.088),z+t*.089];
    for(const s of sides)m.face(ridge(a,s),ridge(b,s),ridge(b,0),ridge(a,0),s<0?0x3d656b:0x4f8382);
  }
}
function gable(m,x,z,w,d,y,rise,span,ornament=0){
  m.frame(x,z,0,()=>{
    const half=w/2,pitch=y+rise;
    const section=[[-half,y+.08],[-span,y],[0,pitch],[span,y],[half,y+.08]];
    for(let i=0;i<4;i++)roofSheet(m,section[i],section[i+1],d);
    m.box(0,0,w-.2,d-.2,y-.5,y-.04,ivory);
    for(const s of sides){
      m.box(s*(half-.25),0,.58,d+.04,y-.19,y-.06,0x345557);
      const v=s*d*.5;
      m.tri([-span,y-.08,v],[span,y-.08,v],[0,pitch-.08,v],stone,TEX.tower,[warm[0],warm[1],mix(warm[2],warm[3],.5)]);
      m.beam([s*half,y+.03,-d/2],[s*half,y+.03,d/2],.24,0x2c464a);
      for(let i=1;i<5;i++){
        const [a,h]=section[i-1],[b,t]=section[i];
        const p=[a,h,v],q=[b,t,v];
        m.beam(p,q,.269,0x395a57);
        m.beam(up(p,-.24),up(q,-.24),.208,ivory);
        if(m.near){
          m.beam(up(p,-.461),up(q,-.461),.174,0xd7d2c6);
          m.beam(up(p,-.64),up(q,-.64),.097,ivory);
          for(const u of bays(.97,Math.ceil((b-a)/.52))){
            const [cx,cy]=mix(p,q,u+.5);
            m.box(cx,v-s*.18,.22,.45,cy-.87,cy-.59,stone);
          }
        }
      }
      if(ornament&&(s>0||z<0)){
        spire(m,0,v,pitch,ornament);
        if(m.near)for(const t of sides){
          for(const u of [span,half-.92]){
            const p=[u*t,y+.12,v];
            trace(m,[p,[t*(u+.17),y+.47,v],[t*(u+.13),y+.81,v],[t*(u-.17),y+.62,v]],.157,0x395750,5);
          }
        }
      }
    }
    m.beam([0,pitch,-d/2],[0,pitch,d/2],.365,0x385652,6);
  });
}
function volute(m,x,z,y,r){
  const points=seq(15,i=>{
    const a=i*.54,b=r*(1-i*.054);
    return [x+b*sin(a),y+b*cos(a),z];
  });
  trace(m,points,.055,ivory);
}
function pilaster(m,x,z,free){
  if(free){
    const n=m.near?48:10;
    const pt=(i,y,r)=>{
      const [p,q]=radial(r*(i%3===0?.923:1),i*TAU/n);
      return [x+p,y,z+q];
    };
    for(let i=0;i<n;i++)m.face(pt(i,2.11,.492),pt(i+1,2.11,.492),pt(i+1,9.81,.389),pt(i,9.81,.389),i%3===0?stone:ivory,TEX.tower,warm);
    m.rect(x,z,1.07,1.07,10.86);
  }
  else m.box(x,z,1.07,.97,1.61,10.86,stone);
  m.box(x,z,1.19,1.13,1.62,1.86,stone);
  if(m.near){
    m.disc(x,z,.58,1.85,1.99,ivory,12);
    m.ring(x,z,.55,.55,1.97,.47,.47,2.14,stone,12);
    m.disc(x,z,.47,9.7,9.89,ash,12);
    m.ring(x,z,.41,.41,9.88,.64,.64,10.61,stone,12);
    for(const s of sides){
      volute(m,x+s*.39,z+.56,10.4,.22);
      m.beam([x+s*.16,9.87,z+.31],[x+s*.39,10.39,z+.51],.133,ivory,5);
    }
    face(m,x,z+.641,.62,9.96,.61,rosette);
  }else m.box(x,z,1.1,1.1,9.67,10.61,stone);
  m.box(x,z,1.35,1.24,10.58,10.89,ivory);
}
function relief(m){
  // Lyre, paired sprays and narrow flowering leaves carved into the tympanum.
  const z=50.98;
  m.box(0,z,6.53,.18,13.49,13.61,0xd8cdbc);
  m.box(0,z,.91,.13,13.82,14.09,ivory);
  if(!m.near)return;
  const leaf=(x,y,w,h,angle)=>{
    const a=[x-w*cos(angle),y-w*sin(angle),z+.14],b=[x+w*cos(angle),y+w*sin(angle),z+.14];
    const c=[x,y,z+.24];
    for(const s of sides){
      const v=[x+s*h*sin(angle),y-s*h*cos(angle),z+.14];
      m.tri(a,v,c,s>0?stone:ivory);
      m.tri(b,v,c,s>0?stone:ivory);
    }
  };
  for(const u of bays(.69,6))
    m.beam([u,13.98,z+.14],[u,14.91,z+.14],.049,0xb5aa95);
  m.beam([-.56,14.89,z+.16],[.56,14.89,z+.16],.097,ivory);
  for(const s of sides){
    const pt=(u,h)=>[s*u,h,z+.15];
    trace(m,[pt(.26,13.92),pt(.57,14.29),pt(.42,14.81),pt(.62,15.22)],.128,ivory,6);
    trace(m,[pt(.14,13.58),pt(.79,13.67),pt(1.26,13.95),pt(1.89,13.86),pt(2.8,13.67)],.109,ivory,5);
    for(let i=0;i<5;i++){
      const u=.54+.49*i,h=13.79+.34*sin(.82*i);
      leaf(s*u,h+.13,.24,.115,s*(1.04-.08*i));
      leaf(s*(u+.22),h-.08,.22,.102,-s*.54);
    }
    volute(m,s*.83,z+.15,14.38,.26);
    volute(m,s*1.96,z+.15,14.21,.22);
  }
  face(m,0,z+.23,.43,13.58,.43,rosette);
}
function timberPortal(m,x,z,y,w,h){
  m.box(x,z,w+.18,.29,y,y+h+.09,0x504037);
  m.rect(x,z,w+.24,.43,y+h+.09);
  face(m,x,z+.18,w,y,h,oak);
  if(!m.near)return;
  for(const s of sides){
    m.box(x+s*.5*w,z+.17,.09,.12,y,y+h,0x4b3730);
    const a=x+s*.14;
    m.beam([a,y+.92,z+.26],[a,y+1.39,z+.26],.058,gold,6);
    for(const h of [.96,1.36])m.beam([a,y+h,z+.15],[a,y+h,z+.26],.05,brass);
  }
  m.box(x,z+.17,w+.27,.19,y+h-.04,y+h+.14,0x563327);
}
function portico(m){
  terrace(m,0,44.69,31.77,11.94,1.62,-.43);
  steps(m,0,50.66,17.74,4.33,1.62,.02,10);
  for(const s of sides){
    m.box(10.11*s,44.36,3.8,11.38,1.58,11.02,stone);
    face(m,10.11*s,50.09,3.71,1.65,9.23,warm,stone);
    m.rect(10.11*s,44.36,3.8,11.38,11.02);
    pilaster(m,8.34*s,49.63,false);
    m.rect(s*8.34,49.63,1.12,1.03,11.06);
    if(m.near){
      m.box(s*10.16,50.119,.109,.132,1.63,10.87,ivory);
      for(const z of [39.73,44.44,49.35])m.box(s*8.176,z,.112,.122,1.64,10.84,ivory);
      for(const h of [2.01,9.91])m.box(s*8.17,44.53,.178,9.65,h,h+.09,ivory);
      for(const x of [8.75,11.91])m.box(s*x,50.115,.12,.144,1.66,10.87,ivory);
    }
  }
  for(const x of bays(13.34,4))pilaster(m,x,49.58,true);
  for(const x of bays(10.95,3))timberPortal(m,x,39.06,1.62,2.03,3.19);
  if(m.near){
    for(const x of bays(18.26,5)){
      m.box(x,39.06,1.94,.18,7.04,9.83,0x5c5348);
      face(m,x,39.2,1.82,7.12,2.62,sash);
      m.box(x,39.13,2.16,.33,6.96,7.09,ivory);
      m.box(x,39.09,1.65,.22,5.3,6.79,stone);
      face(m,x,39.24,1.15,5.47,1.11,rosette);
    }
    for(const s of sides)face(m,s*7.31,39.18,1.79,2.13,2.35,sash);
  }
  m.box(0,44.38,24.13,11.54,10.83,12.8,stone);
  face(m,0,50.19,24.12,11.13,1.26,warm,stone);
  m.box(0,44.38,24.34,11.78,10.94,11.12,ivory);
  m.box(0,44.38,24.55,12.06,12.41,12.62,ivory);
  face(m,0,50.45,24.5,12.42,.19,frost,ivory);
  if(m.near){
    for(const x of bays(20.01,6)){
      m.box(x,50.22,.88,.26,11.29,12.22,ivory);
      face(m,x,50.38,.78,11.36,.78,rosette);
      m.box(x,50.35,.7,.18,10.59,11.25,stone);
      face(m,x,50.47,.56,10.65,.56,rosette);
    }
    for(const z of [41.76,46.71])lights(m,0,z,14.03,10.78,5,lamp,.33);
  }
  m.box(0,44.67,24.21,12.43,12.71,13.98,stone);
  face(m,0,50.922,24.19,12.71,.96,warm,stone);
  gable(m,0,44.72,25.88,12.46,14.23,4.02,8.02,2.63);
  relief(m);
}

function moranHouse(m){
  const x=-13.63,z=5.87;
  m.box(x,z,32.06,65.98,-.79,11.84,stone);
  m.rect(x,z,32.06,65.98,11.84);
  block(m,x,z,32.21,66.11,-.58,1.45,granite,TEX.stone);
  m.box(x,z,32.49,66.29,1.36,1.57,ivory);
  m.box(x,z,32.48,66.32,10.76,11.01,ivory);
  for(const s of sides)m.frame(x+s*16.04,z,-s*PI/2,()=>{
    for(let i=0;i<11;i++){
      const u=(i-5)*5.96;
      if(i<3||i>7){
        for(const y of [2.24,6.7]){
          face(m,u,.11,2.41,y,2.96,sash);
          if(m.near){
            m.box(u,.09,2.68,.32,y-.16,y-.013,ivory);
            m.box(u,.11,2.65,.3,y+2.94,y+3.06,ivory);
          }
        }
      }
      if(m.near){
        const p=u-2.97;
        m.box(p,.06,.83,.23,1.46,10.78,ivory);
        m.box(p,.08,1.14,.29,9.89,10.25,stone);
        m.box(p,.11,1.13,.31,1.38,2.12,granite);
        face(m,u,.17,.83,5.51,.85,rosette);
      }
    }
  });
  gable(m,x,z,33.71,67.35,12.17,3.57,12.6);
  m.box(x,-11.61,15.76,19.32,13.18,18.49,stone);
  m.box(x,-11.61,16.03,19.63,17.37,17.67,ivory);
  gable(m,x,-11.61,16.81,20.31,18.95,2.11,5.82,2.44);
  // The long, lower wing returns to the east of the fly tower.
  for(const [u,v,w,d,y] of [[-13.79,-29.48,24.01,6.06,9.32],[1.55,-39.64,54.51,14.81,9.26]]){
    m.box(u,v,w,d,-.8,y,stone);
    m.rect(u,v,w,d,y);
    block(m,u,v,w+.21,d+.21,-.51,.92,ash,TEX.stone);
    m.box(u,v,w+.43,d+.43,y-.45,y-.26,ivory);
    m.box(u,v,w+.76,d+.76,y-.11,y+.23,0x466765);
  }
  if(m.near){
    for(const s of sides)m.frame(1.55,-39.64+s*7.44,s>0?0:PI,()=>{
      for(let i=0;i<13;i++){
        const u=(i-6)*4.13;
        if(s>0&&u<0)continue;
        for(const y of [1.36,5.11])face(m,u,.09,1.98,y,2.6,sash);
        m.box(u-2,.13,.55,.28,.91,8.93,ivory);
      }
    });
    m.frame(14.23,-32.11,0,()=>{
      timberPortal(m,0,.05,.25,2.67,3.21);
      m.box(0,1.17,4.68,2.62,3.86,4.18,stone);
      lights(m,0,1.54,2.87,3.82,3);
    });
  }
}
function balustrade(m,x,z,w,n){
  m.box(x,z,w,.52,2.39,2.56,ivory);
  m.box(x,z,w,.53,1.63,1.81,stone);
  m.rect(x,z,w,.5,2.56);
  if(m.near)for(const u of bays(w,n)){
    m.box(x+u,z,.23,.26,1.77,2.42,stone);
    m.box(x+u,z,.36,.36,2.24,2.39,ivory);
  }
}
function stairRails(m){
  for(const s of sides){
    const x=s*9.14;
    m.box(x,50.47,.7,.71,1.54,2.61,stone);
    m.box(x,54.89,.69,.72,-.22,1.12,granite);
    m.rect(x,50.47,.7,.71,2.61);
    m.rect(x,54.89,.69,.72,1.12);
    for(const y of [.28,.93])m.beam([x,1.61+y,50.39],[x,.03+y,54.89],.29,ivory);
    balustrade(m,s*12.51,50.34,6.31,7);
    m.frame(s*15.59,44.6,-s*PI/2,()=>balustrade(m,0,0,11.44,12));
    if(m.near){
      for(let i=1;i<6;i++){
        const y=1.62-1.53*i/6,z=50.39+.75*i;
        m.box(x,z,.19,.22,y+.25,y+.89,stone);
        m.rect(x,z,.26,.24,y+.9);
      }
      for(const [u,v,t] of [[x,50.47,2.62],[x,54.89,1.12],[s*15.59,50.34,2.61]])
        m.box(u,v,.77,.79,t-.08,t+.07,ivory);
    }
  }
}
function marbleDancer(m,h,y,solo,pose=0){
  // Small carved, draped figures on the fountain plinth.
  const pt=(x,t,z=0)=>[x*h,y+t*h,z*h];
  const join=(a,b,n)=>{
    for(let j=0;j<n;j++){
      const k=(j+1)%n;
      m.face(a[j],a[k],b[k],b[j],j%3?white:ivory,TEX.tower,wash);
    }
  };
  const pod=(p,r,t,d,n=6)=>{
    const band=s=>seq(n,j=>add(p,[r*.84*sin(TAU*j/n),s*t*.51,d*.84*cos(TAU*j/n)]));
    const a=band(-1),b=band(1);
    join(a,b,n);
    for(let j=0;j<n;j++){
      const k=(j+1)%n;
      m.tri(up(p,-t),a[j],a[k],ivory,TEX.tower,wash);
      m.tri(up(p,t),b[k],b[j],white,TEX.tower,frost);
    }
  };
  const path=(a,b,w,t=.87)=>{
    const unit=v=>scale(v,1/hypot(...v));
    const [dx,dy,dz]=unit(diff(b,a));
    const u=hypot(dx,dz)<.001?[1,0,0]:unit([-dz,0,dx]);
    const v=[dy*u[2],dz*u[0]-dx*u[2],-dy*u[0]];
    const band=(p,r)=>seq(6,j=>add(p,scale(add(scale(u,sin(j*PI/3)),scale(v,cos(j*PI/3))),h*w*r*.513)));
    join(band(a,1),band(b,t),6);
  };
  const tunic=solo||cos(pose)<-.6;
  for(const s of sides){
    const foot=pt(.092*s,.023,s*(.066+.054*cos(pose))),knee=pt(.084*s,.24,-s*.036);
    const shoulder=pt(s*.117,.733,.004);
    const elbow=solo?pt(s<0?-.159:.225,.926,.095*s):pt(s*.241,.612+.05*sin(pose+s),.018);
    // Neighbours share a hand. The local X axis is tangent to the circle.
    const hand=solo?pt(s<0?-.024:.102,1.13,.07+s*.043)
      :[s*.73*sin(PI/5),y+.705+.08*sin(pose+s*PI/5),.73*(cos(PI/5)-1)];
    path(foot,knee,.075,1.21);path(knee,pt(.063*s,.479),.094,1.39);
    path(shoulder,elbow,.071);path(elbow,hand,.057);
    if(!tunic)path(pt(.061*s,.493),pt(.081*s,.335),.159,.84);
    if(solo||s>0)pod(hand,h*.047,h*.042,h*.045);
    for(const [p,r] of [[knee,.046],[elbow,.036],[shoulder,.044]])pod(p,h*r,h*r,h*r);
    m.box(foot[0],foot[2]+.031,h*.082,h*.15,y,y+h*.05,white);
  }
  const profile=[tunic?[.277,.185,.122]:[.424,.127,.092],[.52,.102,.082],
    [.596,.084,.066],[.736,.139,.093],[.79,.067,.059],[.836,.047,.05]];
  const contour=(j,k)=>{
    const [v,w,d]=profile[k],angle=j*TAU/12;
    const t=k===0?.028*cos(3*angle+pose):0;
    return pt((w+t)*sin(angle),v+t,(d+t)*cos(angle));
  };
  for(let i=1;i<profile.length;i++){
    for(let j=0;j<12;j++){
      m.face(contour(j,i-1),contour(j+1,i-1),contour(j+1,i),contour(j,i),j%4===0?ivory:white,TEX.tower,wash);
    }
  }
  // Model the jaw, cheek, forehead and hair with slightly tilted contours.
  const look=solo?.38:.28*sin(3*pose);
  const headRings=[[.818,.043,.05,.028],[.858,.067,.08,.018],[.912,.084,.096,.01],
    [.954,.086,.085,.001],[.99,.059,.062,-.006]];
  const turn=(x,t,z)=>pt(x*cos(look)+z*sin(look),t,z*cos(look)-x*sin(look));
  const rings=headRings.map(([v,w,d,z],i)=>seq(9,j=>{
    const a=TAU*j/9,f=j===0&&i===2?.022:0;
    return turn(w*sin(a),v+(solo?.037:.012)*cos(a),z+d*cos(a)+f);
  }));
  for(let j=1;j<rings.length;j++)join(rings[j-1],rings[j],9);
  for(let i=0;i<9;i++)m.tri(pt(0,1.013,-.005),rings[4][i],rings[4][(i+1)%9],white,TEX.tower,wash);
  if(tunic)pod(turn(0,.966,-.067),h*.052,h*.049,h*.048);
  if(solo){
    // The V above the raised hands appears to be a bird with open wings.
    const breast=pt(.04,1.179,.077),head=pt(.014,1.221,.145);
    pod(breast,h*.068,h*.067,h*.128,8);
    pod(head,h*.039,h*.045,h*.044);
    const beak=pt(-.011,1.219,.211);
    const base=[pt(-.009,1.221,.17),pt(.014,1.245,.17),pt(.037,1.221,.17),pt(.014,1.2,.17)];
    for(let i=0;i<4;i++)m.tri(base[i],base[(i+1)%4],beak,ivory);
    const feather=(a,b,c,d)=>{
      m.tri(a,b,d,ivory,TEX.tower,wash);
      m.tri(a,c,d,white,TEX.tower,frost);
      m.tri(b,c,d,white,TEX.tower,wash);
    };
    for(const s of sides){
      const u=pt(.044,1.199,.104);
      const v=pt(.041+s*.104,1.279,.03),w=pt(.04+s*.089,1.243,-.012);
      m.tri(breast,v,u,white,TEX.tower,wash);
      m.tri(breast,v,w,ivory,TEX.tower,wash);
      m.tri(u,v,w,white,TEX.tower,frost);
      for(let j=0;j<4;j++){
        const t=j/3;
        const p=pt(.04+s*(.194+.057*s+.021*cos(PI*t)),1.418-.094*t-.016*s,.02-.137*t);
        feather(mix(u,v,.6+t*.3),v,w,p);
      }
      feather(breast,w,pt(.04,1.19,-.021),pt(.04+s*.087,1.124,-.167));
    }
  }
}
function jet(m,a,b,height,n){
  // Fixed parabolic water paths with narrower glints on the falling side.
  const p=t=>up(mix(a,b,t),4*height*t*(1-t));
  const r=height>3?.031:.027;
  const pt=([x,y,z],dx,dz)=>[x+dx,y,z+dz];
  for(let i=0;i<n;i++){
    const u=p(i/n),v=p((i+1)/n),s=i/n>.67?r*.63:r;
    m.face(pt(u,-s,0),pt(v,-s,0),pt(v,s,0),pt(u,s,0),i%3?0xc3dbe2:white,TEX.tower,wash);
    m.face(pt(u,0,-s),pt(v,0,-s),pt(v,0,s),pt(u,0,s),i%3?white:0xb5cbce,TEX.tower,frost);
    if(i%3===2||height>3){
      const w=pt(u,.102*sin(i),.126*cos(i));
      m.tri(pt(w,-.023,0),pt(w,.029,.031),up(w,-.052),white);
    }
  }
  // Thin broken crescents where the water falls back into the pool.
  const radius=height>3?.47:.24;
  for(let i=0;i<10;i++){
    const rim=(t,r,y)=>{
      const [x,z]=radial(radius*r,t*TAU/10);
      return [b[0]+x,y,b[2]+z*.87];
    };
    m.tri(rim(i,1,.37),rim(i+.84,1.14,.37),rim(i+.41,.34,.41),i%2?0x9fcdd1:0xb8d9d7);
    if(i%2===1)m.tri(rim(i,.23,.38),rim(i+1,.42,.38),rim(i+.37,.79,.51+.06*cos(i)),white);
  }
}
function pool(m){
  // Four semicircles separated by the short square shoulders in w1281204619.
  const n=m.near?12:6,points=[];
  for(let i=0;i<4;i++){
    const a=i*PI/2,[x,z]=radial(3.56,a);
    const arc=seq(n+1,j=>{
      const [u,v]=radial(2.13,a+PI*(j/n-.5));
      return [x+u,z+v];
    });
    points.push(...arc,radial(3.56*Math.SQRT2,a+PI/4));
    m.block(arc.map(p=>p.map(v=>v*1.09)),.59);
  }
  m.rect(0,0,7.78,7.78,.59);
  const k=points.length,outer=([x,z])=>[1.09*x,1.09*z];
  const uv=([x,z])=>[.693+.017*x,.085+.013*z];
  for(let i=0;i<k;i++){
    const a=points[i],b=points[(i+1)%k],p=outer(a),q=outer(b);
    m.tri([0,.34,0],at(a,.34),at(b,.34),white,TEX.tower,[uv([0,0]),uv(a),uv(b)]);
    m.face(at(a,.27),at(b,.27),at(b,.58),at(a,.58),ash);
    m.face(at(a,.58),at(b,.58),at(q,.58),at(p,.58),i%2?stone:ivory,TEX.tower,frost);
    m.face(at(p,-.32),at(q,-.32),at(q,.58),at(p,.58),granite);
    if(m.near)m.beam(at(p,.456),at(q,.456),.126,stone);
  }
  m.disc(0,0,1.24,.24,.58,granite,20);
  m.disc(0,0,1.09,.57,1,ivory,20);
  m.disc(0,0,1.18,.94,1.14,white,20);
  if(!m.near){
    m.disc(0,0,.72,1,2.51,ivory,8);
    return;
  }
  for(const h of [.66,.87])m.disc(0,0,1.159,h,h+.07,stone,16);
  m.frame(0,-.03,.2,()=>marbleDancer(m,1.8,1.13,true));
  for(let i=0;i<5;i++){
    const a=(i+.5)*TAU/5,[x,z]=radial(.73,a);
    m.frame(x,z,-a,()=>marbleDancer(m,1.24+.08*cos(4*a),1.13,false,a));
  }
  for(let i=0;i<4;i++){
    const a=PI*i/2,[x,z]=radial(5.13,a);
    m.disc(x,z,.127,.29,.49,brass,7);
    if(i%2)jet(m,[x,.5,z],at(radial(2.76,a+PI-.027),.35),5.71,20);
    else for(const s of sides)jet(m,[x,.5,z],at(radial(3.52,a+s*.94),.35),1.24,10);
    for(let j=-1;j<=1;j++){
      const b=a+.33*j;
      jet(m,at(radial(j?3.82:4.45,b),.36),at(radial(2.29,b+.06),.38),j?.82:1.28,9);
    }
  }
}

function yew(m,x,z,h,y=0){
  if(!m.near)return distantTree(m,x,z,h,y,0x445b36,true);
  m.disc(x,z,.17,y-.32,y+h*.45,0x614938,7);
  m.rect(x,z,.37,.37,y+h*.94);
  // Tiers of drooping foliage with independent ridges around the trunk.
  const profile=[[.135,.122],[.245,.221],[.39,.194],[.448,.247],[.601,.196],
    [.646,.217],[.784,.147],[.823,.154],[.963,.066],[1,.027]];
  const n=11;
  const point=(i,j)=>{
    const [t,r]=profile[j],a=TAU*i/n;
    const f=1+.084*sin(5*a+.79*j+x)+.051*cos(2*a+z);
    const [u,v]=radial(h*r*f,a+.074*j);
    return [x+u+.024*h*sin(h*t),y+h*(t+.026*sin(4*a+j+x)),z+v*.92];
  };
  for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){
    const c=[0,0x304530,0x51603a,0x33482c,0x475e34,0x394d2c,0x506740,0x384d30,0x596e3f,0x647549][j];
    m.face(point(i,j-1),point(i+1,j-1),point(i+1,j),point(i,j),tint(c,.97+.087*sin(i*4+j+x)));
    if(j===1)m.tri([x,y+.129*h,z],point(i,0),point(i+1,0),0x304632);
    if(j===profile.length-1)m.tri([x,y+1.026*h,z],point(i,j),point(i+1,j),0x5c743f);
  }
}
function parkLight(m,x,z,y){
  if(!m.near)return;
  m.disc(x,z,.186,y-.29,y+.35,lead,7);
  m.ring(x,z,.084,.084,y+.32,.066,.066,y+3.51,0x48625e,7,null);
  m.rect(x,z,.29,.29,y+3.74);
  globe(m,x,z,y+3.69,.271);
}
function parkStairs(m){
  // The long mapped pedestrian ascent is mostly level at the top.
  // The exposed rise below the crossing path is split into three flights.
  const w=6.61;
  m.frame(-18.76,92.37,.0575,()=>{
    const flights=[[29,38.5,.04],[41,45.47,-.6],[47.97,51.67,-1.24]];
    if(m.near)for(const [a,b,y] of flights){
      terrace(m,0,(a+b)/2,w,b-a,y,-2.53);
      steps(m,0,b,w,2.5,y,y-.64,4);
      for(const s of sides){
        const x=3.27*s;
        m.box(x,(a+b)/2,.312,b-a,y-.09,y+.49,granite);
        m.box(x,(a+b)/2,.41,b-a,y+.44,y+.59,stone);
        m.rect(x,(a+b)/2,.41,b-a,y+.59);
        m.beam([x,y+.49,b],[x,y-.15,b+2.5],.32,stone);
        m.rect(x,b+1.25,.34,2.47,y+.46);
        m.box(x,b,.53,.53,y-.08,y+.86,stone);
      }
    }
    for(const s of sides){
      parkLight(m,s*4.91,27.46,0);
      parkLight(m,s*4.91,56.03,-2);
      for(let i=0;i<4;i++)yew(m,s*(7.31+i%2*1.71),27.96+i*10.06,4.86+.31*i,[0,-.53,-1.66,-2][i]);
    }
  });
}
function inscription(m){
  paving(m,-17.09,73.25,16.14,16.11,.036,0xc5beae,1.74);
  paving(m,-17.41,91.86,7.44,4.35,.036,0xc8c2b6,1.41);
  paving(m,-13.74,55.41,24.92,1,.045,granite);
  // The pale inscription stone, clipped yews and the concert poster board.
  block(m,-28.46,52.07,2.62,1.31,-.33,.69,granite,TEX.stone);
  m.box(-28.46,52.07,2.18,.81,.64,3.28,stone);
  m.rect(-28.46,52.07,2.62,1.31,3.29);
  for(let i=0;i<9;i++){
    const n=i===8?8:11;
    for(const u of bays(n*.157,n))face(m,u-28.46,52.52,.108,1.13+i*.208,.083,null,0x837d71);
  }
}
function moranPark(m){
  m.frame(-17.31,74.12,.043,()=>pool(m));
  if(m.near)inscription(m);
  for(const [x,z,h] of [[-.23,51.97,7.49],[2.14,51.33,5.67],[-32.36,42.02,6.84],[4.06,45.14,6.79]])
    yew(m,x,z,h);
  for(const s of sides){
    const u=s<0?-35.72:11.61;
    lawn(m,u,9.43,4.38,57.44);
    for(let i=0;i<6;i++){
      const x=u;
      tree(m,x,36.1-i*9.24,5.32+.76*(i%3));
    }
    parkLight(m,s<0?-34.21:6.82,54.54,0);
    parkLight(m,-17.39+s*15.26,92.46,0);
  }
  for(const [x,z,h] of [[-42.31,72.8,6.16],[-36.9,86.32,6.44],[-31.08,93.45,4.83],[4.65,82.43,5.88],[9.47,67.64,6.6]])
    tree(m,x,z,h);
  if(m.near)m.frame(-25.32,92.34,-.17,()=>{
    for(const s of sides)m.box(s*.96,0,.092,.16,-.32,3.21,0x385153);
    showbill(m,0,.01,.74,1.78,2.15,0);
    m.box(0,.02,2.32,.76,3.07,3.21,0x35534f);
    m.rect(0,0,2.06,.22,3.21);
  });
  parkStairs(m);
}
export function moranTheatre(m){
  moranHouse(m);
  m.frame(-14,0,0,()=>{
    portico(m);
    stairRails(m);
  });
  moranPark(m);
}
