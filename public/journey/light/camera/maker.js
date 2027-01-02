import {el,button} from '../dom.js';
import {inspect,examples,encode,decode,rigCopy,alter,lenses,openings,heights,colours} from './train.js';

const descriptions={
  empty:['렌즈가 없어서 광선이 퍼져요.','No glass. The rays spread apart.'],
  parallel:['나가는 광선이 평행합니다.','Outgoing rays are parallel.'],
  virtual:['마지막 렌즈에서 나온 빛이 퍼져 허상이 생겨요.','Diverging rays form a virtual image.'],
  before:['스크린보다 앞에서 만나요.','The rays meet before the screen.'],
  beyond:['스크린보다 뒤에서 만나요.','The rays meet beyond the screen.'],
  blocked:['모든 렌즈를 지나는 광선 다발이 없어요.','No bundle crosses all the apertures.'],
  focused:['스크린 위에 선명한 상이 생겼어요.','The rays focus on the screen.']
};
const cm=x=>Number(x.toFixed(2))+' cm';
const positions=Array.from({length:20},(_,i)=>(i+1)*5);

function diagram(canvas,rig,r) {
  const c=canvas.getContext('2d');
  c.save();
  c.scale(2,2);
  c.fillStyle='#0b1424';
  c.fillRect(0,0,720,300);
  const x=n=>35+n*6.5;
  const y=h=>135-12*h;
  function line(a,h,b,k,color,width=1) {
    c.beginPath();
    c.lineWidth=width;
    c.strokeStyle=color;
    c.moveTo(x(a),y(h));
    c.lineTo(x(b),y(k));
    c.stroke();
  }
  c.font='bold 18px system-ui';
  c.textAlign='center';
  for(const station of [0,...positions]) {
    line(station,-9,station,9,'#213751');
    if(station%10===0) {
      c.fillStyle='#b3c3d9';
      c.fillText(station,x(station),280);
    }
  }
  line(0,0,100,0,'#91a5b6');
  line(0,0,0,rig.height,'#ffcd7e',6);
  line(rig.screen,-9,rig.screen,9,'#e7eaff',4);
  for(const [i,l] of rig.glass.entries()) {
    const color=colours[i];
    c.fillStyle=color;
    c.fillText(i+1,x(l.at),24);
    for(const sign of [-1,1]) {
      line(l.at,sign*l.r,l.at,sign*9,'#506079',5);
      line(l.at,0,l.at,sign*l.r,color,3);
      const tip=l.f>0?l.r:l.r-0.9;
      const base=l.f>0?l.r-0.9:l.r;
      for(const direction of [-1,1]) line(l.at,sign*tip,l.at+direction,sign*base,color,2);
    }
  }
  c.save();
  c.beginPath();
  c.rect(0,25,720,225);
  c.clip();
  for(const ray of r.rays) {
    ray.points.slice(1).forEach((point,i)=>{
      const prev=ray.points[i];
      line(prev.x,prev.h,point.x,point.h,'#ffda85af',1.8);
    });
  }
  if(['focused','before'].includes(r.kind)) {
    line(r.x,0,r.x,r.h,'#83f0dc',4);
    c.beginPath();
    c.arc(x(r.x),y(r.h),6,0,2*Math.PI);
    c.fillStyle='#83f0dc';
    c.fill();
  }
  c.restore();
  c.restore();
}

function report(parent,rig,t) {
  const r=inspect(rig);
  parent.replaceChildren();
  const image=el(parent,'canvas');
  image.width=1440;
  image.height=600;
  image.setAttribute('role','img');
  image.style.width='100%';
  image.setAttribute('aria-label',t(descriptions[r.kind]));
  diagram(image,rig,r);
  const info=el(parent,'div');
  info.setAttribute('role','status');
  el(info,'h3',r.kind==='focused'?'lw-pass':'',t(descriptions[r.kind]));
  if(r.spot!==null) el(info,'p','',t(['스크린에서 빛이 퍼진 폭','Bundle width on screen'])+' '+cm(r.spot));
  if(Number.isFinite(r.x)&&r.kind!=='empty') {
    el(info,'p','',t(['상이 맺히는 위치와 높이','Image position and height'])+' '+cm(r.x)+' / '+cm(r.h));
    const aligned=Math.round(r.x/5)*5;
    if(aligned>Math.max(rig.glass.at(-1).at,10) && aligned<=100 && aligned!==rig.screen) {
      return aligned;
    }
  }
  return null;
}

