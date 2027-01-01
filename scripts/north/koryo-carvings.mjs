// Three approaches at Ryongtong and the inscribed stone near Hyonjong.
// The two gate monuments share the temple's existing floor elevations.
// Positions within the gate courts and by the royal tomb are estimates.
import { PI, TAU, sin, cos, mix, tint } from './model-kit.mjs';

const pair=[-1,1], stone=0xc5bca8, light=0xddd7c7, ash=0xa29888, ink=0x4d4a43;
const russet=0xad493d, pine=0x326454, tile=0x45484b, earth=0xb9a47f;
const patches={
  granite:[7,4,4,122,90], lichen:[7,132,4,252,90], marble:[7,4,100,122,191],
  shell:[7,132,100,252,191], cobble:[7,4,201,122,251], soil:[7,132,201,252,251],
  text:[8,4,4,121,155], etch:[8,132,4,251,79], title:[8,130,87,253,120],
  vine:[8,132,125,252,157], number:[8,2,164,35,253], post:[8,41,164,74,253],
  tablet:[8,80,164,113,253], curl:[8,121,165,252,189], bloom:[8,121,196,252,220],
  dragon:[8,121,227,252,252],
  underside:[9,4,4,251,48], ceramic:[9,4,58,124,114], frieze:[9,134,58,251,114],
  blossom:[9,4,123,78,194], grid:[9,88,123,159,194], bracket:[9,169,123,252,163],
  scroll:[9,169,173,252,195], plate:[9,2,202,114,254], wall:[9,122,204,251,252]
};
const uv={};
for(const [k,[cell,x,y,a,b]] of Object.entries(patches)){
  const px=n=>(n/256-.009)/.982;
  const p=(u,v)=>[px(u),1-px(v)];
  uv[k]=[cell,[p(x,b),p(a,b),p(a,y),p(x,y)]];
}
function face(m,a,b,c,d,key,color,spin=0){
  if(!m.near||!key)return m.face(a,b,c,d,color);
  const [cell,q]=uv[key];
  m.face(a,b,c,d,color,cell,spin?[q[spin],q[(spin+1)%4],q[(spin+2)%4],q[(spin+3)%4]]:q);
}
function front(m,x,z,w,y,h,key,c=0xffffff,spin=0){
  const a=x-w/2,b=x+w/2;
  face(m,[a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],key,c,spin);
}
function strip(m,x,z,w,d,y,key,c,spin=0){
  const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2;
  face(m,[a,y,r],[b,y,r],[b,y,l],[a,y,l],key,c,spin);
}
function sides(m,w,d,draw){
  for(let i=0;i<4;i++)m.frame(0,0,PI*i/2,()=>draw(i%2?d:w,(i%2?w:d)/2,i));
}
function slab(m,x,z,w,d,y,h,c,key='granite',surface=key){
  if(!m.near){
    m.box(x,z,w,d,y,h,c);
    return;
  }
  m.frame(x,z,0,()=>{
    sides(m,w,d,(size,t,i)=>front(m,0,t,size,y,h-y,key,tint(c,i%2?.96:1.04),i>1?2:0));
    if(surface!==false)strip(m,0,0,w,d,h,surface,tint(c,1.09));
  });
}

// Profiles of the hand-dressed blocks use unequal bevels at the top and foot.
// A profile point is [height, X radius, Z radius, Z offset].
function section(m,x,z,levels,n,c,angle=0,art=null,cap=true){
  const point=(i,[h,w,d=w,shift=0])=>{
    const a=angle+TAU*i/n;
    return [x+w*cos(a),h,z+shift+d*sin(a)];
  };
  for(let i=0;i<n;i++){
    for(let j=1;j<levels.length;j++){
      const a=levels[j-1],b=levels[j],tone=1+.045*cos(13*i+3*j);
      const u=point(i,a),v=point(i+1,a),w=point(i+1,b),p=point(i,b);
      if(!b[1])m.tri(v,u,p,tint(c,tone));
      else face(m,v,u,p,w,art,tint(c,tone),i%2?0:2);
    }
    const b=levels.at(-1);
    if(cap&&b[1])m.tri([x,b[0],z+(b[3]||0)],point(i+1,b),point(i,b),tint(c,1.06));
  }
}
function pebble(m,x,y,z,w,h,d,c,n=8,art){
  if(w<.13&&h<.092){
    section(m,x,z,[[y-h,w*.786,d*.76],[y+h*.217,w,d],[y+h,0]],5,c,PI/5,art);
    return;
  }
  section(m,x,z,[[y-h,w*.49,d*.49],[y-h*.42,w*.92,d*.91],
    [y+h*.19,w,d],[y+h*.78,w*.66,d*.67],[y+h,w*.29,d*.28]],n,c,PI/n,art);
}
function bevel(m,x,z,w,d,y,t,b,c,key){
  const corners=(w,d,r)=>{
    const u=w/2,v=d/2;
    return [[-u+r,v],[u-r,v],[u,v-r],[u,r-v],[u-r,-v],[r-u,-v],[-u,r-v],[-u,v-r]];
  };
  const a=corners(w,d,b),h=Math.min(b*.74,(t-y)*.41);
  const q=corners(w-h,d-h,b*.64);
  for(let i=0;i<8;i++){
    const j=(i+1)%8,p=(r,k,u)=>[x+r[k][0],u,z+r[k][1]];
    face(m,p(a,i,y),p(a,j,y),p(a,j,t-h),p(a,i,t-h),key,tint(c,i%2?.9:1));
    m.face(p(a,i,t-h),p(a,j,t-h),p(q,j,t),p(q,i,t),tint(c,1.07));
    m.tri([x,t,z],p(q,i,t),p(q,j,t),tint(c,1.1));
  }
}
function label(m,x,z,w,h,y,key,ang=0){
  if(!m.near)return;
  m.frame(x,z,ang,()=>{
    bevel(m,0,0,w*1.55,w*1.35,y-.06,y+.069,.036,stone,'granite');
    const d=.79*w;
    bevel(m,0,0,w,d,y+.069,y+h,.045,light,'granite');
    front(m,0,d/2+.023,w*.88,y+h*.17,h*.74,key);
    m.rect(0,0,1.29*w,1.24*w,y+h);
  });
}
function garden(m,x,z,w,d,y,color){
  m.turf(()=>strip(m,x,z,w,d,y,'soil',color));
  m.tread(x,z,w,d,y);
}

// The restored foot is visible in the 2007 south gate survey. The two
// square transverse holes continue through the shafts. At the top, each
// inboard edge is cut back by 11 cm over an 18 cm wide slot.
function upright(m,side,y){
  const inner=.36,outer=.57,high=y+4.47,l=.505;
  const arm=t=>side*(inner+(outer-inner)*t);
  const pt=(t,z,v)=>[arm(t),v,z];
  const cap=(t,z)=>high-Math.abs(z)*.12-.118*t;
  const top=(t,z)=>pt(t,z,cap(t,z));
  if(!m.near){
    m.box(arm(.5),0,.21,1.01,y-.078,high-.023,0x99998b);
    return;
  }
  const skin=(a,b,c,d,k=0)=>face(m,a,b,c,d,'lichen',tint(0xe6e5d8,1+.052*sin(k)),k%2?2:0);
  const bevel=.153,deep=l-.034;
  const edge=(s,t)=>pt(t,s*l,cap(t,s*l));
  const zones=[0,.915,1.095,3.58,3.76,4.03];
  for(let i=0;i<5;i++){
    const lo=y+zones[i],hi=y+zones[i+1],hole=i%2,r=.092;
    for(const s of pair){
      const z=l*s;
      skin(pt(bevel,z,lo),pt(1-bevel,z,lo),pt(1-bevel,z,hi),pt(bevel,z,hi),i);
      for(const t of [0,1]){
        const q=t?1-bevel:bevel;
        skin(pt(t,deep*s,lo),pt(q,z,lo),pt(q,z,hi),pt(t,deep*s,hi),i+t);
      }
      if(!hole)continue;
      const a=pt(0,s*r,lo),b=pt(1,s*r,lo),c=pt(1,s*r,hi),d=pt(0,s*r,hi);
      m.face(a,b,c,d,ink);
      const v=s===1?hi:lo;
      m.face(pt(0,-r,v),pt(1,-r,v),pt(1,r,v),pt(0,r,v),s===1?0x4d4941:0x827a6a);
    }
    for(const t of [0,1]){
      const ranges=hole?[[-deep,-r],[r,deep]]:[[-deep,deep]];
      for(const [a,b] of ranges){
        if(hi-lo>1.8){
          const mid=(hi+lo)*.5;
          skin(pt(t,a,lo),pt(t,b,lo),pt(t,b,mid),pt(t,a,mid),i+5);
          skin(pt(t,a,mid),pt(t,b,mid),pt(t,b,hi),pt(t,a,hi),i+3);
        }else skin(pt(t,a,lo),pt(t,b,lo),pt(t,b,hi),pt(t,a,hi),i+1);
      }
    }
  }
  const low=y+4.03,slot=11/21;
  for(const s of pair){
    const a=s*deep,b=s*.09;
    skin(pt(bevel,s*l,low),pt(1-bevel,s*l,low),edge(s,1-bevel),edge(s,bevel),5);
    for(const t of [0,1]){
      const q=t?1-bevel:bevel;
      skin(pt(t,a,low),pt(q,s*l,low),edge(s,q),top(t,a),4);
    }
    m.face(top(0,a),top(1,a),edge(s,1-bevel),edge(s,bevel),0xa29e8c);
    for(const [t,p,q] of [[0,a,b],[1,a,0],[slot,b,0]])
      skin(pt(t,p,low),pt(t,q,low),top(t,q),top(t,p),7);
    skin(pt(0,b,low),pt(slot,b,low),top(slot,b),top(0,b));
    m.face(top(0,a),top(0,b),top(1,b),top(1,a),stone);
    m.face(top(slot,b),top(slot,0),top(1,0),top(1,b),ash);
  }
  m.face(pt(0,-.09,low),pt(slot,-.09,low),pt(slot,.09,low),pt(0,.09,low),ink);
  for(let n=0;n<28;n++){
    const h=y+.166+n*.149,r=.037+.033*sin(n*1.56)**2,z=.248*sin(n*17);
    if(Math.abs(h-y-1)<.2||Math.abs(h-y-3.67)<.2)continue;
    const a=[arm(1)+side*.021,h,z];
    const c=n%3?0x828273:0xb0b09a;
    for(let j=0;j<5;j++){
      const v=i=>[a[0],a[1]+r*cos(i*TAU/5),z+r*.86*sin(i*TAU/5)];
      m.tri(a,v(j),v(j+1),c);
    }
  }
}
export function ryongpost(m){
  // Slightly north of the patch centre, clear of the temple's old box hedge.
  m.frame(0,-.223,0,()=>shafts(m));
  grove(m,[[-5.421,-4.23,-.59,5.329,true],[-5.36,-1.39,-.76,5.224]],11);
}
function shafts(m){
  garden(m,0,0,4.87,3.06,.039,0x8a8b4e);
  if(!m.near)m.box(0,0,3.23,1.84,0,.693,stone);
  else{
    const x=[-1.462,-.944,.915,1.462];
    for(let i=0;i<3;i++){
      slab(m,(x[i]+x[i+1])*.5,0,x[i+1]-x[i]-.025,1.54,.035,.502,
        i===1?0xe0d9c7:0xc6bcaa,'granite',false);
    }
    bevel(m,0,0,3.23,1.84,.5,.693,.071,0xa8a498,'lichen');
    for(const s of pair){
      bevel(m,s*.465,0,.315,1.105,.656,.724,.041,0x736e60,'granite');
      for(let j=0;j<7;j++){
        const x=1.078*cos(4.37*j+s),z=s*(.958+.059*(j%3));
        pebble(m,x,.053,z,.111,.051,.073,0x969171,5);
      }
    }
    m.rect(0,0,3.23,1.84,.7);
  }
  for(const s of pair){
    upright(m,s,.708);
    m.rect(.465*s,0,.21,1.01,5.178);
  }
  label(m,2.07,.459,.193,.865,.039,'post',.063);
}

