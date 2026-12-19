
// Render on demand, sharing the main WebGL context. Never advance the simulation.
import { readTarget } from './read-target.js';

function turntable(canvas,id,dispose) {
  const {THREE:T,renderer,fleet}=window.__game;
  const scene=new T.Scene(),obj=fleet.model(id);
  scene.add(obj,new T.HemisphereLight(0xf2f7ff,0xadb9d6,1.7));
  for(const [x,y,z,tint,intensity] of [[4,6,1,0xffeed7,2],[-4,3,-2,0x93cdff,3],[0,2,4,0xffffff,.7]]) {
    const light=new T.DirectionalLight(tint,intensity);
    light.position.set(x,y,z);
    scene.add(light);
  }
  const box=new T.Box3().setFromObject(obj,true),size=box.getSize(new T.Vector3());
  obj.position.sub(box.getCenter(new T.Vector3()));
  const distance=Math.max(size.z*1.44,size.x*1.44,size.y*2.8);
  const w=canvas.width=960,h=canvas.height=528;
  const cam=new T.PerspectiveCamera(28,w/h,.05,300);
  const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace});
  const pixels=new Uint8Array(w*h*4),ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h);
  let angle=.9,frame=0,start;
  function paint() {
    frame=0;
    const original=renderer.getRenderTarget(),color=renderer.getClearColor(new T.Color());
    const alpha=renderer.getClearAlpha(),auto=renderer.autoClear;
    try {
      cam.position.set(Math.sin(angle),.31,Math.cos(angle)).normalize().multiplyScalar(distance);
      cam.lookAt(0,0,0);
      renderer.autoClear=true;
      renderer.setRenderTarget(target);
      renderer.setClearColor(0,0);
      renderer.clear();
      renderer.render(scene,cam);
      readTarget(renderer,target,w,h,pixels);
      for(let i=0;i<h;i++) image.data.set(pixels.subarray(i*w*4,(i+1)*w*4),(h-i-1)*w*4);
      ctx.putImageData(image,0,0);
      canvas.hidden=false;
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
    dispose(obj);
  };
}

export { turntable };
