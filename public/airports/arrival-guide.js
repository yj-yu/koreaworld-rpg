import { arrivalTrail } from './arrival-trails.js';

// Share the existing search preview and destination picker. A place is
// suggested only: walking off a flight must never replace an active route.
export function showArrivalGuide(code, toast) {
  const [first] = arrivalTrail(code);
  if (!first) return;
  const i18n = globalThis.__i18n;
  const hint = '{0} 등 명소 3곳 / 검색창에 “{1} 여행” 입력';
  const text = i18n?.tr?.(hint) ?? hint;
  toast(text.replace('{0}', i18n?.on ? first.en : first.name).replace('{1}', code));
}