// A shallow four-sided cap with lifted corners. Taegak retains a row of
// square-cut rafter ends below it. Kwangthong has a small gable at each end.
function stoneCap(m,z,y,w,d,height,old){
  const c=old?0x9e998e:0xbdb49c;
  const n=m.near?10:2;
  function wing(t,k){
    const a=t*2-1,h=y+height*(.09+.26*a**4);
    if(k===0)return [a*w*.474,h-.029,d*.457];
    if(k===1)return [a*w*.5,h+height*.27,d*.5];
    if(k===2)return [a*w*.39,y+height*(.81+a*a*.057),old?.003:.084];
    return [a*w*.478,h-height*.21,d*.44];
  }
  m.frame(0,z,0,()=>{
    for(const s of pair)m.frame(0,0,s===1?0:PI,()=>{
      for(let i=0;i<n;i++){
        const a=i/n,b=(i+1)/n;
        for(const [u,v,tone] of [[0,1,.87],[1,2,1.04]]){
          face(m,wing(a,u),wing(b,u),wing(b,v),wing(a,v),'granite',tint(c,tone));
        }
        const p=wing(a,0),q=wing(b,0);
        m.face(p,q,[q[0],y-.062,d*.118],[p[0],y-.062,d*.118],tint(c,.64));
      }
      const p=wing(1,0),u=wing(1,1),v=wing(1,2),r=wing(1,3);
      const back=([x,h,a])=>[x,h,-a];
      m.face(p,back(p),back(u),u,tint(c,.85));
      m.face(p,r,back(r),back(p),tint(c,.77));
      if(old)m.tri(u,back(u),[v[0],v[1],0],c);
      else{
        const a=[w*.466,y+height*.815,0];
        m.face(u,[u[0],y+height*.39,.123],a,v,tint(c,.95));
        m.face(back(u),back(v),a,[u[0],y+height*.39,-.123],tint(c,.92));
        m.face([u[0],y+height*.39,.123],[u[0],y+height*.39,-.123],
          [v[0],y+height*.75,-.12],[v[0],y+height*.75,.12],tint(c,.78));
        m.tri([u[0],y+height*.39,.123],a,[u[0],y+height*.39,-.123],c);
      }
      if(!m.near)return;
      const count=old?28:18;
      for(let j=0;j<count;j++){
        const a=(j+.5)/count,p=wing(a,0);
        if(old)m.box(p[0],.318*d,.054,.285*d,p[1]-.049,p[1]+.006,tint(c,.74));
        else m.box(p[0],.368*d,.072,.192*d,p[1]-.043,p[1]+.002,tint(c,.85));
      }
      for(let i=0;i<9;i++){
        const a=(i-4)*d/10;
        m.box(w*.411,a,.118*w,.053,y-.052,y+.008,tint(c,.83));
      }
    });
    if(!old)slab(m,0,0,w*.816,.135,y+height*.72,y+height,c);
    else strip(m,0,0,w*.75,.075,y+height*.822,'granite',c);
  });
}

function carapace(m){
  // The surviving top is smooth and the rim hangs over the four feet.
  const n=32;
  const profile=[[.208,.927,1.072],[.324,.991,1.138],[.417,1.127,1.287],
    [.509,1.165,1.283],[.563,1.081,1.189],[.759,1.002,1.119],
    [.889,.923,.955],[.983,.817,.824],[1.03,.64,.48]];
  const point=(i,j)=>{
    const a=i*TAU/n,[h,w,d]=profile[j];
    const t=sin(a),u=cos(a),pair=v=>Math.sign(v)*Math.abs(v)**.727;
    const lip=j<5?.048*cos(a*5-.28)+.018*sin(a*11):.016*cos(a*3.4);
    const fore=t>0?.282*Math.exp(-6.99*u*u):0;
    return [w*pair(u),h+lip,-.282+d*pair(t)-fore];
  };
  for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){
    const p=point(i,j),q=point(i+1,j),a=point(i,j-1),b=point(i+1,j-1);
    const tone=[0,.699,.75,1.03,1.021,.919,.948,1,1.02][j];
    const [cell,v]=uv.shell;
    const pick=(n,u)=>[v[0][0]+(v[1][0]-v[0][0])*n/8,
      v[0][1]+(v[3][1]-v[0][1])*[0,.14,.224,.284,.367,.62,.773,.885,1][u]];
    const t=i%8;
    m.face(b,a,p,q,tint(0xd8cbb5,tone+.024*sin(i*1.29)),cell,
      [pick(t+1,j-1),pick(t,j-1),pick(t,j),pick(t+1,j)]);
    if(j===profile.length-1)m.tri([0,1.039,-.282],q,p,stone);
  }
  for(const s of pair)for(const t of pair){
    const u=.784*s,v=t>0?.59:-1.042;
    section(m,u,v,[[.155,.255,.266],[.238,.26,.266],[.398,.218,.225],[.549,.18,.156]],10,0xbcb09c,0,'granite');
    m.frame(u,v,t===1?.45*s:s*2.63,()=>{
      for(let i=-2;i<=2;i++){
        const x=i*.088,h=.279+.054*cos(i*.88),z=.218-.021*i*i;
        section(m,x,z,[[.152,.045,.119],[.197,.047,.119],[h,.038,.066,-.03],
          [h+.049,.027,.036,-.083]],6,tint(0xbfb49e,.918+.048*i),0,'granite');
      }
    });
  }
  // Rear profile and throat. The V-shaped ridges belong to the throat,
  // with a smooth web into the shell below the cheek and a broad lower jaw.
  const throat=[[.164,.541,.447,.953],[.339,.478,.466,.931],[.478,.431,.445,.902],
    [.877,.342,.401,.914],[1.075,.323,.389,.915],[1.243,.294,.329,.917],
    [1.392,.201,.231,.928]];
  const ring=(t,j)=>{
    const [h,w,d,v]=throat[j];
    return [w*sin(t),h+.042*(j>0&&j<5?1:0)*sin(t)**2,v+d*cos(t)];
  };
  for(let j=1;j<throat.length;j++)for(let i=0;i<18;i++){
    const a=i*TAU/18,b=(i+1)*TAU/18;
    face(m,ring(a,j-1),ring(b,j-1),ring(b,j),ring(a,j),'granite',
      tint(0xc8baa5,1+.035*cos(i*2.384)),(j+i)%4);
  }
  for(let j=0;j<5;j++){
    const h=.443+j*.101,u=(h-.478)/.399,w=.431-.089*u,d=.445-.044*u;
    for(let i=0;i<8;i++){
      const p=(n,dz,dy)=>{
        const a=(n-4)*.217;
        return [sin(a)*w,h+.116*Math.abs(sin(a))+dy,.902+.012*u+d*cos(a)+dz];
      };
      m.face(p(i,-.029,-.014),p(i+1,-.029,-.014),p(i+1,.018,.013),p(i,.018,.013),0x978970);
      m.face(p(i,.018,.013),p(i+1,.018,.013),p(i+1,-.018,.039),p(i,-.018,.039),0xad9e87);
    }
  }
  for(let i=0;i<10;i++){
    const p=(v,d)=>[d*cos(PI*v/10),.221+d*sin(PI*v/10)*.786,1.423-.068*cos(PI*v/10)**2];
    m.face(p(i,.156),p(i+1,.156),p(i+1,.209),p(i,.209),0x958b7b);
  }
  // The snout angles upwards. Give both sides a swept jaw and brow.
  const contour=[[0,1],[.46,.953],[.69,.766],[.817,.122],[.976,-.314],[.804,-.727],[0,-1]];
  const skull=[
    [.953,.193,.277,1.171,.026],[.997,.292,.376,1.184,.059],
    [1.061,.328,.393,1.199,.062],[1.094,.302,.374,1.207,.063],
    [1.128,.347,.405,1.193,.057],[1.204,.373,.408,1.191,.058],
    [1.291,.344,.351,1.135,.038],[1.408,.289,.263,1.056,-.053],
    [1.437,.202,.168,.988,-.082]];
  for(const s of pair){
    const pt=(i,j)=>{
      const [h,w,d,z,incline]=skull[j],[x,v]=contour[i];
      return [s*w*x,h+v*incline-.055*x*x+.008*x*s,z+v*d];
    };
    for(let i=0;i<6;i++)for(let j=1;j<skull.length;j++){
      const tone=[0,.764,.893,.653,.976,1,1.028,.964,1.104][j];
      face(m,pt(i,j-1),pt(i+1,j-1),pt(i+1,j),pt(i,j),'granite',
        tint(0xc6bba4,tone+.042*cos(i*13.7)),(i+j)%4);
      if(j===1)m.tri(pt(i,0),pt(i+1,0),[0,.953,1.137],0x978975);
      if(j===8)m.tri(pt(i+1,j),pt(i,j),[0,1.427,.985],0xb1a993);
    }
    pebble(m,.293*s,1.126,1.062,.129,.165,.198,0xcdbda8,8,'granite');
    const cheek=(i,u)=>{
      const [x,h,z]=pt(i,[0,2,2,3,4,6][i]);
      const wide=i>1&&i<5;
      return [x+s*(u===1&&wide?.034:-.025),h+(u-1)*(wide?.044:.025),z];
    };
    for(let i=1;i<=4;i++)for(let u=0;u<2;u++){
      m.face(cheek(i,u),cheek(i+1,u),cheek(i+1,u+1),cheek(i,u+1),u?0xbfb297:0x958a77);
    }
    pebble(m,.246*s,1.289,1.18,.096,.077,.137,0xd4c9b2,7,'granite');
    pebble(m,.293*s,1.306,1.257,.044,.034,.057,0x8c8071);
    pebble(m,.218*s,1.361,1.146,.125,.073,.156,0xbeb39e,8,'granite');
    pebble(m,.128*s,1.309,1.488,.121,.076,.109,0xc4b8a0,8,'granite');
    pebble(m,.135*s,1.342,1.563,.043,.036,.048,0x8e8373);
    for(let i=0;i<3;i++){
      const x=s*(.287+.025*(i%2));
      section(m,x,.956-.084*i,[[.899,.089,.085],[1.103,.111,.099,.036],
        [1.264-.045*i,.069,.071,-.039],[1.319-.046*i,.023,.036,-.088]],7,0xbfb39f,0,'granite');
    }
  }

}

