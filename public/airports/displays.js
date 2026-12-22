import {monitors,cabinLength} from './cabin.js';
import {sill,jetX,elbow} from './boarding.js';
import {closes,period,schedule} from './service.js';

// One changing texture for the scanner, departure board and cabin clock.
// Leave the fixed airport/runway atlas alone during the countdown.
export function gateDisplays(T,root,stand,pt,field) {
  const {t}=stand, canvas=document.createElement('canvas');
  canvas.width=768; canvas.height=576;
  const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  const g=new T.BufferGeometry(),pos=[],uv=[],index=[];
  function panel(row,x,z,y,w) {
    const i=pos.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
      pos.push(...pt(t,t.door+x+(u-.5)*w,z,y+v*w/4));
      uv.push(u,1-(row+1-v)/3);
    }
    index.push(i,i+1,i+2,i,i+2,i+3);
  }
  panel(0,0,10.69,2.54,4.38);
  panel(1,0,-15.26,sill+2.21,5.18);
  for(const side of [-1,1])panel(1,side*2.26,-14.26,sill+.78,1.31);
  const hallIndices=index.length;
  for(const z of monitors)panel(2,jetX,elbow-z+.067,sill+1.89,1.01);
  panel(2,jetX,elbow-cabinLength+.16,sill+1.31,1.32);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(index);
  const screen=new T.Mesh(g,new T.MeshBasicMaterial({map:texture}));
  root.add(screen);

  let last;
  const tr=s=>globalThis.__i18n?.tr?.(s)??s;
  const green='#65f3c1',amber='#ffd267';
  const label=(text,x,y,size,color)=>{
    ctx.fillStyle=color;ctx.font='bold '+size+'px sans-serif';
    ctx.fillText(text,x,y,700);
  };
  stand.status=(run,state)=>{
    const {screened,checking,open,boarded,exit,manual,incoming}=state;
    // Both the seating and its monitors are behind the fuselage.
    stand.cabin.geometry.setDrawRange(0,state.inCabin?Infinity:0);
    g.setDrawRange(0,state.inCabin?Infinity:hallIndices);
    stand.security.visible=!screened;
    stand.barrier.visible=!open;
    const step=Math.min(10,Math.floor(checking/1.3*10));
    const key=[run.slot,run.left,screened,step,open,boarded,exit,manual,incoming].join('/');
    if(last===key)return;
    last=key;
    if(!boarded && !exit && run.elapsed>=closes) {
      const next=schedule(field,t,(run.start+period)*1000);
      run={...next,next:run.next};
    }
    ctx.fillStyle='#0a1b31';ctx.fillRect(0,0,768,576);
    ctx.textBaseline='middle';ctx.textAlign='left';
    for(const y of [0,192,384]){
      ctx.fillStyle=(y===0?screened:open)?green:amber;
      ctx.fillRect(0,y,13,192);
    }
    label(tr('보안검색')+'   SECURITY',36,52,53,'white');
    label(tr(screened?'통과 ↑':step?'검색 중':'게이트 안에서 잠시 정지'),36,132,39,screened?green:amber);
    ctx.fillStyle=green;ctx.fillRect(16,174,749*(screened?1:step/10),10);
    const dest=globalThis.document?.documentElement?.lang==='en'?run.dest.en:run.dest.name.replace('국제','').replace('공항','');
    const headline=run.number+'   '+dest+'   '+run.dest.code;
    const gate=exit?tr('↑ 나가는 곳'):incoming?tr('도착 준비 중'):boarded?
      tr('탑승 마감까지')+' '+run.left+'s':open?
        tr('탑승 가능합니다')+'   '+Math.ceil(closes-run.elapsed)+'s':tr('다음 탑승')+'   '+run.next+'s';
    label(exit||incoming?'01    '+field.code:'01    '+headline,36,246,52,'white');
    label(gate,36,331,39,open?green:amber);
    ctx.textAlign='right';
    if(!exit && !incoming)label(run.time,738,331,39,'white');
    ctx.textAlign='left';
    label(exit?tr('도착했습니다'):headline,36,433,48,'white');
    label(exit?tr('탑승교로 이동하세요'):tr(manual?'직접 조종':'자동 출발')+'   '+run.left+'s',36,520,52,green);
    texture.needsUpdate=true;
  };
}
