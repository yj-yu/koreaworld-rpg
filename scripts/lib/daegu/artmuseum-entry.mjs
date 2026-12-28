// The gallery wings and the Blender portico draw in one call.
// Emission is only an estimate for the game between dusk and dawn.
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {bakeEntryLight, glass} from '../entry-light.mjs';

function illuminate(u,y,v,r,g,b) {
  const h=y+7.4, inPorch=u> -38.6&&u< -32.56&&v< -42;
  if (h<-.5) return [0,0];
  if (r>.97 && g>.65 && b<.5) return [.52,.014];
  if (h<.05 && v< -42 && u< -32) return [.007,.004];
  if (glass(r,g,b)) {
    if (inPorch && h<3.4 && u> -32.85) {
      const shade=Math.min(1,h/2);
      return r>.033 ? [.081+.97*r+.075*shade,.008] : [.014+.19*r,.092+.028*shade];
    }
    if (v< -40.5 || u< -53 && v< -16.3) {
      const warmth=Math.max(0,1-h/8);
      const lamp=h>2.7&&h<6.7&&u< -45&&u> -58 ? .026*(1+Math.cos(.86*u)) : 0;
      return [.004+.17*r+.036*warmth+lamp,.016+.72*r+.36*g];
    }
    return [.013,.059];
  }
  // Existing shaded panes on both wings use a neutral warm grey.
  if (Math.abs(r-.275)<.01 && Math.abs(b-.2)<.014) return [.101,.019];
  if (inPorch && u< -32.77 && u> -33.05 && h<3.42)
    return r>.69 ? [.287,.064] : [.003,.001];
  if (inPorch) return [.03+.05*Math.max(0,1-h/7),.007];
  if (u< -35 && v< -41.9 && h<.23)
    return [.01+.04*Math.max(0,1-Math.abs(v+54)/9),.004];
  if (v< -40 || u< -53) return [.006,.008];
  return [.003,.003];
}

export function galleryEntry(levels, plan) {
  levels.everyDevice=true;
  const dir=mkdtempSync(join(tmpdir(),'daegu-art-museum-'));
  try {
    const py=resolve(import.meta.dirname,'../../blender/daegu_art_museum.py');
    const input=join(dir,'plan.json'),output=join(dir,'triangles.json');
    writeFileSync(input, JSON.stringify(plan));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1',
      '-P',py,'--',input,output], {stdio:['ignore','inherit','inherit']});
    for (const [fine,col,...points] of JSON.parse(readFileSync(output,'utf8')))
      if (!(fine?levels.d:levels.b).pushTri(0,...points,col)) throw Error('Invalid Daegu Art Museum face');
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
  return (doc,id) => bakeEntryLight(doc,id+'_panel',illuminate,plan.angle*180/Math.PI);
}