// The front, side and reverse are visible after the 2005 rebuilding.
// The black stone has an incised upper panel and long weathering lines.
export function taegak(m){
  grove(m,[[22.09,-.93,-.68,6.571],[22.58,3.19,-.84,5.93,true],
    [24.1,-5.64,-.38,5.968],[21.72,7.23,-.92,5.174]],8);
  garden(m,0,.054,4.32,4.37,.042,0x789042);
  if(!m.near){
    m.box(0,0,2.36,3.02,0,.214,ash);
    section(m,0,-.273,[[.197,1.188,1.26],[.625,1.137,1.181],[1.16,.861,.758]],8,stone);
    section(m,0,1.012,[[.18,.43,.421],[1.22,.41,.506],[1.384,.32,.29]],6,stone);
    m.box(0,-.27,1.56,.252,1.107,4.059,0x494949);
    m.box(0,-.27,2.14,.915,4.033,4.32,0x837e71);
    return;
  }
  bevel(m,0,.081,2.81,3.441,.036,.097,.087,0xa79c85,'granite');
  bevel(m,0,0,2.36,3.02,.094,.208,.074,0xbeb2a2,'granite');
  carapace(m);
  bevel(m,0,-.27,1.917,.781,.932,1.164,.068,0xc0b39c,'granite');
  m.frame(0,-.27,0,()=>{
    const h=1.164,t=h+2.9;
    for(const s of pair)m.frame(0,0,s===1?0:PI,()=>{
      front(m,0,.136,1.56,h,t-h,'text',s===1?0xe5e4da:0xcccac4,s===1?0:2);
      if(s===1)front(m,0,.159,1.476,t-.385,.327,'title');
      front(m,0,.156,1.506,h+.106,.027,null,0x555251);
      front(m,0,.162,1.516,t-.77,.028,null,0x514e49);
      for(const x of [-.747,.747])front(m,x,.159,.031,h+.122,2.372,null,0x5a544d);
      for(const a of [-.478,-.447,.51])
        front(m,a,.155,.026,h+.684,1.003+.32*cos(a*132),null,0x605c59);
      m.frame(0,0,PI/2,()=>front(m,0,.78,.272,h,t-h,'marble',0xaaa59c,1));
    });
    slab(m,0,0,1.75,.495,t-.024,t+.044,0x8a8372);
  });
  stoneCap(m,-.27,4.098,2.129,.994,.222,true);
  label(m,-1.731,1.011,.208,.894,.042,'tablet',-.083);
  m.tread(0,.081,2.81,3.44,.097);
  m.rect(0,-.272,2.257,2.331,1.115);
  m.rect(0,1.181,.901,.849,1.462);
  m.rect(0,-.27,1.709,.518,4.32);
}

// Pitched granite coping, wide grey marble slab and plant ornament.
// The account of the 1377 stele gives a 2.09 by 1.44 by .38 m body.
function wideStone(m){
  if(!m.near){
    m.box(0,0,2.81,1.52,0,.161,stone);
    m.box(0,0,2.42,.94,.114,.431,ash);
    m.box(0,0,2.09,.38,.39,1.87,0xdcdad2);
    m.box(0,0,2.49,1.02,1.827,2.18,ash);
    return;
  }
  bevel(m,0,0,2.836,1.519,.012,.151,.067,0xc2baac,'granite');
  bevel(m,0,0,2.472,.942,.146,.231,.065,ash,'granite');
  bevel(m,0,0,2.322,.916,.209,.352,.059,0xc1baac,'granite');
  bevel(m,0,0,2.264,.731,.347,.43,.061,0xc9c0b2,'granite');
  const t=1.87;
  for(const s of pair)m.frame(0,0,s===1?0:PI,()=>{
    front(m,0,.191,2.09,.429,1.282,'marble',0xf6f6f1);
    face(m,[-1.045,1.711,.191],[1.045,1.711,.191],[.974,t,.191],[-.974,t,.191],
      'marble',0xf6f6f1);
    front(m,0,.212,1.929,.887,.882,'etch',0xf8f9fa,s===1?0:2);
    front(m,0,.213,1.991,1.778,.049,'vine',0xe3dfd7);
    front(m,0,.214,1.99,.811,.06,'vine',0xe4ded5,2);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.497;
      front(m,x,.214,.448,.498,.287,'bloom',tint(0xbababe,.94+.035*i));
      for(const j of pair){
        front(m,x,.238,.432,.635+.139*j,.024,null,0xc3beb8);
        front(m,x+j*.208,.238,.023,.508,.276,null,0xc6c3bd);
        const a=x+j*.098;
        for(let k=0;k<6;k++){
          const angle=k*TAU/6;
          const point=(d,r)=>[a+d*cos(angle)-r*sin(angle),.644+d*sin(angle)+r*cos(angle),.242];
          m.face(point(.024,.012),point(.062,.029),point(.095,0),point(.062,-.029),0xc1bfb9);
        }
      }
    }
    m.frame(0,0,PI/2,()=>{
      front(m,0,1.045,.382,.429,1.282,'marble',0xd9d8d0);
      front(m,0,1.066,.315,.506,1.178,'dragon',0xe8e4dd,1);
      face(m,[-.191,1.711,1.045],[.191,1.711,1.045],[.191,t,.974],[-.191,t,.974],
        'marble',0xd9d8d0);
    });
  });
  bevel(m,0,0,2.142,.612,1.854,1.92,.05,ash,'granite');
  stoneCap(m,0,1.918,2.53,.973,.292,false);
  m.rect(0,0,2.836,1.52,2.21);
}
function fence(m){
  const c=0x49617a;
  for(const s of pair){
    m.frame(0,0,s===1?0:PI,()=>{
      for(const x of [-1.81,0,1.81])m.box(x,1.116,.067,.073,.022,.962,c);
      m.rect(0,1.116,3.68,.088,.966);
      if(!m.near){
        m.box(0,1.116,3.6,.049,.283,.71,c);
        return;
      }
      m.box(0,1.103,3.615,.045,.703,.755,0x344a5e);
      m.box(0,1.103,3.615,.045,.249,.296,0x33485c);
      for(let i=-13;i<=13;i++){
        if(!i)continue;
        const x=i*.13;
        m.box(x,1.137,.044,.041,.171,.858,0x486a82);
        section(m,x,1.137,[[.858,.031],[.904,0]],4,0x627887,PI/4);
      }
    });
    m.frame(0,0,s*PI/2,()=>{
      m.rect(0,1.81,2.191,.079,.966);
      for(const h of [.248,.69])m.box(0,1.8,2.199,.038,h,h+.045,c);
      if(m.near)for(let i=-7;i<=7;i++){
        m.box(i*.137,1.83,.041,.044,.174,.856,0x486a82);
        section(m,i*.137,1.83,[[.856,.031],[.903,0]],4,0x627887,PI/4);
      }
    });
  }
}

