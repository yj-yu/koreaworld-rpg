export const products = [
  '농산물', '축산물', '수산물', '가공식품', '음식점업', '의류/신발', '가정용품', '근린생활서비스', '기타소매업',
];

export const regions = [
  ['강원', new URL('../../data/daily-markets/gw.json', import.meta.url)],
  ['경기', new URL('../../data/daily-markets/gg.json', import.meta.url)],
  ['경남', new URL('../../data/daily-markets/gn.json', import.meta.url)],
  ['경북', new URL('../../data/daily-markets/gb.json', import.meta.url)],
  ['광주', new URL('../../data/daily-markets/gj.json', import.meta.url)],
  ['대구', new URL('../../data/daily-markets/dg.json', import.meta.url)],
  ['대전', new URL('../../data/daily-markets/dj.json', import.meta.url)],
  ['부산', new URL('../../data/daily-markets/bs.json', import.meta.url)],
  ['세종시', new URL('../../data/daily-markets/sj.json', import.meta.url)],
  ['울산', new URL('../../data/daily-markets/us.json', import.meta.url)],
  ['인천', new URL('../../data/daily-markets/ic.json', import.meta.url)],
  ['전남', new URL('../../data/daily-markets/jn.json', import.meta.url)],
  ['전북', new URL('../../data/daily-markets/jb.json', import.meta.url)],
  ['제주', new URL('../../data/daily-markets/jj.json', import.meta.url)],
  ['충남', new URL('../../data/daily-markets/cn.json', import.meta.url)],
  ['충북', new URL('../../data/daily-markets/cb.json', import.meta.url)],
];

export function checkPage(data, province) {
  if (data?.version !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unrecognized permanent market format');
  }
  if (data.region !== province || !/^\d{4}-\d\d-\d\d$/.test(data.date) ||
      !Array.isArray(data.rows) || !data.rows.length || data.rows.length > 200) {
    throw Error('Invalid market page');
  }
  const safe = s => typeof s === 'string' && s.length <= 80 && /[가-힣]/.test(s) && !/[<>\p{Cc}\p{Cf}]/u.test(s);
  for (const row of data.rows) {
    if (!Array.isArray(row) || row.length !== 5) throw Error('Unexpected market columns');
    const [name, town, lat, lon, bits] = row;
    if (!safe(name) || !safe(town) || !Number.isInteger(lat) || lat < 33e6 || lat > 39e6 ||
        !Number.isInteger(lon) || lon < 124e6 || lon > 132e6 ||
        !Number.isInteger(bits) || bits < 1 || bits >= 2 ** products.length) throw Error('Invalid market');
  }
  return data;
}
