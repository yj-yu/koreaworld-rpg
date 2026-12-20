// A small, independent object viewer. Only the open exhibition owns a context.
// The world keeps its existing renderer, camera, lights and day/night state.
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const degrees=180/Math.PI;
const styles=`
#kr-exhibit {
  --ink:#edf3ed; --faint:#b2c5c4; --mint:#94e1cb; --dark:#14212a; --rule:#365058;
  width:min(1120px,96vw); height:min(705px,93vh); height:min(705px,93dvh);
  max-width:none; max-height:none; border:1px solid #45616a; margin:auto; padding:0;
  background:#102029; color:var(--ink); border-radius:17px; overflow:hidden;
  box-shadow:0 16px 60px #02090d80; font:14px/1.54 system-ui,sans-serif;
}
#kr-exhibit[open] { display:grid; grid-template-rows:auto minmax(0,1fr) }
#kr-exhibit::backdrop { background:rgb(2 9 14 / .84) }
#kr-exhibit * { box-sizing:border-box }
#kr-exhibit :is(h2,p) { margin:0; word-break:keep-all; overflow-wrap:anywhere; text-wrap:pretty }
#kr-exhibit :is(button,select) {
  color:inherit; font:inherit; font-weight:650; cursor:pointer;
  background:#203540; border:1px solid #405d66; border-radius:10px;
  min-height:42px; min-width:42px; margin:0; padding:7px 11px; touch-action:manipulation;
}
#kr-exhibit :is(button,select):enabled:hover { background:#304b59; border-color:#65bcac }
#kr-exhibit button:disabled { opacity:.38; cursor:auto }
#kr-exhibit :focus-visible { outline:2px solid var(--mint); outline-offset:-3px }
#kr-exhibit header { display:flex; align-items:center; gap:13px; border-bottom:1px solid var(--rule); padding:12px 16px 12px 22px }
#kr-exhibit header span { color:var(--mint); font-weight:700; flex-shrink:0; letter-spacing:.04em }
#kr-exhibit h2 { font-size:19px; font-weight:650; line-height:1.33; flex:1 }
#kr-exhibit button.close { border-color:transparent; background-color:transparent; padding:9px; display:grid; place-items:center }
#kr-exhibit .body { display:grid; grid-template-columns:minmax(0,1fr) clamp(288px,30vw,340px); min-height:0 }
#kr-exhibit .object { min-height:0; min-width:0; position:relative; background:var(--dark) }
#kr-exhibit canvas { display:block; position:absolute; inset:0; width:100%; height:100%; touch-action:none; cursor:grab }
#kr-exhibit canvas:active { cursor:grabbing }
#kr-exhibit .feedback { position:absolute; inset:25% 7% auto; max-width:34em; margin:auto; text-align:center; pointer-events:none }
#kr-exhibit .scale {
  position:absolute; left:50%; bottom:16px; transform:translateX(-50%);
  display:flex; align-items:center; padding:3px; gap:3px; background:rgb(7 17 22 / .75); border-radius:15px;
}
#kr-exhibit .scale[hidden] { display:none }
#kr-exhibit .scale button { display:flex; align-items:center; justify-content:center; gap:6px; padding:6px 9px; white-space:nowrap; font-size:13px }
#kr-exhibit svg { width:21px; height:21px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round }
#kr-exhibit .page { padding:22px; overflow-y:auto; border-left:1px solid var(--rule); overscroll-behavior:contain; scrollbar-color:#537379 transparent }
#kr-exhibit .pages { display:grid; gap:8px; grid-template-columns:1fr 1fr; margin-bottom:17px }
#kr-exhibit .pages select { grid-column:1/-1; width:100%; min-width:0; background:#153936; border-color:#438474; color:var(--mint); text-overflow:ellipsis }
#kr-exhibit .pages button { font-size:13px }
#kr-exhibit .note { font-size:16px; line-height:1.63 }
#kr-exhibit .credit { color:var(--faint); margin-top:17px; border-top:1px solid var(--rule); padding-top:14px }
#kr-exhibit .hint { font-size:12px; color:#94b9bc; margin-top:20px }
@media (max-width:740px) and (min-height:520px), (max-width:529px) {
  #kr-exhibit { width:96vw; height:94vh; height:94dvh }
  #kr-exhibit .body { grid-template-columns:1fr; grid-template-rows:45% 55% }
  #kr-exhibit header { padding:8px 9px 8px 14px }
  #kr-exhibit header span { display:none }
  #kr-exhibit h2 { font-size:16px }
  #kr-exhibit .page { border-left:0; border-top:1px solid var(--rule); padding:13px 16px }
  #kr-exhibit .pages { margin-bottom:11px; gap:6px }
  #kr-exhibit .credit { margin-top:10px; padding-top:10px }
  #kr-exhibit .note { font-size:15px }
  #kr-exhibit .hint { margin-top:10px }
  #kr-exhibit .scale { bottom:5px }
}
@media (max-height:519px) and (min-width:530px) {
  #kr-exhibit { width:98vw; height:97vh; height:97dvh; border-radius:10px }
  #kr-exhibit .body { grid-template-columns:minmax(0,1fr) clamp(215px,38vw,300px) }
  #kr-exhibit .page { padding:9px 13px }
  #kr-exhibit header { padding:3px 10px 3px 13px }
  #kr-exhibit h2 { font-size:16px }
  #kr-exhibit .pages { margin-bottom:10px; gap:5px }
  #kr-exhibit .scale { bottom:5px }
  #kr-exhibit .note { font-size:14px }
  #kr-exhibit .credit { font-size:13px; padding-top:9px; margin-top:9px }
}
`;

