// The surveys of single street trees outside Seoul: open files of data.go.kr that need neither a key nor a sign-in,
// each with '이용허락범위 제한 없음' on its page and in its download record (portal.mjs refuses anything else).
export const SOURCES = [
  { id: 'forest', pk: '15120900', name: '산림청_도시숲가로수관리 가로수 현황', release: '2025-08-26' },
  { id: 'daegu', pk: '15109655', name: '대구광역시_가로수정보', release: '2022-12-09' },
];
export const LICENSE = '이용허락범위 제한 없음';
export const pageOf = s => `https://www.data.go.kr/data/${s.pk}/fileData.do`;
export const RAW = 'raw/regional-street-trees', DATA = 'data/regional-street-trees';
