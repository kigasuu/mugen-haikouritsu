// =============================================================
//  牌効率道場 計算エンジン（共通）
//  牌ID: 0-8 萬子1-9 / 9-17 筒子1-9 / 18-26 索子1-9 / 27-33 東南西北白発中
//  向聴数は「標準形」（一般形・七対子・国士無双の最小値）で計算する。
//  受け入れ枚数は「4 − 自分の14枚の中にある枚数」で数える（天鳳の牌理と同じ数え方）。
// =============================================================
(function (root) {
  'use strict';

  // ---------- 一般形（4面子1雀頭） ----------
  // 色ごと・字牌ごとに (面子数, 搭子数, 雀頭有無) の候補を求め、劣る候補を捨ててキャッシュする。
  const groupCache = new Map();

  function paretoInsert(list, m, t, p) {
    const key = m + t;
    for (const o of list) {
      if (o[2] === p && o[0] >= m && o[0] + o[1] >= key) return; // 既存の候補の方が良い
    }
    for (let i = list.length - 1; i >= 0; i--) {
      const o = list[i];
      if (o[2] === p && m >= o[0] && key >= o[0] + o[1]) list.splice(i, 1);
    }
    list.push([m, t, p]);
  }

  function groupOptions(arr, isHonor) {
    const key = (isHonor ? 'z' : 's') + arr.join('');
    const hit = groupCache.get(key);
    if (hit) return hit;
    const a = arr.slice();
    const n = a.length;
    const out = [];
    (function dfs(i, m, t, p) {
      while (i < n && a[i] === 0) i++;
      if (i >= n) { paretoInsert(out, m, t > 4 ? 4 : t, p); return; }
      if (a[i] >= 3) { a[i] -= 3; dfs(i, m + 1, t, p); a[i] += 3; }
      if (!isHonor && i <= n - 3 && a[i + 1] && a[i + 2]) {
        a[i]--; a[i + 1]--; a[i + 2]--; dfs(i, m + 1, t, p); a[i]++; a[i + 1]++; a[i + 2]++;
      }
      if (a[i] >= 2) {
        a[i] -= 2;
        if (!p) dfs(i, m, t, 1);
        dfs(i, m, t + 1, p);
        a[i] += 2;
      }
      if (!isHonor && i <= n - 2 && a[i + 1]) { a[i]--; a[i + 1]--; dfs(i, m, t + 1, p); a[i]++; a[i + 1]++; }
      if (!isHonor && i <= n - 3 && a[i + 2]) { a[i]--; a[i + 2]--; dfs(i, m, t + 1, p); a[i]++; a[i + 2]++; }
      a[i]--; dfs(i + 1, m, t, p); a[i]++;
    })(0, 0, 0, 0);
    groupCache.set(key, out);
    return out;
  }

  function combine(A, B) {
    const out = [];
    for (const x of A) for (const y of B) {
      const p = x[2] + y[2];
      if (p > 1) continue;
      const t = x[1] + y[1];
      paretoInsert(out, x[0] + y[0], t > 4 ? 4 : t, p);
    }
    return out;
  }

  function normalShanten(c) {
    let opts = groupOptions(c.slice(0, 9), false);
    opts = combine(opts, groupOptions(c.slice(9, 18), false));
    opts = combine(opts, groupOptions(c.slice(18, 27), false));
    if (c[27] || c[28] || c[29] || c[30] || c[31] || c[32] || c[33]) {
      opts = combine(opts, groupOptions(c.slice(27, 34), true));
    }
    let best = 8;
    for (const [m, t0, p] of opts) {
      const t = m + t0 > 4 ? 4 - m : t0;
      const s = 8 - 2 * m - t - p;
      if (s < best) best = s;
    }
    return best;
  }

  // ---------- 七対子・国士無双 ----------
  function chiitoiShanten(c) {
    let pairs = 0, kinds = 0;
    for (let i = 0; i < 34; i++) { if (c[i] >= 1) kinds++; if (c[i] >= 2) pairs++; }
    return 6 - pairs + Math.max(0, 7 - kinds);
  }
  const YAOCHU = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
  function kokushiShanten(c) {
    let kinds = 0, pair = 0;
    for (const i of YAOCHU) { if (c[i] >= 1) kinds++; if (c[i] >= 2) pair = 1; }
    return 13 - kinds - pair;
  }

  function shanten(c) {
    const n = normalShanten(c);
    const s = chiitoiShanten(c);
    let best = n < s ? n : s;
    if (best > 0) { const k = kokushiShanten(c); if (k < best) best = k; }
    return best;
  }

  // ---------- 便利関数 ----------
  const ALL_TILES = Array.from({ length: 34 }, (_, i) => i);
  function countsOf(tiles) { const c = new Array(34).fill(0); for (const t of tiles) c[t]++; return c; }
  function shantenOfTiles(tiles) { return shanten(countsOf(tiles)); }

  // 14枚から1枚切った後の最小向聴数
  function bestDiscardShanten(c14) {
    let best = 9;
    for (let d = 0; d < 34; d++) {
      if (!c14[d]) continue;
      c14[d]--; const s = shanten(c14); c14[d]++;
      if (s < best) best = s;
    }
    return best;
  }

  // 13枚（c13）の聴牌待ち。visible: 見えている枚数（手牌14枚＋自分の捨て牌）
  function waitsOf(c13, draws, visible) {
    const list = []; let total = 0;
    for (const w of draws) {
      if (c13[w] >= 4) continue;
      c13[w]++;
      const ok = shanten(c13) === -1;
      c13[w]--;
      if (ok) { const rest = Math.max(0, 4 - visible[w]); list.push(w); total += rest; }
    }
    return { kinds: list.length, tiles: list, total };
  }

  // 良形：待ちが2種以上で、残り枚数が5枚以上（両面・多面待ちなど。シャンポン・単騎・嵌張・辺張は除く）
  function isGoodWait(w) { return w.kinds >= 2 && w.total >= 5; }

  // 1向聴の13枚 c13 に対し、有効牌 t を引いたあと最善の聴牌を取った場合の待ち
  function bestTenpaiAfterDraw(c13, t, draws, seen) {
    c13[t]++;
    let best = null;
    for (let e = 0; e < 34; e++) {
      if (!c13[e]) continue;
      c13[e]--;
      if (shanten(c13) === 0) {
        // 見えている枚数 = 元の14枚 + 引いた牌（2回目に切った牌はこの中に含まれる）
        const vis = seen.slice(); vis[t]++;
        const w = waitsOf(c13, draws, vis);
        if (!best || w.total > best.total || (w.total === best.total && isGoodWait(w) && !isGoodWait(best))) best = w;
      }
      c13[e]++;
    }
    c13[t]--;
    return best;
  }

  // ---------- 14枚の全打牌解析 ----------
  // opts.draws: 有効牌として数える牌ID（染め手では対象の色＋字牌に限定）
  // opts.withShape: 1向聴の打牌について良形の枚数も計算する
  function analyze(tiles14, opts) {
    opts = opts || {};
    const draws = opts.draws || ALL_TILES;
    const c14 = countsOf(tiles14);
    const results = [];
    for (let d = 0; d < 34; d++) {
      if (!c14[d]) continue;
      c14[d]--;
      const s = shanten(c14);
      const accepted = []; let total = 0;
      for (const t of draws) {
        if (c14[t] >= 4) continue;
        c14[t]++;
        const s2 = shanten(c14);
        c14[t]--;
        if (s2 < s) {
          const rest = 4 - (c14[t] + (t === d ? 1 : 0));
          if (rest > 0) { accepted.push({ tile: t, count: rest }); total += rest; }
        }
      }
      results.push({ tile: d, shanten: s, accepted, total, goodCount: null, waitKinds: null });
      c14[d]++;
    }
    const minShan = Math.min(...results.map(r => r.shanten));

    if (opts.withShape) {
      for (const r of results) {
        if (r.shanten !== minShan) continue;
        c14[r.tile]--;
        if (r.shanten === 1) {
          let good = 0;
          const seen = c14.slice(); seen[r.tile]++;
          for (const a of r.accepted) {
            const w = bestTenpaiAfterDraw(c14, a.tile, draws, seen);
            a.good = !!(w && isGoodWait(w));
            if (a.good) good += a.count;
          }
          r.goodCount = good;
        } else if (r.shanten === 0) {
          r.waitKinds = r.accepted.length;
        }
        c14[r.tile]++;
      }
    }

    // 七対子の形が受け入れ・向聴数に関わっているか（解説表示用）
    let chiitoi = false;
    if (chiitoiShanten(c14) <= minShan + 1) {
      for (const r of results) {
        c14[r.tile]--;
        const ns = normalShanten(c14);
        if (ns !== r.shanten) chiitoi = true;
        else {
          for (const a of r.accepted) {
            c14[a.tile]++;
            if (normalShanten(c14) >= ns) chiitoi = true;
            c14[a.tile]--;
            if (chiitoi) break;
          }
        }
        c14[r.tile]++;
        if (chiitoi) break;
      }
    }

    // 順位：向聴数 → 受け入れ枚数 → 良形枚数
    const good = results.filter(r => r.shanten === minShan);
    const maxTotal = Math.max(...good.map(r => r.total));
    const top = good.filter(r => r.total === maxTotal);
    const maxGood = opts.withShape && minShan === 1 ? Math.max(...top.map(r => r.goodCount || 0)) : null;
    for (const r of results) {
      r.isGood = r.shanten === minShan;
      r.isMaxUkeire = r.isGood && r.total === maxTotal;
      r.isOptimal = r.isMaxUkeire && (maxGood === null || (r.goodCount || 0) === maxGood);
    }
    return { results, minShan, maxTotal, maxGood, chiitoi };
  }

  // 孤立牌か（同じ色で前後2以内に牌がない1枚、または1枚だけの字牌）
  function isIsolated(c14, t) {
    if (c14[t] !== 1) return false;
    if (t >= 27) return true;
    const base = Math.floor(t / 9) * 9, r = t % 9;
    for (let k = -2; k <= 2; k++) {
      if (!k) continue;
      const rr = r + k;
      if (rr >= 0 && rr < 9 && c14[base + rr]) return false;
    }
    return true;
  }

  const api = {
    shanten, normalShanten, chiitoiShanten, kokushiShanten,
    countsOf, shantenOfTiles, bestDiscardShanten, analyze, isIsolated, waitsOf, isGoodWait,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MahjongEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
