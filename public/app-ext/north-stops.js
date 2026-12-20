// Roofed OSM platforms only. Bits 1 and 2 are trolleybus and bench tags.
// Bit 4 marks the estimated exterior. These street props create no routes.
// The green frame and landscape panel follow Commons 31721003, 179205627
// and the divided silver frame follows the street photos in Tongil News
// 124787. The little paintings are original, with no image downloads.
function landscapes(T) {
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=512;
  const g=canvas.getContext('2d');
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  const fill=(col,pts)=>{
    g.fillStyle=col;g.beginPath();g.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    g.closePath();g.fill();
  };
  let state=359;
  const rand=()=>((state=state*16807%2147483647)/2147483647);
  rect(0,0,512,512,'#ffffff');
  // Two long views and two smaller, almost square, enamel pictures.
  function view(x,y,w,h,snow,evening) {
    // Crop the narrow portraits to keep the painted moon circular.
    const span=w<h?114:454;
    g.save();g.translate(x,y);g.scale(w/span,h/180);
    g.beginPath();g.rect(0,0,span,180);g.clip();
    g.translate(w<h?(evening?-253:-96):-13,0);
    for(let i=0;i<96;i++) {
      const t=i/95;
      rect(0,i,480,2,evening?'rgb('+(139+104*t)+','+(148+48*t)+','+(178-27*t)+')':
        'rgb('+(87+144*t)+','+(139+104*t)+','+(177+73*t)+')');
    }
    for(let j=0;j<16;j++) {
      const a=rand()*480,b=rand()*40+10;
      for(let i=0;i<8;i++)rect(a+rand()*58,b+rand()*6,rand()*28+6,1+rand()*2,'#fffcf13f');
    }
    if(evening) {
      g.fillStyle='#ffe0a4';g.beginPath();g.arc(322,27,10,0,Math.PI*2);g.fill();
    }
    // Layered ridges cut around the water. A fixed seed keeps the artwork
    // identical when the player crosses the border again.
    for(let layer=0;layer<3;layer++) {
      const p=[-4,154],shade=[];
      for(let i=-4;i<=486;i+=5) {
        const a=48+17*layer+11*Math.sin(.029*i+layer*2)+4*Math.sin(.097*i)
          +Math.sin(i*.21)*2+rand()*5+Math.sin(i*Math.PI/480)*layer*10;
        p.push(i,a);shade.push(i,a+3+rand()*7);
      }
      fill((snow?['#9eaabb','#748894','#586875']:['#9dabb2','#729290','#486c61'])[layer],[...p,486,154]);
      if(snow)for(let i=0;i<shade.length-3;i+=2) {
        const a=shade[i],b=shade[i+1];
        if((i+layer)%7>1)fill('#dde5e7',[a,b-6,a+5,shade[i+3]-6,a+9,b+rand()*8]);
      }
    }
    fill(evening?'#9c9baf':snow?'#40728f':'#5a929d',[0,108,197,91,325,94,480,108,480,180,0,180]);
    for(let j=0;j<155;j++) {
      const a=rand()*477,b=95+rand()*73;
      rect(a,b,rand()*14+1,rand()+.5,evening&&Math.abs(a-322)<33?'#ffdc979a':'#d4e8e275');
    }
    if(evening) {
      // Anonymous apartment blocks and lamps on a river crossing at dusk.
      for(let a=238;a<374;a+=8) {
        const b=48+rand()*34;
        rect(a,b,9,99-b,'#48566b');
        for(let j=b+3;j<96;j+=4)for(let n=0;n<2;n++) {
          rect(a+1+n*4,j,2,1.4,rand()>.5?'#f3ca8e':'#627087');
        }
      }
      rect(235,111,145,4,'#3c4856');
      for(let a=244;a<374;a+=17) {
        rect(a,102,1,23,'#33485f');rect(a-1,101,3,2,'#fbe5a5');
        for(let j=0;j<9;j++)rect(a+rand()*7-4,117+rand()*39,4,1,'#fae09c88');
      }
    }
    for(let side=0;side<2;side++) {
      g.save();
      if(side){g.translate(480,0);g.scale(-1,1);g.translate(-27,9);}
      const bank=[0,78,31,85,62,97,134,106,91,112,65,119,81,128,150,139,165,147,158,151,203,160,272,180];
      const shade=snow?'#536170':'#3c674f';
      fill(shade,[...bank,0,190]);
      fill(snow?'#c7d6df':'#85994e',[0,127,51,125,118,141,155,148,228,180,0,180]);
      for(let i=0;i<62;i++) {
        const a=rand()*153,b=116+a*.32+rand()*25,s=5+rand()*14;
        const ink=rand()<.5?shade:snow?'#364858':'#204735';
        rect(a-.5,b-s,1,s,ink);
        for(let k=0;k<3;k++) {
          const top=b-s+s*.18*k,d=s*(.13+k*.049);
          fill(ink,[a,top,a-d,top+s*.49,a+d,top+s*.49]);
        }
      }
      g.restore();
    }
    g.restore();
  }
  view(4,4,504,160,true,false);
  view(4,172,504,160,false,false);
  view(4,340,162,166,false,true);
  view(177,340,162,166,true,false);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

// Bake each version into a single vertex-coloured geometry. Solid surfaces
// sample a white texel in the atlas. Panels facing either pavement or road
// have their own upright UVs. Local +z points away from traffic.
function frame(T,type) {
  const twin=type===1,bench=type===2;
  const metal=twin?0x94958d:0x277062,edge=twin?0xb9b9af:0x508c7b;
  const dark=twin?0x505753:0x204d45,steel=0x5b6665;
  const cube=new T.BoxGeometry(1,1,1),{position,normal,uv}=cube.attributes;
  const pos=[],norm=[],colors=[],tex=[],idx=[],hits=[],color=new T.Color();
  function box(x,y,z,w,h,d,paint,art) {
    const n=pos.length/3;
    for(let i=0;i<position.count;i++) {
      const nz=normal.getZ(i);
      pos.push(x+position.getX(i)*w,y+position.getY(i)*h,z+position.getZ(i)*d);
      norm.push(normal.getX(i),normal.getY(i),nz);
      const r=art && nz && art[nz<0?0:1];
      color.setHex(r?0xffffff:paint);
      colors.push(color.r,color.g,color.b);
      if(r)tex.push((r[0]+r[2]*uv.getX(i))/512,1-(r[1]+r[3]*(1-uv.getY(i)))/512);
      else tex.push(.91,.06);
    }
    for(const v of cube.index.array)idx.push(n+v);
  }
  const sky=[6,6,500,156],lake=[6,174,500,156],sunset=[6,342,158,162],ridge=[179,342,158,162];
  const posts=twin?[-1.79,-.66,.66,1.79]:[-1.7,1.7];
  for(const x of posts) {
    box(x,1.03,.54,.092,2.94,.095,metal);
    box(x,.045,.54,.139,.76,.14,dark);
    box(x,.417,.54,.143,.034,.144,edge);
    box(x,1.4,.489,.021,1.90,.012,edge);
    box(x,2.433,0,.127,.112,1.36,dark);
    box(x,2.318,.454,.115,.128,.252,metal);
    hits.push([x,.54,.145,.146,-.39,2.49]);
  }
  // Folded drip edges, projecting end caps and seams on a shallow roof.
  box(0,2.509,0,4.15,.096,1.44,metal);
  for(const z of [-.721,.721]) {
    box(0,2.495,z,4.2,.084,.052,dark);
    box(0,2.551,z,4.2,.031,.055,edge);
  }
  for(const x of [-2.073,2.073])box(x,2.517,0,.045,.104,1.39,edge);
  for(const x of [-1,0,1])box(x,2.564,0,.023,.02,1.396,edge);
  box(0,2.36,.54,3.68,.045,.07,dark);
  for(const x of twin?[-1.225,1.225]:[0]) {
    const w=twin?1.056:3.33,h=twin?1.61:1.37,y=2.22-h*.5;
    const art=twin?(x<0?[sunset,ridge]:[ridge,sunset]):bench?[sky,lake]:[lake,sky];
    // At these world coordinates a 9 mm separation can round to zero.
    // Leave the centre open on both sides of the landscape panel.
    const pw=w-.092,ph=h-.085;
    for(const side of [-1,1]){
      box(x+side*(w-.046)*.5,y,.54,.046,h+.03,.095,metal);
      box(x,y+side*(ph+.0575)*.5,.54,pw,.0575,.095,metal);
    }
    box(x,y,.54,pw,ph,.113,steel,art);
    box(x,2.235,.54,w+.015,.053,.148,edge);
    box(x,2.202-h,.54,w+.015,.044,.144,dark);
    hits.push([x,.54,w,.144,0,2.25]);
  }
  if(bench) {
    for(const x of [-1.29,0,1.29]) {
      box(x,.025,.198,.083,.791,.065,steel);
      box(x,.379,.198,.087,.079,.405,dark);
    }
    box(0,.326,.198,2.68,.07,.056,steel);
    for(let i=0;i<4;i++)box(0,.444,.037+i*.106,2.98,.055,.092,i%2?0x895037:0xa4593a);
    hits.push([0,.198,2.98,.413,-.34,.56]);
  }
  cube.dispose();
  const geometry=new T.BufferGeometry();
  for(const [key,values,size] of [['position',pos,3],['normal',norm,3],['color',colors,3],['uv',tex,2]]) {
    geometry.setAttribute(key,new T.Float32BufferAttribute(values,size));
  }
  geometry.setIndex(idx);
  return {geometry,hits};
}

function obstacle(x,y,z,c,s,[u,v,w,d,lo,hi]) {
  const pts=[];
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
    const a=u+i*w*.5,b=v+j*d*.5;
    const px=x+c*a-s*b,pz=z+s*a+c*b;
    pts.push(px,pz);
    x0=Math.min(x0,px);z0=Math.min(z0,pz);
    x1=Math.max(x1,px);z1=Math.max(z1,pz);
  }
  return {x0,z0,x1,z1,pts,low:y+lo,top:y+hi};
}

