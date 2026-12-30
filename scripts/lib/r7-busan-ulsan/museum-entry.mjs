// The two existing halls and the Blender entrance draw in one call.
// Emission is only an estimate for the game between dusk and dawn.
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {bakeEntryLight, glass} from '../entry-light.mjs';

function illuminate(u, y, v, r, g, b) {
  const x=Math.abs(u);
  if (y < 0) return [0,0];
  if (r>.97 && g>.7 && b<.5) return [.54,.018];
  if (y<.3) return [.004,.002];
  if (x<2.54 && v>22.47 && y>5.55 && y<6.5 && r>.5) return [.285,.009];
  if (glass(r,g,b)) {
    if (v>17.7 && y<5.5 && x<6.4)
      return x<2.09
        ? [.116+.97*r+.104*Math.max(0,y-3.36),.012]
        : [.021+.41*r, .049+.18*g];
    if (v>17.7) return [.007+.05*r, .068+.19*g];
    if (v< -17.8 && v> -37.25 && x<2.5) return [.074+.34*r,.027];
    return [.022,.044];
  }
  if (x<6.31 && v>17.77 && v<22.46 && y>5.29 && y<5.53) return [.073,.004];
  if (v>18 && v<18.3 && y<5.4) return [.008,.001];
  if (x<7 && v>18.3 && v<28.965 && y<5.3)
    return [.014 + .046*Math.min(1, y/3), .002];
  if (v>20 && v<22.6 && y>2.57 && y<11.1) return [.022+.034*Math.max(0,Math.sin(y)),.004];
  if (v>17.75 && v<18.05 && y>5) return [.027,.006];
  if (y>11.5) return [.002, .011];
  return [.004,.002];
}

export function westEntry(levels, plan) {
  levels.everyDevice=true;
  const dir=mkdtempSync(join(tmpdir(),'busan-museum-'));
  try {
    const py=resolve(import.meta.dirname,'../../blender/busan_museum.py');
    const input=join(dir,'plan.json'),output=join(dir,'triangles.json');
    writeFileSync(input, JSON.stringify(plan));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1',
      '-P',py,'--',input,output], {stdio:['ignore','inherit','inherit']});
    for (const [fine,col,...points] of JSON.parse(readFileSync(output,'utf8')))
      if (!(fine?levels.d:levels.b).pushTri(0,...points,col)) throw Error('Invalid Busan Museum face');
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
  return (doc,id) => bakeEntryLight(doc,id+'_panel',illuminate,-plan.west[2]*180/Math.PI);
}
