// Hwanghae South. The stone pagoda still bears its nine-storey name,
// although only eight storeys remain. The Dharani pillar has lost its finial.
// Dimensions and ornament follow the AKS and CyberNK accounts. The Soktam
// guide map, OSM rooflines and published views constrain the academy plan.
// Unmeasured mouldings, erosion, trees, paths and changes of grade are estimates.
import { PI, TAU, sin, cos, min, max, abs, mix, tint, TEX } from './model-kit.mjs';

const both=[-1,1],list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const ash=0xb9b2a2, limestone=0xd1c7b1, grass=0x84954d, sand=0xbda97f;
const pine=0x3f613c, olive=0x647f3e, bark=0x61493a;
const red=0x81392b, wood=0x623628, green=0x285448, gold=0xdba856;
const plaster=0xf3e2c5, tile=0x565452, ridge=0x817b6e;
function rand(a,b) {
  const n=sin(a*53.319+b*93.791)*24730.118;
  return n-Math.floor(n);
}
const polar=(x,z,r,y,a)=>[x+r*sin(a),y,z+r*cos(a)];
const rect=(x,z,w,d,y)=>[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
const wall=(x,z,w,y,t)=>[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z]];
const rot=(m,n,fn)=>{ for(let k=0;k<n;k++)m.frame(0,0,k*TAU/n,()=>fn(k)); };
const title=[4,4,38,248],script=[46,4,38,248],stele=[88,4,87,243];
const notice=[180,4,72,48],dancheong=[180,56,72,21],granite=[180,81,72,72],lattice=[180,157,72,92];
function skin(m,p,patch=granite,c=0xffffff) {
  if(!m.near)return m.face(...p,c);
  const [x,y,w,h]=patch;
  const uv=(u,v)=>[(u-2.304)/251.392,1-(v-2.304)/251.392];
  m.face(...p,c,TEX.screen,[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)]);
}

// Treads are separate from the fine masonry. A continuous top at each level
// keeps walking independent of the seams between the individual stones.
function deck(m,x,z,w,d,b,y,c,top=c) {
  m.tread(x,z,w,d,y);
  if(!m.near||w*d<16)return m.box(x,z,w,d,b,y,c,0,1,1,top);
  const lo=rect(x,z,w,d,b),hi=rect(x,z,w,d,y);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(lo[i],lo[j],hi[j],hi[i],c);
  }
  const n=Math.ceil(w/3.148),k=Math.ceil(d/3.148);
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const u=x+((i+.5)/n-.5)*w,v=z+((j+.5)/k-.5)*d;
    const p=rect(u,v,w/n,d/k,y);
    // Rotate the grain so the small flecks do not form long rows.
    const a=Math.floor(4*rand(i,j));
    skin(m,p.slice(a).concat(p.slice(0,a)),granite,tint(top,1.111+.035*rand(v,u)));
  }
}
function stairs(m,x,z,w,d,b,y,count) {
  for(let i=0;i<count;i++){
    const t=b+(y-b)*(i+1)/count,u=z+d*(count-i-.5)/count;
    deck(m,x,u,w,d/count,b-.04,t,tint(ash,.87),tint(limestone,.91+.07*rand(i,y)));
    if(m.near)skin(m,wall(x,u+d/count/2+.017,w-.05,t-(y-b)/count+.02,t-.028),granite,ash);
  }
}
function terrace(m,x,z,w,d,b,y,c,top,rows) {
  deck(m,x,z,w,d,b,y,tint(c,.68),top);
  if(!m.near)return;
  for(let j=0;j<rows;j++){
    const n=Math.ceil(w/(1.14+.14*(j%2)));
    const edge=i=>x+w*(i/n-.5)+(i===0||i===n?0:.26*(rand(j,i)-.5));
    for(let i=0;i<n;i++){
      const a=edge(i)+.013,u=edge(i+1)-.013;
      const floor=b+(y-b)*j/rows+.01,h=b+(y-b)*(j+1)/rows-.012;
      const v=z+d/2+.087+.076*rand(i,j),r=.043+.05*rand(j,i);
      const p=[[a+r,floor,v],[u-r,floor,v],[u,floor+.053,v],[u,h-.045,v],[u-r,h,v],[a+r,h,v],[a,h-.04,v],[a,floor+.063,v]];
      const tone=tint(c,.87+.21*rand(a,h));
      const mid=[(a+u)/2,(floor+h)/2,v+.046];
      for(let l=0;l<8;l++){
        const start=p[l],end=p[(l+1)%8],back=q=>[q[0],q[1],z+d/2-.02];
        m.tri(start,end,mid,tint(tone,.97+.031*(l%3)));
        m.face(start,back(start),back(end),end,tint(tone,.8));
      }
    }
  }
}
function leaves(m,x,y,z,w,h,d,c,n=7) {
  n=m.near?n:5;
  const level=(j,k,q)=>list(n,i=>{
    const u=.83+.29*rand(i+x,z+j);
    const a=TAU*i/n+.16*j;
    return [x+w*k*sin(a)*u,y+h*(q+.18*rand(y+i,j+x)),z+d*k*cos(a)*u];
  });
  const lo=level(0,1,-.32),hi=m.near?level(1,.84,.36):lo;
  for(let i=0;i<n;i++){
    const k=(i+1)%n,tone=tint(c,.89+.25*rand(i+y,z));
    m.tri([x,y-h,z],lo[k],lo[i],tint(tone,.75));
    if(m.near)m.face(lo[i],lo[k],hi[k],hi[i],tone);
    m.tri(hi[i],hi[k],[x+w*.11,y+h,z-d*.13],tint(tone,1.12));
  }
}
function shrub(m,x,z,y,h,w,c) {
  leaves(m,x,y+.47*h,z,w,h*.54,w,c);
  if(!m.near)return;
  for(let i=0;i<4;i++){
    const [a,b,d]=polar(x,z,.68*w,y+h*(.24+.32*rand(i,x)),1.57*i+z);
    leaves(m,a,b,d,w*.44,h*.31,w*.42,tint(c,.95+.14*rand(x,i)),5);
  }
}
function willow(m,x,z,h,twist) {
  const at=(r,y,t)=>polar(x,z,r*h,y*h,twist+t);
  const fork=at(.063,.35,.3);
  m.beam([x,-.28,z],fork,.046*h,bark,7);
  m.rect(x,z,.073*h,.073*h,h*.38);
  for(let i=0;i<6;i++){
    const a=2.4*i,t=.58+.23*rand(i,z),r=.19+.12*rand(x,i);
    const p=at(.122,t*.78,a-.33),v=at(r,t,a),c=tint(olive,.83+.25*rand(i,x));
    m.beam(fork,p,.024*h,bark);
    m.beam(p,v,.014*h,bark);
    leaves(m,...v,h*.178,h*.192,h*.154,c);
    if(!m.near)continue;
    for(let k=0;k<5;k++){
      const g=a+(k-2)*.54,base=polar(v[0],v[2],h*.139,v[1]-.024*h,g+twist);
      const droop=h*(.18+.29*rand(k+i,z));
      const p=[base[0]+.033*h*sin(g),base[1]-droop*.42,base[2]+.033*h*cos(g)];
      leaves(m,...p,h*.061,droop*.69,h*.058,tint(c,1.13),5);
      for(let j=0;j<5;j++){
        const e=polar(p[0],p[2],h*.043,p[1],1.257*j+g);
        const edge=[e[0]+.021*h*cos(j),e[1],e[2]+.021*h*sin(j)];
        const end=[e[0]-.018*h,e[1]-droop*(.53+.41*rand(k,j)),e[2]-.008*h];
        m.tri(e,edge,end,tint(c,.94+.32*rand(j,i)));
      }
    }
  }
}
function garden(m,pillar) {
  const ground=pillar?-.291:-.1,path=ground+.036;
  deck(m,0,0,20,20,ground-.231,ground,grass);
  const w=pillar?6.47:7.7,d=pillar?5:6.61;
  const start=d*.5+1.69;
  deck(m,0,0,w+3,start*2,ground-.12,path,tint(sand,.84),sand);
  deck(m,0,(start+10)/2,3.313,10-start,ground-.11,path,tint(sand,.84),sand);
  if(pillar)deck(m,0,0,w+.791,d+.791,ground,-.141,ash,0x9c9981);
  deck(m,0,0,w,d,ground-.094,0,ash,pillar?0x66804b:0xc2b99f);
  const n=pillar?13:15;
  if(m.near)for(let i=0;i<n;i++){
    const x=(i+.5-n/2)*w/n;
    skin(m,wall(x,d/2+.03,w/n-.014,pillar?-.143:-.069,.012),granite,tint(ash,.85+.16*rand(i,1)));
  }
  for(const s of both){
    if(pillar){
      for(let i=0;i<6;i++){
        const x=s*(4.84+.25*rand(s,i)),z=1.8-1.4*i;
        shrub(m,x,z,ground,1.58+1.71*rand(x,z),.92,tint(pine,.94+.33*rand(i,s)));
      }
      m.rect(s*4.97,-1.8,1.26,8.17,1.38);
    }else{
      for(let i=0;i<4;i++)shrub(m,s*(5.48+.34*rand(i,s)),1.74-1.27*i,-.09,1.22+.48*rand(s,i),1.04,olive);
      m.rect(s*5.68,-.12,1.27,4.82,1.16);
    }
    willow(m,s*(pillar?7.25:6.78),s<0?-4.33:-6.76,pillar?8.3:9.6,s*.57);
    if(pillar)shrub(m,s*6.661,3.767,ground,3.987,.924,0x425d39);
    else pineTree(m,s*3.54,-8.453,ground,5.498+.965*s,.914*s);
  }
  for(let i=0;i<10;i++)shrub(m,(i-4.5)*1.16,-5.32,ground,1+.31*rand(i,4),.9,tint(pine,1+.29*rand(6,i)));
  m.rect(0,-5.32,11.81,1.13,1.07);
  if(m.near)for(let i=0;i<140;i++){
    const x=(i%2?-1:1)*(w*.5+1.69+2.43*rand(i,0)),z=rand(0,i)*11-4.7;
    for(let j=0;j<3;j++){
      const k=2.4*j+x;
      m.tri([x-.052,ground-.02,z],[x+.045,ground-.02,z+.037],polar(x,z,.17,ground+.19+.18*rand(i,j),k),tint(grass,1+.41*rand(j,i)));
    }
  }
}

