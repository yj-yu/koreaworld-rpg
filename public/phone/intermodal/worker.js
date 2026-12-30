import { calculate } from './load.js';

self.onmessage = async ({ data: { data, query } }) => {
  try {
    self.postMessage({ journeys: await calculate(data, query) });
  } catch (error) {
    self.postMessage({ error: error.message || 'Timetable unavailable' });
  }
};