function tree(m,x,z,y,h,id,needles=false){
  const bark=id%2?0x614638:0x6c5b42,r=h*.023;
  const wood=[[x,y-.38,z],[x+.187*sin(id),y+h*.36,z+.134*cos(id)],
    [x+.24*cos(id),y+h*.674,z-.211*sin(id)],[x+.063,y+h*.936,z+.122]];
  const at=(a,t,u,v)=>[a[0]+cos(t)*u,a[1]+v,a[2]+sin(t)*u];
  m.rect(x,z,2.22*r,2.22*r,y+h*.385);
  if(!m.near){
    m.beam(wood[0],wood[2],r*1.8,bark);
    const cone=()=>section(m,x,z,[[y+h*.403,h*.186],[y+h*.728,h*.227],[y+h,0]],
      5,needles?0x2f5738:0x6d833f,id);
    if(needles)cone();else m.foliage(cone);
    return;
  }
  for(let i=0;i<3;i++)m.beam(wood[i],wood[i+1],r*(1.86-i*.39),bark,6);
  for(let i=0;i<7;i++){
    const a=2.39*i+id*.851,w=h*(.192+.027*cos(i+id));
    const p=mix(wood[1],wood[2],i*.14),q=at(p,a,w*.58,h*.107);
    const k=at(q,a+.253*sin(i),w*.45,h*(needles?.028:.144));
    m.beam(p,q,r*.84,bark);
    m.beam(q,k,r*.56,bark);
    for(const s of pair){
      const d=at(k,a+s*.82,h*.086,h*(needles?.052:.103));
      m.beam(k,d,r*.356,bark,3);
    }
    const leaf=()=>{
      const col=needles?[0x33512e,0x25482c,0x3b592e][(i+id)%3]:[0x638342,0x86914b,0x748747][(i+id)%3];
      const t=(needles?.116:.152)*h;
      section(m,k[0],k[2],[[k[1]-.67*t,w*.305],[k[1]-.073*t,w*.794],
        [k[1]+.68*t,w*.641],[k[1]+1.177*t,w*.244]],6,col,a);
    };
    if(needles)leaf();else m.foliage(leaf);
  }
  if(needles)section(m,x,z,[[y+.73*h,.12*h],[y+.807*h,.175*h],[y+h,0]],7,0x496946,id);
}

// Thin trees at the back of the two clearings. Keep sparse winter twigs
// on deciduous trees and limit the small silhouettes beyond the near range.
function grove(m,points,seed){
  for(const [i,[x,z,base,h,ever]] of points.entries()){
    const n=seed+i,bark=n%3?0x5f4939:0x544338;
    const r=h*.017,a=n*2.198,bow=.032*h;
    const at=t=>[x+bow*sin(a+t),base+h*t,z+bow*cos(a+t)];
    const begin=[x,base-.653,z],middle=at(.417),high=at(.82);
    m.rect(x,z,2.58*r,2.58*r,base+.396*h);
    const green=ever?0x466038:n%2?0x64803e:0x809449;
    if(!m.near){
      if(i%2===1)continue;
      m.beam(begin,high,2*r,bark,3);
      const cone=()=>section(m,high[0],high[2],[[base+.49*h,h*.241],
        [base+h*.78,h*.287],[base+h,0]],5,green,a);
      if(ever)cone();else m.foliage(cone);
      continue;
    }
    m.beam(begin,middle,r*1.953,bark,5);
    m.beam(middle,high,r*1.148,bark);
    for(let j=0;j<4;j++){
      const t=a+j*2.413,w=h*(.192+.043*sin(2*a+j))*(j===3?.53:1);
      const p=mix(middle,high,j*.262);
      const q=[p[0]+w*cos(t),p[1]+h*(.134+.017*j),p[2]+w*sin(t)];
      m.beam(p,q,r*.777,bark,3);
      const d=[q[0]+r*3.1*cos(t-.65),q[1]+h*.084,q[2]+r*3.1*sin(t-.65)];
      m.beam(q,d,r*.386,bark,3);
      const rad=h*(.195+.026*sin(j+a)),height=h*(ever?.15:.206);
      const canopy=()=>section(m,q[0],q[2],[[q[1]-.48*height,.354*rad,rad*.418],
        [q[1]+.133*height,rad,rad*.943],[q[1]+height,.422*rad,rad*.617]],5,
        tint(green,.86+.07*j+.119*cos(a)),a+.876*j);
      if(ever)canopy();else m.foliage(canopy);
    }
  }
}

function fieldWall(m,x,z,w,y,h,angle=0){
  m.frame(x,z,angle,()=>{
    m.rect(0,0,w,.41,y+Math.max(.57,h));
    if(!m.near){
      m.box(0,0,w,.433,y-.16,y+h,ash);
      return;
    }
    slab(m,0,0,w,.38,y-.11,y+h-.189,0x958a78,'wall');
    const count=Math.round(w/.51);
    for(let i=0;i<count;i++){
      const u=(i+.5)*w/count-w*.5,top=h+y+.034*cos(i*.845);
      for(let row=0;row<2;row++){
        const c=tint(0x988b76,1+.114*cos(7*i+2*row));
        const t=row?top:y+.465*h+.081*sin(i*36);
        const b=row?y+.459*h+.082*sin(i*36):y-.067;
        const dx=.072*sin(i*13),l=u-.475*w/count,r=u+.479*w/count,a=.245+.031*cos(row+i);
        face(m,[l+dx,b,a],[r,b,a],[r-dx,t-.029,a+.019],[l,t,a],'granite',c);
        m.face([r,b,a],[r,b,.17],[r,t-.029,.17],[r-dx,t-.029,a+.019],tint(c,.688));
        m.face([l+dx,b,.17],[l+dx,b,a],[l,t,a],[l,t,.17],tint(c,.75));
      }
      bevel(m,u,0,w/count-.057,.493,top-.089,top+.038,.049,tint(stone,.85+.076*sin(i*1.28)),'granite');
    }
  });
}

function steps(m,x,start,width,count,run,y,low,trim=true){
  const rise=(y-low)/count;
  if(!m.near){
    const l=x-width/2,r=x+width/2,b=start+run*count;
    m.face([l,y,start],[r,y,start],[r,low,b],[l,low,b],light);
    for(const u of [l,r])m.face([u,y-3.2,start],[u,y,start],[u,low,b],[u,low-2.5,b],ash);
    return;
  }
  for(let i=0;i<count;i++){
    const h=y-(i+1)*rise,a=start+i*run,b=a+run;
    // The landing ends at start. Each riser is flush with the preceding tread.
    m.tread(x,(a+b)*.5,width,run,h);
    strip(m,x,(a+b)*.5,width,run,h,'granite',tint(light,.993+.048*sin(i+3.3)));
    front(m,x,a,width,h,rise,'granite',tint(stone,.946+.058*cos(i*2.617)));
    for(const s of pair){
      const u=x+s*width/2;
      m.face([u,h-2.54,a],[u,h-2.54,b],[u,h,b],[u,h,a],ash);
    }
    if(trim){
      strip(m,x,b-.077,width-.096,.036,h+.026,'granite',0xb4aa94,i%2?2:0);
    }
  }
  front(m,x,start+count*run,width,low-2.5,2.5,'wall',ash);
}

