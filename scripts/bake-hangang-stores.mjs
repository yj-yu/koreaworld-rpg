#!/usr/bin/env node
/**
 * bake-hangang-stores.mjs, 한강공원 편의점(실제 매장 위치)에 한강 라면 매점 모델을 굽는다(public/chunks/bake.json 슬롯 hanriver-ramen-kiosk, 런타임 JS 0 B).
 *   규칙은 scripts/lib/hangang-stores.mjs. 슬롯 주인은 scripts/bake-bike-parks.mjs(추정 매점 + 실제 매장을 같이 굽는다); 이 스크립트는 그 19분짜리 단계를 다시 돌리지 않고
 *   bake.json 의 지금 매점 행에 실제 매장만 다시 맞춘다(결과는 bake-bike-parks 와 같음).
 *   E 키: city-interact.json 의 hanriver-ramen-kiosk 항목(한강 라면 끓이기)이 그대로 붙는다.
 * 사용: node scripts/bake-hangang-stores.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { bakeSlot, FILES } from './bake-props.mjs';
import { hangangStoreRows, mergeStores } from './lib/hangang-stores.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), SLOT = FILES.indexOf('hanriver-ramen-kiosk');
const real = hangangStoreRows(console.log);
const old = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/bake.json'), 'utf8')).filter(r => r[0] === SLOT).map(r => r.slice(1));
console.log('[bake-hangang-stores]', JSON.stringify(bakeSlot('hanriver-ramen-kiosk', mergeStores(old, real)) ?? {}));
