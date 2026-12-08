// =============================================================
//  「今日の1問」の共通処理（通常練習・染め手道場）
//  日本時間の日付から決まる乱数で、全員に同じ問題を出す。結果と連続日数はブラウザに保存。
// =============================================================
(function (root) {
  'use strict';

  function todayJST() {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date());
  }
  function prevDay(date) {
    const d = new Date(date + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
  }
  function seededRandom(seedStr) {
    let h = 1779033703 ^ seedStr.length;
    for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    let a = h >>> 0;
    return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // fn の中の Math.random を日付から決まる乱数に置き換えて実行する
  function withSeed(seed, fn) {
    const orig = Math.random;
    Math.random = seededRandom(seed);
    try { return fn(); } finally { Math.random = orig; }
  }

  function load(key) { try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { return {}; } }
  function save(key, date, rec) {
    try { const d = load(key); d[date] = rec; localStorage.setItem(key, JSON.stringify(d)); } catch (e) {}
  }
  // 連続して解いた日数（今日まだなら昨日までの連続日数）
  function streak(key) {
    const d = load(key);
    let day = todayJST(), n = 0;
    if (!d[day]) day = prevDay(day);
    while (d[day]) { n++; day = prevDay(day); }
    return n;
  }

  root.Daily = { todayJST, seededRandom, withSeed, load, save, streak };
})(window);
