// Offline only. The airport layer supplies the adjoining wings and boarding.
// This is the original landmark's street wall in its existing runway frame.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {PNG} from 'pngjs';
import {hexToLinear} from '../leveled-kit.mjs';

// Albedo, light through the material, roughness, metalness. These tags also
// identify the original lamps on the airfield side after the meshes weld.
const palette={
  lower:[0x3c5663,[44,69,77],68,89],
  shaded:[0x263f4a,[23,42,56],74,78],
  bay:[0x497082,[59,70,75],52,96],
  tint:[0x476b80,[57,67,73],52,96],
  sky:[0x51758a,[59,69,78],48,92],
  upper:[0x213945,[30,45,54],54,92],
  door:[0x637e84,[148,171,163],46,65],
  fixed:[0x465e68,[95,125,131],55,77],
  stone:[0xaea89a,[55,50,45],215,6],
  seal:[0x23343d,[8,13,16],142,43],
  rim:[0xbcc6c7,[52,62,70],99,88],
  skyline:[0x7295a7,[27,44,62],60,88],
  upperLight:[0xc0c7bb,[255,224,166],110,22],
  granite:[0x827e78,[28,28,26],193,11],
  shadow:[0x28353d,[13,17,19],149,32],
  pearl:[0xd6dad7,[85,92,98],78,101],
  shade:[0x46545e,[22,28,32],134,51],
  muted:[0x708588,[85,92,102],71,66],
  amber:[0xbda27a,[246,192,109],119,72],
  truss:[0x564d45,[44,39,35],126,75],
  bronze:[0x958365,[98,81,53],97,117],
  steel:[0x899598,[59,62,69],92,118],
  rib:[0x686762,[57,52,48],140,64],
  seam:[0x788588,[33,32,36],132,57],
  threshold:[0x30505c,[53,75,86],69,53],
  line:[0xf7f8e9,[255,244,198],153,14],
  kick:[0x69777b,[23,30,39],86,96],
  frost:[0xccd3c6,[97,123,134],127,41],
  reflect:[0x8a9f9f,[172,154,122],54,77],
  frame:[0x738184,[70,80,78],98,94],
  signal:[0x5db59d,[88,206,173],66,11],
  guide:[0xacc6cd,[194,219,215],143,32],
  roofsky:[0x7597ac,[43,60,83],63,55],
  roofshade:[0x6d8da2,[33,54,64],57,66],
  diffuser:[0xa1b8bf,[97,113,114],90,32],
  blue:[0x1761a0,[26,84,147],72,74],
  glint:[0x619ccb,[77,164,211],92,68],
  grout:[0x736f66,[26,26,30],205,6],
  mat:[0x444b4e,[41,39,34],191,12],
  apronLight:[0xdfddd2,[230,219,174],111,20],
};

export function buildGlazing(L,project,section) {
  const scratch=mkdtempSync(join(tmpdir(),'tae-kerb-'));
  try {
    const input=join(scratch,'profile.json'), output=join(scratch,'hall.json');
    const paint=Object.fromEntries(Object.entries(palette).map(([name,[hex]])=>[name,hex]));
    writeFileSync(input,JSON.stringify({paint,section}));
    const script=join(import.meta.dirname,'../../blender/daegu_airport.py');
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',script,'--',input,output],{stdio:['ignore','inherit','inherit']});
    for(const [fine,colour,...vs] of JSON.parse(readFileSync(output,'utf8'))) {
      if(!(fine?L.d:L.b).pushTri(0,...vs.map(v=>project(...v)),colour)) throw Error('Invalid TAE face');
    }
  } finally {
    rmSync(scratch,{recursive:true,force:true});
  }
}

const cap=x=>Math.min(1,Math.max(0,x));
const bell=x=>Math.exp(-x*x);
const toByte=x=>Math.round(255*cap(x/255));
const glass=new Set(['bay','tint','sky']);
const door=new Set(['door','fixed']);
const names=Object.keys(palette);
const code=rgb=>rgb.map(v=>Math.round(v*255)).join();
const tags=new Map(names.map(name=>[code(hexToLinear(palette[name][0])),name]));
const W=256,H=128;

