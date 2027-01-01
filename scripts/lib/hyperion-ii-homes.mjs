// The four apartment towers face obliquely across the block. Their rear
// wings turn out on either side of the lift core. Keep the recesses in the
// parcel, including the slightly longer stair return on 202 and 204.
import {white,stone,trim,ink,steel,green,sage,glass,alloy} from './hyperion-ii-glass.mjs';
import {roofFinish} from './hyperion-ii-finishes.mjs';

const {cos,sin,max,round,PI}=Math;
function apartments(k,site,w,i,y,h,plan){
  const {length:l,rib,surface,cap,post}=w;
  const middle=i===38||site.number===203&&i===31||site.number===201&&i===9;
  if(l<1.76){
    surface(0,l,y,h,0,l<.81?steel:stone);
    return;
  }
  const rows=site.floors-2;
  const count=max(1,round(l/3.35)),pitch=l/count;
  const skip=(i+site.number*3)%(9-count),step=(h-y)/rows;
  // The adjoining 12 m building shares vertex 15 on 204. Only the
  // finish below the third course returns behind that corner. The lot,
  // collision, main elevations above it and the skyline remain fixed.
  const left=site.number===204&&i===15?5:0;
  const right=site.number===204&&i===14?l-2.22:l;
  const joined=left>0||right<l;
  const clear=y+3*step;
  // The end walls have small windows in pale masonry. On the broad
  // elevations stone courses frame the first six occupied rows.
  const end=site.number===201?[1,2,6,7]:site.number===203?
    [0,2,5,20,25,27,28,34,35]:[0,2,5,27,32,34,35,41];
  if(end.includes(i)){
    for(let j=0;j<count;j++){
      const bay=8+(site.number+i+3*j)%4;
      surface(j*pitch,(j+1)*pitch,y,h,0,k.uv('flats',bay/13,(bay+1)/13,rows/38,0));
    }
  }else{
    const base=y+step*6,first=i%2?0:6-count;
    const course=(lo,hi)=>k.uv('courses',first/6,(first+count)/6,lo,hi);
    if(joined){
      const [x,z]=plan[15],inside=[x-.062,z-.018];
      const low=left?k.strip(inside,plan[16]):k.strip(plan[14],inside);
      low.surface(0,low.length,y,clear,0,course(.75,.375));
      const p=left?plan[16]:plan[14];
      k.cover([p,plan[15],inside],clear,trim,true);
      surface(0,l,clear,base,0,course(.375,0));
    }else surface(0,l,y,base,0,course(.75,0));
    surface(0,l,base,h,0,k.uv('flats',skip/13,(skip+count)/13,(rows-6)/38,0));
  }
  const wall=middle?stone:white;
  if(middle){
    const x=l/2;
    const a=x-1.17,b=x+1.17;
    surface(a,b,y,h,.066,k.uv('flats',12/13,1,rows/38,0));
    const mid=Math.round(rows*.43),v=y+step*mid;
    surface(a,b,v,v+2*step,.124,k.uv('flats',11/13,12/13,2/38,0));
    for(const sign of [-1,1]){
      const jamb=x+sign*1.28;
      post(jamb-.14,jamb+.14,y,h,-.06,.25,wall,trim);
      surface(jamb-.018,jamb+.018,y+.44,h-.37,.264,ink);
    }
  }
  const width=l<4?.21:l<8?.285:.42;
  if(left)rib(0,width,clear,h,-.09,.195,wall,white,trim);
  else if(l>4)post(0,width,y,h,-.09,.195,wall,trim);
  else rib(0,width,y,h,-.09,.195,wall,white,trim);
  for(let j=1;j<count;j++){
    const a=pitch*j;
    if(middle)continue;
    if(j===1||j===count-1){
      if(a<left)rib(a-.116,a+.116,clear,h,-.06,.196,stone,stone,steel);
      else post(a-.116,a+.116,y,h,-.06,.196,stone,steel);
    }else surface(a-.08,a+.08,y,h,.03,steel);
  }
  if(l>4){
    const p=l-width;
    surface(p,l,right<l?clear:y,h,.026,wall);
    rib(0,l,h-.59,h,-.09,.318,white,white,trim);
    k.fine(()=>{
      // The lower courses and paired top floors have projecting sills.
      for(const j of [2,rows-2]){
        const level=y+j*step;
        const a=j===2?left+.03:.03,b=j===2?right-.03:l-.03;
        cap(a,b,level+.13,0,.332,white);
        surface(a,b,level-.09,level+.13,.332,j===2?steel:stone);
        cap(a,b,level-.09,.332,0,steel);
      }
    });
  }
}

