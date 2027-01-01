// South Gate of Taesong Fortress, Kwangbopsa and the two Jongro shrines.
// OSM w1222100886, w974980487-92, w235166330 and w235166419. Local +z
// faces the entrance. The two temple courts rise towards the mountain.
import { PI, TAU, TEX, abs, cos, sin, min, max, hypot, mix, tint } from './model-kit.mjs';

const sides=[-1,1], grey=0xbab6a8, granite=0xe6dfce, pale=0xeee5cf, plaster=0xf2e9d9;
const pine=0x20473f, jade=0x357061, brick=0x9a4932, vermilion=0x9e4231, dark=0x3f2320;
const wood=0x69362c, gilt=0xc38e48, tile=0x505155, slate=0x343a40, sand=0xc3ac87;
const up=([x,y,z],h)=>[x,y+h,z];
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const bays=(span,n)=>n===3?[-.5,-.19,.19,.5].map(v=>v*span):seq(n+1,i=>(i/n-.5)*span);
function patch(x,y,w,h) {
  const u=q=>(q-2.304)/251.392,v=q=>1-u(q);
  return [[u(x),v(y+h)],[u(x+w),v(y+h)],[u(x+w),v(y)],[u(x),v(y)]];
}
// Borrow just the roof edge, tie beams and joinery from the existing atlas.
const drip=patch(3,203,250,31), rafters=patch(3,237,250,16);
const blossom=patch(121,4,128,32), corbel=patch(120,67,46,63);
const flowers=patch(3.5,4,53,129), lattice=patch(61.5,4,53,129);
const grid=patch(54,79,47,86), planks=patch(106,78,52,88);
function panel(m,x,z,w,y,h,c,uv,tex=TEX.arch){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,uv?tex:0,uv);
}
// Narrow raised lines on the local front. Inset patterns, stone joints and
// the vine keep their relief when viewed at an angle from the doorway.
const warm=patch(139,9,10,11), copper=0xad713a,iron=0x363131;
// Hooded lights under the crossbeams. The short warm face looks down
// towards the threshold. Daytime photos do not establish exact fittings.
function worklight(m,x,z,y){
  const w=.246;
  m.box(x,z,.571,.22,y,y+.118,0x514337);
  m.face([x-w,y-.092,z-.064],[x+w,y-.092,z-.064],
    [x+w,y+.027,z+.101],[x-w,y+.027,z+.101],0xf3d196,TEX.office,warm);
}
function line(m,p,q,a,b,c){
  const dx=q[0]-p[0],dy=q[1]-p[1],d=hypot(dx,dy);
  if(d<.049)return;
  const pt=([x,y,z],r)=>[x-r*dy/d,y+r*dx/d,z];
  m.face(pt(p,a),pt(q,b),pt(q,-b),pt(p,-a),c);
}
function roundel(m,x,y,z,r,c,n=8){
  const p=i=>[x+r*cos(i*TAU/n),y+r*sin(i*TAU/n),z];
  for(let i=0;i<n;i++)m.tri([x,y,z],p(i),p(i+1),c);
}
function loop(m,x,y,z,r,a,c,n=8){
  const p=(i,w)=>[x+w*cos(i*TAU/n),y+w*sin(i*TAU/n),z];
  for(let i=0;i<n;i++)m.face(p(i,r-a),p(i,r),p(i+1,r),p(i+1,r-a),c);
}
// The first public photographs show long drafted stones at the fortress,
// smaller split stones at Sungnyong and dressed granite at Sungin.
function courses(m,lo,hi,z,y,h,n,w,color,seed,rough=false){
  const d=(h-y)/n;
  for(let j=0;j<n;j++){
    const c=y+d*j;
    let x=lo;
    for(let k=0;x<hi;k++){
      const s=seed+j*1.913+k*5.731;
      let r=x+w*(.94+.19*sin(s))*(k||j%2?1:.57);
      if(hi-r<.36*w)r=hi;
      const q=z+.043+.017*sin(2.3*s),gap=rough?.025:.015;
      const u=x+gap,v=r-gap;
      const Y=c+.012,T=c+d-.011;
      const tilt=.046*cos(2.27*s);
      const base=tint(color,.958+.071*cos(s*2.8));
      if(rough){
        const p=[u+tilt,Y+.014,q],a=[u-.5*tilt,T-.024,q+.023];
        const b=[v-.047,T+.008,q+.009],t=[v+.032,Y,q+.025];
        const f=[u+(.51+.177*cos(s))*(v-u),c+(.52+.102*sin(s))*d,q+.036+.018*cos(3.63*s)];
        m.tri(p,t,f,tint(base,.916));
        m.tri(t,b,f,base);
        m.tri(b,a,f,tint(base,1.074));
        m.tri(a,p,f,tint(base,.96));
      }else{
        m.face([u,Y,q],[v,Y,q],[v+tilt*.25,T,q],[u+tilt*.25,T,q],base);
        if((k+2*j)%4===0)panel(m,(u+v)/2,q+.024,v-u-.071,T-.043,.041,tint(base,1.067));
      }
      x=r;
    }
  }
}
function leaf(m,x,y,z,r,dx,c){
  const a=[x,y,z],u=[x+dx*r,y+r*.86,z+.033];
  const p=[x+r*(dx*.43-.5),y+r*(.62+.27*dx),z+.014];
  const q=[x+r*(dx*.43+.5),y+r*(.62-.27*dx),z+.034];
  m.tri(a,p,u,c);
  m.tri(a,u,q,tint(c,.861));
}
// Winter photographs show the branching stems on both returns. Only the
// leaf triangles are appended to the game's existing seasonal draw range.
function creeper(m,x,z,width,h,seed){
  for(let j=0;j<3;j++){
    let p=[x+width*(j-1)*.174,.107,z+.029*j];
    for(let i=0;i<8;i++){
      const a=seed+j*4.653+i*1.037;
      const f=(i+1)/8,X=x+width*(j-1)*(.174+.143*f);
      const q=[X+.351*sin(a)+.152*cos(3.167*a),h*f+.129*sin(a*.83),p[2]];
      const s=cos(a*1.789)>.04?-1:1;
      const u=[q[0]+s*(.593+.247*cos(a*2)),q[1]+.082+.23*sin(a*3),p[2]+.042];
      line(m,p,q,.056-i*.004,.05-i*.004,0x655342);
      line(m,mix(p,q,.38),u,.034,.016,0x68503d);
      const v=[u[0]+s*(.296+.32*sin(a)),u[1]+.348+.21*cos(a),u[2]+.034];
      line(m,u,v,.021,.014,0x806452);
      m.foliage(()=>{
        for(const [k,c] of [[u,0x426137],[q,0x4c753b],[v,0x678048]]){
          leaf(m,k[0],k[1],k[2]+.057,.284+.115*sin(a*2.23),s*.86,c);
          leaf(m,k[0],k[1],k[2]+.083,.209+.062*cos(a),-s*.56,tint(c,1.07));
        }
      });
      p=q;
    }
  }
}
// At the district swap distance a full tree is only 10 to 20 pixels
// tall. Match the crown and its offset with two tapered sections, keeping
// the deciduous crowns on the same seasonal draw range as the near mesh.
function distantCrown(m,x,z,y,h,r,seed,c,kind){
  const broad=kind==='broad',conical=!broad;
  const stem=conical?.044:.398;
  const mid=conical?.414:.659,top=conical?.802:.872;
  const lean=conical?.029:.057;
  const axis=t=>[x+h*lean*sin(seed+t*5.17)*t,y+h*t,z+h*.069*cos(seed+t*2)*t];
  if(!conical){
    const a=axis(0),b=axis(.661),p=(a,s,t)=>[a[0]+.146*s,a[1],a[2]+.146*t];
    m.face(p(a,-1,0),p(a,1,0),p(b,1,0),p(b,-1,0),0x654a34);
    m.face(p(a,0,-1),p(a,0,1),p(b,0,1),p(b,0,-1),0x61492f);
  }
  const crown=()=>{
    const lower=axis(stem),peak=axis(1.015);
    const corner=(j,k)=>{
      const a=seed+j*PI*.5+.557*k;
      const p=axis(k?top:mid),R=r*(k?conical?.702:.66:1);
      return [p[0]+cos(a)*R,p[1],p[2]+sin(a)*R];
    };
    for(let j=0;j<4;j++){
      const a=corner(j,0),b=corner(j+1,0),u=corner(j,1),v=corner(j+1,1);
      m.tri(lower,a,b,tint(c,.756));
      m.face(a,b,v,u,j%2?c:tint(c,1.06));
      m.tri(u,v,peak,tint(c,1.137));
    }
  };
  if(broad)m.foliage(crown);
  else crown();
}
function topiary(m,x,z,y,r,h,c,phase){
  if(!m.near)return distantCrown(m,x,z,y,h,r*1.112,phase,c,'shrub');
  const n=9,rows=[[.04,.359],[.236,.789],[.561,1],[.814,.831],[.975,.372]];
  const p=(i,j)=>{
    const a=i*TAU/n+phase+.102*j,[v,k]=rows[j];
    const f=r*k*(1+.091*sin(3*a+1.78*j));
    return [x+f*cos(a),y+h*(v+.045*cos(2*a+j)),z+.873*f*sin(a)];
  };
  m.disc(x,z,r*.189,y-.096,y+.446,wood,6);
  for(let i=0;i<n;i++){
    for(let j=1;j<rows.length;j++){
      m.face(p(i,j-1),p(i+1,j-1),p(i+1,j),p(i,j),tint(c,.773+j*.083+.127*cos(i*3.98+j)));
    }
    m.tri(p(i,4),p(i+1,4),[x,y+h*1.044,z],tint(c,1.146));
  }
  m.rect(x,z,r*1.39,r*1.21,y+.91*h);
}
function stone(m,x,z,w,d,y,t,c=granite){
  const rampart=t-y>5&&d>3;
  if(m.near)m.box(x,z,w,d,y,t,c,TEX.stone,.98,.41);
  else m.box(x,z,w,d,y,t,c,rampart?TEX.stone:0,2.194,1.296);
}
function floor(m,x,z,w,d,h,c=granite,base=-.68,pave=true){
  stone(m,x,z,w,d,base,h,c);
  if(pave&&m.near){
    const y=h+.03;
    m.wall([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],c,TEX.paving,w/.69,d/.54);
  }
  m.tread(x,z,w,d,h+(pave?.03:0));
}
function flight(m,x,z,w,d,y,h,n,side=.18,landing=0) {
  const r=(h-y)/n,t=(d-landing)/n,a=x-w/2,b=x+w/2;
  if(!m.near){
    m.face([a,h,z],[b,h,z],[b,y,z+d],[a,y,z+d],granite);
    return;
  }
  for(let i=0;i<n;i++){
    const Y=h-r*i,Z=z+t*i+(i>=n/2?landing:0);
    const run=t+(i+1===n/2?landing:0);
    m.face([a,Y,Z],[b,Y,Z],[b,Y,Z+run],[a,Y,Z+run],i%2?granite:0xd6d1c3);
    m.face([a,Y,Z+run],[b,Y,Z+run],[b,Y-r,Z+run],[a,Y-r,Z+run],grey);
    m.tread(x,Z+run/2,w,run,Y);
  }
  for(const s of sides){
    const u=x+s*(w+side)/2;
    m.tri([x+s*w/2,h,z],[x+s*w/2,y,z+d],[x+s*w/2,y,z],grey);
    m.beam([u,h+.03,z],[u,y+.03,z+d],side,granite);
  }
}

// The cream and black name boards face out in traditional reading order.
// Stroke paths use a 20-unit square, with tapered ends in the baked mesh.
const strokes={
  大:[[1,9,19,7],[10,1,9,10,6,15,1,19],[10,9,14,14,19,18]],
  雄:[[1,6,9,5],[6,1,5,9,1,15],[6,10,3,17,9,15],[7,13,10,18],[14,1,11,6,9,9],[11,6,11,19],[15,1,17,4],[11,6,19,5],[15,6,15,17],[12,10,18,9],[12,13,18,13],[11,18,19,17]],
  天:[[4,4,16,3],[1,10,19,9],[10,4,9,12,6,16,1,19],[10,10,15,16,19,18]],
  王:[[3,4,17,3],[5,10,15,9],[10,4,10,17],[1,18,19,17]],
  解:[[4,1,1,7],[3,3,8,3,6,6],[1,19,3,13,3,7,9,7,9,18,7,17],[6,7,6,16],[3,10,9,10],[2,13,9,13],[11,3,18,2,17,8,15,7],[14,3,13,6,11,8],[12,9,10,14],[12,11,18,11],[15,9,15,19],[10,15,19,14]],
  脫:[[1,18,3,11,3,3,8,2,8,18,5,17],[3,8,8,7],[3,12,8,11],[10,2,13,5],[18,1,15,6],[11,7,18,6,18,11,11,12,11,7],[13,12,12,16,9,19],[16,11,16,18,19,18,19,15]],
  門:[[2,19,2,2,8,2,8,9,2,9],[2,5,8,5],[12,9,12,2,18,2,18,18,14,16],[12,5,18,5],[12,9,18,9]],
  南:[[1,4,19,3],[10,1,9,7],[3,19,3,7,17,7,17,18,14,17],[6,9,8,11],[13,8,11,11],[5,11,15,11],[5,14,15,14],[10,11,10,19]],
  殿:[[1,18,3,12,3,2,10,2,10,5,3,5],[3,9,10,9],[5,6,5,13],[8,6,8,13],[3,13,11,13],[6,15,3,18],[8,15,11,18],[12,8,13,6,13,2,17,2,17,7,19,7],[12,10,18,10,15,16,11,19],[12,12,15,16,19,18]],
  靈:[[4,1,16,1],[2,7,2,4,18,4,18,7],[10,1,10,8],[4,6,7,6],[12,6,16,6],[2,9,5,9,5,12,2,12,2,9],[8,9,12,9,12,12,8,12,8,9],[15,9,18,9,18,12,15,12,15,9],[2,14,18,14],[10,14,10,19],[5,15,3,17],[5,15,7,17],[14,15,12,17],[14,15,17,17],[1,19,19,19]],
  崇:[[4,2,4,5,16,5,16,2],[10,1,10,5],[10,6,10,8],[2,10,2,8,18,8,18,10],[6,11,14,11],[3,14,17,14],[10,14,10,19,7,18],[6,15,2,18],[14,15,18,18]],
  仁:[[7,2,4,7,1,11],[5,7,5,19],[10,5,17,4],[8,16,19,15]]
};
function board(m,name,z,y,w,h,light=false){
  if(!m.near)return;
  const c=light?0x292521:0xf4e6c4;
  m.box(0,z,w+.13,.15,y-.08,y+h+.08,light?wood:0xa58146);
  panel(m,0,z+.107,w,y,h,light?pale:0x251f1b);
  const span=w*.92/name.length;
  [...name].forEach((ch,i)=>{
    const x=(i+.5-name.length/2)*span;
    for(const p of strokes[ch])for(let j=2;j<p.length;j+=2){
      const a=p[j-2],b=p[j-1],u=p[j],v=p[j+1],l=hypot(u-a,v-b);
      const R=1.03/l,dx=u-a,dy=v-b;
      const tip=(q,r,t)=>[x+(q-10+(r-10)*.062)*span/20,y+h*(.5-(r-10)*.042),z+.145+t*.02];
      const corner=(s,t)=>tip((t?u:a)+R*(s*dy+(t?.42:-.53)*dx),(t?v:b)+R*(-s*dx+(t?.42:-.53)*dy),t);
      m.face(corner(.67,0),corner(-.67,0),corner(-1,1),corner(1,1),c);
    }
  });
}

