import { polygonArea } from '../../src/footprint-metrics.js';
import { clip } from './arch-instance-safety.mjs';

// Canonical outlines use local X and Z. The rectangles partition the outline.
export const COMPOUND_FIRST_ID = 39;
export const compoundModels = [
  ...[0.35, 0.5, 0.65, 0.75].map(t => ({
    form: 'L',
    outline: [[0, 0], [1, 0], [1, t], [t, t], [t, 1], [0, 1]],
    rectangles: [[0, 1, 0, t], [0, t, t, 1]],
  })),
  ...[0.2, 0.3, 0.4, 0.55].map(t => ({
    form: 'U',
    outline: [[0, 0], [1, 0], [1, 1], [0.78, 1], [0.78, t], [0.22, t], [0.22, 1], [0, 1]],
    rectangles: [[0, 1, 0, t], [0, 0.22, t, 1], [0.78, 1, t, 1]],
  })),
  // [ARCH-COV2b] 미커버 오목 저층 주거의 최적 ㄱ자 비율 분포(아래 막대 두께 a, 왼쪽 막대 두께 b): 모서리만 조금 빠진
  // 사각형(a = b = 0.82)과 두 막대 두께가 다른 ㄱ자. 거울상은 (a, b)와 (b, a) 쌍으로 덮는다. ID 39~46 뒤에 붙여 기존 ID 유지.
  ...[[0.82, 0.82], [0.82, 0.5], [0.5, 0.82], [0.82, 0.65], [0.65, 0.82], [0.7, 0.42], [0.42, 0.7], [0.82, 0.38], [0.38, 0.82]].map(([a, b]) => ({
    form: 'L',
    outline: [[0, 0], [1, 0], [1, a], [b, a], [b, 1], [0, 1]],
    rectangles: [[0, 1, 0, a], [0, b, a, 1]],
  })),
].map((model, index) => ({
  ...model, id: COMPOUND_FIRST_ID + index,
  outline: model.outline.map(([x, z]) => [x - 0.5, z - 0.5]),
  area: model.rectangles.reduce((sum, [x0, x1, z0, z1]) => sum + (x1 - x0) * (z1 - z0), 0),
}));

export function isConcave(points) {
  let positive = false, negative = false;
  for (let i = 0; i < points.length; i += 2) {
    const j = (i + 2) % points.length, k = (i + 4) % points.length;
    const cross = (points[j] - points[i]) * (points[k + 1] - points[j + 1]) -
      (points[j + 1] - points[i + 1]) * (points[k] - points[j]);
    positive ||= cross > 0.01;
    negative ||= cross < -0.01;
    if (positive && negative) return true;
  }
  return false;
}

export function fitCompound(row, minIoU = 0.85) {
  let best = null, bestScore = minIoU;
  const x = Math.fround(row.x), z = Math.fround(row.z);
  for (let turn = 0; turn < 4; turn++) {
    const yaw = Math.fround(row.yaw + turn * Math.PI / 2);
    const w = Math.fround(turn % 2 ? row.d : row.w), d = Math.fround(turn % 2 ? row.w : row.d);
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const local = [];
    for (let i = 0; i < row.points.length; i += 2) {
      const dx = row.points[i] - x, dz = row.points[i + 1] - z;
      local.push(0.5 + (dx * cos + dz * sin) / w, 0.5 + (-dx * sin + dz * cos) / d);
    }
    const area = row.area / (w * d);
    for (const model of compoundModels) {
      if (Math.min(area, model.area) / Math.max(area, model.area) < bestScore) continue;
      let common = 0;
      for (const [x0, x1, z0, z1] of model.rectangles) {
        common += polygonArea(clip(clip(clip(clip(local, 0, x1, 1), 0, x0, -1), 1, z1, 1), 1, z0, -1));
      }
      const score = common / (area + model.area - common);
      if (score >= minIoU && (!best || score > bestScore)) {
        best = { x, z, yaw, w, d, h: row.h, archId: model.id, offset: row.offset, index: row.index };
        bestScore = score;
      }
    }
  }
  return best;
}

export const COMPOUND_LAST_ID = compoundModels.at(-1).id;
