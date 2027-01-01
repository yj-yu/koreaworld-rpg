import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { decodeChunk } from '../src/chunk-format.js';
import { parseRoadNames } from '../src/traffic/road-names.js';

const read = file => readFileSync('public/' + file);
const json = name => JSON.parse(read('data/' + name + '.json'));
const { chunks, grid, origin } = JSON.parse(read('chunks/manifest.json'));

// Bin each path by its entire bounding box, not the chunk that owns it.
// Supersample a tile at a time so the browser only needs one flattened image.
export async function streets(pixels) {
  const { nx:width, nz:height, cell, x0, z0 } = grid;
  const size = 400, bins = new Map();
  const styles = [
    'fill="#b0da99"', 'fill="#e2e0db"', 'fill="#d1d3d6"', 'fill="#c2ccd5"',
    'stroke="#e1ca9f" stroke-width="5"', 'stroke="#fffdf3" stroke-width="5"',
    'stroke="#d3cdc2" stroke-width="13"', 'stroke="#ffffff" stroke-width="8"',
    'stroke="#c6bfae" stroke-width="21"', 'stroke="#fffdf7" stroke-width="15"',
    'stroke="#d8ad55" stroke-width="24"', 'stroke="#fff1bb" stroke-width="18"'
  ];
  function add(pts, layer, polygon = false) {
    if (pts.length < 4) return;
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity, d = 'M';
    for (let i = 0; i < pts.length; i += 2) {
      const x = Math.round(pts[i]-x0+cell/2), y = Math.round(pts[i+1]-z0+cell/2);
      l = Math.min(l,x); t = Math.min(t,y); r = Math.max(r,x); b = Math.max(b,y);
      d += x+','+y+' ';
    }
    if (polygon) d += 'Z';
    const tile = v => Math.floor(v/(cell*size));
    for (let j = Math.max(0,tile(t-15)); j <= tile(b+15) && j*size < height; j++)
      for (let i = Math.max(0,tile(l-15)); i <= tile(r+15) && i*size < width; i++) {
        const k = j*100+i;
        if (!bins.has(k)) bins.set(k,styles.map(()=>[]));
        const bin = bins.get(k);
        bin[layer].push(d);
        if (!polygon && layer >= 6) bin[layer+1].push(d);
      }
  }
  for (const [,,p] of json('seoul-small-parks').p) add(p,0,true);
  for (const { file } of Object.values(chunks)) {
    const { buildings, roads } = decodeChunk(read('chunks/'+file));
    for (const { pts,h } of buildings) add(pts,h >= 50 ? 3 : h >= 18 ? 2 : 1,true);
    for (const { pts,c } of roads) if (c <= 7)
      add(pts,c >= 6 ? 4 : c === 5 ? 5 : c === 4 ? 6 : c === 3 ? 8 : 10);
  }
  for (const [k,bin] of bins) {
    const x = k%100*size, y = Math.floor(k/100)*size;
    const w = Math.min(size,width-x), h = Math.min(size,height-y);
    let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="'+2*w+'" height="'+2*h+'" viewBox="'+[x*cell,y*cell,w*cell,h*cell].join(' ')+'" fill="none" stroke-linejoin="round" stroke-linecap="round">';
    bin.forEach((paths,index) => {
      for (let i = 0; i < paths.length; i += 500)
        svg += '<path '+styles[index]+' d="'+paths.slice(i,i+500).join('')+'"/>';
    });
    const rgba = await sharp(Buffer.from(svg+'</svg>')).resize(w,h).ensureAlpha().raw().toBuffer();
    for (let j = 0, p = 0; j < h; j++) for (let i = 0; i < w; i++,p+=4) {
      const q = ((y+j)*width+x+i)*3, a = rgba[p+3]/255;
      for (let c = 0; c < 3; c++) pixels[q+c] = Math.round(pixels[q+c]*(1-a) + rgba[p+c]*a);
    }
    bins.delete(k);
  }
}

export function annotations() {
  const labels = [];
  const add = (type,name,x,z) => labels.push([type,name,Math.round(x),Math.round(z)]);
  const geo = (type,name,lat,lon) => add(type,name,(lon-origin.lon)*origin.kx,(origin.lat-lat)*origin.kz);
  const river = json('han-river');
  for (const [lat,lon] of river.spine) geo('river','한강',lat,lon);
  for (const [name,a,b,c,d] of river.bridges) geo('bridge',name,(a+c)/2,(b+d)/2);
  for (const key of ['seoul-streams','seoul-parks','hanriver-parks','seoul-markets'])
    for (const p of json(key)) geo(key.includes('park') ? 'park' : key.includes('market') ? 'market' : 'water',p.name,...p.c);
  for (const [name,area,pts] of json('seoul-small-parks').p.sort((a,b)=>b[1]-a[1])) {
    if (!name || area < 1200 || name.length > 13) continue;
    let x=0,z=0;
    for (let i=0;i<pts.length;i+=2) { x+=pts[i]; z+=pts[i+1]; }
    add('park',name,x*2/pts.length,z*2/pts.length);
  }
  for (const [name,lat,lon] of json('seoul-emergency').hospitals)
    if (name.length <= 11) geo('hospital',name,lat,lon);
  for (const [name,,lat,lon] of json('seoul-intersections-raw').rows)
    if (name.length <= 9 && /(사거리|삼거리|오거리|육거리|교차로)$/.test(name)) geo('junction',name,lat,lon);
  // TL_SPRD_MANAGE, Ministry of the Interior and Safety. Keep a point on
  // the longest segment of each named avenue within each 2 km tile.
  const { tiles,tile } = json('road-names/index');
  for (const id of tiles) {
    const data = parseRoadNames(Uint8Array.from(read('data/road-names/rn_'+id+'.bin')).buffer);
    const best = new Map(), a = data.segs;
    for (let i=0;i<a.length;i+=6) {
      const name=data.names[a[i+4]][0], x=(a[i]+a[i+2])/2, z=(a[i+1]+a[i+3])/2;
      if (!/로$/.test(name) || name.length > 9 || Math.floor(x/tile)+'_'+Math.floor(z/tile) !== id) continue;
      const len=Math.hypot(a[i]-a[i+2],a[i+1]-a[i+3]);
      if (len > (best.get(name)?.len || 45)) best.set(name,{x,z,len});
    }
    for (const [name,p] of best) add('street',name,p.x,p.z);
  }
  writeFileSync('public/data/seoul-labels.json',JSON.stringify(labels));
  console.log('Map annotations',labels.length);
}