// Hip, gable and half-hip roofs have distinct sections. The lower tier of
// a double roof is a skirt with an actual opening for the next storey.
function roof(m,w,d,e,h,style='paljak',opening){
  const X=w/2,Z=d/2,hip=style==='hip',gable=style==='gable',twin=!!opening;
  const shrine=style==='sungin'||style==='sungnyong';
  const k=twin||hip?1:gable?0:.47, G=twin?opening[0]/2:X-min(.59*X,(hip?.91:k)*Z);
  const B=twin?opening[1]/2:0, curl=min(.91,Z*(gable?.074:.139));
  const y=t=>e+h*(.39*t+.61*t*t), t0=m.near?.24:.29;
  const ext=t=>X+(G-X)*(k?min(t/k,1):0), drop=t=>Z+(B-Z)*t;
  const Y=(t,u)=>y(t)+curl*(1-(hip?.83:.55)*t)*abs(u)**3;
  const n=span=>m.near?2*Math.ceil(span/4.36):4;
  const top=(p,q,a)=>{
    const c=hip?granite:shrine?0x756956:0xbdb9ab;
    if(!m.near){
      m.face(p,q,up(q,.691*a),up(p,.691*a),c);
      m.face(up(p,.691*a),up(q,.691*a),up(q,1.17*a),up(p,1.17*a),slate);
      return;
    }
    m.beam(up(p,.38*a),up(q,.38*a),a,c);
    m.beam(up(p,.92*a),up(q,.92*a),a*.52,slate);
  };
  const low=k?(m.near?[0,.51*k,k]:[0,k]):[0];
  const profile=hip||twin?low:[...low,...(m.near?(gable?[.32,.69]:[.74]):[]),1];
  for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
    const side=j%2;
    if(side&&gable)return;
    const levels=side?low:profile, count=n(side?d:w);
    const at=(u,t)=>side?[drop(t)*u,Y(t,hip&&t===1?1:u),ext(t)]:[ext(t)*u,Y(t,u),drop(t)];
    for(let i=0;i<count;i++){
      const u=2*i/count-1,v=2*(i+1)/count-1;
      for(let p=1;p<levels.length;p++){
        const t=levels[p-1],r=levels[p],a=at(u,t),b=at(v,t),c=at(v,r),d0=at(u,r);
        const taper=side&&hip&&r===1;
        const color=tint(shrine?0x514f4b:tile,1-.1*(p===1)+.025*(i%3));
        if(taper)m.tri(a,b,c,color,TEX.tile);
        else m.face(a,b,c,d0,color,TEX.tile);
        const f=up(a,-t0),g=up(b,-t0),q=up(c,-t0),l=up(d0,-t0);
        if(m.near) {
          if(taper)m.tri(f,g,q,pine);
          else m.face(f,g,q,l,shrine?0x98877a:0xe1cfad,TEX.tower,rafters);
        }
        if(p===1){
          m.face(f,g,b,a,m.near?shrine?0xaca18e:0xfff6e1:pine,m.near?TEX.tower:0,drip);
          if(shrine&&m.near){
            // Downturned tile ends with pale centres above the rafter butts.
            m.beam(up(f,.018),up(g,.018),.093,0x573b2a);
            if(!j||i===0||i+1===count){
              const size=Math.ceil((b[0]-a[0])/.354);
              for(let k=0;k<size;k++){
                const [x,y,z]=mix(a,b,(k+.5)/size);
                roundel(m,x,y-.081,z+.041,.11,0x413d34,7);
                roundel(m,x,y-.081,z+.072,.073,k%2?0xa9977d:0x8d7f69,6);
              }
            }
          }
          if(m.near)for(const frac of [.22,.72]){
            const p0=up(mix(f,g,frac),-.035),p1=up(mix(l,q,frac),-.057);
            m.beam(p0,p1,.109,shrine?0x52392a:gable?wood:pine);
          }
        }
      }
    }
    if(side)return;
    for(const s of sides){
      for(let i=1;i<low.length;i++)top(at(s,low[i-1]),at(s,low[i]),.247);
      if(!m.near){
        if(!hip&&!twin){
          m.tri([s*G,y(k)-.26,0],at(s,k),at(s,1),wood);
          m.beam(at(s,k),at(s,1),.16,wood);
        }
        continue;
      }
      const p=at(s,0);
      m.beam(p,[p[0]+s*.12,p[1]+.43,p[2]+.14],.17,slate);
      // A small pendant bell with a fish-shaped clapper at each upturned corner.
      if(!hip&&!twin&&!gable&&!shrine){
        const [x,y,z]=p;
        m.beam([x,y-.14,z],[x,y-.68,z],.041,wood);
        m.ring(x,z,.13,.13,y-.74,.079,.079,y-.55,0x7c7654,6,null);
        m.tri([x,y-.69,z],[x-.12,y-.94,z],[x+.12,y-.92,z],jade);
      }
      if(twin&&w>20)hook(m,at(s,.821),s,.73);
      if(hip||twin)continue;
      // Timber gable. The curved lower edge follows the return of the hip.
      const centre=[s*G,y(k)+h*.28,0];
      const rim=profile.filter(t=>t>=k);
      for(let i=1;i<rim.length;i++){
        const a=at(s,rim[i-1]),b=at(s,rim[i]);
        m.tri(centre,a,b,0x753829);
        top(a,b,.212);
        m.beam(up(a,-.19),up(b,-.19),.13,gilt);
      }
      const base=t=>[s*G,Y(k,t),drop(k)*t];
      if(gable){
        const a=[s*G,e-.31,0],b=at(s,0);
        m.tri(a,b,centre,wood);
        m.beam(a,b,.23,wood);
      }else{
        for(let i=0;i<n(d)/2;i++)m.tri(centre,base(i*2/n(d)),base((i+1)*2/n(d)),0x753829);
        m.beam(base(0),base(1),.14,gilt);
      }
      if(!j)m.beam([s*G,y(k),0],[s*G,y(1)+curl*.44,0],.19,pine);
      m.beam([s*G,y(k)+h*.17,0],at(s,gable?.32:.74),.11,vermilion);
    }
  });
  if(twin)return;
  const point=u=>[G*u,Y(1,u),0],count=n(w);
  for(let i=0;i<count;i++)top(point(i*2/count-1),point((i+1)*2/count-1),.29);
  for(const s of sides){
    const p=point(s);
    const a=[p[0]+s*.1,p[1]+.45,0],b=[p[0]-s*.11,p[1]+(hip?.79:.58),0];
    if(!m.near){
      m.face([p[0]-.143,p[1],0],[p[0]+.143,p[1],0],[a[0]+.088,a[1],0],[a[0]-.088,a[1],0],slate);
      m.tri([p[0],p[1],-.151],[p[0],p[1],.151],b,slate);
    }else if(hip)hook(m,p,s,1.059);
    else{
      m.beam(p,a,.27,slate);
      m.beam(a,b,.21,slate);
    }
  }
}

// A barrel-shaped post. At Sungin the four corner feet are set back
// from the upright heads by eight centimetres along each diagonal.
function post(m,x,z,y,t,r,c,lean=false){
  const a=lean?Math.sign(x)*.057:0,b=lean?Math.sign(z)*.057:0;
  if(!m.near){
    const v=r*1.038;
    m.face([x+a-v,y,z+b],[x+a+v,y,z+b],[x+v,t,z],[x-v,t,z],c);
    m.face([x+a,y,z+b-v],[x+a,y,z+b+v],[x,t,z+v],[x,t,z-v],tint(c,.865));
    return;
  }
  const h=y+min(.24,(t-y)*.07);
  m.ring(x+a,z+b,r*1.27,r*1.27,y,r*1.14,r*1.14,h,grey,8,granite);
  const at=(i,f,R)=>[x+a*(1-f)+R*cos(i*PI/4),h+(t-h)*f,z+b*(1-f)+R*sin(i*PI/4)];
  for(let i=0;i<8;i++)for(const [u,v,A,B] of [[0,.35,.94,1],[.35,1,1,.83]])
    m.face(at(i,u,A*r),at(i+1,u,A*r),at(i+1,v,B*r),at(i,v,B*r),tint(c,1-.046*(i%2)));
  m.rect(x,z,1.84*r,1.84*r,t,y>.9?y:undefined);
}

