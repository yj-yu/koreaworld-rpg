// Use the same local shapes for all players, with or without a rendered
// scene. Query streamed geometry lazily as the objects enter and leave.
import { addBridgePlatforms } from './palace-grounds.js';

export function pointInLocalPoly(x, z, P) {
  let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, zi] = P[i], [xj, zj] = P[j];
    if ((zi > z) !== (zj > z) && x < xi + (xj - xi) * (z - zi) / (zj - zi)) inside = !inside;
  }
  return inside;
}

export function platformQuery(entries, heightAt, extra, seokjojeon) {
  // 보행 단(meta.plat): 광화문 월대, 화단 앉음턱, 벤치 상면. 로컬 다각형(ry 0), slope면 [y0, dy/dz, z 보정, 선택 dy/dx], d면 지형 + d (광장 판석)
  addBridgePlatforms(entries);
  // Only the horizontal footprint is fixed. Read the live deck, step and water heights on every query.
  const platforms = new Map(), cell = n => Math.floor(n / 256);
  for (const e of entries) if (e.plat) {
    for (let i = cell(e.x - e.r); i <= cell(e.x + e.r); i++) {
      for (let j = cell(e.z - e.r); j <= cell(e.z + e.r); j++) {
        const key = i * 65536 + j;
        if (!platforms.has(key)) platforms.set(key, []);
        platforms.get(key).push(e);
      }
    }
  }
  const boxOf = pts => {
    const X = pts.map(p => p[0]), Z = pts.map(p => p[1]);
    return [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)];
  };
  function platformAt(x, z, curY = Infinity, step = 2.8, groundOnly = false, contact) {
    // Publish the exact height only for continuous earth slopes. A
    // higher platform, a stairstep or a bridge must not inherit this hint.
    if (contact) contact.bankY = -Infinity;
    let best = extra?.(x,z,curY+step) ?? -Infinity;
    const platE = platforms.get(cell(x) * 65536 + cell(z));
    if (!platE) return best;
    for (let index = 0; index < platE.length; index++) {
      const e = platE[index], lx = x - e.x, lz = z - e.z;
      if (lx * lx + lz * lz > e.r * e.r) continue;
      if (e.parkVisit) {
        const y=e.y+e.parkVisit.floor(lx,lz);
        if (y<=curY+step && y>best) best=y;
        continue;
      }
      if (e.id === 'daehanmun' && e.khs?.[0]?.obj) continue; // use the streamed gate's paving
      // The streamed Seokjojeon stair starts closer to the facade than the
      // fallback model. Blend its bottom landing into the garden path.
      if(e.id==='seokjojeon'&&e.khs?.[0]?.obj){
        const angle=seokjojeon.ry,cs=Math.cos(angle),sn=Math.sin(angle);
        const u=lx*cs-lz*sn,v=lx*sn+lz*cs;
        if(Math.abs(u)<4&&v>=23.55&&v<27.3){
          const landing=e.nearGroup.position.y;
          const t=Math.max(0,(v-23.6)/3.7);
          const y=landing+(heightAt(x,z)+.06-landing)*t;
          if(y<=curY+step)best=Math.max(best,y);
          continue;
        }
      }
      for (const p of e.plat) {
        // People ask for every step they take: the four sides of the platform settle most of them.
        const b = p.box ??= boxOf(p.pts);
        if (lx < b[0] || lx > b[1] || lz < b[2] || lz > b[3]) continue;
        const { pts, h, slope: s, d } = p;
        if (groundOnly && !(s && e.walkSlope) && (d == null || d < 0 || d > .55)) continue;
        if (!pointInLocalPoly(lx, lz, pts)) continue;
        let y;
        if (d != null) y = heightAt(x, z) + d;
        else if (s) {
          let rise = s[1] * (lz + s[2]) + (s[3] || 0) * (lx + (s[4] || 0));
          if (s[5]) rise = s[5] * Math.floor(rise / s[5]);
          y = (e.water ? e.nearGroup.position.y : e.y) + s[0] + rise;
        } else y = (e.water ? e.nearGroup.position.y : e.y) + h;
        // Solid earth replaces the coarse terrain, even when a visitor
        // spawns on a bank higher than a step. Decks still have a path below.
        if (y > best && (y <= curY + step || e.groundFill)) {
          best = y;
          if (contact) contact.bankY = e.groundFill && s && !s[5] && (s[1] || s[3]) ? y : -Infinity;
        }
      }
    }
    return best;
  }
  return platformAt;
}
