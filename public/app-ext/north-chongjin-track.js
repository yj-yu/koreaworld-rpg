// Sand circuit at Chongjin Youth Park. The bank, the crossings and the
// bends come from different dates. See NORTH_PHOTOS.md for the estimates.
import { workshop, footprint } from './north-display-kit.js';
import { circuit } from './north-chongjin-lakebed.js';

const {sin,cos,PI,atan2,hypot,abs,ceil,min,max,round,floor}=Math;
const ox=249000,oz=-468000,pale=0xf5f1db,white=0xffffff;
const pine=0x487065,blue=0x456674,iron=0x333e41,clay=0x994d37;
const sand=[4,4,312,120],sward=[344,4,163,51],tussocks=[344,66,163,57];
function scatter(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
}

// The rake marks run the long way round the track. Two faint worn
// lanes, loose chips, and darker crescents of earth under each hoof.
function dirt(T){
  const pixels=new Uint8Array(512*128*4),rng=scatter(19102022);
  function dot(x,y,color){
    const i=((127-round(y))*512+round(x))*4;
    pixels[i]=color>>16;pixels[i+1]=color>>8;pixels[i+2]=color;pixels[i+3]=255;
  }
  for(let i=0;i<321;i++){
    const rake=round(3*cos(.894*i)+1.5*sin(2.97*i));
    const shoulder=max(0,.113*i-32,4-i*.123);
    for(let j=0;j<128;j++){
      const f=abs(i-160+1.8*sin(j*PI/64)),t=cos(f*PI/56);
      const light=floor(rng()*27)+rake-round(2.5*shoulder+3*t+5*cos(i*.022));
      dot(i,j,0xb69064+light*0x10101);
    }
  }
  for(let i=0;i<420;i++){
    const x=6+floor(291*rng()),z=6+floor(118*rng());
    const ink=[0xd7bd8c,0xa78861,0xe3ca9d,0xc29f6c,0xb99156][i%5];
    for(let k=0;k<1.84*rng()+1;k++)dot(x,z+k,ink);
    if(i%3===1)dot(x+1,z,0xad805a);
  }
  for(const offset of [61,122,246]){
    for(let i=0;i<4;i++){
      const x=offset+(i%2?6:-6)+rng()*4,z=13+i*29+rng()*11;
      const shade=offset>190?0x998059:0xa6825a;
      for(let k=0;k<16;k++){
        const t=-2.2+k*.291,u=x+2.67*sin(t),v=z+2.16*cos(t);
        dot(u,v,shade);
        if(k<7)dot(u-.911,v+1,0xe5c598);
      }
    }
  }
  for(let i=332;i<512;i++)for(let j=0;j<59;j++){
    const k=floor(rng()*42)+round(5*cos(i*.15));
    dot(i,j,0x727035+k*0x10101);
  }
  const palette=[0x525c32,0x757f3b,0x8a9849,0xa3a158,0xcabe65];
  for(let i=0;i<176;i++){
    const a=352+rng()*145,b=127-(.8+.4*rng())*(14+37*rng());
    const f=14*rng()-7,c=palette[i%5];
    for(let j=0;j<127-b;j++){
      const x=a+f*(j/(127-b))**2;
      dot(x,127-j,c);
      if(j+7<127-b)dot(x+1,127-j,c);
    }
  }
  for(let i=325;i<334;i++)for(let j=58;j<67;j++)dot(i,j,white);
  const map=new T.DataTexture(pixels,512,128);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

// Resample at equal distances. The two adjacent chords give a shared
// cross section at each post, including where the last panel meets the first.
export function stations(site){
  const points=circuit(site),u=[0];
  for(let i=0;i<points.length;i+=2){
    const j=(i+2)%points.length;
    u.push(u.at(-1)+hypot(points[i]-points[j],points[i+1]-points[j+1]));
  }
  const length=u.at(-1),count=ceil(length/4.14),list=[];
  let i=1;
  for(let k=0;k<count;k++){
    const m=length*k/count;
    while(i+1<u.length&&u[i]<m)i++;
    const t=(m-u[i-1])/(u[i]-u[i-1]),a=i*2-2,b=i*2%points.length;
    list.push({m,x:points[a]*(1-t)+points[b]*t,z:points[a+1]*(1-t)+points[b+1]*t});
  }
  for(let j=0;j<count;j++){
    const p=list[(j+count-1)%count],q=list[(j+1)%count],d=hypot(q.x-p.x,q.z-p.z);
    list[j].c=(q.x-p.x)/d;
    list[j].s=(q.z-p.z)/d;
  }
  return list;
}

function offset({x,z,c,s},v){
  return [x-s*v,z+c*v];
}

// Keep the UVs at each cut. On the inside of the bend the level can
// change by 25 cm within a single quad near the edge of the water.
function clip(points,axis,ref,sign){
  const out=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    const h=sign*(axis(a)-ref),k=sign*(axis(b)-ref);
    if(h>=-.0001)out.push(a);
    if((h>.0001&&k<-.0001)||(h<-.0001&&k>.0001)){
      const t=h/(h-k);
      out.push(a.map((v,j)=>v+t*(b[j]-v)));
    }
  }
  return out;
}

