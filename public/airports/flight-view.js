import {outerParts} from './window-view.js';
import {cabinPrompt,targetSeat} from './seats.js';
import {cabinShape,cabinMesh,flightDeckLeaf,flightDeckDoor,aisle,seats,seatNear} from './cabin.js';
import {beltOn,cabinScreens,cell} from './cabin-screens.js';
import {flightDeck,PILOT_EYE} from './flight-deck.js';
import {flightPanel} from '../app-ext/flight-panel.js';

// Both the fleet and the scheduled service put +Z at the A321 nose. Keep
// the geometry in metres in that frame, including on the long leg to Jeju.
// The cabin counts from the front door towards the tail: z = door - cabin z.
const door=21-5.3, floor=3.45, eyeHeight=1.6;
const tr=s=>globalThis.__i18n?.tr?.(s)??s;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const pressed=(keys,a,b)=>keys.has(a)||keys.has(b)?1:0;
const forward=keys=>pressed(keys,'KeyW','ArrowUp');
const backward=keys=>pressed(keys,'KeyS','ArrowDown');
const leftward=keys=>pressed(keys,'KeyA','ArrowLeft');
const rightward=keys=>pressed(keys,'KeyD','ArrowRight');


// The cabin is mirrored front to back. Write the corners in reversed
// pairs directly into the final buffers, without a new quad per seat.
function screenGeometry(T,displays){
  const n=displays.length;
  const position=new Float32Array(n*12),uv=new Float32Array(n*8);
  const index=n*4>65535?new Uint32Array(n*6):new Uint16Array(n*6);
  for(let i=0;i<n;i++){
    const quad=displays[i][0],rect=cell(displays[i][1]);
    for(let j=0;j<4;j++){
      const point=quad[j^1],p=i*12+j*3;
      position[p]=point[0];
      position[p+1]=point[1];
      position[p+2]=point[2];
    }
    const u=i*8;
    uv[u]=uv[u+6]=rect[0];
    uv[u+2]=uv[u+4]=rect[2];
    uv[u+1]=uv[u+3]=1-rect[3];
    uv[u+5]=uv[u+7]=1-rect[1];
    const k=i*6,v=i*4;
    index[k]=index[k+3]=v;
    index[k+1]=v+1;
    index[k+2]=index[k+4]=v+2;
    index[k+5]=v+3;
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(position,3));
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
  geometry.setIndex(new T.BufferAttribute(index,1));
  return geometry;
}

