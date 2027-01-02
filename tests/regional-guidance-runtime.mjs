import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { vehicleGuidance, guidanceChanged } from '../public/traffic-ext/regional-guidance-runtime.js';

const normal = vehicleGuidance({
  state: { routeId: 'main', revision: 3, recovered: false, controlled: false },
  instruction: { phase: 'normal', action: 'follow', labelKo: '현재 경로를 따라 이동', labelEn: 'Follow the current route' },
});
assert.equal(normal.requiresReroute, false);
assert.equal(normal.canResume, true);
assert.equal(normal.routeId, 'main');

const detour = vehicleGuidance({
  state: { routeId: 'detour-7', revision: 4, recovered: true, controlled: true },
  instruction: { phase: 'detour', action: 'reroute', labelKo: '통제 구간을 피해 합법 우회', labelEn: 'Reroute via a legal detour' },
  controlIds: ['hampyeong-market'],
  activeControlLabels: ['함평 오일장 교차로'],
  nextTransition: '2027-01-02T04:00:00.000Z',
}, '통제 적용: 함평 오일장 교차로');
assert.equal(detour.requiresReroute, true);
assert.equal(detour.controlled, true);
assert.deepEqual(detour.activeControlLabels, ['함평 오일장 교차로']);
assert.equal(detour.messageKo, '통제 적용: 함평 오일장 교차로');

const restored = vehicleGuidance({
  state: { routeId: 'main', revision: 5, recovered: true, controlled: false },
  instruction: { phase: 'restored', action: 'resume', labelKo: '통제 해제, 기존 안내 복구', labelEn: 'Control cleared, resume normal guidance' },
}, null);
assert.equal(restored.requiresReroute, false);
assert.equal(restored.canResume, true);
assert.match(restored.messageKo, /기존 안내 복구/);
assert.equal(guidanceChanged(detour, restored), true);

const route = await readFile(fileURLToPath(new URL('../public/nav/street-route.js', import.meta.url)), 'utf8');
assert.match(route, /map\.vehicleGuidance = vehicleGuidance\(snapshot, api\?\.notice\)/);
assert.match(route, /vehicleGuidance: vehicleGuidance\(snapshot, api\.notice\)/);
assert.match(route, /map\.vehicleGuidance = vehicleGuidance\(controlSnapshot, api\.notice\)/);
console.log('[PASS] regional guidance runtime payload: detour, deviation, restore, and live route entry');
