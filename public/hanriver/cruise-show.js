// Original 16-bar swing duet. Audio and gestures share the voyage clock.
const beat=.625, tau=2*Math.PI;
const {sin,cos,exp}=Math;
const bars=[
  [38,53,57,60,64],[43,53,59,62,69],[36,52,55,59,62],[45,55,61,64,70],
  [38,53,57,60,64],[43,53,59,62,69],[40,55,59,62,66],[45,55,60,64,69],
  [41,53,57,60,64],[46,56,62,65,69],[40,55,59,62,66],[45,55,61,64,70],
  [38,53,57,60,64],[43,53,59,62,69],[36,52,55,59,62],[45,55,61,64,70]
];
const tune=[
  [0,64,65,69,72],[71,69,67,62,65],[64,0,62,64,67],[69,70,69,64,61],
  [62,65,69,72,76],[74,71,67,0,65],[67,71,74,71,67],[64,0,0,62,64],
  [65,69,72,76,72],[74,72,68,65,62],[59,62,67,71,74],[73,70,69,0,64],
  [65,69,72,69,65],[62,65,69,71,74],[72,0,67,64,62],[61,0,0,0,0]
];
const rhythm=[0,1,1.63,2.63,3.63];
export function createMusic(rate){
  const out=new Float32Array(rate*beat*4*bars.length);
  function note(start,key,length,lead,gain){
    const offset=Math.round(start*beat*rate),duration=length*beat;
    const freq=tau*440*2**((key-69)/12);
    let phase=0;
    for(let i=0;i<duration*rate;i++){
      const t=i/rate;
      phase+=freq/rate*(lead?1-.016*exp(-45*t)+.003*sin(32*t):1);
      const env=Math.min(1,t/(lead?.048:.008),(duration-t)/.065);
      const tone=lead?(sin(phase)+.42*sin(phase*2)+.23*sin(phase*3)+.088*sin(phase*4))*(.86+.1*sin(t*31)):
        sin(phase)*exp(-2.7*t)+.38*sin(phase*2.002)*exp(-5*t)+.17*sin(phase*3.009)*exp(-9*t);
      out[(offset+i)%out.length]+=env*gain*tone;
    }
  }
  bars.forEach(([root,...keys],i)=>{
    const b=i*4;
    note(b,root,1.87,false,.18);note(b+2,root+7,1.7,false,.135);
    for(const k of keys){
      note(b,k,1.44,false,.064);
      note(b+1.63,k,.63,false,.036);
      note(b+2.63,k,1.04,false,.048);
    }
    tune[i].forEach((k,j)=>{
      if(k)note(b+rhythm[j],k,(rhythm[j+1]??4)-rhythm[j]-.025,true,.14);
    });
  });
  const delay=Math.round(rate*.183);
  for(let i=delay;i<out.length;i++)out[i]+=.13*out[i-delay];
  return out;
}

function sound(){
  let ctx,volume,source,buffer,origin,button,muted=false,lastGain;
  function stop(){
    source?.stop();source=null;
    button?.remove();button=null;
  }
  function visibility(){
    if(globalThis.document?.hidden)stop();
  }
  function unlock(){
    if(!globalThis.AudioContext)return;
    try{
      if(!ctx){
        ctx=new AudioContext();
        volume=ctx.createGain();volume.connect(ctx.destination);
        globalThis.document?.addEventListener?.('visibilitychange',visibility);
      }
      ctx.resume().catch(()=>{});
    }catch{} // The voyage remains playable without an audio output.
  }
  function update(t,playing,deck){
    if(!ctx||!volume)return;
    if(!playing||globalThis.document?.hidden){
      stop();return;
    }
    if(!buffer){
      const data=createMusic(24000);
      buffer=ctx.createBuffer(1,data.length,24000);
      buffer.copyToChannel(data,0);
    }
    if(!button&&globalThis.document?.body){
      button=document.createElement('button');
      if(button.style){
        button.style.cssText='position:fixed;right:14px;bottom:29%;z-index:44;border:1px solid #ffde95;background:#102a40ed;color:white;border-radius:20px;font:bold 13px system-ui;padding:8px 12px;cursor:pointer';
        const label=()=>button.textContent=muted?'♪ 공연 소리 켜기':'♪ 공연 소리 끄기';
        label();
        button.onclick=()=>{muted=!muted;unlock();label();button.blur();};
        document.body.append(button);
      }else button=null;
    }
    if(source&&Math.abs(ctx.currentTime-origin-t)>.35){source.stop();source=null;}
    if(!source){
      origin=ctx.currentTime-t;
      source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;
      source.connect(volume);source.start(0,t%buffer.duration);
    }
    const gain=muted?0:deck?.09:.58;
    if(gain!==lastGain)volume.gain.setTargetAtTime(gain,ctx.currentTime,.15);
    lastGain=gain;
  }
  return {unlock,update,dispose(){
    stop();globalThis.document?.removeEventListener?.('visibilitychange',visibility);
    ctx?.close();ctx=null;
  }};
}