// Radius in these profiles is the distance to a flat. The south face
// meets +Z so the engraved doors and the title remain legible head-on.
const corner=(n,i,y,r)=>polar(0,0,r/cos(PI/n),y,(2*i-1)*PI/n);
function courses(m,n,profile,c,cover=false) {
  const p=profile.map(([y,r])=>list(n,i=>corner(n,i,y,r)));
  for(let i=0;i<n;i++){
    const k=(i+1)%n;
    for(let j=1;j<p.length;j++){
      const t=profile[j][2]??1;
      const tone=tint(c,t*(.965+.063*rand(i,profile[j][0])));
      skin(m,[p[j-1][i],p[j-1][k],p[j][k],p[j][i]],granite,tone);
    }
    if(cover)m.tri(p.at(-1)[i],p.at(-1)[k],[0,profile.at(-1)[0],0],tint(c,1.04));
  }
}
function stoneRoof(m,n,y,t,r,next,c,lift,crown=false) {
  const lower=y+max(.081,(t-y)*.38),upper=y+max(.122,(t-y)*.65);
  const steps=m.near?4:1;
  const profile=[[y,r*.54]];
  for(let i=1;i<=steps;i++){
    const u=y+(lower-y)*i/steps,b=r*(.54+.31*i/steps);
    profile.push([u,b,.69+.047*i]);
    if(i!==steps)profile.push([u,b+.032,.6]);
  }
  courses(m,n,profile,c);
  // Upturned hip tips, narrow apron and a convex underside. Several of
  // the surviving pagoda slabs instead have a straight, level fascia.
  const div=m.near?min(10,2*Math.floor(next*Math.tan(PI/n)/.029)):2;
  for(let i=0;i<n;i++){
    const edge=(j,h,rad,bend)=>{
      const q=j/div;
      const p=mix(corner(n,i,h,rad),corner(n,i+1,h,rad),q);
      // Keep the tips of the final slab within the measured total height.
      const curl=crown?min(lift,t-upper-.023):lift;
      p[1]=min(crown?t:Infinity,h+bend*curl*abs(2*q-1)**3);
      return p;
    };
    const verts=j=>[edge(j,lower,r*.85,0),edge(j,lower+.018,r,1),
      edge(j,upper,r,1),edge(j,upper+.036,r*.92,.85),edge(j,t,next,0)];
    for(let k=0;k<div;k++){
      const a=verts(k),b=verts(k+1);
      for(let v=0;v<4;v++){
        const q=tint(c,[.85,.98,1.16,1.06][v]*(.954+.071*rand(i,k)));
        skin(m,[a[v],b[v],b[v+1],a[v+1]],granite,q);
      }
    }
    m.tri(corner(n,i,t,next),corner(n,i+1,t,next),[0,t,0],tint(c,1.13));
    if(m.near){
      const a=verts(0);
      m.beam(a[2],[a[4][0],a[4][1]-.023,a[4][2]],n===4 ? .046:.039,tint(c,1.16));
    }
  }
}
function pilasters(m,y,t,r,w,middle=false) {
  if(!m.near)return;
  rot(m,4,()=>{
    for(const i of (middle?[-1,0,1]:both)){
      const x=i*(r-w/2);
      m.box(x,r-.012,w,.096,y,t,0xbdb3a1);
      skin(m,wall(x,r+.058,w-.022,y+.014,t-.016),granite,0xe6dbc8);
    }
  });
}
export function haegutap(m) {
  garden(m,false);
  // Two broad plinth stones below the single, panelled foundation.
  courses(m,4,[[-.08,1.53],[.194,1.52,.83],[.242,1.49],[.249,1.32,1.17],[.408,1.32,.84],
    [.435,1.35],[.483,1.35],[.536,1.28,1.17],[.547,.965],[.764,.942],[.807,.91,1.16],
    [.823,.647],[1.428,.622,.91],[1.462,.748,.72],[1.523,.911,.82],[1.606,.91],[1.639,.87,1.09],
    [1.667,.608,1.15],[1.715,.592]],0xd0c9bb,true);
  pilasters(m,.82,1.44,.633,.154,true);
  m.rect(0,0,3.06,3.06,.31);
  m.rect(0,0,2.65,2.65,.53);
  m.rect(0,0,1.91,1.91,5.93);
  // Widths and heights are taken in sequence from the complete side view.
  const body=[.452,.35,.322,.296,.265,.237,.208,.174,.141];
  const edges=[.81,.787,.738,.676,.626,.562,.501,.463];
  const peaks=[2.56,3.166,3.708,4.223,4.667,5.141,5.563,5.93];
  for(let i=0;i<8;i++){
    const base=i?peaks[i-1]:1.715,t=peaks[i],r=body[i];
    const y=t-[.292,.25,.242,.219,.217,.205,.184,.171][i];
    const c=tint(0xddd3c0,.984-.014*i);
    courses(m,4,[[base,r],[y,r-.006,.963]],c);
    pilasters(m,base,y,r,r*.285);
    const lift=[.144,.13,0,0,.112,0,.086,.062][i];
    stoneRoof(m,4,y,t,edges[i],body[i+1]+.049,tint(0xc6bda8,1-.015*i),lift,i===7);
  }
  if(!m.near)return;
  // Shallow engraved paired leaves, centre seam, crossbar and lock.
  const mark=0x776855;
  skin(m,wall(0,.473,.504,1.762,2.205),granite,0xc4b8a4);
  for(const x of [-.244,0,.244])
    m.face(...wall(x,.49,.027,1.764,2.207),mark);
  for(const y of [1.758,2.176])
    m.face(...wall(0,.49,.462,y,y+.027),mark);
  for(const i of both){
    m.face(...wall(.197*i,.502,.073,1.882,1.91),mark);
    m.face(...wall(.197*i,.502,.073,2.092,2.122),mark);
    m.face(...wall(.035*i,.51,.025,1.964,2.032),mark);
  }
  m.face(...wall(0,.51,.086,2.031,2.056),mark);
  m.face(...wall(0,.524,.155,1.932,1.985),0x60503d);
  m.face(...wall(0,.542,.09,1.942,1.965),0xb49c73);
  for(const y of [.249,.546])rot(m,4,()=>{
    const r=y>.5 ? .966:1.32;
    for(const x of both)m.face(...wall(x*.582,r+.021,.027,y,y+.15),0x8c816f);
  });
}