function crown(k,site,plan,y){
  const {h,number}=site;
  const small=number===201;
  const angle=small?.48:PI/6,c=cos(angle),s=sin(angle);
  // South edge in the coordinates of the broad front wall.
  const [x,z,r]=small?[9.73,23.16,10.18]:number===203?[-.32,22.68,12.16]:
    number===202?[-.74,20.53,12.95]:[-.44,20.96,12.95];
  const at=(u,v)=>[(x+u)*c+(z+v)*s,(z+v)*c-(x+u)*s];
  const box=(a,b,p,q)=>k.rect(a,b,p,q).map(([a,b])=>at(a,b));
  function slab(pts,low,top,tint,finish,under,served=false){
    if(finish===green){
      for(const w of k.sides(pts))w.surface(0,w.length,low,top,0,tint);
      roofFinish(k,pts,top,'green');
    }else k.prism(pts,low,top,tint,finish,under);
    k.volume(pts,low,top,served);
  }
  // Green end caps on the splayed wings and a lower equipment terrace.
  const wings=small?[[0,1,2,3],[6,7,8,9]]:number===203?
    [[0,1,2,3,4,5,8,32,34],[20,21,23,25,26,28,31]]:
    [[0,1,2,3,5,8,39,41],[27,28,30,32,33,35,36,38]];
  for(const path of wings){
    const wing=path.map(i=>plan[i]);
    slab(wing,y,y+1.73,white,green);
    for(const w of k.sides(wing)){
      w.cap(0,w.length,y+1.753,-.31,0,white);
      w.surface(0,w.length,y+1.49,y+1.753,.022,stone);
    }
  }
  const landing=at(0,-15.68),core=box(-4.71,4.71,-20.68,-10.68);
  slab(core,y,h,stone,green,undefined,true);
  k.stop(landing);
  for(const w of k.sides(core)){
    w.surface(.52,w.length-.52,y+.8,y+3.04,.035,k.uv('vent'));
    w.surface(.52,w.length-.52,y+3.04,y+3.19,.046,steel);
    w.rib(-.04,w.length+.04,h-.33,h,-.07,.19,white);
  }
  // The white pergola is open beneath every beam, including the two
  // side runs. A player on the roof can pass under it or land on a beam.
  function beam(a,b,p,q,low,top){
    slab(box(a,b,p,q),low,top,stone,white,trim);
  }
  for(const u of [-r+.36,-r/3,r/3,r-.36]){
    beam(u-.23,u+.23,-1.5,-.92,y,h-1.63);
    if(Math.abs(u)>5)beam(u-.23,u+.23,-15.02,-14.49,y,h-1.63);
  }
  const rear=small?9.82:10.17;
  for(let i=0;i<=8;i++){
    const u=(r-.36)*(i/4-1);
    const back=Math.abs(u)<4.88?-10.48:Math.abs(u)>rear+.01?-15.1:-24.13;
    beam(u-.174,u+.174,back,-.27,h-1.94,h-1.37);
  }
  for(const v of [-.71,-4.07,-7.26,-10.46])
    beam(-r,r,v-.25,v+.25,h-2.36,h-1.93);
  for(const i of [-1,1]){
    const u=i*(r+4.85)/2;
    for(const v of [-12.53,-14.76,-16.99,-19.22]){
      const outer=v< -15?rear+.28:r;
      beam(i>0?4.83:-outer,i>0?outer:-4.83,v-.27,v+.27,h-2.34,h-1.93);
    }
    const post=i*(rear-.53);
    beam(post-.25,post+.25,-23.84,-23.26,y,h-2.24);
    const a=u-1.46,b=u+1.46;
    slab(box(a,b,-14.06,-11.13),y,y+1.52,steel,alloy);
    const top=box(a+.16,b-.16,-13.9,-11.29).reverse();
    k.face(top.map(([x,z])=>[x,y+1.542,z]),k.uv('vent'));
    k.fine(()=>{
      for(const w of k.sides(box(a,b,-14.06,-11.13)))
        w.surface(.13,w.length-.13,y+.21,y+1.37,.025,k.uv('vent'));
    });
  }
  for(const v of [-21.41,-23.56])beam(-rear-.28,rear+.28,v-.24,v+.24,h-2.34,h-1.93);
  // From the far skyline the two returns and the angled body keep the
  // same bearing. The horizontal screen is represented by its top rail.
  k.proxy(at(0,-12.1),2*r,24.2,-7,y,angle,glass);
  k.proxy(at(0,-15.6),9.51,10.28,y,h,angle,stone,0);
  k.proxy(at(0,-5.45),2*r,10.7,h-2.38,h-1.33,angle,white,0);
  for(const path of wings){
    const [a,b]=path.map(i=>plan[i]).reduce(([a,b],[u,v])=>[a+u/path.length,b+v/path.length],[0,0]);
    const turn=a<0?0:PI/3;
    k.proxy([a,b],12.02,9.46,-7,y+1.73,turn,sage);
  }
}

export function homes(k,site,plan,top){
  const roof=site.h-7.08;
  k.volume(plan,top,roof);
  roofFinish(k,plan,roof,'green');
  for(const [i,w] of k.sides(plan).entries())apartments(k,site,w,i,top,roof,plan);
  crown(k,site,plan,roof);
}
