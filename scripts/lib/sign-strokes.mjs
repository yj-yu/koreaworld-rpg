// Planar faces for the lit strokes of a tower nameplate. A corner has
// one shared cut on both adjacent strips, including the seam of a loop.
// Square ends let separate strokes meet at the stem of a letter.
import assert from 'node:assert/strict';

export function signStrips(path,radius){
  // The character advance for a space is handled by the nameplate.
  if(path==='')return [];
  assert.ok(/^[a-f0-9]{2}(?: [a-f0-9]{2})+$/i.test(path),'invalid sign stroke '+path);
  assert.ok(Number.isFinite(radius)&&radius>0,'invalid stroke radius');
  const tokens=path.split(' ');
  const points=tokens.map(t=>[parseInt(t[0],16),-parseInt(t[1],16)]);
  const end=points.length-1, loop=tokens[0]===tokens[end];
  const dirs=points.slice(1).map(([x,y],i)=>{
    const dx=x-points[i][0],dy=y-points[i][1];
    const d=Math.hypot(dx,dy);
    assert.ok(d>0,'empty sign stroke '+path);
    return [dx/d,dy/d];
  });
  function cut([x,y],i){
    const a=dirs[i-1]??(loop?dirs[end-1]:null);
    const b=dirs[i]??(loop?dirs[0]:null);
    if(!a||!b){
      const [dx,dy]=a??b, k=a?radius:-radius;
      x+=k*dx;
      y+=k*dy;
    }
    const [u,v]=a??b,[w,h]=b??a;
    const dot=u*w+v*h;
    assert.ok(dot>-.94,'reversed sign stroke '+path);
    const m=radius/(1+dot),dx=m*(v+h),dy=-m*(u+w);
    return [[x+dx,y+dy],[x-dx,y-dy]];
  }
  const cuts=points.map(cut);
  return dirs.map(([u,v],i)=>{
    const [a,b]=cuts[i],[c,d]=cuts[i+1];
    for(const [p,q] of [[a,c],[b,d]])
      assert.ok((q[0]-p[0])*u+(q[1]-p[1])*v>0,'fold in sign stroke '+path);
    return [a,c,d,b];
  });
}
