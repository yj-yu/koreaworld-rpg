// The original position, stage house and outline stay with sejong.mjs.
// The two glazing atlases share a single opaque material with the stone.
import { PNG } from 'pngjs';
import { hexToLinear } from '../../lib/leveled-kit.mjs';

const swatches = {
  turf:      [0x85935e, [29, 36, 34], 234, 3],
  moss:      [0x76885c, [26, 35, 29], 230, 4],
  timber:    [0xab6741, [87, 62, 48], 182, 7],
  limestone: [0xc9c7bd, [57, 58, 61], 201, 7],
  ash:       [0xa6a7a4, [42, 43, 48], 195, 12],
  paving:    [0xd3d0c6, [50, 53, 60], 180, 6],
  band:      [0xdedbd3, [65, 66, 69], 169, 10],
  edge:      [0x969187, [36, 40, 52], 198, 12],
  tile:      [0xc1bdb4, [58, 59, 65], 170, 8],
  roof:      [0xe1dfd8, [67, 71, 78], 174, 36],
  shell:     [0x969798, [39, 44, 57], 149, 54],
  seam:      [0x6a706f, [31, 35, 41], 157, 49],
  cap:       [0xabafb1, [56, 59, 68], 131, 98],
  return:    [0x494f54, [30, 35, 47], 132, 92],
  frame:     [0x354147, [22, 26, 36], 115, 109],
  muntin:    [0x526068, [41, 46, 57], 110, 68],
  bright:    [0x9aa9af, [81, 87, 95], 91, 131],
  rail:      [0x495358, [46, 50, 60], 103, 134],
  brass:     [0xa48750, [163, 120, 67], 122, 131],
  sign:      [0xe07a3c, [189, 112, 54], 152, 19],
  slat:      [0x737a79, [42, 42, 46], 127, 82],
  lamp:      [0xe4e0d5, [255, 227, 174], 119, 15],
  smoke:     [0x455f6b, [74, 83, 105], 72, 69],
  sky:       [0x627f93, [128, 138, 167], 78, 82],
  ink:       [0x2a3844, [34, 41, 53], 91, 68],
  door:      [0x778891, [209, 175, 132], 74, 79],
  glow:      [0x7b929c, [159, 149, 143], 73, 61],
  sun:       [0xc6ba9b, [247, 201, 143], 103, 44],
  east:      [0xb7c9d2, [0, 0, 0], 69, 66],
  north:     [0xafc3cf, [0, 0, 0], 70, 70],
  frosted:   [0xc0cdc8, [110, 126, 144], 105, 32],
  pale:      [0xc9d4cf, [126, 137, 151], 100, 32],
  ice:       [0xbccac6, [96, 115, 135], 106, 32],
};

const code = rgb => rgb.map(v => Math.round(v * 255)).join();
const names = Object.keys(swatches);
const tag = new Map(names.map(k => [code(hexToLinear(swatches[k][0])), k]));
export const colours = Object.fromEntries(names.map(k => [k, swatches[k][0]]));
const clamp = v => Math.max(0, Math.min(1, v));
const square = t => t*t;
const rgb = values => values.map(v => Math.round(255 * clamp(v/255)));
const W = 512, H = 128;

// The lobby has a curved white shell behind its curtain wall. Vary the
// daytime reflections and the light inside it with one shared UV set.
function foyer(x, h, park) {
  const centre = park ? 2 : 21;
  const a = (x - centre) / (park ? 32 : 24);
  const hem = 7.2 + 10.8*square(a);
  const vault = clamp((h - hem)*1.6) * clamp((24 - h)*.45);
  const reveal = clamp(1 - Math.abs(h - hem + .35)*1.3);
  const span = park ? 9.45 : 8.16;
  const rib = h < hem + .5 ? Math.cos((x + 12.7) * Math.PI / span)**98 : 0;
  const shaft = h < hem + .4 ? Math.cos((x + 12.34) * Math.PI / span)**116 : 0;
  const baffle = .67 + .33*Math.sin(h * .15 + x * .03);
  const gleam = .86 + .14*Math.cos(x * .89 + .15*h);
  const hall = .39 + .27 * gleam + .09*Math.cos(h * .69);
  const white = vault * baffle * gleam;
  const light = .47+.53*Math.cos(x*.53)**2;
  const lamp = Math.exp(-square((h - 2.7)/2.7))*light;
  const ribbon = (h>4.7 && h<5.18 && Math.abs(a)<.84)? 1 : 0;
  const sky = .8+.2*Math.sin(1.6*x + h*.12);
  const panel = (Math.floor(x*.58)+22)%3;
  const reflection = 18*sky - 24 + 8*panel + 17*Math.cos(h*.29);
  const column = 63*rib-37*shaft+16*ribbon;
  const w = 93*white + column + 42*reveal;
  return [
    [71+72*hall+w+reflection, 99+64*hall+w*.89+reflection, 115+56*hall+w*.77+reflection],
    [32+41*hall+w*1.43+111*lamp, 42+56*hall+w*1.32+77*lamp, 64+69*hall+w*1.27+41*lamp],
  ];
}

