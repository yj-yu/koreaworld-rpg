// Open pens on the lane side of the first long shed at Gyenam-ri.
// The shed is a survey outline. Pen dimensions, stock and planting
// follow photographs and are estimates. All offsets are shed-local.
import { workshop, footprint } from './north-display-kit.js';

const {sin,cos,PI,min,max,floor,round,abs,sqrt}=Math;
const tau=PI*2,back=3.97,front=7.86,step=4.91;
const clamp=q=>max(0,min(1,q));
const sides=[-1,1];

// One shared mesh for the litter. Nose along +X. The sections include
// the jaw and cheeks so the throat flexes without an open neck seam.
function piglet(T){
  const points=[],faces=[],rgb=[],joints=[],swatches=new Map();
  function add(x,y,z,tone,gain=1,joint=0){
    if(!swatches.has(tone))swatches.set(tone,new T.Color(tone));
    const {r,g,b}=swatches.get(tone);
    points.push(x,y,z);
    rgb.push(r*gain,g*gain,b*gain);
    joints.push(joint);
    return joints.length-1;
  }
  // Join ordered rings. A one-vertex end closes with a fan.
  function tube(n,sections,point){
    let last;
    for(const [i,k] of sections.entries()){
      const a=Array.from({length:k[2]?n:1},(_,j)=>point(k,tau*j/n,i));
      if(last)for(let j=0;j<n;j++){
        const h=(j+1)%n;
        if(last.length>1)faces.push(last[j],last[h],a[j]??a[0]);
        if(a.length>1)faces.push(last[h]??last[0],a[h],a[j]);
      }
      last=a;
    }
  }
  const milk=0xe7bdac,pearl=0xefcebc,pink=0xe2a995,snout=0xdb9381;
  const rose=0xc57769,clay=0x9a6458,ink=0x342629;
  // x, centre height, top and bottom radius, half breadth, skin
  tube(10,[
    [-.41,.365,0,0,pink],[-.377,.37,.126,.104,milk],[-.297,.368,.172,.159,milk],
    [-.15,.366,.189,.173,pearl],[.039,.366,.188,.157,pearl],
    [.174,.382,.167,.148,milk],[.246,.398,.138,.13,milk],
    [.337,.402,.138,.13,milk],[.409,.392,.103,.096,milk],
    [.49,.353,.068,.069,pink],[.551,.341,.046,.051,pink],
    [.565,.347,.055,.058,snout],[.586,.349,.049,.055,snout],
    [.588,.349,0,0,rose],
  ],([x,y,a,b,t],k)=>add(x,y+a*cos(k),b*sin(k),t,(.788+.193*cos(k))*(.967+.033*cos(39*x+13*k)),1));

  for(const s of sides){
    // Folded pinna, attached heel, raised outer ridge and darker bowl.
    const lip=[[.284,.458,.071],[.264,.507,.112],[.255,.559,.152],
      [.302,.615,.203],[.374,.543,.173],[.373,.471,.105]];
    const a=add(.351,.534,s*.145,rose,1,2),b=add(.263,.548,s*.143,pink,1,2);
    const rim=lip.map(([x,y,z])=>add(x,y,z*s,milk,1,2));
    for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length;
      const l=s>0?rim[j]:rim[i],r=s>0?rim[i]:rim[j];
      faces.push(a,l,r,b,r,l);
    }
    // Glints, eyelids, paired nostrils and the short line of the mouth.
    function spot(x,y,z,dx,dz,w,h,t){
      const centre=add(x+dz*.002,y,s*(z+dx*.002),t,1,1),edge=[];
      for(let j=0;j<8;j++){
        const k=j*tau/8;
        edge.push(add(x+dx*w*cos(k),y+h*sin(k),s*(z-dz*w*cos(k)),t,.84,1));
      }
      for(let j=0;j<8;j++){
        const k=(j+1)%8;
        faces.push(centre,edge[s>0?j:k],edge[s>0?k:j]);
      }
    }
    spot(.403,.411,.099,.91,.43,.025,.016,clay);
    spot(.406,.412,.102,.91,.43,.015,.011,ink);
    spot(.41,.416,.104,.91,.43,.0047,.0038,0xf7f9eb);
    spot(.589,.353,.023,0,1,.0105,.014,0x633838);
    spot(.512,.321,.061,.96,.275,.036,.0043,clay);
    for(const turn of sides){
      const hind=turn<0,x=hind?-.251:.201;
      // The rear hocks turn back, while the fore cannons stand more
      // upright. Both taper into a pale pastern and two dark toes.
      const leg=hind?
        [[-.056,.033,.022,clay],[-.068,.084,.028,pink],[-.084,.139,.039,pink],
         [-.024,.235,.071,milk],[-.012,.34,.079,milk],[-.02,.39,0,milk]]:
        [[.007,.032,.022,clay],[-.009,.09,.025,pink],[-.007,.151,.034,pink],
         [.01,.234,.047,milk],[-.018,.34,.054,milk],[-.035,.395,0,milk]];
      const z=(hind?.096:.088)*s;
      tube(6,leg,([d,y,r,t],k)=>add(x+d+r*cos(k),y,z-r*.81*sin(k),t,.86+.12*sin(k)*s));
      for(const toe of sides){
        const a=x+(hind?-.056:.007),b=z+toe*.0135;
        tube(4,[[.014,0,.035],[.009,.028,.032],[0,.052,0]],
          ([d,y,r],k)=>add(a+d+r*cos(k),y,b-.0138*(r>0)*sin(k),y?clay:ink));
      }
    }
  }
  // Taper the curl away from the rump.
  const curl=Array.from({length:13},(_,j)=>[j/12,0,j===12?0:.0107-j*.00052]);
  tube(4,curl,([t,,r],k)=>{
    const a=1.7*PI*t,dy=sin(a),dx=cos(a),d=.066-.04*t+r*cos(k);
    return add(-.427+.041*(1-t)+d*dx,.457+.09*t+d*dy,.018*t+r*sin(k),pink,1,3);
  });
  const g=new T.BufferGeometry(),buffer=a=>new T.Float32BufferAttribute(a,3);
  g.setIndex(faces);
  g.setAttribute('position',buffer(points));g.setAttribute('color',buffer(rgb));
  g.computeVertexNormals();
  // Blend independent poses at the shoulder. The legs remain on the
  // pen floor. Bake the corresponding normal changes once as well.
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[];g.morphAttributes.normal=[];
  const normal=g.attributes.normal,tmp=new T.BufferGeometry();
  tmp.setIndex(g.index);
  for(let pose=0;pose<5;pose++){
    const p=buffer(points);
    for(let i=0;i<joints.length;i++){
      const part=joints[i];
      if(!part)continue;
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const neck=clamp((x-.144)/.15);
      if(pose===0||pose===1){
        const k=neck*(pose===0?-.77:.25),a=x-.17,b=(pose===0?y-.404:z);
        const u=a*cos(k)-b*sin(k),v=a*sin(k)+b*cos(k);
        if(pose===0)p.setXYZ(i,.17+u,.404+v,z);
        else p.setXYZ(i,.17+u,y,v);
      }else if(pose===2&&part===2){
        const t=clamp((y-.49)/.109);
        p.setXYZ(i,x-.039*t,y-.053*t,z*(1+.14*t));
      }else if(pose===3&&part===3){
        p.setZ(i,z+.067*clamp((y-.454)/.082));
      }else if(pose===4&&part===1){
        const a=clamp(1-abs(x+.032)/.195);
        p.setXYZ(i,x,y+.006*a,z*(1+a*.055));
      }
    }
    tmp.setAttribute('position',p);tmp.computeVertexNormals();
    const delta=tmp.attributes.normal.clone();
    for(let i=0;i<p.array.length;i++){
      p.array[i]-=points[i];
      delta.array[i]-=normal.array[i];
    }
    g.morphAttributes.position.push(p);g.morphAttributes.normal.push(delta);
  }
  tmp.dispose();
  return g;
}

