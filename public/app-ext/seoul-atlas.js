// The full map and search share world metres. Only the label boxes move.
export function paintSeoul(g, { X, Z, scale, s, roads, places, landmarks, buildings,
  font, translate, transit, toXZ, annotations = [], player }) {
  const { width, height } = g.canvas;
  const span = width / scale;
  const detail = span >= 2100;
  const placed = [], occupied = new Map(), repeats = new Map();
  g.lineJoin = g.lineCap = 'round';
  const paths = [];
  for (const r of roads) {
    if (r.length < 6 || (r[0] > 2 && !detail)) continue;
    const path = paths[r[0]] ??= new Path2D();
    path.moveTo(X(r[2]), Z(r[3]));
    for (let i = 4; i + 1 < r.length; i += 2) path.lineTo(X(r[i]), Z(r[i+1]));
  }
  // Stroke an entire class together so connected roads have open junctions.
  for (const c of [8,4,3,2,1,0]) {
    if (!paths[c]) continue;
    const [fill, edge, metres, min] = [
      ['#ffbb65','#cf893a',34,2], ['#ffe699','#d4a340',23,1.3],
      ['#fff3bc','#d3aa57',19,1.1]
    ][c] || ['#fff','#d2cbc1',10,.8];
    const w = Math.max(min * scale, metres * s);
    g.strokeStyle = edge;
    g.lineWidth = w + (c < 2 ? 1.35 : 1) * scale;
    g.stroke(paths[c]);
    g.strokeStyle = fill;
    g.lineWidth = w;
    g.stroke(paths[c]);
  }

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  // Index the whole box so both short Korean names and long translations
  // only compete with their neighbours.
  const cell = scale*80;
  function cells(x,y,w,h,visit) {
    for (let i=Math.floor((x-w)/cell); i<=Math.floor((x+w)/cell); i++)
      for (let j=Math.floor((y-h)/cell); j<=Math.floor((y+h)/cell); j++)
        if (visit(i*65536+j)) return true;
    return false;
  }
  function reserve(box, clickable = true) {
    if (clickable) placed.push(box);
    cells(box.x,box.y,box.w,box.h,key => {
      if (!occupied.has(key)) occupied.set(key,[]);
      occupied.get(key).push(box);
    });
  }
  function fits(x,y,w,h) {
    return x >= w && x <= width-w && y >= h && y <= height-h &&
      !cells(x,y,w,h,key => occupied.get(key)?.some(p =>
        Math.abs(x-p.x) < w+p.w && Math.abs(y-p.y) < h+p.h));
  }
  function label(p, name, color, size, offsets = [0], weight = 700) {
    const tx = X(p.x), ty = Z(p.z);
    if (tx < 0 || tx > width || ty < 0 || ty > height) return;
    if (repeats.get(name)?.some(p => Math.hypot(p.x-tx,p.y-ty) < 210*scale)) return;
    const text = translate(name);
    g.font = weight + ' ' + (size*scale).toFixed(2) + font;
    const w = g.measureText(text).width/2 + 3.5*scale, h = (size/2+2.5)*scale;
    for (const dy of offsets) {
      const x = tx, y = ty + dy*scale;
      if (!fits(x,y,w,h)) continue;
      const box = { x,y,w,h,tx,ty,label:text };
      reserve(box);
      if (!repeats.has(name)) repeats.set(name,[]);
      repeats.get(name).push(box);
      g.strokeStyle = '#fff';
      g.lineWidth = 3.7*scale;
      g.strokeText(text,x,y);
      g.fillStyle = color;
      g.fillText(text,x,y);
      return;
    }
  }
  if (player) reserve({x:X(player.x),y:Z(player.z),w:14*scale,h:17*scale},false);
  for (const p of places) if (p.kind === 'gu')
    label(p,p.name,'#43346d',detail ? 19 : 15,[0],900);

  const stops = transit ? transit.stations.map(p => {
    const [x,z] = toXZ(p.lat,p.lon);
    return { x,z,name:p.name,colors:p.lines.map(id => transit.lines[id]?.color || '#5177a6') };
  }) : places.filter(p => p.kind === 'station').map(p => ({...p,colors:['#5177a6']}));
  const visible = [];
  for (const p of stops.sort((a,b) => b.colors.length-a.colors.length)) {
    const x = X(p.x), y = Z(p.z), interchange = p.colors.length > 1;
    if (!detail && !interchange && span < 1250) continue;
    const r = (detail ? 5.2 : 3.5)*scale, w = r+2*scale;
    if (!fits(x,y,w,w)) continue;
    const box = { x,y,w,h:w,label:translate(p.name.replace(/역?$/, '역')), stop:true };
    reserve(box);
    visible.push(p);
    for (let i = p.colors.length-1; i >= 0; i--) {
      g.beginPath();
      g.arc(x,y,r*(1-.56*(p.colors.length-1-i)/Math.max(1,p.colors.length-1)),0,7);
      g.lineWidth = (i === p.colors.length-1 ? 3 : 1.5)*scale;
      g.strokeStyle = '#fff';
      g.stroke();
      g.fillStyle = p.colors[i];
      g.fill();
    }
  }
  for (const p of visible) if (detail || p.colors.length > 1)
    label(p,p.name.replace(/역?$/, '역'),'#222632',detail ? 14 : 11,[-18,18]);
  for (const p of places) if (p.kind === 'place' && /동$/.test(p.name))
    label(p,p.name,'#343333',detail ? 15 : 12,[0],800);
  for (const p of places) if (p.kind === 'peak')
    label(p,'▲ '+p.name,'#547339',12);
  const palette = {
    bridge:['#315886',12], water:['#196cae',13], park:['#357236',11.5],
    market:['#91491e',12], hospital:['#a33c51',11.5], junction:['#605b51',11],
    street:['#865822',11]
  };
  const local = [];
  if (detail) for (const [kind,name,x,z] of annotations) {
    if (!palette[kind]) continue;
    if (kind === 'bridge' || kind === 'water' || kind === 'market')
      label({x,z},name,...palette[kind],[0,-12,12]);
    else local.push({kind,name,x,z});
  }
  for (const p of landmarks.slice(0,detail ? 380 : 48)) {
    const name = p.name.split(',')[0];
    if (name.length <= 14) label(p,name,/공원|숲|정원/.test(name) ? '#417647' : '#37679a',12);
  }
  for (const [kind,name,x,z] of annotations) if (kind === 'river' && detail)
    label({x,z},name,'#22669f',15,[0],800);
  for (const p of local) {
    if (span < 2900 && p.kind === 'junction') continue;
    if (p.kind === 'street' && span < 2600 && !/대로$/.test(p.name)) continue;
    label(p,p.name,...palette[p.kind],[0],p.kind === 'street' ? 600 : 700);
  }
  if (detail) for (const [x,z,h,name] of buildings) {
    if (!name || !/[가-힣A-Za-z]/.test(name) || name.length > 12 || /신축|공사|철거/.test(name)) continue;
    const civic = /학교|병원|박물관|도서관|미술관|시장|체육관|구청|문화회관|백화점|터미널|컨벤션|호텔/.test(name);
    if (civic || (span >= 3200 && h >= (span >= 4600 ? 50 : 85)))
      label({x,z},name,civic ? '#375d83' : '#566477',11,[0],600);
  }
  return placed;
}

// A large picture that a canvas is about to draw, ready without a pause.
// An image element is decoded a second time, on the main thread, the first time a 2D canvas draws it: its decode() fills
// another cache. For the ground of the Seoul map (3901 x 3301) that was 126 ms on an Apple M5, the freeze when the map
// first opened. A bitmap is decoded off the main thread and a canvas takes it as it is.
// A bitmap stays decoded until it is closed, about 51 MB for that picture. So it is borrowed for one painting: whoever asks
// draws it and closes it at once (large-map.js). `bitmap: false` asks for the element, which the browser may drop and decode
// again as it sees fit. Where memory is short (a touch device) that is what comes anyway, and after any failure as well.
export function readyPicture(url, view = globalThis, bitmap = true) {
  const element = () => { const img = new view.Image(); img.src = url; return img.decode().then(() => img); };
  if (!bitmap || typeof view.createImageBitmap !== 'function' || view.matchMedia?.('(any-pointer: coarse)').matches) return element();
  return view.fetch(url).then(r => r.ok ? r.blob() : Promise.reject(Error(url + ' ' + r.status)))
    .then(blob => view.createImageBitmap(blob)).catch(element);
}
