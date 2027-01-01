// UNESCO nomination 1278rev, tables 6 and 7, figures 11 and 36 to 56.
// OSM locates individual plots. Local offsets, erosion and the gate section
// are interpretations. The sites represent exposed remains, without tomb
// interiors, lost shrine buildings or a reconstructed tower over the arch.
import { PI, TAU, DEG, sin, cos, TEX, tint, mix } from './model-kit.mjs';

const signs=[-1,1], lime=0xf2efe8, rock=0xc6c4c0, ash=0x999b96, dark=0x605f58;
const sod=0x9da964, grass=0x8d9d5b, olive=0x677845, granite=0xa29d9d;
const patches={
  stone:[4,4,125,77], turf:[132,4,251,116], civil:[5,83,39,118],
  guard:[47,83,81,118], sleeves:[85,83,125,118], folds:[4,125,48,165],
  petals:[56,126,123,144], lotus:[56,149,123,165], tiger:[130,125,168,162],
  sheep:[173,125,211,162]
};
for(let i=0;i<12;i++){
  const x=4+i%6*42,y=173+Math.floor(i/6)*41;
  patches[i]=[x,y,x+38,y+38];
}
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
function skin(m,a,b,c,d,col,part='stone'){
  if(!m.near)return m.face(a,b,c,d,tint(col,.863));
  const [l,t,r,h]=patches[part];
  m.face(a,b,c,d,col,TEX.clock,[uv(l,h),uv(r,h),uv(r,t),uv(l,t)]);
}
const up=([x,y,z],h)=>[x,y+h,z];
const at=(a,r,y)=>[sin(a)*r,y,-cos(a)*r];
const disk=(r,n)=>Array.from({length:n},(_,i)=>[r*sin(i*TAU/n),-r*cos(i*TAU/n)]);
const frame=(x,y,z,w,d)=>[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];

// A continuous stone section. Width changes define the worn shoulders,
// shallow mouldings, friezes and battered faces without overlapping caps.
function band(m,a,b,col,part='stone'){
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    skin(m,a[i],a[j],b[j],b[i],i===2?tint(col,.93):col,part);
  }
}
function slab(m,x,z,y,w,d,h,col,lip=0,part='stone'){
  const a=frame(x,y,z,w,d),b=frame(x,y+h,z,w-2*lip,d-2*lip);
  band(m,a,b,col,part);
  skin(m,...b,tint(col,1.05));
}
function step(m,x,z,w,d,y,col=rock){
  slab(m,x,z,y-.23,w,d,.23,col,.014);
  m.tread(x,z,w,d,y);
}
function mat(m,x,z,y,w,d,col){
  skin(m,...frame(x,y,z,w,d),col,'turf');
}

// Clumps have folded blades, tips of dried seed and different lean on
// each terrace. The walkable centre of the flight remains unobstructed.
function tuft(m,x,z,y,size,seed){
  if(!m.near)return;
  for(let i=0;i<6;i++){
    const a=seed+i*2.4,u=cos(a),v=sin(a),h=size*(.73+.36*sin(a*3.71));
    const l=x+size*u*.32,k=z+size*v*.32;
    m.tri([l-v*size*.23,y-.027,k+u*size*.23],[l+v*size*.23,y-.027,k-u*size*.23],
      [l+u*size*.57,y+h,k+v*size*.57],[0x586b36,0x827f48,0x9a9353,0x728046][i%4]);
  }
  if(cos(seed)>.46){
    const u=x+.48*size,v=z-.19*size,h=y+size*1.4;
    m.tri([x-.037,y,z],[x+.037,y,z+.04],[u,h,v],0x9f8950);
    m.tri([u-.04,h-.1,v],[u+.025,h-.18,v-.025],[u+.08,h+.04,v-.06],0xd3b66d);
  }
}

