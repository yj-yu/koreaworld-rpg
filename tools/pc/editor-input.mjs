// Editor staging only. Both the mesh builder and the player keep their
// original formats and content IDs. KZP1 wraps one KWM1 or KWT1 payload
// in an ordinary zlib stream. No dictionary or platform SDK is required.
import {readFileSync} from 'node:fs';
import {deflateSync,inflateSync} from 'node:zlib';

const header=16, minimum=64*1024, maximum=256*1024*1024+24;
const tag=b=>b.toString('latin1',0,4);
const known=k=>k==='KWM1' || k==='KWT1';

export function packInput(raw) {
  if (raw.length<minimum || raw.length>maximum || !known(tag(raw))) return raw;
  const stream=deflateSync(raw,{level:1});
  if ((stream.length+header)*10>raw.length*9) return raw;
  const h=Buffer.alloc(header);
  h.write('KZP1');
  raw.copy(h,4,0,4);
  h.writeUInt32LE(raw.length,8);
  h.writeUInt32LE(stream.length,12);
  return Buffer.concat([h,stream]);
}

export function unpackInput(bytes) {
  if (tag(bytes)!=='KZP1') return bytes;
  const kind=bytes.toString('latin1',4,8);
  if (bytes.length<=header || !known(kind)) throw Error('Invalid packed editor input');
  const size=bytes.readUInt32LE(8);
  if (size<minimum || size>maximum || bytes.length*10>size*9 ||
      bytes.readUInt32LE(12)!==bytes.length-header) throw Error('Invalid editor input size');
  const {buffer,engine}=inflateSync(bytes.subarray(header),{maxOutputLength:size,info:true});
  if (engine.bytesWritten!==bytes.length-header || buffer.length!==size || tag(buffer)!==kind)
    throw Error('Invalid editor input payload');
  return buffer;
}

export function readInput(file) {
  return unpackInput(readFileSync(file));
}