const cuts=[p=>p[0],p=>p[2],p=>p[0]+p[2]],reverse=p=>p[0]-p[2];
const road=p=>p[2]-292.17+.038*(p[0]-276);
function grade(kit,points,col,axis=0){
  if(points.length<3)return;
  if(axis<cuts.length){
    let read=cuts[axis];
    if(axis===2){
      // At the shore the game may turn the diagonal. At the centre
      // of a cell only the two ends of that diagonal contribute.
      const u=10*floor((min(...points.map(cuts[0]))+.0001)/10);
      const v=10*floor((min(...points.map(cuts[1]))+.0001)/10);
      const h=kit.level(u+10,v)+kit.level(u,v+10);
      if(abs(2*kit.level(u+5,v+5)-h)>.001)read=reverse;
    }
    const vals=points.map(read),line=10*ceil((min(...vals)+.0001)/10);
    if(line+.0001>=max(...vals))return grade(kit,points,col,axis+1);
    grade(kit,clip(points,read,line,-1),col,axis+1);
    grade(kit,clip(points,read,line,1),col,axis);
    return;
  }
  const verts=points.map(([x,h,z])=>[x,kit.level(x,z)+h,z]);
  for(let i=1;i+1<verts.length;i+=2){
    let j=kit.count;
    kit.face(verts[0],verts[i],verts[i+1],verts[i+2],col);
    for(const k of [0,i,i+1,i+2]){
      if(k===points.length)break;
      const [,,,u,v]=points[k];
      kit.paint.push(j++,u,v);
    }
  }
}

// Skip the cuts on flat land. Check all vertices of the intersected
// terrain cells, including those just outside the sand.
function flat(kit,quad){
  const xs=quad.map(p=>p[0]),zs=quad.map(p=>p[2]);
  const a=10*floor(min(...xs)/10),b=10*ceil(max(...xs)/10);
  const c=10*floor(min(...zs)/10),d=10*ceil(max(...zs)/10);
  const level=kit.level(a,c);
  for(let x=a;x<=b;x+=10)
    for(let z=c;z<=d;z+=10)
      if(kit.level(x,z)!==level)return false;
  for(const p of quad)p[1]+=level;
  return true;
}

function band(kit,p,q,a,b,ya,yb,col,art){
  const [x,y,w,h]=art||[329,62,0,0];
  const at=(pt,v,k,u,t)=>{
    const [x,z]=offset(pt,v);
    return [x,k,z,u,t];
  };
  const quad=[at(p,a,ya,x,y+h),at(p,b,yb,x+w,y+h),at(q,b,yb,x+w,y),at(q,a,ya,x,y)];
  if(p.m<1110||p.m>1195){
    if(flat(kit,quad))kit.face(...quad,col,art);
    else grade(kit,quad,col);
  }
  else {
    // Leave the oblique entrance off the market road to its own tile.
    grade(kit,clip(quad,road,-2.08,-1),col);
    grade(kit,clip(quad,road,2.08,1),col);
  }
}