// Restore every visibility flag before applying the next cutaway. A particular
// mesh can appear hidden initially and still have visible children of its own.
function controls(T,study,cam,area,paint) {
  const initial=new Map(), pointers=new Map();
  study.root.traverse(o=>{if(o.name)initial.set(o,o.visible);});
  const focus=new T.Vector3(), ray=new T.Vector3(), at={radius:1,theta:0,phi:0};
  let view,look,span,zoom,shiftX,shiftY;
  const redraw=()=>{
    const aspect=area.clientWidth/(area.clientHeight||1);
    if(!view||!aspect)return;
    cam.aspect=aspect;
    const vfov=Math.tan((view.fov||44)*.5/degrees);
    // Keep the composition on narrow screens. FOV zoom keeps the eye outside
    // the artifact. Walk-in views keep the eye fixed at their chosen position.
    cam.fov=clamp(2*degrees*Math.atan(vfov*clamp(1.45/aspect,1,look?1.58:2.5)/zoom),7,104);
    // A shifted projection keeps the camera outside the object and the
    // sightline inside a chamber. Never pan beyond the original frame.
    const w=area.clientWidth,h=area.clientHeight;
    const travel=Math.max(0,zoom-1)/2;
    shiftX=clamp(shiftX,-travel,travel);
    shiftY=clamp(shiftY,-travel,travel);
    if(shiftX||shiftY)cam.setViewOffset(w,h,shiftX*w,shiftY*h,w,h);
    else if(cam.view?.enabled)cam.clearViewOffset();
    else cam.updateProjectionMatrix();
    ray.setFromSphericalCoords(at.radius,at.phi,at.theta);
    if(look){
      cam.position.copy(focus);
      cam.lookAt(ray.add(focus));
    }else{
      cam.position.copy(focus).add(ray);
      cam.lookAt(focus);
    }
    paint(zoom);
  };
  const reset=(next=view)=>{
    view=next;
    look=view.mode==='look';
    focus.fromArray(look?view.position:view.target);
    ray.fromArray(look?view.target:view.position).sub(focus);
    at.radius=ray.length();
    at.theta=Math.atan2(ray.x,ray.z);
    at.phi=Math.acos(clamp(ray.y/at.radius,-1,1));
    zoom=1;
    shiftX=shiftY=0;
    pointers.clear();
    for(const [o,visible] of initial)o.visible=visible&&!view.hide?.includes(o.name);
    redraw();
  };
  const magnify=(factor,x=0,y=0)=>{
    const next=clamp(zoom*factor,.65,4.75);
    shiftX=(shiftX+x)*next/zoom-x;
    shiftY=(shiftY+y)*next/zoom-y;
    zoom=next;
    redraw();
  };
  const pan=(x,y)=>{shiftX-=x;shiftY-=y;redraw();};
  const offset=(x,y)=>{
    const box=area.getBoundingClientRect();
    return [(x-box.x)/box.width-.5,(y-box.y)/box.height-.5];
  };
  const turn=(dx,dy)=>{
    const sign=look?1:-1;
    at.theta+=sign*dx;
    at.phi=clamp(at.phi-dy,.009,Math.PI-.009);
    redraw();
  };
  const separation=()=>{
    const [a,b]=pointers.values();
    return Math.hypot(a[0]-b[0],a[1]-b[1]);
  };
  area.onpointerdown=e=>{
    if((e.button!==0&&e.button!==2)||pointers.size>=2)return;
    area.focus({preventScroll:true});
    area.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,[e.clientX,e.clientY,e.button===2]);
    if(pointers.size===2)span=separation();
  };
  area.onpointermove=e=>{
    const p=pointers.get(e.pointerId);
    if(!p)return;
    const x=e.clientX-p[0],y=e.clientY-p[1];
    p[0]=e.clientX;p[1]=e.clientY;
    if(pointers.size===2){
      const d=separation();
      const [a,b]=pointers.values();
      if(span>4&&d>4){
        const centre=offset((a[0]+b[0])/2,(a[1]+b[1])/2);
        shiftX-=x*.5/area.clientWidth;
        shiftY-=y*.5/area.clientHeight;
        magnify(d/span,...centre);
      }
      span=d;
    }else if(p[2]||e.shiftKey){
      pan(x/area.clientWidth,y/area.clientHeight);
    }else{
      const k=(look?1.18:2.95)/(Math.min(area.clientHeight,area.clientWidth)*zoom);
      turn(x*k,y*k);
    }
  };
  area.onlostpointercapture=area.onpointercancel=area.onpointerup=e=>{pointers.delete(e.pointerId);};
  area.oncontextmenu=e=>e.preventDefault();
  area.addEventListener('wheel',e=>{
    e.preventDefault();
    e.stopPropagation();
    magnify(Math.exp(-.0017*clamp(e.deltaY*(e.deltaMode?20:1),-170,170)),...offset(e.clientX,e.clientY));
  },{passive:false});
  area.onkeydown=e=>{
    const step=.135/zoom;
    if(e.shiftKey&&e.key.startsWith('Arrow')){
      pan(e.key==='ArrowLeft'?-.09:e.key==='ArrowRight'?.09:0,
          e.key==='ArrowUp'?-.09:e.key==='ArrowDown'?.09:0);
      e.preventDefault();
      return;
    }
    switch(e.key){
      case 'ArrowLeft':turn(-step,0);break;
      case 'ArrowRight':turn(step,0);break;
      case 'ArrowUp':turn(0,-step);break;
      case 'ArrowDown':turn(0,step);break;
      case '+':case '=':magnify(1.21);break;
      case '-':magnify(.826);break;
      case 'Home':case '0':reset();break;
      default:return;
    }
    e.preventDefault();
  };
  return {reset,redraw,magnify};
}

