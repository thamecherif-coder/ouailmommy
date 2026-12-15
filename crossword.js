// Crossword helpers + generator (works in the app and in Node).
// Coordinates: r = row (0 at top), x = column where x = 0 is the RIGHT-most column
// when displayed (Arabic). Across ("A") words read in increasing x, down ("D") in increasing r.

const MAP = {
  'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا',
  'ى': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ة': 'ه',
};

// Two letters are "the same" for the game when their keys are equal.
const keyOf = (ch) => MAP[ch] || ch;

const cleanWord = (w) => String(w).replace(/[ً-ٰٟـ\s]/g, '');

// Turns whatever the keyboard sent into one Arabic letter, or '' when it is not a letter.
const normTyped = (ch) => {
  if (!ch) return '';
  const c = ch.replace(/[ً-ٰٟـ]/g, '');
  if (!c || !/^[ء-ي]$/.test(c) || c === 'ء') return '';
  return c;
};

function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rnd) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

/* ------------------------------------------------------------------ */
/*  one greedy build                                                   */
/* ------------------------------------------------------------------ */

function check(g, dr, N, keys, r, x, dir) {
  const len = keys.length;
  const dR = dir === 'D' ? 1 : 0;
  const dX = dir === 'A' ? 1 : 0;
  if (r < 0 || x < 0 || r + dR * (len - 1) >= N || x + dX * (len - 1) >= N) return -1;
  const r0 = r - dR;
  const x0 = x - dX;
  if (r0 >= 0 && x0 >= 0 && g[r0][x0]) return -1;
  const r1 = r + dR * len;
  const x1 = x + dX * len;
  if (r1 < N && x1 < N && g[r1][x1]) return -1;
  const bit = dir === 'A' ? 1 : 2;
  let cross = 0;
  for (let i = 0; i < len; i++) {
    const rr = r + dR * i;
    const xx = x + dX * i;
    const cur = g[rr][xx];
    if (cur) {
      if (cur !== keys[i]) return -1;
      if (dr[rr][xx] & bit) return -1;
      cross++;
    } else if (dir === 'A') {
      if ((rr > 0 && g[rr - 1][xx]) || (rr < N - 1 && g[rr + 1][xx])) return -1;
    } else if ((xx > 0 && g[rr][xx - 1]) || (xx < N - 1 && g[rr][xx + 1])) {
      return -1;
    }
  }
  return cross;
}