// A quiet group at the hatch, two nosing the wall, others gathered in
// pairs. Leave space for the head turn at either end of each body.
const herds=[
  [[-1.53,4.7,66,.81],[-.96,6.37,34,.95],[.156,6.51,103,.91],
    [1.46,6.48,53,.85],[.602,7.17,-9,.76]],
  [[1.46,6.6,151,1],[-1.77,5.1,-86,.79],[-.84,6.61,-25,.93]],
  [],
  [[-.38,4.89,-154,.95],[.5,5.29,-57,.82],[1.65,6.2,95,.96]],
  [[-1.43,7.08,179,.92],[-.75,5.21,69,.85]],
  [[-.47,6.1,16,.96],[.32,7.08,-58,.91]],
  [],
  [[-1.31,6.35,4,.88],[.98,6.21,187,.8]],
  [[-.21,5.24,104,.81],[.66,6.37,-31,.8]],
];
const middle=k=>(4-k)*step;

// Same dry triangle and packed heights as the road and the walker.
// The entire lane lies in one inland tile.
function localHeight({x,z,angle},i,j,{heights:h,cover}){
  const t=angle*PI/180,c=cos(t),s=sin(t);
  const a=x-1000*i+20,b=z-1000*j+20;
  const read=k=>round(h[k]*10)*.1;
  return (u,v)=>{
    const X=(a+c*u-s*v)*.1,Z=(b+s*u+c*v)*.1;
    const l=floor(X),m=floor(Z),p=l+105*m,dx=X-l,dz=Z-m;
    if(cover[p]===3||cover[p+1]===3||cover[p+105]===3||cover[p+106]===3)
      throw Error('Gyenam farm cover changed');
    return dx+dz<=1 ? read(p)*(1-dx-dz)+read(p+1)*dx+read(p+105)*dz
      : read(p+106)*(dx+dz-1)+read(p+105)*(1-dx)+read(p+1)*(1-dz);
  };
}
function stable(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
const tile=k=>[k%5*96+3,67+floor(k/5)*96,90,90];
const plaster=[3,3,138,58];

// Keep the contact shade on the concrete. Only the pigs above the
// planted feet move. Each yard has its own 90 by 90 px patch.
function pavement(data,k){
  const random=stable(395+k);
  const [l,h]=tile(k),n=96;
  const shade=new Float32Array(n*n);
  const set=(x,y,g)=>{shade[x+y*n]=max(g,shade[x+y*n]);};
  for(const [u,v,deg,r] of herds[k]||[]){
    const a=deg*PI/180,c=cos(a),s=sin(a);
    const i=round(48+u*90/step),j=round(3+90*(v-back)/(front-back));
    for(let y=max(0,j-19);y<min(n,j+20);y++)for(let x=max(0,i-19);x<min(n,i+20);x++){
      const dx=((x-i)*step)/(90*r),dz=((y-j)*(front-back))/(90*r);
      const X=c*dx+s*dz,Z=c*dz-s*dx;
      const body=(X-.01)**2*3.12+Z*Z*10;
      const foot=min((X+.31)**2,(X-.203)**2)+(abs(Z)-.091)**2;
      set(x,y,max(.47*clamp(1-body),.79*clamp(1-118*foot)));
    }
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const d=min(x,y,95-x,95-y);
    const gain=(1-shade[x+y*n])*(.862+.24*random()-.41*clamp(1-d/14)-.19*clamp(1-d/5));
    const i=((255-(h+y-3))*512+l+x-3)*4;
    data[i]=168*gain;data[i+1]=150*gain;data[i+2]=129*gain;data[i+3]=255;
  }
}

// Patina at the foot of each wall. Paint three leafy sprays and
// a low spreading one alongside it with a planted centre on each.
function paint(T){
  const random=stable(207);
  const data=new Uint8Array(512*256*4).fill(255);
  function dot(x,y,rgb,light){
    const i=((255-round(y))*512+round(x))*4;
    for(let j=0;j<3;j++)data[i+j]=min(255,rgb[j]*light);
    data[i+3]=255;
  }
  for(let x=0;x<144;x++){
    const drip=random()**5;
    for(let y=0;y<64;y++){
      const grime=clamp((y-33+sin(x*.13)*3+sin(x*.42)*1.43)/29);
      const g=.94+.11*random()-grime*.265-drip*.084*(y/64)-.025*cos(x*.36+y*.22);
      dot(x,y,[224,219,210],g);
    }
  }
  const heads=[[178,17,85],[230,41,111],[255,245,235],[198,64,153],[241,172,194]];
  for(let k=0;k<4;k++){
    const start=149+84*k;
    for(let x=start;x<start+84;x++)for(let y=0;y<64;y++){
      const i=((255-y)*512+x)*4;
      data[i]=86;data[i+1]=94;data[i+2]=45;data[i+3]=0;
    }
    const buds=[];
    const at=(x,y,rgb,g)=>{
      if(x>=3&&x<80&&y>=2&&y<=62)dot(start+x,y,rgb,g);
    };
    for(let j=0;j<46;j++){
      const reach=random()*2-1,height=14+random()*(k===3?20:38)-reach**2*7;
      const lean=reach*(26+random()*7),base=41+reach*7;
      const end=j<21;
      let a,b;
      for(let i=0;i<62;i++){
        const t=i/61;
        a=base+lean*t+.9*sin(t*7+j);b=62-t*height;
        at(a,b,[108,121,56],.48+.42*t);
        if(i%5===2&&t<.956){
          const u=(i%2?1:-1)*(1+random()*3.3);
          const tone=.35+.41*t+random()*.36;
          for(let h=0;h<5;h++){
            at(a+u*h*.25,b-h*.59,[108,127,46],tone);
            if(h<4)at(a+u*h*.25,b+1-h*.59,[96,118,51],tone);
          }
        }
      }
      if(end)buds.push([a,b]);
    }
    for(const [x,y] of buds){
      const color=heads[random()>.42?k:floor(random()*heads.length)];
      const radius=1.24+1.14*random();
      for(let j=0;j<6;j++){
        const u=x+radius*cos(j*tau/6),v=y+radius*sin(j*tau/6);
        at(u,v,color,.97);at(u+.58,v-.68,color,1.14);
        at(u,v+.77,color,.73);at(u-.76,v,color,1);
      }
      at(x,y,[244,185,77],.96);
    }
  }
  const map=new T.DataTexture(data,512,256);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  return map;
}

// Cement partitions, stained lower faces and projecting coping.
// Keep one uninterrupted height at each T junction on the falling grade.
function walls(kit,bed,solids,floors){
  const {face,front:panel,box}=kit;
  const concrete=0xc1beb4,cap=0xd3d1c7;
  const half=step*.5;
  const sill=u=>bed(u,front)+1.122;
  function wall(x,z,u,v,p,q){
    const w=u-x,d=v-z,len=sqrt(w*w+d*d),sx=-d/len,sz=w/len;
    const footA=bed(x,z)-.2,footB=bed(u,v)-.2;
    const at=(a,b,h,D)=>[a+D*sx,h,b+D*sz];
    for(const k of sides){
      const side=(l,r,h,H,D,color,map,grade)=>{
        const a=at(x,z,l,k*D),b=at(u,v,r,k*D),c=at(u,v,H,k*D),d=at(x,z,h,k*D);
        if(k===1)face(a,b,c,d,color,map,grade);
        else face(b,a,d,c,color,map,grade);
      };
      side(footA,footB,p,q,.08,0xd8d2ce,plaster,.58);
      side(p-.055,q-.055,p+.017,q+.017,.102,cap,null,.83);
      face(at(x,z,p-.055,.08*k),at(u,v,q-.055,.08*k),
        at(u,v,q-.055,.102*k),at(x,z,p-.055,.102*k),concrete);
      const [a,b,h,y]=k===1?[u,v,q,footB]:[x,z,p,footA];
      face(at(a,b,y,.08*k),at(a,b,y,-.08*k),at(a,b,h,-.08*k),at(a,b,h,.08*k),concrete,null,.53);
      face(at(a,b,h-.055,.102*k),at(a,b,h-.055,-.102*k),
        at(a,b,h+.017,-.102*k),at(a,b,h+.017,.102*k),cap);
    }
    face(at(x,z,p+.017,.102),at(u,v,q+.017,.102),
      at(u,v,q+.017,-.102),at(x,z,p+.017,-.102),cap);
  }
  for(let k=0;k<=herds.length;k++){
    const m=middle(k),r=m+half,l=m-half,b=sill(r);
    wall(r,3.905,r,front-.093,b+.262,b);
    if(k===herds.length)break;
    wall(l,front,r,front,sill(l),b);
    // The yard floor drains away from the shed. Use precisely the same
    // plane for the feet. Its edge is hidden inside the wall.
    const y=bed(m,back)+.117,du=(bed(r,back)-bed(l,back))/step,dv=-.046;
    const h=(u,v)=>y+(u-m)*du+(v-back)*dv;
    const at=(u,v)=>[u,h(u,v),v];
    floors.push(kit.count);
    face(at(l,front),at(r,front),at(r,3.89),at(l,3.89),0xffffff,tile(k));
    const u=m-1.678,Y=h(u,back);
    // The packed facade has a projecting plinth. Set the dark inner
    // opening just beyond that plane and return the lintel to the wall.
    panel(u,Y+.362,4.024,.867,.795,0x40342e,null,.31);
    panel(u,Y+.357,4.043,.762,.722,0x231d1b,null,.46);
    for(const sign of sides)box(u+sign*.454,Y+.356,4.004,.083,.85,.225,concrete);
    box(u,Y+.81,4.004,.998,.098,.231,cap);
    // Give each animal its own offset, tilt and variation in colour.
    for(const [offset,v,deg,r] of herds[k]){
      const a=deg*PI/180,c=cos(a),s=sin(a);
      solids.push({x:m+offset,y:h(m+offset,v),z:v,c,s,r,du,dv});
    }
  }
}

function borders(kit,bed){
  const random=stable(1123);
  function row(l,r,v,abundance){
    for(let x=l;x<r;x+=.29+.19*random()){
      const z=v+.41*(random()-.5),y=bed(x,z);
      const k=floor(random()*4),t=abundance*(.76+random()*.44);
      // Irregularly layered, splayed foliage and flower heads.
      // Both rows break at the entrance and at the ends.
      const atlas=[152+k*84,2,78,59];
      const a=random()*PI;
      for(let j=0;j<3;j++){
        const angle=a+j*PI/3,w=(.29+.17*random())*t,h=(k===3?.34:.51)*t;
        const dx=cos(angle)*w,dz=sin(angle)*w;
        const p=sign=>[x+dx*sign,bed(x+dx*sign,z+dz*sign)-.043,z+dz*sign];
        const q=sign=>[x+dx*sign+.22*dz,y+h,z+dz*sign-.22*dx];
        kit.face(p(-1),p(1),q(1),q(-1),0xffffff,atlas,.65);
      }
    }
  }
  for(const args of verges)row(...args);
}

// Give the roots a raised strip of soil. The skirts sink into the
// actual path on both sides even where adjacent terrain triangles turn.
const verges=[
  [-24.6,21.9,8.48,1.13],[22.73,25.1,5.06,.89],[22.73,24.9,4.35,.76],
  [-26,-19,14.91,.93],[-17.48,.79,14.81,1.08],[5.47,16.47,14.81,1.07],
  [17.19,24.51,14.53,1],[26.21,27.62,14.67,1.2],
];
function soil(kit,bed){
  const random=stable(184);
  for(const [l,r,v,w] of verges){
    const n=Math.ceil((r-l)/1.04);
    let p;
    for(let i=-1;i<=n+1;i++){
      const x=i<0?l-.35:i>n?r+.35:l+i*(r-l)/n;
      const y=i<0||i>n?-.067:.101+random()*.022;
      const point=(d,h)=>{
        const z=v+d*w*(.984+.082*random());
        return [x,bed(x,z)+h,z];
      };
      const q=[point(-.437,-.084),point(-.204,y),point(.205,y),point(.435,-.084)];
      if(p)for(let j=0;j<3;j++)kit.face(p[j+1],q[j+1],q[j],p[j],
        j===1?0x795438:0x97683e,plaster,.81);
      p=q;
    }
  }
}

// Perforated concrete on the opposite side of the path. Each spin of
// the pattern has two crossing diagonal strips at different depths.
// Break at the footpath from the playground and at the two row ends.
function screen(kit,bed,bounds,site){
  const z=15.74,white=0xe9e7db,blue=0xb3c9cc;
  const a=site.angle*PI/180,c=cos(a),s=sin(a);
  function rail(u,h,v,x,y,t,w,d,tint){
    const dx=x-u,dy=y-h,L=sqrt(dx*dx+dy*dy),du=dy*w/(2*L),dh=-dx*w/(2*L);
    const l=[u+du,h+dh,z+v],r=[u-du,h-dh,z+v],p=[x+du,y+dh,z+t],q=[x-du,y-dh,z+t];
    const B=([x,y,z])=>[x,y,z+d];
    kit.face(l,p,q,r,tint,null,.81);kit.face(B(p),B(l),B(r),B(q),tint,null,.81);
    kit.face(p,l,B(l),B(p),tint,null,.65);kit.face(r,q,B(q),B(r),tint);
  }
  for(const [l,r,n] of [[-24.08,-18.44,2],[-17.36,.64,6],[5.6,23.6,6]]){
    const pitch=(r-l)/n,m=(l+r)/2;
    let low=Infinity,high=-Infinity;
    for(let i=0;i<=n;i++){
      const x=l+pitch*i,h=bed(x,z);
      low=min(low,h);high=max(high,h);
      kit.box(x,h+.48,z,.24,1.43,.32,white);
      kit.box(x,h+1.214,z,.323,.088,.39,blue);
      if(i===n)break;
      const next=x+pitch,y=bed(next,z),dy=y-h;
      rail(x,h+.081,-.111,next,y+.081,-.111,.419,.222,0xc2b6a2);
      rail(x,h+1.053,-.093,next,y+1.053,-.093,.142,.186,white);
      rail(x,h+1.142,-.119,next,y+1.142,-.119,.068,.238,blue);
      for(let j=0;j<4;j++){
        const u=x+j*pitch/4,v=x+(j+1)*pitch/4;
        const A=h+j*dy/4,B=h+(j+1)*dy/4;
        rail(u,A+.234,-.071,v,B+1.052,-.071,.112,.071,0xd0c9b9);
        rail(u,A+1.052,.002,v,B+.234,.002,.112,.071,0xc8c0b0);
      }
    }
    bounds.push(footprint({x:site.x+m*c,z:site.z+m*s,y:low,angle:site.angle},
      (r-l)/2+.131,z-.16,z+.16,high-low+1.26));
  }
}


function litter(T,solids){
  const g=piglet(T);
  const pigs=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),solids.length);
  pigs.name='KP Gyenam piglets';
  const mat=new T.Matrix4();
  const shades=[0xfff8ef,0xffe1dc,0xf7eeea,0xfffbf8,0xf1d6c5,0xf1e3d9,0xffffff];
  for(const [i,{x,y,z,c,s,r,du,dv}] of solids.entries()){
    // Follow the plane, including the small fall along the row.
    mat.set(r*c,0,-r*s,x,r*(du*c+dv*s),r,r*(dv*c-du*s),y,r*s,0,r*c,z,0,0,0,1);
    pigs.setMatrixAt(i,mat);
    pigs.setColorAt(i,new T.Color(shades[i%shades.length]));
  }
  const pose={morphTargetInfluences:[0,0,0,0,0]};
  function animate(t){
    const v=pose.morphTargetInfluences;
    for(let j=0;j<pigs.count;j++){
      const a=j*2.41+t*(1.27+.053*(j%6)),b=j*4.87+t*3.03;
      const sniff=clamp(.47+.52*sin(a)+.052*sin(4.7*a));
      v[0]=sniff;
      v[1]=sin(.653*b)*(.67-.29*sniff);
      v[2]=max(0,sin(.57*b))**18*(.71+.26*cos(15*a));
      v[3]=sin(b*3.13)*max(0,sin(.46*a));
      v[4]=.48+.45*sin(.91*b);
      pigs.setMorphAt(j,pose);
    }
    pigs.morphTexture.needsUpdate=true;
  }
  animate(0);
  return {pigs,animate};
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const i=floor(site.x/1000),j=floor(site.z/1000);
  const steady=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const solids=[],floors=[],bounds=[];
  let stopped=false,job,yard,stock,cut,showFlowers=true,lastDay,season;
  let visible=false,still=false,last=-Infinity;
  function foliage(){
    const g=yard.geometry;
    g.setDrawRange(0,showFlowers?g.index.count:cut);
  }
  function watch(read){
    if(!read||stopped)return;
    const now=Date.now(),day=floor((now+32400000)/86400000);
    if(day===lastDay&&read===season)return;
    lastDay=day;season=read;
    const k=read(now,38.1666,188).k;
    showFlowers=k!=='bare'&&k!=='spring';
    if(yard)foliage();
  }
  function presence(flag){
    if(visible===flag)return;
    visible=stock.pigs.visible=flag;
    // Select unmarked concrete while the runs are empty.
    const uv=yard.geometry.attributes.uv;
    for(const [k,l] of floors.entries()){
      const [x,y,w,h]=tile(flag?k:9);
      for(let j=0;j<4;j++)uv.setXY(l+j,(x+(j===1||j===2?w:0))/512,1-(y+(j<2?h:0))/256);
    }
    uv.needsUpdate=true;
  }
  function frame(now,pos,light){
    if(!yard||stopped)return;
    const game=globalThis.__game,h=light??game?.clockH?.()??12,wx=game?.weather?.mode;
    const d=(pos.x-site.x)**2+(pos.z-site.z)**2;
    const range=(game?.mobile?.lowSpecActive?45:69)+(visible?9:0);
    if(d>range*range||h<7||h>=18.5||wx==='storm'||wx==='snow'||wx==='rain')
      return presence(false);
    presence(true);
    const idle=!!steady?.matches||d>48**2;
    if(idle&&still)return;
    if(idle===still&&now>=last&&now-last<33)return;
    last=now;still=idle;
    stock.animate(idle?0:now*.001);
  }

  function* build(bed){
    const kit=workshop(T,256,[503,30,0,0]);
    walls(kit,bed,solids,floors);
    yield;
    screen(kit,bed,bounds,site);
    soil(kit,bed);
    const stop=kit.count;
    yield;
    borders(kit,bed);
    yield;
    const map=paint(T);
    for(let k=0;k<=9;k++){
      pavement(map.image.data,k);
      if(k%3===2)yield;
    }
    map.needsUpdate=true;
    const g=kit.finish();
    cut=g.index.array.indexOf(stop);
    const mat=new T.MeshLambertMaterial({vertexColors:true,map,alphaTest:.48,side:T.DoubleSide});
    yard=new T.Mesh(g,mat);
    yard.name='KP Gyenam pens';
    stock=litter(T,solids);
    for(const mesh of [yard,stock.pigs]){
      mesh.rotation.y=-site.angle*PI/180;
      mesh.position.set(site.x,0,site.z);
      mesh.receiveShadow=true;
      mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    }
    foliage();
    visible=true;presence(false);
    const b=g.boundingBox;
    bounds.push(footprint({...site,y:b.min.y},step*4.5+.1,3.85,front+.102,b.max.y-b.min.y));
    collider?.addExtra(bounds);
    scene.add(yard,stock.pigs);
  }
  const ready=terrain(i,j).then(data=>{
    if(stopped)return;
    job=build(localHeight(site,i,j,data));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* source clients */ }
  });
  return {ready,watch,frame,dispose(){
    if(stopped)return;
    stopped=true;
    if(!yard){job?.return();return;}
    collider?.removeExtra(bounds);
    scene.remove(yard,stock.pigs);
    yard.material.map.dispose();
    stock.pigs.dispose();
    for(const mesh of [yard,stock.pigs]){
      mesh.geometry.dispose();mesh.material.dispose();
    }
    yard=stock=job=null;
  }};
}
