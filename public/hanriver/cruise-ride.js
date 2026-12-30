import {logSpend} from '../lib/spend-log.js';

const fare=3000,key='seoulworld-rpg.yeouido.ticket.v1';
const {sin,cos,PI,hypot,atan2}=Math;
const office=[-3517.7,4630.1],dock=[-3492,4509],angle=-.82;
const gap=(p,[x,z])=>hypot(p.x-x,p.z-z);
const gate=[dock[0]+cos(angle)*2.23+sin(angle)*61,dock[1]-sin(angle)*2.23+cos(angle)*61];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

// Each physical seat has one local pose. The picker and seated passengers
// consume this same list, so an occupied seat cannot be sold or selected.
export const rows=[-11.9,-8.8,-5.7,-2.6,3.2,6.3];
export const seats=[];
for(const [i,x] of rows.entries())for(const [j,side] of [-1,1].entries()){
  if(side===1&&x===3.2)continue; // kiosk
  for(const [k,s] of [-1,1].entries()){
    const n=i*4+j*2+k;
    seats.push({id:'1-'+(i+1)+'ABCD'[2*j+k],area:'cabin',x:x+s*.777,z:side*2.11,
      yaw:-s*PI/2,occupied:[1,4,7,9,12,15,17,20,23].includes(n)});
  }
}
for(let i=0;i<3;i++)for(let j=0;j<4;j++){
  seats.push({id:'2-'+(i+1)+'ABCD'[j],area:'deck',x:-4.68+i*2.44,
    z:[-2.43,-1.3,1.3,2.43][j],yaw:PI/2,occupied:[0,6,9].includes(i*4+j)});
}

const snacks=[
  {id:'레몬에이드',price:2500},{id:'아이스커피',price:2000},
  {id:'소금빵',price:1500},{id:'버터 팝콘',price:2000}
].map((q,index)=>({...q,index,verb:index<2?'마시기':'먹기'}));
const cost=q=>q.price.toLocaleString('ko-KR')+'원';

function seatPicker(area,select,shop=false){
  if(!globalThis.document?.createElement)return;
  const div=document.createElement('section');
  if(!div?.style)return;
  div.style.cssText='position:fixed;z-index:90;left:50%;top:42%;transform:translate(-50%,-50%);width:min(350px,86vw);max-height:66vh;overflow:auto;background:#10283df7;color:white;border:1px solid #718594;border-radius:18px;padding:16px;box-shadow:0 12px 38px #0006;font:14px system-ui;text-align:center';
  div.innerHTML='<strong>'+(area==='deck'?'2층 야외 갑판':'1층 선실')+' 좌석</strong><p style="font-size:12px;color:#c7dae2">좌현　 A　B　│　C　D　 우현<br>선미에서 선수 방향　 /　 회색은 사용 중</p>';
  if(shop)div.innerHTML='<strong>선상 카페</strong><p>게임 머니로 한 개씩 구매할 수 있어요.</p>';
  const buttons=[];
  const grid=document.createElement('div');
  grid.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);gap:5px';
  div.append(grid);
  const list=shop?snacks:seats.filter(q=>q.area===area);
  for(const seat of [...list,null]){
    const b=document.createElement('button');
    b.type='button';
    const col=seat&&!shop?'ABCD'.indexOf(seat.id.at(-1))+1:0;
    b.style.cssText='border:0;border-radius:6px;padding:9px 2px;margin:0;font:bold 13px system-ui;grid-column:'+(col||'1/-1')+';cursor:pointer';
    b.textContent=seat?seat.id+(shop?'　'+cost(seat):''):'선택 취소';
    b.disabled=!!seat?.occupied;
    b.onclick=()=>select(seat);
    grid.append(b);buttons.push(b);
  }
  const help=document.createElement('div');
  help.style.cssText='font-size:12px;margin-top:10px;color:#d2e1eb';
  help.textContent=shop?'메뉴 클릭 또는 WASD로 선택 후 E로 결제':'빈자리 클릭 또는 WASD로 선택 후 E';
  div.append(help);document.body.append(div);
  return {remove:()=>div.remove(),highlight(q){
    buttons.forEach((b,i)=>{
      b.style.background=(list[i]??null)===q?'#ffdc8b':b.disabled?'#415467':'#a8e7da';
      b.style.color=b.disabled?'#b0bcc6':'#0c2734';
    });
  }};
}

