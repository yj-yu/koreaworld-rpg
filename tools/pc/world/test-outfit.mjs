// Exercise the production worker, publication protocol and UE reader.
// Keep those heavier checks manual. Use only the bundled collection.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,rmSync,readFileSync,statSync,existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { collection } from '../../../public/avatar/collection.js';
import { dresser } from './dresser.mjs';
import { features } from './portrait.mjs';
import { srgb } from './palette.mjs';
import { parseArgs } from 'node:util';

const {values}=parseArgs({options:{all:{type:'boolean'},sanitize:{type:'boolean'}}});
const root=mkdtempSync(join(tmpdir(),'KO-OP-outfit-test-'));
try {
  const dim=new Set(),original=new Set();
  for(let i=0;i<=4096;i++) {
    const c=i/4096,u=srgb(c)/255;
    assert.ok(Math.abs(c-(u<=.04045?u/12.92:((u+.055)/1.055)**2.4))<.0045);
    if (c<=.05) {dim.add(u);original.add(Math.round(255*c));}
  }
  assert.ok(dim.size>4*original.size);
  console.log('[PASS] Distinct tones below 5% linear',original.size,dim.size);
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/outfit.cpp',import.meta.url));
  const file=join(root,'Outfit.kwo'),exe=join(root,'reader'+(process.platform==='win32'?'.exe':''));
  const flags=values.sanitize?['-fno-omit-frame-pointer','-fsanitize=address,undefined','-fno-sanitize-recover=all']:[];
  execFileSync(process.env.CXX||'c++',['-std=c++17','-O1','-Wall','-Wextra','-Werror',...flags,cpp,'-o',exe]);
  const looks=collection.map(({label,...rest})=>rest);
  const frame={player:{mode:'walk'}};
  for (const level of ['shared','mini','full','ultra']) {
    const d=dresser(root,13,level);
    try {
      assert.throws(()=>d.set({head:'invalid'}),/appearance/);
      assert.throws(()=>d.set(looks[0],{jaw:1.1}),/adjustment/);
      d.set(looks[2]);
      d.set(looks[1]);
      d.set(null);
      await d.idle();
      assert.equal(d.ready,0);
      assert.equal(d.summary,null);
      assert.equal(existsSync(file+'.partial'),false);
      if (level==='shared') assert.equal(existsSync(file),false);
      d.set(looks[2]);
      let serial=4;
      for(const k of values.all && level==='ultra'?looks.keys():[1,0]) {
        const sculpt=Object.fromEntries(features.map(([key],i)=>[key,(i+k)%2 ? 1:-1]));
        d.set(looks[k],sculpt);
        d.apply(frame);
        assert.equal(frame.player.outfit,undefined);
        serial++;
        await d.idle();
        d.set(structuredClone(looks[k]),{...sculpt});
        assert.equal(d.ready,serial);
        const {bytes,triangles,face}=d.summary;
        assert.equal(face,level!=='shared');
        assert.ok(triangles>1000 && bytes>1000 && bytes<96*1024**2);
        const data=readFileSync(file);
        assert.equal(data.length,bytes);
        assert.equal(data.readUInt32LE(8),serial);
        assert.equal(data.readUInt32LE(4),13);
        if (process.platform!=='win32') assert.equal(statSync(file).mode & 0o077,0);
        console.log(level,k,triangles,bytes);
        const movement=join(root,'Expression.kwe');
        const active=level==='full'||level==='ultra';
        assert.equal(!!d.summary.movementBytes,active);
        if(active) {
          assert.ok(d.summary.deforming>0 && d.summary.deforming<d.summary.rigid);
          assert.equal(statSync(movement).size,d.summary.movementBytes);
          if(process.platform!=='win32') assert.equal(statSync(movement).mode & 0o077,0);
        }
        const palette=join(root,'Palette.kwp');
        assert.equal(!!d.summary.paletteBytes,face);
        if (face) {
          assert.equal(statSync(palette).size,d.summary.paletteBytes);
          assert.equal(d.summary.paletteBytes,32+4*d.summary.vertices);
          if(process.platform!=='win32') assert.equal(statSync(palette).mode & 0o077,0);
        }
        const files=face?[file,active?movement:'-',palette]:[file];
        execFileSync(exe,files,{stdio:'inherit'});
        // Removing the optional companion does not invalidate the KWO1.
        if (face && k===1) execFileSync(exe,[file],{stdio:'inherit'});
        for (const mode of ['walk','drive','fly','walk']) {
          frame.player.mode=mode;
          d.apply(frame);
          assert.equal(frame.player.outfit,mode==='walk'?serial:undefined);
        }
      }
      d.follow({version:999});
      d.apply(frame);
      assert.equal(frame.player.outfit,undefined);
      d.set(looks[1]);
    } finally {await d.close();}
    assert.equal(d.ready,0);
    assert.throws(()=>d.set(null),/Closed/);
  }
  console.log('[PASS] Wardrobe switches, fallbacks, face controls, modes and private publication');
} finally {rmSync(root,{recursive:true,force:true});}