function buildOnce(pool, N, rnd, opts) {
  const g = Array.from({ length: N }, () => Array(N).fill(null));
  const dr = Array.from({ length: N }, () => Array(N).fill(0));
  const byKey = {};
  const placed = [];
  const used = new Set();

  const put = (w, r, x, dir) => {
    const dR = dir === 'D' ? 1 : 0;
    const dX = dir === 'A' ? 1 : 0;
    const bit = dir === 'A' ? 1 : 2;
    for (let i = 0; i < w.keys.length; i++) {
      const rr = r + dR * i;
      const xx = x + dX * i;
      if (!g[rr][xx]) {
        g[rr][xx] = w.keys[i];
        (byKey[w.keys[i]] = byKey[w.keys[i]] || []).push([rr, xx]);
      }
      dr[rr][xx] |= bit;
    }
    placed.push({ w, r, x, dir });
    used.add(w.i);
  };

  // backbone: a long word from the main pool
  const longs = pool.filter((w) => w.main && w.keys.length >= 7);
  const startPool = longs.length ? longs : pool;
  const first = startPool[Math.floor(rnd() * startPool.length)];
  const fr = Math.floor(N / 2) + Math.floor(rnd() * 3) - 1;
  const fx = Math.max(0, Math.floor((N - first.keys.length) / 2) + Math.floor(rnd() * 3) - 1);
  put(first, fr, fx, 'A');

  for (let pass = 0; pass < 5; pass++) {
    let progress = false;
    for (const w of pool) {
      if (used.has(w.i)) continue;
      let best = null;
      let bestScore = -1;
      for (let i = 0; i < w.keys.length; i++) {
        const cells = byKey[w.keys[i]];
        if (!cells) continue;
        for (const [r, x] of cells) {
          const bits = dr[r][x];
          let r0;
          let x0;
          let dir;
          if (bits === 1) {
            dir = 'D';
            r0 = r - i;
            x0 = x;
          } else if (bits === 2) {
            dir = 'A';
            r0 = r;
            x0 = x - i;
          } else {
            continue;
          }
          const c = check(g, dr, N, w.keys, r0, x0, dir);
          if (c < 1) continue;
          // prefer more crossings, stay compact, and a little noise
          const cx = Math.abs(x0 + (dir === 'A' ? w.keys.length / 2 : 0) - N / 2);
          const cr = Math.abs(r0 + (dir === 'D' ? w.keys.length / 2 : 0) - N / 2);
          const sc = c * 10 - (cx + cr) * 0.15 + rnd() * 3;
          if (sc > bestScore) {
            bestScore = sc;
            best = [r0, x0, dir];
          }
        }
      }
      if (best) {
        put(w, best[0], best[1], best[2]);
        progress = true;
      }
    }
    if (!progress) break;
  }

  // crop to the used area
  let minR = N;
  let maxR = -1;
  let minX = N;
  let maxX = -1;
  placed.forEach((p) => {
    const len = p.w.keys.length;
    const r2 = p.r + (p.dir === 'D' ? len - 1 : 0);
    const x2 = p.x + (p.dir === 'A' ? len - 1 : 0);
    minR = Math.min(minR, p.r);
    maxR = Math.max(maxR, r2);
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, x2);
  });
  const rows = maxR - minR + 1;
  const cols = maxX - minX + 1;
  let cellCount = 0;
  for (let r = 0; r < N; r++) for (let x = 0; x < N; x++) if (g[r][x]) cellCount++;
  const mainCount = placed.filter((p) => p.w.main).length;
  const score =
    placed.length * 10 +
    mainCount * (opts.mainBonus || 4) +
    (cellCount / (rows * cols)) * 40 +
    Math.min(rows, cols) * 0.5;
  return {
    score,
    rows,
    cols,
    words: placed.map((p) => ({
      dir: p.dir,
      r: p.r - minR,
      x: p.x - minX,
      ans: p.w.ans,
      clue: p.w.clue,
      tag: p.w.tag,
    })),
  };
}

/* ------------------------------------------------------------------ */
/*  public generator                                                   */
/* ------------------------------------------------------------------ */

// bank: [[answer, clue, tag], ...]
// opts: { size, mains:[tags], fillers:[tags]|null, timeMs, minTries, rnd, usedCount:{ans:n}, minLen, maxLen }
function generatePuzzle(bank, opts) {
  const o = opts || {};
  const N = o.size || 15;
  const rnd = o.rnd || Math.random;
  const minLen = o.minLen || 3;
  const maxLen = Math.min(o.maxLen || 11, N);
  const mains = new Set(o.mains || []);
  const fillers = o.fillers ? new Set(o.fillers) : null;
  const usedCount = o.usedCount || {};

  const all = [];
  bank.forEach((e, i) => {
    const ans = cleanWord(e[0]);
    const chars = Array.from(ans);
    if (chars.length < minLen || chars.length > maxLen) return;
    const isMain = mains.size === 0 || mains.has(e[2]);
    if (!isMain && fillers && !fillers.has(e[2])) return;
    all.push({
      i,
      ans,
      clue: e[1],
      tag: e[2],
      keys: chars.map(keyOf),
      main: isMain,
      used: usedCount[ans] || 0,
    });
  });

  const end = Date.now() + (o.timeMs || 3000);
  const minTries = o.minTries || 20;
  let best = null;
  let tries = 0;
  while (tries < minTries || Date.now() < end) {
    // main words first (less-used ones earlier), then fillers
    const m = shuffle(all.filter((w) => w.main), rnd).sort((a, b) => a.used - b.used);
    const f = shuffle(all.filter((w) => !w.main), rnd).sort((a, b) => a.used - b.used);
    // keep some randomness: re-shuffle inside a coarse "used" bucket
    const pool = m.concat(f);
    const res = buildOnce(pool, N, rnd, o);
    if (!best || res.score > best.score) best = res;
    tries++;
    if (tries > 200000) break;
  }
  best.tries = tries;
  return best;
}

/* ------------------------------------------------------------------ */
/*  grid for the game screen                                           */
/* ------------------------------------------------------------------ */