function screenMesh(T,screens) {
  const {displays}=cabinShape(T,true);
  const mesh=new T.Mesh(screenGeometry(T,displays),new T.MeshBasicMaterial({map:screens.texture,toneMapped:false,side:T.DoubleSide}));
  mesh.name='cabin-screens';
  return mesh;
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
  let body,glass,wings,screens,display,deck,leaf,wingStart,wingCount,wingSource;
  let yaw=0,pitch=0,lastYaw=st.camYaw,lastPitch=st.camPitch,lastLook=st.lastMouse;
  let phase=0,sway=0,told=0;
  const plan=(pilot?st.airPilot:st.airRide)?.seats;
  const me={x:0,z:0}, prompt=cabinPrompt(choice=>view.act(choice),plan);
  const nearby=()=>targetSeat(me.x,me.z,yaw,plan);
  function straighten(heading=0){
    yaw=heading;pitch=0;
    lastYaw=st.camYaw;lastPitch=st.camPitch;
  }
  function build() {
    started=true;
    if(!pilot) {
      // Keep the place where the passenger stood when the doors closed.
      const {x=.4,z=17}=st.airRide?.spot||{};
      seat=plan?.mine||seatNear(x,z,60)||seats[0];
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
    const range=body.cabinRange||body.geometry.drawRange;
    // Before the first exterior draw the cabin needs private vertices.
    // Reuse the rendered body's buffers even if its LOD didn't change.
    const source=body.userData.sharedGeo&&range.drawn;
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
    }else if(rooms&&(wingStart!==range.start||wingCount!==range.count||wingSource!==source)){
      const previous=wings.geometry;
      wings.geometry=outerParts(T,body);
      previous.dispose();
    }
    if(rooms){
      wingSource=source;
      wingStart=range.start;
      wingCount=range.count;
    }
    if(wings)wings.visible=rooms;
    body.visible=!inside;
    if(glass)glass.visible=!inside;
  }
  const say=s=>toast?.(tr(s));
  function rise() {
    if(at==='deck') {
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
      if(!pilot&&beltOn(st.airRide?.stage)) {
        if(performance.now()-told>4000){told=performance.now();say('좌석벨트 표시등이 켜져 있습니다. 잠시 뒤에 일어나세요.');}
        return;
      }
      plan?.release();
      me.x=Math.sign(seat.x)*.12;me.z=seat.z-.2;
      at='up';straighten(yaw);
    }
    mode=0;show();
  }
  function sit(where) {
    if(where==='deck'){at='deck';st.car.auto=null;say('조종석에 앉았습니다. 직접 조종합니다.');}
    else {
      if(plan&&!plan.choose(where))return;
      at='seat';seat=where;
      toast?.(where.label+' '+tr(where.cls.name));
    }
    mode=0;straighten();show();
  }
  const atDeck=()=>pilot&&me.z<flightDeckDoor+.25;
  function securePassenger(){
    if(pilot||at!=='up'||!beltOn(st.airRide?.stage))return;
    seat=plan?.nearest(me.x,me.z)||seatNear(me.x,me.z,60)||seat;
    at='seat';if(mode===1)mode=0;straighten();show();
    say('좌석벨트 표시등이 켜져 가까운 좌석에 앉았습니다.');
  }
  function walk(dt,keys) {
    const ahead=forward(keys)-backward(keys),left=leftward(keys)-rightward(keys);
    if(!ahead&&!left){phase=0;return;}
    // Aisles are walked slowly. Heading 0 looks to the nose, +x is left.
    const v=(pressed(keys,'ShiftLeft','ShiftRight')?2.4:1.3)/Math.hypot(ahead,left)*Math.min(dt,.1);
    const dx=(Math.sin(yaw)*ahead+Math.cos(yaw)*left)*v,dz=-(Math.cos(yaw)*ahead-Math.sin(yaw)*left)*v;
    const front=pilot?flightDeckDoor-.55:flightDeckDoor+.45;
    const steps=Math.ceil(Math.hypot(dx,dz)/.05),startX=me.x,startZ=me.z;
    for(let i=0;i<steps;i++) {
      const z=me.z+dz/steps,x=me.x+dx/steps,room=aisle(z,front),here=aisle(me.z,front);
      if(Math.abs(x)<=here)me.x=x;
      // Slide around the edge of a partition instead of catching on it.
      if(room&&Math.abs(me.x)<=room)me.z=z;
      else if(room)me.x-=Math.sign(me.x)*Math.min(Math.abs(dz/steps),Math.abs(me.x)-room+.001);
    }
    // A diagonal stride can change both coordinates but leave their sum unchanged.
    if(me.x!==startX||me.z!==startZ)phase+=v*4.2;
    if(!pilot&&me.z<flightDeckDoor+.5&&dz<0&&performance.now()-told>5000){told=performance.now();say('조종실 문은 비행 중에 잠겨 있습니다.');}
  }
  const view={
    model,pilot,
    get inside(){return mode<modes.length-1;},
    get cabin(){return mode===0&&at!=='deck';},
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
    act(choice){
      if(!started||!this.inside)return false;
      if(at!=='up')rise();
      else if(atDeck())sit('deck');
      else {
        const s=nearby();
        if(s&&(!choice||s.row===choice.row&&s.side===choice.side))sit(choice||s);
      }
      return true;
    },
    /** Once a frame before the aircraft moves. */
    step(dt,keys){
      if(!started)return;
      if(at==='seat'&&plan?.mine)seat=plan.mine;
      if(pilot&&at!=='deck'&&(st.car.fuel<=0||st.car.wrecked)) {
        plan?.release();
        say('경보가 울려 조종석으로 돌아왔습니다.');
        at='deck';st.car.auto=null;mode=0;straighten();show();
      }
      // Before the take-off run and the approach everybody is belted in again.
      securePassenger();
      if(!this.inside)return;
      if(at==='up')walk(dt,keys);
      else if(at==='seat'&&(forward(keys)||backward(keys)||leftward(keys)||rightward(keys)))rise();
    },
    apply(camera,target,dt){
      if(!started){build();show();}
      // The trip can enter takeoff or approach between input and this draw.
      securePassenger();
      if(!body)show();
      const near=at==='up'&&this.inside&&!atDeck()?nearby():null;
      const locked=!pilot&&at==='seat'&&beltOn(st.airRide?.stage);
      prompt?.offer(!this.inside?'':locked?'좌석벨트 착용 중':at==='deck'?(st.car.agl>150||st.car.agl<.3&&Math.abs(st.car.speed)<.6?'일어나기':''):at==='seat'?'일어나기':
        atDeck()?'조종석에 앉기':near?.cls.sit,at==='up',near,me.z,locked);
      if(!this.inside)return;
      const night=globalThis.__game?.env?.tod==='night';
      for(const o of cabin.children)if(o.material.vertexColors)o.material.color.setScalar(night ? .55:1.45);
      deck?.userData.light(night);
      if(deck?.visible)display?.(st.car,dt);
      if(cabin.visible&&screens) {
        const ride=st.airRide;
        screens.update(ride,ride?st.pos:st.car.pos,pilot?st.car.speed:0,dt);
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
      prompt?.dispose();
      if(st.car)st.car.auto=null;
      if(body){mode=modes.length-1;show();}
      if(wings){wings.removeFromParent();wings.geometry.dispose();wings.material.dispose();}
      root.removeFromParent();
      root.traverse(o=>{
        if(!o.isMesh)return;
        o.geometry.dispose();o.material.map?.dispose();o.material.dispose();
      });
    }
  };
  return view;
}
