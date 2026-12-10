// 서울시 교차로명 -> public/data/intersections.json (신호등 교차로명판 런타임용)
// 입력: public/data/seoul-intersections-raw.json {src, n, rows: [[교차로명, 자치구, lat, lon], ...]}
//   (서울 열린데이터광장 교차로,횡단보도 xlsx를 교차로 관리번호별 평균 좌표로 묶은 원자료, EPSG:5186 -> WGS84)
// 출력: {v:1, src, rows: [[ko, en, x, z]]}, x,z = 월드 좌표(m, 0.5m 반올림), 이름의 괄호 부분은 명판에서 뺌
// 사용: node scripts/build-intersections.mjs [--in=path] (원자료는 그대로 두고, 출력만 덮어씀)
import fs from 'node:fs';
import { romanizeKo } from '../src/road-name-roman.js';

const IN = process.argv.find(a => a.startsWith('--in='))?.slice(5) || 'public/data/seoul-intersections-raw.json';
const OUT = 'public/data/intersections.json';
const man = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = man.origin;
const raw = JSON.parse(fs.readFileSync(IN, 'utf8'));

const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
// 국문 교차로명 꼬리 -> 영문(도로명주소 영문 표기 관례)
const TAIL = [['사거리', ' Intersection'], ['삼거리', ' Junction'], ['오거리', ' Five-way Intersection'], ['육거리', ' Six-way Intersection'], ['교차로', ' Intersection'], ['로터리', ' Rotary'], ['입구', ' Entrance'], ['역', ' Station'], ['교', ' Bridge'], ['앞', ''], ['동', '-dong']];
export function romanizeJunction(ko) {
  const s = ko.replace(/\s+/g, '');
  for (const [k, e] of TAIL) if (s.endsWith(k) && s.length > k.length) return (romanizeJunction(s.slice(0, -k.length)) + e).trim().replace(/ -/g, '-');
  return cap(romanizeKo(s).replace(/(\d)([a-z])/g, '$1 $2'));
}

const seen = new Map(), rows = [];
for (const [name, , lat, lon] of raw.rows) {
  const ko = String(name || '').replace(/\([^)]*\)/g, '').replace(/[\u00B7\u2013\u2014]/g, ',').trim();
  if (!ko || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
  const x = Math.round((lon - O.lon) * O.kx * 2) / 2, z = Math.round(-(lat - O.lat) * O.kz * 2) / 2;
  // 같은 이름이 40m 안에 또 있으면(관리번호만 다른 같은 교차로) 하나만
  const near = seen.get(ko)?.some(([px, pz]) => Math.hypot(px - x, pz - z) < 40);
  if (near) continue;
  (seen.get(ko) || seen.set(ko, []).get(ko)).push([x, z]);
  const en = romanizeJunction(ko);
  // 로마자가 너무 길면(상호,건물명 붙은 긴 이름) 명판에 영문 줄을 빼고 국문만
  rows.push([ko, en.length <= 24 ? en : '', x, z]);
}
rows.sort((a, b) => a[3] - b[3] || a[2] - b[2]);
fs.writeFileSync(OUT, JSON.stringify({ v: 1, src: raw.src, rows }));
console.log(`intersections: ${raw.rows.length} raw -> ${rows.length} named intersections, ${(fs.statSync(OUT).size / 1024).toFixed(1)} KB`);
