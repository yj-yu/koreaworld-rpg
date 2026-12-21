import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { inflate,strands } from './guide.mjs';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { faceRig } from '../world/portrait.mjs';
import { driveFace,expression } from '../world/expression.mjs';

function release(group,keep) {
  group?.removeFromParent();
  group?.traverse(o=>{
    if (o.isMesh) {
      o.geometry.dispose();
      if (!keep?.has(o.material)) o.material.dispose();
    }
  });
}
function dress(group,pool) {
  group.traverse(o=>{
    if (!o.isMesh) return;
    const name=o.material.name;
    const eyes=name==='eyes' || name==='waterline';
    const hair=/hair|strand|brow/i.test(name);
    o.castShadow=!eyes;
    o.receiveShadow=true;
    o.material.shadowSide=THREE.FrontSide;
    if (eyes || name==='skin' || name==='lips' || name==='earrings' || hair) {
      const mat=o.material;
      const skin=name==='skin';
      // Keep the compiled programs through a whole edit. A slider can
      // generate hundreds of new positions, but the surface stays the same.
      const id=[name,mat.roughness,!!o.morphTargetDictionary].join('/');
      if (pool?.has(id)) {
        o.material=pool.get(id);
        mat.dispose();
        return;
      }
      o.material=new THREE.MeshPhysicalMaterial({
        name,vertexColors:true,side:THREE.DoubleSide,shadowSide:THREE.FrontSide,
        roughness:eyes?.25:skin?.55:mat.roughness,metalness:name==='earrings'?.75:0,
        specularIntensity:eyes?.42:skin?.31:hair?.29:.36,
        clearcoat:eyes?.23:name==='lips'?.08:0,clearcoatRoughness:.36,
        sheen:hair?.14:0,sheenRoughness:.47,sheenColor:0x847675
      });
      pool?.set(id,o.material);
      mat.dispose();
    }
  });
}