// On the wooded side of the modern fence, low stones hold back earth and
// fallen leaves. This is an interpretation of the 2012 and 2020 views.
function clearing(m){
  grove(m,[[6.41,-4.31,-.08,7.18,true],[5.84,-.86,-.08,6.293],
    [6.94,1.47,-.48,7.535],[5.41,3.67,-.93,5.433,true],
    [3.92,5.26,-1.18,6.322],[1.38,5.38,-1.08,4.83],
    [-.123,5.19,-.98,4.074,true],[-9.82,5.34,-.62,4.857]],36);
  if(!m.near)return;
  const inside=[[-8.32,.309,-3.68],[-5.452,.393,-4.381],[-3.845,.46,-4.71],
    [-1.54,.413,-3.913],[.78,.487,-3.047],[2.453,.438,-2.411],
    [3.811,.453,.892],[3.927,.277,3.426]];
  const outer=[[-7.951,-.063,-5.775],[-5.928,-.064,-6.108],[-3.984,-.057,-6.081],
    [-1.688,-.053,-5.983],[1.986,-.062,-5.866],[4.477,-.067,-5.718],
    [4.841,-.057,.156],[4.794,-.054,3.393]];
  for(let i=1;i<inside.length;i++){
    const a=inside[i-1],b=inside[i],c=outer[i],d=outer[i-1],seed=cos(i*8.4);
    const tone=tint(0x837142,.937+.169*seed);
    m.turf(()=>face(m,a,b,c,d,'soil',tone,i%2?2:0));
    const k=mix(mix(a,b,.49),mix(c,d,.49),.283),u=.476+.037*seed;
    pebble(m,k[0],k[1],k[2],u,.202,u*.729,0x938774,5,'granite');
    m.rect(k[0],k[2],1.88*u,1.525*u,k[1]+.62);
    m.foliage(()=>pebble(m,k[0]-.037,k[1]+.391,k[2],.713,.525+.149*seed,
      .514,tint(0x597134,1+.175*seed),6));
  }
  for(const [a,b,h,k]of [[-12.21,-6.061,-.466,-.909],[-3.154,4.91,-.922,-1.161]]){
    for(let i=0;i<6;i++){
      const x=a+i*(b-a)/6,u=a+(i+1)*(b-a)/6;
      const y=h+i*(k-h)/6,v=h+(i+1)*(k-h)/6;
      const l=4.52+.089*cos(i*4.3),r=4.52+.089*cos((i+1)*4.3);
      m.turf(()=>face(m,[x,-.011,3.987],[u,-.011,3.987],[u,v-.18,r],[x,y-.18,l],
        'soil',tint(0x8a804e,1+.252*cos(i*2.15))));
      if(i===1||i===4)pebble(m,(x+u)*.5,.364*y,4.137,.245,.215,.196,
        0x918570,5,'granite');
    }
  }
  // A ragged lip of stone at the edge of the soil, clear of the west steps.
  for(let i=0;i<31;i++){
    const x=-11.873+i*.528;
    if(Math.abs(x+4.61)<1.87)continue;
    const a=.131+.023*sin(i);
    section(m,x,3.933+.056*cos(i*2.438),[[-.179,.173,a],[-.029,.232,a+.065],
      [.051+.05*cos(i*2.18),.122,.106]],5,tint(0xa0967e,.952+.117*cos(i*3.772)),i,'granite');
  }
}

// The 2020 photograph shows the blue barrier after the stele's relocation
// to the entrance. Keep the estimated grove just off the royal tomb path.
export function kwangtong(m){
  const l=-12.21,r=4.91,w=r-l,u=(r+l)/2,z=-6.39,b=4;
  const deck=(end,x,w)=>{
    m.tread(x,(z+end)*.5,w,end-z,0);
    m.turf(()=>strip(m,x,(z+end)*.5,w,end-z,0,'soil',earth));
  };
  deck(b,u,w);
  for(const [a,d]of [[l,-5.99],[-3.23,r]])front(m,(a+d)/2,b,d-a,-2.2,2.2,'wall',ash);
  front(m,u,z,w,-2.2,2.2,'wall',ash);
  for(const s of [l,r])face(m,[s,-2.2,z],[s,-2.2,b],[s,0,b],[s,0,z],'wall',ash);
  const join=-5.94;
  m.tread(-9.21,join-.235,5.36,.47,.16);
  slab(m,-9.21,join-.225,5.36,.45,.01,.16,stone);
  steps(m,-4.61,b,2.76,5,.385,0,-.875);
  m.frame(0,0,PI*.187,()=>{
    wideStone(m);
    fence(m);
    label(m,-2.284,1.231,.264,1.146,.018,'number',-.046);
    if(m.near){
      for(const s of pair)for(let j=0;j<24;j++){
        const x=-1.477+j*.128,z=s*(.842+.061*cos(5.153*j+s));
        pebble(m,x,.057,z,.073+.025*sin(j*63),.046,.106,
          tint(0xb8af94,1+.118*cos(j*9)),5,'granite');
      }
      for(const s of pair)for(let j=0;j<12;j++){
        const z=-.722+j*.13,x=s*(1.522+.02*sin(5.218*j));
        pebble(m,x,.049,z,.107,.04,.078,tint(0xbab19b,.953+.156*sin(j*9)),5);
      }
    }
  });
  fieldWall(m,-.765,-3.502,6.329,0,.534,.354);
  fieldWall(m,3.03,-.918,3.946,0,.56,1.181);
  fieldWall(m,3.754,2.207,2.577,0,.482,1.526);
  fieldWall(m,-6.163,-4.074,4.621,0,.445,-.249);
  for(const [x,a,h,id,n]of [[-3.927,-5.317,6.38,1,true],[1.584,-4.656,7.54,2,true],
    [3.784,-3.318,6.427,4,false],[4.613,1.322,5.53,5,false],
    [-2.806,-1.273,6.48,11,true],[-11.671,-2.928,6.59,7,true],[-7.174,-4.931,4.144,10,false]])tree(m,x,a,0,h,id,n);
  clearing(m);
  if(!m.near)return;
  for(let i=0;i<57;i++){
    const x=-11.79+.273*i,z=i%2?3.207+.49*cos(i*4.54):-3.757+.621*cos(i);
    if(z>0&&Math.abs(x+4.61)<1.83)continue;
    m.turf(()=>{
      const c=tint(0x89804e,1+.144*cos(i));
      for(let n=0;n<6;n++){
        const a=n*1.75+i,u=x+.511*cos(a),v=z+.232*sin(a);
        m.tri([u,.031,v],[u-.148*cos(a),.026,v+.084],[u+.116,.024,v+.089*sin(a)],c);
      }
    });
  }
}

// The published excavation described fragments of an octagonal stupa.
// This is the later visible arrangement in front of the memorial hall.
function octagon(m,z,r,y,t,c,key='granite'){
  const q=r*Math.cos(PI/8),half=r*Math.sin(PI/8);
  for(let i=0;i<8;i++)m.frame(0,z,i*PI/4,()=>{
    if(r>.6 && (key==='bloom'||key==='curl')){
      // The carved scroll and flower panels sit below a continuous rim.
      const corner=(j,k,d)=>[(j===1||j===2?1:-1)*(half-k),
        j<2?y+k:t-k,q+d];
      for(let j=0;j<4;j++){
        const u=(j+1)%4;
        m.face(corner(j,0,0),corner(u,0,0),corner(u,.024,.024),corner(j,.024,.024),
          j===2?0xc1ae91:0xb7a384);
        m.face(corner(j,.024,.024),corner(u,.024,.024),corner(u,.03,-.016),corner(j,.03,-.016),
          j===2?0x746348:0xa89471);
      }
      front(m,0,q-.016,2*half-.06,y+.03,t-y-.06,key,tint(c,.986+.032*sin(i)));
      if(key==='bloom'){
        for(let j=0;j<6;j++){
          const point=u=>[.046*cos(u*PI/3),(y+t)/2+.044*sin(u*PI/3),q+.014];
          m.tri([0,(y+t)*.5,q+.039],point(j-.38),point(j+.38),j%2?0xb59d6b:0xcbba97);
        }
      }
    }else front(m,0,q,2*half,y,t-y,key,tint(c,.98+.028*sin(i)));
    m.tri([0,t,0],[-half,t,q],[half,t,q],tint(c,1.056));
  });
}
function petals(m,z,top,bottom,rise,upper){
  const count=upper?16:24;
  for(let i=0;i<count;i++)m.frame(0,z,TAU*i/count,()=>{
    const a=rise[0],b=rise[1],w=top*Math.tan(PI/count);
    const p=(x,t,k)=>[w*x,a+t*(b-a),bottom+(top-bottom)*t+k];
    const root=p(0,0,.014),tip=p(0,.966,.056),mid=p(0,.633,.082);
    const c=upper?0xcabc98:0xc3b38f;
    for(const s of pair){
      const l=p(.49*s,.048,.018),u=p(.81*s,.377,.045),v=p(.748*s,.76,.04);
      m.tri(root,l,mid,tint(c,.97));
      m.tri(l,u,mid,tint(c,1.08));
      m.tri(u,v,mid,tint(c,1.036));
      m.tri(v,tip,mid,tint(c,.943));
      m.tri(v,p(.87*s,.81,-.027),tip,tint(c,.78));
      m.tri(u,p(.91*s,.374,-.044),v,tint(c,.81));
      if(upper){
        const q=p(.36*s,.573,.083);
        m.tri(mid,q,p(0,.845,.091),tint(c,1.132));
        m.tri(q,mid,p(0,.21,.067),tint(c,.919));
      }
    }
  });
}
function reliquary(m){
  const z=6.574,oct=PI/8,base=0xd0c3a9;
  if(!m.near){
    section(m,0,z,[[0,.761],[.195,.763],[.515,.632],[.736,.536],[.797,.218],
      [1.045,.218],[1.169,.419],[1.229,.465],[1.277,.238],[1.599,.238],
      [1.65,.49],[1.856,.157],[2.041,.203],[2.276,0]],8,stone,oct);
    return;
  }
  const seat=[[.009,.766],[.167,.766],[.188,.697],[.21,.63]];
  section(m,0,z,seat,8,0xa59c87,oct,'granite');
  octagon(m,z,.654,.193,.357,0xf0e1c7,'bloom');
  section(m,0,z,[[.354,.648],[.389,.624],[.414,.613]],8,0xb7a784,oct);
  octagon(m,z,.627,.403,.556,0xf2dfbf,'curl');
  section(m,0,z,[[.554,.624],[.582,.614],[.612,.586],[.641,.576],
    [.728,.442],[.76,.372],[.789,.355]],8,base,oct,'granite');
  petals(m,z,.575,.399,[.788,.601],false);
  octagon(m,z,.354,.772,.808,0xbfae95);
  octagon(m,z,.229,.801,1.044,base);
  section(m,0,z,[[1.027,.229],[1.101,.386],[1.19,.434],[1.222,.457],
    [1.248,.421],[1.268,.269],[1.293,.267]],8,0xc6b492,oct,'granite');
  petals(m,z,.406,.217,[1.051,1.223],true);
  octagon(m,z,.238,1.283,1.689,base);
  for(let i=0;i<8;i++)m.frame(0,z,i*PI/4,()=>{
    m.box(.082,.212,.031,.047,1.294,1.673,0xc3ac86);
    if(i%4===0){
      front(m,0,.239,.126,1.337,.286,null,0x9c896a);
      front(m,0,.258,.092,1.353,.253,'granite',0xc4b193);
      front(m,0,.28,.067,1.521,.051,null,0xac9a7f);
      front(m,0,.299,.044,1.535,.026,null,0xd2c5aa);
    }
    // A double edge sweeps up at each of the eight roof corners.
    const f=(t,r,h,lift)=>[r*sin(t*oct),h+lift*t*t,r*cos(t*oct)];
    const band=(t,j)=>f(t,...[[.205,1.692,0],[.438,1.662,.074],
      [.446,1.725,.074],[.449,1.744,.081],[.356,1.752,.039],
      [.242,1.801,.008],[.19,1.849,0]][j]);
    for(let k=-2;k<2;k++)for(let b=0;b<6;b++){
      const c=[0x958264,0xc7b38d,0x89775d,0xc4b28f,0xc3b396,0xd2c3a9][b];
      m.face(band(k*.5,b),band(k*.5+.5,b),band(k*.5+.5,b+1),band(k*.5,b+1),c);
    }
    const a=f(1,.45,1.766,.071),b=f(1,.18,1.858,.012);
    m.beam(a,b,.033,0xdfcda9);
    // The excavation account mentions flowers at the roof ends.
    // The surviving number and precise form of the petals are uncertain.
    for(const s of pair){
      const rosette=j=>{
        const r=j%2?.023:.044,u=j*PI/4;
        return f(.724*s+r*cos(u)/.179,.456,1.697+r*sin(u),.074);
      };
      const centre=f(.724*s,.488,1.697,.074);
      for(let j=0;j<8;j++)m.tri(centre,rosette(j+1),rosette(j),j%2?0xb49a73:0x937b57);
    }
    // A second, much smaller upturned canopy carries the pointed jewel.
    const crown=(u,j)=>f(u,...[[.11,1.936,.002],[.209,1.969,.026],
      [.218,2.008,.047],[.189,2.025,.047],[.124,2.057,.004]][j]);
    for(let j=0;j<4;j++)for(const u of [-1,-.5,0,.5])
      m.face(crown(u,j),crown(u+.5,j),crown(u+.5,j+1),crown(u,j+1),
        [0x938266,0xc5b39a,0xd9c8af,0xb3a189][j]);
  });
  octagon(m,z,.229,1.821,1.887,0xd2c8b6,'curl');
  section(m,0,z,[[1.879,.213],[1.907,.139],[1.947,.124]],8,base,oct,'granite');
  section(m,0,z,[[2.041,.129],[2.071,.128],[2.103,.113],[2.178,.11],[2.222,.078],[2.293,0]],
    12,0xd6c5a6,oct,'granite');
  for(let j=0;j<4;j++)m.frame(0,z,j*PI/2,()=>{
    for(const x of [-.048,.048]){
      const p=(i,d,r)=>{
        const u=x+r*cos(i*PI/3);
        return [u,2.132+r*sin(i*PI/3),Math.sqrt(.112**2-u*u)+d];
      };
      for(let i=0;i<6;i++)
        m.face(p(i,-.013,.047),p(i+1,-.013,.047),p(i+1,.019,.023),p(i,.019,.023),0x938264);
    }
  });
  m.rect(0,z,1.38,1.38,2.293);
}

