// Rasterise the actual furnishings from the street camera. The original
// window shader reads the layer through its own glass, so the game's wall,
// mullions, blinds, reflections and foreground depth all stay in charge.
import { quads } from './hero-signs.js';
import { FACE } from './facade-relief.js';
import { officeGeometry } from './office-furniture.js';

const LIMIT = 64, RANGE = 38;
const vertexShader = `
varying vec3 vLocal, vEye, vLight, vOpening;
void main(){
  vec3 delta=cameraPosition-instanceMatrix[3].xyz;
  vec3 u=instanceMatrix[0].xyz, v=instanceMatrix[1].xyz, n=instanceMatrix[2].xyz;
  vEye=vec3(dot(delta,u)/dot(u,u),dot(delta,v)/dot(v,v),dot(delta,n));
  vOpening=instanceColor;
  vLocal=position;
  vLight=color;
  gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
}`;
const fragmentShader = `
varying vec3 vLocal, vEye, vLight, vOpening;
void main(){
  // Clip each view ray at its own pane. Furniture cannot show through an
  // adjoining bay, the storey below, or around a street corner.
  float t=vEye.z/(vEye.z-vLocal.z);
  vec2 hit=mix(vEye.xy,vLocal.xy,t);
  if(abs(hit.x)>.5001 || hit.y<vOpening.x || hit.y>vOpening.y) discard;
  float depth=t/gl_FragCoord.w;
  if(depth>38.) discard;
  // First resolve the street-facing opening, then its contents. A desk
  // behind a second facade must not cut into the nearer room's back wall.
  gl_FragDepth=(depth-.012*vLocal.z)/48.;
  vec3 light=vLight*mix(vec3(.89,.99,1.1),vec3(1.14,1.,.86),vOpening.z);
  // Light from the ceiling panels falls off towards the skirting.
  vec3 edge=vec3(.5-abs(vLocal.x),min(vLocal.y,1.-vLocal.y),.25*(4.+vLocal.z));
  float corner=max(min(edge.x,edge.y),min(max(edge.x,edge.y),edge.z));
  float wash=.76+.51*vLocal.y+.09*cos(vLocal.z*3.5);
  if(vLocal.y<.001){
    // The foreground casters sit in the penumbra of the table.
    float footprint=1.-smoothstep(.25,.42,abs(vLocal.x));
    float under=1.-smoothstep(.52,1.46,abs(vLocal.z+1.56));
    wash*=1.-.64*footprint*under;
  }
  if(vLocal.z<=-3.99){
    float spot=abs(abs(vLocal.x)-.235);
    wash+=.56*smoothstep(.23,.96,vLocal.y)*(1.-smoothstep(.0,.26,spot));
  }
  light*=wash*(.74+.26*smoothstep(0.,.09,corner));
  gl_FragColor=vec4(light*.5,(depth+1.)/48.);
}`;

// The window atlas has a day and a night copy of each office strip. Clip
// rows to the part of the sheet that a stepped or corner elevation uses.
export function* landmarkRooms(mesh, strips, avenue, T) {
  const pitch = avenue ? 512 : 144, height = avenue ? 512 : 440;
  const panels = yield* quads(mesh, (u,v,uv) => {
    if (v*1024 > height+4 || u<0) return;
    const tile = Math.floor(u*1024/pitch), rows = strips[tile*2+1], cols = strips[tile*2];
    if (!rows || !cols) return;
    const span = i => Math.max(...uv.map(q=>q[i]))-Math.min(...uv.map(q=>q[i]));
    return [Math.round(cols*span(0)*1024/(pitch-(avenue?9:5))), Math.round(rows*span(1)*1024/(height-1))];
  }, T);
  const rooms=[];
  for (const { c, right, w, h, text:[cols, rows] } of panels) {
    const H=h/rows;
    if (!cols || H<2.35 || H>5.6 || w/cols<.42 || w/cols>4) continue;
    const bays = Math.max(1,Math.min(4,Math.floor(6*cols/w)));
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i+=bays) {
      const width=Math.min(cols-i,bays)*w/cols, s=i*w/cols+width*.5-w*.5;
      rooms.push([c.x+right.x*s,c.y-h*.5+j*H,c.z+right.z*s,right.x,right.z,width,H]);
    }
  }
  return rooms;
}