function burialMound(m,y,p){
  const {r,h,carved,round,salt,rail}=p,n=m.near?24:12,base=y+.57;
  const boundary=m.near&&round?24:12;
  m.block(disk(r+.16,12),y+h);
  // The broad feet and covering stones project beyond the upright screens.
  for(let i=0;i<boundary;i++){
    const a=i*TAU/boundary,b=(i+1)*TAU/boundary,l=sin(i*6.94+salt);
    const pat=carved?(round?Math.floor(i/2):i):'stone',col=tint(rock,.98+l*.1);
    const edge=(q,j)=>at(q,r+j[0],y+j[1]);
    if(!m.near){
      skin(m,at(a,r,y),at(b,r,y),at(b,r,base),at(a,r,base),col);
      continue;
    }
    const face=(u,v,c,part)=>{
      skin(m,edge(a,u),edge(b,u),edge(b,v),edge(a,v),c,part);
    };
    face([.125,0],[.084,.12],ash);
    face([.084,.12],[-.012,.14],lime);
    const bottom=[-.012,.14],top=[-.044,.518];
    if(carved){
      const u=edge(a,bottom),v=edge(b,bottom),s=edge(a,top),t=edge(b,top);
      const w=.5-.47/r;
      skin(m,u,mix(u,v,w),mix(s,t,w),s,col);
      skin(m,mix(u,v,w),mix(u,v,1-w),mix(s,t,1-w),mix(s,t,w),tint(lime,.94+l*.06),pat);
      skin(m,mix(u,v,1-w),v,t,mix(s,t,1-w),col);
    }else face(bottom,top,col);
    face(top,[.071,.54],dark);
    face([.071,.54],[.058,.658],tint(lime,.91+l*.08));
    face([.058,.658],[-.38,.65],tint(rock,1+l*.06));
    if(!round||i%2===0)m.frame(sin(a)*r,-cos(a)*r,a,()=>{
      slab(m,0,-.012,y+.03,.205,.193,.61,tint(rock,.97-.085*l),.018);
    });
  }
  // Slight asymmetry follows the grassy, weathered earthwork in the photos.
  const level=m.near?[[1,0],[.95,.23],[.79,.52],[.56,.78],[.32,.94]]:[[1,0],[.77,.55],[.39,.9]];
  const bump=(i,k)=>{
    const q=i*TAU/n,[f,b]=level[k];
    const rr=(m.near?r-.198:r)*f+.013*k*sin(salt+q*3);
    const rise=k||m.near ? .038*sin(salt+q*4) : 0;
    const u=at(q,rr,base+(h-.57)*b+rise);
    u[0]+=.16*b*cos(salt);
    u[2]-=.13*b;
    return u;
  };
  for(let i=0;i<n;i++){
    const col=tint(p.turf||grass,.97+.039*sin(i*7.3+salt));
    for(let k=0;k<level.length-1;k++){
      skin(m,bump(i,k),bump(i+1,k),bump(i+1,k+1),bump(i,k+1),tint(col,.9+.045*k),'turf');
      if((i+3*k)%4===0){
        const [x,t,z]=bump(i,k+1);
        tuft(m,x,z,t-.038,.135+.035*(k%2),i+salt);
      }
    }
    const a=bump(i,level.length-1),b=bump(i+1,level.length-1),c=[.16*cos(salt),y+h,-.13];
    if(m.near)m.tri(a,b,c,col,TEX.clock,[uv(132,115),uv(245,115),uv(196,6)]);
    else m.tri(a,b,c,tint(col,.91));
  }
  if(!m.near)return;
  // Rail posts survive at varying heights. Only the indicated spans
  // retain a horizontal rail. Keep the gaps between posts traversable.
  const outer=r+p.gap;
  for(let i=0;i<24;i++){
    const a=i*PI/12,l=sin(i*12.954+salt),[x,,z]=at(a,outer,y);
    const high=rail.includes(i)||rail.includes((i+23)%24);
    const H=high ? .83+.063*l : .33+.18*l;
    m.frame(x,z,a,()=>{
      slab(m,0,0,y-.06,.235,.235,H+.055,tint(rock,.95+.11*l),.026);
      if(high)slab(m,0,0,y+H-.005,.199,.199,.114,rock,.054);
    });
    if(H>.47)m.rect(x,z,.21,.21,y+H);
    if(!rail.includes(i))continue;
    const b=a+PI/12,v=at(b,outer,y+.515),u=[x,y+.515,z];
    m.beam(u,v,.122,tint(rock,1.035),4);
    m.frame((x+v[0])*.5,(z+v[2])*.5,a+PI/24,()=>{
      m.rect(0,0,2*outer*sin(PI/24),.135,y+.62);
    });
  }
}
// Small chisel cuts round the corners of faces and shoulders. On the
// front face leave a distinct, flatter field for shallow carved relief.
function bevel(q,b=.18){
  return q.flatMap((v,i)=>{
    const n=q[(i+1)%4];
    return [mix(v,n,b),mix(v,n,1-b)];
  });
}
function carved(m,a,b,col,part='stone'){
  const u=bevel(a),v=bevel(b);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    skin(m,u[i],u[j],v[j],v[i],tint(col,i%2 ? .975 : 1),i?'stone':part);
  }
}
function wornTop(m,p,col){
  const a=bevel(p);
  for(let i=1;i<7;i++)m.tri(a[0],a[i],a[i+1],col);
}
function nose(m,a,b){
  const point=(t,k)=>mix(mix(a[0],a[1],.5+t),mix(b[0],b[1],.5+t),k);
  const q=point(0,.48);
  q[2]+=.048;
  const v=[point(-.092,.42),point(.092,.42),point(.061,.682),point(-.054,.682)];
  for(let i=0;i<4;i++)m.tri(v[i],v[(i+1)%4],q,i?rock:ash);
}

