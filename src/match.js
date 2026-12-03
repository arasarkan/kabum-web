// Rules of a match: who holds the bomb, how long the fuse is, who is out.
export const LIVES = 3;

export class Match {
  constructor(ids, rng = Math.random) {
    this.rng = rng;
    this.players = ids.map((id) => ({ id, lives: LIVES }));
    this.turn = Math.floor(rng() * ids.length);
    this.direction = 1;
    this.round = 1;
    this.lastTask = null;
  }

  get current() { return this.players[this.turn]; }
  get alive() { return this.players.filter((p) => p.lives > 0); }
  get winner() { return this.alive.length === 1 ? this.alive[0] : null; }

  indexAfter(i) {
    do i = (i + this.direction + this.players.length) % this.players.length;
    while (this.players[i].lives <= 0);
    return i;
  }
  get nextPlayer() { return this.players[this.indexAfter(this.turn)]; }
  pass() { this.turn = this.indexAfter(this.turn); }

  /** Seconds until this round's explosion: long enough for everyone, never predictable. */
  fuse() {
    const n = this.alive.length;
    return 16 + n * 3 + this.rng() * (12 + n * 2);
  }

  /** The holder was caught. Returns them; the same seat starts the next round if still in. */
  explode() {
    const p = this.current;
    p.lives--;
    this.round++;
    if (this.round % 2 === 1) this.direction *= -1; // seating order alone would favour one seat
    if (p.lives <= 0 && !this.winner) this.turn = this.indexAfter(this.turn);
    return p;
  }

  /** Every kind of job is equally likely, however many jobs each kind has. */
  pickTask(tasks) {
    const pool = tasks.filter((t) => t.id !== this.lastTask);
    const kinds = [...new Set(pool.map((t) => t.kind))];
    const kind = kinds[Math.floor(this.rng() * kinds.length)];
    const same = pool.filter((t) => t.kind === kind);
    const task = same[Math.floor(this.rng() * same.length)];
    this.lastTask = task.id;
    return task;
  }
}