export function createShow(T,scene,tools,ship){
  const {batch,figure,tube,shapes,block}=tools;
  const audio=sound(),meshes=[],local=new T.Matrix4(),up=new T.Vector3(0,1,0);
  function part(name,paint){
    const m=batch(T,scene,'live-'+name,paint);
    m.matrixAutoUpdate=false;m.visible=false;meshes.push(m);return m;
  }
  function place(m,parent,angle,x,y,z){
    m.matrix.multiplyMatrices(parent,local.makeRotationY(angle).setPosition(x,y,z));
    m.matrixWorldNeedsUpdate=true;
  }
  const clerk=part('counter',g=>figure(g,3,false));
  function musician(keys){
    const mesh=part(keys?'keys':'sax',g=>{
      figure(g,keys?1:0,keys?'chair':false,false,true);
      const {oval}=shapes(g),gold=0xf3b94b;
      const pipe=(a,b,r,c=gold,end=r)=>tube(g,a,b,r,end,c,[0,0],12);
      for(const s of [-1,1]){
        const a=keys?[s*.15,1.078,.028]:[s*.18,1.335,.025];
        const b=keys?[s*.215,.88,.215]:[s*.23,1.073,.146];
        const c=keys?[s*.185,.947,.509]:[s*.045,1.185-s*.106,.298+s*.032];
        const shirt=keys?0xe3d3b9:0x285568,skin=keys?0xf2c29d:0xd89d77;
        oval(a,.08,.08,.08,shirt);pipe(a,b,.079,shirt,.061);
        oval(b,.063,.063,.063,shirt);pipe(b,c,.057,shirt,.036);
        oval(c,.05,.036,.056,skin);
        for(let j=-2;j<=2;j++){
          const [x,y,z]=c;
          const end=keys?[x+j*.016,y-.032,z+.076]:[x-s*.032,y+j*.014,z+.046];
          pipe(c,end,.011,skin,.008);
        }
      }
      if(keys)return;
      pipe([0,1.51,.115],[0,1.48,.229],.014,0x202531,.022);
      pipe([0,1.48,.229],[0,1.39,.266],.023);
      pipe([0,1.39,.266],[0,.89,.387],.026,gold,.047);
      for(let i=0;i<9;i++)oval([-.032,1.33-i*.042,.303+i*.01],.016,.016,.016,0xffedbb);
      for(let i=0;i<12;i++){
        const pt=j=>[0,.89-.085*sin(j*Math.PI/12),.472-.085*cos(j*Math.PI/12)];
        pipe(pt(i),pt(i+1),.048);
      }
      pipe([0,.89,.557],[0,1.025,.607],.048,gold,.111);
      pipe([0,1.025,.607],[0,1.03,.609],.115,0xffdf84);
      oval([0,1.004,.602],.096,.026,.092,0x874017);
    });
    const pos=mesh.geometry.attributes.position,base=pos.array.slice();
    return (visible,t)=>{
      mesh.visible=visible;
      if(!visible)return;
      const pulse=t*tau,bar=Math.floor(t/4)%bars.length;
      const idx=rhythm.findLastIndex(u=>u<=t%4);
      const playing=!!tune[bar][idx];
      const sway=.046*sin(pulse/4),lift=.019*cos(pulse);
      const hand=.07*sin(pulse/2)+.042*sin(pulse*2);
      for(let i=0;i<base.length;i+=3){
        const x=base[i],y=base[i+1],z=base[i+2];
        const reach=keys?Math.max(0,Math.min(1,(z-.215)*3.3))*Math.max(0,Math.min(1,(y-.75)*9)):0;
        const weight=Math.max(0,y-.74);
        pos.array[i]=x+weight*sway+reach*hand;
        pos.array[i+1]=y+lift*weight+reach*(.02+.024*sin(pulse*2+x*18));
        pos.array[i+2]=z+weight*(keys?.045*sin(pulse/2):playing?.033*cos(pulse/2):-.056);
      }
      pos.needsUpdate=true;
      place(mesh,ship.matrixWorld,-Math.PI/2,keys?9.86:9.12,1.914,keys?-.65:.57);
    };
  }
  const players=[musician(true),musician(false)];
  const bulbs=part('lights',g=>{
    for(let j=-4;j<=4;j++)shapes(g).oval([8.44,4.174,j*.54],.105,.064,.107,j%2?0xffcb7c:0x73d8ff);
  });
  const treats=['lemon','coffee','bun','popcorn'].map((name,i)=>part(name,g=>{
    const {oval}=shapes(g);
    const ring=(y,h,r,d,c)=>tube(g,[0,y,0],[0,y+h,0],r,d,c,[0,0],24);
    const cream=0xfff3d6;
    if(i===2){
      oval([0,.05,0],.104,.081,.09,0xdb8937,[0,0],20);
      for(let j=-1;j<=1;j++)oval([j*.048,.107-Math.abs(j)*.013,0],.016,.023,.055,0xffce87);
      ring(-.07,.104,.06,.099,cream);
    }else{
      const r=i===3?.099:.067,col=[0xf8b834,0x834b31,0,0xb52935][i];
      ring(-.112,.206,.052,r,col);ring(-.034,.057,.068,r+.001,cream);
      ring(.09,.012,r+.003,r+.003,cream);
      oval([0,.096,0],r,.008,r,i===3?cream:col,[0,0],24);
      if(i===3){
        for(let j=0;j<47;j++){
          const d=.012*Math.sqrt(j);
          oval([d*sin(j*2.4),.16-d*.53,d*cos(j*2.4)],.021,.021,.022,j%2?cream:0xffce67);
        }
      }else{
        for(let j=0;j<6;j++)block(g,.039*sin(j*1.05),.097,.039*cos(j*1.05),.027,.022,.027,0xffe6bd);
        tube(g,[0,.1,0],[-.048,.235,0],.006,.006,0x1b807e);
      }
    }
    tube(g,[.265,-.276,.16],[.109,-.072,.016],.075,.054,0x24415b);
    oval([.086,-.051,.011],.06,.085,.054,0xeab391);
    for(let j=0;j<4;j++)oval([.047,-.088+.026*j,.052],.058,.015,.022,0xf6c19a);
  }));
  const view=new T.Matrix4(),scale=new T.Vector3();
  return {meshes,unlock:audio.unlock,dispose:audio.dispose,
    update(time,near,playing,aboard,deck){
      audio.update(time,playing&&aboard,deck);
      clerk.visible=near;bulbs.visible=near&&playing;
      if(near)place(clerk,ship.matrixWorld,Math.PI,3.46,1.67,2.52);
      if(bulbs.visible){
        bulbs.material.emissive.setRGB(.49+.35*sin(time*tau/beat),.21,.43+.36*cos(time*tau/beat));
        place(bulbs,ship.matrixWorld,0,0,0,0);
      }
      for(const animate of players)animate(near&&playing,time/beat);
    },
    hold(item,progress,camera,target){
      for(const m of treats)m.visible=false;
      if(!item)return;
      const m=treats[item.index];m.visible=true;
      const lift=Math.sin(Math.PI*progress);
      view.lookAt(camera.position,target,up).setPosition(camera.position);
      place(m,view,0,.27-.207*lift,-.233+.131*lift,-.631+.24*lift);
      m.matrix.multiply(local.makeRotationX(-lift*.38));
      m.matrix.scale(scale.setScalar(1-Math.max(0,progress-.8)*5));
    }
  };
}