// Main hall with a half-hip and two low, straight-gabled wings. The lower
// entrance roof leaves the passage underneath open to the stone stair.
function roof(m,width,depth,y,height,hip=false,gate=false){
  const w=width/2,d=depth/2,k=hip?1.78:0;
  const lift=hip?.664:gate?.28:.207;
  const levels=m.near?[0,.188,.434,.716,1]:[0,.434,1];
  const rib=(t,u)=>{
    const a=Math.min(1,u/.434),h=y+height*(.426*u+.574*u*u);
    return [(w-k*a)*t,h+lift*(.19+.81*(1-u)**2)*t**6,d*(1-u)];
  };
  const drop=(p,a)=>[p[0],p[1]-a,p[2]];
  const n=m.near?Math.max(8,Math.round(width/1.423)*2):4;
  for(const s of pair)m.frame(0,0,s===1?0:PI,()=>{
    for(let i=0;i<n;i++){
      const t=i*2/n-1,a=t+2/n;
      for(let j=1;j<levels.length;j++){
        const p=rib(t,levels[j-1]),q=rib(a,levels[j-1]);
        const r=rib(a,levels[j]),v=rib(t,levels[j]);
        face(m,p,q,r,v,'ceramic',m.near?tint(0xe7e6e1,.992+.058*cos(i*3)):tile);
        if(j===1){
          const e=drop(p,.168),f=drop(q,.168);
          face(m,e,f,q,p,'frieze',m.near?0xcdd9d2:pine);
          if(m.near)face(m,drop(e,.14),drop(f,.14),f,e,'scroll',0xd3ddcd);
        }
        if(m.near&&levels[j-1]<.434)
          face(m,drop(p,.308),drop(q,.308),drop(r,.308),drop(v,.308),'underside',0xc9dbb4);
      }
    }
    if(m.near){
      const count=Math.round(width/.253);
      for(let i=0;i<count;i++){
        const t=(i+.5)*2/count-1,a=rib(t,0),b=rib(t,.185);
        const x=a[0],h=a[1];
        // Upturned grey tile ends alternate with cream infill and green tails.
        m.beam([x,h+.024,d+.031],[b[0],b[1]+.026,b[2]],.093,0x6b6860);
        if(hip||gate){
          m.frame(x,d+.038,0,()=>{
            for(let j=0;j<6;j++){
              const point=t=>[.057*cos(t*PI/3),h+.011+.057*sin(t*PI/3),.018];
              m.tri([0,h+.011,.018],point(j+1),point(j),j%2?0x77705d:0x918976);
            }
          });
        }
        m.face([x-.064,h-.162,d+.014],[x+.064,h-.162,d+.014],
          [x+.061,h-.063,d+.014],[x-.063,h-.063,d+.014],0xcbd7a4);
      }
    }
    const back=v=>[v[0],v[1],-v[2]];
    const half=hip?.434:0,edge=rib(1,half),top=rib(1,1);
    if(hip){
      const side=(t,u)=>{
        const r=rib(1,u);
        return [r[0],r[1]-.46*(1-u/.434)*(1-t**4),t*r[2]];
      };
      for(let i=-3;i<3;i++){
        const l=i/3,r=(i+1)/3;
        const p=side(l,0),q=side(r,0),u=side(l,half),v=side(r,half);
        face(m,q,p,u,v,'ceramic',m.near?0xe1dfdc:tile);
        face(m,drop(q,.24),drop(p,.24),p,q,'frieze',m.near?0xc8d6cc:pine);
        if(m.near)face(m,drop(q,.31),drop(p,.31),drop(u,.31),drop(v,.31),'underside',0xd7ddc1);
      }
      if(m.near){
        m.beam(rib(1,0),rib(1,.188),.221,0x938f82);
        m.beam(rib(1,.188),edge,.201,0x8c887f);
        m.beam(edge,back(edge),.273,0x908d7e);
        m.beam(edge,top,.164,0x77756d);
        for(let j=1;j<4;j++){
          const p=rib(1,j*.079);
          section(m,p[0],p[2],[[p[1]+.089,.091],[p[1]+.168,.069],
            [p[1]+.27,.047,.067,.069]],5,0x595a52);
        }
      }
    }
    // Join the triangular end infill to the same curved roof vertices.
    const low=drop(edge,hip?.207:.334);
    for(let j=1;j<levels.length;j++){
      const t=levels[j-1],v=levels[j];if(t<half)continue;
      const a=rib(1,t),b=rib(1,v);
      const p=[a[0],low[1],a[2]],q=[b[0],low[1],b[2]];
      for(const f of [u=>u,back]){
        m.face(f(p),f(q),f(b),f(a),hip?0x904339:0xb89b73);
        if(m.near){
          const lift=v=>[v[0]+.024,v[1],v[2]];
          m.beam(lift(f(a)),lift(f(b)),.132,tile);
          m.beam(drop(lift(f(a)),.184),drop(lift(f(b)),.184),.095,0xdad4c2);
        }
      }
    }
    if(m.near){
      m.beam(drop(low,.029),drop(back(low),.029),.143,pine);
      m.beam([top[0]-.047,low[1],0],[top[0]-.047,top[1],0],.153,pine);
      for(let i=0;i<4;i++){
        const p=rib(i/4,1),q=rib((i+1)/4,1);
        m.beam(p,q,hip?.305:.216,0x908f83);
        m.beam(drop(p,-.181),drop(q,-.181),.085,0xa6a395);
      }
      if(hip){
        section(m,top[0],0,[[top[1],.251,.223],[top[1]+.19,.166,.168],
          [top[1]+.46,.075,.102],[top[1]+.61,.146,.121],[top[1]+.718,.085,.11]],7,0x8b8a78);
        m.beam([top[0],top[1]+.463,0],[top[0]+.33,top[1]+.641,0],.163,0x757366);
        m.beam([top[0]+.28,top[1]+.612,0],[top[0]+.407,top[1]+.785,0],.11,0x817f72);
      }else m.box(top[0],0,.197,.36,top[1]-.151,top[1]+.197,tile);
    }
  });
  strip(m,0,0,width*.838,depth*.747,y-.238,null,0x315146);
}
function bracket(m,x,z,y,w){
  if(!m.near)return;
  const base=y-.809;
  for(let i=0;i<3;i++){
    const u=w*(.325+.119*i),h=base+.173*i,t=z+.146*i;
    m.box(x,t,u,.46+i*.137,h,h+.143,i===0?pine:0x4a7c60);
    front(m,x,t+.263+i*.0685,u,h,.145,'scroll');
    m.box(x,t+.248,.138,.66,h+.049,h+.19,pine);
    front(m,x,t+.601,.141,h+.045,.168,'bracket');
  }
}
function post(m,x,z,y,t,r){
  if(m.near){
    section(m,x,z,[[y,r*1.46],[y+.11,r*1.463],[y+.181,r*1.19],
      [y+.231,r*1.102]],8,light,PI/8,'granite');
    const ring=(lo,hi,r,c)=>section(m,x,z,[[lo,r],[hi,r]],10,c,PI/10,null,false);
    ring(y+.213,t-.752,r,r>.173?0xad4544:0xa14c41);
    ring(t-.752,t-.683,r,0xe9d9ae);
    ring(t-.683,t-.443,r,0x2c6858);
    ring(t-.443,t-.394,r,0xe2ba77);
    ring(t-.394,t,r,pine);
  }else m.box(x,z,2*r,2*r,y,t,russet);
}
function doors(m,x,z,w,y,h,n,lit){
  const p=w/n;
  for(let i=0;i<n;i++){
    const u=x-w/2+p*(i+.5);
    front(m,u,z,p-.022,y,h,null,lit?0x794831:0x7e392c);
    front(m,u,z+.025,p-.083,y+.104,h*.222,null,lit?0x977154:0x5f362a);
    front(m,u,z+.03,p-.083,y+h*.301,h*.651,lit?'blossom':'grid');
    for(const v of [.044,.283,.973])front(m,u,z+.078,p-.019,y+h*v,.048,null,lit?0xd2b179:0x98513f);
    for(const s of pair)front(m,u+s*(p*.5-.045),z+.102,.043,y,h,null,lit?0xd2b179:0xae684d);
    if(i%2===0){
      m.box(u+p*.329,z+.065,.05,.062,y+.827,y+1.011,0xb7884e);
      m.box(u+p*.306,z+.113,.065,.072,y+.865,y+.95,0xd6b172);
    }
  }
}
function hall(m,w,d,y,h,sw,sd,main=false){
  const top=y+h,frontZ=d*.5;
  m.box(0,0,w,d,y-.035,top-.192,main?0xf1dfbf:0xe2d7bf);
  m.rect(0,0,w+.411,d+.438,top);
  for(const side of pair)m.frame(0,0,side===1?0:PI,()=>{
    const a=[-.5*w,-w/6,w/6,w*.5];
    for(const x of a){
      if(m.near)post(m,x,frontZ,y,top-.311,main?.207:.151);
      else front(m,x,frontZ+.106,.287,y,h-.31,null,russet);
      if(main)bracket(m,x,frontZ+.171,top,w/3);
    }
    if(!m.near)return;
    front(m,0,frontZ+.214,w,top-.684,.24,'frieze');
    front(m,0,frontZ+.222,w,y+.071,.084,null,russet);
    front(m,0,frontZ+.186,w,y+2.203,.103,null,russet);
    for(let i=0;i<3;i++){
      const x=(a[i]+a[i+1])*.5,size=w/3-.32;
      if(side===1){
        const dh=main?2.29:2.064;
        doors(m,x,frontZ+.063,size,y+.041,dh,main?(i===1?3:2):2,main);
        if(main){
          front(m,x,frontZ+.104,size,y+2.408,.268,'grid');
          front(m,x,frontZ+.149,size,y+2.683,.098,null,russet);
        }
      }else front(m,x,frontZ+.089,size,y+.913,.844,'grid');
      if(!main)bracket(m,x,frontZ+.019,top,w/4);
    }
    if(main&&side===1){
      m.box(0,frontZ+.41,2.32,.16,top-1.139,top-.308,0x722c25);
      front(m,0,frontZ+.516,2.268,top-1.107,.774,'plate');
    }
    m.frame(0,0,PI/2,()=>{
      for(const z of [-1,1])post(m,z*d/6,w*.5,y,top-.304,.139);
      front(m,0,w*.5+.214,d,top-.713,.245,'frieze');
      for(const j of [.115,2.051])front(m,0,w*.5+.092,d,y+j,.097,null,russet);
    });
  });
  roof(m,sw,sd,top,main?2.531:1.321,main);
}

