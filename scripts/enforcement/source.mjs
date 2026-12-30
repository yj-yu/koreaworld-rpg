// The one place that names the source of the fixed enforcement cameras.
import path from 'node:path';

export const ROOT = path.resolve(import.meta.dirname, '../..');
export const RAW = path.join(ROOT, 'raw/enforcement-cameras');
export const ID = '15028200';
export const TITLE = '전국무인교통단속카메라표준데이터';
export const PROVIDER = '경찰청, 지방자치단체';
export const HOME = `https://www.data.go.kr/data/${ID}/standard.do`;
export const TERMS = `https://www.data.go.kr/data/${ID}/fileData.do`; // "이용허락범위 제한 없음", read 2026-12-28
export const LICENSE = '이용허락범위 제한 없음';
export const PAGE = 10000; // rows per request, as the download button on HOME asks for them
export const SNAPSHOT = path.join(ROOT, 'data/enforcement-cameras/cameras.json.gz');
export const META = path.join(ROOT, 'data/enforcement-cameras/meta.json');
export const OUT = path.join(ROOT, 'public/data/enforcement');
