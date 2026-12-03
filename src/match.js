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
    this.deck = [];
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

  /** Deals jobs like a shuffled deck: each one once before any comes back, never the same twice in a row. */
  pickTask(tasks) {
    let task;
    while (!task) {
      if (!this.deck.length) this.deck = this.shuffle(tasks.map((t) => t.id));
      const id = this.deck.pop();
      if (id !== this.lastTask || tasks.length === 1) task = tasks.find((t) => t.id === id);
      else this.deck.unshift(id); // goes to the bottom of the deck instead
    }
    this.lastTask = task.id;
    return task;
  }

  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
}