// The south gate has triangular braces and split cheomcha. At the shrine
// the multicolour ends stop short of an exposed, plain timber centre.
// Two rows of cheomcha, gilt edges, the paired triangular braces and a
// repeating red lotus on ivory are visible in the AKS detail of the gate.
function bud(m,x,y,z,r){
  const p=(u,v)=>[x+u*r,y+v*r,z];
  m.tri([x-.99*r,y+.07*r,z-.026],[x+.99*r,y+.07*r,z-.026],[x,y-.91*r,z-.026],0x3e6f49);
  m.tri(p(-.82,.593),p(-.152,-.142),p(-.56,-.293),0xbf3428);
  m.tri(p(.82,.593),p(.152,-.142),p(.56,-.293),0xbf3428);
  m.face(p(-.327,.272),p(0,.913),p(.327,.272),p(0,-.429),0xb72420);
}
function flowerBeam(m,x,z,w,y){
  const r=w/2-.036;
  panel(m,x,z,2*r,y,.279,0xf0dca2);
  panel(m,x,z+.023,2*r,y,.036,jade);
  panel(m,x,z+.025,2*r,y+.262,.039,gilt);
  for(let i=0;i<10;i++)bud(m,x+w*(i-4.5)/10,y+.151,z+.055,.113);
}
function splitArms(m,u,pitch,z,y,e){
  for(const side of sides){
    const x=u+side*pitch*.223;
    for(const s of sides){
      const p=[x+s*pitch*.179,y+.36,z+.347],q=[x,e-.259,z+.347];
      line(m,p,q,.087,.096,0xb97c38);
      line(m,[p[0],p[1],z+.391],[x,e-.259,z+.391],.036,.047,0x623626);
    }
    panel(m,x,z+.438,.296,e-.295,.091,granite);
  }
}
function projectingBlock(m,x,z,h,y){
  // A vivid painted end grain, raised centre and pointed leaves below
  // the transverse piece. The two front faces remain visible from below.
  panel(m,x,z+.449,.343,h-.209,.468,jade);
  panel(m,x,z+.476,.28,h-.153,.37,pale);
  bud(m,x,h+.031,z+.502,.148);
  for(const a of [0,1]){
    const Y=y-.744+.34*a,Z=z+.764+.38*a;
    const span=.41+a*.129;
    for(const s of sides){
      const p=[x+s*.103,Y-.036,Z],v=[x+s*span,Y+.19,Z];
      line(m,p,v,.071,.073,0xc8984d);
      line(m,[p[0],p[1],Z+.03],[v[0],v[1],Z+.03],.035,.028,pine);
    }
    panel(m,x,Z+.153,.155,Y+.076,.112,0xe5be66);
  }
}
// Thick hooked ridge ends on the top roof, smaller returns at the four
// projecting corners of the lower skirt.
function hook(m,p,s,r){
  const path=[[-.14,.01],[.192,.092],[.245,.525],[.123,.792],[-.269,.762],[-.367,.55],[-.097,.468],[-.106,.238]];
  const pt=(i,v)=>[p[0]+s*r*path[i][0],p[1]+r*path[i][1],p[2]+v*r*.181];
  for(let i=0;i<path.length;i++){
    const j=(i+1)%path.length;
    m.face(pt(i,-1),pt(j,-1),pt(j,1),pt(i,1),i%2?tile:slate);
  }
  for(const v of sides){
    const c=[p[0]+s*r*.042,p[1]+r*.527,p[2]+v*r*.185];
    for(let i=0;i<path.length;i++)m.tri(c,pt(i,v),pt((i+1)%path.length,v),slate);
    roundel(m,p[0]-s*r*.112,p[1]+r*.61,p[2]+v*r*.227,r*.085,0x8f8066,6);
  }
}
function frame(m,w,d,n,k,y,e,r,{early=false,quiet=false,gable=false,tilt=false,upper=false}={}){
  const col=early?0x62312d:quiet?wood:0x762f2d;
  for(let j=0;j<4;j++)m.frame(0,0,PI*j/2,()=>{
    const side=j%2, list=bays(side?d:w,side?k:n);
    const z=(side?w:d)/2, span=side?d:w;
    const lift=u=>tilt?abs(2*u/span)**2*.12:0;
    for(const x of list.slice(1))post(m,x,z,y,e-.53+lift(x),r,col,tilt&&x===span/2);
    const h=e-(upper?1.02:1.29);
    m.box(0,z,span+.36,.36,h,e+.03,quiet?wood:pine);
    if(!m.near)return;
    m.box(0,z+.15,span+.48,.28,h-.05,h+.12,early?pine:brick);
    m.box(0,z+.18,span+.58,.2,e-.24,e-.11,quiet?dark:jade);
    for(let i=0;i<list.length;i++){
      const x=list[i], Y=e+lift(x);
      if(i+1<list.length){
        const pitch=list[i+1]-x,u=x+pitch/2;
        const c=early?0xf0d59c:0xfff9e3;
        panel(m,u,z+.34,pitch-.08,h+.07,.31,c,early?patch(3,162,250,38):blossom,early?TEX.tower:TEX.arch);
        if(quiet)panel(m,u,z+.38,pitch*.59,h+.07,.32,wood);
        else{
          panel(m,u,z+.25,pitch-.08,e-.45,.31,0xfff7dd,blossom);
          if(early){
            splitArms(m,u,pitch,z,h,e);
            panel(m,u,z-.214,pitch-.239,h+.163,.351,0xf7dfa8,patch(3,162,250,38),TEX.tower);
            panel(m,u,z-.215,pitch-.177,h+.614,.183,0xd8974f);
            if(!side)panel(m,u,z-.23,.327,h+.586,.065,pale,warm,TEX.office);
          }else panel(m,u,z+.39,.56,h+.31,.72,0xeadabf,corbel);
        }
      }
      if(gable&&side)continue;
      // A pair of projecting arms. The ends turn up before meeting the purlin.
      for(let a=0;a<2;a++){
        const H=Y-.84+.34*a,L=.64+.38*a;
        const p=[x,H,z+.15],q=[x,H,z+L],b=[x,H+.22,z+L+.21];
        m.beam(p,q,.215,a?pine:brick);
        m.beam(q,b,.194,a?jade:wood);
        m.beam(up(p,.11),up(q,.11),.073,gilt);
        m.beam([x-.38-a*.14,H+.13,z+L],[x+.38+a*.14,H+.13,z+L],.146,a?brick:pine);
      }
      panel(m,x,z+.91,.31,Y-.96,.33,pale,corbel);
      if(early)projectingBlock(m,x,z,h,Y);
    }
  });
}
function screen(m,x,z,w,y,h,type='lattice'){
  const plain=type==='grid',colored=type==='flowers';
  panel(m,x,z,w,y,h,plain?0xd4b087:0xf3e9d8,plain?grid:colored?flowers:lattice,plain?TEX.rim:TEX.arch);
  if(!m.near)return;
  m.box(x+w/2,z+.027,.071,.086,y,y+h,plain?0x9d7741:jade);
  if(!colored)return;
  // Blue and red flower lattice above two dark green, oval lower panels.
  const dx=w*.246,dy=h*.109;
  for(let i=-1;i<=1;i++)for(let j=0;j<5;j++){
    const X=x+dx*i,Z=z+.056,Y=y+.42*h+dy*j;
    const R=dx*.38,T=dy*.399;
    const c=(i+j)%2?0x5199ae:0xd86e54;
    m.face([X-R,Y,Z],[X,Y-T,Z],[X+R,Y,Z],[X,Y+T,Z],c);
    m.tri([X-.04,Y-.03,Z+.03],[X+.04,Y-.03,Z+.03],[X,Y+.052,Z+.03],pale);
  }
  for(const Y of [.023,.149,.301,.952])panel(m,x,z+.04,w-.03,y+Y*h,.061,jade);
  for(const Y of [.091,.233]){
    const v=y+h*Y;
    panel(m,x,z+.066,w*.704,v-.071,.138,0x61281d);
    for(const s of sides)roundel(m,x+.316*w*s,v,z+.088,.074,copper,6);
    bud(m,x,v,z+.113,.104);
  }
  const j=x+Math.sign(x||1)*w*.341;
  loop(m,j,y+1.039,z+.123,.072,.03,gold,6);
}
function row(m,x,z,w,y,h,n,type){
  if(!m.near){
    panel(m,x,z,w,y,h,type==='flowers'?0x745345:0x463931);
    return;
  }
  const pitch=w/n;
  for(let i=0;i<n;i++)screen(m,x+(i+.5-n/2)*pitch,z,pitch,y,h,type);
}
function shrub(m,x,z,y,r,h,c,scale=.86){
  const q=r*scale;
  m.ring(x,z,r*.73,q*.78,y-.16,r,q,y+h*.59,tint(c,.92),7,null);
  m.ring(x,z,r,q,y+h*.59,r*.46,q*.47,y+h,c,7,tint(c,1.1));
  m.rect(x,z,r*1.57,q*1.41,y+h*.84);
}
// Flattened, unequal sprays on a bent evergreen trunk. The brown wood
// stays visible below the low crowns and between branches.
function cloud(m,p,r,c,seed,flat=.48){
  const n=8;
  const point=(j,k)=>{
    const t=j*TAU/n+seed+.193*k;
    const v=r*(k?.61:1)*(.899+.19*cos(j*2.461+seed));
    return [p[0]+v*cos(t),p[1]+r*flat*(k*.746+.244*sin(j*3.621+seed)),p[2]+.871*v*sin(t)];
  };
  for(let j=0;j<n;j++){
    const a=point(j,0),b=point(j+1,0),x=point(j,1),z=point(j+1,1);
    m.tri(up(p,-r*flat*.49),a,b,tint(c,.727));
    m.face(a,b,z,x,tint(c,.881+.15*cos(2.844*j+seed)));
    m.tri(x,z,up(p,r*flat*1.139),tint(c,1.116));
  }
}
// Each low-detail spray occupies the exact centre of the near needles.
function spray(m,p,r,c,seed){
  const X=(a,b,h)=>[p[0]+r*b*cos(a),p[1]+h*r,p[2]+.88*r*b*sin(a)];
  for(let j=0;j<2;j++){
    const a=seed+j*PI/2;
    m.face(X(a,-1.07,-.19),X(a,1.07,-.19),X(a-.15,.71,.506),X(a-.15,-.71,.506),j?c:tint(c,.918));
  }
}
function hillsidePine(m,x,z,y,h,seed){
  const axis=t=>[x+h*(.124*sin(seed+t*5.166)+.016)*t,y+h*t,z+h*.073*cos(seed+2*t)*t];
  const trunk=0x634630;
  if(m.near){
    const sections=[0,.251,.49,.684,.934];
    for(let i=0;i<4;i++)m.beam(axis(sections[i]),axis(sections[i+1]),h*(.047-.009*i),tint(trunk,1-.071*i),5);
    m.rect(x,z,.413,.397,y+.74*h);
  }else{
    const a=axis(0),b=axis(.761),p=(a,s,t)=>[a[0]+.146*s,a[1],a[2]+.146*t];
    m.face(p(a,-1,0),p(a,1,0),p(b,1,0),p(b,-1,0),trunk);
    m.face(p(a,0,-1),p(a,0,1),p(b,0,1),p(b,0,-1),trunk);
  }
  const foliage=m.near?cloud:spray;
  for(let i=0;i<5;i++){
    const t=.422+.099*i,a=seed+i*2.61;
    const p=axis(t),v=axis(t+.092),r=h*(.213-.018*i);
    const q=[v[0]+r*cos(a),v[1]-.021*h,v[2]+r*sin(a)];
    const u=[q[0]+r*.333*cos(a+.61),q[1]+h*.067,q[2]+r*.392*sin(a-.23)];
    if(m.near){
      m.beam(p,q,r*.091,tint(trunk,.862));
      m.beam(q,u,r*.079,trunk);
    }
    foliage(m,u,r,i%2?0x355735:0x456542,a);
  }
  foliage(m,axis(.917),.171*h,0x48673c,seed,.523);
}
function yardTree(m,x,z,y,h,seed){
  if(!m.near)return distantCrown(m,x,z,y,h,h*.434,seed,0x607c3f,'broad');
  const axis=t=>[x+t*.671*sin(seed+t*7.23),y+t*h,z+t*.581*cos(seed*.612+t*5.43)];
  const bark=0x5e432e;
  const sections=[-.019,.269,.526,.671,.846];
  m.rect(x,z,.414,.393,y+h*.723);
  for(let i=0;i<4;i++)m.beam(axis(sections[i]),axis(sections[i+1]),.395-.085*i,bark,5);
  for(let j=0;j<8;j++){
    const a=j*2.393+seed,f=.47+j*.049,r=h*(.218-.012*j);
    const p=axis(f-.182),q=axis(f);
    const u=[q[0]+r*cos(a),q[1],q[2]+r*sin(a)];
    const v=[u[0]+.303*r*cos(a+.571),u[1]+h*.083,u[2]+.331*r*sin(a+.571)];
    const w=[u[0]+.603*r*cos(a-.838),u[1]+h*.132,u[2]+.601*r*sin(a-.838)];
    m.beam(p,u,.124-.007*j,bark,5);
    m.beam(u,v,.084,0x73523c);
    m.beam(u,w,.062,0x634734);
    m.foliage(()=>cloud(m,v,r,tint(0x638343,.88+.193*cos(j*6.834)),a,.723));
  }
  m.foliage(()=>cloud(m,axis(.859),h*.147,0x739149,seed,.625));
}
// Fortress, AKS E0014506 and E0059958. The tall opening has curved,
// narrowing jambs and a straight lintel. The projecting wings frame it.
const terrace=7.35;
function portal(m) {
  const d=6.87,H=terrace,R=2.31;
  const profile=[[R,-.61],[R,1.78],[2.18,2.99],[1.91,4.04],[1.53,4.94],[1.04,5.65]];
  for(const s of sides){
    const span=12.45-R,u=s*(R+span/2);
    stone(m,u,0,span,2*d,-1.21,H,m.near?0x968f82:0xc8c4b8);
    m.tread(u,0,span,2*d,H);
    for(let i=1;i<profile.length;i++){
      const [r,y]=profile[i-1],[q,t]=profile[i];
      m.wall([s*r,y,-d],[s*r,y,d],[s*q,t,-d],[s*q,t,d],grey,TEX.stone,12,2);
      if(i===1)continue;
      for(const v of sides){
        const z=v*d;
        const a=[s*r,y,z],b=[s*q,t,z],c=[s*R,t,z];
        if(i===2)m.tri(a,b,c,granite);
        else m.face(a,b,c,[s*R,y,z],granite);
      }
    }
  }
  m.box(0,0,2*R,d*2,5.65,H,granite,TEX.stone,1.04,.41);
  // The two staircases now meet over the open gate. A loft preserves
  // both the through lane at grade and the upper walking surface.
  m.loft(0,0,2*R,d*2,H,5.62);
  if(!m.near)return;
  for(const s of sides)m.frame(0,0,s>0?0:PI,()=>{
    for(const v of sides){
      courses(m,v>0?R:-12.45,v>0?12.45:-R,d,.012,H-.23,15,1.38,0xb9b7aa,3+s*2+v);
      if(s>0)creeper(m,v*7.013,d+.113,7.84,6.43,4.45+v);
      // The stone surround widens towards the crown.
      for(let i=1;i<profile.length;i++){
        const edge=(j,a)=>[v*(profile[j][0]+a*(.462+.023*j)),profile[j][1]+a*max(0,j-1)*.084,d+.151];
        const p=edge(i-1,0),q=edge(i,0),u=edge(i-1,1),r=edge(i,1);
        const inset=([x,y])=>[x,y,d-.042];
        m.face(p,u,r,q,i%2?0xc5bfb0:0xd1c8b7);
        m.face(inset(p),p,q,inset(q),0xa6a197);
        m.face(inset(u),u,r,inset(r),grey);
        if(i<profile.length-1)line(m,[q[0],q[1],q[2]+.032],[r[0],r[1],r[2]+.032],.021,.023,0x827d76);
      }
      for(let u=0;u<3;u++){
        const x=v*(2.481+u*3.941);
        m.box(x,d+.212,.46,.462,H-.591,H-.126,grey);
        m.box(x,d+.223,.541,.543,H-.173,H-.087,stoneCap);
        panel(m,x,d+.471,.254,H-.471,.231,0x6a6055);
        panel(m,x,d+.502,.171,H-.441,.148,0x393a37);
      }
    }
    m.box(0,d+.091,24.795,.275,H-.248,H-.033,stoneCap);
    m.face([-1.04,5.65,d+.153],[1.04,5.65,d+.153],[1.612,5.99,d+.153],[-1.612,5.99,d+.153],0xc4bda9);
    m.box(0,d+.042,3.468,.241,5.983,6.128,grey);
  });
  for(const z of [-4.21,0,4.21]){
    m.box(0,z,2.38,.44,5.55,5.81,grey);
    m.face([-.236,5.524,z-.106],[.236,5.524,z-.106],[.236,5.524,z+.106],[-.236,5.524,z+.106],pale,TEX.office,warm);
    for(const s of sides){
      for(let i=1;i<profile.length;i++){
        const p=j=>[s*profile[j][0],profile[j][1],z];
        m.beam(p(i-1),p(i),.23,0xb7b5ae);
      }
    }
  }
}
function parapet(m,x,z,w,n,slits){
  const y=terrace,d=.38,h=slits?.41:1.07;
  if(!m.near){
    m.box(x,z,w,.43,y,y+(slits?1.247:1.157),0xd3cfbf);
    return;
  }
  stone(m,x,z,w,d,y,y+h,0xeee8d9);
  m.rect(x,z,w,d,y+1.15,y-.04);
  if(!slits){
    m.box(x,z,w+.04,.49,y+h,y+h+.093,grey);
    return;
  }
  // Three enclosed slots per merlon, separated by a taller open notch.
  const pitch=w/(n*8-1);
  for(let j=0;j<n;j++){
    const u=x-w/2+pitch*(3.5+8*j);
    for(const k of [-3,-1,1,3]){
      m.box(u+k*pitch,z,pitch+.073,d,y+.41,y+1.05,k>0?granite:0xd4cfc2);
    }
    m.box(u,z,pitch*7+.018,.47,y+1.05,y+1.21,granite);
    m.box(u,z,pitch*7+.063,.496,y+1.198,y+1.261,grey);
  }
}
// The sides of the two long bastions face one another. Give the long
// courses a different bond at each corner and carry the vines around it.
function bastionFace(m,s){
  m.frame(s*17.15,21.83,0,()=>{
    courses(m,-5.14,5.14,0,.015,terrace-.19,15,1.238,0xb9b9af,s+.38);
    m.box(0,.041,10.38,.215,terrace-.198,terrace-.05,0xd1cdbf);
    for(const v of sides){
      const x=v*4.873;
      for(let j=0;j<8;j++){
        const h=terrace*(j+.13)/8;
        panel(m,x,.107,.514,h,.475,j%3?0xc5c3b8:grey);
      }
    }
  });
  m.frame(s*12.01,14.37,s*PI/2,()=>{
    courses(m,-7.438,7.438,0,.05,terrace-.184,15,1.352,0xaba99e,2+s);
    m.box(0,.025,14.94,.19,terrace-.191,terrace-.042,stoneCap);
    creeper(m,-1.36*s,.126,8.6,6.21,2+s);
  });
}
const stoneCap=0xd1c9b4;
function recess(m,x,w,y,door){
  const z=.079;
  panel(m,x,z,w,y,2.72,0x423e3d);
  const r=w/2-.089;
  for(const s of sides){
    panel(m,x+s*r,z+.042,.142,y-.05,2.814,0xc9c4b6);
    const u=x+s*.369;
    panel(m,u,z+.061,.683,y+.083,2.548,door?0x365479:0x514d49);
    panel(m,u,z+.086,.534,y+.832,1.423,0x18212b);
    panel(m,u,z+.099,.459,y+1.122,1.07,0x263742);
    if(door){
      panel(m,u,z+.093,.532,y+.163,.503,0x254466);
      panel(m,u,z+.115,.426,y+.201,.414,0x355777);
      m.box(x+s*.093,z+.166,.041,.066,y+.95,y+1.307,stoneCap);
    }else panel(m,u,z+.128,.578,y+1.648,.063,0x947d5c);
  }
  m.box(x,z+.022,w+.164,.214,y-.086,y+.072,grey);
  m.box(x,z+.057,w+.192,.246,y+2.69,y+2.841,stoneCap);
  panel(m,x,z+.126,.107,y+.1,2.56,0xa19683);
}
function wing(m,s){
  const h=terrace;
  // A rectangular bastion on each side, the inner walls framing the court.
  const wall=(x,z,w,d)=>{
    stone(m,s*x,z,w,d,-1,h,m.near?granite:0xc8c4b8);
    m.tread(s*x,z,w,d,h);
  };
  wall(17.15,14.37,10.28,14.92);
  wall(18.11,4.05,11.32,5.72);
  parapet(m,s*17.15,21.65,10.28,3,true);
  parapet(m,s*18.11,1.37,11.32,1,false);
  m.frame(0,0,PI/2,()=>{
    parapet(m,14.37,-s*12.2,14.53,1,false);
    parapet(m,14.37,-s*22.1,14.56,1,false);
    parapet(m,4.05,-s*23.56,5.64,1,false);
  });
  if(m.near){
    bastionFace(m,s);
    m.frame(s*23.78,4.05,-s*PI/2,()=>{
      for(let j=0;j<2;j++)for(const side of sides){
        recess(m,side*1.19,1.95,.13+3.25*j,side<0&&!j);
      }
      m.box(0,.095,4.961,.347,6.34,6.69,stoneCap);
      panel(m,0,.151,.129,0,6.28,grey);
    });
  }
  m.frame(s*12.45,-1.135,-s*PI/2,()=>{
    const run=12.52,width=2.92,land=1.31,far=land+run;
    floor(m,0,land/2,width,land,h,granite,-.8,false);
    flight(m,0,land,width,run,.035,h,42,.18,.652);
    for(const sign of sides){
      const a=sign*width/2,b=sign*(sign===s?5.465:2.325);
      const body=0x8b883f;
      m.face([a,h,0],[b,h,0],[b,h,land],[a,h,land],body);
      for(let j=0;j<2;j++){
        const t=j*.5,r=t+.5,z=land+run*t,q=land+run*r;
        const p=u=>[u,h*(1-t),z],v=u=>[u,h*(1-r),q];
        m.face(p(a),p(b),v(b),v(a),j?0x817f44:body);
      }
      // Stone courses on the sloping cheek, level with the tower footing.
      for(let j=0;j<3;j++){
        const t=j/3,q=(j+1)/3;
        const p=(f,l)=>[b,f*h,land+(l?run*(1-f):0)];
        const uv=[[0,0],[1-t,0],[1-q,.84],[0,.84]];
        if(j===2)m.tri(p(t,0),p(t,1),p(q,1),granite,TEX.stone,uv);
        else m.face(p(t,0),p(t,1),p(q,1),p(q,0),granite,TEX.stone,uv);
      }
      m.beam([b,h,land],[b,0,far],.137,grey);
      m.wall([b,-.75,0],[b,-.75,land],[b,h,0],[b,h,land],granite,TEX.stone,2,16);
      m.face([b,-.75,land],[b,-.75,far],[b,0,far],[b,0,land],grey);
      m.rect((a+b)/2,far/2,abs(b-a),far,h+.1);
      if(!m.near){
        m.beam([sign*1.23,h,.18],[sign*1.23,h+2.36,.18],.366,grey);
        continue;
      }
      // The stone cheek is partly covered by a shallow strip of turf.
      const dx=b-a;
      for(let j=0;j<19;j++){
        const k=(j+.5)/19,t=land+k*run;
        const x=a+dx*(.5+.408*sin(j*4.381+s));
        const u=h*(1-k);
        const c=j%2?0x747235:0xa49346;
        m.tri([x-.097,u-.068,t+.154],[x+.163,u-.037,t+.116],[x+.037,u+.169,t-.022],c);
        m.tri([x-.142,u-.031,t+.106],[x+.192,u+.087,t-.107],[x-.115,u+.187,t-.132],tint(c,.861));
      }
      const x=sign*1.23;
      stone(m,x,.18,.36,.63,h,h+2.36);
      m.rect(x,.18,.38,.65,h+2.36,h-.14);
      panel(m,x,.54,.17,h+.18,1.92,0xbdb7ab);
    }
    m.box(0,.17,3.05,.84,h+2.36,h+2.63,granite);
  });
}
// A connected gallery, with an open space between the four through-posts.
// Brightness is kept to narrow slots under the joists after dusk.
function gateCeiling(m){
  if(!m.near){
    m.box(0,0,15.68,6.9,11.63,11.91,wood);
    return;
  }
  const beam=(x,z,w,depth,h,c)=>m.box(x,z,w,depth,h-.247,h+.058,c);
  for(const s of sides){
    m.box(4.944*s,0,5.791,6.91,11.63,11.91,wood);
    m.box(0,2.821*s,4.102,1.268,11.63,11.91,wood);
    beam(2.113*s,0,.344,8.787,11.382,pine);
    beam(7.362*s,0,.306,8.798,11.441,pine);
    beam(0,2.299*s,18.871,.381,11.586,brick);
    beam(0,2.271*s,15.731,.353,14.892,pine);
    for(const t of sides){
      const q=s*2.107;
      m.beam([q,13.451,t*2.292],[q+t*1.195,14.796,t*2.281],.212,gilt);
      m.beam([q,10.396,t*2.267],[q+s*1.017,11.327,t*2.267],.229,jade);
      panel(m,s*4.713,2.527*t,4.812,11.373,.19,pale,blossom);
      const x=s*2.12,z=t*2.48;
      m.face([x-.208,11.298,z],[x+.208,11.298,z],[x+.208,11.15,z-.17*t],[x-.208,11.15,z-.17*t],granite,TEX.office,warm);
    }
    for(let i=0;i<6;i++){
      const x=s*(2.362+i*.928);
      beam(x,0,.122,6.867,11.765,i%2?pine:0x95543b);
      m.face([x+.103*s,11.596,-2.026],[x+.662*s,11.596,-2.026],
        [x+.662*s,11.596,2.026],[x+.103*s,11.596,2.026],0xd6ac7b,TEX.tower,rafters);
    }
  }
  for(let i=-3;i<=3;i++){
    const x=i*.601;
    m.box(x,0,.151,4.83,14.96,15.214,i%2?jade:wood);
    m.face([x-.081,14.924,-2.29],[x+.081,14.924,-2.29],[x+.081,14.924,2.29],[x-.081,14.924,2.29],pale,TEX.tower,patch(3,162,250,38));
  }
  for(let i=0;i<8;i++){
    const x=-9.402+2.35*i,z=4.845,t=terrace+.023;
    m.face([x,t,-z],[x+2.349,t,-z],[x+2.349,t,z],[x,t,z],0xc0b59b,TEX.paving);
  }
}
function gateTower(m) {
  const h=terrace;
  frame(m,18.81,8.78,5,2,h,11.94,.315,{early:true});
  frame(m,15.73,6.88,5,2,11.78,15.85,.253,{early:true,upper:true});
  roof(m,25.67,14.54,11.94,1.06,'skirt',[15.69,6.84]);
  roof(m,22.34,11.78,15.85,2.62,'hip');
  for(const s of sides)m.frame(0,0,s>0?0:PI,()=>{
    parapet(m,0,6.65,23.99,6,true);
    board(m,'門南',4.99,10.02,2.15,1.07,true);
    if(!m.near){
      const lotus=patch(3,162,250,38);
      panel(m,0,4.71,19.07,9.951,.717,0xd5a968,lotus,TEX.tower);
      panel(m,0,3.791,15.98,14.029,.831,0xc68957,lotus,TEX.tower);
      panel(m,0,5.069,2.081,10.01,1.067,0xe2d0a9);
      return;
    }
    for(const h of [13.12,13.87])m.box(0,3.48,15.81,.123,h,h+.087,wood);
    for(let j=-20;j<=20;j++)m.box(j*.376,3.48,.071,.09,13.19,13.88,brick);
    // The continuous red-flower band below the two rows of braces.
    for(const [span,z,y] of [[18.83,4.39,9.95],[15.76,3.44,14.03]]){
      m.box(0,z,span,.21,y,y+.28,jade);
      for(let i=0;i<5;i++){
        const x=(i-2)*span/5;
        flowerBeam(m,x,z+.19,span/5,y);
      }
      for(let i=-7;i<=7;i++)m.box(i*span/15,z,.087,.097,y+.25,y+.81,wood);
    }
    for(const v of sides){
      worklight(m,v*3.721,4.413,9.948);
      worklight(m,v*7.533,4.413,9.946);
      post(m,v*2.1,2.25,h,15.26,.28,wood);
      m.beam([v*7,11.71,3.73],[v*8.78,10.87,4.15],.21,jade);
    }
  });
  gateCeiling(m);
}
export function daesong(m) {
  m.frame(.34,-10.56,0,()=>{
    portal(m);
    for(const s of sides)wing(m,s);
    gateTower(m);
  });
  if(m.near)floor(m,.09,-2.62,4.28,40.52,.036,0xcac5b5);
  for(const s of sides){
    hillsidePine(m,s*18.742,-21.107,0,s>0?9.114:8.247,s*2.47);
    hillsidePine(m,s*26.802,4.317,0,s>0?6.613:6.826,s+1.61);
    const x=s*7.09;
    m.box(x,3.6,8.64,12.17,-.68,.113,0x8e915d);
    m.tread(x,3.6,8.64,12.17,.113);
    topiary(m,x,3.67,.125,1.593,4.18,0x375437,s);
    topiary(m,x+s*2.45,.56,.124,.96,1.59,0x45603a,3*s);
    topiary(m,x-s*2.36,-.31,.121,.86,1.74,0x56683f,s+2);
    stone(m,x,9.76,8.95,.43,-.29,.392,0x766e62);
    m.tread(x,9.76,8.95,.43,.392);
    if(!m.near)continue;
    courses(m,x-4.465,x+4.465,9.961,.004,.388,2,.609,0x9c9180,s,true);
    for(const u of sides){
      stone(m,x+u*4.32,3.59,.32,12.11,-.26,.33,grey);
      m.tread(x+u*4.32,3.59,.32,12.11,.33);
    }
  }
}

