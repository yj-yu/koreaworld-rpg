import {batch} from './geometry.js';
import {cabinInterior,rowAt,monitors} from './cabin.js';

// Both the fleet and the scheduled service put +Z at the A321 nose. Keep
// the geometry in metres in that frame, including on the long leg to Jeju.
const door=21-5.3, floor=3.45;
const seat=rowAt(17), windowZ=1.45+31*.533;
const tr=s=>globalThis.__i18n?.tr?.(s)??s;
function interior(T,root,pilot,run) {
  const b=batch(T,root,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.83}));
  function box(x,z,w,l,y,h,c){
    const a=x-w/2,d=x+w/2,f=z-l/2,r=z+l/2;
    const ring=v=>[[a,v,f],[a,v,r],[d,v,r],[d,v,f]];
    const lo=ring(y),hi=ring(y+h);
    b.quad(...hi,c);b.quad(lo[3],lo[2],lo[1],lo[0],c);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      b.quad(lo[i],lo[j],hi[j],hi[i],c);
    }
  }
  if(!pilot){
    cabinInterior((x,z,w,l,y,h,c)=>box(x,door-z,w,l,y+floor,h,c),
      (x,z,y)=>[x,floor+y,door-z],b,true);
    box(1.66,door,.12,1.46,floor,1.96,0xe6e7e4);
  }else{
    const dark=0x17212c,edge=0x394856,trim=0x738492;
    // Windscreen posts, coaming, overhead switches and the centre pedestal.
    box(0,18.42,3.2,.58,3.38,.94,edge);
    box(0,18.39,3.26,.66,4.32,.06,dark);
    box(0,18.47,.068,.13,4.38,1.03,edge);
    box(0,17.91,3.22,1.55,5.24,.2,edge);
    box(0,18.63,3.22,.12,5.17,.12,dark);
    box(0,17.46,3.25,3.5,3.28,.13,dark);
    box(0,17.55,.46,1.41,3.4,.46,edge);
    for(const s of [-1,1]){
      box(s*1.44,18.46,.095,.23,4.37,1,edge);
      box(s*1.41,18.36,.043,.045,4.37,.95,dark);
      box(s*1.54,17.52,.18,1.95,3.41,.91,edge);
      box(s*1.5,17.23,.14,.12,4.32,1.02,trim);
      box(s*.64,18.117,1.24,.046,3.87,.42,dark);
      for(let i=0;i<14;i++){
        box(s*(.07+i*.086),18.095,.062,.044,4.292,.035,i%5===0?trim:dark);
        box(s*(.07+i*.086),18.011,.065,.16,5.214,.037,trim);
      }
      box(s*.075,17.77,.044,.045,3.85,.19,trim);
      box(s*.075,17.77,.12,.092,4.02,.063,dark);
    }
  }
  const mesh=b.finish();
  mesh.receiveShadow=false;
  // Cabin lights remain on at night. Reuse the trim colours in the unlit pass.
  mesh.material.emissive.setHex(0x222733);
  if(pilot)return instruments(T,root);
  if(typeof document==='undefined'||!run)return;
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=128;
  const c=canvas.getContext('2d');
  c.fillStyle='#09223e';c.fillRect(0,0,640,128);
  c.fillStyle='#effaff';c.font='bold 72px sans-serif';
  c.fillText(run.number,24,91);
  c.fillStyle='#6ce2db';c.fillText('→ '+run.dest.code,305,91);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const screen=new T.Mesh(new T.PlaneGeometry(.99,.18),new T.MeshBasicMaterial({map,toneMapped:false}));
  screen.rotation.y=Math.PI;
  const z=monitors.findLast(x=>x<seat);
  screen.position.set(0,floor+2.01,door-z-.081);
  root.add(screen);
}

// A shared display texture on the panel, updated at 10 Hz. The attitude
// indicator, speed, altitude and compass all read the live flight state.
function instruments(T,root){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  canvas.width=960;canvas.height=256;
  const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const panel=new T.Mesh(new T.PlaneGeometry(1.32,.352),new T.MeshBasicMaterial({map,toneMapped:false}));
  panel.position.set(.62,4.105,18.082);panel.rotation.y=Math.PI;
  root.add(panel);
  let time=1;
  return (car,dt)=>{
    time+=dt;
    if(time<.1)return;
    time=0;
    c.fillStyle='#141e28';c.fillRect(0,0,960,256);
    const dial=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);};
    const label=(s,x,y,size,color='#def5ff')=>{
      c.textAlign='center';c.font='bold '+size+'px monospace';c.fillStyle=color;c.fillText(s,x,y);
    };
    c.fillStyle='#030c14';
    for(const x of [8,250,492,734])c.fillRect(x,10,222,236);
    c.save();dial(361,127,99);c.clip();c.translate(361,127);
    c.rotate(-car.roll||0);c.translate(0,(car.pitch||0)*210);
    c.fillStyle='#177abc';c.fillRect(-140,-200,280,200);
    c.fillStyle='#905534';c.fillRect(-140,0,280,200);
    c.fillStyle='white';c.fillRect(-133,-2,266,4);
    for(let i=-6;i<=6;i++)c.fillRect(i%2?-20:-39,i*19,i%2?40:78,2);
    c.restore();
    c.fillStyle='#ffe364';for(const d of [-72,-5,31])c.fillRect(361+d,125,d===-5?10:41,5);
    const hdg=(Math.round(-car.yaw*180/Math.PI)%360+360)%360;
    c.strokeStyle='#45bed4';c.lineWidth=2;
    for(const r of [31,61,93]){dial(845,142,r);c.stroke();}
    c.save();c.translate(845,142);c.rotate(-hdg*Math.PI/180);
    for(let i=0;i<36;i++){c.fillRect(-1,-94,2,i%3?6:14);c.rotate(Math.PI/18);}
    label('N',0,-62,24);c.restore();
    label(String(hdg).padStart(3,'0')+'°',845,42,29);
    c.fillStyle='#81ffbe';
    c.beginPath();c.moveTo(845,118);c.lineTo(830,157);c.lineTo(845,149);c.lineTo(860,157);c.fill();
    for(const [x,title,value,unit] of [[119,'SPD',Math.round(car.speed*3.6),'KM/H'],[603,'ALT',Math.round(car.pos.y),'M']]){
      label(title,x,66,29);label(value,x,154,68,'#73ffc0');label(unit,x,215,23);
    }
    map.needsUpdate=true;
  };
}