// Pale tubing faces the bank. Leave the approaches from town, beach
// and islands open. No ticket office or operating hours are assumed.
function railAt(m){
  return m>71&&m<135||m>177&&m<259||m>314&&m<382||m>412&&m<525
    ||m>555&&m<586||m>629&&m<752||m>799&&m<897||m>919&&m<981
    ||m>1025&&m<1087||m>1212&&m<1253;
}
function guard(kit,p,q,start,finish){
  const [x,z]=offset(p,4.428),[u,v]=offset(q,4.428);
  const l=hypot(u-x,v-z),a=atan2(v-z,u-x)*180/PI;
  const y=kit.level(x,z),h=kit.level(u,v);
  kit.place(x,y,z,a);
  function pier(t,dy,terminal){
    const w=terminal?.216:.124;
    kit.box(t,dy+.542,0,w,1.216,w,terminal?pine:pale);
    kit.box(t,dy+.129,0,w+.147,.312,w+.147,0x9b998a);
    if(terminal){
      kit.box(t,dy+1.162,0,.256,.081,.256,pale);
      kit.box(t,dy+.875,0,.225,.134,.225,clay);
    }
  }
  pier(0,0,start);
  if(finish)pier(l,h-y,true);
  for(const top of [false,true]){
    const r=top?.061:.039,b=top?1.061:.524;
    const pt=(d,k)=>{
      const t=k*PI/3;
      return [l*d,b+(h-y)*d+cos(t)*r,sin(t)*r-.052];
    };
    for(let i=0;i<6;i++){
      kit.face(pt(0,i),pt(0,i+1),pt(1,i+1),pt(1,i),i===2||i===3?0xb5b7a9:pale);
    }
  }
  kit.block((x+u)/2,(z+v)/2,a,l+.093,.235,min(y,h),max(y,h)+1.17);
}
function verge(kit,p,rng){
  kit.place(0,0,0,0);
  const f=rng()<.5?1:-1,w=4.26+rng()*.6;
  for(let j=0;j<3;j++){
    const [x,z]=offset(p,f*(w+.128*rng()));
    const u=x+p.c*j*1.098,v=z+p.s*j*1.098;
    const y=kit.level(u,v),a=p.c+.33*(rng()-.5),b=p.s+.47*(rng()-.5);
    const h=.271+rng()*.284;
    kit.face([u-a,y-.102,v-b],[u+a,y-.102,v+b],[u+a,y+h,v+b],[u-a,y+h,v-b],white,tussocks,.73);
  }
}

