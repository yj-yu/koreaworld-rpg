// A4 has no polygon for the northbound platform at Samgakji. The bus
// lane and the first general lane have separate 505 boundaries. Keep
// this fit local. A 505 by itself can also bound a painted exclusion.
import assert from 'node:assert/strict';
import {path} from './bus-medians.mjs';

export function samgakjiPlatform() {
  const inner=['B2198F021336','B223AF024267','B223AF024270','B223AF024273'];
  const outer=['B223AF023580','B223AF023581','B223AF024274','B223AF024272'];
  const bus='A223AF023553',general=['A223AF023197','A223AF023198'];
  const rows=new Map([...inner,...outer,bus,...general].map(k=>[k,null]));
  const {hypot,abs}=Math;
  function read(p,parts) {
    const id=p[0];
    if(!rows.has(id))return;
    assert.equal(rows.get(id),null,id);
    assert.equal(parts.length,1,id);
    assert.equal(p.at(-1),'20231025',id);
    if(id.startsWith('B'))assert.deepEqual(p.slice(1,3),['505','211']);
    else assert.deepEqual([p[8],p[10],p[11]],['1',id===bus?'4':'6',1]);
    rows.set(id,{p,points:path(parts[0])});
  }
  // Local centimetres along Hangang-daero. B2 curves around the north
  // nose. Sample both sides on the same transverse cut, including the
  // part where the accessible route meets the four B3 bands.
  const X=-49578,Z=361858,u=.6,v=-.8;
  const local=([x,z,h])=>[(x-X)*u+(z-Z)*v,(z-Z)*u-(x-X)*v,h];
  const world=(t,q)=>[X+u*t-v*q,Z+v*t+u*q];
  function edge(ids,links,left) {
    const out=[];
    for(const [i,id] of ids.entries()) {
      const {p,points}=rows.get(id);
      if(links)assert.equal(p[left?3:4],links[i]);
      const pts=points.map(local);
      if(out.length) {
        const [a,b,h]=out.at(-1),[c,d,H]=pts[0];
        const gap=hypot(c-a,d-b);
        // The missing 44 m of inboard paint has the same uninterrupted
        // A2 bus lane on both ends. The two gaps beside the bands and
        // this bus edge are linear estimates. No other breaks allowed.
        if(id===inner[1])assert.ok(gap>4300 && gap<4500 && abs(h-H)<40);
        else if(id===inner[3] || id===outer[3])assert.ok(gap<860 && abs(h-H)<15);
        else assert.ok(gap<5 && abs(h-H)<5);
        if(gap<5)pts.shift();
      }
      out.push(...pts);
    }
    for(let i=1;i<out.length;i++)assert.ok(out[i][0]>out[i-1][0]);
    return t=>{
      const i=out.findIndex(([a])=>a>=t);
      assert.ok(i>0,'outside '+ids[0]);
      const [a,b,h]=out[i-1],[A,B,H]=out[i],f=(t-a)/(A-a);
      return [b+f*(B-b),h+f*(H-h)];
    };
  }
  function fit(axes,platforms) {
    const a=edge(inner,[bus,bus,'A223AF023552','A223AF023552'],true);
    const b=edge(outer,[...general,'A223AF023051','A223AF023051'],false);
    const left=edge([bus]),right=edge(general);
    assert.ok(axes.some(r=>r.some(([x,z])=>hypot(x+37292,z-344776)<5)));
    assert.ok(!platforms.some(({p})=>p.some(row=>{
      const [t,q]=local(row);
      return t>12150 && t<22620 && abs(q-250)<380;
    })),'prefer the A4 platform');
    const p=[];
    function add(t) {
      const [l,h]=a(t),[r,H]=b(t);
      assert.ok(r-l>40 && r-l<700 && abs(h-H)<35);
      if(t<=21000) {
        const [c,y]=left(t),[d,Y]=right(t);
        assert.ok(l-c>135 && d-r>105 && abs(y-h)<35 && abs(Y-H)<35);
      }
      // Estimated 20 cm shoulder on the paint side of each kerb.
      const rim=Math.min(20,(r-l)/4);
      p.push([...world(t,l+rim),...world(t,r-rim)]);
    }
    for(let t=12165;t<20900;t+=200)add(t);
    for(let t=21000;t<=22500;t+=50)add(t);
    for(const t of [22540,22570,22595,22606])add(t);
    assert.ok(p.length<=127);
    platforms.push({p});
  }
  return {read,fit};
}
