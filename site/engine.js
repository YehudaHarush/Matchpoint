if (typeof WORDS === "undefined" && typeof require !== "undefined") globalThis.WORDS = require("./words.js");
// Recommendation engine: compares games by their tags.
// picks is {gameId: value}: 2 = want to play, 1 = played and loved, 3 = played, fine, -2 = played, not for me, -1 = not interested, 0 = later.
const Engine = {
  games: [], by: {},

  init(games) {
    this.games = games; this.by = {};
    const df = {}, ix = this.ix = {};
    let n = 0, total = 0;
    games.forEach((g, i) => { this.by[g.id] = g; g.i = i; for (const t in g.tags) { df[t] = (df[t] || 0) + 1; ix[t] ??= n++; total++; } });
    this.dim = n; this.names = Object.keys(ix);
    // All tag vectors sit in flat arrays, so comparing one game with 15,000 others takes about a millisecond.
    this.off = new Uint32Array(games.length + 1); this.T = new Uint16Array(total); this.W = new Float32Array(total);
    let k = 0;
    games.forEach((g, i) => {
      const from = k; let len = 0;
      // Rare tags say more about a game than common ones.
      for (const t in g.tags) { this.T[k] = ix[t]; this.W[k] = g.tags[t] * Math.log(1 + games.length / df[t]); len += this.W[k] ** 2; k++; }
      len = Math.sqrt(len) || 1; for (let j = from; j < k; j++) this.W[j] /= len;
      this.off[i + 1] = k;
    });
    this.reset();
  },
  dense(g) { const d = new Float32Array(this.dim); for (let j = this.off[g.i]; j < this.off[g.i + 1]; j++) d[this.T[j]] = this.W[j]; return d; },
  dot(i, d) { let s = 0; for (let j = this.off[i], e = this.off[i + 1]; j < e; j++) s += this.W[j] * d[this.T[j]]; return s; },
  sim(a, b) { return this.dot(a.i, this.dense(b)); },
  similar(g, n, keep) { const d = this.dense(g); return this.games.filter(x => x !== g && !x.soon && keep(x)).map(x => [x, this.dot(x.i, d) + .02 * Math.log10((x.n || 0) + 10)]).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]); },

  /* ----- what is known so far, updated one pick at a time ----- */
  reset() {
    const n = this.games.length, f = () => new Float32Array(n);
    this.st = { p: {}, likes: 0, nopes: 0, la: f(), lb: f(), na: f(), nb: f(), ga: new Int32Array(n).fill(-1), gb: new Int32Array(n).fill(-1), sum: new Float32Array(this.dim), no: new Float32Array(this.dim) };
    this.out = null;
  },
  sync(picks) {
    const st = this.st;
    for (const id in st.p) if (picks[id] !== st.p[id]) { this.reset(); return this.sync(picks); }
    for (const id in picks) if (!(id in st.p) && this.by[id]) { this.add(this.by[id], picks[id]); st.p[id] = picks[id]; this.out = null; }
  },
  add(g, v) {
    if (!v || v === 3) return;
    // A game you finished and loved says more than one you only want to try.
    const st = this.st, k = v === 1 || v === -2 ? 1 : .8, d = this.dense(g).map(x => x * k), a = v > 0 ? st.la : st.na, b = v > 0 ? st.lb : st.nb, total = v > 0 ? st.sum : st.no;
    for (let i = 0; i < this.games.length; i++) {
      if (i === g.i) continue;
      const s = this.dot(i, d);
      if (s > a[i]) { b[i] = a[i]; a[i] = s; if (v > 0) { st.gb[i] = st.ga[i]; st.ga[i] = g.i; } }
      else if (s > b[i]) { b[i] = s; if (v > 0) st.gb[i] = g.i; }
    }
    for (let t = 0; t < this.dim; t++) total[t] += d[t];
    if (v > 0) st.likes++; else st.nopes++;
  },
  unit(v) { const len = Math.hypot(...v) || 1; return v.map(x => x / len); },

  // Every game, best match first. Rated games are included, so filter by picks where needed.
  rank(picks) {
    this.sync(picks);
    if (this.out) return this.out;
    const st = this.st, taste = this.unit(st.sum), games = this.games;
    this.score = new Float32Array(games.length);
    if (!st.likes) return this.out = [];
    games.forEach((g, i) => {
      const L = st.likes > 1 ? (st.la[i] + st.lb[i]) / 2 : st.la[i], N = st.nopes > 1 ? (st.na[i] + st.nb[i]) / 2 : st.na[i];
      this.score[i] = .45 * this.dot(i, taste) + .55 * L - .4 * N + (g.soon ? 0 : .25 * (g.pct / 100 - .85) + .07 * (Math.min(5.5, Math.log10((g.n || 0) + 10)) - 4));
    });
    return this.out = [...games].sort((a, b) => this.score[b.i] - this.score[a.i]);
  },
  // The match of one game: its % and the liked games behind it.
  of(picks, g) {
    this.rank(picks);
    const st = this.st, i = g.i, G = this.games, why = [];
    if (st.la[i] > .12) { why.push(G[st.ga[i]]); if (st.gb[i] >= 0 && st.lb[i] > st.la[i] * .7) why.push(G[st.gb[i]]); }
    return { g, score: this.score[i], match: Math.max(1, Math.min(99, Math.round(50 + 49 * Math.tanh(2.6 * this.score[i])))), because: why };
  },

  // Best unrated games, without near-copies of one another next to each other.
  recommend(picks, n, keep = () => true) {
    const pool = [], out = [];
    for (const g of this.rank(picks)) { if (!picks[g.id] && !g.soon && keep(g)) pool.push(g); if (pool.length >= n * 2 + 30) break; }
    const near = [];
    while (out.length < n && pool.length) {
      let best = 0, bs = -9;
      pool.forEach((g, i) => { let same = 0; for (const d of near.slice(-8)) same = Math.max(same, this.dot(g.i, d)); const s = this.score[g.i] - .16 * same; if (s > bs) { bs = s; best = i; } });
      const g = pool.splice(best, 1)[0]; near.push(this.dense(g)); out.push(this.of(picks, g));
    }
    return out;
  },

  // Tags that stand out in what the person liked compared with what they passed on.
  taste(picks, n = 5) {
    this.sync(picks);
    const a = this.unit(this.st.sum), b = this.unit(this.st.no);
    const t = this.names.map((k, i) => [k, a[i] - .6 * b[i]]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]).slice(0, n);
    return t.map(([k, v]) => [k, v / t[0][1]]);
  },

  // Next game for the deck. Returns {g, why}: why is "hit", "match", "new" or "wild".
  next(picks, queued, keep = () => true, rnd = Math.random) {
    const inQueue = new Set(queued), free = g => !(g.id in picks) && !inQueue.has(g.id) && !g.soon && keep(g);
    const last = queued.map(id => this.dense(this.by[id]));
    const first = (list, n) => { const o = []; for (const g of list) { if (free(g)) o.push(g); if (o.length >= n) break; } return o; };
    const take = (list, why) => {   // prefer variety next to the queued cards
      let best = null, bs = -9;
      for (const g of list) { let same = 0; for (const d of last) same = Math.max(same, this.dot(g.i, d)); const s = rnd() * .5 - same * .5; if (s > bs) { bs = s; best = g; } }
      return best && { g: best, why };
    };
    this.pop ??= [...this.games].sort((a, b) => (b.n || 0) - (a.n || 0));
    const hits = () => take(first(this.pop, 60), "hit");
    const likes = Object.values(picks).filter(v => v === 1 || v === 2).length;
    if (likes < 3) return hits();
    const r = rnd(), ranked = this.rank(picks);
    if (r < .62) return take(first(ranked, 45), "match") || hits();
    if (r < .78) { const f = take(first(ranked.filter(g => g.date), 25), "new"); if (f) return f; }
    if (r < .9) return hits() || take(first(ranked, 20), "match");
    const from = Math.floor(ranked.length * (.08 + rnd() * .3));
    return take(first(ranked.slice(from), 40), "wild") || take(first(ranked, 20), "match");
  },

  // "Like X, but ...": the closest game you know, and the clearest ways this one differs from it.
  explain(g, picks, known = [], words = WORDS) {
    this.rank(picks);
    const st = this.st, a = st.ga[g.i] >= 0 && st.la[g.i] > .3 ? this.games[st.ga[g.i]] : null;
    let base = a;
    if (!base) { const d = this.dense(g); let bs = .45; for (const x of known) if (x !== g) { const s = this.dot(x.i, d); if (s > bs) { bs = s; base = x; } } }
    if (!base) return null;
    const groups = new Set(Object.keys(base.tags).filter(t => base.tags[t] > .3 && words[t]).map(t => words[t][2]));
    const loose = new Set(["place", "enemy", "look", "mood"]), used = new Set(), out = [];
    const cand = Object.keys(g.tags).filter(t => words[t]?.[1] && !(base.tags[t] > .2)).map(t => { let w = 0; for (let j = this.off[g.i]; j < this.off[g.i + 1]; j++) if (this.names[this.T[j]] === t) w = this.W[j]; return [t, w * (loose.has(words[t][2]) ? .85 : 1)]; }).sort((x, y) => y[1] - x[1]);
    for (const [t, w] of cand) { const [, phrase, group] = words[t]; if (w < .12 || used.has(group) || !loose.has(group) && groups.has(group)) continue; used.add(group); out.push(phrase); if (out.length === 2) break; }
    // "Hades II" and "Hollow Knight: Silksong" are simply the same series.
    const root = n => n.toLowerCase().split(/:| - /)[0].replace(/[™®]/g, "").replace(/\s+([ivx]+|\d+)$/, "").trim();
    return { base, mine: !!a, diff: out, series: root(base.name).length > 3 && root(base.name) === root(g.name) };
  },
  // Up to n things you actually do in the game.
  verbs(g, n = 3, words = WORDS) {
    const used = new Set(), out = [];
    for (const [t, k] of Object.entries(g.tags).sort((a, b) => b[1] - a[1])) { const w = words[t]; if (!w || !w[0] || used.has(w[2]) || k < (out.length > 1 ? .5 : out.length ? .35 : 0)) continue; used.add(w[2]); out.push(w[0]); if (out.length === n) break; }
    return out;
  },

  // Five cards for one day, each with its own job.
  five(picks, keep, daysOut, rnd = Math.random) {
    const free = g => !(g.id in picks) && !g.soon && keep(g), ranked = this.rank(picks), taste = ranked.length > 0, year = new Date().getFullYear(), taken = [];
    this.pop ??= [...this.games].sort((a, b) => (b.n || 0) - (a.n || 0));
    const order = taste ? ranked : this.pop;
    const deal = (role, test, top) => {
      const pool = []; for (const g of order) { if (free(g) && test(g) && !taken.some(c => c.g === g || this.sim(c.g, g) > .8)) pool.push(g); if (pool.length >= top) break; }
      if (pool.length) taken.push({ g: pool[Math.floor(rnd() ** 1.5 * pool.length)], role });
    };
    deal(taste ? "match" : "hit", g => !g.date && g.pct >= 80 && (g.n || 0) > 1500, 14);
    deal("new", g => g.date && daysOut(g) <= 45 && g.pct >= 70, 8);
    deal("gem", g => !g.date && g.pct >= 90 && g.n < 9000 && g.n > 250, 14);
    deal("classic", g => g.year <= year - 8 && g.pct >= 85 && g.n > 12000, 16);
    if (taste) { const far = ranked.slice(Math.floor(ranked.length * .12), Math.floor(ranked.length * .6)).filter(g => free(g) && g.pct >= 90 && g.n > 6000 && !g.date); if (far.length) taken.push({ g: far[Math.floor(rnd() * far.length)], role: "joker" }); }
    for (let i = 0; taken.length < 5 && i < 9; i++) deal(taken.some(c => c.role === "joker") ? "match" : "joker", () => true, 40);
    return taken.slice(0, 5);
  },
};
if (typeof module !== "undefined") module.exports = Engine;
