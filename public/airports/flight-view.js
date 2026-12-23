import {cabinShape,cabinMesh,flightDeckLeaf,flightDeckDoor,aisle,seats,seatNear} from './cabin.js';
import {cabinScreens,cell} from './cabin-screens.js';
import {flightDeck,PILOT_EYE} from './flight-deck.js';
import {decals} from '../app-ext/interior-kit.js';
import {flightPanel} from '../app-ext/flight-panel.js';

// Both the fleet and the scheduled service put +Z at the A321 nose. Keep
// the geometry in metres in that frame, including on the long leg to Jeju.
// The cabin counts from the front door towards the tail: z = door - cabin z.
const door=21-5.3, floor=3.45, eyeHeight=1.6;
const tr=s=>globalThis.__i18n?.tr?.(s)??s;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const moves=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
// The seat belt sign: nobody gets up during these parts of a scheduled flight.
const strapped=['roll','climb','approach','land'];

function screenMesh(T,screens) {
  const quads=decals();
  // The cabin group is mirrored front to back, so left and right change places.
  for(const [[a,b,c,d],name] of cabinShape(T,true).displays)quads.add([b,a,d,c],cell(name));
  const mesh=new T.Mesh(quads.geometry(T),new T.MeshBasicMaterial({map:screens.texture,toneMapped:false,side:T.DoubleSide}));
  mesh.name='cabin-screens';
  return mesh;
}

/** The wings, engines and tail without the fuselage around the viewer, copied from the loaded body. */
function outerParts(T,body) {
  const g=body.geometry,{position,normal,color}=g.attributes,all=g.index.array,{start,count}=g.drawRange;
  const end=Math.min(all.length,start+count),remap=new Map(),pos=[],norm=[],col=[],idx=[];
  for(let i=start;i<end;i+=3) {
    const t=[all[i],all[i+1],all[i+2]];
    if(t.every(v=>Math.abs(position.getX(v))<1.99))continue;
    for(const v of t) {
      let n=remap.get(v);
      if(n==null) {
        remap.set(v,n=pos.length/3);
        pos.push(position.getX(v),position.getY(v),position.getZ(v));
        norm.push(normal.getX(v),normal.getY(v),normal.getZ(v));
        col.push(color.getX(v),color.getY(v),color.getZ(v));
      }
      idx.push(n);
    }
  }
  const out=new T.BufferGeometry();
  out.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  out.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
  out.setAttribute('color',new T.Float32BufferAttribute(col,3));
  out.setIndex(idx);
  return out;
}