// A saddle airing on the timber by the road. The blanket bends over
// the rail. Each leather hangs through the eye of its own stirrup.
function saddlery(kit,[x,z,angle]){
  const y=kit.level(x,z),r=angle*PI/180;
  kit.place(x,y,z,angle);
  const {box,face}=kit,cream=0xf0e1b9,brass=0xbd9051,hide=0x653725;
  function stop(a,b,w,d,h){
    kit.block(x+cos(r)*a-sin(r)*b,z+sin(r)*a+cos(r)*b,angle,w,d,y,y+h);
  }
  const wood=0xb09168;
  for(const s of [-1,1]){
    const u=s*1.662;
    box(u,.473,0,.171,1.293,.171,wood);
    box(u,.131,0,.312,.362,.31,0x908d7c);
    box(u,.979,0,.181,.081,.185,iron);
    box(u,1.053,0,.192,.03,.197,0x80795c);
    for(const f of [-1,1])box(u,1.009,.101*f,.05,.05,.029,0xa7a290);
  }
  box(0,1.109,0,3.85,.154,.182,0x91613d);
  box(0,1.189,0,3.87,.035,.19,wood);
  stop(0,0,3.854,.301,1.22);
  const at=-.843;
  for(const s of [-1,1]){
    const hem=[
      [0,1.216,.393,blue],[.086,1.216,.393,blue],[.139,1.188,.395,blue],
      [.2,.74,.41,blue],[.203,.723,.41,cream],[.204,.712,.411,blue],
      [.207,.676,.41,clay],[.209,.654,.384,cream],[.201,.641,.369]
    ];
    for(let i=1;i<hem.length;i++){
      const p=(j,v)=>[at+v*hem[j][2],hem[j][1],s*hem[j][0]];
      face(p(i,-1),p(i,1),p(i-1,1),p(i-1,-1),hem[i-1][3]);
    }
    // Fold the pad over the wooden crossbar.
    for(const f of [-1,1]){
      const v=at+.379*f;
      face([v,1.126,0],[v,1.126,.145*s],[v,1.167,.146*s],[v,1.216,0],blue);
      const u=at+.371*f;
      face([u-.009,.723,.206*s],[u+.008,.723,.206*s],
        [u+.002,1.161,.149*s],[u-.014,1.161,.149*s],cream);
    }
    for(let i=-4;i<=4;i++){
      const u=at+i*.073,v=.694,z=.21*s;
      face([u,v-.013,z],[u+.022,v,z],[u,v+.013,z],[u-.022,v,z],cream);
    }

    // A padded panel behind the skirt.
    for(let i=0;i<6;i++){
      const edge=(j,h)=>{
        const py=j/6;
        return [at-.244+py*.518,1.182+h+.061*cos(py*2*PI),s*(.15+.064*sin(py*PI))];
      };
      face(edge(i,-.091),edge(i+1,-.091),edge(i+1,.047),edge(i,.047),0x553022);
    }
    const flap=[
      [-.258,1.231],[-.144,1.303],[.175,1.303],[.298,1.219],[.321,1.118],
      [.251,.978],[.219,.829],[.15,.776],[-.018,.788],[-.125,.837],[-.182,1.02]
    ];
    const layer=(i,t,d)=>{
      const [a,b]=flap[i%flap.length];
      return [at+.03+(a-.03)*t,1.031+(b-1.031)*t,s*(.24-.17*(b-1.031)*t+d)];
    };
    for(let i=0;i<flap.length;i++){
      face(layer(i,1,0),layer(i+1,1,0),layer(i+1,.958,.009),layer(i,.958,.009),0x38211a);
      face(layer(i,.958,.009),layer(i+1,.958,.009),layer(i+1,.93,.013),layer(i,.93,.013),wood);
      face(layer(i,.93,.013),layer(i+1,.93,.013),layer(i,0,.024),null,hide);
    }

    // Stirrup leather, roller buckle and two bowed sides above a ribbed tread.
    const u=at+.052;
    const strap=[[.636,.293,0],[.833,.302,.01],[1.05,.277,.02],[1.273,.233,.029]];
    for(let i=1;i<strap.length;i++){
      const edge=(j,h,d)=>[u+strap[j][2]+h,strap[j][0],s*(strap[j][1]+d)];
      face(edge(i-1,-.017,0),edge(i-1,.017,0),edge(i,.017,0),edge(i,-.017,0),0x41251c);
      for(const k of [-1,1])
        face(edge(i-1,k*.017,0),edge(i-1,k*.017,-.011),edge(i,k*.017,-.011),edge(i,k*.017,0),hide);
    }
    box(u+.02,1.055,.279*s,.05,.049,.015,brass);
    box(u+.02,1.055,.293*s,.031,.029,.014,hide);
    for(let i=0;i<4;i++)box(u+.017-.0017*i,.972-.036*i,(.289+.0041*i)*s,.009,.01,.006,0x23150f);
    box(u,.65,.289*s,.068,.014,.036,iron);
    for(const f of [-1,1]){
      const steel=[[.017,.652],[.065,.604],[.079,.535],[.076,.461]];
      for(let i=1;i<steel.length;i++){
        const leg=(j,d,v)=>[u+f*(steel[j][0]+d),steel[j][1],.289*s+v];
        for(const g of [-1,1]){
          const a=.009*g,b=.014*g;
          face(leg(i-1,a,-.014),leg(i-1,a,.014),leg(i,a,.014),leg(i,a,-.014),0x817e72);
          face(leg(i-1,-.009,b),leg(i-1,.009,b),leg(i,.009,b),leg(i,-.009,b),0xc2c2af);
        }
      }
    }
    box(u,.454,.289*s,.172,.019,.079,0xaca998);
    for(let i=-3;i<=3;i++)box(u+i*.017,.468,.289*s,.01,.011,.076,iron);
  }

  // Pommel at the right and a higher, broader cantle at the left.
  const seat=[
    [-.31,.124,1.373],[-.281,.189,1.418],[-.23,.212,1.386],[-.16,.214,1.329],
    [-.052,.186,1.301],[.048,.148,1.29],[.145,.122,1.31],[.217,.119,1.365],
    [.263,.157,1.376],[.311,.159,1.321]
  ];
  const rim=[[0,0],[.62,.012],[.856,.042],[1,.086],[1.011,.1],[.87,.142],[0,.153]];
  for(const f of [-1,1]){
    const point=(i,j)=>{
      const [a,b,h]=seat[i],[w,t]=rim[j];
      return [at+a,h-t,f*w*b];
    };
    for(let j=0;j+1<rim.length;j++){
      const tint=[0x804833,0x703e2a,hide,0xc29061,hide,0x3b251e][j];
      for(let i=1;i<seat.length;i++)
        face(point(i-1,j),point(i,j),point(i,j+1),point(i-1,j+1),tint);
      for(const i of [0,seat.length-1])
        face(point(i,j),point(i,j+1),[at+seat[i][0],seat[i][2]-.087,0],null,hide);
    }
  }
  stop(at,0,.84,.655,1.42);

  // Two steps with separate planks. Keep the whole eight metre lane free.
  for(let i=0;i<2;i++){
    const a=.485+.379*i,h=.206*(1+i);
    for(const f of [-1,1]){
      box(a,h*.5,.74+.306*f,.339,h+.05,.076,0x6f5134);
      box(a+.022,h,.74+.182*f,.375,.062,.351,wood);
      for(const g of [-1,1])box(a+.031+g*.111,h+.033,.74+.301*f,.021,.01,.021,iron);
    }
    box(a-.122,h*.56,.74,.066,h,.529,0x866645);
  }
  stop(.694,.74,.773,.743,.449);
}


