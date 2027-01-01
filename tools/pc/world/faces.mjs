// Faces of the crowd on the wire: one record for every kind of citizen (KGF1,
// written by passer.mjs) and the expression of everybody in a frame (FAC1).
import { packLin } from '../../../public/avatar/look.js';

export function faceTable(session,records,tag='KGF1') {
  if (!session || !records.length || records.length>32) throw Error('Missing face pack');
  const head=Buffer.alloc(16);
  head.write(tag);head.writeUInt32LE(session,4);head.writeUInt32LE(records.length,8);
  const out=Buffer.concat([head,...records]);
  if (out.length>2097152) throw Error('Face data over budget');
  return out;
}

// A FAC1 record matches the corresponding GAI1 instance. No social data,
// messages, age, name or durable character key is part of this projection.
export function faceBlock(frame) {
  const {faces,gait}=frame;
  if (!faces?.length || faces.length!==gait?.length) return;
  const out=Buffer.alloc(44*faces.length);
  for (let j=0;j<faces.length;j++) {
    const [index,head,pose,smile,clock,width,skin,hair,shirt,legs,weather]=faces[j];
    if (index!==gait[j][0] || ![head,pose,smile,clock,width].every(Number.isFinite) ||
        Math.abs(head)>1.201 || pose<0 || pose>1 || Math.abs(smile)>1 || clock<0 || clock>10000 ||
        width<.5 || width>1.5 || ![skin,hair,shirt,legs].every(c=>Number.isInteger(c)&&Math.abs(c)<=0xffffff) ||
        shirt<0 || !Number.isInteger(weather) || weather<0 || weather>11) throw Error('Invalid citizen expression');
    const at=j*44;
    out.writeUInt32LE(index,at);
    for (const [k,v] of [head,pose,smile,clock,width].entries()) out.writeFloatLE(v,at+4+4*k);
    const flags=(legs<0?1:0)|(hair<0?2:0)|(skin<0?4:0)|(weather<<3);
    const top=skin?packLin('#'+shirt.toString(16).padStart(6,'0')):0;
    for(const [k,v] of [Math.abs(skin),Math.abs(hair),top,Math.abs(legs),flags].entries())
      out.writeUInt32LE(v,at+24+4*k);
  }
  return out;
}