// One row of the material map and one small light map cover every part,
// including the close and distant sets. The left quarter holds the plain
// swatches. The remaining three sections cover the walk, wall and doors.
function maps(){
  if(tags.size!==names.length||names.length>=64) throw Error('TAE material collision');
  const light=new PNG({width:W,height:H}), surface=new PNG({width:W,height:1});
  for(let i=0;i<W;i++) {
    const name=i<64?names[i-1]:i<128?'stone':i<224?'bay':'door';
    const [,value,rough,metal]=palette[name]||[0,[0,0,0],176,19];
    surface.data.set([255,rough,metal,255],4*i);
    for(let j=0;j<H;j++) {
      let rgb=value;
      const y=j/(H-1);
      if(i>=64&&i<128) {
        const x=(i-64)*88/63-44, v=9*y;
        const threshold=[-27,0,27].reduce((a,u)=>a+bell((x-u)*.19),0);
        const path=bell((v-2.08)*.38)*threshold;
        const edge=bell((v-5.56)*.51)*(.27+.73*Math.cos(.58*x)**2);
        rgb=[25+103*path+52*edge,29+92*path+53*edge,33+62*path+59*edge];
      } else if(i>=128&&i<224){
        const x=(i-128)/95*88, h=19*y, cell=Math.floor(x/2.75);
        const transom=bell((h-11.13)*3.6)+.26*bell((h-7.73)*4);
        const lit=.43+.33*Math.sin(1.42*cell+.69)**2+.24*Math.sin(1.14*x)**2;
        const shade=.54+.46*Math.sin(.33*x+.76)**2;
        const glow=lit*(.56+.40*shade)*(.77+transom*.63);
        rgb=[17+87*glow,29+95*glow,43+87*glow];
      } else if(i>=224) {
        const x=(i-224)/31;
        const glow=.32+.29*Math.cos(3.5*y)**2+.16*Math.sin(3.7*Math.PI*x)**2+.22*bell((y-.78)*11);
        rgb=[230*glow,221*glow,176*glow];
      }
      light.data.set([...rgb.map(toByte),255],4*(j*W+i));
    }
  }
  return {light,surface};
}

export function arrivalMaterial(doc,angle) {
  const root=doc.getRoot(),[node]=root.listNodes(),[p]=node.getMesh().listPrimitives();
  const unit=node.getScale()[0], pos=p.getAttribute('POSITION'), rgb=p.getAttribute('COLOR_0');
  const uv=new Uint16Array(pos.getCount()*2);
  const c=Math.cos(angle),s=Math.sin(angle);
  for(let i=0;i<pos.getCount();i++) {
    const [x,y,z]=pos.getElement(i,[]).map(a=>a*unit);
    const u=x*c+z*s, v=z*c-x*s;
    const colour=rgb.getElement(i,[]), name=tags.get(code(colour));
    let col=names.indexOf(name)+1, row=.5, gain=1;
    if(glass.has(name)) {
      col=128+95*cap(.5+u/88);
      row=y/19;
      gain=.40+.93*row;
    } else if(door.has(name)) {
      const centre=Math.round(u/27)*27;
      col=224+31*cap(.5+(u-centre)/10);
      row=cap((y-.19)/2.34);
      gain=.64+.61*row;
    } else if(name==='stone') {
      col=64+63*cap(.5+u/88);
      row=cap((v-21.24)/9);
      gain=.64+.4*row;
    }
    if(gain!==1)rgb.setElement(i,colour.map(n=>cap(n*gain)));
    uv[2*i]=Math.round(65535*(col+.5)/W);
    uv[2*i+1]=Math.round(65535*(.5+row*(H-1))/H);
  }
  p.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setNormalized(true).setArray(uv).setBuffer(root.listBuffers()[0]));
  const {light,surface}=maps();
  const texture=(label,png)=>doc.createTexture(label).setMimeType('image/png').setImage(new Uint8Array(PNG.sync.write(png)));
  const mat=p.getMaterial().setExtras({receiveShadow:true}).setMetallicFactor(1).setRoughnessFactor(1)
    .setMetallicRoughnessTexture(texture('Daegu glass, granite and steel',surface))
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(texture('Daegu lobby and kerb lights',light));
  for(const t of [mat.getEmissiveTextureInfo(),mat.getMetallicRoughnessTextureInfo()])
    t.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}
