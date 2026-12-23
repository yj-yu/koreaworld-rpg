// Pyongyang Maternity Hospital. The recessed window rows, tiled piers
// and openwork bands repeat across the ward block and the low wings.
export function paintHeritage(g,cell,lamps){
  if(!cell||cell>11)return false;
  let seed=3763+cell;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function line(x,y,u,v,w,c){
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  function ring(x,y,r,w,c){
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();
  }
  function wash(a,b){
    const c=g.createLinearGradient(0,0,0,256);
    c.addColorStop(0,a);c.addColorStop(1,b);rect(0,0,256,256,c);
  }
  if(cell===1||cell===2||cell===11){
    // Top row under a balcony. Two high panes between the lower piers.
    const top=cell!==2;
    if(!lamps)rect(0,0,256,256,top?'#b4a897':'#d6cab7');
    function bay(x,y,w,h,lit){
      const v=rand();
      if(lamps){
        if(lit){
          rect(x+1,y+1,w-2,h-2,v<.37?'#c8a16b':'#baac8c');
          rect(x+w*.44,y+1,1,h-2,'#352818');
          rect(x+1,y+h*.29,w-2,h*.053,'#564935');
        }
      }else{
        rect(x-1,y-1,w+2,h+2,'#605f5d');
        rect(x,y,w,h,'#ede6df');
        rect(x+1.1,y+1.5,w-2.2,h-3,v<.23?'#283d49':v<.49?'#476372':'#69828a');
        if(v>.65)rect(x+1.1,y+2,w*(v-.45),h-3.6,'#b3b3a9');
        rect(x+w*.44,y,1,h,'#ebe6dd');
        rect(x,y+h*.29,w,top?1.3:3,'#dfded4');
      }
    }
    for(let i=0;i<8;i++){
      const x=i*32;
      if(top)for(let j=0;j<8;j++){
        const y=32*j;
        if(!lamps){
          rect(x,y,32,5,'#74685f');rect(x,y+5,32,3,'#998777');
          rect(x,y,2,32,'#958779');rect(x+2.2,y,1,32,'#d8c7ae');
          rect(x+4,y+26,25,6,'#a59682');
        }
        bay(x+5.2,y+7,21.7,cell===11?14.6:19,rand()<.32);
        if(cell===11&&!lamps){
          rect(x,y+21.8,32,2.1,'#f6f1df');
          rect(x,y+23.9,32,6.6,'#d1c5b0');
          rect(x,y+30.5,32,1.5,'#8b7f75');
        }
      }else{
        if(!lamps){
          rect(x,0,3,256,'#a49988');rect(x+3,0,1.3,256,'#fff6dd');
          rect(x+7,0,21.7,256,'#ac9a83');
          rect(x+7,103,21.7,3,'#76695a');
        }
        bay(x+7.7,8,20.3,81,rand()<.31);
        bay(x+7.7,136,20.3,100,rand()<.51);
      }
    }
  }else if(cell===3||cell===5){
    const paving=cell===5;
    if(!lamps){
      rect(0,0,256,256,paving?'#7d7f7d':'#b0a999');
      for(let i=-1;i<=8;i++)for(let j=0;j<8;j++){
        const x=32*i+(paving&&j%2?16:0),y=32*j;
        rect(x+.62,y+.65,30.8,30.7,paving?'#bbb7ac':'#fff7e9');
        rect(x+.62,y+.65,30.8,30.7,'rgba(47,29,14,'+rand()*(paving?.136:.071)+')');
        for(let k=0;k<26;k++)rect(x+rand()*31,y+rand()*31,rand()*3,1,'rgba(54,43,28,.092)');
      }
    }
  }else if(cell===4){
    if(lamps){
      for(let i=0;i<4;i++)rect(64*i+3,7,58,242,'#946c41');
    }else{
      wash('#556973','#26393a');
      for(let i=0;i<6;i++)rect(i*54,0,3,256,'#635646');
      rect(0,42,256,5,'#c4b37d');rect(0,43,256,2,'#f1e8c3');
    }
  }else if(cell===6){
    if(lamps)return true;
    rect(0,0,256,256,'#594f46');
    for(let i=0;i<4;i++){
      const x=i*64+32;
      g.save();g.translate(x,128);g.scale(1,4);
      for(const w of [4.5,2.31]){
        const c=w>3?'#332f2d':'#dfd9cb';
        for(const s of [-1,1]){
          for(const t of [-1,1])line(28*s,0,0,28*t,w,c);
          line(-32,s*27,32,s*27,w,c);
          line(s*30,-32,s*30,32,w,c);
        }
        ring(0,0,22,w,c);ring(0,0,10.4,w,c);
        for(let j=0;j<8;j++){
          const a=j*Math.PI/4;
          ring(Math.sin(a)*15.92,Math.cos(a)*15.92,5.9,w*.57,c);
        }
      }
      g.restore();
    }
  }else if(cell===7)rect(0,0,256,256,lamps?'#ffe3b0':'#fff8df');
  else if(cell===8){
    if(!lamps)wash('#344441','#1d2b29');
    g.save();g.translate(128,133);g.font='bold 151px "Noto Sans KR", sans-serif';
    g.textAlign='center';g.textBaseline='middle';g.scale(.282,1);
    g.fillStyle=lamps?'#dfb265':'#eace8e';g.fillText('평양산원',0,0);g.restore();
  }else if(cell===9){
    if(!lamps){
      wash('#85b1b4','#43828d');
      for(let i=0;i<160;i++){
        const x=rand()*256,y=rand()*256;
        line(x,y,x+rand()*22,y+rand()*2,1.5,'rgba(229,252,247,.43)');
      }
      for(let i=0;i<9;i++)ring(128,128,8+12*i,1.3,'rgba(219,248,253,.39)');
    }
  }else if(!lamps)wash('#80949c','#485e6b');
  return true;
}


// Two mapped basins share one draw. A flight lasts 2v/g seconds, so
// every drop returns to water level without a CPU position upload.
export function createFountains(T,group,site){
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const time={value:0},pixels={value:360},daylight={value:1};
  const size=new T.Vector2();
  let water,seasonDay,seasonFn,dry=false;
  function make(){
    const g=new T.BufferGeometry(),positions=[],launch=[],phase=[];
    let seed=8249;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function jet(x,z,angle,reach,crest,n,spread,dia){
      const u=Math.sqrt(2*9.81*crest);
      for(let j=0;j<n;j++){
        const vy=u*(.91+.12*rand()),life=vy*2/9.81;
        const a=angle+(rand()-.5)*spread;
        const v=(reach+dia*(rand()-.5))/life;
        positions.push(x,.595,z);
        launch.push(Math.cos(a)*v,vy,Math.sin(a)*v,life);
        phase.push((j+rand())/n,dia*(.68+.64*rand()));
      }
    }
    for(const [x,z] of [[-33.8,51.3],[2.5,50]]){
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        jet(x,z,a,.45,10.9,53,.51,.21);
        jet(x+.92*Math.cos(a),z+.92*Math.sin(a),a,.9,2.64,39,.25,.153);
        jet(x+3.49*Math.cos(a),z+3.49*Math.sin(a),a+Math.PI,.47,1.32,27,.21,.125);
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('launch',new T.Float32BufferAttribute(launch,4));
    g.setAttribute('phase',new T.Float32BufferAttribute(phase,2));
    g.computeBoundingSphere();g.boundingSphere.radius+=14;
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,fog:true,
      uniforms:{time,pixels,daylight,fogColor:{value:new T.Color()},fogNear:{value:1},fogFar:{value:2000},fogDensity:{value:0}},
      vertexShader:`
        #include <fog_pars_vertex>
        attribute vec4 launch;
        attribute vec2 phase;
        uniform float time,pixels;
        varying float opacity;
        void main(){
          float t=fract(phase.x+time/launch.w),age=t*launch.w;
          vec3 p=position+launch.xyz*age;
          p.y-=4.905*age*age;
          vec4 mvPosition=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*mvPosition;
          float width=pixels*phase.y*projectionMatrix[1][1]/max(.12,-mvPosition.z);
          gl_PointSize=clamp(width*(.73+.62*t),1.,32.);
          opacity=min(1.,width*width)*(.83-.57*t);
          #include <fog_vertex>
        }`,
      fragmentShader:`
        #include <fog_pars_fragment>
        uniform float daylight;
        varying float opacity;
        void main(){
          vec2 p=gl_PointCoord*2.-1.;
          float edge=1.-dot(p,p);
          if(edge<0.)discard;
          gl_FragColor=vec4(mix(vec3(.1,.21,.36),vec3(1.64,1.88,2.05),daylight),edge*edge*opacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`
    });
    const mist=new T.Points(g,material);
    mist.name='KP maternity fountains';
    mist.position.set(site.x,site.y,site.z);
    mist.rotation.y=-site.angle*Math.PI/180;
    mist.onBeforeRender=renderer=>{pixels.value=(renderer.getRenderTarget()?.height || renderer.getDrawingBufferSize(size).y)*.5;};
    group.add(mist);
    return mist;
  }
  return (_pos,hour,level,season)=>{
    const now=Date.now(),day=Math.floor((now+32400000)/86400000);
    if(day!==seasonDay||season!==seasonFn){
      seasonDay=day;seasonFn=season;dry=season?.(now,site.lat,site.y)?.k==='bare';
    }
    const show=level==='near'&&!dry;
    if(!water&&show)water=make();
    if(!water)return;
    water.visible=show;
    if(!show)return;
    time.value=reduced?.matches?0:performance.now()*.001;
    daylight.value=Math.min(1,Math.max(0,6.5-Math.abs(hour-12)));
  };
}