// Slim freestanding statues, some leaning slightly. The civil officials
// hold a tablet. The second pair in military dress clasp a lowered sword.
function official(m,x,z,y,military,salt){
  const h=(military?1.96:1.83)+.106*sin(salt),lean=.146*cos(salt+.52);
  m.frame(x,z,Math.sign(x)*(PI/2-.093),()=>{
    m.rect(0,0,.55,.48,y+h);
    const c=tint(lime,.95+.045*sin(salt*5));
    if(!m.near)return slab(m,0,0,y,.54,.46,h,c,.048);
    mat(m,0,0,y+.024,.68,.64,olive);
    slab(m,0,0,y-.046,.626,.544,.15,ash,.028);
    const section=(q,w,d,s=0)=>frame(lean*q,y+h*q,s,w,d);
    const foot=section(.048,.54,.453),waist=section(.38,.476,.406);
    const shoulder=section(.672,.56,.427),neck=section(.708,.36,.31,.018);
    const chin=section(.733,.383,.329,.073),brow=section(.891,.395,.376,.042);
    carved(m,foot,waist,tint(c,.89),'folds');
    carved(m,waist,shoulder,c,'sleeves');
    carved(m,shoulder,neck,tint(c,.92));
    carved(m,neck,chin,ash);
    carved(m,chin,brow,c,military?'guard':'civil');
    nose(m,chin,brow);
    // Chamfered sides of the head and raised hands cast their own shadows.
    for(const s of signs){
      slab(m,.802*lean+s*.19,.018,y+.753*h,.079,.092,.157,tint(c,.91),.014);
      const a=frame(.46*lean+s*.165,y+.417*h,.171,.194,.195);
      const b=frame(.59*lean+s*.075,y+.551*h,.224,.13,.146);
      band(m,a,b,tint(c,.93));
      skin(m,...b,c);
    }
    slab(m,.58*lean,.29,y+.485*h,.144,.08,.154,c,.015);
    if(military){
      slab(m,.31*lean,.247,y+.115*h,.102,.108,.388*h,tint(c,.9));
      slab(m,.498*lean,.274,y+.456*h,.303,.113,.079,ash);
      const cap=section(.935,.516,.49);
      carved(m,brow,cap,rock);
      const peak=section(1,.286,.275);
      carved(m,cap,peak,c);
      wornTop(m,peak,rock);
      slab(m,.917*lean,.021,y+h-.021,.142,.133,.098,ash,.024);
    }else{
      slab(m,.578*lean,.272,y+.545*h,.108,.071,.232,c,.012);
      const rim=section(.915,.471,.428),cap=section(1,.396,.35,-.038);
      carved(m,brow,rim,ash);
      carved(m,rim,cap,tint(c,.92));
      wornTop(m,cap,rock);
      for(const s of signs)slab(m,lean+s*.179,-.116,y+.898*h,.09,.147,.174,rock,.012);
    }
  });
}
function stoneAnimal(m,a,r,y,sheep,salt){
  const [x,,z]=at(a,r,y),col=tint(rock,1.03+.08*sin(salt));
  m.frame(x,z,a+PI+.09*sin(salt),()=>{
    m.rect(0,.048,.59,1.18,y+.84);
    if(!m.near)return slab(m,0,0,y,.58,1.08,.66,col,.088);
    mat(m,0,0,y+.023,.72,1.28,olive);
    slab(m,0,0,y-.025,.655,1.213,.16,ash,.026);
    const belly=frame(0,y+.135,-.06,.454,1.054),back=frame(0,y+.516,-.077,.621,.94);
    const top=frame(0,y+.63,-.114,.392,.714);
    carved(m,belly,back,tint(col,.9));
    carved(m,back,top,col);
    wornTop(m,top,col);
    for(const s of signs){
      slab(m,.177*s,.383,y+.12,.194,.412,.175,col,.039);
      slab(m,.229*s,-.314,y+.122,.173,.344,.322,col,.036);
    }
    const chest=frame(0,y+.303,.337,.473,.453);
    const jaw=frame(0,y+.517,.445,sheep ? .318 : .445,.357);
    const brow=frame(0,y+(sheep ? .86 : .787),.395,sheep ? .355 : .465,.392);
    carved(m,chest,jaw,tint(col,.94));
    carved(m,jaw,brow,lime,sheep?'sheep':'tiger');
    nose(m,jaw,brow);
    const cap=frame(0,brow[0][1]+.058,.366,.249,.25);
    carved(m,brow,cap,col);
    wornTop(m,cap,col);
    for(const s of signs)if(sheep){
      m.frame(.182*s,.365,s*PI/2,()=>{
        const tooth=(t,v)=>[.148*cos(t),y+.745+.144*sin(t),v];
        for(let i=0;i<6;i++){
          const p=i*PI/3,q=p+PI/3;
          skin(m,tooth(p,-.05),tooth(q,-.05),tooth(q,.083),tooth(p,.083),col);
          m.tri([0,y+.74,.035],tooth(p,.083),tooth(q,.083),rock);
        }
      });
    }else slab(m,.155*s,.318,y+.79,.112,.105,.123,col,.023);
  });
}

function post(m,x,z,y,style,salt){
  const oct=style==='oct',point=style==='point';
  const h=(oct?2.28:point?1.736:2.535)+.094*sin(salt),dx=.144*sin(salt*2);
  m.frame(x,z,0,()=>{
    m.rect(0,0,.425,.42,y+h);
    if(!m.near)return slab(m,0,0,y,.361,.368,h,lime,.029);
    mat(m,0,0,y+.022,.64,.635,olive);
    slab(m,0,0,y-.058,.56,.54,.234,rock,.052);
    if(oct){
      m.ring(0,0,.21,.21,y+.176,.172,.172,y+h-.164,lime,8);
      m.ring(0,0,.203,.203,y+h-.17,.12,.12,y+h,rock,8);
    }else{
      const a=frame(0,y+.176,0,.362,.363),b=frame(dx,y+h-.18,0,.334,.331);
      const c=frame(dx,y+h,.002,point ? .084 : .302,point ? .076 : .31);
      band(m,a,b,lime);band(m,b,c,rock);skin(m,...c,lime);
    }
  });
}

