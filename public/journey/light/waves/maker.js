import { button, choice, node, section, named, shell, drawing, curve, line, gold, blue, mint, tag } from './ui.js';
import { styles } from './styles.js';
import { fixed, percent } from './physics.js';
import { presets, adjust, heightAt, place, push, restoreTank, vectorAt } from './tank.js';
import { poolRenderer } from './pool.js';

const poolStyles=`
.wv-room .wv-pool {display:block;width:100%;aspect-ratio:3/2;border-radius:12px;cursor:crosshair;touch-action:manipulation}
.wv-room .wv-scale {height:8px;background:linear-gradient(90deg,#5e73fa,#0a1a35,#68fad1);border-radius:5px}
.wv-room .wv-scale[data-kind=power] {background:linear-gradient(90deg,#081125,#3492c3,#ffdd95)}
`;

function meter(t,state) {
  const vector=vectorAt(state,...state.probe);
  const values=Array.from({length:121},(_,i)=>heightAt(vector,i/120));
  const scene=drawing('hero',480,100,t(['센서의 한 주기','One cycle at the probe']));
  for(let i=0;i<=4;i++) line(scene,10+i*115,5,10+i*115,95,'#576274',1,'4 4');
  line(scene,10,50,470,50,'#576274');
  curve(scene,values,10,50,460,42,mint,3);
  const cursor=line(scene,10,5,10,95,gold,2);
  return {scene,cursor};
}

function knob(t,state,index,key,name,value) {
  const caption=t(name);
  function control(sign) {
    const command=key+sign;
    const disabled=adjust(state,index,command)===state;
    return named(button(command,sign==='+'?'+':'−',disabled),caption+' '+sign);
  }
  return section('dose',control('-'),section('value',node('span','',caption),
    node('strong','',String(value))),control('+'));
}

function scale(t,intensity) {
  const ramp=section('scale');
  ramp.dataset.kind=intensity?'power':'wave';
  const ends=intensity?
    section('line',tag('0%',blue),tag('100%',gold)):
    section('line',tag('−1 '+t(['골','Trough']),blue),tag('0','#ddd'),tag('+1 '+t(['마루','Crest']),mint));
  return section('stack',ramp,ends);
}