export function surfaces(doc) {
  if (tag.size !== names.length || names.length >= 64) throw Error('Sejong palette collision');
  const root = doc.getRoot(), [node] = root.listNodes(), [prim] = node.getMesh().listPrimitives();
  const day = new PNG({ width: W, height: H }), night = new PNG({ width: W, height: H });
  const pbr = new PNG({ width: W, height: 1 });
  day.data.fill(255);
  for (let i = 0; i < W; i++) {
    const key = i < 64 ? names[i-1] : i < 256 ? 'east' : i < 448 ? 'north' : 'paving';
    const [,base,rough,metal] = swatches[key] || [0,[42,44,49],190,11];
    pbr.data.set([255,rough,metal,255], i*4);
    for (let j = 0; j < H; j++) {
      const p = (j*W+i)*4;
      let light = base;
      if (i>=64 && i<448) {
        const east = i<256;
        const x = -40 + 90*(i-(east ? 64 : 256))/191;
        const pair = foyer(x, j*26/(H-1), east);
        day.data.set([...rgb(pair[0]),255], p);
        light = pair[1];
      } else if (i>=448) {
        const x = (i-448)/63*104-50, z = j/(H-1)*92-48;
        const tint = 229+((i*11+j*13+i*j*5)%26);
        day.data.set([tint,tint,tint,255], p);
        const a = Math.exp(-square((x-8.8)/6)-square((z+34.8)/3));
        const b = Math.exp(-square((x-36)/4)-square((z-35.2)/3));
        const c = Math.exp(-square((x-43.5)/4)-square((z+30.2)/4));
        const stair = Math.exp(-square((x-44.1)/5)-square((z+6.25)/5.1));
        const g = a+b+c+.83*stair;
        light = [39+126*g,42+99*g,51+62*g];
      }
      night.data.set([...rgb(light),255], p);
    }
  }
  const positions = prim.getAttribute('POSITION'), colour = prim.getAttribute('COLOR_0');
  const uv = new Uint16Array(positions.getCount()*2), unit = node.getScale()[0];
  for (let i = 0; i < positions.getCount(); i++) {
    const [x,y,z] = positions.getElement(i,[]).map(q=>q*unit);
    const col = colour.getElement(i,[]), key = tag.get(code(col));
    let u = names.indexOf(key)+1, v = .5;
    if (key==='east' || key==='north') {
      const park = key==='east';
      u = (park?64:256) + 191*clamp(((park?z:x)+40)/90);
      v = clamp(y/26);
    } else if (key==='paving') {
      u = 448 + 63*clamp((x+50)/104);
      v = clamp((z+48)/92);
    } else if (key==='door' || key==='glow') {
      const gain = .64 + .58*clamp(y/3.6);
      colour.setElement(i,col.map(q=>clamp(q*gain)));
    }
    uv[2*i] = Math.round((u+.5)*65535/W);
    uv[2*i+1] = Math.round((v*(H-1)+.5)*65535/H);
  }
  prim.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(root.listBuffers()[0])
    .setType('VEC2').setNormalized(true).setArray(uv));
  const map = (name,png) => doc.createTexture(name).setMimeType('image/png').setImage(PNG.sync.write(png));
  const mat = prim.getMaterial().setExtras({receiveShadow:true})
    .setBaseColorTexture(map('Glazed lobby and plaza',day))
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(map('Lobby light',night))
    .setRoughnessFactor(1).setMetallicFactor(1).setMetallicRoughnessTexture(map('Stone and metal',pbr));
  for (const t of [mat.getBaseColorTextureInfo(),mat.getEmissiveTextureInfo(),mat.getMetallicRoughnessTextureInfo()])
    t.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}
