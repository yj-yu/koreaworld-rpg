// A viewport in game metres. Zoom never allocates a country-sized canvas.
const TILE=16000;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function project(camera,w,h,scale) {
  const s=camera.ppm*scale, x0=camera.x-w/(2*s), z0=camera.z-h/(2*s);
  return {w,h,s,scale,b:{x0,z0,x1:x0+w/s,z1:z0+h/s}};
}
export function shift(camera,ratio,dx,dy,bounds) {
  const old=camera.ppm;
  camera.ppm=clamp(old*ratio,camera.min,.19);
  camera.x=clamp(camera.x+dx*(1/old-1/camera.ppm),bounds.x0,bounds.x1);
  camera.z=clamp(camera.z+dy*(1/old-1/camera.ppm),bounds.z0,bounds.z1);
}

export function regionalAtlas(canvas,url,repaint) {
  let camera, bounds, directory, ground, worker, loading, catalogue, pending, timer, frame, active;
  const tiles=new Map(), gestures=new Map(), mid=new Map();
  let sheets;
  function midscale(g,b,X,Z,ppm) {
    const size=64000, visible=[];
    if(sheets && ppm>.004 && ppm<.09) {
      for(let i=Math.floor(b.x0/size); i<=Math.floor(b.x1/size); i++)
        for(let j=Math.floor(b.z0/size); j<=Math.floor(b.z1/size); j++) {
          const key=i+'_'+j;
          if(!sheets.has(key)) continue;
          const x=i*size,z=j*size;
          visible.push({key,x,z,d:Math.hypot(x+size/2-camera.x,z+size/2-camera.z)});
        }
    }
    visible.sort((a,b)=>a.d-b.d);
    visible.length=Math.min(12,visible.length);
    for(const key of mid.keys()) if(!visible.some(t=>t.key===key)) mid.delete(key);
    for(const {key,x,z} of visible) {
      let image=mid.get(key);
      if(!image) {
        image=new Image();
        image.onload=dirty;
        image.src='data/regional/'+key+'.webp';
        mid.set(key,image);
      }
      if(image.complete && image.naturalWidth) {
        const left=Math.round(X(x)),top=Math.round(Z(z));
        g.drawImage(image,left,top,Math.round(X(x+size))-left,Math.round(Z(z+size))-top);
      }
    }
  }
  let wanted=[], moved=false;
  function dirty() {
    if (!active || frame) return;
    frame=requestAnimationFrame(()=>{ frame=0; if(active) repaint(); });
  }
  function load() {
    if (loading || typeof Image === 'undefined' || (ground && directory && sheets)) return;
    const image=new Image();
    image.src='data/regional-ground.webp';
    loading=Promise.allSettled([
      fetch('data/regional/index.json').then(r=>r.json()).then(a=>{sheets=new Set(a);}),
      image.decode().then(()=>{ground=image;}),
      fetch('data/regional-names.json').then(r=>r.json()).then(d=>{
        directory={...d,bus:new Set(d.bus)};
      })
    ]).then(()=>{loading=null; dirty();});
  }
  function reset(box,national,position,locate) {
    bounds=box;
    active=true;
    const w=canvas.clientWidth || 1024, h=canvas.clientHeight || 768;
    const min=Math.min(w/(box.x1-box.x0),h/(box.z1-box.z0))*.95;
    camera={x:national?44000:0,z:national?195000:6000,min,
      ppm:national? Math.min(w/530000,h/705000) : Math.min(w/116000,h/130000)};
    if (locate && position) Object.assign(camera,{x:position.x,z:position.z,ppm:.098});
    if(national && position?.z < -125000 && !locate) {
      camera.z=(box.z0+box.z1)/2;
      camera.ppm=min;
    }
    gestures.clear();
    moved=false;
    load();
  }
  function zoom(step,u=.5,v=.5) {
    if(!active) return;
    shift(camera,1.65**step,(u-.5)*canvas.clientWidth,(v-.5)*canvas.clientHeight,bounds);
    dirty();
  }
  function down(e) {
    if(!active || e.button!==0) return;
    if(!gestures.size) moved=false;
    gestures.set(e.pointerId,[e.clientX,e.clientY]);
    canvas.setPointerCapture(e.pointerId);
    if(gestures.size>1) moved=true;
  }
  function move(e) {
    const prev=gestures.get(e.pointerId);
    if(!prev || !active) return;
    const dx=e.clientX-prev[0],dy=e.clientY-prev[1];
    if(!moved && Math.hypot(dx,dy)<4) return;
    moved=true;
    const other=[...gestures.values()].find(p=>p!==prev);
    if(other) {
      const d=Math.max(1,Math.hypot(prev[0]-other[0],prev[1]-other[1]));
      const ratio=Math.hypot(e.clientX-other[0],e.clientY-other[1])/d;
      const rect=canvas.getBoundingClientRect();
      shift(camera,ratio,(prev[0]+other[0]-rect.width)/2-rect.left,
        (prev[1]+other[1]-rect.height)/2-rect.top,bounds);
    }
    const k=camera.ppm*(other?2:1);
    camera.x=clamp(camera.x-dx/k,bounds.x0,bounds.x1);
    camera.z=clamp(camera.z-dy/k,bounds.z0,bounds.z1);
    gestures.set(e.pointerId,[e.clientX,e.clientY]);
    dirty();
  }
  const up=e=>gestures.delete(e.pointerId);
  const click=e=>{if(active && moved) e.preventDefault();};
  const events={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,lostpointercapture:up,click};
  for(const [event,fn] of Object.entries(events)) canvas.addEventListener(event,fn,true);
  function stop() {
    active=false;
    clearTimeout(timer);
    if(frame) cancelAnimationFrame(frame);
    frame=0;
    worker?.terminate();
    worker=pending=null;
    gestures.clear();
    for(const t of tiles.values()) t.image?.close();
    tiles.clear();mid.clear();
  }
  function dispose() {
    stop();
    for(const [event,fn] of Object.entries(events)) canvas.removeEventListener(event,fn,true);
  }
  function pump() {
    if (!active || pending || !wanted.length || !catalogue ||
        typeof Worker==='undefined' || typeof OffscreenCanvas==='undefined') return;
    const next=wanted.find(t=>!tiles.has(t.key));
    if (!next) return;
    if (!worker) {
      try {
        worker=new Worker(new URL('./regional-worker.js',import.meta.url),{type:'module'});
      } catch { return; }
      worker.onmessage=({data})=>{
        pending=null;
        if(wanted.some(t=>t.key===data.key)) {
          tiles.set(data.key,data);
          dirty();
        } else data.image?.close();
        pump();
      };
      worker.onerror=()=>{worker.terminate();worker=null;pending=null;wanted=[];};
    }
    const key=pending=next.key;
    const urls=['lc','m','r','bs'].map((type,i)=>
      (i===3?directory?.bus:catalogue[i])?.has(key)?
        new URL(url('korea/'+type+'_'+key+(i===3?'.json':'.bin')),document.baseURI).href:null);
    worker.postMessage({key,urls});
  }
  function paint(g,dm,context) {
    const {w,h,b,s,scale}=dm, ppm=s/scale;
    const {atlas,regions,places,heroes,network,translate,font,player,seoul}=context;
    const X=x=>(x-b.x0)*s,Z=z=>(z-b.z0)*s;
    const visible=(x,z)=>x>=b.x0 && x<=b.x1 && z>=b.z0 && z<=b.z1 &&
      x>=bounds.x0 && x<=bounds.x1 && z>=bounds.z0 && z<=bounds.z1;
    if(atlas && !catalogue) catalogue=['lcTiles','mTiles','rTiles'].map(field=>{
      const keys=new Set(), a=atlas[field] || [];
      for(let i=0;i<a.length;i+=2) keys.add(a[i]+'_'+a[i+1]);
      return keys;
    });
    if(ground && directory) {
      const [x,z,dx,dz]=directory.bounds;
      g.drawImage(ground,X(x),Z(z),dx*s,dz*s);
    }
    midscale(g,b,X,Z,ppm);
    const detail=ppm>=.041, local=[];
    wanted=[];
    if(detail && catalogue) {
      for(let x=Math.floor(b.x0/TILE); x<=Math.floor(b.x1/TILE); x++)
        for(let z=Math.floor(b.z0/TILE); z<=Math.floor(b.z1/TILE); z++) {
          const key=x+'_'+z;
          if(!catalogue.some(set=>set.has(key))) continue;
          const a=x*TILE,c=z*TILE;
          wanted.push({key,a,c,d:Math.hypot(a+TILE/2-camera.x,c+TILE/2-camera.z)});
        }
      wanted.sort((a,b)=>a.d-b.d);
      wanted.length=Math.min(12,wanted.length);
    }
    for(const [key,tile] of tiles) if(!wanted.some(t=>t.key===key)) {
      tile.image?.close();tiles.delete(key);
    }
    clearTimeout(timer);
    timer=setTimeout(pump,105);
    g.lineJoin=g.lineCap='round';
    const paths=[new Path2D(),new Path2D(),new Path2D()];
    for(const r of network) {
      if(r.length<6 || !paths[r[0]] || (ppm<.002 && r[0]===2)) continue;
      const path=paths[r[0]];
      for(let i=4;i<r.length;i+=2) {
        if(Math.max(r[i-2],r[i])<b.x0 || Math.min(r[i-2],r[i])>b.x1 ||
           Math.max(r[i-1],r[i+1])<b.z0 || Math.min(r[i-1],r[i+1])>b.z1) continue;
        path.moveTo(X(r[i-2]),Z(r[i-1]));path.lineTo(X(r[i]),Z(r[i+1]));
      }
    }
    for(let i=2;i>=0;i--) {
      const width=scale*(ppm<.003 ? [1.35,.75,.6] : [2.7,1.75,1])[i];
      g.lineWidth=width+.85*scale;
      g.strokeStyle=['#d18c40','#d8ad64','#d6c9ad'][i]; g.stroke(paths[i]);
      g.lineWidth=width;
      g.strokeStyle=['#ffbd65','#ffe698','#fffdf1'][i]; g.stroke(paths[i]);
    }
    for(const {key,a,c} of wanted) {
      const t=tiles.get(key);
      if(!t?.image) continue;
      const x=Math.round(X(a)),z=Math.round(Z(c));
      g.drawImage(t.image,x,z,Math.round(X(a+TILE))-x,Math.round(Z(c+TILE))-z);
      for(const [name,k,u,v] of t.labels)
        if(visible(a+u,c+v)) local.push([name,k,a+u,c+v]);
    }
    if(seoul && ppm>.009) seoul(g,X,Z,s);
    const placed=[],taken=[],seen=new Map();
    if(player) taken.push({x:X(player.x),y:Z(player.z),w:14*scale,h:15*scale});
    g.textAlign='center';g.textBaseline='middle';
    function fits(x,y,w0,h0) {
      return x>w0 && y>h0 && x<w-w0 && y<h-h0 &&
        !taken.some(p=>Math.abs(x-p.x)<p.w+w0 && Math.abs(y-p.y)<p.h+h0);
    }
    function label(name,x,z,size,color,dot,weight=700) {
      if(!visible(x,z) || !name || name.length>26) return;
      const tx=X(x),ty=Z(z), key=name.replace(/\s/g,'');
      if(seen.get(key)?.some(p=>Math.hypot(p.x-tx,p.y-ty)<scale*190)) return;
      const text=translate(name);
      g.font=weight+' '+size*scale+font;
      const w=g.measureText(text).width/2+4*scale,h=(size*.5+3)*scale;
      const r=scale*(size>=13?5:3);
      if(dot && !fits(tx,ty,r+scale,r+scale)) return;
      for(const offset of dot?[-1,1]:size>=15?[0,-1,1]:[0]) {
        const y=ty+offset*(h+(dot?r+2*scale:17*scale));
        if(!fits(tx,y,w,h)) continue;
        const box={x:tx,y,w,h,tx,ty,label:text};
        if(!seen.has(key)) seen.set(key,[]);
        seen.get(key).push(box);
        placed.push(box);taken.push(box);
        if(dot) {
          g.beginPath();g.arc(tx,ty,r,0,7);g.fillStyle=dot;g.fill();
          g.strokeStyle='white';g.lineWidth=1.7*scale;g.stroke();
          const mark={x:tx,y:ty,w:r+2*scale,h:r+2*scale,label:text,stop:true};
          placed.push(mark);taken.push(mark);
        }
        g.strokeStyle='#fff';g.lineWidth=3.5*scale;g.strokeText(text,tx,y);
        g.fillStyle=color;g.fillText(text,tx,y);
        break;
      }
    }
    const names=(directory?.names || []).filter(([,k,x,z])=>visible(x,z));
    const major=/^(서울|부산|대구|광주|울산|대전|인천|제주|세종|평양시)$/;
    label('서울',0,0,19,'#403567',null,900);
    for(const [name,k,x,z] of names) if(k==='city' && major.test(name)) label(name,x,z,18,'#403567',null,900);
    for(const r of regions) if(r.countryCode==='KP') label(r.sigungu,r.x,r.z,major.test(r.sigungu)?17:13,'#403567');
    for(const [name,k,x,z] of names) if(k==='city' && !major.test(name)) label(name,x,z,15,'#433d62');
    for(const r of regions) if(!r.countryCode) {
      const name=r.sigungu.split(',')[0], short=name.split(' ')[0];
      if(name.endsWith('독도')) {
        label('독도',r.x,r.z,12,'#35476b','#5987ad');
        continue;
      }
      if(ppm<.006 && !/[시군]$/.test(short)) continue;
      if(ppm<.006 && seen.has(short.slice(0,-1))) continue;
      label(ppm<.006?short:name,r.x,r.z,ppm<.006?12:15,'#38364c');
    }
    if(ppm>.016 && context.seoulStops) for(const [name,x,z,color] of context.seoulStops)
      label(name,x,z,13,'#17253b',color);
    const colors=['#ed782b','#53a041','#be943b','#e64639','#49a247','#009178','#339a57'];
    for(const [name,k,x,z,lines] of names) {
      if(k==='rail' && ppm>.0016) label(name,x,z,13,'#163f71','#2162b5');
      if(k==='metro' && ppm>.009) label(name,x,z,13,'#17253b',colors[lines[0]] || '#215d9c');
    }
    if(ppm>.002) {
      for(const p of places) label(p.name.split(',')[0],p.x,p.z,12,'#214f79','#377bad');
      for(const [name,k,x,z] of names) if(!['city','rail','metro','bus'].includes(k))
        label(name,x,z,12,k==='p'?'#38633e':'#335b81',k==='p'?'#439653':'#507caa');
      for(const p of heroes) label(p.name.split(',')[0],p.x,p.z,12,'#385879','#377bad');
    }
    if(ppm>.023) for(const p of context.districts || []) if(p.kind==='gu' || p.kind==='place')
      label(p.name,p.x,p.z,p.kind==='gu'?16:13,'#484161');
    if(ppm>.004) for(const [name,k,x,z] of names) if(k==='bus')
      label(name,x,z,11,'#465962','#398579');
    for(const [name,k,x,z] of local) if(k==='bus') label(name,x,z,11,'#364550','#228e85',600);
    if(ppm>.07) {
      const cells=new Set();
      const spacing=ppm>.13?500:940;
      for(const [name,k,x,z] of local) if(k==='shop') {
        const cell=Math.floor(x/spacing)*10000+Math.floor(z/spacing);
        if(cells.has(cell)) continue;
        cells.add(cell);
        label(name,x,z,11,'#72563d','#bf8549',600);
      }
    }
    return placed;
  }
  return {reset,dispose,stop,zoom,paint,
    center(x,z) {camera.x=x;camera.z=z;dirty();},
    get active(){return active;},
    get hasGround(){return !!(ground && directory);},
    view(){
      const w=canvas.clientWidth || 1024,h=canvas.clientHeight || 768;
      const dpr=Math.min(window.devicePixelRatio || 1,2,2560/Math.max(w,h));
      return project(camera,Math.round(w*dpr),Math.round(h*dpr),dpr);
    }
  };
}