export function mount({root,t,save,restore,notify,tools}) {
  const ui=shell(root,styles+poolStyles);
  let log=restoreTank(restore);
  if(!log) {
    log=restoreTank(null);
    notify(t(['기록을 읽지 못해 새 수조를 열었어요.','Draft unreadable. Opened a fresh tank.']));
  }
  const canvas=node('canvas','pool');
  canvas.width=720;
  canvas.height=480;
  canvas.setAttribute('role','img');
  const paint=poolRenderer(canvas);
  const height=node('b','mint'),power=node('b','gold');
  let probeChart;
  let active=0, intensity=false, cycle=0;
  let last=0, requestId=0, running=false, closed=false;
  const frame=()=>log.frames[log.cursor];

  function render() {
    const value=paint(frame(),active,cycle,intensity);
    height.textContent=t(['높이','Height'])+' '+fixed(value.height);
    power.textContent=t(['세기','Intensity'])+' '+percent(value.strength);
    probeChart.cursor.setAttribute('transform','translate('+(460*cycle)+' 0)');
  }

  function animate(time) {
    if(closed || !running || intensity) return;
    if(!last) last=time;
    const elapsed=time-last;
    if(elapsed>=40) {
      cycle=(cycle+Math.min(120,elapsed)/2400)%1;
      last=time;
      render();
    }
    requestId=requestAnimationFrame(animate);
  }

  function stop() {
    running=false;
    cancelAnimationFrame(requestId);
    last=0;
  }

  function draw(focus) {
    const state=frame();
    const {sources,probe}=state;
    const tabs=section('controls');
    sources.forEach((_,i)=>tabs.append(choice('source-'+i,'ABCD'[i],i===active)));
    tabs.append(choice('probe',t(['센서 P','Probe P']),active===-1));
    const name=active===-1?'P':'ABCD'[active];
    const point=sources[active]??probe;
    const controls=section('panel',node('strong','mint',t(['움직일 점','Point to move'])),tabs,
      node('span','help',t(['점을 고른 뒤 물결을 누르거나 X, Y 버튼으로 옮겨요. 오른쪽과 아래가 +예요.',
        'Choose a point, then tap the pool or use X and Y. Positive is right and down.'])),
      knob(t,state,active,'x',[name+' X',name+' X'],point[0]),
      knob(t,state,active,'y',[name+' Y',name+' Y'],point[1]));
    if(active>=0) {
      controls.append(knob(t,state,active,'power',['진폭','Amplitude'],point[2]),
        knob(t,state,active,'phase',['초기 위상','Starting phase'],point[3]*45+'°'));
    }
    controls.append(knob(t,state,active,'wave',['공통 파장','Shared wavelength'],state.wave),
      section('controls',button('add',t(['샘 추가','Add source']),sources.length===4),
        button('remove',t(['샘 제거','Remove source']),active<0||sources.length===1)),
      section('controls',button('undo',t(['되돌리기','Undo']),log.cursor===0),
        button('redo',t(['다시 적용','Redo']),log.cursor===log.frames.length-1)));
    const mode=section('controls',choice('wave',t(['순간 높이','Height']),!intensity),
      choice('power',t(['평균 세기','Intensity']),intensity),
      button('run',running?t(['정지','Pause']):t(['재생','Play']),intensity),
      button('tick',t(['한 칸','Step']),intensity));
    probeChart=meter(t,state);
    const readings=section('line',node('b','','P ('+probe.join(', ')+')'),height,power);
    const coordinates=sources.map(([x,y,a,p],i)=>'ABCD'[i]+' ('+x+', '+y+') '+a+' / '+(p*45)+'°');
    named(canvas,t(['물결과 센서','Waves and probe'])+' '+coordinates.join(', ')+' P '+probe.join(', '));
    const pool=section('panel',mode,canvas,scale(t,intensity),readings,probeChart.scene,
      node('span','help',t(['그래프는 P에서 한 주기 동안의 높이예요. 한 칸은 주기의 1/24이에요.',
        'The graph tracks one cycle at P. One step advances 1/24 of a cycle.'])),
      node('span','help',t(['좌표, 진폭 / 위상','Position, amplitude / phase'])+' '+coordinates.join(', ')));
    const examples=section('pair',...presets.map((example,i)=>button('preset-'+i,t(example.name))));
    const notes=section('panel',node('strong','mint',t(['실험 시작점','Starting points'])),examples,
      node('span','help',t(['고요한 축을 열고 두 샘 사이의 P를 옮겨 보세요. 반대 위상의 물결이 같은 거리를 오면 서로 지워져요.',
        'Open A quiet axis and move P between the sources. Opposite phases cancel at equal distances.'])),
      node('span','help',t(['원형 파동이 일정한 진폭으로 퍼진다고 가정해요. 벽의 반사와 거리 감쇠는 생략해요. 눈금 간격은 2예요.',
        'Circular waves keep constant amplitude. Boundary reflections and attenuation are omitted. Grid spacing is two units.'])),
      node('span','help',t(['높이는 모든 진폭의 합으로 나눠요. 세기는 그 지점에서 합성 진폭을 같은 기준으로 나눈 뒤 제곱한 비율이에요.',
        'Height is divided by the sum of source amplitudes. Intensity is the squared ratio of local amplitude to that sum.'])));
    ui.show([section('grid',pool,controls),notes],focus,'probe');
    render();
  }

  function commit(next,focus) {
    if(next!==log) {
      log=next;
      active=Math.min(active,frame().sources.length-1);
      save(log);
    }
    draw(focus);
    ui.status.textContent=height.textContent+', '+power.textContent;
  }

  function click(event) {
    if(closed) return;
    if(event.target===canvas) {
      const bounds=canvas.getBoundingClientRect();
      const x=Math.round(24*(event.clientX-bounds.left)/bounds.width-12);
      const y=Math.round(16*(event.clientY-bounds.top)/bounds.height-8);
      return commit(push(log,place(frame(),active,x,y)));
    }
    const item=event.target.closest('button[data-wave]');
    if(!item || item.disabled || !ui.body.contains(item)) return;
    const key=item.dataset.wave;
    if(key==='undo'||key==='redo') {
      return commit({...log,cursor:log.cursor+(key==='undo'?-1:1)},key);
    }
    if(key==='run') {
      if(running) stop();
      else {
        running=true;
        requestId=requestAnimationFrame(animate);
      }
    } else if(key==='tick') {
      stop();
      cycle=(cycle+1/24)%1;
    } else if(key==='wave'||key==='power') {
      intensity=key==='power';
      if(intensity) stop();
    } else if(key==='probe') {
      active=-1;
    } else if(key.startsWith('source-')) {
      active=Number(key.at(-1));
    } else {
      const next=adjust(frame(),active,key);
      if(key.startsWith('preset-')) active=0;
      if(key==='add') active=next.sources.length-1;
      return commit(push(log,next),key);
    }
    draw(key);
  }

  ui.body.addEventListener('click',click);
  tools.step=()=>{
    if(!closed) {
      ui.find('source-0').click();
      ui.find('phase+').click();
    }
  };
  draw();
  return ()=>{
    closed=true;
    stop();
    ui.body.removeEventListener('click',click);
    delete tools.step;
    ui.wrapper.remove();
  };
}