// Upper court and lower gallery, including the separate south entrance.
// The hall and the two side buildings use the three mapped roof extents.
// Heights and the small buildings next to the entrance are estimated.
function pavement(m,l,r,a,b,h,size=3.2){
  m.tread((l+r)*.5,(a+b)*.5,r-l,b-a,h);
  if(!m.near)return strip(m,(l+r)*.5,(a+b)*.5,r-l,b-a,h,null,stone);
  const nx=Math.max(1,Math.round((r-l)/size)),nz=Math.max(1,Math.round((b-a)/(size*.478)));
  const w=(r-l)/nx,d=(b-a)/nz;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
    strip(m,l+(i+.5)*w,a+(j+.5)*d,w,d,h,'cobble',tint(0xd1c9b9,1+.049*cos(i*7.51+j*11.16)));
}
function rubbleFace(m,l,r,z,h,y){
  if(!m.near){
    front(m,(l+r)*.5,z,r-l,y,h-y,null,ash);
    return;
  }
  const n=Math.ceil((r-l)/3.87);
  for(let i=0;i<n;i++)front(m,l+(i+.5)*(r-l)/n,z,(r-l)/n,y,h-y,'wall',0xd6cfbb,i%2?2:0);
}
function perimeter(m,w,a,b,y,opening=false){
  const x=w/2;
  if(!opening)m.frame(0,a,PI,()=>rubbleFace(m,-x,x,0,y,y-4.49));
  for(const s of pair)m.frame(-s*x,(a+b)/2,s*PI/2,()=>{
    rubbleFace(m,-(b-a)/2,(b-a)/2,0,y,y-4.49);
  });
  const l=opening?.976:1.19;
  for(const s of pair){
    const u=s*(x+l)*.5;
    rubbleFace(m,u-(x-l)*.5,u+(x-l)*.5,b,y,y-4.49);
  }
}
function dais(m,w,d,h,n,step,run){
  const a=d/2,u=(w+step)*.25;
  m.tread(0,0,w,d,h);
  strip(m,0,0,w,d,h,'granite',light);
  for(const s of pair){
    front(m,s*u,a,(w-step)*.5,0,h,'granite',stone);
    m.frame(0,0,s*PI/2,()=>front(m,0,w/2,d,0,h,'granite',stone));
  }
  front(m,0,-a,w,0,h,'granite',ash);
  steps(m,0,a,step,n,run,h,.031,false);
  if(!m.near)return;
  for(const s of pair){
    front(m,s*u,a+.022,(w-step)*.5,.195,.031,null,ash);
    const x=s*(step/2+.118);
    m.beam([x,h+.082,a+.044],[x,.106,a+n*run],.201,0xb2ab9e);
    m.rect(x,a+n*run*.5,.245,n*run,h+.169);
  }
}
function southGate(m,floor){
  const eave=floor+3.18;
  m.frame(0,16.953,0,()=>{
    for(const s of pair){
      // Narrower opening in the inner wall. Keep the view through to the stupa.
      for(const [x,z,w,d]of [[1.974,-1.431,1.614,.212],[2.628,-.136,.261,2.694]]){
        m.box(s*x,z,w,d,floor,eave-.288,0xebe3cf);
        m.rect(s*x,z,w,d,eave);
      }
      for(const z of [-1.411,1.414]){
        post(m,s*2.464,z,floor,eave-.301,.173);
        m.rect(s*2.464,z,.411,.411,eave);
      }
      if(m.near){
        post(m,s*1.127,-1.302,floor,eave-.479,.118);
        m.rect(s*1.126,-1.304,.227,.227,eave);
        bracket(m,s*2.366,1.306,eave,2.85);
      }
      m.frame(s*7.59,0,0,()=>{
        const w=9.85;
        m.box(0,0,w,3.29,floor,floor+2.22,0xe6d5b7);
        m.rect(0,0,w+.13,3.54,floor+3.51);
        for(let i=0;i<=4;i++){
          const x=w*(i/4-.5);
          front(m,x,1.719,.235,floor,2.39,null,russet);
          if(m.near){
            front(m,x,-1.695,.23,floor,2.43,null,russet);
            if(i!==4){
              front(m,x+w/8,1.691,w*.19,floor+.838,1.054,'grid');
              front(m,x+w/8,-1.673,w*.19,floor+.735,1.121,'grid');
            }
          }
        }
        if(m.near){
          for(const z of [-1.827,1.831]){
            front(m,0,z,w,floor+.155,.101,null,russet);
            front(m,0,z,w,floor+1.952,.217,'frieze');
          }
          roof(m,w+.64,4.77,floor+2.56,1.099);
        }else{
          for(const j of pair)m.face([-5.146,floor+2.374,j*2.323],[5.146,floor+2.374,j*2.323],
            [5.146,floor+3.698,0],[-5.146,floor+3.698,0],tile);
        }
      });
    }
    m.box(0,1.369,5.214,.358,eave-.773,eave-.327,pine);
    m.box(0,-1.421,5.191,.251,eave-.806,eave-.334,russet);
    m.rect(0,0,5.311,3.175,eave+.85,eave-.878);
    if(m.near){
      for(const z of [-1.602,1.576])front(m,0,z,5.14,eave-.714,.321,'frieze');
      strip(m,0,0,4.906,2.716,eave-.587,'underside',0xb3c5a4);
      for(let j=-4;j<=4;j++)m.box(.537*j,0,.085,2.81,eave-.751,eave-.687,pine);
    }
    roof(m,5.867,4.631,eave,1.14,false,true);
  });
}
function topCourt(m,floor){
  pavement(m,-14.46,14.46,-6.77,10.44,0);
  perimeter(m,28.92,-6.77,10.44,0);
  // Narrow coping and vertical joints on the retaining wall at the inner stair.
  if(m.near)for(const s of pair){
    for(let j=0;j<7;j++){
      const n=j%2?7:6;
      for(let i=0;i<n;i++){
        const x=1.19+i*4.47/n,u=x+4.47/n;
        front(m,s*(x+u)*.5,10.47,u-x-.016,-(j+1)*(-floor/7),-floor/7-.014,
          'granite',tint(0xcec4ad,.892+.142*sin(i*14.99+j)));
      }
    }
  }
  steps(m,0,10.44,2.38,11,.319,0,floor+.031);
  if(m.near)for(const s of pair){
    m.beam([s*1.209,.033,10.418],[s*1.209,floor+.091,13.964],.19,light);
    m.rect(s*1.198,12.204,.176,3.524,.064);
  }
  m.frame(0,-1.382,0,()=>{
    dais(m,12.32,9.22,.477,3,2.726,.316);
    hall(m,9.763,6.623,.477,3.913,14.247,9.911,true);
  });
  for(const s of pair){
    const east=s===1,len=east?11.412:10.389;
    m.frame(s*(east?10.576:10.417),east?7.034:5.811,s*PI/2,()=>{
      const back=east?.367:.304;
      // The south ends of these platforms extend beyond the upper terrace.
      const end=(len-.531)*.5-.015;
      const inner=east?3.325:4.601;
      const centre=s*(end+inner)*.5;
      slab(m,centre,0,end-inner,6.145,-2.478,.014,ash,'wall',false);
      m.rect(centre,0,end-inner,6.141,.014);
      dais(m,len-.531,6.197,back,2,2.141,.307);
      hall(m,len-1.984,4.19,back,2.796,len,east?6.945:6.642);
    });
  }
  // Two planted beds flank the inner stairs. One tree grows by the east wing.
  for(const s of pair){
    const x=4.316*s;
    m.box(x,9.175,5.785,2.161,0,.245,ash);
    m.rect(x,9.175,5.785,2.161,.807);
    m.turf(()=>strip(m,x,9.175,5.103,1.622,.277,'soil',0x7b794e));
    if(m.near){
      for(let i=0;i<9;i++){
        const u=x+(i-4)*.625;
        bevel(m,u,10.173,.589,.249,.145,.347+.04*cos(i*7.833),.045,stone,'granite');
        if(i%3!==2)pebble(m,u,.527+.119*cos(i),9.26,.47,.272,.528,0x486537,7);
      }
      for(const u of [-2.707,2.707])
        slab(m,x+u,9.16,.221,1.945,.103,.355,stone);
    }
  }
  tree(m,5.419,9.142,.228,6.447,8);
  if(m.near)tree(m,-5.928,9.496,.227,4.385,4,true);
  reliquary(m);
}

