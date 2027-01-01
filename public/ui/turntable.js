
// Render on demand, sharing the main WebGL context. Never advance the simulation.
import { readTarget, whenRead } from './read-target.js';

// Lights and framing for one vehicle. scripts/render-vehicle-stills.mjs shoots the
// garage cards and job pictures with it too, so a still matches the model it stands in for.
export function studio(T,obj,aspect,renderer) {
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(28,aspect,.05,300);
  // Glass and clear coat only show what they reflect: a grey room with a bright ceiling panel and side windows.
  const room=new T.Scene(),cube=new T.BoxGeometry(),shade=[];
  for(const [tint,glow,x,y,z,w,h,d] of [[0x5f6f86,.55,0,1,0,16,8,16],[0x39414d,.5,0,-2.9,0,15.8,.1,15.8],
    [0xffffff,4,0,4.6,0,5,.1,9],[0xdcebff,3,7.7,1.6,0,.1,2.4,11],[0xdcebff,3,-7.7,1.6,0,.1,2.4,11],[0xffffff,2,0,1.8,7.7,9,1.8,.1]]) {
    const paint=new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(glow),side:T.DoubleSide}),wall=new T.Mesh(cube,paint);
    wall.position.set(x,y,z);
    wall.scale.set(w,h,d);
    room.add(wall);
    shade.push(paint);
  }
  const pmrem=new T.PMREMGenerator(renderer),reflection=pmrem.fromScene(room,.02);
  scene.environment=reflection.texture;
  pmrem.dispose();
  cube.dispose();
  for(const paint of shade) paint.dispose();
  scene.add(obj,new T.HemisphereLight(0xf2f7ff,0xadb9d6,.4));
  for(const [x,y,z,tint,intensity] of [[4,6,1,0xffeed7,1.6],[-4,3,-2,0x93cdff,1.5],[0,2,4,0xffffff,.5]]) {
    const light=new T.DirectionalLight(tint,intensity);
    light.position.set(x,y,z);
    scene.add(light);
  }
  const box=new T.Box3().setFromObject(obj,true),size=box.getSize(new T.Vector3()).multiplyScalar(.5);
  obj.position.sub(box.getCenter(new T.Vector3()));
  const tall=Math.tan(cam.fov*Math.PI/360)*.97,run=1/Math.hypot(1,.31),rise=.31*run;
  return {scene,cam,look(angle) {
    // Stand just far enough back that every corner of the model stays in view.
    const sin=Math.sin(angle),cos=Math.cos(angle);
    let distance=0;
    for(const x of [-size.x,size.x]) for(const y of [-size.y,size.y]) for(const z of [-size.z,size.z]) {
      const toward=x*sin+z*cos,near=toward*run+y*rise;
      distance=Math.max(distance,near+Math.abs(x*cos-z*sin)/(tall*aspect),near+Math.abs(y*run-toward*rise)/tall);
    }
    cam.position.set(sin*run,rise,cos*run).multiplyScalar(distance);
    cam.lookAt(0,0,0);
  },dispose:()=>reflection.dispose()};
}

function turntable(canvas,id,dispose) {
  const {THREE:T,renderer,fleet}=window.__game,obj=fleet.model(id);
  const w=canvas.width=960,h=canvas.height=528;
  const {scene,cam,look,dispose:strike}=studio(T,obj,w/h,renderer);
  const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace});
  const pixels=new Uint8Array(w*h*4),ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h);
  let angle=.9,frame=0,start;
  function paint() {
    frame=0;
    const original=renderer.getRenderTarget(),color=renderer.getClearColor(new T.Color());
    const alpha=renderer.getClearAlpha(),auto=renderer.autoClear;
    try {
      look(angle);
      renderer.autoClear=true;
      renderer.setRenderTarget(target);
      renderer.setClearColor(0,0);
      renderer.clear();
      renderer.render(scene,cam);
      whenRead([readTarget(renderer,target,w,h,pixels)],()=>{
        for(let i=0;i<h;i++) image.data.set(pixels.subarray(i*w*4,(i+1)*w*4),(h-i-1)*w*4);
        ctx.putImageData(image,0,0);
        canvas.hidden=false;
      });
    } finally {
      renderer.setRenderTarget(original);
      renderer.setClearColor(color,alpha);
      renderer.autoClear=auto;
    }
  }
  canvas.onpointerdown=e=>{start=e.clientX;canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId))return;
    angle-=(e.clientX-start)*.012;
    start=e.clientX;
    if(!frame)frame=requestAnimationFrame(paint);
  };
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    angle+=e.key==='ArrowLeft'?.25:-.25;
    if(!frame)frame=requestAnimationFrame(paint);
  };
  frame=requestAnimationFrame(paint);
  return ()=>{
    cancelAnimationFrame(frame);
    canvas.onpointerdown=canvas.onpointermove=canvas.onkeydown=null;
    target.dispose();
    strike();
    dispose(obj);
  };
}

export { turntable };