// Folded lotus petals, each with a central vein and a smaller interior leaf.
function petal(m,x,z,y,w,h,depth,c) {
  const p=(u,v,k)=>[x+w*u,y+h*v,z+depth*k];
  const rim=[p(0,0,0),p(.46,.26,.51),p(.39,.76,.54),p(0,1,.16),p(-.39,.76,.54),p(-.46,.26,.51)];
  const mid=p(0,.48,1);
  for(let i=0;i<6;i++)m.tri(rim[i],rim[(i+1)%6],mid,tint(c,.856+.079*(i%4)));
  for(const s of both){
    m.tri(p(0,.116,.57),p(s*.28,.585,.96),p(0,.82,.94),tint(c,1.05+.095*s));
    m.tri(p(0,.116,.57),mid,p(s*.28,.585,.96),tint(c,.935+.032*s));
  }
}
function lotusSeat(m) {
  courses(m,6,[[-.06,.805],[.105,.79],[.142,.75,1.08],[.154,.565,.87],[.316,.565,.81],
    [.359,.587,.95],[.413,.592,.77],[.559,.584],[.606,.453,1.16]],0xd6cdbc,true);
  const n=m.near?24:12;
  courses(m,n,[[.594,.445],[.657,.496,.66],[.735,.54,.84],[.853,.559],[.973,.524,1.1],
    [1.071,.456,.99],[1.13,.415,.82]],0x90877f);
  courses(m,6,[[1.118,.423],[1.153,.578,.68],[1.198,.61,.8],[1.317,.614],
    [1.352,.569,1.12],[1.373,.339],[1.401,.336,.84]],0xd9d2c4,true);
  m.block(list(6,i=>{const [x,,z]=corner(6,i,0,.804);return [x,z];}),.192);
  m.block(list(6,i=>{const [x,,z]=corner(6,i,0,.628);return [x,z];}),4.64);
  if(!m.near)return;
  rot(m,6,()=>{
    // The lower pedestal has a lobed recess beneath each downturned lotus.
    const arc=[[-.28,.188],[-.241,.236],[-.137,.273],[-.084,.252],[0,.309],[.084,.252],[.137,.273],[.241,.236],[.28,.188]];
    for(let i=0;i<arc.length-1;i++){
      const [x,b]=arc[i],[u,t]=arc[i+1];
      m.face([x,b,.589],[u,t,.589],[u,t-.028,.589],[x,b-.028,.589],0x8c806f);
    }
    petal(m,0,.583,.554,.49,-.178,.081,0xccc0aa);
    for(const s of both)petal(m,s*.223,.592,.538,.169,-.117,.066,0xc2b6a1);
    petal(m,-.329,.572,.414,.155,.219,.088,0xd6cdbc);
    for(let j=-2;j<=2;j++)
      petal(m,j*.132,.608,1.158,.143,.166,.068,tint(0xded5c4,1-.04*abs(j)));
  });
}
function dharaniRoof(m,y,t,r,next,hue,flowers=false,crown=false) {
  stoneRoof(m,6,y,t,r,next,hue,r*.15,crown);
  if(!m.near)return;
  rot(m,6,()=>{
    const x=-r/Math.sqrt(3);
    petal(m,x,r-.04,y+(t-y)*.5,.119,min(.113,(t-y)*.5),.092,tint(hue,1.16));
    if(flowers)for(let i=-2;i<=2;i++)
      petal(m,i*r*.186,r*.78,y+.129,.105,-.099,.063,0x9d9182);
  });
}
export function haedara(m) {
  garden(m,true);
  lotusSeat(m);
  const y=1.391,t=3.718;
  for(let i=0;i<6;i++){
    const edge=k=>corner(6,k,y,.251),top=k=>corner(6,k,t,.249);
    skin(m,[edge(i),edge(i+1),top(i+1),top(i)],i?script:title,i?0xf3f1ed:0xfffdf6);
  }
  dharaniRoof(m,t,4.024,.551,.263,0x8f8575,true);
  // Six seated reliefs occupy the band above the lowest eaves.
  courses(m,6,[[4.02,.224],[4.061,.224],[4.09,.194],[4.187,.195]],0x918472);
  if(m.near)rot(m,6,()=>{
    const tone=0xb7a890;
    m.ring(0,.217,.038,.031,4.126,.042,.036,4.174,tone,6);
    m.ring(0,.215,.057,.048,4.072,.036,.035,4.142,tone,6);
    m.ring(0,.236,.089,.048,4.046,.076,.041,4.082,0xb3a18a,8);
    m.beam([-.041,4.121,.237],[.013,4.081,.27],.028,0xcebea9);
    m.beam([.04,4.121,.236],[-.013,4.081,.27],.028,0xbbae99);
  });
  dharaniRoof(m,4.181,4.352,.346,.176,0x938879);
  courses(m,12,[[4.346,.151],[4.387,.19,.82],[4.433,.17],[4.476,.112,1.16]],0x6d655f);
  dharaniRoof(m,4.474,4.64,.251,.089,0x80776d,false,true);
}

