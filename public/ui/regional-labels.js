// Only needed when the player opens a regional map. Loaded alongside the name directory.
// A sheet owns its rows. Avoid retaining every translated destination in
// the persistent mini-map dictionary after visiting a different region.
const englishPins=new WeakMap();
function pinText(row,translate) {
  if(!englishPins.has(row)) englishPins.set(row,translate(row[0]));
  return englishPins.get(row);
}

export function drawRegionalLabels(g, dm, context, X, Z, visible, directory, local, additional) {
    const {w,h,s,scale}=dm, ppm=s/scale;
    const {regions,places,heroes,translate,font,player}=context;
    const placed=[],seen=new Map();
    const px=player && X(player.x), py=player && Z(player.z);
    g.textAlign='center';g.textBaseline='middle';
    function fits(x,y,w0,h0) {
      if(!(x>w0 && y>h0 && x<w-w0 && y<h-h0)) return false;
      if(player && Math.abs(x-px)<14*scale+w0 && Math.abs(y-py)<15*scale+h0) return false;
      // Reuse the hit boxes for collision checks. No second list or
      // callback is needed for each candidate that fails to fit.
      for(let i=0;i<placed.length;i++) {
        const p=placed[i];
        if(Math.abs(x-p.x)<p.w+w0 && Math.abs(y-p.y)<p.h+h0) return false;
      }
      return true;
    }
    function label(name,x,z,size,color,dot,weight=700,row) {
      if(!visible(x,z) || !name || name.length>26) return;
      const tx=X(x),ty=Z(z), r=scale*(size>=13?5:3);
      if(dot && !fits(tx,ty,r+scale,r+scale)) return;
      const key=name.replace(/\s/g,'');
      const matches=seen.get(key);
      if(matches) for(const p of matches) {
        if(Math.hypot(p.x-tx,p.y-ty)<scale*190) return;
      }
      const text=row && context.translatePin ? pinText(row,context.translatePin) : translate(name);
      g.font=weight+' '+size*scale+font;
      const w=g.measureText(text).width/2+4*scale,h=(size*.5+3)*scale;
      for(const offset of dot?[-1,1]:size>=15?[0,-1,1]:[0]) {
        const y=ty+offset*(h+(dot?r+2*scale:17*scale));
        if(!fits(tx,y,w,h)) continue;
        const box={x:tx,y,w,h,tx,ty,label:text};
        if(matches) matches.push(box);
        else seen.set(key,[box]);
        placed.push(box);
        if(dot) {
          g.beginPath();g.arc(tx,ty,r,0,7);g.fillStyle=dot;g.fill();
          g.strokeStyle='white';g.lineWidth=1.7*scale;g.stroke();
          const mark={x:tx,y:ty,w:r+2*scale,h:r+2*scale,label:text,stop:true};
          placed.push(mark);
        }
        g.strokeStyle='#fff';g.lineWidth=3.5*scale;g.strokeText(text,tx,y);
        g.fillStyle=color;g.fillText(text,tx,y);
        break;
      }
    }
    const names=[];
    const rows=directory?.names;
    if(rows) for(let i=0;i<rows.length;i++) {
      const row=rows[i];
      if(visible(row[2],row[3])) names.push(row);
    }
    const major=/^(서울|부산|대구|광주|울산|대전|인천|제주|세종|평양시)$/;
    label('서울',0,0,19,'#403567',null,900);
    for(const [name,k,x,z] of names) if(k==='city' && major.test(name)) label(name,x,z,18,'#403567',null,900);
    for(const r of regions) if(r.countryCode==='KP') label(r.sigungu,r.x,r.z,major.test(r.sigungu)?17:13,'#403567');
    for(const [name,k,x,z] of names) if(k==='city' && !major.test(name)) label(name,x,z,15,'#433d62');
    for(const r of regions) if(!r.countryCode && visible(r.x,r.z)) {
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
      for(const p of places) if(visible(p.x,p.z)) label(p.name.split(',')[0],p.x,p.z,12,'#214f79','#377bad');
      for(const [name,k,x,z] of names) if(!['city','rail','metro','bus'].includes(k))
        label(name,x,z,12,k==='p'?'#38633e':'#335b81',k==='p'?'#439653':'#507caa');
      for(const p of heroes) if(visible(p.x,p.z)) label(p.name.split(',')[0],p.x,p.z,12,'#385879','#377bad');
    }
    if(ppm>.023) for(const p of context.districts || []) if(p.kind==='gu' || p.kind==='place')
      label(p.name,p.x,p.z,p.kind==='gu'?16:13,'#484161');
    if(ppm>.004) for(const [name,k,x,z] of names) if(k==='bus')
      label(name,x,z,11,'#465962','#398579');
    if(ppm>.004 && directory?.stops) {
      const {stops,coordinates}=directory;
      for(let i=0;i<stops.length;i++) {
        const x=coordinates[i*2],z=coordinates[i*2+1];
        if(visible(x,z)) label(stops[i],x,z,11,'#465962','#398579');
      }
    }
    // Keep cities, stations and major stops first. Reserve a few destinations
    // before the detailed worker adds dense shop and minor stop names.
    if(additional) {
      let attempts=0;
      const before=placed.length;
      additional(row=>{
        const [name,k,x,z]=row;
        const green=k==='park' || k==='forest' || k==='village' || k==='camp';
        label(name,x,z,12,green?'#315e47':'#384977',green?'#439653':'#507caa',700,row);
        return ++attempts<24 && placed.length-before<12;
      });
    }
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

// An atlas owns its requests. Closing one must never cancel another canvas.
export function createRegionalLabels() {
  let directory,opening,owner,latest;
  function stop() {
    owner=latest=null;
    directory?.stop();
    directory=null;
    opening=null;
  }
  function draw(g,dm,context,X,Z,visible,base,local,dirty) {
    let additional;
    latest=dm.b;
    if(dm.s/dm.scale<.041 || !dirty) {
      if(owner) stop();
    } else if(directory) {
      additional=emit=>directory.visit(dm.b,dirty,emit);
    } else if(!opening) {
      const token=owner={};
      opening=import('./atlas-local.js').then(module=>{
        if(owner!==token) return;
        directory=module.localDirectory();
        directory.visit(latest,dirty,()=>false);
      }).catch(()=>{ /* Keep the standard map available offline. */ });
    }
    return drawRegionalLabels(g,dm,context,X,Z,visible,base,local,additional);
  }
  draw.stop=stop;
  return draw;
}