export function mount({root,t,restore,save,tools,notify}) {
  let rig=decode(restore?.current) || rigCopy(examples[0]);
  let held=decode(restore?.held);
  const history=[];
  el(root,'p','muted',t(['노란 물체와 흰 스크린 사이에 렌즈를 네 장까지 놓으세요. 화살표가 바깥을 향하면 볼록렌즈입니다.',
    'Place up to four lenses between the yellow object and the white screen. Outward arrows mark converging lenses.']));
  const wrap=el(root,'div','lw-columns');
  const display=el(wrap,'section');
  const view=el(display,'div');
  const snaps=el(display,'div','row');
  const compare=el(display,'div');
  const panel=el(wrap,'section','panel');
  const options=el(panel,'div');
  const menu=el(panel,'div','row lw-actions');
  const add=button(menu,t(['렌즈 한 장 추가','Add one lens']),()=>change({key:'add'}),'primary');
  const undo=button(menu,t(['한 단계 전으로','Undo adjustment']),()=>{
    if(history.length) {
      rig=history.pop();
      render(true);
    }
  });
  const presets=el(panel,'details');
  el(presets,'summary','',t(['광학 실험 예시','Optical examples']));
  const shelf=el(presets,'div','row');
  examples.forEach(ex=>button(shelf,t(ex.name),()=>commit(rigCopy(ex))));
  const share=el(panel,'div','lw-share');
  el(share,'label','',t(['렌즈 설계 코드','Lens design code'])).htmlFor='lw-design';
  const input=el(share,'input');
  input.id='lw-design';
  input.spellcheck=false;
  input.maxLength=40;
  const actions=el(share,'div','row');
  button(actions,t(['코드 선택','Select code']),()=>{input.focus();input.select()});
  button(actions,t(['설계 불러오기','Load design']),()=>{
    const next=decode(input.value);
    if(!next) return notify(t(['렌즈 설계 코드를 확인하세요.','Check the lens design code.']));
    commit(next);
    notify(t(['렌즈 배치를 불러왔어요.','Lens configuration loaded.']));
  });
  el(display,'p','muted',t(['한 점에서 출발한 광선의 근축 모형입니다. 거리 눈금은 cm입니다. 렌즈의 두께와 색수차는 생략하며 큰 각도에서는 오차가 커집니다.',
    'Paraxial model of rays from one point. Scale in cm. Lens thickness and chromatic aberration are omitted. Large angles are less accurate.']));

  function commit(next) {
    if(next===rig) return;
    history.push(rig);
    if(history.length>60) history.shift();
    rig=next;
    render(true);
  }
  function change(action) {
    commit(alter(rig,action));
  }
  function control(parent,label,key,values,current,i) {
    const row=el(parent,'div','row');
    const id='lw-lens-'+key+'-'+(i??'base');
    el(row,'label','',label).htmlFor=id;
    const select=el(row,'select');
    select.id=id;
    for(const v of values) el(select,'option','',cm(v)).value=String(v);
    select.value=String(current);
    select.onchange=()=>change({key,i,value:Number(select.value)});
  }
  function render(persist=false) {
    const previous=document.activeElement?.id;
    const near=report(view,rig,t);
    snaps.replaceChildren();
    if(near!==null) button(snaps,t(['가까운 눈금으로 스크린 옮기기','Slide screen to nearest mark'])+' '+cm(near),
      ()=>change({key:'screen',value:near}));
    button(snaps,t(['비교용으로 고정','Pin for comparison']),()=>{held=rig;render(true)});
    compare.replaceChildren();
    if(held) {
      el(compare,'h3','',t(['고정한 광선도','Pinned rays']));
      report(el(compare,'div'),held,t);
      const a=el(compare,'div','row');
      button(a,t(['고정한 배치 쓰기','Use pinned rig']),()=>commit(held));
      button(a,t(['고정 해제','Unpin']),()=>{held=null;render(true)});
    }
    options.replaceChildren();
    control(options,t(['물체 높이','Object height']),'height',heights,rig.height);
    control(options,t(['스크린 위치','Screen position']),'screen',
      positions.filter(v=>v>=15 && v>(rig.glass.at(-1)?.at??0)),rig.screen);
    for(const [i,l] of rig.glass.entries()) {
      const section=el(options,'div','lw-path');
      const name=t(['렌즈 번호','Lens number'])+' '+(i+1);
      const heading=el(section,'h3','',name);
      heading.style.color=colours[i];
      heading.style.marginTop='18px';
      const allowed=positions.filter(v=>v>(rig.glass[i-1]?.at??0) && v<(rig.glass[i+1]?.at??rig.screen));
      control(section,t(['렌즈 위치','Lens position']),'at',allowed,l.at,i);
      control(section,t(['초점 거리','Focal length']),'f',lenses,l.f,i);
      control(section,t(['구경 반지름','Aperture radius']),'r',openings,l.r,i);
      button(section,t(['이 렌즈 빼기','Remove lens']),()=>change({key:'remove',i}),'lw-link')
        .setAttribute('aria-label',name+' / '+t(['이 렌즈 빼기','Remove lens']));
    }
    undo.disabled=!history.length;
    add.disabled=alter(rig,{key:'add'})===rig;
    input.value=encode(rig);
    if(persist) save({current:input.value,held:held?encode(held):null});
    if(previous?.startsWith('lw-lens-')) document.getElementById(previous)?.focus({preventScroll:true});
  }
  tools.step=()=>{if(add.disabled) presets.open=true;else add.click()};
  render();
}
