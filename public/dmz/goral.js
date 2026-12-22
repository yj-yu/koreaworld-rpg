// A diorama on the fictional eastern trail. The shelf shares its local
// coordinates with the rock sculpted by scripts/north/dmz-scenery.mjs.
import { FUR, dress } from './tiers.js';
export const shelf={x:-1.8,z:18.75,h:.84,yaw:2.94};

const {sin,cos,PI,abs,min,max,hypot}=Math;
const tau=PI*2,sides=[-1,1];
const coat=0x846c5a,earth=0x6c5646,smoke=0x665952,dark=0x463c38,coal=0x342c29;
const ash=0xa49381,pale=0xd0bea6,cream=0xede1cc,slate=0x494349,black=0x211d22;
const clamp=t=>max(0,min(1,t));
const vs=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];

// Metres, +x towards the nose. The body, haunches and planted feet are
// identical in every pose. Shape the head in the frame of the poll so
// the eyes, horns and ears stay together through the grazing arc.
function sculpt(dip,turn,flick,bind=false) {
  const pos=[],colors=[],index=[];
  function vertex(p,c) {
    pos.push(...p);
    if(bind)colors.push(c);
    return pos.length/3-1;
  }
  function lock(a,b,c,shade) {
    const u=vertex(a,shade),v=vertex(b,shade),w=vertex(c,shade);
    if(bind)index.push(u,v,w);
  }
  function tube(n,rows,point) {
    let prev;
    for(const row of rows) {
      const now=[];
      for(let j=0;j<n;j++){
        const a=j*tau/n;
        const [p,c]=point(row,cos(a),sin(a),j);
        now.push(vertex(p,c));
      }
      if(bind && prev){
        for(let j=0;j<n;j++){
          const k=(j+1)%n;
          index.push(prev[j],prev[k],now[k],prev[j],now[k],now[j]);
        }
      }
      if(bind && !prev)for(let j=2;j<n;j++)index.push(now[0],now[j],now[j-1]);
      prev=now;
    }
    if(bind)for(let j=2;j<n;j++)index.push(prev[0],prev[j-1],prev[j]);
  }
  const upright=(n,rows,frame=(x,y,z)=>[x,y,z])=>tube(n,rows,
    ([x,y,z,w,d,col],a,b)=>[frame(x+b*w,y,z+a*d),col]);
  const oval=(origin,x,y,z,col,frame=(x,y,z)=>[x,y,z],n=8)=>tube(n,[-.94,-.62,0,.62,.94],(f,a,b)=>{
    const r=Math.sqrt(1-f*f);
    return [frame(origin[0]+x*b*r,origin[1]+y*f,origin[2]+z*a*r),col];
  });

  // A raised rump, hollow behind the shoulder blades, shaggy chest,
  // dusky flanks and a narrow dark stripe along the spine.
  tube(16,[
    [-.465,.554,.071,.065],[-.421,.549,.142,.109],[-.338,.55,.183,.148],
    [-.215,.535,.193,.152],[-.062,.518,.181,.167],[.082,.515,.195,.165],
    [.197,.524,.21,.145],[.275,.525,.201,.137],[.343,.516,.154,.115],[.383,.531,.105,.075]
  ],([x,y,h,w],a,b,j)=>{
    const c=!j?dark:a>.90?smoke:a>.51?ash:a<-.6?earth:
      x<-.32||x>.14?earth:coat;
    return [[x,y+a*h,b*w*(1+.135*a)],c];
  });
  for(const side of sides) {
    for(const front of [false,true]){
      const z=side*(front?.094:.101),foot=(front?.248:-.316)+side*(front?.058:-.044);
      // Short pasterns, contrasting stockings and two separate hoof tips.
      for(const lane of sides)upright(7,[
        [foot+.019,.003,z+.014*lane,.045,.012,black],
        [foot+.016,.023,z+.013*lane,.043,.014,coal],
        [foot+.005,.059,z+.011*lane,.029,.013,slate]
      ]);
      const leg=[
        [foot+.005,.045,z,.03,.024,cream],[foot-.012,.081,z,.025,.023,pale],
        [foot-.014,.103,z,.022,.022,ash],[foot-.013,.138,z,.02,.018,smoke]
      ];
      upright(9,leg.concat(front?[
        [foot-.012,.215,z,.026,.024,dark],[foot-.017,.254,z,.032,.027,coal],
        [.219+side*.029,.331,z,.044,.036,dark],[.188,.421,z,.079,.048,earth],
        [.221,.526,z,.093,.06,earth],[.23,.608,z,.064,.041,coat]
      ]:[
        [foot-.023,.177,z,.023,.022,earth],[foot-.043,.244,z,.032,.025,dark],
        [foot-.023,.279,z,.037,.029,dark],[-.281-.021*side,.353,z,.061,.036,earth],
        [-.253,.422,z,.099,.05,earth],[-.292,.546,z,.119,.063,coat],
        [-.334,.635,z,.076,.042,coat]
      ]));
    }
  }
  // The long black-tipped tail hangs close to the hind legs.
  const swish=.046*flick;
  upright(8,[[-.486,.344,swish,.014,.012,coal],[-.495,.393,swish*.9,.031,.022,dark],
    [-.493,.472,swish*.66,.037,.032,earth],[-.48,.565,swish*.2,.036,.032,coat],
    [-.434,.637,0,.037,.039,smoke]]);

  const lift=.91-dip*1.88,reach=.375+.005*dip;
  const yaw=.42*turn,cy=cos(yaw),sy=sin(yaw),cl=cos(lift),sl=sin(lift);
  const neck=(x,y,z)=>{
    const a=x*cl-y*sl;
    return [.218+cy*a-sy*z,.568+x*sl+y*cl,sy*a+cy*z];
  };
  tube(14,[[0,.161,.115],[.104,.186,.131],[.222,.155,.117],[.292,.132,.096],
    [reach-.026,.109,.077],[reach+.015,.077,.063]],([x,h,w],a,b,j)=>{
      const c=j===0?dark:a>.73?smoke:a<-.68&&x>.17?cream:a<-.4&&x>.19?pale:x>.12?ash:earth;
      return [neck(x,a*h,b*w),c];
    });
  // Break up the mane and the long fringe below the throat. Small
  // overlapping locks follow the neck through each of the four bends.
  for(const s of sides)for(let i=0;i<17;i++){
    const d=i/17,u=.07+d*.254,f=.007*sin(i*3.8),len=.04+.021*cos(i*2.2);
    const y=.169-.055*d*d;
    lock(neck(u,y-.009,s*(.014+f)),neck(u+.041,y-.017,s*.025),
      neck(u-len,y+.018+f,s*(.026+f)),i%3?smoke:earth);
    const v=-y+.024;
    lock(neck(u,v+.021,s*.047),neck(u+.03,v+.014,s*.041),
      neck(u-.011-len,v-.031+f,s*.05),i<6?earth:i%3?pale:ash);
    const q=-.337+d*.59;
    lock([q,.375,s*.092],[q+.067,.39,s*.111],[q-.018,.332+f*2,s*.094],i%3?earth:coat);
  }
  const crown=neck(reach,0,0);
  const pitch=-.69-dip*.532,faceYaw=.89*turn,cf=cos(faceYaw),sf=sin(faceYaw);
  const head=(x,y,z)=>{
    const f=x*cos(pitch)-y*sin(pitch);
    return vs(crown,cf*f-sf*z,x*sin(pitch)+y*cos(pitch),sf*f+cf*z);
  };
  tube(12,[[-.086,.002,.061,.052],[-.036,.003,.092,.078],
    [.031,0,.10,.082],[.098,-.009,.083,.071],[.142,-.013,.061,.057],
    [.201,-.023,.05,.046],[.238,-.022,.035,.039]],([x,y,h,w],a,b)=>{
    const c=a>.85?smoke:a>.35?earth:a<-.61||x>.153?pale:x<.092?ash:coat;
    return [head(x,y+h*a,w*b),c];
  });
  oval([.22,-.005,0],.029,.027,.044,coal,head);
  oval([.202,-.056,0],.042,.018,.044,pale,head);
  for(const s of sides){
    oval([.234,.001,s*.029],.013,.012,.012,black,head,6);
    oval([.067,.033,s*.069],.04,.026,.014,dark,head);
    oval([.075,.042,s*.074],.018,.013,.011,black,head);
    oval([.085,.048,s*.082],.0035,.0035,.003,cream,head,5);
    oval([.043,.058,s*.057],.033,.007,.009,ash,head);
    // Dark tear mark inside the pale cheek, tapering towards the nose.
    lock(head(.08,.043,s*.079),head(.124,.037,s*.057),head(.144,.018,s*.052),earth);
    // Swept, ringed horns taper into smooth tips. Each narrow band is
    // modelled around the full circumference.
    const rows=[];
    for(let j=0;j<=12;j++){
      const f=j/12,r=(.026-.01*f)*(j%2?.86:1);
      rows.push([-.006-.046*f-.014*f*f,.072+.103*f,s*(.039+.008*f),r,r,j%2?dark:0x887b70]);
    }
    rows.push([-.09,.204,s*.052,.011,.011,smoke],[-.134,.227,s*.055,.002,.002,coal]);
    upright(8,rows,head);
    // The pale, cupped ears fan out behind the horns.
    const ear=(x,y,z)=>head(-.054+x-.048*y+.041*flick*s*y,.014+.064*y+z-.02*flick*y,s*(.046+.136*y));
    upright(8,[[0,0,0,.02,.024,earth],[0,.46,0,.039,.041,ash],
      [0,.78,0,.026,.028,pale],[0,1,0,.003,.004,cream]],ear);
    upright(7,[[.017,.13,0,.005,.012,smoke],[.03,.47,0,.013,.028,earth],
      [.022,.74,0,.009,.018,smoke],[.008,.9,0,.005,.006,ash]],ear);
  }
  return {pos:new Float32Array(pos),colors,index};
}

