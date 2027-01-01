// Preserve distances and orientation on a small screen. Labels can move
// away from a dense group, but the pin and every route segment stay put.
export function project(stops) {
  const xs = stops.map(r=>r.x), zs = stops.map(r=>r.z);
  const left = Math.min(...xs), top = Math.min(...zs);
  const width = Math.max(...xs) - left, height = Math.max(...zs) - top;
  const scale = Math.min(258 / (width || 1), 134 / (height || 1));
  const pins = stops.map(({x,z})=>({
    x:150 + (x-left-width/2)*scale,
    y:88 + (z-top-height/2)*scale
  }));
  const labels = [];
  for (const pin of pins) {
    let best = Infinity, chosen;
    for (let y=16;y<=160;y+=8) {
      for (let x=16;x<=284;x+=8) {
        if (labels.some(other=>Math.hypot(x-other.x,y-other.y)<31)) continue;
        if (pins.some(other=>other!==pin && Math.hypot(x-other.x,y-other.y)<18)) continue;
        const cost = Math.hypot(pin.x-x,pin.y-y);
        if (cost < best) {
          best = cost;
          chosen = {x,y};
        }
      }
    }
    labels.push(chosen);
  }
  return { pins, labels };
}

export function itinerary(parent,route,state,en,label) {
  const ns = 'http://www.w3.org/2000/svg';
  const map = document.createElementNS(ns,'svg');
  map.setAttribute('viewBox','0 0 300 176');
  map.setAttribute('class','relay-map');
  map.setAttribute('role','img');
  function add(tag,attributes) {
    const node = document.createElementNS(ns,tag);
    for (const [key,value] of Object.entries(attributes)) node.setAttribute(key,String(value));
    map.appendChild(node);
    return node;
  }
  const {pins,labels} = project(route.stops);
  const order = state.log.map(([at])=>at);
  const description = (order.length ? order : [0]).map(i=>label(route.stops[i])).join(' → ');
  map.setAttribute('aria-label',(en ? 'Planned handoffs ' : '인계 순서 ') + description);
  const segment = (a,b,stroke,width) => add('line',{
    x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke,'stroke-width':width
  });
  for (const [i,id] of order.entries()) {
    if (!i) continue;
    const last = i === order.length-1;
    segment(pins[order[i-1]],pins[id],last ? '#f8ca89' : '#619baf',last ? 3 : 2);
  }
  for (const [i,pin] of pins.entries()) {
    segment(pin,labels[i],'#c6dce7',1);
    add('circle',{ cx:pin.x,cy:pin.y,r:3,fill:'#c6dce7' });
  }
  for (const [i,pos] of labels.entries()) {
    const here = state.at === i;
    add('circle',{cx:pos.x,cy:pos.y,r:13,fill:here ? '#91efd9' : '#25455d',stroke:'#9abfd4'});
    add('text',{x:pos.x,y:pos.y+5,'text-anchor':'middle','font-size':14,'font-weight':700,
      fill:here ? '#103337' : '#fff'}).textContent = String(i+1);
  }
  parent.appendChild(map);
}
