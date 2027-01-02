// Both roots must be built from the revisions documented in README.md.
// Run this file from the repository with local npm dependencies installed.
import {spawn} from 'node:child_process';
import {resolve,join} from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {PNG} from 'pngjs';
import {serve} from '../seoul-coop/fixture.mjs';
import {groups,profiles} from './scenario.mjs';

const [base,branch,out,device,language] = process.argv.slice(2);
if (!base || !branch || !out || !Object.hasOwn(profiles,device) || !['en','ko'].includes(language)) {
  throw Error('Expected base-root branch-root output-folder pc|mobile|landscape ko|en');
}
if (resolve(base)===resolve(branch)) throw Error('Use two separate checkouts');
const prefix = device+'-'+language;
const scratch = resolve(out,'proof',prefix);
const pages = resolve(out,'sheets');
const scenario = 'design-principle/changes/light/scenario.mjs';

async function compare() {
  const before = await serve(resolve(base));
  const after = await serve(resolve(branch));
  try {
    await new Promise((done,fail)=>{
      const child = spawn(process.execPath,[
        'design-principle/visual-review.mjs',
        '--before',before.url,'--after',after.url,
        '--scenario',scenario,'--out',scratch
      ],{
        stdio:'inherit',
        env:{...process.env,LIGHT_LANGUAGE:language,LIGHT_DEVICE:device}
      });
      child.once('error',fail);
      child.once('exit',(code,signal)=>{
        if (!code && !signal) done();
        else fail(Error('Visual review failed '+(signal ?? code)));
      });
    });
  } finally {
    before.close();
    after.close();
  }
}

const [width,height] = profiles[device];
const horizontal = device==='mobile';
async function load(frame,side) {
  const bytes = await readFile(join(scratch,frame,device+'-'+side+'.png'));
  const png = PNG.sync.read(bytes);
  if (png.width!==width || png.height!==height) throw Error('Incorrect frame size '+frame);
  return png;
}

async function sheet(tag,frames,side) {
  const output = new PNG({
    width:horizontal ? frames.length*width : width,
    height:horizontal ? height : height*frames.length
  });
  for (const [i,frame] of frames.entries()) {
    const png = await load(frame,side);
    PNG.bitblt(png,output,0,0,width,height,horizontal?width*i:0,horizontal?0:height*i);
  }
  const filename = prefix+'-'+tag+'-'+side+'.png';
  await writeFile(join(pages,filename),PNG.sync.write(output,{deflateLevel:9}));
}

async function assemble() {
  await mkdir(pages,{recursive:true});
  // The quest picker focus ring may change during capture. Preserve
  // each observed baseline once and report its exact matching frames.
  const variants = [];
  for (const frame of Object.values(groups).flat()) {
    const before = await load(frame,'before');
    let match = variants.find(item=>item.png.data.equals(before.data));
    if (!match) {
      match = {png:before,frames:[]};
      variants.push(match);
    }
    match.frames.push(frame);
  }
  for (const [i,item] of variants.entries()) {
    const name = prefix+(i?'-'+i:'')+'-before.png';
    await writeFile(join(pages,name),PNG.sync.write(item.png));
    console.log(name,item.frames.join(', '));
  }
  for (const [tag,frames] of Object.entries(groups)) {
    await sheet(tag,frames,'after');
    await sheet(tag,frames,'diff');
  }
}

if (!process.env.LIGHT_ASSEMBLE_ONLY) await compare();
await assemble();
