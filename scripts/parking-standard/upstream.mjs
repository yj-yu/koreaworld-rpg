// Where the national parking standard data comes from, and the commit it is pinned to.
//   Source: 행정안전부 전국주차장정보표준데이터 (data.go.kr 15012896), licence 공공누리 제1유형 (KOGL Type 1), as redistributed in
//   per-province JSON by github.com/iseohyun/transit (countries/kr/parking, its sources.json entry kr-parking-standard).
//   Raising the pin: change SHA, run fetch-parking-standard.mjs and bake-parking-standard.mjs, review the diff of the tiles.
import path from 'node:path';

export const SHA = '7e18f771f700eee5c8331ecd2150be90a9c7b597';
export const BASE = `https://raw.githubusercontent.com/iseohyun/transit/${SHA}/countries/kr`;
export const SOURCE = '행정안전부 전국주차장정보표준데이터 (data.go.kr 15012896) via iseohyun/transit';
export const LICENSE = '공공누리 제1유형 (KOGL Type 1)';
// the 17 province files; 11 (Seoul) is read too: lots are dropped by place (Seoul chunk cells), not by province code
export const PROVINCES = ['11', '21', '22', '23', '24', '25', '26', '29', '31', '32', '33', '34', '35', '36', '37', '38', '39'];
export const ROOT = path.resolve(import.meta.dirname, '../..');
export const RAW = path.join(ROOT, 'raw/parking-standard');
export const OUT = path.join(ROOT, 'public/data/parking-std');
// provenance and totals of the bake; kept out of public/ because the game never reads it
export const META = path.join(ROOT, 'data/parking-standard/meta.json');