// Small directional clumps over the larger patches of coloured fur.
// The UVs stay on the bind mesh so the coat follows a moving horn or leg.
function guardHairs(T) {
  const n=128,pixels=new Uint8Array(n*n*4);
  let seed=706;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const tones=new Float32Array(n*n);
  tones.fill(204);
  for(let i=0;i<5100;i++){
    const x=random()*n,y=random()*n,lean=random()*.38-.21;
    const l=3+random()*11,c=94*(random()-.52);
    for(let j=0;j<l;j++){
      const id=(Math.floor(y+j)&127)*n+(Math.floor(x+lean*j)&127);
      tones[id]+=c*(1-j/l);
    }
  }
  for(let k=0;k<tones.length;k++){
    const v=max(83,min(255,tones[k]+random()*32-16));
    pixels.set([v,v,v,255],4*k);
  }
  const texture=new T.DataTexture(pixels,n,n);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

// Keep the mesh rigid where the movement is small by interpolating only
// neighbouring neck angles. A shared index keeps the hooves fixed. Normals
// follow the muzzle and horns, including on the far side of the animal.
export function* longTailedGoral(T) {
  const base=sculpt(0,0,0,true),g=new T.BufferGeometry(),rgb=[],color=new T.Color();
  const uv=[];
  for(let i=0;i<base.colors.length;i++) {
    const shade=base.colors[i];
    const x=base.pos[i*3],y=base.pos[i*3+1],z=base.pos[i*3+2];
    uv.push((x+.68*z)*3.35,(y+.17*x)*2.09);
    color.setHex(shade).multiplyScalar(1.23);
    rgb.push(color.r,color.g,color.b);
  }
  g.setIndex(base.index);
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('position',new T.BufferAttribute(base.pos,3));
  g.computeVertexNormals();
  yield g.clone();
  const poses=[],normals=[];
  const angles=[[.25,0,0],[.5,0,0],[.75,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,1]];
  for(const [dip,turn,ear] of angles){
    const p=new T.BufferAttribute(sculpt(dip,turn,ear).pos,3);
    const temp=new T.BufferGeometry();
    temp.setIndex(g.index);
    temp.setAttribute('position',p);
    temp.computeVertexNormals();
    poses.push(p);
    normals.push(temp.attributes.normal);
    yield;
  }
  g.morphAttributes.position=poses;
  g.morphAttributes.normal=normals;
  g.computeBoundingSphere();
  return g;
}

function smooth(t) {
  const a=clamp(t);
  return a*a*(3-2*a);
}

export function forestVisitor(env) {
  const {THREE:T,scene}=env;
  let rock,model,animal,watch,range=100,side=0,stamp=-1;
  function dispose() {
    if(animal) {
      scene.remove(animal);
      animal.geometry.dispose();
      animal.material.map.dispose();
      animal.material.dispose();
    }
    animal=rock=model=null;
    watch=undefined;
    stamp=-1;
  }
  function pose(now) {
    const m=animal?.morphTargetInfluences;
    if(!m || now===stamp)return;
    stamp=now;
    const wary=watch==null ? 0 : smooth((now-watch)*2.7);
    const pulse=smooth((sin(.89*now)+.54)/1.08);
    const nibble=.977+.019*sin(12*now);
    const dip=pulse*nibble*(1-wary)*4;
    m.fill(0);
    for(let i=0;i<4;i++)m[i]=max(0,1-abs(i+1-dip));
    const turn=(1-pulse)*.53*sin(1.45*now)*(1-wary)+wary*side;
    m[turn<0?4:5]=abs(turn);
    m[6]=Math.pow(max(0,cos(1.95*now)),41);
  }
  function update(pos,site,now=performance.now()/1000) {
    if(!site){ dispose(); return; }
    const yaw=site.angle*PI/180;
    const x=site.x+cos(yaw)*shelf.x-sin(yaw)*shelf.z;
    const z=site.z+sin(yaw)*shelf.x+cos(yaw)*shelf.z;
    const dx=pos.x-x,dz=pos.z-z;
    range=hypot(dx,dz);
    if(range>82 || !env.terrain(x,z) || env.coverAt(x,z)===3) { dispose(); return; }
    if(!rock?.parent)rock=scene.getObjectByName(site.name);
    if(!rock?.visible || !rock.parent?.visible){dispose();return;}
    const facing=yaw+shelf.yaw;
    if(!animal){
      model=longTailedGoral(T);
      const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:guardHairs(T)});
      animal=new T.Mesh(model.next().value,mat);
      animal.name='DMZ long-tailed goral';
      animal.castShadow=animal.receiveShadow=true;
      animal.position.set(x,site.y+shelf.h,z);
      animal.rotation.y=-facing;
      animal.onBeforeRender=()=>pose(performance.now()/1000);
      scene.add(animal);
    }else if(model){
      const step=model.next();
      if(step.done){
        animal.geometry.dispose();
        animal.geometry=step.value;
        animal.updateMorphTargets();
        model=null;
      }
    }
    if(!model)dress(T,animal,range,FUR.goral);
    if(range<6.4 && watch==null)watch=now;
    if(range>8.2)watch=undefined;
    side=max(-1,min(1,(dz*cos(facing)-dx*sin(facing))/max(range,.1)));
    pose(now);
  }
  return {update,dispose};
}