// Plaster, stone and brick buildings. Read exactly the instanced parts
// selected by facade-relief, including the recess and floating origin.
export function reliefRooms(mesh, add) {
  const { iAt, iRise, iUv }=mesh.geometry.attributes;
  const a=iAt.array,b=iRise.array,uv=iUv.array;
  for(let j=0;j<mesh.geometry.instanceCount*4;j+=4){
    const hole=b[j+1]-b[j], span=uv[j+3]-uv[j+1];
    if(hole<1.2 || span<.36 || b[j+2]<.05 || b[j+3]===1e4) continue;
    const H=hole/span, width=Math.hypot(a[j+2],a[j+3]);
    if(width<1.36 || H<2.4 || H>5) continue;
    const x=a[j+2]/width, z=a[j+3]/width, sill=uv[j+1]-Math.floor(uv[j+1]);
    add(mesh.position.x+a[j]+a[j+2]*.5+z*b[j+2],b[j]-sill*H,
        mesh.position.z+a[j+1]+a[j+3]*.5-x*b[j+2],x,z,width,H,sill,sill+span);
  }
}

// The glass towers use pairs of half-bays and a 512-row block tag.
export function towerRooms(F, eye, add) {
  for(let i=0;i<F.length;i+=FACE){
    const x=F[i],z=F[i+1],dx=F[i+2]-x,dz=F[i+3]-z,L=Math.hypot(dx,dz);
    const u=F[i+6],du=F[i+7]-u,v=F[i+8],end=F[i+9],base=Math.floor(end/512)*512+16;
    const H=(F[i+5]-F[i+4])/(end-v);
    if(base<512 || H<2.4 || H>5 || L<1.4 || Math.abs(du)<.5) continue;
    const rx=dx/L,rz=dz/L,depth=(eye.z-z)*rx-(eye.x-x)*rz;
    if(depth<=0 || depth>RANGE) continue;
    const at=(eye.x-x)*rx+(eye.z-z)*rz;
    if(at < -RANGE || at > L+RANGE) continue;
    const U=s=>u+du*s/L, a=U(Math.max(0,at-RANGE)),b=U(Math.min(L,at+RANGE));
    for(let t=Math.floor(Math.min(a,b)/2)*2;t<Math.max(a,b);t+=2){
      const l=(t-u)*L/du, r=(t+2-u)*L/du, left=Math.max(0,Math.min(l,r)), right=Math.min(L,Math.max(l,r));
      const mid=(left+right)/2;
      for(let k=Math.max(base,Math.ceil(v-.001));k<end-.5;k++)
        add(x+rx*mid,F[i+4]+(k-v)*H,z+rz*mid,rx,rz,right-left,H);
    }
  }
}

// MBC has two-bay offices. Read only the tagged upper storeys of
// prismFaces, never the inclined atrium, roof or ground-floor doors.
// All vertices are local to the translated near group.
export function studioRooms(block, eye, add) {
  const origin = block.position;
  if (Math.abs(eye.x-origin.x)>110 || Math.abs(eye.z-origin.z)>110) return;
  for (const mesh of block.children) {
    if (!mesh.visible || !mesh.material?.emissiveMap) continue;
    const { position:p, uv, normal } = mesh.geometry.attributes;
    for (let i=0; i<p.count; i+=6) {
      if (uv.getX(i)>=0 || uv.getX(i)<-10 || Math.abs(normal.getY(i))>.001) continue;
      const x=origin.x+p.getX(i), y=origin.y+p.getY(i), z=origin.z+p.getZ(i);
      const rx=normal.getZ(i), rz=-normal.getX(i);
      const depth=(eye.z-z)*rx-(eye.x-x)*rz;
      if (depth<=0 || depth>RANGE) continue;
      const cols=2*(uv.getX(i+1)-uv.getX(i)), rows=4*uv.getY(i+2);
      const width=Math.hypot(p.getX(i+1)-p.getX(i),p.getZ(i+1)-p.getZ(i))/cols;
      const pitch=(p.getY(i+2)-p.getY(i))/rows;
      const across=(eye.x-x)*rx+(eye.z-z)*rz;
      // A clipped final bay stays on the projected interior.
      const start=Math.max(0,Math.floor((across-RANGE)/width));
      const end=Math.min(Math.floor(cols+.001),Math.ceil((across+RANGE)/width));
      for (let j=start; j<end; j++) {
        const mid=(j+.5)*width;
        for (let k=0; k<rows-.5; k++)
          add(x+mid*rx,y+(k+.04)*pitch,z+mid*rz,rx,rz,width,.71*pitch,0,1,.24);
      }
    }
  }
}

// Some landmark models stand a few centimetres in front of the streamed
// tower they replace. Use just the landmark grid on the overlapping floors.
export function overlaps(q, face) {
  const dx=q.x-face.x, dz=q.z-face.z;
  return q.rx*face.rx+q.rz*face.rz>.99 &&
    Math.abs(dz*face.rx-dx*face.rz)<.85 &&
    Math.abs(dx*face.rx+dz*face.rz)<(q.w+face.w)*.5-.15 &&
    Math.min(q.y+q.h,face.y+face.h)-Math.max(q.y,face.y)>.5;
}