export function flightView(T,st,model,pilot,toast){
  const modes=pilot?['조종석','외부 시점']:['기내 좌석','창밖 보기','외부 시점'];
  const root=new T.Group(), cabin=new T.Group();
  root.name='flight-interior';
  cabin.position.set(0,floor,door);cabin.scale.z=-1;
  root.add(cabin);
  model.add(root);
  // at: 'deck' in the pilot's seat, 'seat' in a passenger seat, 'up' walking about.
  let mode=0,at=pilot?'deck':'seat',seat=null,started=false;
  let body,glass,wings,screens,display,deck,leaf;
  let yaw=0,pitch=0,lastYaw=st.camYaw,lastPitch=st.camPitch,lastLook=st.lastMouse;
  let phase=0,sway=0,note='',told=0;
  const me={x:0,z:0}, prompt=button();
  function button() {
    if(typeof document==='undefined'||!document.body?.append)return;
    const b=document.createElement('button');
    b.type='button';b.id='air-prompt';b.className='glass';b.hidden=true;
    b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:30;min-height:44px;padding:8px 16px;border-radius:22px;color:#fff;font:600 14px system-ui,sans-serif;white-space:nowrap;cursor:pointer';
    b.onclick=e=>{e.stopPropagation();b.blur();view.act();};
    document.body.append(b);
    return b;
  }
  function offer(text) {
    if(!prompt)return;
    // Below the instruments and the seat screen, higher when the aisle is ahead.
    prompt.style.bottom=`calc(${at==='up'?160:84}px + env(safe-area-inset-bottom,0px))`;
    const touch=document.body.classList.contains('mb-touch');
    const s=!text?'':touch?tr(text):'E  '+tr(text);
    if(s===note)return;
    note=s;prompt.textContent=s;prompt.hidden=!s;
  }
  function straighten(heading=0){
    yaw=heading;pitch=0;
    lastYaw=st.camYaw;lastPitch=st.camPitch;
  }
  function build() {
    started=true;
    if(!pilot) {
      // Keep the place where the passenger stood when the doors closed.
      const {x=.4,z=17}=st.airRide?.spot||{};
      seat=seatNear(x,z,60)||seats[0];
      me.x=0;me.z=seat.z;
    }
    if(pilot) {
      deck=flightDeck(T);root.add(deck);
      const panel=flightPanel(T,'airliner');
      if(panel){deck.add(panel);display=panel.userData.update;}
    }
    const touch=globalThis.document?.body?.classList?.contains('mb-touch');
    toast?.(tr(touch?'시점 버튼을 눌러 둘러보세요.':pilot?'C로 시점을 바꾸고, 순항 중에는 E로 일어나 기내를 걸을 수 있습니다.':'움직이면 일어나 기내를 걷고, E로 빈 좌석에 앉습니다. C는 시점입니다.'));
  }
  function furnish() {
    // The passenger cabin is only made when somebody can see it.
    if(leaf || typeof document==='undefined')return;
    screens=cabinScreens(T);
    cabin.add(cabinMesh(T,true),screenMesh(T,screens));
    const k=flightDeckLeaf();
    leaf=new T.Mesh(k.geometry(T),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
    cabin.add(leaf);
  }
  function show() {
    const inside=view.inside, rooms=inside&&at!=='deck';
    root.visible=inside;
    if(rooms)furnish();
    cabin.visible=rooms;
    if(leaf)leaf.visible=!pilot;
    if(deck)deck.visible=inside;
    if(!body){
      body=model.getObjectByName('body');
      if(!body)return; // The pack may still be loading when summoned.
      glass=model.getObjectByName('glass');
    }
    if(rooms&&!wings) {
      // The exterior has painted windows. Drop the fuselage from this
      // view, retaining the real wings, engines and moving fans.
      const material=body.material.clone();
      material.onBeforeCompile=shader=>{
        shader.vertexShader='varying float fuselageX;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nfuselageX=position.x;');
        shader.fragmentShader='varying float fuselageX;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\nif(abs(fuselageX)<1.99)discard;');
      };
      material.customProgramCacheKey=()=>'airliner-cut';
      wings=new T.Mesh(outerParts(T,body),material);
      wings.name='outer-parts';
      model.add(wings);
    }
    if(wings)wings.visible=rooms;
    body.visible=!inside;
    if(glass)glass.visible=!inside;
  }
  const say=s=>toast?.(tr(s));
  function rise() {
    if(pilot) {
      const c=st.car, high=(c.agl??0)>150;
      if(c.wrecked)return;
      if(c.fuel<=0)return say('연료가 없어 자리를 비울 수 없습니다.');
      if(high)c.auto={alt:c.pos.y,yaw:c.yaw,speed:clamp(c.speed,130,235)};
      else if((c.agl??0)>.3||Math.abs(c.speed)>.6)return say('땅에서 멈추거나 150 m보다 높이 날 때 일어날 수 있습니다.');
      else c.auto={parked:true};
      say(high?'자동 조종을 켰습니다. 고도와 방향을 지키며 날아갑니다.':'주차 브레이크를 걸었습니다.');
      me.x=0;me.z=flightDeckDoor-.35;
      at='up';straighten(Math.PI);
    } else {
      if(strapped.includes(st.airRide?.stage)) {
        if(performance.now()-told>4000){told=performance.now();say('좌석벨트 표시등이 켜져 있습니다. 잠시 뒤에 일어나세요.');}
        return;
      }
      me.x=Math.sign(seat.x)*.12;me.z=seat.z-.2;
      at='up';straighten(yaw);
    }
    mode=0;show();
  }
  function sit(where) {
    if(where==='deck'){at='deck';st.car.auto=null;say('조종석에 앉았습니다. 직접 조종합니다.');}
    else {at='seat';seat=where;toast?.(where.label+' '+tr(where.cls.name));}
    mode=0;straighten();show();
  }
  const atDeck=()=>pilot&&me.z<flightDeckDoor+.25;
  function walk(dt,keys) {
    const on=(...c)=>c.some(k=>keys.has(k))?1:0;
    const ahead=on('KeyW','ArrowUp')-on('KeyS','ArrowDown'),left=on('KeyA','ArrowLeft')-on('KeyD','ArrowRight');
    if(!ahead&&!left){phase=0;return;}
    // Aisles are walked slowly. Heading 0 looks to the nose, +x is left.
    const v=(on('ShiftLeft','ShiftRight')?2.4:1.3)/Math.hypot(ahead,left)*Math.min(dt,.1);
    const dx=(Math.sin(yaw)*ahead+Math.cos(yaw)*left)*v,dz=-(Math.cos(yaw)*ahead-Math.sin(yaw)*left)*v;
    const front=pilot?flightDeckDoor-.55:flightDeckDoor+.45;
    const steps=Math.ceil(Math.hypot(dx,dz)/.05),was=me.x+me.z;
    for(let i=0;i<steps;i++) {
      const z=me.z+dz/steps,x=me.x+dx/steps,room=aisle(z,front),here=aisle(me.z,front);
      if(Math.abs(x)<=here)me.x=x;
      // Slide around the edge of a partition instead of catching on it.
      if(room&&Math.abs(me.x)<=room)me.z=z;
      else if(room)me.x-=Math.sign(me.x)*Math.min(Math.abs(dz/steps),Math.abs(me.x)-room+.001);
    }
    if(was!==me.x+me.z)phase+=v*4.2;
    if(!pilot&&me.z<flightDeckDoor+.5&&dz<0&&performance.now()-told>5000){told=performance.now();say('조종실 문은 비행 중에 잠겨 있습니다.');}
  }
  const view={
    model,pilot,
    get inside(){return mode<modes.length-1;},
    get name(){return modes[mode];},
    get at(){return at;}, get seat(){return seat;}, get place(){return me;},
    /** True while the controls move the person instead of the aircraft. */
    get away(){return pilot&&at!=='deck';},
    next(){
      mode=(mode+1)%modes.length;
      if(at!=='deck'&&mode===1&&!pilot&&at==='up')mode=2; // no window to lean to in the aisle
      if(pilot&&!this.inside){
        st.camDist=Math.max(55,st.camDist||0);
        st.camYaw=st.car.yaw;st.camPitch=.27;
      }
      straighten(at==='up'?yaw:0);show();
      say(at==='up'&&this.inside?'기내':this.name);
    },
    /** E: get up, sit down here, or go back to the controls. */
    act(){
      if(!started||!this.inside)return false;
      if(at!=='up')rise();
      else if(atDeck())sit('deck');
      else {
        const s=seatNear(me.x,me.z,.95);
        if(s)sit(s);
      }
      return true;
    },
    /** Once a frame before the aircraft moves. */
    step(dt,keys){
      if(!started)return;
      if(pilot&&at!=='deck'&&(st.car.fuel<=0||st.car.wrecked)) {
        say('경보가 울려 조종석으로 돌아왔습니다.');
        at='deck';st.car.auto=null;mode=0;straighten();show();
      }
      // Before the take-off run and the approach everybody is belted in again.
      if(!pilot&&at==='up'&&strapped.includes(st.airRide?.stage)) {
        seat=seatNear(me.x,me.z,60)||seat;
        at='seat';if(mode===1)mode=0;straighten();show();
        say('좌석벨트 표시등이 켜져 가까운 좌석에 앉았습니다.');
      }
      if(!this.inside)return;
      if(at==='up')walk(dt,keys);
      else if(at==='seat'&&moves.some(k=>keys.has(k)))rise();
    },
    apply(camera,target,dt){
      if(!started){build();show();}
      if(!body)show();
      const near=at==='up'&&this.inside&&(atDeck()?'조종석에 앉기':seatNear(me.x,me.z,.95)?.cls.sit);
      offer(!this.inside?'':at==='deck'?(st.car.agl>150||st.car.agl<.3&&Math.abs(st.car.speed)<.6?'일어나기':''):at==='seat'?'일어나기':
        near||'');
      if(!this.inside)return;
      const night=globalThis.__game?.env?.tod==='night';
      for(const o of cabin.children)if(o.material.vertexColors)o.material.color.setScalar(night ? .55:1.45);
      deck?.userData.light(night);
      if(deck?.visible)display?.(st.car,dt);
      if(cabin.visible&&screens) {
        const ride=st.airRide;
        screens.update({run:ride?.run,from:ride?.field,left:ride&&!ride.manual?ride.route.duration-ride.elapsed:null,total:ride?.route.duration,
          pos:st.airRide?st.pos:st.car.pos,speed:pilot?st.car.speed:0,stage:ride?.stage},dt);
      }
      // Only a drag turns the head. Taxiway alignment can change camYaw
      // when handing control to the pilot without any user input.
      if(st.lastMouse!==lastLook){
        const free=at==='up';
        yaw+=st.camYaw-lastYaw||0;
        yaw=free?Math.atan2(Math.sin(yaw),Math.cos(yaw)):clamp(yaw,-2.1,2.1);
        pitch=clamp(pitch+(st.camPitch-lastPitch||0),-1,free?1:.9);
        lastLook=st.lastMouse;
      }
      lastYaw=st.camYaw;lastPitch=st.camPitch;
      let h=yaw,p=pitch;
      if(at==='deck'){
        camera.position.set(...PILOT_EYE);
        p+=.3;
      }else if(at==='up'){
        sway+=(Math.sin(phase)*.018-sway)*Math.min(1,dt*14);
        camera.position.set(me.x,floor+eyeHeight+sway,door-me.z);
        p+=.12;
      }else{
        const [x,y,z]=seat.eye;
        if(mode===0){
          camera.position.set(x,floor+y,door-z);
          h-=seat.side*.1;p+=.12;
        }else{
          // Lean over to the nearest window on this side.
          const wz=1.45+Math.round((z-.3-1.45)/.533)*.533;
          camera.position.set(seat.side*1.42,floor+1.06,door-wz);
          h+=seat.side*1.42;p+=.2;
        }
      }
      target.set(Math.sin(h)*Math.cos(p),-Math.sin(p),Math.cos(h)*Math.cos(p)).add(camera.position);
      model.updateWorldMatrix(true,false);
      camera.position.applyMatrix4(model.matrixWorld);
      target.applyMatrix4(model.matrixWorld);
      camera.up.set(0,1,0).transformDirection(model.matrixWorld);
    },
    dispose(){
      prompt?.remove();
      if(st.car)st.car.auto=null;
      if(body){mode=modes.length-1;show();}
      if(wings){wings.removeFromParent();wings.geometry.dispose();wings.material.dispose();}
      root.removeFromParent();
      root.traverse(o=>{
        if(!o.isMesh)return;
        o.geometry.dispose();o.material.map?.dispose();o.material.dispose();
      });
      screens?.texture.dispose();
    }
  };
  return view;
}