export function viewer(canvas) {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.toneMapping=THREE.NeutralToneMapping;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(22,1,.01,25);
  const env=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer);
  const reflection=pmrem.fromScene(env,.055);
  scene.environment=reflection.texture;
  scene.environmentIntensity=.29;
  env.dispose();pmrem.dispose();
  const atmosphere=new THREE.HemisphereLight(0xfff9f3,0xe8cfc4,.55);
  const key=new THREE.DirectionalLight(),bounce=new THREE.DirectionalLight(),rim=new THREE.DirectionalLight();
  scene.add(atmosphere,key,bounce,rim,key.target,bounce.target,rim.target);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  key.shadow.intensity=.38;
  key.shadow.normalBias=.00048;
  key.shadow.bias=-.00018;
  key.shadow.radius=19;
  const eye=new THREE.Vector3(),focus=new THREE.Vector3(),bones=new THREE.Group();
  scene.add(bones);
  let angle=.17,tilt=.035,span,scale=1,zoom=1,position=0,season=0;
  let quality='full',body,portrait,bind,ticket=0,serial=0,requested,previous;
  const pool=new Map();
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const neutral=expression(0);
  let stillSince=0,animation=0,idleTimer,paused=false;
  function cancelMotion() {
    cancelAnimationFrame(animation);
    clearTimeout(idleTimer);
  }
  function canPlay() {
    return portrait && !paused && !calm.matches && !document.hidden &&
      position!==2 && !drag && portrait.userData.live;
  }
  function idle() {
    if (!canPlay()) return;
    const t=(performance.now()-stillSince)/1000;
    const values=expression(t);
    driveFace(portrait,values);
    renderer.render(scene,camera);
    // Sleep on a constant pose, including the long interval between blinks.
    let next=1;
    while(next<90 && expression(t+next/60).every((v,j)=>Math.abs(v-values[j])<.0002)) next++;
    if (next===1) animation=requestAnimationFrame(idle);
    else idleTimer=setTimeout(()=>{ animation=requestAnimationFrame(idle); },(next-1)*1000/60);
  }
  function render() {
    if (!bind || !canvas.clientHeight) return;
    // Explicit renders (first outfit and photo export) supersede a queued
    // frame. Do not submit a second full-resolution draw on the same input.
    if (ticket) { cancelAnimationFrame(ticket);ticket=0; }
    if (requested) {
      const {input,level}=requested;
      requested=undefined;
      const live=level!=='draft' && !calm.matches;
      const next=faceRig(bind,input,level,live);
      next.userData.live=live;
      dress(next,pool);
      release(portrait,new Set(pool.values()));
      bones.add(next);
      portrait=next;
      previous={input,level};
    }
    cancelMotion();
    stillSince=performance.now();
    if (portrait) driveFace(portrait,neutral);
    if (canPlay()) idleTimer=setTimeout(idle,1700);
    // Leave the outfit selector and camera switch clear of the face and feet.
    const total=canvas.clientHeight;
    const lower=canvas.parentElement.querySelector('#outfit').offsetTop-8;
    const upper=canvas.parentElement.querySelector('header').offsetHeight+8;
    const area=Math.max(total*.38,lower-upper);
    const space=position===2?Math.max(1,1.06*total/(1.23*area)):
      position===0?Math.max(1,total*.725/area):1;
    const r=span*zoom*space/(2*Math.tan(camera.fov*Math.PI/360))*
      Math.max(1,(position===2?.46:.81)/camera.aspect);
    camera.position.set(Math.sin(angle)*Math.cos(tilt)*r,Math.sin(tilt)*r,Math.cos(angle)*Math.cos(tilt)*r).add(focus);
    camera.lookAt(focus);
    const offset=position===1?0:(total-upper-lower)*(position===2?.5:.34);
    camera.setViewOffset(canvas.clientWidth,total,0,offset,canvas.clientWidth,total);
    renderer.render(scene,camera);
  }
  function invalidate() {
    if (ticket) return;
    ticket=requestAnimationFrame(()=>{ticket=0;render();});
  }
  function resize() {
    const {clientWidth:w,clientHeight:h}=canvas;
    if (!w || !h) return;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    invalidate();
  }
  const resizing=new ResizeObserver(resize);
  document.addEventListener('visibilitychange',invalidate);
  function motionChanged() {
    requested??=previous;
    invalidate();
  }
  calm.addEventListener('change',motionChanged);
  resizing.observe(canvas);
  resize();
  function light(next=season) {
    season=next;
    const [main,fill,edge,exposure,amount,x,y]=[
      [0xffeee4,0xd9e7ff,0xffefd8,.92,2.29,-1,1.05],
      [0xffdfb2,0xf3eaff,0xffb377,.89,2.72,.94,.59],
      [0xe5efff,0xa0c3ff,0xffbbd0,.84,1.92,-1.42,.68]
    ][season];
    renderer.toneMappingExposure=exposure;
    const place=(lamp,hex,power,x,y,z)=>{
      lamp.color.set(hex);lamp.intensity=power;
      lamp.position.set(x,y,z).add(focus);
      lamp.target.position.copy(focus);
    };
    atmosphere.intensity=season===2?.27:.48;
    place(key,main,amount,x,y,1.54);
    place(bounce,fill,season===2?.62:.85,-1.9*x,.4,1.12);
    place(rim,edge,season===2?4.3:4.8,-x,1.23,-1.08);
    invalidate();
  }
  function frame(n=position) {
    position=n;
    zoom=1;
    focus.copy(eye);
    focus.z-=.063*scale;
    if (n===0) {
      span=.475*scale;
      focus.y-=.033*scale;
    } else if (n===1) {
      span=.96*scale;
      focus.y-=.235*scale;
    } else {
      const h=eye.y+.15*scale;
      span=h*1.23;
      focus.set(0,h*.51,0);
    }
    const size=span*.86;
    Object.assign(key.shadow.camera,{left:-size,right:size,top:size,bottom:-size,near:.01,far:5});
    key.shadow.camera.updateProjectionMatrix();
    light();
  }
  function sculpt(input,level='full') {
    if (!bind) return;
    // Only the last edit before paint needs geometry. The input history
    // and saved values are still updated synchronously in the editor.
    requested={input,level:level==='draft'?level:quality};
    invalidate();
  }
  async function wear(entry,input) {
    const request=++serial;
    const data=inflate(entry.body);
    const gltf=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
    if (request!==serial) { release(gltf.scene);return; }
    for(const guide of entry.guides??[]) gltf.scene.add(strands(guide));
    dress(gltf.scene);
    release(body);
    body=gltf.scene;
    scene.add(body);
    bind=entry.bind;
    quality=entry.level==='ultra'?'ultra':'full';
    const matrix=new THREE.Matrix4().fromArray(entry.matrix);
    matrix.decompose(bones.position,bones.quaternion,bones.scale);
    eye.fromArray(bind.eye).applyMatrix4(matrix);
    scale=bones.scale.y;
    frame();
    sculpt(input);
    render();
  }
  function rotate(dx,dy=0) {
    angle+=dx;
    tilt=THREE.MathUtils.clamp(tilt+dy,-.55,.62);
    invalidate();
  }
  function magnify(factor) {
    zoom=THREE.MathUtils.clamp(zoom*factor,.54,1.55);
    invalidate();
  }
  function front() {angle=0;tilt=.035;zoom=1;invalidate();}
  let drag;
  canvas.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    drag=[e.pointerId,e.clientX,e.clientY];
    invalidate();
  });
  canvas.addEventListener('pointermove',e=>{
    if (!drag || e.pointerId!==drag[0]) return;
    rotate((drag[1]-e.clientX)*.007,(e.clientY-drag[2])*.005);
    drag[1]=e.clientX;drag[2]=e.clientY;
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;invalidate();});
  canvas.addEventListener('dblclick',front);
  canvas.addEventListener('wheel',e=>{
    if (e.ctrlKey) return;
    e.preventDefault();
    magnify(Math.exp(Math.sign(e.deltaY)*.08));
  },{passive:false});
  canvas.addEventListener('keydown',e=>{
    const action={ArrowLeft:()=>rotate(-.15),ArrowRight:()=>rotate(.15),
      ArrowUp:()=>rotate(0,.07),ArrowDown:()=>rotate(0,-.07),
      Home:front,'+':()=>magnify(.9),'-':()=>magnify(1.1),
      ' ':()=>{if (!e.repeat) {paused=!paused;invalidate();}}}[e.key];
    if (action) {e.preventDefault();action();}
  });
  return {wear,sculpt,light,frame,front,render,
    dispose() {
      serial++;
      cancelMotion();
      document.removeEventListener('visibilitychange',invalidate);
      calm.removeEventListener('change',motionChanged);
      resizing.disconnect();
      cancelAnimationFrame(ticket);
      release(body);release(portrait,new Set(pool.values()));
      for (const material of pool.values()) material.dispose();
      pool.clear();
      key.shadow.dispose();reflection.dispose();renderer.dispose();
    }};
}
