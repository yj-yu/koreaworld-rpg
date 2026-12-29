import { dates } from './facts.js';

export function facilities(parent, row, { el, t, lineName }) {
  const missing = t('자료 없음', 'No record');
  const regular = t('일반', 'Standard');
  const adapted = t('교통약자용', 'Accessible');
  const toilet = [missing, regular, adapted, regular + ', ' + adapted];
  const features = [t('엘리베이터', 'Elevator'), t('출구 계단', 'Exit stairs'),
    t('장애인 화장실', 'Accessible toilet'), t('화장실', 'Restroom'), t('승강장', 'Platform')];
  const describe = bits => features.filter((_, i) => bits & (1 << i)).join(', ') || missing;
  for (const report of row.reports) {
    const panel = el(parent, 'section', '', 'background:#1b4049;border-radius:12px;padding:12px;margin:10px 0');
    el(panel, 'strong', lineName(report.line), 'color:#99ecd2');
    const fields = el(panel, 'dl', '', 'margin:0');
    function field(label, value) {
      el(fields, 'dt', label, 'margin-top:9px;color:#bddbd9;font-size:14px');
      el(fields, 'dd', value, 'margin:1px 0;overflow-wrap:anywhere');
    }
    field(t('개찰구 밖 화장실', 'Restrooms outside gates'), toilet[report.outside]);
    field(t('개찰구 안 화장실', 'Restrooms inside gates'), toilet[report.inside]);
    field(t('점자표시', 'Braille signs'), describe(report.labels));
    field(t('점자블록', 'Tactile paving'), describe(report.paving));
  }
  el(parent, 'p', t('자료가 없어도 시설이 있을 수 있어요. 출입구별 위치와 이동 경로, 현재 운영 여부는 확인되지 않았어요.',
    'Facilities may exist without records. Specific entrances, paths and current availability are unverified.'));
  el(parent, 'small', t('국토교통부 철도역 화장실 및 점자설비', 'MOLIT station restrooms and tactile facilities') +
    ' / data.go.kr 15165846, 15166080 / ' + [...new Set(dates)].join(', '), 'color:#bddbd9');
}
