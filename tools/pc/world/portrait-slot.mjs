// Edits target the actor who owns this exact generation. The normal slot
// conflict handler still protects against edits in a different process.
import { lstatSync,readFileSync,writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { ACTIVE,parseGameRecord } from '../life-state.mjs';
import { openSlot } from './slots.mjs';
import { facialEdits,SCULPT,verifyEdits } from './appearance.mjs';
import { portraitFile,readPortrait,portraitLimit } from './portrait-file.mjs';
import { AVATAR,localResident } from './wardrobe.mjs';
import { residentBody } from './nation.mjs';
import { checkSculpt } from './portrait.mjs';

export function loadPortrait(file) {
  const info=lstatSync(file);
  if (!info.isFile() || info.size>portraitLimit) throw Error('Select a local portrait file');
  return readPortrait(readFileSync(file,'utf8'));
}

export function portraitSession(slot) {
  if (!slot.revision) throw Error('Choose an existing local slot');
  const rows=slot.rows;
  const actor=rows[ACTIVE],owner=actor||'me';
  let revision=slot.revision;
  const edits=facialEdits(rows);
  verifyEdits({[owner]:{}});
  return {
    get sculpt(){return {...edits[owner]};},
    get base(){
      if (actor) return residentBody(actor,Date.now(),localResident(rows,actor))?.profile;
      return rows[AVATAR]?parseGameRecord(rows[AVATAR]):null;
    },
    async apply(input) {
      const values=checkSculpt(input);
      if (slot.revision!==revision) throw Error('Slot changed. Reopen the portrait editor');
      const next={...edits};
      if (Object.keys(values).length) next[owner]={...values};
      else delete next[owner];
      const output={...rows};
      if (Object.keys(next).length) output[SCULPT]=JSON.stringify(verifyEdits(next));
      else delete output[SCULPT];
      const written=await slot.save(output);
      revision=slot.revision;
      if (next[owner]) edits[owner]=next[owner];
      else delete edits[owner];
      return written;
    }
  };
}

async function run() {
  const {values:{input,output,slot,reset}}=parseArgs({options:{
    slot:{type:'string'},input:{type:'string'},output:{type:'string'},reset:{type:'boolean'}
  }});
  if (!slot || [input,output,reset].filter(Boolean).length!==1)
    throw Error('Select --slot NAME and one of --input file.json, --output file.json or --reset');
  const values=input?loadPortrait(input):{};
  const session=portraitSession(await openSlot(slot));
  if (output) {
    writeFileSync(output,portraitFile(session.sculpt),{flag:'wx',mode:0o600});
    console.log('외형 설정 내보냄 / Portrait exported');
  } else {
    const changed=await session.apply(values);
    console.log(changed?'외형 설정 저장 / Portrait saved':'변경 없음 / No change');
  }
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await run();