// Walk in ship coordinates so turns carry both feet and view direction.
// The aft stair opening and the seat rows use the same dimensions as the mesh.
export function createRide(ship,travel,storage,show){
  let shopping=false,item=null,eating=0,order=null;
  let ticket=false,busy=false,area='',x=0,z=0,yaw=0,clock=0,active=true;
  let panel,previous,oldPitch;
  let seated=null,menu=null,chosen=null,repeat=0,priorView=null;
  function closeMenu(){
    menu?.remove();menu=null;chosen=null;shopping=false;order=null;
  }
  function stand(st){
    if(seated&&st){
      st.camYaw=yaw+priorView.angle;st.camPitch=priorView.pitch;
    }
    seated=null;priorView=null;
  }
  function sit(st,q){
    if(!menu||!q||q.area!==area||q.occupied||!seats.includes(q))return false;
    priorView={angle:st.camYaw-yaw,pitch:st.camPitch};
    seated=q;
    st.camYaw=yaw+q.yaw+PI;st.camPitch=.045;
    closeMenu();
    return true;
  }
  function openMenu(st){
    chosen=seats.filter(q=>q.area===area&&!q.occupied).sort((a,b)=>hypot(a.x-x,a.z-z)-hypot(b.x-x,b.z-z))[0];
    menu=seatPicker(area,q=>q?sit(st,q):closeMenu())||{remove(){},highlight(){}};
    menu.highlight(chosen);repeat=0;
  }
  function cafe(st,quests,toast){
    shopping=true;chosen=snacks[0];repeat=0;
    const select=q=>{
      if(!shopping||busy||order!==select)return;
      closeMenu();
      if(!q)return;
      busy=true;
      Promise.resolve().then(quests).then(wallet=>{
        if(!active||action(st.pos)!=='cafe'||st.mode!=='walk')return;
        if(!wallet.addWon(-q.price)){toast('잔액이 부족해요. '+q.id+' 가격은 '+cost(q)+'입니다.');return;}
        item=q;
        if(storage)logSpend(q.index<2?'🥤':'🍿','선상 카페 '+q.id,q.price,Date.now(),storage);
        toast(q.id+' 구매 완료. E로 '+q.verb);
      }).catch(()=>toast('지갑을 열 수 없습니다.')).finally(()=>busy=false);
    };
    order=select;
    menu=seatPicker(area,select,true)||{remove(){},highlight(){}};
    menu.highlight(chosen);
  }
  function navigate(dt,fwd,side){
    repeat-=dt;
    if(!fwd&&!side){repeat=0;return;}
    if(repeat>0)return;
    repeat=.23;
    const list=shopping?[...snacks]:seats.filter(q=>q.area===area&&!q.occupied);
    list.push(null);
    const step=side||-fwd;
    let i=list.indexOf(chosen);
    if(!shopping&&fwd&&!side&&chosen){
      const col=chosen.id.at(-1);
      do{i=(i+step+list.length)%list.length;}while(list[i]&&list[i].id.at(-1)!==col);
    }else i=(i+step+list.length)%list.length;
    chosen=list[i];menu.highlight(chosen);
  }
  try{ticket=storage?.getItem(key)==='1';}catch{}
  function save(owned){
    ticket=owned;
    try{if(owned)storage?.setItem(key,'1');else storage?.removeItem(key);}catch{}
  }
  const onShip=()=>area==='cabin'||area==='stairs'||area==='deck';
  function release(st){
    closeMenu();stand(st);item=null;eating=0;show.hold(null);show.update(0,false,false,false,false);
    if(area&&st){st.camPitch=oldPitch;st.vy=0;}
    area='';
  }
  function action(p){
    if(area==='pier')return z<=13.7?'board':z>=58?'leave':'';
    if(onShip()){
      if(item)return eating?'eating':'consume';
      if(clock>=travel)return 'exit';
      if(shopping)return 'order';
      if(seated)return 'stand';
      if(menu)return 'choose';
      if(area==='cabin'&&Math.abs(x)<1.4&&z>1.75)return 'return';
      if(area==='cabin'&&x>1.75&&x<4.65&&z>-.38&&z<1.2)return 'cafe';
      return area==='stairs'?'':'seats';
    }
    if(gap(p,office)<6&&Math.abs(p.y-11)<4)return ticket?'transfer':'buy';
    if(gap(p,gate)<7&&Math.abs(p.y-8)<4)return ticket?'pier':'missing';
    return '';
  }
  function status(p){
    const a=action(p);
    if(busy)return '결제 중';
    if(a==='buy')return '유람선 매표소   E  승선권 구매  3,000원';
    if(a==='transfer')return '승선권 1장   E  2터미널 입구로 이동';
    if(a==='missing')return 'E  매표소로 이동  /  '+Math.round(gap(p,office))+'m';
    if(a==='pier')return '2터미널   E  승선교 진입';
    if(a==='board')return 'E  승선하기  /  대기 시간 건너뛰기';
    if(a==='order')return chosen?'E  '+chosen.id+'  '+cost(chosen)+' 구매':'E  선택 취소';
    if(a==='cafe')return '선상 카페   E  간식과 음료 주문';
    if(a==='consume')return item.id+'   E  '+item.verb;
    if(a==='eating')return item.id+(item.index<2?' 마시는 중':' 먹는 중');
    if(a==='choose')return chosen?'E  '+chosen.id+' 착석':'E  선택 취소';
    if(a==='exit')return '2터미널 도착   E  하선';
    if(area==='pier')return '승선구까지 '+Math.max(0,Math.ceil(z-13))+'m  /  W 전진'+(a==='leave'?'  /  E 육지로':'');
    if(onShip()){
      const place=area==='deck'?'2층 갑판':area==='stairs'?'계단':'1층 선실';
      const sec=Math.ceil(travel-clock);
      return place+(clock>0?'  ♫ 라이브  ':'   ')+(clock<0?'출항 '+Math.ceil(-clock)+'초 전':'귀항까지 '+Math.floor(sec/60)+'분 '+sec%60+'초')+
        (a==='return'?'   E  귀항까지 건너뛰기':seated?'   '+seated.id+'   E  일어나기':area==='stairs'?'':'   E  좌석 선택');
    }
    return ticket&&gap(p,gate)<350?'승선권 1장  /  2터미널 '+Math.round(gap(p,gate))+'m':'';
  }
  function use(st,quests,toast){
    const p=st.pos,a=action(p);
    if(busy)return true;
    if(!a)return !!area;
    if(a==='cafe')cafe(st,quests,toast);
    else if(a==='order')order(chosen);
    else if(a==='consume')eating=.001;
    else if(a==='seats')openMenu(st);
    else if(a==='choose'){if(chosen)sit(st,chosen);else closeMenu();}
    else if(a==='stand')stand(st);
    else if(a==='buy'){
      busy=true;
      Promise.resolve().then(quests).then(q=>{
        if(!active||action(p)!=='buy'||st.mode!=='walk')return;
        if(!q.addWon(-fare)){toast('잔액이 부족해요. 승선권은 3,000원입니다.');return;}
        save(true);
        if(storage)logSpend('🚢','여의도 유람선 승선권',fare,Date.now(),storage);
        toast('승선권 1장 구매 완료. 2터미널로 가세요.');
      }).catch(()=>toast('지갑을 열 수 없습니다. 다시 시도하세요.')).finally(()=>busy=false);
    }else if(a==='missing'){
      p.set(-3516.3,12,4628.65);st.camYaw=2.39;st.camPitch=.07;st.vy=0;
      toast('매표소에서 승선권을 구매하세요.');
    }else if(a==='transfer'||a==='leave'||a==='exit'){
      release(st);
      p.set(gate[0],7.72,gate[1]);st.camYaw=angle;st.vy=0;
      if(a==='exit')toast('여의도 2터미널에 도착했습니다.');
    }else if(a==='pier'){
      oldPitch=st.camPitch;st.camPitch=.08;
      area='pier';x=2.23;z=57.8;st.camYaw=angle;
    }else if(a==='board'){
      show.unlock();
      save(false);area='cabin';x=0;z=0;clock=-8;yaw=angle;
      st.camYaw=angle+PI/2;st.camPitch=.09;
      toast('뒤돌면 라이브 무대와 선상 카페가 있어요. S로 매점에 접근하세요.');
    }else if(a==='return')clock=travel;
    return true;
  }
  function move(X,Z){
    if(area==='pier'){
      x=clamp(X,.73,3.71);z=clamp(Z,11.12,59.55);return;
    }
    if(area==='stairs'){
      x=X;z=clamp(Z,-.59,.59);
      if(x>=-6)area='cabin';
      if(x<=-11)area='deck';
      return;
    }
    const below=area==='cabin';
    if(Math.abs(Z)<.61&&((below&&x>=-6&&X< -6)||(!below&&x<=-11&&X> -11))){
      area='stairs';x=X;z=Z;return;
    }
    if(X< -5.75&&X> -11.25&&Math.abs(Z)<1.1){
      if((below?x>=-6:x<=-11)&&Math.abs(Z)<.61){x=X;z=Z;}
      return;
    }
    if(below){
      if(X>7.84)return;
      if(Math.abs(Z)>1.05&&Math.abs(Z)<2.94&&rows.some(u=>Math.abs(X-u)<1.18))return;
      x=clamp(X,-13.21,10.84);z=clamp(Z,-3.15,3.15);
    }else{
      if(X>4.38&&Math.abs(Z)<3.24)return;
      if(Math.abs(Z)>.77&&Math.abs(Z)<2.93&&[-4.68,-2.24,.2].some(u=>Math.abs(X-u)<1.04))return;
      if(Math.abs(Z)>3.19&&[-12.73,-8.25,-4.1,2.5,3.61,11.79].some(u=>Math.abs(X-u)<.34))return;
      x=clamp(X,-14.04,11.77);z=clamp(Z,-3.69,3.69);
    }
  }
  function walk(st,dt,fwd,side,run,vel){
    if(!area)return false;
    const p=st.pos,pier=area==='pier',a=pier?angle:ship.rotation.y;
    if(!pier){
      const delta=atan2(sin(a-yaw),cos(a-yaw));
      st.camYaw+=delta;st.yaw+=delta;yaw=a;
    }
    if(menu)navigate(dt,fwd,side);
    if(menu||seated)fwd=side=0;
    const heading=st.camYaw+PI-atan2(side,fwd),distance=(fwd||side)?dt*(run?4:2.35):0;
    const ox=x,oz=z;
    for(let i=0,n=Math.ceil(distance/.08);i<n;i++){
      move(x+sin(heading-a)*distance/n,z);
      move(x,z+cos(heading-a)*distance/n);
    }
    const speed=hypot(x-ox,z-oz)/Math.max(dt,.001);
    vel.set(sin(heading)*speed,0,cos(heading)*speed);
    st.vy=0;st.onGround=true;
    if(speed>.01){st.yaw=heading;st.walkPhase+=dt*speed*1.7;}
    const h=area==='stairs'?1.67+(-6-x)*.635:area==='deck'?4.845:1.67;
    if(pier)p.set(dock[0]+cos(a)*x+sin(a)*z,4.82+Math.max(0,z-17)*2.75/43,dock[1]-sin(a)*x+cos(a)*z);
    else {ship.updateMatrixWorld();p.set(seated?.x??x,h+(seated?(area==='deck'?.5:.55):0),seated?.z??z).applyMatrix4(ship.matrixWorld);}
    return true;
  }
  function view(st,camera,target){
    const p=st.pos,cp=cos(st.camPitch),eye=seated?.693:1.57;
    camera.position.set(p.x,p.y+eye,p.z);
    target.set(p.x-sin(st.camYaw)*cp,p.y+eye-sin(st.camPitch),p.z-cos(st.camYaw)*cp);
    show.hold(item,eating/2,camera,target);
  }
  return {
    get seat(){return seated?.id;},
    get selection(){return chosen?.id;},
    get area(){return area;},get ticket(){return ticket;},get aboard(){return onShip();},
    advance(dt,t){
      if(!onShip())return t;
      clock=Math.min(travel,clock+dt);
      if(clock>=travel&&menu)closeMenu();
      if(eating&&(eating+=dt)>=2){item=null;eating=0;show.hold(null);}
      return Math.max(0,clock);
    },
    action,status,use,walk,view,release,
    hud(text,click){
      if(previous===text)return;
      previous=text;
      if(!panel&&text){
        panel=document.createElement('button');
        panel.style.cssText='position:fixed;z-index:45;left:50%;bottom:19%;transform:translateX(-50%);max-width:90vw;padding:12px 20px;border:1px solid #fbda8e;border-radius:12px;background:#102a40ec;color:#fff;font:bold 14px system-ui;cursor:pointer;white-space:pre-wrap';
        panel.onclick=()=>{click();panel.blur();};
        document.body.append(panel);
      }
      if(panel){panel.hidden=!text;panel.textContent=text;}
    },
    dispose(){show.dispose();closeMenu();active=false;panel?.remove();}
  };
}
