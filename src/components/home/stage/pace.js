const TOO_LONG = 24; // ms a frame: slower than about 42 a second
const FLOOR = 0.6;

/**
 * Keeps a scene smooth on any device. When frames take too long it asks for
 * fewer pixels. If that does not help (a phone saving battery draws 30 frames
 * a second whatever we do) it gives the pixels back and leaves things alone.
 *
 * `struggling` turns true when even the lowest setting is slower than `limit`
 * milliseconds a frame, so the scene can step aside for a still picture.
 */
export class Pace {
  constructor({ limit = 80 } = {}) {
    this.limit = limit;
    this.quality = 1;
    this.struggling = false;
    this.settled = false;
    this.before = 0;
    this.restart(20);
  }

  restart(skip) {
    this.skip = skip;
    this.times = [];
    this.total = 0;
  }

  /** Feed it the time each frame took. Returns true when `quality` has changed. */
  frame(ms) {
    if (this.settled || this.struggling) return false;
    if (this.skip > 0) {
      this.skip--;
      return false;
    }
    this.times.push(ms);
    this.total += Math.min(ms, 400);
    if (this.times.length < 40 && this.total < 2400) return false;
    // the middle value: one hitch while something loads is not a slow device
    const usual = this.times.sort((a, b) => a - b)[this.times.length >> 1];
    this.restart(8);

    const { before, last } = this;
    this.before = 0;
    if (before && usual > before * 0.88) {
      // fewer pixels made no difference, so pixels are not the problem
      this.settled = true;
      this.struggling = usual > this.limit;
      this.quality = last;
      return true;
    }
    if (usual < TOO_LONG) return false;
    if (this.quality * 0.8 < FLOOR) {
      this.struggling = usual > this.limit;
      return false;
    }
    this.before = usual;
    this.last = this.quality;
    this.quality *= 0.8;
    return true;
  }
}
