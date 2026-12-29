// Quality modes and the slow frame guard for auto quality. No browser needed here.

export const QUALITY_MODES = ['auto', 'high', 'low'];

export function normalizeQuality(q) {
  return QUALITY_MODES.includes(q) ? q : 'auto';
}

export function nextQuality(q) {
  const cur = normalizeQuality(q);
  return QUALITY_MODES[(QUALITY_MODES.indexOf(cur) + 1) % QUALITY_MODES.length];
}

export function qualityLabel(q, autoLow = false) {
  const mode = normalizeQuality(q);
  if (mode === 'auto') return autoLow ? 'AUTO · LOW' : 'AUTO';
  return mode.toUpperCase();
}

// Watches frame times and asks for one drop to low quality when the game runs slow.
export class QualityGuard {
  constructor(opts = {}) {
    this.window = opts.window ?? 2.5; // seconds in one sample window
    this.slowMs = opts.slowMs ?? 24; // average frame time that counts as slow (about 42 fps)
    this.warmup = opts.warmup ?? 3; // seconds to ignore after a reset
    this.need = opts.need ?? 2; // slow windows in a row before the drop
    this.reset();
  }

  reset() {
    this.time = 0;
    this.win = 0;
    this.acc = 0;
    this.frames = 0;
    this.slow = 0;
    this.dropped = false;
  }

  sample(frameMs) {
    if (this.dropped) return null;
    const ms = Number(frameMs);
    if (!Number.isFinite(ms) || ms <= 0) return null;
    this.time += ms / 1000;
    if (this.time < this.warmup) return null;
    this.acc += ms;
    this.frames++;
    this.win += ms / 1000;
    if (this.win < this.window) return null;
    const avg = this.acc / this.frames;
    this.acc = 0;
    this.frames = 0;
    this.win = 0;
    if (avg > this.slowMs) this.slow++;
    else this.slow = 0;
    if (this.slow >= this.need) {
      this.dropped = true;
      return 'drop';
    }
    return null;
  }
}