export function createOfficeRooms(T,scene,towers) {
  const pass=new T.Scene(), variants=[], frustum=new T.Frustum(), vp=new T.Matrix4();
  const sphere=new T.Sphere(), clear=new T.Color(), screen=new T.Vector2();
  const cache=new WeakMap(), chosen=[], nearby=[], eye=new T.Vector3();
  const anchor=new T.Vector3(Infinity,0,0), lastView=new T.Matrix4(), lens=new T.Matrix4();
  let frames=0, near, heroes, lastScale=1;
  const stats=globalThis.__roomStats={ count:0, draws:0, triangles:0 };
  let target, material, uniforms, dead=false;
  function submit(x,y,z,rx,rz,w,h,sill=0,top=1,meetingRate=.55) {
    if(w<1.36 || w>6.5 || (eye.x-x)**2+(eye.y-y-h*.5)**2+(eye.z-z)**2>(RANGE+4)**2) return;
    nearby.push({x,y,z,rx,rz,w,h,sill,top,meetingRate});
  }
  function refresh(relief) {
    anchor.copy(eye);
    nearby.length=0;
    if(!near?.parent) near=scene.getObjectByName('facade-relief-near');
    if(!heroes?.parent) heroes=scene.getObjectByName('seoul-hero-landmarks');
    let pending=false;
    for(const block of heroes?.children || []){
      if(!block.visible) continue;
      if(block.name==='lm-near-dmc-mbc'){
        studioRooms(block,eye,submit);
        continue;
      }
      const id=block.name.slice('lm-near-gangnam-'.length), strips=relief.strips[id];
      if(!strips) continue;
      block.traverseVisible(m=>{
        if(m.material?.name!=='Sky glazing' || !m.material.map) return;
        let entry=cache.get(m);
        if(!entry){
          entry={it:landmarkRooms(m,strips,id==='avenue',T)};
          cache.set(m,entry);
        }
        if(entry.it){
          let result;
          // Bound work on loading a new landmark.
          for(let i=0;i<8 && !result?.done;i++) result=entry.it.next();
          if(!result.done){pending=true; return;}
          entry.rooms=result.value; entry.it=null;
        }
        for(let i=0;i<entry.rooms.length;i++){
          const q=entry.rooms[i];
          submit(q[0],q[1],q[2],q[3],q[4],q[5],q[6]);
        }
      });
    }
    const landmarks=nearby.slice();
    if(near?.visible) reliefRooms(near,submit);
    for(const F of towers.faces?.values() || []) towerRooms(F,eye,submit);
    if(landmarks.length){
      let n=landmarks.length;
      for(let i=n;i<nearby.length;i++){
        const q=nearby[i];
        if(!landmarks.some(face=>overlaps(q,face))) nearby[n++]=q;
      }
      nearby.length=n;
    }
    frames=pending?1:16;
  }
  function collect() {
    chosen.length=0;
    frustum.setFromProjectionMatrix(vp);
    for(const q of nearby){
      const {x,y,z,rx,rz,w,h}=q;
      if((eye.z-z)*rx-(eye.x-x)*rz<.08) continue;
      sphere.center.set(x,y+h*.5,z); sphere.radius=.5*Math.hypot(w,h);
      q.d=eye.distanceToSquared(sphere.center);
      if(q.d<RANGE*RANGE && frustum.intersectsSphere(sphere)) chosen.push(q);
    }
    chosen.sort((a,b)=>a.d-b.d);
  }
  function build(){
    target=new T.WebGLRenderTarget(1,1,{generateMipmaps:false});
    material=new T.ShaderMaterial({vertexShader,fragmentShader,vertexColors:true,side:T.DoubleSide,toneMapped:false});
    for(let i=0;i<3;i++){
      const m=new T.InstancedMesh(officeGeometry(T,i),material,LIMIT);
      m.frustumCulled=false; m.name='office-layout-'+i;
      m.setColorAt(0,new T.Color());
      variants.push(m); pass.add(m);
    }
  }
  // temporal-light offsets the principal point slightly on each frame.
  // This translates the entire image. Compensate when reading the layer.
  function sameLens(projection) {
    const a=projection.elements, b=lens.elements;
    for(let i=0;i<16;i++) if(i!==8 && i!==9 && a[i]!==b[i]) return false;
    return Math.abs(a[8]-b[8])*screen.x<=2 && Math.abs(a[9]-b[9])*screen.y<=2;
  }
  function draw(r,camera,relief) {
    eye.copy(camera.position);
    const previous=r.getRenderTarget();
    if(previous) screen.set(previous.width,previous.height); else r.getDrawingBufferSize(screen);
    // Furniture has no animation. Reflections, blinds and time-of-day
    // lighting are still evaluated on the main view on every frame.
    if(--frames<=0 || eye.distanceToSquared(anchor)>4) refresh(relief);
    else if(lastView.equals(camera.matrixWorldInverse) && sameLens(camera.projectionMatrix)){
      if(target && chosen.length && target.width===Math.round(screen.x*lastScale) &&
         target.height===Math.round(screen.y*lastScale)){
        stats.count=Math.min(LIMIT,chosen.length);
        stats.reused=true;
        bind(r,camera);
        return;
      }
      if(!chosen.length) return;
    }
    lastView.copy(camera.matrixWorldInverse);
    lens.copy(camera.projectionMatrix);
    vp.multiplyMatrices(lens,lastView);
    collect();
    // Rooms enter the nearby list before they are facing the camera. Compile the
    // shared instanced material with its actual target while it is still off screen.
    if(!chosen.length){
      if(!target && nearby.length && r.compile){
        build();
        try { r.setRenderTarget(target); r.compile(variants[0],camera,pass); }
        finally { r.setRenderTarget(previous); }
      }
      return;
    }
    if(!target) build();
    for(const m of variants) m.count=0;
    for(let i=0;i<Math.min(chosen.length,LIMIT);i++){
      const q=chosen[i];
      const {x,y,z,rx,rz,w,h,sill,top}=q;
      const seed=Math.abs(Math.sin(x*13.43+z*7.911+y*27.17)*1456.78)%1;
      const meeting = w>4.3 && seed<q.meetingRate;
      const m=variants[w<2.95 ? 0 : meeting ? 2 : 1], j=m.count++;
      const width=seed<.27 || seed>.82 ? -w : w;
      m.instanceMatrix.array.set([rx*width,0,rz*width,0,0,h,0,0,-rz,0,rx,0,x,y,z,1],j*16);
      m.instanceColor.array.set([sill,top,seed],j*3);
    }
    for(const m of variants) {
      m.visible=m.count>0;
      if(!m.visible) continue;
      m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
      stats.count+=m.count; stats.draws++; stats.triangles+=m.count*m.geometry.index.count/3;
    }
    const alpha=r.getClearAlpha(), auto=r.autoClear;
    r.getClearColor(clear);
    const scale=Math.min(1,1920/screen.x,1080/screen.y);
    lastScale=scale;
    target.setSize(Math.max(1,Math.round(screen.x*scale)),Math.max(1,Math.round(screen.y*scale)));
    try {
      r.setRenderTarget(target);
      r.setClearColor(0,0);
      if(r.aside){r.autoClear=true; r.aside(()=>r.render(pass,camera));} // src/webgpu/renderer.js
      else{r.autoClear=false; r.clear(); r.render(pass,camera);}
    } finally {
      r.setRenderTarget(previous); r.setClearColor(clear,alpha); r.autoClear=auto;
    }
    bind(r,camera);
  }
  function bind(r,camera){
    uniforms.uRooms.value=target.texture;
    uniforms.uRoomScale.value[0]=1/screen.x;
    uniforms.uRoomScale.value[1]=1/screen.y;
    uniforms.uRoomScale.value[2]=(camera.projectionMatrix.elements[8]-lens.elements[8])*.5;
    uniforms.uRoomScale.value[3]=(camera.projectionMatrix.elements[9]-lens.elements[9])*(r.isWebGPURenderer?-.5:.5); // rows count from above on the new renderer
  }
  function release(){
    if(!target) return;
    uniforms.uRooms.value=null;
    target.dispose(); material.dispose();
    for(const m of variants){m.removeFromParent();m.geometry.dispose();m.dispose();}
    variants.length=0;
    target=material=null;
    frames=0;
  }
  const before=scene.onBeforeRender;
  function render(r,s,camera,...rest){
    before?.call(this,r,s,camera,...rest);
    const game=globalThis.__game, relief=game?.streamer?.relief;
    if(dead || !relief?.roomLayer) return;
    uniforms=relief.roomLayer;
    uniforms.uRoomScale.value.fill(0);
    stats.count=stats.draws=stats.triangles=0; stats.reused=false;
    if(game.env?.quality!=='cinematic' || game.mobile?.lowSpecActive){release();return;}
    if(relief.tracePass?.value<1.5) return;
    if(camera===game.camera && camera.isPerspectiveCamera && (r.isWebGLRenderer || r.isWebGPURenderer) && !scene.overrideMaterial)
      draw(r,camera,relief);
  }
  scene.onBeforeRender=render;
  return {dispose(){
    dead=true;
    if(scene.onBeforeRender===render) scene.onBeforeRender=before;
    if(uniforms){uniforms.uRoomScale.value.fill(0);uniforms.uRooms.value=null;}
    release();
  }};
}
