// The road and two side decks carry the upper level of this crossing.
// Keep the lower stream path intact. Distances are metres along the
// Overture centre line, not world X or fixed array indices.
import assert from 'node:assert/strict';

const gaps = [[46.6,52.2],[55.5,67.5],[70,75.6]];
export function underMojeon(channel) {
  const {s,step,cross} = channel;
  assert.deepEqual([step,channel.depth,channel.walk],[5,5,3.5],'review the channel section and walk datum');
  const [x,z] = s[Math.round(60/step)];
  assert.ok(Math.hypot(x-112.7,z+290.2)<.2,'review Mojeongyo centre line');
  const active = cross.filter(([a,b])=>a<76 && b>46);
  if (!active.length) return channel;
  assert.ok(active.length===gaps.length && active.every((c,i)=>c.every((v,k)=>Math.abs(v-gaps[i][k])<.3)),'review Mojeongyo sidewalks and road before opening the lower path');
  return {...channel, cross:cross.filter(c=>!active.includes(c))};
}