// The coarse relief falls away faster on the west. Meet it below grade
// at every landing. The narrow stone kerbs leave 1.95 m between them.
const bankHeight=[
  [-3.75,-4.46,-4.70,-5.41,-5.72,-6.52,-6.82,-7.63,-7.93,-8.48],
  [-3.64,-4.25,-4.48,-5.09,-5.35,-6.17,-6.48,-7.14,-7.37,-7.95]
];
function stairRail(m,start,end,y,bottom,index){
  for(const s of pair){
    const p=s*.981,u=s*1.189;
    const a=[p,y+.075,start],b=[u,y+.075,start],c=[u,bottom+.075,end],d=[p,bottom+.075,end];
    face(m,a,b,c,d,'granite',light);
    m.face(a,d,[p,bottom-.238,end],[p,y-.238,start],ash);
    m.face(b,c,[u,bottom-.741,end],[u,y-1.128,start],0x928876);
    const side=bankHeight[s===1?1:0];
    const edge=(z,i)=>[s*(2.781-.056*(z-19.46)),side[i]-.162,z];
    const l=edge(start,index),r=edge(end,index+1);
    const top=(v,h)=>[v[0],v[1]-h,v[2]];
    if(!m.near){
      m.turf(()=>m.face(top(b,.174),top(c,.174),r,l,0x918b57));
      continue;
    }
    const w=Math.max(.218,.922-index*.084);
    m.rect(s*(.981+w*.5),(end+start)/2,w,end-start,y+.121);
    m.box(s*1.088,end-.104,.251,.197,bottom-.36,bottom+.117,stone);
    for(let i=0;i<3;i++){
      const v=i/3,t=(i+1)/3;
      const h=q=>.14+.057*cos(2.0944*(index*3+q));
      const f=top(mix(b,c,v),h(i)),g=top(mix(b,c,t),h(i+1));
      const k=mix(l,r,v),j=mix(l,r,t);
      m.turf(()=>face(m,f,g,j,k,'soil',tint(0x9c995e,1+.163*cos(i+index+s)),i%2?2:0));
    }
    if(index<6){
      const q=mix(top(b,.057),l,.371),t=.25+.06*sin(4*index);
      pebble(m,q[0],q[1],q[2]+.186,t,.187,.255,0x928775,5,'granite');
    }
  }
}

function approach(m,floor){
  const count=[8,7,7,7,7],rise=.17,run=.309;
  let z=19.46,y=floor;
  for(const [i,n]of count.entries()){
    const end=z+n*run,h=y-n*rise;
    steps(m,0,z,1.952,n,run,y,h,false);
    stairRail(m,z,end,y,h,2*i);
    z=end;y=h;
    if(i===4)continue;
    const landing=.831;
    m.tread(0,z+landing/2,1.952,landing,y);
    strip(m,0,z+landing/2,1.952,landing,y,'granite',light);
    stairRail(m,z,z+landing,y,y,2*i+1);
    z+=landing;
  }
  // Two short rows meet the ungraded path, which falls across the foot
  // of the stairs. The player can leave either edge without a high kerb.
  if(m.near)for(let i=0;i<4;i++)for(let j=0;j<2;j++){
    const x=(i-1.5)*.488,a=z+.24*j;
    const h=[[-8.158,-8.133,-8.101,-8.043],[-8.285,-8.244,-8.178,-8.105]][j][i];
    m.tread(x,a+.12,.488,.24,h);
    strip(m,x,a+.12,.488,.24,h,'granite',stone);
    front(m,x,a+.24,.488,h-.207,.207,'granite',ash);
  }
  for(const [x,a,y,h,id,n]of [[-5.836,21.199,-3.94,6.29,1,true],[5.2,22.344,-4.24,6.961,2,true],
    [-3.647,24.662,-5.48,6.221,3,false],[3.233,25.34,-5.17,5.388,4,false],
    [-4.276,27.89,-6.70,5.35,6,true],[3.417,28.321,-6.23,5.949,8,true],
    [-4.901,31.23,-7.96,5.444,9,false],[-2.847,32.634,-8.26,4.73,7,true]]){
    tree(m,x,a,y,h,id,n);
  }
  grove(m,[[-16.15,4.37,-2.11,7.62,true],[-16.49,-5.1,-1.18,6.9],
    [-11.4,-8.54,-.85,7.85],[-6.16,-8.27,-.84,7.56,true],[-1.24,-9.33,-.06,6.137],
    [3.96,-8.93,.14,6.91],[10.31,-8.61,.29,7.17],[15.72,-4.3,-.59,6.45,true],
    [16.42,2.31,-1.15,7.82],[16.36,8.57,-2.12,5.71],[-16.72,13.73,-3.33,6.68],
    [-11.04,20.64,-3.26,7.69],[9.79,21.68,-3.80,6.39,true],[-8.73,28.96,-7.8,5.85],
    [8.58,26.2,-5.11,6.92],[6.03,30.22,-6.44,6.45],[-7.23,25.41,-6.03,7.15,true],
    [-3.68,22.38,-4.48,5.47],[-5.7,33.7,-8.93,5.72]],7);
}

export function kyongson(m){
  const floor=-1.87;
  topCourt(m,floor);
  pavement(m,-13.44,13.44,10.44,19.46,floor);
  perimeter(m,26.88,10.44,19.46,floor,true);
  southGate(m,floor);
  approach(m,floor);
}
