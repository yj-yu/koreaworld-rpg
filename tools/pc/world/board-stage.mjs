import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { writeChanged } from '../mesh-cache.mjs';
import { canPaint } from './transport-paint.mjs';
import { cookBoards,boardAnchor,boardId,boardDocument,boardEntry,boardCredit } from './board-models.mjs';
import { boardKey,boardRecord,readBoardCook,letteringKey } from './board-inputs.mjs';

const target=tiles=>tiles?[...tiles].sort().join(','):'atlas';

export async function stageBoards(pack,tiles,cache,parts) {
  if (!canPaint() || tiles?.size===0) return [];
  const old=readBoardCook(pack),scope=target(tiles);
  const code=letteringKey();
  const groups=[];
  const make=(tx,tz,art,reused,raised)=>({id:boardId(tx,tz),category:'prop',
    display:boardAnchor(tx,tz),variants:[art],...(raised ? {raisedLetters:true}:{}),reused});
  if (old?.scope===scope && old.key===boardKey(old.inputs) &&
      Array.isArray(old.cells) && old.cells.length>0 && old.cells.length<=4096) {
    const seen=new Set();
    for (const item of old.cells) {
      const {tx,tz,sha256}=item??{};
      if (typeof item.raised!=='boolean' || ![tx,tz].every(n=>Number.isInteger(n) && Math.abs(n)<2000) ||
          !/^[a-f0-9]{64}$/.test(sha256) || seen.has([tx,tz].join()) ||
          tiles && !tiles.has([tx>>1,tz>>1].join('_'))) break;
      seen.add([tx,tz].join());
      const hit=cache.get(boardId(tx,tz),'base',{...boardCredit,sha256});
      if (!hit || hit.parts.length!==1 || hit.parts[0].lettering!==code) break;
      groups.push(make(tx,tz,hit,true,item.raised));
    }
    if (groups.length===old.cells.length) return groups;
    groups.length=0;
  }
  const {books,inputs}=await cookBoards(tiles);
  if (!books.length) return [];
  const cells=[];
  for (const book of books) {
    const sheet=createHash('sha256').update(book.mask).update(code).digest('hex');
    for (const cell of book.cells) {
      const {tx,tz}=cell,id=boardId(tx,tz);
      const entry=boardEntry(cell,sheet);
      const hit=cache.get(id,'base',entry);
      const art=hit??await parts(id,'base',entry,'prop',null,boardDocument(cell,book.mask),code);
      if (art.parts.length!==1 || art.parts[0].lettering!==code) throw Error('Invalid street artwork '+id);
      groups.push(make(tx,tz,art,!!hit,cell.raised));
      cells.push({tx,tz,sha256:entry.sha256,raised:cell.raised});
    }
  }
  writeChanged(join(pack,'StreetInputs.json'),JSON.stringify(boardRecord(scope,inputs,cells))+'\n');
  return groups;
}
