// Only needed when the player opens a regional map. Loaded alongside the name directory.
export function drawRegionalLabels(g, dm, context, X, Z, visible, directory, local) {
    const {w,h,s,scale}=dm, ppm=s/scale;
    const {regions,places,heroes,translate,font,player}=context;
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
