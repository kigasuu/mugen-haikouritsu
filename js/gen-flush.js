// =============================================================
//  染め手道場の問題生成（清一色・混一色）
//  1色の中に形パターンを2〜3個重ねて作る。混一色は字牌（対子・刻子）を加える。
//  有効牌は「その色＋字牌」に限定して数える（染め手を崩さない前提）。
// =============================================================
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const E = isNode ? require('./engine.js') : root.MahjongEngine;
  const SP = (isNode ? require('./gen-normal.js') : root.NormalGenerator).SP;

  const QUAD_RATE = 0.2;
  const rnd = n => Math.floor(Math.random() * n);
  function weightedPick(arr) {
    const total = arr.reduce((s, x) => s + x.w, 0);
    let r = Math.random() * total;
    for (const x of arr) { r -= x.w; if (r <= 0) return x; }
    return arr[arr.length - 1];
  }

  // 数牌の枚数ごとの分け方
  const SPLITS = {
    14: [[5, 9], [6, 8], [7, 7], [4, 5, 5], [3, 5, 6], [4, 4, 6]],
    12: [[3, 9], [4, 8], [5, 7], [6, 6], [3, 4, 5]],
    11: [[3, 8], [4, 7], [5, 6], [3, 3, 5]],
    9:  [[9], [4, 5], [3, 6], [3, 3, 3]],
  };

  function honorTiles(mode) {
    const pick = () => 27 + rnd(7);
    if (mode === 'toitsu') { const h = pick(); return [h, h]; }
    if (mode === 'koutsu') { const h = pick(); return [h, h, h]; }
    if (mode === 'both') {
      const h1 = pick(); let h2 = pick(); while (h2 === h1) h2 = pick();
      return Math.random() < 0.5 ? [h1, h1, h2, h2, h2] : [h1, h1, h1, h2, h2];
    }
    return [];
  }

  function buildCandidate(suit, mode) {
    const honors = honorTiles(mode);
    const n = 14 - honors.length;
    const split = SPLITS[n][rnd(SPLITS[n].length)];
    const tiles = [];
    for (const size of split) {
      const pat = weightedPick(SP[size]);
      const base = rnd(9 - Math.max(...pat.p));
      pat.p.forEach(o => tiles.push(suit * 9 + base + o));
    }
    return tiles.concat(honors).sort((a, b) => a - b);
  }

  function drawsFor(suit, mode) {
    const d = [];
    for (let i = 0; i < 9; i++) d.push(suit * 9 + i);
    if (mode !== 'none') for (let i = 27; i < 34; i++) d.push(i);
    return d;
  }

  // suit: 0=萬子 1=筒子 2=索子（省略時はランダム）
  function generate(target, mode, suit) {
    if (suit !== 0 && suit !== 1 && suit !== 2) suit = rnd(3);
    const draws = drawsFor(suit, mode);
    for (let i = 0; i < 20000; i++) {
      const hand = buildCandidate(suit, mode);
      const c = E.countsOf(hand);
      if (c.some(v => v > 4)) continue;
      if (c.some(v => v === 4) && Math.random() >= QUAD_RATE) continue;
      if (E.shanten(c) === -1) continue; // すでに和了形の手は出さない
      if (E.bestDiscardShanten(c) !== target) continue;
      const an = E.analyze(hand, { draws });
      // 通常練習と同じ基準：選択肢が少なすぎる・答えが明らかな問題は出さない
      const good = an.results.filter(r => r.isGood);
      if (good.length < (target === 0 ? 2 : 3)) continue;
      const vals = good.map(r => r.total).sort((a, b) => b - a);
      if (vals[0] === vals[vals.length - 1]) continue;      // どれを切っても同じ
      if (vals[1] < vals[0] * 0.4) continue;                // 2番手が大差で劣る
      const best = an.results.filter(r => r.isOptimal);
      if (best.every(r => E.isIsolated(c, r.tile))) continue; // 浮き牌を切るだけの問題
      return { hand, suitIdx: suit, analysis: E.analyze(hand, { draws, withShape: true }) };
    }
    return null;
  }

  const api = { generate, drawsFor };
  if (isNode) module.exports = api;
  else root.FlushGenerator = api;
})(typeof window !== 'undefined' ? window : globalThis);