// Kwangbopsa, AKS E0005131 and E0070846. A 5.6 m octagon with two
// lotus courses, a niche on the first body and double stepped bearings.
const court=1.72;
function pagoda(m){
  const y=court;
  const ring=(a,r,b,R,c=granite)=>m.ring(0,0,r,r,y+a,R,R,y+b,c,8,null,PI/8);
  ring(-.06,1.21,.14,1.21,grey);
  ring(.14,1.21,.17,1.07);
  ring(.17,1.07,.34,1.07,0xd5cfc2);
  ring(.34,1.07,.58,.65);
  if(m.near){
    ring(.58,.65,.629,.65,grey);
    ring(.629,.65,.65,.57);
  }else ring(.58,.65,.65,.57);
  ring(.65,.57,1.21,.57);
  if(m.near){
    ring(1.21,.57,1.246,.615,grey);
    ring(1.246,.615,1.283,.615);
    ring(1.283,.615,1.31,.64,grey);
  }else ring(1.21,.57,1.31,.64);
  ring(1.31,.64,1.6,1.11,0xd4cebe);
  ring(1.6,1.11,1.7,1.11);
  ring(1.7,1.11,1.72,.49);
  m.block(seq(8,i=>[1.21*cos(PI/8+i*PI/4),1.21*sin(PI/8+i*PI/4)]),y+2.15);
  if(m.near)for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
    for(const s of sides)m.box(.19*s,.537,.055,.04,y+.67,y+1.19,0xeeeae1);
    panel(m,.276*cos(i*3.724),1.139,.029,y+.007,.137,0x908a80);
    panel(m,.242*cos(i*5.318),1.014,.029,y+.171,.161,grey);
    panel(m,0,.548,.311,y+.683,.487,0xdad6ca);
    panel(m,0,.569,.286,y+.694,.027,grey);
    panel(m,0,1.044,.833,y+1.61,.033,tint(grey,.951));
    for(const a of [-1,0,1]){
      // Each petal stands proud of a bevelled stone face.
      const x=a*.266,v=x*.59;
      for(const high of [true,false]){
        const b=y+(high?1.34:.57),e=y+(high?1.58:.35);
        const mid=(x+v)/2;
        const p=[v,b,.641],q=[x,e,1.017],t=[mid,(b+e)/2,.903];
        for(const s of sides){
          const u=[x+s*.099,e,1.006],f=[mid+s*.104,(e+b)*.5,.851];
          m.tri(t,p,f,s>0?granite:0xcec9bc);
          m.tri(t,f,u,s>0?pale:granite);
          m.tri(t,u,q,s>0?granite:pale);
        }
        m.tri([x-.03,e,1.038],[x+.032,e,1.038],[mid,(b+e)/2,.912],0xc1bcb2);
      }
    }
  });
  let b=1.72;
  for(const [index,H] of [2.61,3.34,3.97,4.49,4.94].entries()){
    const r=.49-index*.05,R=.86-index*.1,A=H-.34+index*.023;
    ring(b,r,A,r,0xe5ded1);
    if(m.near){
      // Both square-cut steps below each roof stone catch the afternoon light.
      ring(A,r,A+.024,r+.035,0x9b968b);
      ring(A+.024,r+.035,A+.052,r+.035,granite);
      ring(A+.052,r+.035,A+.069,r+.078,0xaea79c);
      ring(A+.069,r+.078,A+.095,r+.078,pale);
      ring(A+.095,r+.078,A+.105,R*.88,grey);
    }else ring(A,r,A+.105,R*.88,grey);
    const count=m.near?4:1;
    for(let j=0;j<8;j++)m.frame(0,0,j*PI/4,()=>{
      if(m.near){
        for(const s of sides){
          const x=r*.306*s;
          panel(m,x-.026*s,r*.924+.019,.045,y+b,A-b,grey);
          const edge=r*.924;
          const X=x-.024*s;
          m.face([X,y+b,edge],[X,y+A,edge],[X,y+A,edge+.044],[X,y+b,edge+.044],0xc5c0b0);
          panel(m,x,edge+.044,.048,y+b,A-b,pale);
        }
        // Only the dark suspension holes remain on the eave corners.
        if(index<4)roundel(m,R*.34,y+A+.187,R*.924+.016,.028,0x817769,5);
      }
      const p=(u,w,h,c)=>[u*w*sin(PI/8),y+h+c*abs(u)**3,w*cos(PI/8)];
      for(let k=0;k<count;k++){
        const a=2*k/count-1,v=2*(k+1)/count-1;
        const levels=[[R*.88,A+.105,0],[R,A+.132,.047],[R,H-.105,.082],[r-.05,H,0]];
        for(let t=1;t<levels.length;t++){
          const P=levels[t-1],Q=levels[t];
          m.face(p(a,...P),p(v,...P),p(v,...Q),p(a,...Q),[0,grey,granite,pale][t]);
        }
      }
    });
    b=H;
  }
  if(m.near){
    panel(m,0,.484,.212,y+1.755,.405,0xbab5ab);
    panel(m,0,.516,.142,y+1.79,.314,0x746e66);
    for(const s of sides)m.box(.094*s,.504,.046,.074,y+1.754,y+2.162,granite);
    m.box(0,.502,.242,.092,y+2.111,y+2.168,pale);
    m.box(0,.499,.244,.102,y+1.754,y+1.804,grey);
  }
  if(m.near){
    carving(m,0,y,0,[
      [4.94,.247,.247],[4.986,.254,.254,granite],[5.025,.242,.242,grey],
      [5.073,.263,.263,pale],[5.118,.212,.212,grey],[5.186,.211,.211,pale],
      [5.222,.259,.259,grey],[5.289,.309,.309,granite],[5.358,.224,.224,pale],
      [5.369,.126,.126,grey],[5.464,.157,.157,granite],[5.553,.131,.131,pale],
      [5.596,.069,.069,granite]
    ],10);
    for(let j=0;j<10;j++)m.frame(0,0,j*PI/5,()=>{
      const p=[0,y+5.219,.264],q=[0,y+5.346,.248],t=[0,y+5.291,.349];
      for(const s of sides){
        const a=[s*.097,y+5.321,.281];
        m.tri(p,t,a,s>0?pale:0xd2ccbd);
        m.tri(q,t,a,s>0?granite:pale);
      }
    });
    const cap=k=>[.069*cos(k*PI/5),y+5.596,.069*sin(k*PI/5)];
    for(let j=0;j<10;j++)m.tri(cap(j),cap(j+1),[0,y+5.614,0],pale);
  }else{
    ring(4.94,.24,5.21,.302);
    ring(5.21,.302,5.362,.133);
    m.ring(0,0,.133,.133,y+5.362,.079,.079,y+5.605,pale,6);
  }
}
// The three gilded seated statues and floral wall hangings are visible
// through the open central doors. The altar is a shallow stage set, with
// a solid back just behind the figures and no walkable room beyond it.
function gildedSeat(m,y,i){
  const darkGold=0xa46428,glint=0xf3c468,bronze=0xcd8a3c;
  const Y=y+.991+(i===0?.081:0);
  panel(m,0,-.541,1.284,y+.61,2.133,i?0x7c3429:0x87533b);
  for(const [r,z,c] of [[.594,-.496,0xe6b16d],[.548,-.474,0x244c43],[.486,-.451,0x819047],[.391,-.421,0x963731]])
    roundel(m,0,Y+1.039,z,r,c,14);
  for(const s of sides){
    panel(m,s*.51,-.498,.299,y+1.019,.73,0xe4c18d,corbel);
    for(let j=0;j<4;j++){
      const t=j*.791+.316;
      bud(m,s*.497*sin(t),Y+1.039+.497*cos(t),-.371,.109);
    }
  }
  carving(m,0,Y,0,[[-.137,.598,.401],[-.069,.614,.407,0xb45a7c],[0,.543,.364,0xe2888d]],10);
  for(let j=-4;j<=4;j++){
    const a=j*.317;
    roundel(m,.581*sin(a),Y-.07,.432*cos(a),.058,j%2?0xe1a5ae:0xba4f66,6);
  }
  carving(m,0,Y,0,[
    [-.026,.49,.334],[.096,.559,.379,darkGold],[.207,.444,.302,gold],
    [.345,.239,.224,bronze],[.661,.269,.191,gold],[.738,.132,.132,bronze],
    [.837,.114,.128,darkGold],[.923,.182,.181,glint],[1.059,.189,.177,gold],
    [1.147,.149,.139,ink],[1.195,.081,.076,ink],[1.259,.036,.031,ink]
  ],10);
  for(let k=0;k<3;k++){
    const d=k*.038;
    line(m,[-.228,.623+Y-d*2,.159],[-.024,Y+.466-d,.238],.016,.017,darkGold);
    line(m,[-.024,Y+.466-d,.238],[.201,Y+.432-d,.193],.016,.018,darkGold);
  }
  for(const s of sides){
    const raised=i&&s===Math.sign(i);
    const p=(x,h,z)=>[s*x,Y+h,z];
    const a=p(.212,.647,.036),b=p(.307,.326,.106),q=raised?p(.194,.51,.281):p(.067,.264,.271);
    m.beam(a,b,.171,bronze,6);
    m.beam(b,q,.126,gold,6);
    m.beam(q,raised?p(.208,.67,.308):p(.034,.362,.302),.073,glint,6);
    if(raised){
      line(m,p(.203,.566,.328),p(.151,.676,.336),.023,.017,gold);
      roundel(m,s*.218,Y+.665,.31,.041,gold,6);
    }
    line(m,p(.028,.966,.196),p(.113,.958,.159),.012,.014,0x785032);
    m.beam(p(.172,.976,.029),p(.166,.823,.019),.057,gold,5);
    line(m,p(.03,.124,.393),p(.483,.167,.228),.02,.023,glint);
  }
  m.tri([-.027,Y+.918,.191],[0,Y+1.007,.178],[.038,Y+.919,.209],bronze);
  for(let j=-2;j<=2;j++)roundel(m,j*.067,Y+1.082,.184-.016*abs(j),.051,0x382b2c,6);
  roundel(m,0,Y+1.043,.21,.031,cinnabar,6);
  panel(m,0,.176,.088,Y+.88,.023,0x9b602a);
}
function altar(m,w,d,y,e){
  const half=2.117,z=.181;
  const L=w/2-.1-half,back=(d-.09)/2;
  m.box(0,(z-back)/2,w-.2,z+back,y,e,0x4f2e24);
  for(const s of sides){
    m.box(s*(half+L/2),1.514,L,2.661,y,e,0x53322b);
    m.box(s*2.087,2.85,.194,.19,y,y+2.739,wood);
  }
  m.box(0,1.602,4.316,2.83,y+2.718,e,0x301e19);
  m.box(0,1.533,4.206,2.64,y,y+.081,0x72482f);
  m.box(0,1.199,4.018,1.633,y,y+.822,0x372323);
  m.box(0,2.269,4.076,.764,y,y+.544,0x452826);
  for(const h of [.177,.364,.691]){
    const z=h>.52?2.044:2.682;
    for(let j=-8;j<=8;j++)panel(m,j*.227,z,.167,y+h-.067,.124,j%2?0xb97976:0x82774e);
  }
  for(let i=-1;i<=1;i++)m.frame(1.301*i,1.101,0,()=>gildedSeat(m,y,i));
  for(const s of sides){
    // White porcelain vases and staggered peonies, in front of the thrones.
    for(const x of [.684,1.657]){
      carving(m,s*x,y,1.862,[
        [.791,.084,.082],[.932,.166,.132,0xabb2aa],[1.044,.093,.082,plaster],
        [1.083,.104,.107,0x42668a]
      ],7);
      for(let j=0;j<5;j++){
        const u=s*x+.092*(j-2),h=y+1.17+.133*abs(sin(j*.818));
        line(m,[s*x,y+1.039,1.86],[u,h,1.899],.019,.031,0x64843e);
        roundel(m,u,h,1.93+.039*cos(j*2.19),.093,j%2?0xa62441:j?0xda454d:plaster,7);
        roundel(m,u,h,2.011,.042,j%2?0xdd6278:gold,5);
      }
    }
    carving(m,1.287*s,y,2.381,[
      [.539,.196,.196],[.667,.071,.071,gilt],[.872,.041,.041,0x90552b],
      [.998,.119,.119,gold],[1.064,.057,.056,copper],[1.361,.042,.039,pale]
    ],7);
    panel(m,1.287*s,2.402,.058,y+1.335,.112,0xffc27a,warm,TEX.office);
  }
}
function daeung(m) {
  const w=11.68,d=8.83,y=court+1.23,e=y+4.64,upper=e+3.27;
  floor(m,0,0,14.25,11.24,y-.032,plaster,court-.17);
  flight(m,0,5.62,3.17,2.03,court,y,7,.21);
  for(const s of sides){
    const u=s*2.18;
    m.face([u-.49,y,5.62],[u+.49,y,5.62],[u+.49,court,7.65],[u-.49,court,7.65],granite,TEX.paving);
    m.rect(u,6.63,.98,2.03,y);
  }
  frame(m,w,d,3,3,y,e,.29);
  frame(m,9.15,6.13,3,2,e-.02,upper,.23,{upper:true});
  roof(m,17.48,14.57,e,1.12,'skirt',[9.11,6.09]);
  roof(m,14.25,11.33,upper,2.08);
  if(m.near)altar(m,w,d,y,e);
  else m.box(0,-.77,w-.2,d-1.63,y,e,0x4e2f29);
  m.rect(0,-.77,w-.2,d-1.63,e);
  m.box(0,0,8.95,5.98,e-.06,upper+.11,0x64362a);
  for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
    const side=j%2,W=side?d:w,Z=(side?w:d)*.5;
    const U=side?6.13:9.15,V=(side?9.15:6.13)*.5;
    const marks=bays(W,3);
    for(let i=0;i<3;i++){
      const offset=(marks[i]+marks[i+1])/2,pitch=marks[i+1]-marks[i]-.24;
      if(!j&&i===1){
        // An open central bay reveals a shadowed threshold.
        if(!m.near)panel(m,0,Z-1.39,pitch+.13,y,2.69,0x2c1b18);
        if(m.near)for(const s of sides){
          m.frame(s*(pitch/2-.27),Z-.42,s*1.06,()=>{
            row(m,0,0,1.07,y+.14,2.42,1,'flowers');
            m.rect(0,0,1.07,.096,y+2.63);
          });
          m.box(s*1.96,Z-.654,.17,.23,y,y+2.61,0x562922);
          m.box(s*1.76,Z-.681,.17,.23,y+2.48,y+2.66,gilt);
        }
      }else{
        row(m,offset,Z+.012,pitch,y+.14,2.42,4,j===0?'flowers':'lattice');
        m.rect(offset,Z-.1,pitch+.11,.34,y+2.64);
      }
      if(!m.near)continue;
      panel(m,offset,Z+.063,pitch,y+.016,.19,brick);
      for(let k=0;k<4;k++){
        const x=offset+pitch*(k-1.5)/4;
        panel(m,x,Z+.076,pitch/4-.035,y+2.6,.74,pale,blossom);
        panel(m,x,Z+.082,pitch/4-.032,y+2.91,.52,0xfedcd8,corbel);
      }
    }
    if(!m.near)return;
    for(let i=0;i<7;i++){
      const x=(i-3)*U/7;
      panel(m,x,V+.03,U/7-.046,e+.91,.61,0xf6e4d8,blossom);
      panel(m,x,V+.06,U/7-.09,e+1.59,.66,pale,corbel);
    }
  });
  board(m,'殿雄大',d/2+.74,y+2.78,2.69,.88);
  if(!m.near)return;
  for(const s of sides){
    const x=5.61*s;
    worklight(m,s*2.261,d/2+.192,y+2.63);
    m.box(x,6.49,5.64,2.33,court,court+.109,0x617039);
    stone(m,x,7.61,5.73,.2,court-.14,court+.19);
    for(let i=0;i<4;i++){
      const X=x+(i-1.5)*1.31;
      juniper(m,X,6.49,court+.12,1.289,1.56+.113*sin(i+s),s*1.8+i);
      courses(m,X-.677,X+.677,7.714,court-.017,court+.183,1,.811,granite,i);
    }
  }
}
// The clipped cypresses at the stair have broad skirts and an uneven
// upright crown. Keep the centre clear so both lintels frame the pagoda.
function cypress(m,x,z,y,h,seed){
  if(!m.near)return distantCrown(m,x,z,y,h,h*.282,seed,0x566e3c,'cypress');
  const r=h*.222;
  m.beam([x,y-.192,z],[x+.112,y+h*.787,z],.187,0x594132,5);
  m.rect(x,z,.374,.371,y+h*.743);
  cloud(m,[x,y+h*.362,z],r,0x415930,seed,1.212);
  cloud(m,[x+.141,y+h*.653,z],r*.78,0x4a6439,seed+.626,1.391);
  for(let j=0;j<7;j++){
    const a=j*2.371+seed,f=1-j*.062;
    const p=[x+r*.62*f*cos(a),y+h*(.21+.079*j),z+r*.62*f*sin(a)];
    cloud(m,p,r*.469*f,j%2?0x5d743e:0x4c6437,a,1.94);
  }
  cloud(m,[x-.072,y+h*.837,z],r*.468,0x617a3f,seed+1.2,1.56);
}
function juniper(m,x,z,y,r,h,phase){
  cloud(m,[x,y+h*.278,z],r,0x465a32,phase,.821);
  m.rect(x,z,r*1.573,r*1.431,y+h*.746);
  for(let j=0;j<8;j++){
    const a=j*.7854+phase;
    const u=x+r*.623*cos(a),v=z+r*.524*sin(a);
    const b=y+h*(.87+.173*sin(2.234*j+phase)),clr=[0x55703c,0x607a44,0x4e682f][j%3];
    const k=.154*r,p=[u+k*cos(a),b,v+k*sin(a)];
    const base=[x+r*.471*cos(a),y+h*.312,z+r*.439*sin(a)];
    const q=[x+r*.942*cos(a),y+h*.594,z+r*.817*sin(a)];
    for(const s of sides){
      const l=[u+r*.258*s*sin(a),y+h*.436,v-r*.261*s*cos(a)];
      m.tri(l,p,q,tint(clr,s>0?1:.872));
      m.tri(l,p,base,tint(clr,s>0?1.117:.939));
    }
  }
}
function monksHall(m) {
  const y=court+.45,w=12.05,d=5.29,e=y+3.28;
  floor(m,0,0,13.66,6.44,y-.02,0xb18a6b,court-.2);
  frame(m,w,d,5,2,y,e,.19,{quiet:true,gable:true});
  roof(m,15.36,8.52,e,1.9,'gable');
  m.box(0,0,w-.17,d-.15,y,e,plaster);
  m.rect(0,0,w,d,e);
  for(let i=0;i<5;i++){
    const x=(i-2)*w/5,z=d/2+.048;
    if(i%2===0){
      row(m,x,z,2.06,y+.11,1.97,3,'lattice');
      flight(m,x,3.22,1.58,.88,court,y,3,.096);
    }else panel(m,x,z,1.98,y+.23,1.83,plaster);
  }
  for(const s of sides)panel(m,0,s*(d/2+.11),w,y,.13,0xd1a542);
  if(!m.near)return;
  for(let i=-2;i<=2;i++){
    const x=i*w/5;
    m.box(x,d*.5+.089,2.161,.093,y+2.027,y+2.119,wood);
    if(i%2===0){
      for(const s of sides){
        const u=x+s*.277;
        loop(m,u,y+1.025,d/2+.193,.087,.034,0x50432e,6);
        roundel(m,u,y+1.094,d/2+.218,.049,gilt,6);
      }
    }else{
      panel(m,x,d/2+.111,1.63,y+1.474,.438,dark);
      for(let j=-5;j<=5;j++)panel(m,x+j*.143,d/2+.134,.044,y+1.46,.461,wood);
      panel(m,x,d/2+.156,1.712,y+1.438,.052,gilt);
      panel(m,x,d/2+.162,1.653,y+1.866,.043,pale,warm,TEX.office);
    }
    panel(m,x,d/2+.082,2.273,y+.178,.137,wood);
  }
  for(const s of sides)m.frame(0,0,s*PI/2,()=>{
    const z=w/2+.021;
    for(const h of [.269,1.9])m.box(0,z,d,.136,y+h,y+h+.097,wood);
    for(const k of sides){
      panel(m,k*1.303,z+.017,1.94,y+.436,1.248,0xe0d4bc);
      panel(m,k*1.303,z+.045,1.147,y+1.41,.383,0x9e9477,grid,TEX.rim);
    }
  });
}