// The smaller lantern follows the 1.171 m section of figure 50. It has
// lotus petals on both capitals and a stone roof, not an electric light.
function lantern(m,x,z,y,scale){
  m.frame(x,z,0,()=>{
    m.rect(0,0,.68*scale,.68*scale,y+1.171*scale);
    if(!m.near)return slab(m,0,0,y,.56,.56,scale*1.17,lime,.044);
    const rings=[
      [0,.68],[.078,.68],[.108,.627],[.255,.449,'lotus'],
      [.298,.406],[.659,.392],[.805,.584,'petals'],[.849,.603],
      [.922,.603],[.949,.704],[.994,.76],[1.018,.76],[1.171,.178]
    ];
    for(let i=1;i<rings.length;i++){
      const section=([h,w])=>frame(0,y+h*scale,0,w*scale,w*scale);
      const a=section(rings[i-1]),b=section(rings[i]);
      band(m,a,b,i===8?dark:i===5?rock:i===10?ash:lime,rings[i][2]);
      if(i===rings.length-1)skin(m,...b,rock);
    }
  });
}
function table(m,x,z,y,w){
  m.frame(x,z,0,()=>{
    m.rect(0,0,w,1.03,y+.645);
    for(const s of signs)slab(m,.351*s*w,0,y-.03,.32,.837,.452,rock,.022);
    const a=frame(0,y+.422,0,w,1.03);
    skin(m,...a,dark);
    slab(m,0,0,y+.422,w,1.03,.223,lime,.028);
  });
}
// Three ledges step down along the burial axis. In the west grave of
// Myongrung the only remaining terrace ends in a single flight instead.
function terrace(m,back,front,width,y,low,stairs,salt,first){
  const w=width*.5,mid=(front+back)/2,depth=front-back;
  m.tread(0,mid,width,depth,y);
  if(!m.near){
    m.box(0,mid,width,depth,low,y,ash,0,1,1,tint(grass,.86));
    return;
  }
  const deck=frame(0,y,mid,width,depth);
  const base=frame(0,low,mid,width+.032,depth);
  skin(m,base[0],base[1],deck[1],deck[0],dark);
  const cols=Math.ceil(width/4.2),rows=Math.ceil(depth/4.5);
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    mat(m,(i+.5)*width/cols-w,back+(j+.5)*depth/rows,y,width/cols,depth/rows,
      tint(sod,.963+.061*sin(i*3.82+j*4.1+salt)));
  }
  // The broken side banks embrace the south-facing ashlar courses.
  for(const i of first?[1,2,3]:[1,3]){
    const j=(i+1)%4;
    const n=Math.ceil((i===2?width:depth)/2.74);
    const drift=(k,h)=>{
      const [x,,z]=mix(deck[i],deck[j],k/n);
      const a=sin(salt+4.62*k+i),b=cos(salt*4.7+2.08*k);
      const amount=h===0 ? 0 : h===1 ? .16+.061*a : (1.22+.16*a+.19*b)*(y-low);
      return [x+(i===1?amount:i===3?-amount:0),h===0?y:h===1?y-.21-.056*b:low,z-(i===2?amount:0)];
    };
    for(let k=0;k<n;k++){
      const a=drift(k,0),b=drift(k+1,0),c=drift(k+1,1),e=drift(k,1);
      const u=drift(k,2),v=drift(k+1,2);
      skin(m,e,c,b,a,ash);
      skin(m,u,v,c,e,tint(olive,1.076+.086*cos(k)),'turf');
      if(k===0){
        m.tri(a,e,base[i],olive);
        m.tri(e,u,base[i],olive);
      }
      if(k===n-1){
        m.tri(b,c,base[j],olive);
        m.tri(c,v,base[j],olive);
      }
      if(first&&k%3===1){
        const [x,h,z]=mix(e,u,.295);
        scrub(m,x,z,h,.493+.132*cos(salt+k+i),k+i);
      }
      const [x,h,z]=mix(c,v,.175);
      tuft(m,x,z,h,.39,k+salt);
    }
  }
  for(let row=0;row<2;row++){
    const n=Math.round(width/(row?1.235:1.638));
    const edge=i=>-w+width*i/n+(i&&i<n ? .143*sin(4.65*i+salt) : 0);
    for(let i=0;i<n;i++){
      const l=edge(i),r=edge(i+1),t=sin(5.216*i+1.75*row+salt);
      const h=y-(1-row)*.275-.03+.025*t;
      const z=front+.079+.026*t;
      const a=l+.017,b=r-.014;
      const col=tint(rock,.99+.114*t);
      // Deep grass and chips show between the staggered masonry beds.
      skin(m,[a,h-.26,z],[b,h-.26,z],[b-.025,h,z-.029],[a+.018,h,z-.029],col);
      skin(m,[a+.018,h,z-.029],[b-.025,h,z-.029],[b-.012,h+.026,front],[a,h+.026,front],lime);
    }
  }
  for(const x of stairs)for(let j=1;j<=2;j++){
    step(m,x,front+(j-.5)*.438,stairs.length===1?2.33:1.618,.438,y-j*.18,j===1?lime:rock);
  }
  for(let i=0;i<Math.ceil(width*1.3);i++){
    const x=.938*w*sin(i*13.27+salt),z=front-.23-.145*sin(9.527*i);
    if(stairs.some(t=>Math.abs(t-x)<1.22))continue;
    tuft(m,x,z,y,.172+.061*sin(i),i+salt);
    if(i%2===0&&Math.abs(x)<4.44){
      tuft(m,x,front+.341+.119*sin(i),y-.55,.277+.11*cos(3*i),salt-i);
    }
  }
  for(const s of signs){
    for(let i=0;i<Math.ceil(depth*1.5);i++){
      const t=i*2.4+salt;
      tuft(m,s*(w-.53-.45*sin(t)),back+(i+.32)*depth/Math.ceil(depth*1.5),y,
        .31+.11*cos(t*3.9),t);
    }
  }
}

function remnants(m,p,y){
  // Only footing stones remain at the sites of the wooden buildings
  // on the lower terraces. Keep the vestiges clear of the main stairs.
  const stone=(x,z,w,d,h=.142)=>{
    slab(m,x,z,y-.256,w,d,h+.256,rock,.04);
    m.tread(x,z,w,d,y+h);
  };
  switch(p.salt){
    case 1:
      for(const s of signs)stone(s*6.09,11.16,.816,.794);
      break;
    case 2:
      stone(.11,16.62,.812,.65);
      slab(m,.11,16.62,y+.142,.535,.307,.596,lime,.021);
      m.rect(.11,16.62,.54,.31,y+.75);
      break;
    case 3:
      stone(2.09,14.655,1.03,.73);
      break;
    case 4:
      for(const [x,z]of [[-5.11,15.89],[-1.97,16.13],[1.64,15.79],[5.13,16.02],[-4.51,20.02],[-2.02,19.68],[1.66,19.58]]){
        stone(x,z,.89,.677,.11+.051*cos(z));
      }
      break;
    case 6:
      stone(1.82,12.152,1.27,.52);
      break;
    case 7:
      for(const s of signs)for(const [x,z]of [[4.27,18.75],[1.51,19.16],[4.42,21.88],[1.68,22.2]])stone(s*x,z,.775,.68);
      for(let i=-2;i<=2;i++)stone(1.31*i,28.19,1.28,.513,.133+.024*cos(i));
      break;
    case 9:
      for(const s of signs){
        for(let i=-1;i<=1;i++)stone(i*.992,22.99+2.325*s,.959,.412);
        for(let i=0;i<4;i++)stone(s*1.342,21.39+1.073*i,.352,1.035);
      }
      break;
    case 10:
      for(let i=-1;i<=1;i++)stone(i*1.28,19.76,1.23,.46);
      break;
  }
}

