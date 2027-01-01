// Selected game checkpoints only. The register identifies landings, not sailings.
// Calls are subsequences of the outbound Baegya service and the forward
// Gunnae loop listed in the city's passenger guide. The two loop sections
// are playable as separate short trips. Intervening calls are omitted.
// https://www.yeosu.go.kr/tour/information/trafficinfo/traffic/ship
// Sonjuk to Gwangdo via Sogeomun and Pyeongdo, excluding the existing Sonjuk stop:
// https://makka.co.kr/ferry/route/h05
// Never infer sailing times, navigable paths or live passenger service from these.
export const courses = [
  {
    key: 'dunbyeong', name: '백야도에서 개도 두 포구를 거쳐 둔병도로',
    en: 'Baegyado to Dunbyeongdo via two Gaedo landings',
    calls: [
      ['3293.0', '백야도', 'Baegyado'],
      ['3123.1', '개도_여석', 'Yeoseok, Gaedo'],
      ['3123.2', '개도_모전', 'Mojeon, Gaedo'],
      ['3261.0', '둔병도', 'Dunbyeongdo'],
    ],
  },
  {
    key: 'dokjeong', name: '돌산 군내에서 월호도를 지나 독정으로',
    en: 'Gunnae to Dokjeong via Wolhodo',
    calls: [
      ['9744.0', '돌산_군내', 'Gunnae, Dolsan'],
      ['3396.0', '송도_돌산', 'Songdo, Dolsan', '돌산 송도'],
      ['3476.0', '월호도', 'Wolhodo'],
      ['9741.0', '독정', 'Dokjeong'],
    ],
  },
  {
    key: 'hoenggan', name: '대두라도에서 나발도와 월전을 거쳐 횡간으로',
    en: 'Daedurado to Hoenggan via Nabaldo and Woljeon',
    calls: [
      ['9740.0', '대두라도', 'Daedurado'],
      ['9697.0', '나발도', 'Nabaldo'],
      ['9739.0', '월전', 'Woljeon'],
      ['9742.0', '횡간', 'Hoenggan'],
    ],
  },
  {
    key: 'gwangdo', name: '소거문도에서 평도를 지나 광도로',
    en: 'Sogeomundo to Gwangdo via Pyeongdo',
    calls: [
      ['3363.0', '소거문도', 'Sogeomundo'],
      ['3571.0', '평도', 'Pyeongdo'],
      ['3153.0', '광도', 'Gwangdo'],
    ],
  },
];