// Academy roof sections. The lower part of a hapgak roof slopes down on
// all four sides. Its short end slope stops below the wooden gable.
function roof(m,w,d,y,rise,hip,doubleEave,fine=true) {
  const rx=w*.5,rz=d*.5,knee=.54;
  const half=hip?rx-min(d*.277,w*.214):rx-.13;
  const line=(t,u)=>{
    const sweep=.17+.23*(1-t)**2;
    return y+rise*(.45*t+.55*t*t)+sweep*abs(u)**5;
  };
  const front=(t,u)=>[(rx+(half-rx)*min(1,t/knee))*u,line(t,u),rz*(1-t)];
  const side=(t,u)=>[rx+(half-rx)*t/knee,line(t,u),rz*(1-t)*u];
  const levels=m.near?[0,.256,knee,.78,1]:[0,knee,1];
  const lower=([x,b,z],h)=>[x,b-h,z];
  const soffit=doubleEave ? .29:.208;
  function slope(point,width,steps,sideFace) {
    const count=4*Math.round(width/(fine?1.01:1.373));
    const n=m.near?count/4:4;
    for(let i=0;i<n;i++){
      const a=2*i/n-1,b=2*(i+1)/n-1,l=point(0,a),r=point(0,b);
      for(let j=1;j<steps.length;j++){
        const t=steps[j-1],u=steps[j];
        m.face(point(t,a),point(t,b),point(u,b),point(u,a),tint(0x978f81,.9+.052*rand(j,i)),m.near?TEX.tile:0,
          [[.0625,t],[.5625,t],[.5625,u],[.0625,u]]);
      }
      m.face(lower(l,soffit),lower(r,soffit),r,l,tile);
      if(m.near){
        const inside=([x,h,z])=>[x*.694,h-soffit-.19,z*.694];
        m.face(lower(l,soffit),lower(r,soffit),inside(r),inside(l),doubleEave?green:wood);
      }
    }
    if(!m.near)return;
    for(let j=0;j<count;j++){
      const u=2*(j+.5)/count-1,delta=.113/width;
      const base=point(0,u);
      const tip=(x,h,k)=>[base[0]+(sideFace?k:x),base[1]+h,base[2]+(sideFace?x:k)];
      // Curved ridge tiles run up the slope from the round eave ends.
      const c=tint(ridge,.89+.17*rand(j,w));
      if(fine){
        for(let i=1;i<steps.length;i++){
          const a=steps[i-1],b=steps[i],v=point(a,u),t=point(b,u);
          for(const side of both){
            const edge=q=>point(q,u+side*delta);
            m.face(edge(a),edge(b),lower(t,-.066),lower(v,-.066),tint(c,side>0?1:.76));
          }
        }
        const cap=list(7,i=>tip(.084*cos(TAU*i/7),-.014+.084*sin(TAU*i/7),.042));
        for(let i=0;i<7;i++)m.tri(cap[i],cap[(i+1)%7],tip(0,-.016,.061),tint(0x9c9484,.86+.039*(i%4)));
      }
      // Carved eave and rafter tails. The rear hall and pavilion carry
      // a second, shorter rank above the main supporting timbers.
      const a=tip(-.066,-soffit-.06,.012),b=tip(.066,-soffit-.06,.012);
      m.face(a,b,tip(.066,-soffit+.066,.012),tip(-.066,-soffit+.066,.012),tint(0xc4a17b,.94+.09*rand(j,y)));
      const foot=p=>[p[0]*.7,p[1]-.17,p[2]*.7];
      m.face(a,b,foot(b),foot(a),j%2?0x865944:0x794b34);
      if(doubleEave)m.face(tip(-.073,-.194,.029),tip(.073,-.194,.029),tip(.073,-.112,.029),tip(-.073,-.112,.029),0xe0caa1);
    }
  }
  rot(m,2,()=>{
    slope(front,w,levels,false);
    if(hip)slope(side,d,levels.slice(0,levels.indexOf(knee)+1),true);
    // The gable is set inside the rake tiles. On the shrine the deep
    // weatherboard hangs down to the outer crossbeam.
    const start=hip?knee:0,inner=half-(hip ? .39 : .429);
    const floor=hip?line(knee,0)-.088:y-.731;
    for(const s of both){
      const eave=u=>front(u,s);
      for(let i=1;i<levels.length;i++){
        const a=levels[i-1],b=levels[i];
        if(m.near)m.beam(eave(a),eave(b),.193,ridge,5);
        if(a<start)continue;
        const board=(t,bottom)=>[inner,bottom?floor:line(t,1)-.115,s*rz*(1-t)];
        m.face(board(a,true),board(b,true),board(b,false),board(a,false),0x664132);
        if(m.near)m.beam(board(a,false),board(b,false),.164,wood);
      }
      if(m.near){
        const n=Math.ceil(rz*(1-start)/.241);
        for(let i=0;i<n;i++){
          const u=start+(1-start)*(i+.5)/n,z=s*rz*(1-u);
          m.face([inner+.026,floor,z-.03],[inner+.026,floor,z+.03],
            [inner+.026,line(u,1)-.18,z+.03],[inner+.026,line(u,1)-.18,z-.03],0x4e3027);
        }
      }
    }
  });
  const crest=(t,h)=>[half*t,y+rise+.177*abs(t)**5+h,0];
  const n=m.near?12:4;
  for(let k=0;k<n;k++){
    const a=2*k/n-1,b=2*(k+1)/n-1;
    m.beam(crest(a,.04),crest(b,.04),.283,ridge);
    if(m.near){
      m.beam(crest(a,.184),crest(b,.184),.211,tile,5);
      m.beam(crest(a,.287),crest(b,.287),.139,ridge);
    }
  }
  if(m.near)for(const i of both)
    m.beam(crest(i,.128),[i*(half+.104),y+rise+.662,0],.162,tile,5);
  m.rect(0,0,w*.92,d*.938,y+rise+.45,y-.547);
}
function post(m,x,z,b,t,r=.148,ornate=false) {
  const n=m.near?10:5;
  if(ornate)m.ring(x,z,r*1.46,r*1.46,b,r*1.26,r*1.26,b+.287,0xe8ddca,n);
  m.ring(x,z,r,r,b+(ornate ? .273:0),r*.828,r*.828,t,ornate?0x743623:red,n,null);
  m.rect(x,z,r*2,r*2,t);
  if(!m.near)return;
  m.ring(x,z,r*.947,r*.947,t-.251,r*.93,r*.93,t,green,n,null);
  for(const [y,c] of [[t-.235,0x449581],[t-.176,gold],[t-.064,0x448479]])
    m.ring(x,z,r*.967,r*.967,y,r*.971,r*.971,y+.041,c,n,null);
}
function lintel(m,w,z,t,bays,ornate=false) {
  m.box(0,z,w+.15,.213,t-.13,t+.186,green);
  if(!m.near)return;
  for(let i=0;i<bays;i++){
    const x=w*((i+.5)/bays-.5);
    skin(m,wall(x,z+.137,w/bays-.102,t-.076,t+.147),dancheong);
  }
  for(const dy of [-.107,.176])
    m.box(0,z+.029,w+.09,.208,t+dy,t+dy+.044,dy>0?red:0xbd905c);
  for(let i=0;i<=bays;i++){
    const x=w*(i/bays-.5);
    const arms=ornate?2:1;
    for(let j=0;j<arms;j++){
      const u=t+.054+j*.199,r=.237+j*.119;
      m.box(x,z+.068,r*1.54,.36,u-.068,u+.088,red);
      m.beam([x,u-.076,z-.093],[x,u+.081,z+r+.112],.149,green);
      m.box(x,z+r+.09,.196,.147,u+.014,u+.142,0x488574);
      skin(m,wall(x,z+r+.182,.146,u+.037,u+.112),dancheong);
      if(ornate)for(const s of both)
        m.beam([x,u,z+.088],[x+s*(r+.081),u+.156,z+.088],.127,0x437564);
    }
  }
}
function windowBay(m,x,z,y,w,h,leaves=2) {
  m.box(x,z,w+.104,.093,y-.053,y+h+.065,wood);
  if(!m.near)return;
  for(let k=0;k<leaves;k++){
    const a=x+w*((k+.5)/leaves-.5);
    m.box(a,z+.041,w/leaves-.012,.078,y,y+h,0x253f31);
    skin(m,wall(a,z+.113,w/leaves-.107,y+.086,y+h-.079),lattice,0xe3e3c9);
    m.face(...wall(a,z+.139,w/leaves-.076,y+h*.243,y+h*.243+.051),0x1f3d31);
  }
}
function floorboards(m,w,d,b,y) {
  deck(m,0,0,w,d,b,y,wood,0xa06a4a);
  if(!m.near)return;
  const n=Math.ceil(d/.28);
  for(let j=0;j<n;j++)for(let i=0;i<4;i++){
    const x=(i-1.5)*w/4,z=d*((j+.5)/n-.5);
    m.face(...rect(x,z,w/4-.031,d/n-.023,y+.027),tint(0xad7856,.84+.19*rand(i,j)));
  }
}
function lectureHall(m) {
  const w=9.98,d=6.25,y=1.29,t=3.714;
  floorboards(m,5.023,6.4,1.083,y);
  // Ondol rooms flank the open two-bay maru. Both inner side walls
  // have wooden lattice leaves. The route between the rooms stays open.
  for(const s of both){
    const x=s*w*.375;
    m.box(x,0,w*.25,d-.24,1.117,t+.324,plaster);
    m.rect(x,0,w*.25,d-.24,t+.324);
    m.frame(x,0,s*PI/2,()=>{
      for(const j of [-1,0,1])
        windowBay(m,j*d/3,w*.125+.027,1.463,1.705,1.945);
      for(const j of [-1,1])
        m.box(j*d/6,w*.125+.105,.144,.136,1.286,t+.164,wood);
    });
    m.frame(x,0,-s*PI/2,()=>{
      for(const j of [-1,1]){
        m.box(j*d/6,w*.125+.01,.132,.131,1.25,t+.113,wood);
        windowBay(m,j*d/3,w*.125+.046,1.787,1.135,1.399);
      }
      m.box(0,w*.125+.012,d,.12,1.168,1.524,wood);
    });
  }
  rot(m,2,()=>{
    for(let i=-2;i<=2;i++)post(m,i*w/4,d/2,1.136,t,.151);
    for(const s of both){
      windowBay(m,s*w*.375,d/2-.102,1.648,1.188,1.742);
      m.box(s*w*.375,d/2-.063,w*.25,.181,1.174,1.603,wood);
    }
    m.box(0,d/2+.032,w+.092,.196,1.082,1.267,red);
    lintel(m,w,d/2,t,4);
    for(const j of both)post(m,w/2,j*d/6,1.127,t,.131);
    m.box(0,d/6,5.19,.193,t-.036,t+.179,wood);
  });
  for(let i=-2;i<=2;i++)m.box(i*w/4,0,.169,d+.189,t+.025,t+.324,wood);
  m.box(0,0,w+.21,d+.186,t+.243,t+.338,0x58362b);
  roof(m,13.12,8.06,4.302,1.733,true,false);
}
function shrine(m) {
  const w=7.63,d=5.82,y=3.52,t=6.67;
  m.box(0,-.951,w,3.923,y,t+.36,plaster);
  m.rect(0,-.951,w,3.923,t+.36);
  for(let i=0;i<4;i++){
    const x=w*(i/3-.5);
    post(m,x,d/2,y,t,.187,true);
    m.box(x,1.026,.184,.172,y,t+.276,wood);
    m.box(x,1.022,.275,.268,y,y+.247,limestone);
  }
  for(const s of both){
    for(const z of [-d/2,-d/6])m.box(s*w/2,z,.148,.173,y,t+.31,wood);
    m.box(s*w/2,0,.229,d+.331,t-.127,t+.298,wood);
  }
  for(const h of [0,.999,2.041])m.box(0,1.052,w,.145,y+h,y+h+(h ? .081:.173),wood);
  // Three pairs of closed blue-green doors under the deep front porch.
  for(let i=-1;i<=1;i++){
    const x=i*w/3;
    m.box(x,1.124,1.467,.125,y+.101,y+2.172,wood);
    for(const s of both){
      const a=x+.324*s;
      m.box(a,1.19,.626,.089,y+.198,y+2.052,0x1c5757);
      if(!m.near)continue;
      for(let j=0;j<3;j++)
        m.face(...wall(a,1.251,.493,y+.284+j*.579,y+.807+j*.579),tint(0x2b6765,1+.121*rand(x,j)));
      m.disc(a-s*.237,1.285,.048,y+1.055,y+1.122,0xa58a5a,7);
    }
  }
  lintel(m,w,d/2,t,3,true);
  m.frame(0,0,PI,()=>lintel(m,w,d/2,t,3,true));
  m.box(0,0,w+.311,d+.34,t+.359,t+.484,wood);
  roof(m,9.854,8.221,t+.681,1.947,false,true);
}
function gate(m,z,b) {
  m.frame(0,z,0,()=>{
    const t=b+2.606;
    rot(m,2,()=>{
      for(const x of [-3.84,-1.28,1.28,3.84])post(m,x,.76,b,t,.129);
      lintel(m,7.68,.76,t,3);
      m.box(3.84,0,.117,1.49,b+.032,t+.01,red);
      m.rect(3.84,0,.182,1.52,t);
      m.rect(2.56,0,2.536,.252,t);
      // The centre bay remains open. Side doors have vertical planks,
      // black strap hinges and a bronze knocker on each leaf.
      m.box(2.56,0,2.558,.113,b+.045,t-.144,0x783527);
      if(m.near)for(let j=0;j<14;j++)
        m.box(1.372+j*.183,0,.167,.168,b+.064,t-.163,tint(red,.974+.144*rand(j,z)));
      if(!m.near)return;
      for(const s of both)m.frame(2.56,0,s>0?0:PI,()=>{
        m.box(0,.094,.083,.104,b+.06,t-.162,wood);
        for(const u of both){
          for(const h of [.38,1.861])m.box(1.06*u,.108,.395,.048,b+h,b+h+.083,0x393729);
          const at=i=>[u*.147+.076*cos(TAU*i/7),b+1.107+.076*sin(TAU*i/7),.165];
          m.box(u*.147,.13,.146,.078,b+1.105,b+1.22,0x4f4534);
          for(let i=0;i<7;i++)m.beam(at(i),at(i+1),.031,0xb3986b);
        }
      });
    });
    for(const x of [-3.84,-1.28,1.28,3.84])
      m.box(x,0,.182,1.923,t+.02,t+.251,red);
    m.box(0,0,7.734,1.631,t+.204,t+.31,wood);
    roof(m,8.883,3.41,t+.543,.977,false,false,false);
  });
}
function fence(m,x,z,w,b,a=0) {
  m.frame(x,z,a,()=>{
    const t=b+1.623;
    m.box(0,0,w,.494,b-.167,t-.073,0xd9caad);
    m.box(0,0,w,.525,b-.19,b+.69,ash,m.near?TEX.stone:0,2.11,.57);
    m.box(0,0,w+.022,.714,t-.118,t,ridge);
    m.rect(0,0,w,.545,t+.106);
    rot(m,2,()=>{
      const p=(u,k)=>[w*u,t+.245*k,.425*(1-k)];
      const n=m.near?Math.ceil(w/1.707):1;
      for(let i=0;i<n;i++){
        const a=i/n-.5,c=(i+1)/n-.5;
        m.face(p(a,0),p(c,0),p(c,1),p(a,1),0x928874,m.near?TEX.tile:0);
      }
    });
    if(m.near)m.beam([-w/2,t+.242,0],[w/2,t+.242,0],.147,tile,5);
  });
}
function pavilion(m) {
  m.frame(4.73,20.6,0,()=>{
    const t=3.182;
    floorboards(m,3.28,3.28,.502,.729);
    m.frame(-1.64,0,PI/2,()=>stairs(m,0,0,1.32,1.51,0,.729,5));
    rot(m,4,k=>{
      post(m,1.5,1.5,.42,t,.126);
      m.box(1.5,1.5,.365,.373,-.146,.548,limestone);
      m.box(0,1.51,3.227,.206,.397,.665,wood);
      lintel(m,3,1.5,t,1,true);
      const rail=(a,b)=>{
        const x=(a+b)/2,w=b-a;
        for(const h of [.843,1.197,1.442])
          m.box(x,1.5,w,.089,h,h+.069,h===1.442?green:red);
        m.rect(x,1.5,w,.105,1.511);
        if(!m.near)return;
        const n=Math.ceil(w/.427);
        for(let i=0;i<=n;i++){
          const q=a+i*w/n;
          m.box(q,1.5,.072,.072,.722,1.523,red);
          if(i===n)continue;
          const mid=q+w/(2*n);
          const diamond=[[q+.041,1.057,1.5],[mid,1.181,1.5],[q+w/n-.041,1.057,1.5],[mid,.924,1.5]];
          for(let j=0;j<4;j++)m.beam(diamond[j],diamond[(j+1)%4],.037,gold);
        }
      };
      if(k===1){
        rail(-1.41,-.652);
        rail(.652,1.41);
      }else rail(-1.41,1.41);
    });
    m.box(0,0,3.181,3.177,t+.284,t+.493,wood);
    roof(m,5.23,5.172,t+.646,1.573,true,true);
  });
}
function dormitory(m) {
  // Two wings of the L-shaped eastern building share the northeast corner.
  for(const [x,z,w,d,a] of [[20.43,-9.7,14.654,6.062,0],[24.64,-4.49,8.027,6.173,PI/2]]){
    m.frame(x,z,a,()=>{
      const n=Math.round(w/2.263),b=1.123,t=3.721;
      const span=w-1.927,depth=d-1.697;
      m.box(0,0,span+.622,depth+.618,b,b+.287,ash);
      m.rect(0,0,span+.622,depth+.618,t);
      m.box(0,0,span,depth,b+.277,t+.266,plaster);
      rot(m,2,()=>{
        for(let i=0;i<=n;i++){
          m.box(span*(i/n-.5),depth/2,.118,.152,b+.283,t+.096,wood);
          if(i<n)windowBay(m,span*((i+.5)/n-.5),depth/2+.047,1.964,1.24,1.297);
        }
        m.box(0,depth/2,span,.174,1.39,1.635,red);
        m.box(0,depth/2,span,.18,t,t+.218,wood);
      });
      roof(m,w,d,t+.452,1.331,true,false,false);
    });
  }
}
function memorial(m) {
  m.frame(-2.43,10.7,0,()=>{
    m.box(0,0,1.611,1.03,.012,.523,ash);
    m.box(0,0,1.49,.954,.518,.578,limestone);
    m.rect(0,0,1.61,1.03,.578);
    m.box(0,0,.877,.364,.567,2.952,0x433f39);
    m.rect(0,0,.897,.384,3.33);
    if(m.near)skin(m,wall(0,.204,.841,.588,2.937),stele);
    m.box(0,0,1.019,.526,2.901,2.984,ash);
    // Saddle-shaped cap with four curled corners and a pair of volutes.
    const u=m.near?12:4,v=m.near?6:2;
    const pt=(i,j,k)=>{
      const a=i*2/u-1,b=j*2/v-1,h=2.927+.136*abs(a)**3+.092*b*b;
      return [.692*a,h+(k ? .174:0),.438*b];
    };
    for(let i=0;i<u;i++)for(let j=0;j<v;j++){
      m.face(pt(i,j,0),pt(i+1,j,0),pt(i+1,j+1,0),pt(i,j+1,0),0x8e826e);
      skin(m,[pt(i,j,1),pt(i+1,j,1),pt(i+1,j+1,1),pt(i,j+1,1)],granite,limestone);
    }
    for(const j of [0,v])for(let i=0;i<u;i++)
      m.face(pt(i,j,0),pt(i+1,j,0),pt(i+1,j,1),pt(i,j,1),ash);
    for(const i of [0,u])for(let j=0;j<v;j++)
      m.face(pt(i,j,0),pt(i,j+1,0),pt(i,j+1,1),pt(i,j,1),limestone);
    if(!m.near)return;
    for(const s of both){
      m.beam([s*.348,3.21,-.226],[s*.348,3.21,.226],.266,ash,10);
      const p=t=>[s*(.348+(.135-.083*t)*cos(t*8)),3.207+(.135-.083*t)*sin(t*8),.239];
      for(let i=0;i<12;i++)m.beam(p(i/12),p((i+1)/12),.042,limestone);
    }
  });
  m.frame(-4.4,11.42,0,()=>{
    m.box(0,0,1.624,.604,0,.268,0xdedbd1);
    m.box(0,0,1.479,.228,.261,1.154,0xc2ccc9);
    if(m.near)skin(m,wall(0,.143,1.358,.326,1.104),notice);
    m.rect(0,0,1.62,.51,1.156);
  });
}
function pineTree(m,x,z,y,h,t) {
  const foot=[x,y-.316,z],fork=polar(x,z,h*.078,y+h*.517,t),tip=polar(x,z,h*.159,y+h*.922,t-.37);
  m.beam(foot,fork,.047*h,bark,6);
  m.beam(fork,tip,.028*h,bark,6);
  m.rect(x,z,h*.097,h*.097,y+h*.47);
  const n=m.near?7:4;
  for(let i=0;i<n;i++){
    const u=i/n,base=mix(fork,tip,u);
    const end=polar(base[0],base[2],h*(.293-.174*u),base[1]+h*.137,t+2.399*i);
    if(m.near)m.beam(base,end,h*.021,bark);
    leaves(m,...end,h*.214,h*.115,h*.199,tint(pine,.846+.226*u));
  }
  leaves(m,...tip,h*.222,h*.149,h*.221,0x486235);
}
function zelkova(m) {
  // Natural monument 129. The measured girths imply radii of about
  // 1.59 m at ground and 1.23 m at breast height. The trunk is hollow.
  m.frame(-27.7,18.4,0,()=>{
    const n=m.near?18:9;
    const rings=[[0,1.593,0],[1.37,1.232,.22],[3.483,1.287,.39],[5.991,1.075,.09],[8.132,.816,-.627]];
    const p=(j,i)=>{
      const [y,r,u]=rings[j],a=(i+.5)*TAU/n;
      return polar(u,-.217*j,r*(.895+.197*rand(i%n,j)),y,a);
    };
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
      const c=tint(bark,.762+.279*rand(i,6));
      const a=p(j,i),b=p(j,i+1),u=p(j+1,i+1),v=p(j+1,i);
      if(j<2&&(i===n-1||i===0||i===n-2)){
        const back=q=>[q[0]*.64,q[1],q[2]-.647];
        m.face(back(a),back(b),back(u),back(v),0x281e18);
        if(!j)m.face(a,b,back(b),back(a),c);
        if(j===1)m.face(u,v,back(v),back(u),c);
        if(i===0)m.face(b,u,back(u),back(b),c);
        if(i===n-2)m.face(a,v,back(v),back(a),c);
      }else{
        m.face(a,b,u,v,c);
        if(m.near)m.beam(a,v,.081,tint(c,.745));
      }
    }
    m.block(list(n,i=>{const [x,,z]=p(0,i);return [x,z];}),8.21);
    if(m.near)for(let i=0;i<n;i++){
      const a=TAU*(i+.5)/n;
      const toe=polar(0,0,2.71+1.42*rand(i,3),-.119,a-.142);
      const b=polar(0,0,2.06,.514,a);
      for(const s of both){
        const q=polar(0,0,1.477,-.12,a+s*.253);
        m.tri(q,b,toe,bark);
        m.tri(q,p(1,i),b,tint(bark,.831));
      }
    }
    for(let i=0;i<8;i++){
      const a=2.4*i,h=14.183+5.74*rand(i,0),r=5.55+.71*sin(i);
      const fork=polar(.16,-.357,2.64,h*.71,a-.43),end=polar(0,0,r,h,a);
      const v=[.11,4+.51*i,-.28];
      m.beam(v,fork,.832,tint(bark,.874),6);
      m.beam(fork,end,.547,bark,5);
      const hue=tint(olive,.835+.264*rand(i,9));
      leaves(m,...end,4.17,3.518,4.01,hue);
      if(m.near)for(let j=0;j<5;j++){
        const q=polar(end[0],end[2],1.93+.711*rand(i,j),h+2.831*rand(j,i)-.487,j*2.4);
        m.beam(mix(fork,end,.716),q,.19,bark);
        leaves(m,...q,2.521,2.69,2.184,tint(hue,.933+.232*rand(i,j)));
      }
    }
    for(let i=0;i<3;i++){
      const a=i*2.4+.8,v=polar(0,0,3.311,21+i*.637,a);
      m.beam([-.22,6,-.23],v,.478,bark,6);
      leaves(m,...v,4.702,4.471,4.69,tint(olive,.884+.101*i));
    }
    leaves(m,0,23.148,-.339,5.294,3.852,5.023,0x748947);
  });
}
export function sohyon(m) {
  // The front gate is accessible from the lane. The path continues over
  // the lecture hall floor and through the inner gate to the shrine.
  deck(m,-3.4,8.785,61.6,29.53,-.362,0,grass);
  deck(m,0,10.67,25.21,11.94,-.06,.04,sand);
  terrace(m,7.75,-4.7,41.15,18.82,-.04,1.12,0xc0ab82,0xbbaa86,3);
  stairs(m,0,4.71,2.265,2.73,.04,1.12,6);
  terrace(m,0,-21.555,25.57,14.91,.352,2.92,0xb1a38a,0xb6a17b,6);
  stairs(m,0,-14.1,2.74,4.523,1.12,2.92,10);
  terrace(m,0,-21.17,9.73,6.64,2.867,3.52,limestone,0xd1bf9e,2);
  stairs(m,0,-17.85,2.73,1.391,2.92,3.52,4);
  lectureHall(m);
  m.frame(0,-21.17,0,()=>shrine(m));
  dormitory(m);
  for(const [z,b] of [[16.11,.04],[-9.27,1.12]]){
    gate(m,z,b);
    for(const s of both)fence(m,s*8.204,z,8.715,b);
  }
  for(const s of both){
    fence(m,s*12.563,10.41,11.49,.04,PI/2);
    if(s<0)fence(m,s*12.563,-4.689,18.834,1.12,PI/2);
    else{
      fence(m,12.563,-6.691,14.83,1.12,PI/2);
      fence(m,12.563,3.877,1.71,1.12,PI/2);
    }
    fence(m,s*12.563,-21.305,14.507,2.92,PI/2);
  }
  fence(m,0,-28.546,25.139,2.92);
  pavilion(m);
  memorial(m);
  zelkova(m);
  for(const s of both){
    for(let i=0;i<6;i++)
      shrub(m,s*(2.318+i*1.538),5.261,.031,.332+.226*rand(i,s),.467,olive);
    shrub(m,s*10.362,15.343,.053,1.373,.926,pine);
    shrub(m,s*8.582,15.177,.036,1.187,.801,olive);
    pineTree(m,s*10.346,-23.75,2.91,10.66+.88*s,2.24+s);
    pineTree(m,s*10.561,-.98,1.116,9.46+.79*s,1.715*s);
    pineTree(m,s*15.937,14.022,0,9.711-1.34*s,1.57*s);
  }
  pineTree(m,-8.329,5.382,.036,8.638,5.1);
  pineTree(m,-18.783,-2.168,-.145,12.379,.515);
  pineTree(m,-22.833,8.431,0,10.315,3.264);
  if(!m.near)return;
  // Lower terrace kerb and the thin strips of planting below the wall.
  for(const s of both){
    m.box(6.941*s,5.878,11.263,.189,.021,.205,limestone);
    m.rect(6.941*s,5.878,11.263,.189,.205);
    for(let i=0;i<115;i++){
      const x=s*(1.35+10.57*rand(i,s)),z=4.929+.78*rand(s,i);
      const h=.156+.221*rand(i,z);
      for(let j=0;j<3;j++){
        const p=polar(x,z,.136,h,2.4*j+x);
        m.tri([x-.041,.029,z],[x+.043,.029,z+.034],p,tint(olive,.916+.287*rand(j,i)));
      }
    }
  }
}
