import {surveyYaw} from './stops.js';
import {createFrontages} from './frontages.js';
export {default as entrances} from './entrances.js';
export function createPalaceGuide({THREE:T,scene,st,P,heightAt,surfaceAt,keys,blocked},routes,tours,RingGeometry,entries,mainTours,sideTours,loadFence){
  const updateFrontages=createFrontages(T,scene,heightAt,routes,entries,loadFence);
  const ids=Object.keys(tours), distance=([x,z])=>Math.hypot(x-P.x,z-P.z);
  const panel=document.createElement('aside');
  panel.id='palace-guide';
  panel.hidden=true;
  panel.innerHTML=`<style>
    #palace-guide{position:fixed;z-index:12;top:max(155px,env(safe-area-inset-top));right:16px;
      width:min(300px,calc(100vw - 24px));font:var(--body-type,14px)/1.5 var(--task-font,system-ui);
      color:var(--task-text,white);text-shadow:none;pointer-events:none;text-align:left;word-break:keep-all}
    #palace-guide[hidden],#palace-guide [hidden]{display:none!important}
    #palace-guide button{font:700 var(--control-type,14px)/1.25 var(--task-font,system-ui);color:inherit;
      background:#24364a;border:1px solid #ffffff28;border-radius:12px;min-height:var(--control-size,36px);
      min-width:var(--control-size,36px);padding:6px 10px;cursor:pointer;touch-action:manipulation}
    #palace-guide button:hover{filter:brightness(1.25)}
    #palace-guide .card,#palace-guide .invite{pointer-events:auto;background:var(--task-bg,#0d1929);box-shadow:var(--task-shadow);
      border:1px solid #e4c68366;border-radius:16px;padding:10px 12px}
    #palace-guide .invite{float:right;color:#ffe2a6;min-height:44px}
    #palace-guide header,#palace-guide footer,#palace-guide .line{display:flex;gap:6px;align-items:center}
    #palace-guide header{font-size:12px;color:#ffdf9d}
    #palace-guide strong{flex:1}
    #palace-guide .line{margin:5px 0;font-size:16px}
    #palace-guide .dir{display:inline-block;color:#ffdb88;font-size:21px;line-height:1}
    #palace-guide .leg{color:#acdfff;font-size:13px}
    #palace-guide p{margin:6px 0 10px;line-height:1.55;color:#e2edf7}
    #palace-guide footer button{flex:1}
    #palace-guide .go{background:#ffdb91;color:#162433}
    #palace-guide progress{width:100%;height:5px;accent-color:#f5c364;display:block;margin:5px 0}
    @media(max-width:720px){#palace-guide{top:max(139px,env(safe-area-inset-top));right:8px;width:min(270px,calc(100vw - 16px));font-size:13px}
      #palace-guide .card{padding:7px 9px}#palace-guide button{min-height:44px;min-width:44px}
      #palace-guide:not([data-open]){width:calc(100vw - 136px)}}
    @media(max-height:540px){#palace-guide .card{max-height:46vh;overflow:auto}}
    #palace-guide .auto{width:100%;margin-top:6px;background:#175454}
    #palace-guide .auto[aria-pressed=true]{background:#733c26}
    @media(max-height:540px){#palace-guide{top:78px;right:105px}}
    @media(min-height:541px){body:not(.mb-touch):has(#ui-coach.open) #palace-guide{top:198px}}
    @media(max-height:540px){
      body:not(.mb-touch):has(#ui-coach.open) #palace-guide{
        top:198px;top:max(198px,anchor(--palace-coach bottom) + 8px);bottom:8px}
      body:not(.mb-touch):has(#ui-coach.open) #palace-guide[data-open]{display:flex;flex-direction:column}}
    /* Keep the first steps and tour independently tappable. Let swipes and
       movement pass through the empty part of the tour's column. */
    #ui-coach.open{anchor-name:--palace-coach}
    body.mb-touch #palace-guide[data-open]{display:flex;flex-direction:column}
    body.mb-touch #palace-guide .card{max-height:none;overflow:auto;overscroll-behavior:contain}
    body.mb-touch #palace-guide button{min-height:44px;min-width:44px}
    body.mb-port #palace-guide{
      top:max(139px,calc(var(--follow-y,0px) + 6px));right:calc(8px + var(--mb-r));
      bottom:calc(162px + var(--mb-b))}
    /* A paused lesson is mounted with display:none. Without a fallback the
       missing anchor puts the invitation across the ticket button. */
    body.mb-port:has(#ui-coach.open) #palace-guide{
      top:calc(var(--mb-stack,148px) + var(--mb-nav,0px) + 108px);
      top:calc(anchor(--palace-coach bottom,150px) + 8px)}
    body.mb-land #palace-guide{
      top:calc(66px + var(--mb-t));right:calc(162px + var(--mb-r));
      bottom:calc(8px + var(--mb-b));width:min(300px,100vw - 300px - var(--mb-l) - var(--mb-r))}
    body.mb-land:has(#ui-coach.open) #palace-guide{
      bottom:calc(96px + var(--mb-b));bottom:calc(anchor(--palace-coach top,var(--mb-b)) + 8px)}
    @media(max-height:700px) and (max-width:960px){
      body #palace-guide .card{padding:5px 9px;--source-gap:2px}
      body #palace-guide :is(progress,.line){margin:2px 0}
      body #palace-guide p{margin:2px 0 4px}
      body #palace-guide .notes:has(.go[hidden]):has(.aim:not([hidden])){
        display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.65fr);column-gap:6px}
      body #palace-guide .notes :is(p,a){grid-column:1/-1}
      body #palace-guide .notes button{padding-inline:6px}
      body #palace-guide .notes:has(.go[hidden]) .auto{margin:0}
    }
    @media(max-height:610px) and (max-width:720px){
      body:not(.mb-land) #palace-guide .card{
        display:grid;grid-template-columns:minmax(0,1fr) 44px 44px;column-gap:6px}
      body:not(.mb-land) #palace-guide header{display:contents}
      body:not(.mb-land) #palace-guide .fold{grid-area:1/2/3}
      body:not(.mb-land) #palace-guide .quit{grid-area:1/3/3}
      body:not(.mb-land) #palace-guide .line{grid-area:2/1;font-size:14px;margin:0}
      body:not(.mb-land) #palace-guide :is(progress,.notes){grid-column:1/-1}
    }
    @media(max-height:350px){
      body:not(.mb-touch) #palace-guide .notes:has(.go[hidden]) p{order:1;margin-top:6px}
      body:not(.mb-touch) #palace-guide .notes:has(.go[hidden]) a{order:2}
    }
    @media(max-width:800px){
      body.mb-land:has(#ui-coach.open) #palace-guide{
        top:calc(148px + var(--mb-t));top:calc(anchor(--palace-coach bottom,calc(58px + var(--mb-t))) + 8px);
        bottom:calc(8px + var(--mb-b))}
    }
  </style><button class="invite"></button><div class="card" hidden>
    <header><strong></strong><button class="fold">−</button><button class="quit">×</button></header>
    <progress></progress><div class="line"><span class="dir">↑</span><strong></strong><span class="leg"></span></div>
    <div class="notes"><p aria-live="polite"></p><footer><button class="aim"></button><button class="go"></button></footer><button class="auto"></button><a style="display:block;color:inherit;font-size:12px;margin-top:var(--source-gap,6px)" target="_blank" rel="noopener" href="https://digital.khs.go.kr/heritage/catalog.do?index=1&order=1">3D 자료 출처 / 국가유산청 ↗</a></div></div>`;

  const el=q=>panel.querySelector(q), invite=el('.invite'), card=el('.card');
  const put=(q,s)=>{const n=el(q);if(n.textContent!==s)n.textContent=s;};
  for(const evt of ['pointerdown','mousedown','touchstart','click','wheel'])panel.addEventListener(evt,e=>e.stopPropagation());
  const bead=new T.InstancedMesh(new RingGeometry(.135,.30,24).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xffcc67,side:T.DoubleSide,transparent:true,opacity:1,toneMapped:false,depthWrite:false}),14);
  bead.frustumCulled=false;
  bead.visible=false;
  const matrix=new T.Matrix4();
  document.body.append(panel);
  scene.add(bead);
  let lastX=P.x,lastZ=P.z;
  let active='',near='',muted='',step=0,point=0,collapsed=false,reading=false,clock=0,lang=0,scan=0;
  const say=(ko,en)=>lang?en:ko;
  let auto=false,stall=0,bestDistance=Infinity;
  function pause(){auto=false;stall=0;bestDistance=Infinity;}
  window.addEventListener('blur',pause);
  document.addEventListener('visibilitychange',pause);
  el('.auto').onclick=()=>{
    if(auto){pause();render();return;}
    if(reading)advance();
    if(!active||reading)return;
    auto=true;stall=0;bestDistance=Infinity;aim();render();
  };
  function close(){
    pause();
    muted=active;active='';panel.hidden=true;bead.visible=false;panel.removeAttribute('data-open');
  }
  el('.quit').onclick=close;
  el('.fold').onclick=()=>{collapsed=!collapsed;render();};
  // Positive yaw turns toward the west. These are viewing angles, never position changes.
  const viewYaw={...surveyYaw,gyeongbokgung:-.04,changdeokgung:.11,changgyeonggung:1.6388,
    deoksugung:.214,gyeonghuigung:.56264,seokjojeon:.017,taeryeongjeon:.56264,
    buyongji:1.2,chundangji:0,gyeonghoeru:1.54,geumcheon:1.54};
  function lookAtStop(){
    st.camYaw=viewYaw[active];
    st.camPitch=active in mainTours ? -.13 : .065;
  }
  function aim(){
    if(reading && step===tours[active][2].length-1){lookAtStop();return;}
    const path=routes[active], q=path[Math.min(point+(reading?1:0),path.length-1)];
    if(distance(q)>.5)st.camYaw=Math.atan2(P.x-q[0],P.z-q[1]);
    st.camPitch=.14;
  }
  el('.aim').onclick=aim;
  function advance(){
    const stops=tours[active][2];
    if(step===stops.length-1){close();return;}
    step++;point++;reading=false;
    render();
  }
  el('.go').onclick=advance;
  invite.onclick=()=>{
    if(!near)return;
    active=near;step=point=0;collapsed=reading=false;muted='';
    // Join a tour already in progress at the closest point on its route.
    const path=routes[active];
    for(let i=1;i<path.length;i++)if(distance(path[i])<distance(path[point]))point=i;
    if(distance(path[0])<5)point=0;
    step=tours[active][2].findIndex(s=>s[0]>=point);
    panel.setAttribute('data-open','');render();
  };
  function render(){
    if(!active)return;
    const [ko,en,stops]=tours[active],path=routes[active],stop=stops[step];
    invite.hidden=true;
    panel.hidden=false;card.hidden=false;
    while(point<stop[0] && distance(path[point])<(auto ? .48 : 3.25)){point++;bestDistance=Infinity;stall=0;}
    const d=distance(path[point]);
    if(!reading && point===stop[0] && d<(auto ? .48 : active.startsWith('survey-')&&step>0 ? 1.2 : 5)){
      if(auto && step===stops.length-1)lookAtStop();
      pause();reading=true;collapsed=false;
    }
    if(reading && step<stops.length-1 && d>7 && distance(path[point+1])<distanceBetween(path[point],path[point+1])){
      advance();return;
    }
    const last=step===stops.length-1 && reading;
    el('.notes a').href=active.startsWith('survey-')?'https://www.data.go.kr/data/'+active.slice(7)+'/fileData.do':'https://digital.khs.go.kr/heritage/catalog.do?index=1&order=1';
    put('.notes a',say('3D 자료 출처 / 국가유산청 ↗','3D source / Korea Heritage Service ↗'));
    put('header strong',say(ko,en)+'  /  '+(step+1)+' / '+stops.length);
    put('.line strong',stop[1+lang]);
    put('.fold',collapsed?'+':'−');
    el('.fold').ariaLabel=collapsed?say('펼치기','Expand'):say('접기','Collapse');
    el('.quit').ariaLabel=say('투어 종료','End tour');
    el('progress').max=stops.length;el('progress').value=step+Number(reading);
    el('.notes').hidden=collapsed;
    el('.go').hidden=!reading;
    el('.aim').hidden=auto;
    el('.auto').hidden=last;
    el('.auto').setAttribute('aria-pressed',String(auto));
    put('.auto',auto?say('걷기 중지','Stop walking'):say('다음 지점까지 자동 걷기','Walk to next stop'));
    panel.dataset.walking=String(auto);
    put('.aim',last?say('관람 방향','View site'):say('방향 보기','Face route'));
    put('.go',last?say('투어 완료','Finish'):say('다음 장소','Next stop'));
    put('p',reading?stop[3+lang]:auto?say('이동 키를 누르면 직접 걸을 수 있습니다.','Move to take control.'):say('금빛 길 표시를 따라 걸어가세요.','Follow the gold markers on foot.'));
    const q=path[point],dx=q[0]-P.x,dz=q[1]-P.z;
    put('.leg',reading?say('도착','Here'):Math.ceil(d)+' m'+(point<stop[0]?say(' 경유',' via'):''));
    el('.dir').hidden=reading;
    el('.dir').style.transform='rotate('+(st.camYaw-Math.atan2(-dx,-dz))+'rad)';
    bead.visible=!reading;
    if(!reading){
      bead.count=Math.min(14,Math.ceil(d/1.9));
      for(let i=0;i<bead.count;i++){
        const f=Math.min(1,(i+1)*1.9/d),x=P.x+dx*f,z=P.z+dz*f;
        const y=surfaceAt(x,z,P.y+2);
        bead.setMatrixAt(i,matrix.makeTranslation(x,y+.18,z));
      }
      bead.instanceMatrix.needsUpdate=true;
    }
    panel.dataset.stop=String(step);panel.dataset.arrived=String(reading);
  }
  function distanceBetween(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);}
  // Request normal walking for one simulation step. Never alter the shared key state.
  function forward(dt){
    if(!auto)return false;
    if(!active||keys.size||st.mode!=='walk'||st.seat||st.bike||blocked()||document.hidden){
      pause();return false;
    }
    const q=routes[active][point],d=distance(q);
    if(d<.48){render();bestDistance=Infinity;return false;}
    if(d<bestDistance-.045){bestDistance=d;stall=0;}
    else stall+=dt;
    if(stall>1.35||d>160){pause();render();return false;}

    st.camYaw=Math.atan2(P.x-q[0],P.z-q[1]);
    return true;
  }
  function update(dt){
    if(Math.hypot(P.x-lastX,P.z-lastZ)>28){if(active)close();scan=0;muted='';}
    lastX=P.x;lastZ=P.z;
    clock-=dt;scan-=dt;
    if(clock>0)return;
    clock=.1;
    lang=Number(!!window.__i18n?.on);
    if(scan<=0){
      scan=.45;
      updateFrontages(P);
      let best=85;near='';
      for(const id of ids)for(const pos of routes[id]){
        const d=distance(pos);
        if(id.startsWith('survey-')&&d>10)continue;
        if(d<best && (!(id in sideTours)||d<26)){near=id;best=d;}
      }
      if(near!==muted)muted='';
      if(active && !routes[active].some(q=>distance(q)<190))close();
    }
    if(st.mode!=='walk'||st.seat||blocked()){
      pause();panel.hidden=true;bead.visible=false;return;
    }
    if(active){render();return;}
    panel.hidden=!near || near===muted;
    if(panel.hidden)return;
    card.hidden=true;invite.hidden=false;
    panel.dataset.site=near;
    put('.invite',tours[near][lang]+(near.startsWith('survey-')?say('  /  현장 투어  ›','  /  Site tour  ›'):say('  /  궁궐 투어 시작  ›','  /  Start tour  ›')));
  }
  return {update,forward};
}

export {palaceSites} from './sites.js';
