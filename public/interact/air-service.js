// 비행기, 헬기와 어선의 급유, 정비 안내(city-interact.js 가 몰고 멈춰 있을 때 부른다).
// 공항 포장 위(airports/layout.js)에서는 급유와 정비를, 다른 곳에서는 연료가 거의 없을 때 급유차를 부를 수 있다.
// 어선은 항구(매어 둔 배가 가까이 있는 곳)에서, 바다 한가운데서는 연료가 거의 없을 때 급유선을 부른다.
// 값은 모두 추정: 어선은 경유, 휘발유 엔진 경비행기는 항공휘발유, 헬기는 제트유. 여객기 값은 항공사가 낸다. 지갑이 모자라면 낼 수 있는 만큼만 한다.
import { nearby, distance } from '../airports/layout.js';

export const AIR_COST = { plane_4s: { L: 3000, fix: 20000 }, heli: { L: 1500, fix: 50000 }, airliner: { L: 0, fix: 0 }, fishing_boat: { L: 1700, fix: 5000 } };
export const TRUCK = 100000; // 급유차, 급유선 출장비(원, 추정)
export const PORT = 120; // 매어 둔 배가 이 거리(m) 안이면 항구
const NEAR = 40, LOW = .1;

export const onField = (x, z) => { const a = nearby(x, z, NEAR); return a && distance(a.area, x, z) <= NEAR ? a : null; };

/** 지금 할 수 있는 일: [{ kind: 'fuel' | 'fix', amount, won, field }], funds 는 지갑(원) */
export function services(car, funds = Infinity, moored = globalThis.__game?.portBoats?.moored) {
  const C = AIR_COST[car?.vid], out = [];
  if (!C || car.wrecked || (car.agl || 0) > .5 || Math.abs(car.speed || 0) > 1) return out;
  const field = car.vid === 'fishing_boat' ? !!moored?.(car.pos.x, car.pos.z, PORT) : onField(car.pos.x, car.pos.z), step = car.tank > 500 ? 10 : 1, need = Math.floor((car.tank - car.fuel) / step) * step, hurt = 100 - (car.hp ?? 100);
  // 모자라면 살 수 있는 만큼. 하나도 못 사면 다 사는 값을 보여 준다
  const fit = (all, unit, fee) => { const n = unit ? Math.min(all, Math.max(0, funds - fee) / unit) : all, k = n < all * .01 ? all : n; return { amount: k, won: fee + Math.floor(k * unit) }; };
  if (need > car.tank * .01 && (field || car.fuel <= car.tank * LOW)) out.push({ kind: 'fuel', field, ...fit(need, C.L, field || !C.L ? 0 : TRUCK) });
  if (field && hurt >= 1) out.push({ kind: 'fix', field, ...fit(hurt, C.fix, 0) });
  return out;
}
