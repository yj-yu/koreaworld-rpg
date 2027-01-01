import { dates } from './tour-dates.js';
import { arrange, crowd, cues } from './band-score.js';
import { split, timing } from './band-record.js';
import { player } from './band-audio.js';

export function tourTrack(gig, day) {
  const index = gig.index;
  const song = 'tour/' + dates[index].venue + '/' + index;
  const score = arrange(song, gig.stage);
  const offsets = cues.map(() => null);
  for (const tick of gig.taps) {
    const n = Math.floor(tick / 4000);
    offsets[n] = tick - cues[n] * 1000;
  }
  const track = { index, day, song, score, state: gig.stage, hits: gig.hits, offsets, stats: gig.stats };
  const bars = cues.map((_, i) => {
    const detail = split(track, i);
    return { ...detail, ms: timing(detail.offset, score.seconds) };
  });
  return { ...track, bars };
}

export function albumStats(tracks) {
  const totals = { points: 0, listeners: 0, encores: 0, best: 0, perfect: 0, near: 0, missed: 0,
    early: 0, late: 0, absolute: null, bias: null, duration: 0 };
  let abs = 0, sum = 0, n = 0;
  for (const track of tracks) {
    totals.duration += track.score.seconds * track.score.beats;
    totals.points += track.stats.points;
    totals.listeners += track.stats.listeners;
    totals.encores += Number(track.stats.encore);
    totals.best = Math.max(totals.best, track.stats.streak);
    for (const { ms, value } of track.bars) {
      if (ms === null) {
        totals.missed++;
        continue;
      }
      n++;
      totals[value === 2 ? 'perfect' : 'near']++;
      totals.early += Number(ms < 0);
      totals.late += Number(ms > 0);
      sum += ms;
      abs += Math.abs(ms);
    }
  }
  if (n) {
    totals.absolute = Math.round(abs / n);
    totals.bias = Math.round(sum / n);
  }
  return totals;
}

// Match the actual gig rather than just a terminal (two shows share
// Gwangju) or a day number (a diversion can change the order).
export function pairAlbums(tracks, rivals) {
  const lookup = new Map(rivals.map(track => [track.index, track]));
  const common = [], solo = [];
  for (const track of tracks) {
    const rival = lookup.get(track.index);
    if (!rival) {
      solo.push(track);
      continue;
    }
    lookup.delete(track.index);
    const bars = track.bars.map((bar, i) => {
      const other = rival.bars[i];
      return {
        value: bar.value - other.value,
        points: bar.points - other.points,
        listeners: bar.listeners - other.listeners,
        accuracy: bar.ms === null || other.ms === null ? null : Math.abs(other.ms) - Math.abs(bar.ms),
      };
    });
    common.push({ track, rival, bars });
  }
  return {
    common, solo, unmatched: [...lookup.values()],
    left: albumStats(common.map(pair => pair.track)),
    right: albumStats(common.map(pair => pair.rival)),
  };
}

export function reviewQueue(tracks, width = 4) {
  if (![1, 2, 4].includes(width)) return [];
  const windows = [];
  for (const track of tracks) {
    for (let i = 0; i < track.bars.length; i += width) {
      const slice = track.bars.slice(i, i + width);
      const lost = slice.reduce((sum, bar) => sum + 2 - bar.value, 0);
      if (!lost) continue;
      windows.push({ track, first: i, width, lost,
        misses: slice.filter(bar => !bar.value).length });
    }
  }
  return windows.sort((a, b) => b.lost - a.lost || b.misses - a.misses ||
    a.track.day - b.track.day || a.first - b.first);
}

export function listenDesk(tracks, environment = globalThis) {
  if (!tracks.length) throw new RangeError('Empty tour');
  let queue = tracks.slice(), index = 0, mode = 'all', volume = .65, speed = 1;
  let audio, sound = true, playing = false, disposed = false;
  const muted = new Set();
  const current = () => queue[index];
  function load(beat = 0) {
    audio?.close();
    const score = current().score;
    audio = player({ ...score, seconds: score.seconds / speed }, environment);
    audio.level(volume);
    for (const part of muted) audio.toggle(part);
    audio.seek(beat);
    if (playing) audio.start(sound);
  }
  function pause() {
    playing = false;
    audio.pause();
  }
  function play() {
    if (disposed || playing) return;
    playing = true;
    audio.start(sound);
  }
  function choose(i) {
    if (disposed || !Number.isInteger(i) || !queue[i]) return false;
    index = i;
    load();
    return true;
  }
  function seek(beat) {
    if (disposed || !Number.isFinite(beat) || beat < 0 || beat >= current().score.beats) return false;
    audio.seek(beat);
    if (playing) audio.start(sound);
    return true;
  }
  function tick() {
    if (disposed) return null;
    let beat = audio.tick();
    if (playing && beat >= current().score.beats) {
      if (mode === 'one') choose(index);
      else if (index + 1 < queue.length) choose(index + 1);
      else if (mode === 'repeat') choose(0);
      else playing = false;
      if (playing) beat = 0;
    }
    const track = current();
    return { track, beat, stats: crowd(track.state, track.hits, beat), playing, audible: audio.audible() };
  }
  load();
  return {
    tick, play, pause, seek, choose,
    get index() { return index; },
    get current() { return current(); },
    get queue() { return queue.slice(); },
    get playing() { return playing; },
    get sound() { return sound; },
    get muted() { return new Set(muted); },
    order(by) {
      if (disposed || !['day', 'points', 'listeners', 'practice'].includes(by)) return false;
      const track = current();
      queue = tracks.slice().sort((a, b) => {
        if (by === 'practice') return a.stats.points - b.stats.points || a.day - b.day;
        return by === 'day' ? a.day - b.day : b.stats[by] - a.stats[by] || a.day - b.day;
      });
      index = queue.indexOf(track);
      return true;
    },
    repeat(value) {
      if (['all', 'one', 'repeat'].includes(value)) mode = value;
    },
    speed(value) {
      if (disposed || ![.5, .75, 1].includes(value)) return;
      speed = value;
      load(audio.position());
    },
    toggleSound() {
      if (disposed) return;
      sound = !sound;
      load(audio.position());
    },
    toggle(part) {
      if (disposed || !Number.isInteger(part) || part < 0 || part >= 6) return;
      if (muted.has(part)) muted.delete(part);
      else muted.add(part);
      audio.toggle(part);
    },
    level(n) {
      if (disposed || !Number.isFinite(n)) return;
      volume = Math.max(0, Math.min(n, 1));
      audio.level(volume);
    },
    close() {
      disposed = true;
      playing = false;
      audio.close();
    },
  };
}