function release(root,renderer){
  const items=new Set();
  root?.traverse(o=>{
    if(o.geometry)items.add(o.geometry);
    const list=Array.isArray(o.material)?o.material:[o.material];
    for(const m of list)if(m&&!items.has(m)){
      for(const v of Object.values(m))if(v?.isTexture)items.add(v);
      items.add(m);
    }
  });
  for(const item of items)item.dispose();
  renderer?.dispose();
  renderer?.forceContextLoss();
}

export async function openStudy(doc,T,file,title,trigger){
  if(doc.getElementById('kr-exhibit'))return;
  const dialog=doc.createElement('dialog');
  const lang=doc.documentElement.lang==='en'?1:0;
  const pick=pair=>pair[lang]||pair[0];
  const element=(host,tag,cls='',text='')=>{
    const node=doc.createElement(tag);
    if(cls)node.className=cls;
    if(text)node.textContent=text;
    host.append(node);
    return node;
  };
  const button=(host,words,cls,handler,path='',show=true)=>{
    const label=pick(words);
    const b=element(host,'button',cls);
    b.type='button';
    b.title=label;
    b.setAttribute('aria-label',label);
    if(path){
      const ns='http://www.w3.org/2000/svg';
      const icon=doc.createElementNS(ns,'svg'),line=doc.createElementNS(ns,'path');
      icon.setAttribute('aria-hidden','true');
      icon.setAttribute('viewBox','0 0 24 24');
      line.setAttribute('d',path);
      icon.append(line);
      b.append(icon);
    }
    if(show)b.append(label);
    b.onclick=handler;
    return b;
  };

  dialog.id='kr-exhibit';
  dialog.setAttribute('aria-labelledby','kr-exhibit-title');
  element(dialog,'style','',styles);
  const head=element(dialog,'header');
  element(head,'span','',pick(['입체 전시','3D gallery']));
  element(head,'h2','',pick(title)).id='kr-exhibit-title';
  const exit=button(head,['닫기','Close'],'close',()=>dialog.close(),'M6 6L18 18M6 18L18 6',false);
  const body=element(dialog,'div','body');
  const object=element(body,'div','object');
  const feedback=element(object,'p','feedback');
  feedback.setAttribute('role','status');
  feedback.textContent=pick(['입체 복원도를 불러오는 중입니다.','Loading the 3D reconstruction.']);
  const scale=element(object,'div','scale');
  scale.hidden=true;
  const side=element(body,'div','page');

  let root,renderer,observer,job=0;
  const parent=trigger.closest('dialog');
  const host=doc.defaultView;
  // The normal loop keeps its clock current. Give its frame to the
  // exhibit while the world is obscured, only on a solo visit.
  const hold=()=>{};
  const resume=()=>{if(host.__loopHook===hold)host.__loopHook=null;};
  const close=()=>dialog.close();
  // A close event is queued. A quick change of exhibit can reopen the
  // same place dialog with a new trigger before the old event arrives.
  const parentClosed=()=>{if(!parent.open||!trigger.isConnected)close();};
  const unmount=()=>{
    observer?.disconnect();
    renderer?.domElement.removeEventListener('webglcontextlost',fail);
    cancelAnimationFrame(job);
    release(root,renderer);
    root=renderer=null;
  };
  const fail=()=>{
    if(!dialog.open)return;
    resume();
    unmount();
    object.replaceChildren(feedback);
    side.replaceChildren();
    feedback.textContent=pick(['입체 전시를 열지 못했습니다. 창을 닫고 다시 시도해 주세요.','Could not load the exhibit. Close this window and try again.']);
    exit.focus();
  };
  dialog.onclose=()=>{
    resume();
    parent?.removeEventListener('close',parentClosed);
    unmount();
    dialog.remove();
    if(trigger.isConnected&&parent?.open)trigger.focus({preventScroll:true});
  };
  dialog.onkeydown=dialog.onkeyup=e=>e.stopPropagation();
  dialog.onpointerdown=e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
  };
  doc.body.append(dialog);
  try{dialog.showModal();}catch(e){dialog.remove();throw e;}
  parent?.addEventListener('close',parentClosed);
  try{
    if(!host.__loopHook&&host.__game?.online?.status?.()?.state==='offline')host.__loopHook=hold;
    const module=await import(new URL(file,import.meta.url).href);
    // Paint the loading state even when both ES modules are already cached.
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    if(!dialog.open)return;
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(44,1,.015,600);
    renderer=new T.WebGLRenderer({antialias:true,alpha:false});
    scene.background=new T.Color(0x14212a);
    scene.add(new T.HemisphereLight(0xfff8ed,0xb4a38a,1.85));
    const key=new T.DirectionalLight(0xfff3dc,2.15);
    key.position.set(5,8,4);
    scene.add(key);
    const study=module.build(T);
    root=study.root;
    scene.add(root);
    const {views}=study;
    const canvas=renderer.domElement;
    canvas.tabIndex=0;
    canvas.setAttribute('aria-label',pick(title));
    canvas.setAttribute('aria-describedby','kr-exhibit-hint kr-exhibit-note');
    canvas.addEventListener('webglcontextlost',fail,{once:true});
    object.prepend(canvas);
    const pages=element(side,'div','pages');
    const choice=element(pages,'select');
    choice.setAttribute('aria-label',pick(['보고 싶은 부분','Choose a view']));
    views.forEach(({label},index)=>{
      element(choice,'option','',(index+1)+' / '+views.length+'   '+pick(label)).value=index;
    });
    const previous=button(pages,['이전','Previous'],'prev',()=>step(-1));
    const next=button(pages,['다음','Next'],'next',()=>step(1));
    const note=element(side,'p','note');
    note.id='kr-exhibit-note';
    note.setAttribute('aria-live','polite');
    element(side,'p','credit',pick(study.caption));
    const hint=element(side,'p','hint',pick([
      '끌거나 방향키로 돌립니다. 두 손가락이나 휠로 확대한 뒤 두 손가락으로 밀거나 Shift를 누르고 끌어 보세요.',
      'Drag or use the arrow keys to turn. Pinch or scroll to zoom. Pan with two fingers or hold Shift and drag.'
    ]));
    hint.id='kr-exhibit-hint';
    const minus=button(scale,['축소','Zoom out'],'out',()=>control.magnify(1/1.24),'M5 12H19',false);
    button(scale,['처음 구도','Reset view'],'reset',()=>control.reset(),'M3 4V10H9M3 10A9 9 0 1 1 5 18');
    const plus=button(scale,['확대','Zoom in'],'in',()=>control.magnify(1.24),'M5 12H19M12 5V19',false);
    const schedule=zoom=>{
      minus.disabled=zoom<=.65;
      plus.disabled=zoom>=4.75;
      if(!job)job=requestAnimationFrame(()=>{
        job=0;
        if(!renderer||!dialog.open)return;
        try{
          renderer.render(scene,cam);
          feedback.textContent='';
        }catch{fail();}
      });
    };
    const control=controls(T,study,cam,canvas,schedule);
    const resize=()=>{
      const w=object.clientWidth,h=object.clientHeight;
      if(!w||!h||!renderer)return;
      renderer.setPixelRatio(Math.min(2,devicePixelRatio||1,Math.sqrt(1450000/(w*h))));
      renderer.setSize(w,h,false);
      control.redraw();
    };
    const step=amount=>{
      const i=(choice.selectedIndex+amount+views.length)%views.length;
      const view=views[i];
      choice.selectedIndex=i;
      control.reset(view);
      note.textContent=pick(view.note);
      side.scrollTop=0;
    };
    scale.hidden=false;
    choice.onchange=()=>step(0);
    choice.selectedIndex=0;
    observer=new ResizeObserver(resize);
    observer.observe(object);
    resize();
    step(0);
    canvas.focus({preventScroll:true});
  }catch{fail();}
}
