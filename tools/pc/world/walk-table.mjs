import { recordings } from './walk-clips.mjs';

// 16 phases of the same 20 original joints, 3x4 int16 matrices at 1/2048.
// Store the index of the existing unstyled walk as a cross-check between
// KGC1 and KGW1. Same names alone do not guarantee matching bind poses.
const stride=16*20*24;
export function walkRows(name,person) {
  const source=person.poses.subarray(0,stride),rows=person.walkRows(recordings);
  if (rows.length!==recordings.length*stride) throw Error('Invalid recording length');
  const match=recordings.findIndex((_,i)=>rows.subarray(i*stride,(i+1)*stride).equals(source));
  if (match<0) throw Error('Mismatched walk skeleton');
  const header=Buffer.alloc(36);
  header.write(name,0,31);
  header.writeUInt32LE(match+1,32);
  return Buffer.concat([header,rows]);
}

export function walkTable(session,records) {
  const head=Buffer.alloc(16);
  head.write('KGW1');
  head.writeUInt32LE(session,4);
  head.writeUInt32LE(records.length,8);
  head.writeUInt32LE(recordings.length,12);
  const bytes=Buffer.concat([head,...records]);
  if (!session || !records.length || records.length>32 || bytes.length>6*1024*1024)
    throw Error('Invalid walking table');
  return bytes;
}
