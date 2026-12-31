export function wipers(c){
  const {T}=c;
  let pane,water,ink,phase=0,last=.1,seen=-1;
  function release(){
    if(!pane)return;
    pane.removeFromParent();pane.geometry.dispose();pane.material.map.dispose();pane.material.dispose();
    pane=water=ink=null;
  }
  c.glass=(group,d,sp,dt,speed)=>{
    seen=c.time;
    if(pane?.parent!==group){
      release();
      function layer(){
        const a=document.createElement('canvas');a.width=512;a.height=256;return a.getContext('2d');
      }
      water=layer();ink=layer();
      const [top,h,bottom,l]=d.glass;
      const map=new T.CanvasTexture(ink.canvas);map.generateMipmaps=false;map.minFilter=T.LinearFilter;
      const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide});
      mat.forceSinglePass=true;
      pane=new T.Mesh(new T.PlaneGeometry(sp.width-.16,Math.hypot(h-l,bottom-top)),mat);
      pane.position.set(-d.ex,(h+l)/2-d.eye,-(top+bottom)/2-d.back);
      pane.rotation.x=Math.atan2(bottom-top,h-l);
      group.add(pane);
    }
    const v=Math.min(1,Math.abs(speed)/24);
    const rate=(c.sheltered?.(c.p.x,c.p.y,c.p.z)?0:c.fall)*(.55+v);
    phase+=dt*(rate>.01?.3+.9*rate:phase>0?1:0);
    if(phase>=1)phase=rate>.01?phase%1:0;
    if(rate<=.01&&phase<.06)phase=0;
    const angle=.1+1.48*(1-Math.cos(phase*6.283))*.5;
    water.globalCompositeOperation='destination-out';
    water.fillStyle='rgba(0,0,0,'+Math.min(1,dt*.15)+')';water.fillRect(0,0,512,256);
    water.globalCompositeOperation='source-over';water.fillStyle='#edf7ffb8';
    for(let i=0;i<Math.floor(dt*rate*600+Math.random());i++){
      water.beginPath();water.ellipse(Math.random()*512,Math.random()*256,1+Math.random()*2,2+v*3,0,0,7);water.fill();
    }
    if(c.splash>0){
      water.fillStyle='#70685cab';
      for(let i=0;i<c.splash;i++){
        const x=256+c.sprayX*110+(Math.random()-.5)*220;
        water.beginPath();water.ellipse(x,80+Math.random()*170,1+Math.random()*4,3+Math.random()*9,-.32*c.sprayX,0,7);water.fill();
      }
      c.splash=0;
    }
    water.globalCompositeOperation='destination-out';
    for(const x of [8,236]){
      water.beginPath();water.arc(x,252,130,-Math.max(last,angle)-.02,-Math.min(last,angle)+.02);
      water.strokeStyle='#000';water.lineWidth=162;water.stroke();
    }
    last=angle;ink.clearRect(0,0,512,256);ink.drawImage(water.canvas,0,0);
    const frost=c.frost?.()||0;
    if(frost>0){
      const veil=ink.createLinearGradient(0,0,0,256);
      veil.addColorStop(0,'rgba(222,238,250,'+(.82*frost)+')');
      veil.addColorStop(frost,'rgba(226,239,250,0)');
      ink.fillStyle=veil;ink.fillRect(0,0,512,256);
    }
    for(const x of [8,236]){
      ink.beginPath();ink.moveTo(x,252);ink.lineTo(x+211*Math.cos(angle),252-211*Math.sin(angle));
      ink.strokeStyle='#15191c';ink.lineWidth=4;ink.stroke();
    }
    pane.material.map.needsUpdate=true;
  };
  return {update(){if(c.time-seen>.2)release();},dispose:release};
}
