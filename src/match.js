// Rules of a match: who holds the bomb, how long the fuse is, who is out.
/**
 * Lives per player: a full table would play for far too long with three each,
 * so bigger groups get fewer. A match then never takes more than 9 rounds.
 */
export const livesFor = (players) => (players <= 3 ? 3 : players <= 5 ? 2 : 1);

export class Match {
  constructor(ids, rng = Math.random, history = { played: {}, last: null }) {
    this.rng = rng;
    this.history = history;
    this.startLives = livesFor(ids.length);
    this.players = ids.map((id) => ({ id, lives: this.startLives }));
    this.turn = Math.floor(rng() * ids.length);
    this.direction = 1;
    this.round = 1;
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

  /**
   * Seconds until this round's explosion: long enough for everyone, never predictable.
   * The spread is wide (more than a lap of the table) so no seat is likelier to be caught than another.
   */
  fuse() {
    const n = this.alive.length;
    return 14 + n * 2 + this.rng() * (10 + n * 6);
  }

  /**
   * The holder was caught. Returns them.
   * The next round starts with someone else, picked at random: a fuse lasts about one lap of the table,
   * so whoever starts tends to be holding it again when it goes off, and one unlucky player would keep losing.
   */
  explode() {
    const p = this.current;
    p.lives--;
    this.round++;
    if (this.round % 2 === 1) this.direction *= -1; // seating order alone would favour one seat
    if (!this.winner) {
      const others = this.alive.filter((q) => q !== p);
      const q = others[Math.floor(this.rng() * others.length)];
      this.turn = this.players.indexOf(q);
    }
    return p;
  }

  /**
   * Deals the job played least so far, at random among equals, never the same twice in a row.
   * `this.history` can outlive the match (it is saved), so the spread stays even across games too.
   */
  pickTask(tasks) {
    const played = this.history.played;
    // A job that was switched off for a while catches up by at most one turn, not in a long streak.
    const top = Math.max(...tasks.map((t) => played[t.id] ?? 0));
    for (const t of tasks) played[t.id] = Math.max(played[t.id] ?? 0, top - 1);
    const fresh = tasks.length > 1 ? tasks.filter((t) => t.id !== this.history.last) : tasks;
    const least = Math.min(...fresh.map((t) => played[t.id]));
    const pool = fresh.filter((t) => played[t.id] === least);
    const task = pool[Math.floor(this.rng() * pool.length)];
    played[task.id]++;
    this.history.last = task.id;
    return task;
  }
}