function tomb(m,p){
  const {salt,r,y,width,ledges}=p,grade=y-.54*ledges.length;
  let back=-r-p.gap-1.75;
  for(const [i,[front,stair]] of ledges.entries()){
    const stairs=stair?[-stair,stair]:[0];
    terrace(m,back,front,width-i*.59,y-.54*i,grade-.88,stairs,salt+i,!i);
    back=front;
  }
  burialMound(m,y,p);
  for(const [angle,kind]of p.animals){
    stoneAnimal(m,angle*DEG,r+p.gap+.799,y,kind==='sheep',salt+angle);
  }
  for(const s of signs){
    if(p.posts){
      const [x,z,style]=p.posts;
      post(m,s*x,z,y,style,s*salt);
    }
    for(const [i,[x,z,costume]]of p.people.entries()){
      official(m,s*x,z,y-(i+1)*.54,costume==='military',salt*31+i+s*1.21);
    }
  }
  if(p.altar)table(m,...p.altar,y,p.salt===3?2.11:1.548);
  if(p.lamp)lantern(m,...p.lamp,y-.54,salt===7?1:1.315);
  if(p.marker){
    const [x,z]=p.marker;
    slab(m,x,z,y-.03,.68,.553,.204,ash,.029);
    slab(m,x,z,y+.174,.488,.21,.539,rock,.021);
    m.rect(x,z,.51,.24,y+.73);
  }
  if(!m.near)return;
  remnants(m,p,grade);
  for(const s of signs){
    for(let j=0;j<5;j++){
      const x=s*(2.95+.47*j),z=back+.665+.574*cos(2*j+salt);
      if((salt===5&&s===1)||(salt===2&&s===1))continue;
      tuft(m,x,z,grade-.044,.405+.153*sin(j+salt),j+s+salt);
    }
  }
  // Patches around the base interrupt the railing rhythm, as in the
  // photographs. There are no simulated fires or offerings at the tombs.
  for(let j=0;j<45;j++){
    const a=j*2.4+salt,[x,,z]=at(a,r+.391+.174*cos(j*1.31),y);
    tuft(m,x,z,y,.171+.097*sin(a*4),a);
    if(j%12===1&&z<0)scrub(m,x,z,y,.285+.081*cos(a),a);
  }
}

const tigers=(...angles)=>angles.map(a=>[a,'tiger']);
const pairs=angle=>[[48,'tiger'],[-48,'tiger'],[angle,'sheep'],[-angle,'sheep']];
const rail=(first,last)=>Array.from({length:last-first},(_,i)=>(i+first+24)%24);
function cemetery(m,plots){
  for(const {origin:[x,z,angle,offset],...p}of plots){
    m.frame(x,z,angle*DEG,()=>m.frame(0,offset,0,()=>tomb(m,p)));
  }
}

export function chillung(m){
  // In order along the ridge from the first tomb to the seventh.
  cemetery(m,[
    {salt:1,origin:[-221.652,-87.65,-6.3,-1.9],y:18.32,width:18.5,
      r:5.22,h:3.5,gap:1.31,rail:[7,18],animals:tigers(-89,-60,-30,30,60,89),
      ledges:[[7.156,6.83],[9.86,0],[12.68,0]],people:[[5.6,9.32]],marker:[.212,6.24]},
    {salt:2,origin:[-95.221,-35.082,12.77,-3.65],y:7.56,width:16.64,
      r:4.84,h:3.6,gap:1.004,carved:true,rail:[23,9,17],animals:tigers(-58,-30,22),
      ledges:[[6.418,0],[9.318,0],[13.531,0]],posts:[4.107,6.017,'square'],
      people:[[4.023,7.726],[4.039,11.36,'military']]},
    {salt:3,origin:[-59.909,-23.721,18.9,-4.3],y:4.88,width:16.143,
      r:3.83,h:2.605,gap:.752,carved:true,rail:[1,6,19],animals:pairs(128),turf:sod,
      ledges:[[7.62,5.802],[10.67,5.814],[14.08,0]],posts:[3.84,5.577,'oct'],
      people:[[3.748,8.533],[3.687,11.866]],altar:[.521,5.823],lamp:[.483,8.756]},
    {salt:4,origin:[0,0,-11.2,-3.36],y:.58,width:14.312,
      r:3.097,h:2.24,gap:.721,round:true,rail:[],animals:pairs(114),
      ledges:[[4.06,5.638],[6.68,5.53],[9.56,0]],posts:[4.178,3.085,'point'],
      people:[[4.02,4.713]]},
    {salt:5,origin:[110.323,86.702,12.86,-3.35],y:-14.64,width:16.829,
      r:4.796,h:3.7,gap:.921,carved:true,rail:[14,15],animals:tigers(-42,42),
      ledges:[[6.726,0],[10.145,0],[13.441,0]],posts:[4.149,5.832,'square'],
      people:[[3.829,7.61],[3.806,10.84,'military']]},
    {salt:6,origin:[125.707,120.653,9.8,-2.96],y:-22.34,width:13.89,
      r:2.94,h:2.8,gap:.771,rail:rail(0,24),animals:[],turf:olive,
      ledges:[[5.69,0],[8.04,0],[11.46,0]],posts:[2.63,4.361,'square'],
      people:[[2.505,6.324],[2.421,9.086]],altar:[.783,4.758]},
    {salt:7,origin:[315.815,107.461,-5.8,-6.4],y:-36.18,width:16.38,
      r:4.007,h:2.7,gap:.792,rail:rail(2,22),animals:[],turf:sod,
      ledges:[[8.519,0],[11.331,0],[15.007,0]],posts:[3.728,7.596,'square'],
      people:[[3.897,9.899],[3.808,12.917,'military']],altar:[.456,5.899],lamp:[.182,9.847]}
  ]);
}