// Recessed bays at Haethal and Chonwang Gates. Small riders on an elephant
// and lion and four painted guardians are visible from the open passage.
// Profiles of the painted and gilded carvings. The outer shells meet with
// shared rings, so hidden end caps do not accumulate behind the rails.
function carving(m,x,y,z,rows,n=8){
  for(let j=1;j<rows.length;j++){
    const [a,u,v]=rows[j-1],[h,r,d,c]=rows[j];
    m.ring(x,z,u,v,y+a,r,d,y+h,c,n,null);
  }
}
const cinnabar=0xc5412c, gold=0xe3ac57, ink=0x2b2023;
function visage(m,y,kind){
  const face=[0xf1d3ad,0xe6b787,0xeab28c,0xd4996e,0xe8b881,0xd89b77][kind];
  const king=kind>=2;
  carving(m,0,y,0,[
    [-.304,.112,.149],[-.211,.236,.228,tint(face,.964)],[-.065,.287,.263,face],
    [.092,.303,.281,face],[.223,.273,.248,face],
    [.294,.207,.201,ink],[.344,.089,.078,ink]
  ],10);
  for(const s of sides){
    const a=.127*s;
    carving(m,.282*s,y,.065,[[ -.143,.03,.039],[-.066,.068,.077,face],
      [.05,.076,.081,face],[.104,.019,.033,face]],6);
    // Carved eyelids and brows taper toward the temple.
    const tip=king?(kind%2?.017:-.012):0;
    const eye=(u,h,z)=>[a*u,y+h+tip*u,z];
    const p=eye(.32,.004,.279),q=eye(1.697,0,.214);
    const top=eye(.947,.049,.279),low=eye(.958,-.032,.271);
    m.face(p,low,q,top,plaster);
    line(m,p,top,.012,.016,ink);
    line(m,top,q,.016,.011,ink);
    roundel(m,a,y+.004+tip,.293,king?.033:.029,ink,7);
    const brow=king?ink:0x543832;
    const points=[eye(.408,king?.088:.112,.263),eye(.94,.138,.261),
      eye(1.441,.129,.219),eye(1.877,.075,.184)];
    for(let j=0;j<3;j++)line(m,points[j],points[j+1],king?.023:.017,j===2?.011:.02,brow);
    if(!king)line(m,[0,y-.177,.264],eye(.61,-.14,.241),.014,.011,0x9e4033);
    if(king){
      line(m,[a*.08,y-.114,.283],[a*1.07,y-.143,.245],.028,.019,ink);
      line(m,[a*1.07,y-.143,.245],[a*1.28,y-.197,.199],.019,.013,ink);
    }
  }
  const tip=[0,y-.078,.336];
  for(const s of sides)m.tri(tip,[s*.061,y-.095,.261],[0,y+.04,.276],tint(face,s>0?.89:1.06));
  if(!king)return;
  panel(m,0,.265,.139,y-.186,.033,0x9e4033);
  m.tri([-.12,y-.259,.196],[0,y-.207,.263],[.12,y-.259,.196],ink);
  if(kind!==2)m.tri([-.104,y-.241,.299],[0,y-.429-.05*(kind%2),.366],[.104,y-.241,.299],ink);
  // Scalloped red crown, small blue enamel rosettes and gold flames
  // after the surviving detail photograph of a Chonwang Gate figure.
  carving(m,0,y,0,[
    [.172,.307,.293],[.237,.326,.317,ink],[.267,.331,.322,gold],
    [.486,.412,.366,cinnabar],[.512,.42,.37,gold]
  ],10);
  for(let j=-2;j<=2;j++){
    const t=.598*j,x=.386*sin(t),z=.355*cos(t),h=y+.583+.086*cos(j*1.69);
    m.tri([x-.109,y+.465,z],[x+.109,y+.465,z],[x,h+.034,z],cinnabar);
    m.tri([x-.047,y+.471,z+.021],[x+.021,h+.119,z+.017],[x+.06,y+.47,z+.024],gold);
    roundel(m,x*.94,y+.359,z+.029,.072,pale,7);
    roundel(m,x*.94,y+.359,z+.05,.042,j%2?0x215d77:0x358977,6);
  }
  for(const s of sides){
    const p=(x,h)=>[s*x,y+h,-.091];
    line(m,p(.237,-.169),p(.419,.14),.07,.083,cinnabar);
    line(m,p(.419,.14),p(.377,.273),.083,.024,cinnabar);
    m.tri(p(.32,.05),p(.502,.057),p(.58,.327),cinnabar);
  }
}
function regalia(m,y,kind){
  // Attribute shapes and the order of the figures are interpretations.
  // They stay behind the rail and differ in silhouette on each side.
  const p=(x,h,z=.624)=>[x,y+h,z];
  if(kind===2){
    m.beam(p(.466,1.24),p(.701,2.688),.076,0x403854,6);
    m.beam(p(.323,1.696),p(.769,1.619),.076,gold,6);
    const a=p(.562,1.666,.676),b=p(.719,2.774,.681);
    for(const s of sides)m.tri(a,p(.654+s*.116,2.256,.636),b,s<0?0x83adc4:plaster);
  }else if(kind===3){
    for(const [r,z,c] of [[.347,.576,copper],[.302,.617,0xe8b364],[.146,.641,wood]])
      roundel(m,-.27,y+1.03,z,r,c,10);
    line(m,p(-.14,1.23,.629),p(.768,1.971,.626),.131,.05,gold);
    for(const s of sides){
      const a=.047*s;
      line(m,p(-.369+a,.954,.683),p(.723+a,1.907,.679),.016,.016,plaster);
      line(m,p(.668,1.884,.6),p(.748+s*.145,1.89,.6),.03,.032,dark);
    }
  }else if(kind===4){
    const x=-.532;
    for(let i=0;i<3;i++){
      const h=y+1.555+i*.191,r=.241-.046*i;
      m.ring(x,.538,r*.5,r*.43,h,r*.5,r*.43,h+.11,gold,5,null);
      m.ring(x,.538,r,r*.89,h+.107,.057,.057,h+.197,i%2?jade:cinnabar,5,gilt);
    }
    m.disc(x,.538,.054,y+2.081,y+2.284,gold,5);
  }else{
    // Lacquer beads with gold spacers.
    for(let i=0;i<13;i++){
      const t=PI*i/12;
      roundel(m,.532*cos(t),y+1.122+.307*cos(t)-.364*sin(t),.648+.023*cos(i*PI),
        .078,i%3?0x392337:gold,7);
    }
  }
}
function king(m,y,kind){
  const robe=[0x387578,0x914134,0x5a4b79,0x365579][kind-2];
  const sash=kind%2?0x3d9280:0xc54c37;
  const belt=0x593227;
  for(const s of sides){
    const x=.293*s;
    m.ring(x,.101,.191,.291,y,.134,.159,y+.191,ink,6);
    m.disc(x,.023,.123,y+.139,y+.51,belt,6);
  }
  carving(m,0,y,0,[
    [.269,.622,.412],[.341,.647,.436,gold],[.49,.613,.42,sash],[.841,.383,.31,robe],
    [.884,.412,.335,gilt],[1.053,.368,.326,belt],[1.417,.593,.374,robe],
    [1.617,.507,.286,robe],[1.712,.273,.254,sash],[1.831,.203,.206,sash]
  ],10);
  for(let i=-3;i<=3;i++){
    const t=i*.371;
    const p=(r,d,h)=>[r*sin(t),y+h,d*cos(t)];
    line(m,p(.631,.451,.423),p(.42,.341,.833),.019,.023,gilt);
    roundel(m,.396*sin(t),y+.944,.35*cos(t),.049,gold,6);
  }
  roundel(m,0,y+1.318,.433,.186,gold,9);
  roundel(m,0,y+1.318,.454,.147,sash,8);
  bud(m,0,y+1.316,.483,.139);
  for(const s of sides){
    const p=(x,h,z)=>[s*x,y+h,z];
    const a=p(.453,1.531,.006),b=p(.673,1.187,.147);
    const raised=kind===4?s<0:s>0;
    const hand=p(raised?.498:.395,raised?1.473:1.004,.528);
    m.beam(a,b,.377,robe,6);
    m.beam(b,hand,.244,tint(robe,1.143),6);
    m.beam(mix(b,hand,.616),mix(b,hand,.773),.27,gold,6);
    carving(m,hand[0],hand[1],hand[2],[[-.121,.04,.061],[-.041,.117,.108,0xdf996d],
      [.083,.119,.094,0xe8ae7d],[.129,.043,.038,0xf2ba8c]],6);
    for(let j=-1;j<=1;j++)panel(m,hand[0],hand[2]+.113,.137,hand[1]+j*.043,.021,0xae6c51);
    m.ring(.566*s,.079,.284,.266,y+1.391,.132,.183,y+1.652,sash,7,gilt);
    line(m,p(.416,1.636,.273),p(.221,.952,.341),.071,.043,sash);
    line(m,p(.221,.952,.341),p(.464,.337,.372),.051,.072,sash);
    line(m,p(.352,1.623,.307),p(.182,1.022,.389),.024,.018,gold);
    line(m,p(.514,1.572,.03),p(.97,1.247,.023),.126,.155,sash);
    line(m,p(.97,1.247,.023),p(.826,.655,.009),.155,.043,sash);
  }
  visage(m,y+1.966,kind);
  regalia(m,y,kind);
}
function mount(m,y,lion){
  const body=lion?0xb88239:0xc0b9a8,robe=lion?0x3c8491:0xad4933;
  const head=-.723;
  for(const s of sides)for(const f of sides){
    const x=s*(.558-.092*f),z=f*.229;
    m.ring(x,z,.159,.166,y,.172,.161,y+.673,body,6);
    m.ring(x,z,.196,.187,y,.18,.17,y+.162,tint(body,.874),6);
    if(f>0)for(let j=-1;j<=1;j++)roundel(m,x+.083*j,y+.084,.412,.043,granite,5);
  }
  carving(m,0,y,0,[
    [.421,.611,.219],[.618,.837,.371,body],[.937,.842,.383,body],
    [1.186,.616,.212,body],[1.214,.109,.044,tint(body,.79)]
  ]);
  m.beam([.73,y+.86,0],[1.024,y+.611,.06],.081,body);
  m.beam([1.024,y+.611,.06],[1.23,y+.679,.17],.076,body);
  m.beam([1.174,y+.659,.163],[1.34,y+.788,.203],.136,wood);
  // Embroidered saddle blanket.
  panel(m,.063,.397,.873,y+.562,.421,robe);
  panel(m,.063,.421,.778,y+.598,.184,0xffeab2,blossom);
  m.frame(head,.219,0,()=>{
    if(lion){
      for(let i=0;i<10;i++){
        const t=i*TAU/10;
        roundel(m,.398*cos(t),y+.982+.392*sin(t),.109+.043*sin(3*t),.156,i%2?0x7d4329:0x99582c,7);
      }
    }else{
      for(const s of sides){
        const p=(u,h,z)=>[s*u,y+h,z];
        const a=p(.184,.778,.117),b=p(.697,1.19,.022);
        m.face(a,p(.451,.717,.15),b,p(.243,1.329,.139),tint(body,.881));
        m.tri(p(.223,.874,.17),p(.571,1.12,.094),p(.299,1.268,.162),0xd2b3a3);
      }
    }
    carving(m,0,y,0,[
      [.709,.17,.148],[.933,.366,.267,body],[1.245,.329,.244,body],
      [1.384,.158,.121,body],[1.417,.036,.052,tint(body,1.111)]
    ]);
    for(const s of sides){
      const x=s*.156;
      roundel(m,x,y+1.111,.239,.068,plaster,7);
      roundel(m,x,y+1.103,.266,.046,ink,6);
      line(m,[x*.57,y+1.191,.26],[x*1.56,y+1.163,.196],.028,.023,dark);
      if(lion){
        roundel(m,s*.099,y+.909,.289,.104,0xe2b271,8);
        for(let i=-1;i<=1;i++)line(m,[x,y+.895,.299],[x*2.06,y+.91+i*.07,.244],.017,.012,plaster);
      }else{
        m.beam([x,y+.901,.154],[x*1.3,y+.723,.293],.085,pale,5);
        m.tri([x,y+.691,.31],[x*1.594,y+.749,.301],[x*2.067,y+.848,.331],plaster);
      }
    }
    if(lion){
      m.tri([-.132,y+.998,.312],[.132,y+.998,.312],[0,y+.883,.339],ink);
      panel(m,0,.241,.287,y+.787,.069,cinnabar);
    }else{
      const a=[0,y+.98,.199],b=[-.058,y+.543,.331],
        c=[-.327,y+.461,.382],d=[-.506,y+.642,.388];
      m.beam(a,b,.221,body,7);
      m.beam(b,c,.157,body,7);
      m.beam(c,d,.13,body,7);
      for(let j=0;j<3;j++){
        const p=mix(a,b,.3+.18*j);
        panel(m,p[0],p[2]+.128,.142,p[1],.024,0x847665);
      }
      roundel(m,d[0],d[1],.448,.067,0x756659,6);
    }
  });
  carving(m,.118,y,0,[
    [1.01,.497,.34],[1.097,.475,.319,gold],[1.276,.387,.287,robe],
    [1.481,.239,.216,robe],[1.782,.337,.201,robe],[1.882,.147,.179,cinnabar]
  ]);
  for(const s of sides){
    const a=[.118+s*.247,y+1.743,.023],b=[.118+s*.36,y+1.453,.21];
    const h=[.118+s*.064,y+1.617,.332];
    m.beam(a,b,.193,robe,5);
    m.beam(b,h,.176,tint(robe,1.126),5);
    m.beam(h,[h[0],y+1.772,.337],.094,0xeeb382,5);
    line(m,[a[0],a[1]+.053,.206],[.132,y+1.471,.251],.034,.047,gold);
  }
  m.frame(.118,0,0,()=>visage(m,y+2.027,lion?1:0));
}
function effigy(m,y,kind){
  const guardian=kind>1;
  const r=guardian?1.192:1.506;
  m.box(0,-.515,2*r,.053,y,y+3.06,0x604039);
  for(const s of sides){
    panel(m,s*(r-.061),-.473,.094,y+.134,2.829,gilt);
    panel(m,s*(r-.183),-.458,.141,y+.153,2.792,0xc4a783,lattice);
  }
  panel(m,0,-.459,2*r-.472,y+2.722,.229,0xeec597,blossom);
  panel(m,0,-.423,2*r-.556,y+2.719,.039,0xe4b27f,warm,TEX.office);
  m.box(0,.023,2*r-.11,1.029,y,y+.089,0x6c3732);
  if(guardian){
    const tilt=kind===2||kind===5?.198:-.198;
    m.frame(0,.026,tilt,()=>king(m,y+.091,kind));
  }else m.frame(.123,0,0,()=>mount(m,y+.091,kind));
}
function templeGate(m,upper){
  const w=10.21,d=upper?6.86:5.08,z=d/2,y=upper?court:.18;
  const e=y+(upper?4.52:4.19), h=e-y-1.33;
  frame(m,w,d,3,2,y,e,.233,{gable:true});
  roof(m,upper?13.64:13.42,upper?10.27:8.53,e,2.04,'gable');
  board(m,upper?'門王天':'門脫解',z+.64,e-1.46,2.16,.81);
  const r=w*.19,L=w*.5-r;
  for(const s of sides){
    const x=s*(r+L/2);
    for(const v of sides)m.frame(0,0,v>0?0:PI,()=>{
      m.box(x,z-.08,L-.13,.19,y,e-.62,plaster);
      for(const a of [.05,h*.52,h-.16])m.box(x,z+.045,L,.124,y+a,y+a+.13,wood);
      if(m.near){
        panel(m,x,z+.14,L-.23,e-1.19,.21,0xfff7db,blossom);
        if(!upper)panel(m,x,z+.073,L-.26,y+h-.56,.23,0xdac590,grid,TEX.rim);
      }
    });
    m.box(s*w*.49,0,.16,d,y,e,plaster);
    m.box(s*w*.493,0,.21,d,y+h*.51,y+h*.51+.13,wood);
    m.rect(x,0,L+.12,d,e);
    if(!m.near)continue;
    m.box(s*(r+.68),0,1.26,d-.31,y,y+.34,wood);
    m.box(s*(r+1.48),0,.16,d,y,e,0x453028);
    m.box(s*(r+.068),0,.119,d,y+.78,y+.94,wood);
    m.box(s*(r+.662),0,1.572,d,e-.593,e-.474,0x654034);
    m.box(s*(r+.068),0,.144,d,y+.936,y+.974,0xa56a43);
    for(let i=1;i<14;i++)m.box(s*(r+.068),-z+d*i/14,.069,.068,y+.24,y+.79,wood);
    for(let j=0;j<(upper?2:1);j++)m.frame(s*(r+.85),upper?d*(j-.5)*.44:0,s*PI/2,()=>{
      effigy(m,y+.34,upper?(s<0?2:4)+j:s<0?0:1);
    });
    m.frame(s*(r-.06),z-.87,s*PI/2,()=>{
      const uv=s<0?planks:[planks[1],planks[0],planks[3],planks[2]];
      panel(m,0,.04,1.431,y+.06,h-.21,0xcaa78b,uv,TEX.rim);
      const handle=-s*.523,height=y+.06+(h-.21)/2;
      loop(m,handle,height,.099,.14,.041,iron,10);
      roundel(m,handle,height+.111,.133,.059,copper);
      for(const a of [.06+.191*(h-.21)-.049,.06+.817*(h-.21)-.049]){
        panel(m,0,.067,1.43,y+a,.097,iron);
        for(let j=-2;j<=2;j++)roundel(m,j*.312,y+a+.046,.092,.029,gilt,5);
      }
      m.rect(0,0,1.431,.16,y+h);
    });
  }
  if(!m.near)return;
  for(const s of sides)worklight(m,s*1.352,z-.447,e-.929);
  m.box(0,0,4.21,d,e-.34,e-.19,0xd3bd93);
  for(let i=-4;i<=4;i++)m.box(.435*i,0,.152,d,e-.415,e-.288,jade);
  for(const q of [-z+.51,0,z-.51]){
    m.box(0,q,r*2,.32,e-.91,e-.38,wood);
    panel(m,0,q+.18,r*2,e-.89,.43,pale,blossom);
  }
}
function lotus(m,x,z,k){
  const y=.273+.119*abs(sin(k*.908));
  m.beam([x,.191,z],[x,y+.062,z],.047,0x668055);
  for(let j=0;j<9;j++){
    const t=k+j*TAU/9,r=j%2?.112:.159,H=y+.153+.048*cos(2*t);
    const p=[x,y,z],q=[x+r*cos(t),H,z+r*sin(t)];
    const v=[x+r*.623*cos(t),y+.081,z+r*.623*sin(t)];
    for(const s of sides){
      const u=[v[0]+s*.056*sin(t),y+.087,v[2]-s*.056*cos(t)];
      m.tri(p,v,u,0xb95077);
      m.tri(q,v,u,s>0?0xf1acc1:0xffd2cd);
    }
  }
  m.disc(x,z,.067,y+.047,y+.111,gold,6);
}
function lotusPond(m,x,z){
  const c=0x456b63;
  m.ring(x,z,4.86,3.06,-.26,4.78,2.98,.32,grey,16,null);
  m.ring(x,z,4.78,2.98,.32,4.46,2.69,.345,granite,16,null);
  m.ring(x,z,4.34,2.6,.19,4.46,2.69,.345,0x556254,16,null);
  m.ring(x,z,4.34,2.6,-.14,4.34,2.6,.19,c,16,c);
  m.block(seq(16,i=>[x+4.8*cos(i*PI/8),z+3.01*sin(i*PI/8)]),.59);
  for(let j=0;j<16;j++){
    const a=i=>[x+4.78*cos(i*PI/8),.349,z+2.98*sin(i*PI/8)];
    const b=i=>[x+4.46*cos(i*PI/8),.374,z+2.69*sin(i*PI/8)];
    const X=k=>mix(a(j),a(j+1),k),W=k=>mix(b(j),b(j+1),k);
    for(let i=0;i<2;i++){
      const u=i*.5+.012,v=u+.476;
      m.face(X(u),X(v),W(v),W(u),tint(granite,.943+.049*cos(i*3.9+j)));
    }
    const t=2*PI*j/16;
    const h=.223,r=1.243+.728*sin(2.312*j);
    const u=x+r*1.573*cos(t),v=z+r*.825*sin(t);
    m.face([u-.473,h,v],[u-.194,h,v-.041],[u+.221,h,v-.027],[u+.316,h,v+.037],j%2?0x63897a:0x75948a);
  }
  m.foliage(()=>{
    for(let i=0;i<32;i++){
      const t=i*2.39,r=1.139+.695*sin(i*1.4),u=x+r*2.011*cos(t),v=z+r*1.094*sin(t);
      const h=.241+.013*sin(i*4.22),d=.248+.103*abs(cos(i*1.312));
      const point=k=>[u+d*cos(k),h+.034*sin(k+i),v+.811*d*sin(k)];
      const p=[u,h-.029,v];
      const c=i%2?0x6f8741:0x839357;
      for(let j=0;j<7;j++){
        const a=i+.825*j;
        m.tri(p,point(a),point(a+.825),tint(c,.952+.123*cos(i+j*2.776)));
      }
      if(i%4===0)lotus(m,u,v,i);
    }
  });
}
// Large vertical heading on the freestanding explanation slab. The smaller
// text is represented at the scale of the adjacent stone grain.
function inscription(m){
  const title={
    광:['0030','3032','2224','0444','6064','6282'],
    법:['0004','4044','0242','0444','5282','8084','1619','8689','1787','1989'],
    사:['2023','2307','2347','6069','6484'],
    적:['0040','2022','2204','2244','5282','8084','1686','8689'],
    비:['0008','4048','0444','0848','7079'],
    명:['0040','0004','4044','0444','5181','5383','8084'],
    해:['1030','0242','6069','6484','8089'],
    설:['2022','2204','2244','5282','8084','1585','8587','1787','1719','1989']
  };
  const text='광법사사적비명해설';
  const xs=.02;
  for(let i=0;i<text.length;i++){
    const t=text[i],y=2.432-.222*i-(i>=3?.045:0)-(i>=7?.033:0);
    const p=(u,v)=>[.35+u*xs,y-v*.02,.194];
    for(const code of title[t]){
      const [a,b,c,d]=code.split('').map(Number);
      const h=b===d?0:.5,v=b===d?.5:0;
      m.face(p(a-h,b-v),p(c-h,d-v),p(c+h,d+v),p(a+h,b+v),0x3d3932);
    }
    if(t==='명'||t==='광'||t==='해'){
      const h=t==='해'?.116:.154;
      loop(m,t==='해'?.39:.43,y-h,.217,.051,.024,0x3d3932,6);
    }
  }
  for(let i=-5;i<=2;i++)for(let j=0;j<19;j++){
    if(i===-5&&j>11)continue;
    const x=i*.104+.033,h=2.464-j*.097;
    panel(m,x,.181,.024,h,.043+.016*cos(i+2*j),j%3?0xa19b91:0x90897d);
    panel(m,x+.035,.179,.021,h+.013*cos(i+j),.032,0x9b9488);
  }
}
export function kwangbop(m) {
  // OSM service lane enters at the east of the upper courtyard. Leave it
  // open. The lower court rises ten steps to the second gate.
  const axis=-8.37;
  // A shallow sand bed clears the draped service lane by four centimetres.
  floor(m,axis,-18.56,51.31,62.14,court+.04,sand,-.9,false);
  floor(m,axis,7.3,11.21,9.87,court+.028,grey,court-.21);
  flight(m,axis,12.51,3.61,3.29,.09,court,10,.09);
  floor(m,axis,38.23,11.88,6.67,.147);
  m.frame(axis,-36.26,0,()=>daeung(m));
  m.frame(axis,-15.87,0,()=>pagoda(m));
  m.frame(-26.99,-16.51,-PI/2+.029,()=>monksHall(m));
  m.frame(9.91,-15.38,PI/2+.041,()=>monksHall(m));
  m.frame(axis,7.31,0,()=>templeGate(m,true));
  m.frame(axis,38.23,0,()=>templeGate(m,false));
  for(const s of sides){
    for(let j=0;j<4;j++){
      const u=axis+s*(4.85+j*.69),z=15.21+j*2.18;
      cypress(m,u,z,0,5.21+1.061*cos(j+s),j+1);
      if(m.near)shrub(m,u+s*.98,z+.23,.06,1.31,1.68+.32*sin(j),0x53693a);
    }
    for(let j=0;j<5;j++){
      hillsidePine(m,axis+s*(22.94+1.12*sin(j)),-37.32+5.47*sin(j*2),court,8.44+cos(j),j+4);
    }
    for(let j=0;j<4;j++){
      hillsidePine(m,axis+s*(2.81+j*5.64),-46.59+sin(j),court,9.54+1.74*cos(j+s),j);
    }
  }
  if(!m.near){
    m.face([axis-3.98,.09,15.83],[axis+3.98,.09,15.83],[axis+3.98,.09,34.79],[axis-3.98,.09,34.79],sand);
    m.ring(-24.7,24.9,4.71,2.92,.042,4.71,2.92,.262,grey,7,0x557465);
    for(const s of sides){
      const x=axis+8.93*s;
      m.box(x,33.41,12.29,1.952,-.054,1.28,0x546b38);
      m.box(axis+5.61*s,-29.72,5.614,1.841,court,court+1.562,0x526a35);
      m.box(axis+12.62*s,-44.831,2.632,6.93,court,court+1.451,0x566533);
      const a=axis+s*2.639;
      m.face([a,1.99,12.61],[a,1.71,12.61],[a,.04,15.62],[a,.43,15.62],0x628039);
    }
    return;
  }
  m.box(axis,25.31,7.96,18.96,-.53,.09,sand);
  m.tread(axis,25.31,7.96,18.96,.09);
  lotusPond(m,-24.7,24.9);
  for(const s of sides){
    // Clipped hedges flanking the stair, ascending with the treads.
    const x=axis+s*2.63;
    for(let j=0;j<6;j++)shrub(m,x,12.61+.535*j,.15,.81,1.89-j*.294,0x718344);
    for(let j=0;j<5;j++)shrub(m,axis+s*(4.61+2.41*j),33.41,0,1.43,1.37,0x5a773c);
    stone(m,axis+s*7.14,-17.41,.18,18.17,court-.05,court+.154);
    for(const z of [-47.4,-44.83,-42.43])shrub(m,axis+s*12.6,z,court,1.81,1.46,0x566533);
  }
  // The raised court is higher at the entrance. Cover the exposed
  // revetment with a stone facing on either side of the stair.
  for(const s of sides){
    const x=axis+14.65*s;
    stone(m,x,12.586,21.99,.17,-.39,court-.05,0xc1baa8);
    courses(m,x-10.996,x+10.996,12.679,-.139,court-.097,4,1.096,0xdcd3c4,3.117+s);
    stone(m,x,12.59,21.99,.33,court-.08,court+.045);
    for(let j=0;j<3;j++){
      const u=x+s*(j*3.52-1.12);
      shrub(m,u,13.59,0,1.37,1.69+.47*sin(j),0x58743b);
    }
  }
  // A pale inscription slab and stone foot beside the lower approach.
  const x=.44,z=30.64;
  stone(m,x,z,1.72,.81,-.25,.37,grey);
  m.box(x,z,1.21,.32,.37,2.63,granite);
  m.rect(x,z,1.72,.81,2.63);
  m.frame(x,z,0,()=>inscription(m));
}