export function createScenery({T,scene,terrain,sampleTri,collider,sites:[site]}){
  const barriers=[];
  let job,mesh,done=false;
  function* render(level){
    const kit=workshop(T,128,[329,62,0,0]),rng=scatter(481219);
    kit.paint=[];
    kit.level=level;
    kit.block=(x,z,angle,w,d,y,h)=>barriers.push(footprint({x:ox+x,z:oz+z,y,angle},w/2,-d/2,d/2,h-y));
    const line=stations(site),n=line.length;
    for(let i=0;i<n;i++){
      const p=line[i],q=line[(i+1)%n],last=line[(i+n-1)%n];
      kit.place(0,0,0,0);
      const tone=round(251+2.9*cos(p.m/45));
      band(kit,p,q,-4,4,.059,.059,tone*0x10101,sand);
      for(const f of [-1,1]){
        band(kit,p,q,4*f,4.27*f,.059,.082,0x978053);
        band(kit,p,q,4.27*f,5.178*f,.082,-.039,white,sward);
      }
      if(railAt(p.m))guard(kit,p,q,!railAt(last.m),!railAt(q.m));
      if(rng()<.64&&(p.m<1106||p.m>1197))verge(kit,p,rng);
      if(i%24===23)yield;
    }
    saddlery(kit,site.tack);
    const geometry=kit.finish(),uv=geometry.attributes.uv;
    for(let i=0;i<kit.paint.length;i+=3)
      uv.setXY(kit.paint[i],kit.paint[i+1]/512,1-kit.paint[i+2]/128);
    const material=new T.MeshLambertMaterial({map:dirt(T),side:T.DoubleSide,vertexColors:true,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,alphaTest:.412});
    mesh=new T.Mesh(geometry,material);
    mesh.name='KP Chongjin riding track';
    mesh.position.set(ox,0,oz);
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;mesh.receiveShadow=true;
    collider?.addExtra(barriers);
    scene.add(mesh);
  }
  const ready=terrain(249,-468).then(tile=>{
    if(done)return;
    // The ground mesh uses the heights after decimetre encoding.
    const h=new Float32Array(tile.heights.length);
    for(let i=0;i<h.length;i++)h[i]=round(tile.heights[i]*10)/10;
    job=render((x,z)=>sampleTri(h,105,105,-20,-20,10,x,z,tile.cover));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline preview */ }
  });
  return {ready,dispose(){
    if(done)return;
    done=true;
    if(!mesh){job?.return();return;}
    collider?.removeExtra(barriers);
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=job=null;
  }};
}
