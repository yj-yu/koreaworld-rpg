// Rural list, destination and direction filters operate on the same spans.
// Village labels are a distinct destination class and have no walking leg.
const integer = (n,lo,hi)=>Number.isSafeInteger(n) && n>=lo && n<=hi;
const label = s=>typeof s==='string' && s.length<=96 && !!s.trim() && !/[<>\p{Cc}\p{Cf}]/u.test(s);
const pin = ([name,x,z])=>label(name) && integer(x,-250000,440000) && integer(z,-190000,515000);
const fail = ()=>{ throw Error('Invalid village bus directory'); };

function spans(rows,total) {
  let at = 0;
  for (const [name,start,n] of rows) {
    if (!label(name) || start!==at || !integer(n,1,total-at)) fail();
    at += n;
  }
  if (!at || at!==total) fail();
}

export function validate(data,area,town) {
  if (data?.v!==1 || data.area!==area || !Array.isArray(data.towns) ||
      !data.towns.some(row=>row[0]===town)) {
    if (globalThis.dispatchEvent) globalThis.dispatchEvent(new Event('koop:skew'));
    fail();
  }
  const {towns,names,targets,lines,stops,legs} = data;
  if (![names,targets,lines,stops,legs].every(Array.isArray)) fail();
  spans(towns,names.length);
  spans(names,legs.length);
  if (!stops.every(pin)) fail();
  for (const t of targets) if (!pin(t) || t[3]!==3 || !label(t[4])) fail();
  for (const [no,days,est] of lines) if (!label(no) || !integer(days,1,7) || est!==0) fail();
  for (const [h,out,line,a,b,next,gap,count] of legs) {
    if (!integer(h,0,targets.length-1) || !integer(out,0,1) || !integer(line,0,lines.length-1) ||
        !integer(a,0,stops.length-1) || !integer(b,0,stops.length-1) || !integer(next,0,stops.length-1) ||
        stops[a][0]===stops[b][0] || gap!==0 || !integer(count,1,100)) fail();
  }
  return data;
}