export function myongrung(m){
  const animals=tigers(-128,-53,53,128);
  cemetery(m,[
    {salt:8,origin:[-36.094,-23.338,4.5,-1.2],y:4.76,width:16.18,
      r:4.147,h:2.811,gap:1.882,round:true,carved:true,rail:rail(10,14),animals,
      ledges:[[9.811,0]],people:[],marker:[.66,5.05],turf:sod},
    {salt:9,origin:[0,0,6.56,-5.1],y:.36,width:17.957,
      r:4.923,h:3.746,gap:1.317,carved:true,rail:rail(5,21),animals,
      ledges:[[8.41,6.931],[11.09,6.765],[14.44,0]],posts:[4.464,7.479,'square'],
      people:[[4.498,9.471],[4.441,12.438,'military']]},
    {salt:10,origin:[80.587,66.969,10.4,-3.86],y:-8.84,width:16.514,
      r:4.528,h:3.283,gap:1.195,carved:true,rail:[17,22],animals,
      ledges:[[8.1,0],[10.81,0],[14.78,0]],people:[[3.971,9.34],[3.979,12.112,'military']],
      marker:[0,7.562],turf:olive}
  ]);
}

// The pass runs through the arch at a lower level. The crown is fenced
// by broken stones on either side so that neither upper walkway assigns
// its height to pedestrians below. South and north runs end at grade.
const spring=1.77,opening=1.68,outside=2.126,deck=4.32,cheek=4.874,front=3.616;
function vault(m){
  const n=m.near?17:9;
  const v=(i,r,z)=>[r*cos(i*PI/n),spring+r*sin(i*PI/n),z];
  for(let i=0;i<n;i++){
    const cut=sin(i*2.34),keystone=i===(n-1)*.5;
    const inner=opening-(keystone ? .046 : 0),outer=outside+(keystone ? .075 : 0);
    for(const s of signs){
      const z=s*(front-.105),u=s*(front+.026*cut+(keystone ? .109 : .036));
      const a=v(i,opening,z),b=v(i+1,opening,z);
      const p=v(i,opening,z),q=v(i+1,opening,z);
      p[1]=q[1]=deck;
      skin(m,a,b,q,p,m.near?0x474642:granite);
      const f=.023;
      const e=v(i+f,inner,u),g=v(i+1-f,inner,u);
      const c=v(i+1-f,outer,u),d=v(i+f,outer,u);
      skin(m,e,g,c,d,tint(keystone?lime:rock,.985+.129*cut));
      skin(m,a,e,g,b,ash);
      if(m.near){
        skin(m,d,c,v(i+1,outside,z),v(i,outside,z),rock);
        skin(m,b,g,c,v(i+1,outside,z),dark);
      }
    }
    const runs=m.near?7:1;
    for(let j=0;j<runs;j++){
      const u=(1-2*j/runs)*(front-.105),z=(1-2*(j+1)/runs)*(front-.105);
      const shade=m.near ? .55+.39*(Math.abs(j-3)/3)+.078*sin(i*7.14+j*2.44) : .74;
      skin(m,v(i,opening,u),v(i,opening,z),v(i+1,opening,z),v(i+1,opening,u),tint(ash,shade));
    }
  }
  for(const s of signs){
    const x=s*opening;
    if(!m.near){
      const z=front-.105;
      skin(m,[x,-.17,-z],[x,-.17,z],[x,spring,z],[x,spring,-z],ash);
      for(const u of signs)skin(m,[x,-.17,z*u],[s*cheek,-.17,z*u],[s*cheek,deck,z*u],[x,deck,z*u],granite);
      continue;
    }
    // Deep reveals with paired rows of long granite blocks.
    for(let j=0;j<6;j++){
      const y=j*spring/6-.017,h=(j+1)*spring/6;
      const joins=j%2?[-3.51,-2.55,-1.33,.25,1.64,2.57,3.51]:[-3.51,-1.951,-.59,.703,1.87,3.51];
      for(let i=1;i<joins.length;i++){
        const z=joins[i-1],u=joins[i];
        const g=.565+.118*Math.abs(z+u)*.5+.085*sin(j+3.8*i);
        skin(m,[x,y,z],[x,y,u],[x,h,u],[x,h,z],tint(rock,g));
        if(j)skin(m,[x-.027*s,h-.032,z],[x-.027*s,h-.032,u],[x,h,u],[x,h,z],tint(rock,g*.64));
      }
    }
    for(const d of signs){
      const z=d*(front-.11),u=d*(front+.046);
      skin(m,[x,-.236,z],[s*cheek,-.236,z],[s*cheek,deck,z],[x,deck,z],dark);
      for(let j=0;j<5;j++){
        const l=j*spring/5-.008,h=(j+1)*spring/5-.014;
        const dx=.02*sin(j*7.41+d);
        const a=[x,l,u],b=[x+s*(outside-opening+dx),l,u],c=[b[0],h,u-.02*d],p=[x,h,u-.02*d];
        skin(m,a,b,c,p,tint(rock,1.04+.106*sin(j*3.62+s+d)));
        skin(m,a,p,[x,h,z],[x,l,z],ash);
        skin(m,p,c,[c[0],h+.03,z],[x,h+.03,z],lime);
      }
    }
  }
  m.rect(0,0,4.46,7.13,deck+.69,2.298);
  for(const s of signs){
    m.rect(s*(opening+2.237)/2,0,2.237-opening,7.174,deck);
    m.tread(s*(cheek+2.23)/2,0,cheek-2.23,7.067,deck);
  }
  mat(m,0,0,deck,cheek*2,7.066,olive);
  if(m.near){
    // Setts are kept under the foot of the arch and stop short of the
    // existing trail. Worn thresholds are intentionally almost flush.
    m.tread(0,0,opening*2,8.378,.052);
    m.box(0,0,opening*2,8.378,-.112,.038,0x857969,0,1,1,dark);
    for(let j=0;j<17;j++){
      const z=(j-8)*.492,n=3+(j%2);
      const edge=i=>i===0?-opening:i===n?opening:opening*(i*2/n-1)+.131*sin(i*3.373+j*2.18);
      for(let i=0;i<n;i++){
        const x=edge(i),u=edge(i+1),l=sin(i*2.15+j*7.26);
        const shade=.618+.418*Math.abs(z*.25)+.094*l;
        skin(m,...frame((x+u)*.5,.065+.005*l,z,u-x-.025,.463),tint(rock,shade));
      }
    }
  }
}