// Rows are [x cm, z cm, surface y cm, hundredths of a degree, flags].
// Reuse meshes while travelling. Even immediately before the next refresh
// the farthest displayed anchor is within 292+108 m of the observer.
export function shelters({T,scene,collider,rows,capitalAt,loadWaiting}) {
  const groups=[],matrix=new T.Matrix4();
  let px=Infinity,pz=Infinity,active=[],boxes=[],material,closed=false;
  function make(type) {
    const {geometry,hits}=frame(T,type);
    material ||= new T.MeshLambertMaterial({vertexColors:true,map:landscapes(T)});
    const mesh=new T.InstancedMesh(geometry,material,rows.length);
    mesh.name='KP street shelter';
    mesh.count=0;
    return {mesh,hits};
  }
  function clear() {
    if(boxes.length)collider?.removeExtra(boxes);
    boxes=[];
    for(const group of groups)if(group)group.mesh.count=0;
  }
  function rebuild(x,z) {
    if(closed || (px-x)**2+(pz-z)**2<108**2)return;
    px=x;pz=z;
    const next=rows.filter(r=>(r[0]/100-x)**2+(r[1]/100-z)**2<=292**2);
    if(next.length===active.length && next.every((r,i)=>r===active[i]))return;
    clear();
    active=next;
    for(const [a,b,h,angle,flags] of active) {
      const type=flags&2?2:flags&1?0:1;
      const {mesh,hits}=groups[type] ||= make(type);
      const r=angle*Math.PI/18000,c=Math.cos(r),s=Math.sin(r);
      const u=a/100,y=h/100,v=b/100;
      matrix.makeRotationY(-r).setPosition(u,y,v);
      mesh.setMatrixAt(mesh.count++,matrix);
      for(const hit of hits)boxes.push(obstacle(u,y,v,c,s,hit));
    }
    for(const group of groups)if(group) {
      const {mesh}=group;
      if(mesh.count) {
        mesh.instanceMatrix.needsUpdate=true;
        mesh.computeBoundingSphere();
        if(!mesh.parent)scene.add(mesh);
      } else if(mesh.parent)scene.remove(mesh);
    }
    if(boxes.length)collider?.addExtra(boxes);
  }
  let people,job,retryAt=0;
  function leave(){
    job?.abort();job=null;
    people?.dispose();people=null;
  }
  // The transit crowd never blocks streaming the shelter or entering KP.
  function watch(pos,light){
    if(!loadWaiting||closed)return;
    const game=globalThis.__game,h=light??game?.clockH?.()??12;
    const limit=people||job?97:76;
    if(h<6||h>=20.5||!active.some(r=>(r[0]/100-pos.x)**2+(r[1]/100-pos.z)**2<limit**2)){
      if(people||job)leave();
      return;
    }
    if(people)return people.update(pos,active,h,game);
    if(job||Date.now()<retryAt)return;
    const request=job=new AbortController();
    return loadWaiting(request.signal).then(([m,bytes])=>{
      if(request===job&&!closed)people=m.waiting({T,scene,collider,capitalAt,bytes});
    }).catch(error=>{
      if(request!==job||closed)return;
      retryAt=Date.now()+30000;
      console.warn('KP passengers unavailable',error);
    }).finally(()=>{if(request===job)job=null;});
  }
  function dispose() {
    if(closed)return;
    leave();
    closed=true;
    clear();
    for(const group of groups)if(group) {
      const {mesh}=group;
      scene.remove(mesh);mesh.geometry.dispose();mesh.dispose();
    }
    if(material){material.map?.dispose();material.dispose();}
    active=[];groups.length=0;
  }
  return {rebuild,watch,dispose};
}
