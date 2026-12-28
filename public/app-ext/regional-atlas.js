// The country map, fetched when the large map first shows a scope beyond Seoul (src/map.js).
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

// Bus coordinates arrive as boxed decimal numbers in thousands of short rows.
// Keep the original precision and order without retaining those arrays.
export function compactDirectory({bounds,names,bus}) {
  let count=0;
  for(const row of names) if(row[1]==='bus') count++;
  const stops=new Array(count), coordinates=new Float64Array(count*2), rest=[];
  let i=0;
  for(const row of names) {
    if(row[1]!=='bus') {rest.push(row);continue;}
    stops[i]=row[0];
    coordinates[2*i]=row[2];
    coordinates[2*i+1]=row[3];
    i++;
  }
  return {bounds,names:rest,bus:new Set(bus),stops,coordinates};
}

export function regionalAtlas(canvas,url,repaint,newWorker) {
  let camera, bounds, directory, ground, worker, loading, catalogue, pending, timer, frame, active;
  const tiles=new Map(), gestures=new Map(), mid=new Map();
  let sheets, drawLabels, labelsPending, visit, backdrop, queuedKey, expiry;
  function release(image) {
    image.onload=null;
    image.removeAttribute('src');
  }
  function loadLabels() {
    if (drawLabels || labelsPending) return;
    labelsPending = import(/* @vite-ignore */ new URL('ui/regional-labels.js', document.baseURI).href)
      .then(module => { drawLabels = module.createRegionalLabels?.() ?? module.drawRegionalLabels; dirty(); })
      .catch(error => console.warn('Regional map labels unavailable', error))
      .finally(() => { labelsPending = null; });
  }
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
    for(const [key,image] of mid) if(!visible.some(t=>t.key===key)) {
      release(image);
      mid.delete(key);
    }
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
    const {signal}=visit ||= new AbortController();
    const jobs=[];
    const json=r=>{
      if(!r.ok) throw Error('Missing map directory');
      return r.json();
    };
    // Decode and display independent layers without waiting for the slowest request.
    if(!sheets) jobs.push(fetch('data/regional/index.json',{signal}).then(json).then(a=>{
      if(signal.aborted) return;
      sheets=new Set(a);
      dirty();
    }));
    if(!directory) jobs.push(fetch('data/regional-names.json',{signal}).then(json).then(d=>{
      if(signal.aborted) return;
      if(!Array.isArray(d?.names) || !Array.isArray(d.bus) ||
         d.bounds?.length!==4 || !d.bounds.every(Number.isFinite)) {
        dispatchEvent(new Event('koop:skew'));
        return;
      }
      directory=compactDirectory(d);
      dirty();
    }));
    if(!ground) {
      const image=backdrop=new Image();
      image.src='data/regional-ground.webp';
      jobs.push(image.decode().then(()=>{
        if(signal.aborted) return;
        ground=image;
        if(directory) dirty();
      }));
    }
    loading=Promise.allSettled(jobs).then(()=>{if(!signal.aborted) loading=null;});
  }
  function reset(box,national,position,locate) {
    clearTimeout(expiry);
    expiry=null;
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
    if (typeof document !== 'undefined' && document.baseURI) loadLabels();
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
  function releaseOverview() {
    clearTimeout(expiry);
    if(backdrop) release(backdrop);
    expiry=backdrop=ground=directory=sheets=null;
  }
  function stop() {
    active=false;
    drawLabels?.stop?.();
    visit?.abort();
    visit=loading=catalogue=null;
    // A quick return to the map should not repeat the national WebP decode.
    // Only a complete overview can be reused. Local layers always leave now.
    if(ground && directory && sheets) expiry ??= setTimeout(releaseOverview,20000);
    else releaseOverview();
    wanted=[];
    clearTimeout(timer);
    queuedKey=null;
    if(frame) cancelAnimationFrame(frame);
    frame=0;
    worker?.terminate();
    worker=pending=null;
    gestures.clear();
    for(const t of tiles.values()) t.image?.close();
    for(const image of mid.values()) release(image);
    tiles.clear();mid.clear();
  }
  function dispose() {
    stop();
    releaseOverview();
    for(const [event,fn] of Object.entries(events)) canvas.removeEventListener(event,fn,true);
  }
  function needed(t) {
    const tile=tiles.get(t.key);
    return !tile || (!tile.busChecked && directory?.bus.has(t.key));
  }
  function pump() {
    if (!active || pending || !wanted.length || !catalogue ||
        typeof Worker==='undefined' || typeof OffscreenCanvas==='undefined') return;
    const next=wanted.find(needed);
    if (!next) return;
    if (!worker) {
      try {
        worker=newWorker();
      } catch { return; }
      const owner=worker;
      worker.onmessage=({data})=>{
        if(worker!==owner || data.key!==pending?.key) {
          data.image?.close();
          return;
        }
        const job=pending;
        pending=null;
        if(wanted.some(t=>t.key===data.key)) {
          // The names directory can arrive after a detail image. Add only
          // stops to that tile, without decoding the roads and buildings again.
          if(job.stopsOnly && tiles.has(data.key)) {
            const tile=tiles.get(data.key);
            tile.busChecked=true;
            tile.labels=tile.labels.concat(data.labels);
          } else {
            data.busChecked=!!job.urls[3];
            tiles.set(data.key,data);
          }
          dirty();
        } else data.image?.close();
        pump();
      };
      worker.onerror=()=>{
        if(worker!==owner) return;
        worker.terminate();worker=null;pending=null;wanted=[];
      };
    }
    const key=next.key, stopsOnly=tiles.has(key) || !next.layers;
    const urls=['lc','m','r','bs'].map((type,i)=>
      (i===3?directory?.bus.has(key):!stopsOnly && (next.layers & (1<<i)))?
        new URL(url('korea/'+type+'_'+key+(i===3?'.json':'.bin')),document.baseURI).href:null);
    pending={key,urls,stopsOnly};
    worker.postMessage(pending);
  }
  function paint(g,dm,context) {
    const {w,h,b,s,scale}=dm, ppm=s/scale;
    const {atlas,network,seoul}=context;
    const X=x=>(x-b.x0)*s,Z=z=>(z-b.z0)*s;
    const visible=(x,z)=>x>=b.x0 && x<=b.x1 && z>=b.z0 && z<=b.z1 &&
      x>=bounds.x0 && x<=bounds.x1 && z>=bounds.z0 && z<=bounds.z1;
    if(ground && directory) {
      const [x,z,dx,dz]=directory.bounds;
      g.drawImage(ground,X(x),Z(z),dx*s,dz*s);
    }
    midscale(g,b,X,Z,ppm);
    const detail=ppm>=.041, local=[];
    wanted=[];
    if(detail && atlas && !catalogue) {
      catalogue=new Map();
      for(const [layer,field] of ['lcTiles','mTiles','rTiles'].entries()) {
        const a=atlas[field] || [];
        for(let i=0;i<a.length;i+=2) {
          const key=a[i]+'_'+a[i+1];
          catalogue.set(key,(catalogue.get(key) || 0) | (1<<layer));
        }
      }
    }
    if(detail && catalogue) {
      for(let x=Math.floor(b.x0/TILE); x<=Math.floor(b.x1/TILE); x++)
        for(let z=Math.floor(b.z0/TILE); z<=Math.floor(b.z1/TILE); z++) {
          const key=x+'_'+z;
          const layers=catalogue.get(key);
          if(!layers && !directory?.bus.has(key)) continue;
          const a=x*TILE,c=z*TILE;
          wanted.push({key,layers,a,c,d:Math.hypot(a+TILE/2-camera.x,c+TILE/2-camera.z)});
        }
      wanted.sort((a,b)=>a.d-b.d);
      wanted.length=Math.min(12,wanted.length);
    }
    for(const [key,tile] of tiles) if(!wanted.some(t=>t.key===key)) {
      tile.image?.close();tiles.delete(key);
    }
    if(pending && !wanted.some(t=>t.key===pending.key)) {
      worker.terminate();
      worker=pending=null;
    }
    // A paint triggered by another layer finishing must not postpone the
    // same detail request. Debounce only when the desired tile changes.
    const nextKey=pending ? null : wanted.find(needed)?.key;
    if(nextKey!==queuedKey) {
      clearTimeout(timer);
      queuedKey=nextKey;
      if(nextKey) timer=setTimeout(()=>{queuedKey=null; pump();},105);
    }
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
      if(!t) continue;
      if(t.image) {
        const x=Math.round(X(a)),z=Math.round(Z(c));
        g.drawImage(t.image,x,z,Math.round(X(a+TILE))-x,Math.round(Z(c+TILE))-z);
      }
      for(const [name,k,u,v] of t.labels)
        if(visible(a+u,c+v)) local.push([name,k,a+u,c+v]);
    }
    if(seoul && ppm>.009) seoul(g,X,Z,s);
    return drawLabels?.(g,dm,context,X,Z,visible,directory,local,dirty) || [];
  }
  return {reset,dispose,stop,zoom,paint,
    center(x,z) {camera.x=x;camera.z=z;dirty();},
    get active(){return active;},
    get hasGround(){return !!(active && ground && directory);},
    view(){
      const w=canvas.clientWidth || 1024,h=canvas.clientHeight || 768;
      const dpr=Math.min(window.devicePixelRatio || 1,2,2560/Math.max(w,h));
      return project(camera,Math.round(w*dpr),Math.round(h*dpr),dpr);
    }
  };
}