function buildGrid(p) {
  const cells = {};
  p.words.forEach((w, i) => {
    const chars = Array.from(cleanWord(w.ans));
    chars.forEach((ch, k) => {
      const r = w.r + (w.dir === 'D' ? k : 0);
      const x = w.x + (w.dir === 'A' ? k : 0);
      const id = r + ',' + x;
      const c = cells[id] || (cells[id] = { id, r, x, ch, a: -1, d: -1, num: 0 });
      if (w.dir === 'A') c.a = i;
      else c.d = i;
    });
  });
  const starts = {};
  p.words.forEach((w) => {
    starts[w.r + ',' + w.x] = true;
  });
  const order = Object.keys(starts)
    .map((id) => id.split(',').map(Number))
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const numOf = {};
  order.forEach((rc, k) => {
    numOf[rc[0] + ',' + rc[1]] = k + 1;
    if (cells[rc[0] + ',' + rc[1]]) cells[rc[0] + ',' + rc[1]].num = k + 1;
  });
  const words = p.words.map((w, i) => {
    const chars = Array.from(cleanWord(w.ans));
    const ids = chars.map((_, k) =>
      (w.r + (w.dir === 'D' ? k : 0)) + ',' + (w.x + (w.dir === 'A' ? k : 0))
    );
    return {
      i,
      dir: w.dir,
      clue: w.clue,
      ans: cleanWord(w.ans),
      len: chars.length,
      n: numOf[w.r + ',' + w.x],
      ids,
    };
  });
  return { cells, words, rows: p.rows, cols: p.cols };
}

/* ------------------------------------------------------------------ */
/*  verification (used by tests)                                       */
/* ------------------------------------------------------------------ */

function verifyPuzzle(p) {
  const errors = [];
  const g = {};
  p.words.forEach((w, i) => {
    const chars = Array.from(cleanWord(w.ans));
    if (!w.clue) errors.push('no clue for ' + w.ans);
    chars.forEach((ch, k) => {
      const r = w.r + (w.dir === 'D' ? k : 0);
      const x = w.x + (w.dir === 'A' ? k : 0);
      if (r < 0 || x < 0 || r >= p.rows || x >= p.cols) errors.push('out of bounds ' + w.ans);
      const id = r + ',' + x;
      if (g[id] && g[id].key !== keyOf(ch)) errors.push('letter clash at ' + id + ' ' + w.ans);
      g[id] = g[id] || { key: keyOf(ch), n: 0 };
      g[id].n++;
    });
  });
  // every maximal run of 2+ letters must be exactly one listed word
  const have = (r, x) => !!g[r + ',' + x];
  const runs = [];
  for (let r = 0; r < p.rows; r++) {
    let x = 0;
    while (x < p.cols) {
      if (have(r, x)) {
        let y = x;
        while (y + 1 < p.cols && have(r, y + 1)) y++;
        if (y > x) runs.push('A,' + r + ',' + x + ',' + (y - x + 1));
        x = y + 1;
      } else x++;
    }
  }
  for (let x = 0; x < p.cols; x++) {
    let r = 0;
    while (r < p.rows) {
      if (have(r, x)) {
        let s = r;
        while (s + 1 < p.rows && have(s + 1, x)) s++;
        if (s > r) runs.push('D,' + r + ',' + x + ',' + (s - r + 1));
        r = s + 1;
      } else r++;
    }
  }
  const listed = p.words.map(
    (w) => w.dir + ',' + w.r + ',' + w.x + ',' + Array.from(cleanWord(w.ans)).length
  );
  runs.forEach((r) => {
    if (listed.indexOf(r) < 0) errors.push('unlisted run ' + r);
  });
  listed.forEach((r) => {
    if (runs.indexOf(r) < 0) errors.push('listed word is not a maximal run ' + r);
  });
  const seen = {};
  p.words.forEach((w) => {
    const k = Array.from(cleanWord(w.ans)).map(keyOf).join('');
    if (seen[k]) errors.push('duplicate word ' + w.ans);
    seen[k] = true;
    if (Array.from(w.clue).length && w.clue.replace(/[ً-ٟ]/g, '').split(' ').some(
      (t) => Array.from(t).map(keyOf).join('') === k
    )) errors.push('clue contains answer ' + w.ans);
  });
  return errors;
}

module.exports = {
  keyOf,
  cleanWord,
  normTyped,
  makeRng,
  generatePuzzle,
  buildGrid,
  verifyPuzzle,
};