export function flightView(T,st,model,pilot,toast){
  const modes=pilot?['조종석','외부 시점']:['기내 좌석','왼쪽 창가','오른쪽 창가','외부 시점'];
  const root=new T.Group();
  root.name='flight-interior';
  model.add(root);
  let mode=0,body,glass,skin,wings,display,started=false;
  let yaw=0,pitch=0,lastYaw=st.camYaw,lastPitch=st.camPitch,lastLook=st.lastMouse;
  const clamp=T.MathUtils.clamp;
  function reset(){
    yaw=pitch=0;
    lastYaw=st.camYaw;lastPitch=st.camPitch;
  }
  function show(inside){
    root.visible=inside;
    if(!body){
      body=model.getObjectByName('body');
      if(!body)return; // The pack may still be loading when summoned.
      glass=model.getObjectByName('glass');
      skin=body.material;
      if(!pilot){
        // The exterior has painted windows. Cut only the fuselage out of
        // this local view, retaining the real wings, engines and moving fans.
        wings=skin.clone();
        wings.onBeforeCompile=shader=>{
          shader.vertexShader='varying float fuselageX;\n'+shader.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\nfuselageX=position.x;');
          shader.fragmentShader='varying float fuselageX;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
            '#include <clipping_planes_fragment>\nif(abs(fuselageX)<1.99)discard;');
        };
      }
    }
    body.visible=!inside||!pilot;
    body.material=inside&&wings?wings:skin;
    if(glass)glass.visible=!inside;
  }
  const view={
    model,pilot,
    get inside(){return mode<modes.length-1;},
    get name(){return modes[mode];},
    next(){
      mode=(mode+1)%modes.length;
      if(pilot&&!this.inside){
        st.camDist=Math.max(55,st.camDist||0);
        st.camYaw=st.car.yaw;st.camPitch=.27;
      }
      reset();show(this.inside);
      toast?.(tr(this.name));
    },
    apply(camera,target,dt){
      if(!started){
        display=interior(T,root,pilot,st.airRide?.run);started=true;
        show(this.inside);
        const touch=globalThis.document?.body?.classList?.contains('mb-touch');
        toast?.(tr(touch?'시점 버튼을 눌러 둘러보세요.':pilot?'조종석에서 V로 시점을 바꿉니다.':'V로 창가와 기체 외부를 볼 수 있습니다.'));
      }
      if(!body)show(this.inside);
      if(!this.inside)return;
      display?.(st.car,dt);
      // Only a drag turns the head. Taxiway alignment can change camYaw
      // when handing control to the pilot without any user input.
      if(st.lastMouse!==lastLook){
        yaw=clamp(yaw+(st.camYaw-lastYaw||0),-1.18,1.18);
        pitch=clamp(pitch+(st.camPitch-lastPitch||0),-.62,.68);
        lastLook=st.lastMouse;
      }
      lastYaw=st.camYaw;lastPitch=st.camPitch;
      const side=mode===1?1:-1;
      let h=yaw,p=pitch;
      if(pilot){
        camera.position.set(.56,4.67,17.18);
        p+=.18;
      }else if(mode===0){
        camera.position.set(.5,floor+1.24,door-seat);
        h-=.31;p+=.035;
      }else{
        camera.position.set(side*1.51,floor+1.02,door-windowZ-.064);
        h+=side*1.31;p+=.25;
      }
      target.set(Math.sin(h)*Math.cos(p),-Math.sin(p),Math.cos(h)*Math.cos(p)).add(camera.position);
      model.updateWorldMatrix(true,false);
      camera.position.applyMatrix4(model.matrixWorld);
      target.applyMatrix4(model.matrixWorld);
      camera.up.set(0,1,0).transformDirection(model.matrixWorld);
    },
    dispose(){
      if(body)show(false);
      wings?.dispose();
      root.removeFromParent();
      root.traverse(o=>{
        if(!o.isMesh)return;
        o.geometry.dispose();o.material.map?.dispose();o.material.dispose();
      });
    }
  };
  return view;
}
