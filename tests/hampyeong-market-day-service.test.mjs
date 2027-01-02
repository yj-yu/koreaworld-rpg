import assert from 'node:assert/strict';
import test from 'node:test';
import { createBusService } from '../public/traffic-ext/bus-service.js';

test('bus service exposes Hampyeong market continuity without changing ordinary route APIs', () => {
  const service = createBusService({
    origin: { lat: 35.06, lon: 126.52, kx: 0, kz: 0 },
    get: async () => null
  });
  try {
    service.marketDay.tick({ day: 2, minute: 360 });
    const stops = service.marketStops([{ id: '함평시장', name: '함평시장' }, { id: '만연', name: '만연' }]);
    assert.equal(stops[0].service, 'temporary');
    assert.equal(stops[1].service, 'normal');
    assert.equal(service.marketTransfer('함평시장', 'hampyeong-market-east').available, true);
    service.marketBeginWalking('hampyeong-market-east');
    assert.equal(service.marketBoardingDecision({ arrivalMinute: 360 }).canBoard, false);
    service.marketAdvanceWalking(180);
    assert.equal(service.marketWalking().completed, true);
    assert.equal(service.marketBoardingDecision({ arrivalMinute: 360 }).canBoard, true);
    assert.equal(typeof service.saveMarketDay(), 'string');
    assert.equal(service.restoreMarketDay(service.saveMarketDay()), true);
  } finally {
    service.dispose();
  }
});