// A projecting stone, with an uneven chamfer, an exposed bed and a dark
// return. All terrain-following courses use the same metre-based joints.
function block(m,left,right,y,h,z,t,seed,light=1){
  const k=sin(seed*2.938),l=sin(seed*5.447),d=.074+.037*k;
  const a=[left+.018+.013*k,y+.017*l,z+d],b=[right-.022-.014*k,y-.018*k,z+d-.012*l];
  const c=[right-.039+.022*l,h-.055+.031*l,t+d-.013],e=[left+.044+.028*k,h-.043-.019*k,t+d-.021];
  const f=[right-.096+.036*k,h,t-.026],g=[left+.067,h+.021*l,t-.019];
  const col=tint(y<.6?0x918f87:granite,light*(1.065+.126*l+.108*k));
  skin(m,a,b,c,e,col);
  skin(m,e,c,f,g,tint(col,1.12));
  skin(m,b,[right,y,z-.074],[right-.039,h-.025,t-.073],c,tint(col,.725));
  if(k>.61){
    const q=mix(a,b,.176);
    q[2]+=.024;
    const u=up(mix(q,e,.36),-.048),v=mix(q,b,.276);
    u[2]+=.019;v[2]+=.025;
    m.tri(q,v,u,0x828266);
    if(l<-.57)tuft(m,u[0],u[2]+.014,u[1],.129,seed);
  }
}
function gateFront(m,s){
  // The faces of the arch are rings of wedge stones. Recess the adjacent
  // courses by a few centimetres at the spandrel to reveal their profile.
  m.frame(0,0,s>0?0:PI,()=>{
    for(const side of signs){
      const edge=y=>y<spring?outside:y>spring+outside?0:
        Math.sqrt(Math.max(0,outside*outside-(y-spring)**2));
      for(let j=0;j<13;j++){
        const y=j<6?j*.295:spring+(deck-spring)*(j-6)/7;
        const t=j<6?(j+1)*.295:spring+(deck-spring)*(j-5)/7;
        const x=edge(y),u=edge(t),seed=j+(s+side)*5.5;
        let left=Math.min(x,u),right=cheek;
        const count=Math.round((right-left)/.827);
        const stop=i=>i===0?left:i===count?right:left+(right-left)*i/count+.128*sin(seed+i*3.94);
        for(let i=0;i<count;i++){
          const a=stop(i),b=stop(i+1);
          block(m,side>0?a:-b,side>0?b:-a,y+.004,t-.009,
            front-.112+.056*(1-y/deck),front-.12+.051*(1-t/deck),i+seed,1.068);
        }
      }
    }
  });
}
function gateCheek(m,s){
  const x=cheek*s;
  for(const a of signs){
    const g=a*1.83,h=a*(front-.11);
    skin(m,[x,-.27,g],[x,-.27,h],[x,deck,h],[x,deck,g],m.near?dark:granite);
    if(m.near)m.frame(x,0,-s*PI/2,()=>{
      const l=Math.min(g*s,h*s),u=Math.max(g*s,h*s);
      for(let j=0;j<12;j++){
        const y=j*.36,p=(l+u)*.5+.17*sin(j*7.18);
        block(m,l,p,y,y+.36,0,-.019,j+s,.933);
        block(m,p,u,y,y+.36,0,-.014,j+a,.982);
      }
    });
  }
}

function crown(m){
  for(const s of signs){
    // Broken courses across the crown keep its narrowest part off limits.
    for(let i=0;i<8;i++){
      const z=-3.08+.88*i,t=.368+.15*sin(i*8.17+s);
      slab(m,s*1.886,z,deck-.039,.693,.847,.34,ash,.034);
      slab(m,s*(1.829+.074*cos(i+s)),z+.056,deck+.301,.654,.74,t,granite,.098);
      if(i%3===2)scrub(m,s*1.481,z-.29,deck+.165,.29,s+i);
      if(m.near)tuft(m,s*2.159,z+.238,deck+.287,t,i+s);
    }
    for(let j=0;j<8;j++){
      const x=-4.25+j*1.212,z=s*3.434,h=.201+.148*cos(j*2.34+s);
      slab(m,x,z,deck-.027,1.176,.424,h+.027,rock,.041);
      if(m.near&&h>.145)tuft(m,x+.442,z-.137*s,deck+h,.185,j-s);
    }
  }
}

// Folded clumps and uneven rings of leaves at the collapsed wall ends.
function scrub(m,x,z,y,r,salt){
  const n=m.near?7:5;
  const p=(i,t,h)=>{
    const a=i*TAU/n,w=r*(t+.113*sin(3*a+salt));
    return [x+w*cos(a),y+r*(h+.16*sin(4*a+salt)),z+w*sin(a)];
  };
  const col=[0x556639,0x68733e,0x486137,0x647d4c];
  for(let i=0;i<n;i++){
    const c=col[i%4],a=p(i,.95,.48),b=p(i+1,.95,.48);
    m.tri(a,b,[x+.21*r*cos(salt),y+1.21*r,z-.18*r],tint(c,1.068));
    m.face(p(i,.56,-.166),p(i+1,.56,-.166),b,a,tint(c,.74));
    if(m.near&&i%2===0)tuft(m,a[0],a[2],a[1]-.041,.34*r,salt+i);
  }
}

