// Rebuild one Honam terminal at a time, keeping its original shell, canonical
// watermark path and placement data. HERO_OUT previews do not update the game.
import { PNG } from 'pngjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerFiles } from '../watermark-assets.mjs';
import { exportLeveled } from './leveled-kit.mjs';
import { buildHonamPatch, HONAM_OVERRIDES } from '../patches/place-honam-landmarks.mjs';

export async function exportTerminal(L,id,plan,{script,finish,register}) {
  script = fileURLToPath(script);
  const folder = mkdtempSync(join(tmpdir(),id+'-'));
  const input = join(folder,'plan.json'), output = join(folder,'terminal.json');
  try {
    writeFileSync(input,JSON.stringify(plan));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1',
      '-P',script,'--',input,output],{stdio:'inherit'});
    const model = JSON.parse(readFileSync(output,'utf8'));
    for (const [n,[corners,idx]] of model.meshes.entries()) {
      const triangles = (n ? L.d : L.b).pushIndexedMesh(0,corners.map(v=>v.slice(0,3)),corners.map(v=>v.slice(3,6)),
        corners.map(v=>[(248+v[6])/255,v[7]/255,v[8]/255]),idx);
      if (triangles*3!==idx.length) throw Error(id+' lost approach triangles');
    }

    // Keep the canonical watermark path even for isolated HERO_OUT previews.
    const preview = process.env.HERO_OUT;
    mkdirSync(join(folder,'models/heroes'),{recursive:true});
    const stats = await exportLeveled(L,id,{finish,root:folder});
    const file = join('models/heroes',id+'.glb');
    writeFileSync(join(preview || 'public/models/heroes',id+'.glb'),readFileSync(join(folder,file)));
    if (!preview) {
      register(id,plan,model);
      registerFiles([join('public',file)]);
    }
    console.log(stats);
  } finally {
    rmSync(folder,{recursive:true,force:true});
  }
}

function replace(file, before, after) {
  const text = readFileSync(file,'utf8');
  if (text.split(before).length!==2) throw Error('Unexpected registration format '+file);
  if (before!==after) writeFileSync(file,text.replace(before,()=>after));
}

function grade(id,pad) {
  const path = 'public/data/korea-atlas.json';
  const {pads} = JSON.parse(readFileSync(path)).cfg;
  const [tx,tz,q,cells] = pad, touched = new Set(cells.map(([k])=>k+q));
  const next = [...pads];
  for (const [i,[x,z,m,offsets,,wet=[],sand=[],,paint=[]]] of pads.entries()) {
    if (tx!==x || tz!==z) continue;
    if (q===m && pads[i].length===4 && JSON.stringify(pads[i])===JSON.stringify(pad)) {
      next[i]=pad;
    } else if (q===m || touched.has(m) || [...offsets,...wet,...sand,...paint].some(([k])=>m+k===q || touched.has(m+k))) {
      throw Error('Overlapping ground pad for '+id);
    }
  }
  if (!next.includes(pad)) next.push(pad);
  replace(path,JSON.stringify(pads),JSON.stringify(next));
}

export function placeTerminal(id,patch,pad) {
  const prior=HONAM_OVERRIDES[id];
  const indent = obj => JSON.stringify(obj,null,1).replaceAll('\n','\n ')
    .replace(/\[\s*(-?[\d.]+(?:,\s+-?[\d.]+)*)\s*\]/g,(_,v)=>'['+v.replace(/\s+/g,' ')+']');
  const proposed=buildHonamPatch([],{[id]:patch});
  const original=buildHonamPatch([],{});
  replace('scripts/patches/honam-overrides.json',indent(prior),indent(patch));
  for (const path of ['public/data/landmarks-meta.json','public/data/landmark-tree-clear.json'])
    replace(path,original[path],proposed[path]);
  grade(id,pad);
}

const {min,max,round}=Math;
function finishes(doc,name,swatch) {
  const labels = ['Glazing and masonry','Shelter lighting',name+' surfaces'];
  const maps = labels.map(()=>new PNG({width:256,height:256}));
  const f=x=>min(1,max(0,(x%64-2)/59));
  for (let j=0;j<256;j++) for (let i=0;i<256;i++) {
    const [color,glow,rough,metal]=swatch(4*(j>>6)+(i>>6),f(i),1-f(j));
    const offset=4*(j*256+i);
    for (const [m,rgb] of [color,glow,[255,rough,metal]].entries())
      maps[m].data.set([...rgb.map(k=>min(255,max(0,k))),255],offset);
  }
  return maps.map((m,i)=>doc.createTexture(labels[i]).setImage(PNG.sync.write(m)).setMimeType('image/png'));
}

// The exporter welds colours. Carry two UV bytes and a grey tint through
// the weld, then turn them into conventional colour and UV attributes.
export function terminalFinish({b,d},name,swatch) {
  for (const builder of [b,d]) for (const {color} of builder.buckets)
    for (let i=0;i<color.length;i+=3)
      if(round(color[i]*255)>248) throw Error(name+' shell colour conflict');
  return doc=>{
    const [p]=doc.getRoot().listMeshes()[0].listPrimitives();
    const rgb=p.getAttribute('COLOR_0').getArray(), uv=new Uint8Array(rgb.length/3*2);
    for (let i=0,j=0;i<rgb.length;i+=3,j+=2) {
      if (rgb[i]>248) {
        uv[j]=rgb[i+1]; uv[j+1]=rgb[i+2];
        rgb.fill(255-(255-rgb[i])*31,i,i+3);
      } else {
        uv[j]=8; uv[j+1]=32;
      }
    }
    p.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(p.getAttribute('POSITION').getBuffer())
      .setType('VEC2').setArray(uv).setNormalized(true));
    const [color,glow,orm]=finishes(doc,name,swatch);
    const material=p.getMaterial().setBaseColorTexture(color).setEmissiveTexture(glow).setEmissiveFactor([1,1,1])
      .setMetallicFactor(1).setRoughnessFactor(1).setMetallicRoughnessTexture(orm).setExtras({receiveShadow:true});
    for (const info of [material.getBaseColorTextureInfo(),material.getEmissiveTextureInfo(),material.getMetallicRoughnessTextureInfo()])
      info.setWrapS(33071).setWrapT(33071).setMinFilter(9729).setMagFilter(9729);
  };
}
