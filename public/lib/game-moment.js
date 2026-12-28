// The hour and the date of the game as one moment, for what goes by the sun, the tide or the market day.
import { gameNow } from './game-day.js';

// Solo play normally leaves hour unset. The minimap follows the current
// citizen or the freely running clock. Preserve online and debug time.
export function fieldHour(game) {
  const fixed = game?.hour;
  if (Number.isFinite(fixed)) return fixed;
  const h = typeof game?.clockH === 'function' ? game.clockH() : game?.clockH;
  return Number.isFinite(h) ? h : undefined;
}

/** The moment it is in the game: the date of the game, or today, at the hour of its clock */
export function moment(game, now = gameNow()) {
  const hour = fieldHour(game);
  if (!Number.isFinite(hour)) return now;
  return now + (hour - ((now / 36e5 + 9) % 24)) * 36e5;
}