function curtain(m,s){
  // Two flights descend by different amounts to meet the saddle's grade.
  const run=s>0?23.06:18.47,steps=s>0?9:23,going=s>0?1.068:.728;
  const end=run+steps*going,width=3.79,half=width*.5;
  m.frame(0,0,s>0?0:PI,()=>{
    let prev=deck;
    for(let i=0;i<=steps;i++){
      const t=deck-i*.18,a=i?run+(i-1)*going:cheek,b=i?a+going:run;
      m.tread((a+b)*.5,0,b-a,width,t);
      if(i)skin(m,[a,t,-half],[a,t,half],[a,prev,half],[a,prev,-half],rock);
      const cols=i?1:5;
      for(let j=0;j<cols;j++){
        const x=a+(j+.5)*(b-a)/cols;
        if(i)skin(m,...frame(x,t,0,(b-a)/cols,width),tint(rock,.92+.092*sin(i*4.6)));
        else mat(m,x,0,t,(b-a)/cols,width,grass);
      }
      for(const d of signs){
        const outer=h=>d*(half+(.112*(deck-h)));
        skin(m,[a,-.27,outer(-.27)],[b,-.27,outer(-.27)],[b,t,outer(t)],[a,t,outer(t)],m.near?dark:granite);
        if(!m.near||i===0)continue;
        const n=Math.ceil((t+.25)/.382);
        m.frame(0,0,d>0?0:PI,()=>{
          for(let j=0;j<n;j++){
            const y=t-.369*(j+1),h=t-.369*j;
            block(m,d>0?a:-b,d>0?b:-a,y,h,Math.abs(outer(y)),Math.abs(outer(h)),d*i+j*13.13);
          }
        });
        const h=.265+.17*sin(i*.88+s+d);
        const offset=i%5===1 ? .15 : 0;
        slab(m,(a+b)*.5,d*(half-.21+offset),t-.057,going-.029,.517,h+.057,granite,.054);
        if(i%2)tuft(m,a+.127,d*(half-.45),t,.247+.127*cos(i*2.61),i+d);
      }
      prev=t;
    }
    if(!m.near)return;
    // Stagger the long beds along the western and eastern faces. The toe
    // is broader than the grassed walk on the crest.
    for(const d of signs){
      m.frame(0,0,d>0?0:PI,()=>{
        for(let j=0;j<12;j++){
          const a=d>0?cheek:-run,b=d>0?run:-cheek;
          const n=Math.round((b-a)/(.944+.13*sin(j*4.531+d)));
          const edge=i=>i===0?a:i===n?b:a+(b-a)*i/n+.151*sin(j*7.9+i*2.673+d);
          const y=.36*j,h=y+.36;
          const offset=t=>half+.112*(deck-t);
          for(let i=0;i<n;i++)block(m,edge(i),edge(i+1),y,h,offset(y),offset(h),j*3.871+i*7.48+s+d);
        }
      });
      const n=Math.floor((run-cheek)/.772);
      for(let i=0;i<n;i++){
        const w=(run-cheek)/n,x=cheek+w*(i+.5),z=d*(half-.18);
        const salt=3.63*i+d*2.5+s*.48;
        const h=.225+.194*sin(i+salt*.084);
        slab(m,x,z,deck-.015,w-.037,.47,h+.015,tint(granite,1+.145*cos(salt)),.038);
        if(h>.21&&i%4!==1)slab(m,x-.134,z,deck+h,w*.611,.376,.138+.075*cos(salt),ash,.051);
        tuft(m,x+.085,z-d*.281,deck,.176+.104*cos(i),salt);
        if(s<0||x<10){
          tuft(m,x,d*(half+.803),0,.417+.124*sin(salt),salt);
          if(i%4===1)scrub(m,x,d*(half+.86),0,.43+.167*cos(salt),salt);
        }
      }
    }
    for(let i=0;i<steps;i++){
      const x=run+(i+.5)*going,y=deck-.18*(i+1);
      for(const d of signs){
        const w=going*.64;
        skin(m,...frame(x,y+.021,d*.824,w,1.465),tint(ash,1.07+.121*sin(i*3.27+d)));
      }
    }
    // The final stones disappear into the natural rise instead of ending
    // the masonry in a freestanding vertical end wall.
    const y=s>0?2.52:0;
    for(let i=0;i<15;i++){
      const x=end+.31+i*.743,j=sin(i*4.1+s*2.44),h=.238+.114*j;
      const z=(i%2?1:-1)*(1.87+.344*j),t=y+(i>9 ? .134 : 0);
      slab(m,x,z,t-.41,.747,.713,h+.41,granite,.119);
      tuft(m,x,z-.439,t,.336,j*2.2);
    }
    for(let i=0;i<9;i++){
      const a=i*2.293*s;
      const x=end+1.24+3.28*sin(a),z=(i%2?1:-1)*(2.86+.49*cos(a));
      scrub(m,x,z,y,.577+.307*sin(3*a),i);
    }
  });
}

export function nulli(m){
  vault(m);
  for(const s of signs){
    gateCheek(m,s);
    if(m.near)gateFront(m,s);
    curtain(m,s);
  }
  crown(m);
  if(!m.near)return;
  for(const s of signs)for(const d of signs){
    for(let j=0;j<11;j++){
      const x=s*(2.43+.261*j),z=d*(3.91+.143*cos(j)+.097*sin(j*s));
      tuft(m,x,z,.014,.254+.15*cos(j*4.82),j*s+d);
    }
    scrub(m,4.796*s,3.778*d,0,.604,.48+s+d);
    scrub(m,2.873*s,3.751*d,0,.364,3+s+d);
    scrub(m,3.643*s,3.861*d,0,.473,4+2*s+d);
  }
}
