// One small atlas for the polished granite and the enamel bin. The drawing
// is local to this module and costs no image request on either side of the DMZ.
const stone=[3,3,250,103],edge=[3,109,250,18],plaque=[4,133,106,118];
function paint(T) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const g=canvas.getContext('2d');
  let seed=237;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647;}
  g.fillStyle='#fff';
  g.fillRect(0,0,256,256);
  g.fillStyle='#e4e0db';
  g.fillRect(0,0,256,130);
  // Salt and pepper stone with scattered feldspar and dark mineral seams.
  for(const [color,size,count] of [['#a68d7619',6,140],['#fffefdb0',1.8,3800],
    ['#392c2444',1.1,2000],['#5944386e',1.5,350],['#b8a99788',2,430]]){
    g.fillStyle=color;
    for(let i=0;i<count;i++)g.fillRect(rand()*256,rand()*129,.44+rand()*size,.4+rand()*size);
  }
  for(const x of [32,106,185,230]){
    for(let j=0;j<5;j++){
      g.fillStyle='#6c453117';
      g.fillRect(x+rand()*4,124-rand()*12,rand()*2.6,13);
    }
  }
  // Worn enamel on the narrow flutes, with bright rolled edges.
  const enamel=g.createLinearGradient(152,0,238,0);
  for(const [at,col] of [[0,'#ade5cb'],[.058,'#faffee'],[.1,'#dbede5'],[.84,'#d2e8d7'],[.97,'#96ada1'],[1,'#497568']])enamel.addColorStop(at,col);
  g.fillStyle=enamel;
  g.fillRect(143,137,104,111);
  for(let j=0;j<280;j++){
    g.fillStyle=j%3?'#4c371c36':'#ffffcc80';
    g.fillRect(153+rand()*83,144+rand()*91,rand()*3,.45+rand()*4);
  }
  g.fillStyle='#064b34';
  g.fillRect(0,130,116,126);
  g.fillStyle='#168957';
  g.fillRect(6,135,102,114);
  g.fillStyle=g.strokeStyle='#f2db79';
  g.lineCap='round';
  function line(width,...xy){
    g.lineWidth=width;
    g.beginPath();
    g.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
    g.stroke();
  }
  g.beginPath();
  g.arc(43,156,10,0,Math.PI*2);
  g.fill();
  line(17,43,176,38,199);
  line(8,23,198,37,174,62,187,78,180);
  line(10,26,235,34,202,47,203,55,235);
  line(4,67,203,72,235,91,235,96,203,67,203);
  line(3,76,204,78,234);
  line(3,87,204,85,234);
  line(6,79,190,83,194);
  for(const x of [13,101])for(const y of [141,243]){
    g.fillStyle='#123a32';g.fillRect(x-2,y-1,5,5);
    g.fillStyle='#bcb69d';g.fillRect(x-2,y-2,4,4);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

// Horizontal rings in local metres, walking round the slab from its front
// left corner. The silhouette, bevels and openings survive an oblique view.
function model(T,bin) {
  const pos=[],uv=[],colors=[],indices=[];
  function face(points,hex,rect,shade=1) {
    const i=pos.length/3,color=new T.Color(hex);
    const [x,y,w,h]=rect || [129,194,0,0];
    for(const [j,p] of points.entries()){
      pos.push(...p);
      const factor=j<2?shade:1;
      for(const c of [color.r,color.g,color.b])colors.push(Math.round(c*factor*255));
      uv.push(Math.round(65535*(x+(j===1||j===2?w:0))/256),Math.round(65535*(1-(y+(j<2?h:0))/256)));
      if(j>=2)indices.push(i,i+j-1,i+j);
    }
  }
  function ring(x,y,z,w,d,cut=0){
    const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2;
    return cut ? [[l+cut,y,f],[r-cut,y,f],[r,y,f-cut],[r,y,b+cut],
      [r-cut,y,b],[l+cut,y,b],[l,y,b+cut],[l,y,f-cut]]
      : [[l,y,f],[r,y,f],[r,y,b],[l,y,b]];
  }
  function sides(a,b,col,tex,shade=.84) {
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length;
      face([a[j],a[k],b[k],b[j]],col,tex,shade);
    }
  }
  function block(x,z,w,d,low,top,col,tex,shade,cap=col){
    const a=ring(x,low,z,w,d),b=ring(x,top,z,w,d);
    sides(a,b,col,tex,shade);
    face(a.reverse(),col,null,.6);
    face(b,cap);
  }
  if(!bin){
    for(const x of [-.575,.575]){
      block(x,0,.282,.397,-.139,.042,0x92867b,edge,.44);
      block(x,0,.242,.358,.042,.305,0xe0d6ca,[8,6,53,61],.57);
      block(x,0,.248,.363,.305,.338,0x776d63,edge);
    }
    const a=ring(0,.338,0,1.776,.456,.018),b=ring(0,.348,0,1.8,.48,.025);
    const c=ring(0,.437,0,1.8,.48,.025),d=ring(0,.45,0,1.774,.454,.018);
    sides(a,b,0xafa092);
    sides(b,c,0xecdfcf,edge,.67);
    sides(c,d,0xfff9ef,edge);
    // Map the face of the polished slab continuously across the corner cuts.
    function slab(row,finish) {
      const index=pos.length/3;
      face(row,finish?0xfffaf3:0x807467);
      if(finish)for(const [j,[x,,z]] of row.entries()){
        uv[(index+j)*2]=Math.round(65535*(stone[0]+(.5+x/1.78)*stone[2])/256);
        uv[(index+j)*2+1]=Math.round(65535*(1-(stone[1]+(.5+z/.46)*stone[3])/256));
      }
    }
    slab(a.reverse(),false);
    slab(d,true);
  }else{
    // Square enamel bin. Recess the liner under the slots and leave a
    // continuous opening between the four rails at the top.
    const frame=0x196e50,green=0x247c56,slats=[152,142,86,96];
    block(0,0,.472,.472,-.131,.071,0x17352b);
    block(0,0,.434,.434,.071,.646,0x123e33,null,.51,0x141f1d);
    for(const sign of [-1,1]){
      for(const x of [-.22,.22])block(x,.22*sign,.05,.05,.061,.819,frame,slats);
      for(let i=-2;i<=2;i++){
        block(i*.076,.219*sign,.07,.021,.083,.62,i%2?frame:green,slats,.56);
        block(.219*sign,i*.076,.021,.07,.083,.62,i%2?green:frame,slats,.56);
      }
      block(.217*sign,0,.025,.383,.62,.855,0x164732);
      block(0,.218*sign,.39,.042,.614,.66,green);
      block(0,.221*sign,.49,.049,.819,.892,frame);
      block(.221*sign,0,.049,.392,.819,.892,frame);
      // Keep a sunken metal liner visible through the front opening.
      block(.168*sign,0,.013,.35,.64,.724,0x585957,null,.33,0x908d81);
      block(0,.169*sign,.328,.014,.64,.724,0x545651,null,.33,0xa6a494);
      const mark=(x,y)=>[x*sign,y,.232*sign];
      face([mark(-.108,.232),mark(.108,.232),mark(.108,.472),mark(-.108,.472)],0xffffff,plaque);
    }
    const outer=ring(0,.892,0,.49,.49),lip=ring(0,.902,0,.478,.478);
    const well=ring(0,.902,0,.392,.392);
    sides(outer,lip,0x76a38c);
    sides(lip,well,0x478866,edge);
    sides(well,ring(0,.89,0,.392,.392),0x184f3c);
    // Four small bolt heads catch the light at the upper corners.
    for(const sign of [-1,1])for(const x of [-.207,.207]){
      const p=(a,b)=>[(x+a)*sign,.854+b,.247*sign];
      face([p(-.006,0),p(0,-.006),p(.006,0),p(0,.006)],0xb8bc9d,null,.29);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.BufferAttribute(new Uint8Array(colors),3,true));
  geo.setAttribute('uv',new T.BufferAttribute(new Uint16Array(uv),2,true));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// City interaction providers live as long as the client. Keep a single
// forwarder per client and detach its local scene when leaving the district.
const bindings=new WeakMap();
function place([u,v,h,angle,kind]) {
  const x=u/100,z=v/100,y=h/100,yaw=-angle*Math.PI/18000;
  const a=kind ? .241 : .9,b=kind ? .241 : .24,c=Math.cos(yaw),s=Math.sin(yaw);
  const dx=Math.abs(c*a)+Math.abs(s*b),dz=Math.abs(s*a)+Math.abs(c*b);
  const pts=[];
  for(const [i,j] of [[-a,b],[a,b],[a,-b],[-a,-b]])pts.push(x+c*i+s*j,z-s*i+c*j);
  // Walking samples half a metre above the feet. Allow for the measured
  // 11 cm grade across a seat while keeping the hip at the actual slab.
  const hit={pts,x0:x-dx,x1:x+dx,z0:z-dz,z1:z+dz,low:y-.14,top:y+(kind ? .902 : .62)};
  return {x,y,z,yaw,kind,hit};
}

// One unlit draw for the active row. The broad patch under a seat and
// two darker contacts under the feet use the same soft-edged ellipse.
function contacts(T,rows){
  const n=10,pos=[0,0,0],ink=[11,8,6,122],faces=[];
  for(let j=0;j<n;j++){
    const a=-2*Math.PI*j/n,x=Math.cos(a),z=Math.sin(a);
    pos.push(.46*x,0,.46*z,x,0,z);
    ink.push(13,10,7,69,18,14,9,0);
    const l=1+2*j,r=1+2*((j+1)%n);
    faces.push(0,l,r,l,l+1,r,r,l+1,r+1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.BufferAttribute(new Uint8Array(ink),4,true));
  geo.setIndex(faces);
  const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true});
  const capacity=rows.reduce((sum,r)=>sum+(r[4]?1:3),0);
  const mesh=new T.InstancedMesh(geo,mat,capacity);
  mesh.name='KP park contact shadows';
  mesh.count=0;
  return mesh;
}

function ground(shadow,matrix,p){
  // Local slopes in mm per metre, sampled with the same road and path
  // heights as the seats. An older location page still works on level ground.
  const {x,y,z,yaw,row}=p,c=Math.cos(yaw),s=Math.sin(yaw);
  const a=(row[5]||0)*.001,b=(row[6]||0)*.001;
  if(!shadow.count)shadow.position.set(x,0,z);
  const u=x-shadow.position.x,v=z-shadow.position.z;
  function ellipse(offset,w,d){
    matrix.set(c*w,0,s*d,u+c*offset,
      a*w,1,b*d,y+.017+a*offset,
      -s*w,0,c*d,v-s*offset,
      0,0,0,1);
    shadow.setMatrixAt(shadow.count++,matrix);
  }
  if(p.kind)ellipse(0,.54,.54);
  else{
    ellipse(0,1.19,.58);
    ellipse(-.575,.368,.398);
    ellipse(.575,.368,.398);
  }
}

export function createScenery({T,scene,collider,rows}) {
  const groups=[],matrix=new T.Matrix4(),tint=new T.Color();
  let material,shadow,link,closed=false,active=[],hits=[];
  function near(x,z,out){
    let best,d=1.75;
    const level=globalThis.__game?.st?.pos?.y;
    for(const p of active){
      if(p.kind || Math.abs(p.y-level)>1.15)continue;
      const range=Math.hypot(p.x-x,p.z-z);
      if(range<d){best=p;d=range;}
    }
    if(!best)return;
    // Slightly forward of the centre line, so standing up always takes
    // the player towards the clear side rather than a random side on a tie.
    const {yaw}=best;
    out.push({kind:'seat',x:best.x+.035*Math.sin(yaw),y:best.y,z:best.z+.035*Math.cos(yaw),
      yaw,d,r:1.75,seatHeight:.45,label:'벤치에 앉기',icon:'🪑'});
  }
  function bind(interact) {
    if(!interact?.register || link || closed)return;
    link=bindings.get(interact);
    if(!link){
      link={near(x,z,out){this.active?.(x,z,out);}};
      bindings.set(interact,link);
      interact.register(link);
    }
    link.active=near;
  }
  function group(kind) {
    if(groups[kind])return groups[kind];
    material ||= new T.MeshLambertMaterial({map:paint(T),vertexColors:true});
    const mesh=new T.InstancedMesh(model(T,kind),material,rows.filter(r=>r[4]===kind).length);
    mesh.name=kind?'KP litter baskets':'KP granite benches';
    mesh.receiveShadow=true;
    mesh.count=0;
    return groups[kind]=mesh;
  }
  function rebuild(x,z) {
    if(closed)return;
    const next=rows.filter(r=>(r[0]-x*100)**2+(r[1]-z*100)**2<=22000**2);
    if(active.length===next.length && active.every((p,i)=>p.row===next[i]))return;
    if(hits.length)collider?.removeExtra(hits);
    if(shadow)shadow.count=0;
    for(const m of groups)if(m)m.count=0;
    active=next.map(row=>{
      const p=place(row),mesh=group(p.kind),i=mesh.count++;
      // Keep the GPU's instance coordinates close to zero. Float32 world
      // positions near Rason lose centimetres, enough to bury the enamel sign.
      if(!i)mesh.position.set(p.x,0,p.z);
      matrix.makeRotationY(p.yaw).setPosition(p.x-mesh.position.x,p.y,p.z-mesh.position.z);
      mesh.setMatrixAt(i,matrix);
      const fade=.84+Math.abs((row[0]*19+row[1]*31)%17)*.01;
      mesh.setColorAt(i,tint.setRGB(fade,fade,p.kind?fade:fade*.98));
      p.row=row;
      ground(shadow ||= contacts(T,rows),matrix,p);
      return p;
    });
    hits=active.map(p=>p.hit);
    if(hits.length)collider?.addExtra(hits);
    for(const mesh of [...groups,shadow])if(mesh){
      if(mesh.count){
        mesh.instanceMatrix.needsUpdate=true;
        if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
        mesh.computeBoundingSphere();
        if(!mesh.parent)scene.add(mesh);
      }else mesh.removeFromParent();
    }
  }
  function dispose(){
    if(closed)return;
    closed=true;
    if(link?.active===near)link.active=null;
    link=null;
    if(hits.length)collider?.removeExtra(hits);
    active=[];hits=[];
    shadow?.material.dispose();
    for(const mesh of [...groups,shadow])if(mesh){
      mesh.removeFromParent();
      mesh.dispose();
      mesh.geometry.dispose();
    }
    if(material){
      material.map.dispose();
      material.dispose();
    }
  }
  return {rebuild,bind,get bound(){return !!link;},dispose};
}