// Jongro. The present halls are neighbours after Sungin's relocation in
// 1977. Its recorded spans are between posts. The OSM ring of Sungnyong
// includes the approach and gate as well as the four-bay shrine itself.
// Both Jongro shrines have deep, double eaves. At Sungin the short
// projecting arms stand in three modest stages. Paint is concentrated
// at the joint ends, leaving the middle of each beam plainly visible.
function shrineBracket(m,x,z,y,older,main){
  const tiers=older?3:2,span=older?.367:.426;
  for(let a=0;a<tiers;a++){
    const h=y-(older?.884:.816)+a*(older?.221:.294);
    const l=(older?.529:.612)+(older?.243:.384)*a;
    const q=[x,h,z+l],w=(main?1:.729)*(span+a*.078);
    const c=older?0x59402f:0x684134;
    m.beam([x,h,z+.191],q,main?.193:.151,c);
    m.beam([x-w,h+.066,z+l-.06],[x+w,h+.066,z+l-.06],main?.151:.13,
      a%2?0x4d5143:0x5a3429);
    if(!main&&a+1!==tiers)continue;
    const P=[x,h+.118,z+l+.132],u=z+l+.227;
    m.beam(q,P,main?.151:.118,older?0x455143:0x6e4333);
    panel(m,x,u,.187,h+.049,.16,0xd0af79,corbel);
    panel(m,x,u+.021,.103,h+.114,.046,gilt);
    if(!main)continue;
    for(const s of sides){
      const p=[x+s*w,h+.068,z+l+.022],q=up([x+s*(w+.079),h,z+l+.032],.198);
      line(m,p,q,.072,.044,older?0x83613e:0x9e683c);
    }
  }
}
function shrineFrame(m,w,d,n,y,e,older){
  const r=older?.24:.231;
  if(!m.near){
    frame(m,w,d,n,3,y,e,r,{quiet:true,tilt:older});
    return;
  }
  for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
    const side=j%2,z=(side?w:d)/2,span=side?d:w;
    const points=bays(span,side?3:n);
    const lift=x=>older?.12*(abs(x)/(span/2))**2:0;
    const c=older?0x69412e:0x8b402b,cap=older?0x69523e:0x563c2d;
    for(const x of points.slice(1)){
      post(m,x,z,y,e-.524+lift(x),r,c,older&&x===span*.5);
      if(older)continue;
      for(let k=0;k<3;k++){
        const a=.36+k*.482,h=y+.37+k*.181;
        line(m,[x+.24*cos(a),h,z+.234*sin(a)],[x+.211*cos(a),h+1.537,z+.235*sin(a)],
          .014,.016,tint(c,k===1?.871:1.109));
      }
    }
    for(let i=0;i<points.length;i++){
      const x=points[i];
      shrineBracket(m,x,z,e+lift(x),older,true);
      if(i+1===points.length)break;
      const X=points[i+1],pitch=X-x,mid=x+pitch*.5;
      const H=u=>e+lift(u)-1.155;
      const A=(u,t,q)=>[u,H(u)+t,z+q];
      const plank=(t,h,q,c)=>{
        const a=A(x,t,q),b=A(X,t,q),u=A(x,t,-.169),v=A(X,t,-.169);
        m.face(a,b,up(b,h),up(a,h),c);
        m.face(a,b,v,u,tint(c,.74));
      };
      plank(0,.209,.242,cap);
      plank(.202,.649,.121,older?0xafa390:0xa39876);
      plank(.842,.317,.334,0x4c312a);
      m.beam(A(x,.218,.217),A(X,.218,.217),.064,older?0x4c5539:0x4a5446);
      m.beam(A(x,.781,1.117),A(X,.781,1.117),.176,0x49352d);
      for(const s of sides){
        const u=mid+s*(pitch/2-.39);
        const c=older?0xb6a379:0xe8c49e;
        panel(m,u,z+.285,.724,H(u)+.018,.175,c,blossom);
        panel(m,u,z+.361,.473,H(u)+.842,.237,c,corbel);
      }
      const count=older&&pitch<4.49?1:2;
      for(let k=0;k<count;k++){
        const q=x+pitch*(k+1)/(count+1);
        shrineBracket(m,q,z,e+lift(q),older,false);
      }
      if(!side){
        // The small under-eave lights are for night navigation.
        panel(m,mid,z+.304,.294,H(mid)-.028,.049,0xcca57e,warm,TEX.office);
      }
      if(older)continue;
      const pitch2=pitch*.5;
      for(const s of sides){
        const u=mid+s*pitch2*.538;
        panel(m,u,z+.301,pitch*.404,H(u)+.044,.121,0xbaa886,blossom);
      }
    }
  });
}
function plinth(m,w,d,y,steps,older){
  const z=d*.5;
  const base=older?0xa29c8e:0x807968,face=older?0xc7bfaf:0xa49a8b;
  floor(m,0,0,w,d,y-.032,base);
  stone(m,0,z+.044,w+.05,.23,y-.18,y-.023,0xb2ad9d);
  flight(m,0,z,steps,1.95,.043,y,6,.135);
  if(!m.near)return;
  for(const s of sides){
    const a=.5*steps+.096,b=w/2;
    courses(m,s>0?a:-b,s>0?b:-a,z,.027,y-.182,older?3:4,older?1.362:.467,face,3+s,!older);
    courses(m,s>0?a:-b,s>0?b:-a,z+.164,y-.182,y-.013,1,older?2.49:1.713,0xd3c7b6,s);
    m.frame(0,0,s*PI/2,()=>{
      courses(m,-z,z,w/2,.057,y-.178,3,older?1.634:.627,face,1.723+s,!older);
      courses(m,-z,z,w/2,y-.175,y-.02,1,2.073,0xc9bda8,s);
    });
  }
  for(let j=0;j<6;j++){
    const h=y-(y-.043)*j/6;
    const t=z+1.95*(j+1)/6;
    panel(m,0,t+.026,steps-.017,h-.034,.031,0xc5bcad);
    for(const s of sides){
      const x=steps*s*(.149+.04*cos(j));
      panel(m,x,t+.029,.027,h-.151,.118,0xb6ada0);
    }
  }
}
function shrineLeaves(m,x,z,span,y,older){
  if(!m.near){
    row(m,x,z+.029,span,y+.17,2.31,4,'grid');
    return;
  }
  const step=span/4;
  const brass=older?0x86704d:0xba924d,walnut=older?0x493c2c:0x4c2f20;
  for(let i=0;i<4;i++){
    const u=x+step*(i-1.5);
    panel(m,u,z+.029,step,y+.21,2.264,older?0x9d947d:0xb1946f,grid,TEX.rim);
    for(const k of [-1,0,1]){
      const X=u+k*(step-.159)*.25;
      panel(m,X,z+.068,k?.034:.047,y+.765,1.631,k?walnut:tint(brass,.698));
    }
    for(const h of [.738,1.273,2.401])panel(m,u,z+.083,step-.04,y+h,.051,walnut);
    m.box(u+step/2,z+.119,.068,.137,y+.156,y+2.497,brass);
    panel(m,u,z+.102,step-.05,y+.198,.544,0x34231f);
    const width=(step-.128)/(older?2:1);
    for(const a of older?[-.5,.5]:[0]){
      const X=u+a*width;
      panel(m,X,z+.145,width-.036,y+.246,.418,brass);
      panel(m,X,z+.18,width-.112,y+.291,.326,walnut);
      if(older){
        panel(m,X,z+.207,.053,y+.361,.196,0x937447);
      }else{
        roundel(m,X,y+.457,z+.207,.118,0x906536,8);
        roundel(m,X,y+.457,z+.231,.079,0xc59c59,6);
        roundel(m,X,y+.457,z+.253,.041,0xf0ce7d,5);
      }
    }
    if(i===1||i===2){
      const X=u+(i===1?1:-1)*(step/2-.139);
      roundel(m,X,y+1.217,z+.111,.095,0x6c4c27);
      loop(m,X,y+1.141,z+.161,.081,.029,brass,7);
      roundel(m,X,y+1.207,z+.181,.047,0xe4c077,6);
    }
    if(i===1||i===2){
      const t=step-.178;
      for(let j=-1;j<=1;j++)panel(m,u+j*t/3,z+.062,t/3-.051,y+2.257,.129,0x917654,warm,TEX.office);
    }
  }
  for(const s of sides){
    m.box(x+s*span/2,z+.094,.103,.13,y+.11,y+2.56,walnut);
    m.box(x+s*(span/2+.075),z+.032,.057,.079,y+.132,y+2.487,0xddd1b4);
  }
}
function shrineWalls(m,w,d,n,y,e,older){
  const z=d/2;
  const poles=bays(w,n),columns=bays(d,3);
  const c=older?0x493629:0x5e3426;
  m.box(0,0,w-.18,d-.23,y,e,plaster);
  m.rect(0,0,w,d,e);
  for(const s of sides)m.frame(0,0,s===1?0:PI,()=>{
    m.box(0,z-.045,w,.26,y,y+.16,c);
    m.box(0,z-.04,w,.26,y+2.48,y+2.605,c);
    m.box(w/2-.03,0,.22,d,y,y+.16,c);
    m.box(w/2-.015,0,.27,d,y+.93,y+1.053,c);
    m.box(w/2-.015,0,.27,d,y+2.48,y+2.62,c);
    if(m.near)m.frame(0,0,-PI/2,()=>{
      const v=w/2;
      for(let i=0;i<3;i++){
        const pitch=columns[i+1]-columns[i],mid=(columns[i+1]+columns[i])/2;
        panel(m,mid,v-.066,pitch-.25,y+.189,.716,0xe2dccc);
        if(i===1){
          const length=pitch*.723;
          panel(m,mid,v+.041,length,y+1.234,1.044,0x302828);
          for(let j=-5;j<=5;j++)panel(m,mid+length*j/11,v+.069,.067,y+1.239,1.043,0x704733);
          for(const h of [1.143,2.226])m.box(mid,v+.069,length+.109,.13,y+h,y+h+.112,c);
        }else{
          panel(m,mid,v-.061,pitch-.201,y+1.097,1.317,0xf2e9dc);
        }
      }
    });
    if(s<0){
      m.box(0,z+.004,w,.185,y+.931,y+1.061,c);
      if(m.near)for(let i=0;i<n;i++){
        const pitch=poles[i+1]-poles[i],x=poles[i]+pitch*.5;
        panel(m,x,z-.057,pitch-.248,y+.182,.736,0xe2dccc);
        panel(m,x,z-.062,pitch-.279,y+1.093,1.316,0xf1e8db);
        panel(m,x,z+.069,pitch-.273,y+2.161,.073,c);
      }
      return;
    }
    for(let i=0;i<n;i++){
      const x=(poles[i]+poles[i+1])*.5,width=poles[i+1]-poles[i];
      const span=width-(older?(i===1?.928:1.427):.608);
      shrineLeaves(m,x,z,span,y,older);
      if(!m.near)continue;
      m.box(x,z+.112,span+.151,.218,y+2.475,y+2.582,c);
      panel(m,x,z+.113,width-.327,y+2.607,e-y-3.762,older?0xe6d9c3:0xf6ede1);
      panel(m,x,z+.218,width-.167,y+.108,.076,0x372420);
    }
    if(m.near)for(const s of sides){
      const x=.736*s;
      m.beam([x,e-.81,z+.321],[x,e-.844,z+.937],.109,0x483222);
      m.beam([x,e-.524,z+1.146],[x,e-.978,z+.825],.073,0x68472b);
    }
    board(m,older?'殿仁崇':'殿靈崇',z+.893,e-1.497,older?2.134:2.319,.722,older);
  });
}
function shrine(m,older){
  const w=older?12.97:13.66,d=older?8.72:8.36,n=older?3:4;
  const y=older?1.02:.91,e=y+(older?4.16:4.35);
  plinth(m,w+2.54,d+2.61,y,older?3.35:4.16,older);
  shrineFrame(m,w,d,n,y,e,older);
  roof(m,w+4.42,d+4.47,e,older?2.39:2.53,older?'sungin':'sungnyong');
  shrineWalls(m,w,d,n,y,e,older);
  if(!m.near||!older)return;
  // Twelve corner rafters fan out below each hip.
  for(const u of sides)for(const v of sides){
    const p=[u*w/2,e-.061,v*d/2];
    for(let i=0;i<12;i++){
      const a=i/11*PI*.5;
      const q=[u*(w/2+2.06*cos(a)),e+.096+.275*sin(2*a),v*(d/2+2.03*sin(a))];
      m.beam(p,q,.091,i%2?dark:wood);
    }
  }
}
function enclosure(m,x,z,u,v){
  const d=hypot(u-x,v-z);
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>{
    const front=z>14&&v>14,west=x===-30.04&&v>3;
    stone(m,0,0,d,.47,-.73,1.05,front||west?0x887c68:grey);
    m.box(0,0,d,.55,1.05,1.26,front||west?0x9a8e78:granite);
    m.rect(0,0,d,.59,1.46);
    const n=m.near?Math.ceil(d/2.28):1;
    for(let i=0;i<n;i++){
      const a=(i/n-.5)*d,b=a+d/n;
      for(const s of sides)m.face([a,1.25,s*.44],[b,1.25,s*.44],[b,1.47,0],[a,1.47,0],tile,TEX.tile);
    }
    m.box(0,0,d,.17,1.42,1.56,slate);
    if(!m.near)return;
    const ends=patch(131,41,124,31);
    for(const s of sides)m.frame(0,0,s>0?0:PI,()=>{
      const a=-d*.5,b=d*.5;
      for(let i=0;i<n;i++)panel(m,a+d*(i+.5)/n,.443,d/n,1.094,.171,0xb0a58f,ends,TEX.rim);
      if(front||west){
        courses(m,a,b,.241,.026,1.082,4,west?.683:.517,0xaa9e8c,x+s+v,true);
        if(s>0)for(let j=0;j<n*4;j++){
          const q=a+(j+.5)*d/(n*4);
          roundel(m,q,1.211,.477,.091,0x4e4941,6);
          roundel(m,q,1.211,.509,.043,0x998a74,5);
        }
      }
    });
    if(west)creeper(m,.432,.452,8.34,1.328,5.321);
  });
}
function gateDoor(m,x,z,w,y,h,s){
  const uv=s<0?[planks[1],planks[0],planks[3],planks[2]]:planks;
  panel(m,x,z,w,y,h,0xd6c2a4,uv,TEX.rim);
  if(!m.near)return;
  for(let i=0;i<5;i++){
    const u=x+(i-2)*w/5;
    panel(m,u,z+.025,.032,y+.011,h-.021,i%2?0x65402e:0x774832);
    panel(m,u+.067,z+.027,.025,y+.258+.151*cos(2.19*i),.681+.384*cos(3.03*i),0x603d2c);
  }
  for(const a of [.181,.816]){
    const H=y+a*h;
    panel(m,x,z+.046,w,H-.063,.126,0x403129);
    for(let i=0;i<4;i++)roundel(m,x+(i-1.5)*w/4,H,z+.079,.037,0xb38543,6);
  }
  const u=x+s*w*.362;
  roundel(m,u,y+.5*h,z+.057,.141,0x432e24,9);
  loop(m,u,y+.5*h,z+.109,.118,.034,0x986c3d,9);
  roundel(m,u,y+.5*h+.103,z+.137,.063,gilt,7);
}
function entryGate(m){
  const w=8.24,d=2.64,y=.32,e=3.93;
  floor(m,0,0,9.36,3.87,y-.027);
  frame(m,w,d,3,1,y,e,.18,{quiet:true,gable:true});
  roof(m,11.1,5.44,e,1.24,'gable');
  for(const s of sides)m.frame(0,0,s===1?0:PI,()=>{
    flight(m,0,1.935,3.08,.82,.055,y,2,.11);
    for(const a of sides){
      const x=a*2.84;
      for(const k of sides)gateDoor(m,x+k*.623,.202,1.228,y+.04,2.411,-k);
      if(!m.near)continue;
      m.box(x,.236,.086,.122,y+.05,y+2.396,0x472c20);
      m.box(x,.253,2.399,.121,y+.082,y+.196,0x462e23);
      courses(m,a>0?1.63:-4.69,a>0?4.69:-1.63,1.945,.024,.282,1,.701,0xb6ab96,x);
    }
    m.box(w/2,0,.19,d,y,e-.67,wood);
    m.box(2.84,0,2.43,.29,y,e-.19,wood);
    m.rect(w/2,0,.21,d,e);
    m.rect(2.84,0,2.56,.43,e);
    m.frame(1.47,-.56,PI/2,()=>{
      gateDoor(m,0,.042,1.303,y+.045,2.37,-1);
      m.rect(0,0,1.31,.14,e);
    });
    if(!m.near)return;
    m.box(0,d/2+.276,w+.213,.114,y+2.268,y+2.393,0x432a22);
    for(let i=-3;i<=3;i++){
      const x=1.032*i;
      m.beam([x,e+.83,0],[x,e-.297,2.297],.107,0x754733);
      roundel(m,x,e-.134,2.697,.107,0x9d8568,7);
    }
    const z=d/2+.464;
    for(const t of sides){
      panel(m,t*.942,z,e*.083,y+2.324,.041,0xe2b580,warm,TEX.office);
      m.beam([t*1.507,y+2.008,d/2],[t*1.098,y+2.301,d/2],.092,0x583827);
    }
    m.frame(w/2,0,-PI/2,()=>{
      panel(m,0,.114,d-.173,y+.148,2.116,0xe0d8c6);
      panel(m,0,.137,d-.173,y+1.001,.104,0x583528);
    });
  });
}
export function sungnyong(m){
  m.frame(0,-10.91,0,()=>shrine(m,false));
  m.frame(-20.48,-18.11,.005,()=>shrine(m,true));
  m.frame(0,15.12,0,()=>entryGate(m));
  // The outer stonework follows the taper towards the street. The return
  // is left open between the two raised forecourts.
  for(const [a,b,c,d] of [
    [4.13,15.13,10.28,15.13],[10.28,15.13,10.28,-25.82],
    [10.28,-25.82,-30.04,-25.82],[-30.04,-25.82,-30.04,-.44],
    [-30.04,-.44,-11.02,4.42],[-11.02,4.42,-9.85,15.13],[-9.85,15.13,-4.13,15.13]
  ])enclosure(m,a,b,c,d);
  const trees=[
    [-27.26,-4.36,7.89],[-10.74,-6.7,9.11],[7.82,11.87,8.56],[-7.91,8.91,6.49],
    [-5.74,-21.43,9.11],[4.32,-20.94,8.26],[-24.42,-1.29,6.2]
  ];
  for(const [i,[x,z,h]] of trees.entries()){
    if(i%3===1||i===6)yardTree(m,x,z,0,h,i+.324);
    else hillsidePine(m,x,z,0,h,i+.783);
  }
  if(!m.near){
    m.face([-8.51,.06,-3.46],[8.16,.06,-3.46],[8.16,.06,11.82],[-8.51,.06,11.82],0xbbac90);
    for(const s of sides)m.box(s*6.93,5.52,1.796,11.55,.014,1.11,0x435e36);
    return;
  }
  m.box(-.17,4.18,16.67,15.28,-.52,.06,0xbbac90);
  m.tread(-.17,4.18,16.67,15.28,.06);
  floor(m,0,5.64,2.29,13.14,.081,0xb6afa1);
  floor(m,-20.46,-6.44,1.94,8.17,.042,grey);
  for(let i=0;i<5;i++)for(const s of sides){
    const x=s*(6.93+.33*cos(i)),z=.56+2.43*i;
    topiary(m,x,z,.04,1.283,1.319+.331*sin(i+s),0x435e36,.278+i+s);
    if(i!==4)cloud(m,[x+s*.423,.417,z+1.16],.911,0x5b743f,i*3.06,.843);
  }
}
