// Only the locality part of a stop name is useful. A hall or entrance on a
// sign need not stand at the stop. Never infer a locality from a bare 리
// ending (사거리 and 다리 also match), a direction, a company or a compound.
export function hamletName(raw) {
  if (typeof raw !== 'string' || /[<>\p{Cc}\p{Cf}]/u.test(raw)) return;
  const s = raw.normalize('NFC').trim().replace(/ +/g, '');
  if (/아파트|단지|빌라|주택|전원|임시|폐지|미정차|체험|휴양|펜션|리조트/.test(s)) return;
  const numbered = /^([가-힣]{1,5}[1-9]\d?리)(?:마을)?(?:회관|입구)?$/.exec(s);
  if (numbered) return numbered[1];
  const village = /^([가-힣]{2,6}마을)(?:입구|회관)?$/.exec(s);
  if (village) return village[1];
  const hall = /^([가-힣]{2,5}리)회관$/.exec(s);
  if (hall && !/거리$|다리$/.test(hall[1])) return hall[1];
}

// Some municipal feeds publish only a county. For a province-only row,
// the SGIS checks on both the stop and the model still have to agree.
const provinces = new Map([
  ['경기도', '경기'], ['강원특별자치도', '강원'], ['강원도', '강원'],
  ['경상남도', '경남'], ['경상북도', '경북'], ['충청남도', '충남'], ['충청북도', '충북'],
  ['전라북도', '전북'], ['전북특별자치도', '전북'], ['전라남도', '전남'],
  ['전남광주통합특별시', '전남'], ['제주특별자치도', '제주'], ['세종특별자치시', '세종'],
  ['인천광역시', '인천'], ['대구광역시', '대구'], ['울산광역시', '울산'], ['부산광역시', '부산'],
]);

export function consistentArea(city, key) {
  if (!key || !city) return false;
  const [province, county, town] = key.split('|');
  if (!county || !town || !/[읍면]$/.test(town) || province === '서울') return false;
  const words = city.trim().split(/\s+/);
  const label = provinces.get(words[0]);
  if (label && label !== province) return false;
  const district = words.slice(label ? 1 : 0).join('');
  return (!district && !!label) || district === county.replaceAll(' ', '') || district === county.split(' ')[0];
}
