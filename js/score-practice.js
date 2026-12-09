// =============================================================
//  点数計算練習：ランダムな和了手と状況を出し、点数を4択で答える
// =============================================================
(function () {
  'use strict';
  const S = ScoreEngine, U = ScoreUI;
  const STATS_KEY = 'haikouritsu-score-practice';
  const OPT_KEY = 'haikouritsu-score-practice-opts';
  const rnd = n => Math.floor(Math.random() * n);
  const chance = p => Math.random() < p;

  // ── 成績・設定 ──
  let stats = { ok: 0, total: 0, streak: 0, best: 0 };
  try { stats = Object.assign(stats, JSON.parse(localStorage.getItem(STATS_KEY) || '{}')); } catch (e) {}
  const saveStats = () => { try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch (e) {} };
  const optIds = ['o-meld', 'o-dealer', 'o-kiriage'];
  try {
    const o = JSON.parse(localStorage.getItem(OPT_KEY) || 'null');
    if (o) optIds.forEach(id => { if (id in o) document.getElementById(id).checked = o[id]; });
  } catch (e) {}
  optIds.forEach(id => document.getElementById(id).addEventListener('change', () => {
    const o = {}; optIds.forEach(k => { o[k] = document.getElementById(k).checked; });
    try { localStorage.setItem(OPT_KEY, JSON.stringify(o)); } catch (e) {}
    next();
  }));
  const opt = id => document.getElementById(id).checked;

  // ── 問題の生成 ──
  function buildHand() {
    const counts = new Array(34).fill(0);
    const take = (t, n) => { if (counts[t] + n > 4) return false; counts[t] += n; return true; };
    const meldN = opt('o-meld') ? [0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 3][rnd(11)] : 0;
    const groups = [];
    // 字牌・么九牌を少し多めに混ぜて、役のある手を作りやすくする
    for (let g = 0; g < 4; g++) {
      let ok = false;
      for (let tries = 0; tries < 50 && !ok; tries++) {
        if (chance(0.6)) {
          const s = rnd(3), n = rnd(7), t = s * 9 + n;
          if (counts[t] < 4 && counts[t + 1] < 4 && counts[t + 2] < 4) { take(t, 1); take(t + 1, 1); take(t + 2, 1); groups.push({ kind: 'seq', tile: t }); ok = true; }
        } else {
          const t = chance(0.3) ? 27 + rnd(7) : rnd(27);
          if (take(t, 3)) { groups.push({ kind: 'trip', tile: t }); ok = true; }
        }
      }
      if (!ok) return null;
    }
    let pair;
    for (let tries = 0; tries < 50; tries++) { const t = chance(0.25) ? 27 + rnd(7) : rnd(27); if (take(t, 2)) { pair = t; break; } }
    if (pair === undefined) return null;

    // 鳴く面子を選ぶ
    const melds = [], closed = [];
    const order = groups.map((g, i) => i).sort(() => Math.random() - 0.5);
    const meldSet = new Set(order.slice(0, meldN));
    groups.forEach((g, i) => {
      const tiles = g.kind === 'seq' ? [g.tile, g.tile + 1, g.tile + 2] : [g.tile, g.tile, g.tile];
      if (meldSet.has(i)) {
        if (g.kind === 'seq') melds.push({ type: 'chi', tiles });
        else if (chance(0.15) && counts[g.tile] < 4) { counts[g.tile]++; melds.push({ type: 'minkan', tiles: [...tiles, g.tile] }); }
        else melds.push({ type: 'pon', tiles });
      } else if (g.kind === 'trip' && chance(0.06) && counts[g.tile] < 4) {
        counts[g.tile]++; melds.push({ type: 'ankan', tiles: [...tiles, g.tile] });
      } else closed.push(...tiles);
    });
    closed.push(pair, pair);
    // 赤5（各色1枚）
    for (let s = 0; s < 3; s++) {
      const i = closed.indexOf(s * 9 + 4);
      if (i >= 0 && chance(0.5)) closed[i] = 34 + s;
    }
    const winTile = closed[rnd(closed.length)];
    return { closed, melds, winTile, counts };
  }

  function makeProblem() {
    for (let tries = 0; tries < 500; tries++) {
      const h = buildHand();
      if (!h) continue;
      const menzen = h.melds.every(m => m.type === 'ankan');
      const dealer = opt('o-dealer') && chance(0.3);
      const bakaze = chance(0.75) ? 27 : 28;
      const jikaze = dealer ? 27 : 28 + rnd(3);
      const tsumo = chance(0.45);
      const riichi = menzen && chance(0.6) ? 1 : 0;
      // ドラ表示牌（5枚目にならないもの）
      const used = h.counts.slice();
      const pickInd = () => { for (let k = 0; k < 50; k++) { const t = rnd(34); if (used[t] < 4) { used[t]++; return t; } } return 0; };
      const dora = [pickInd()];
      const ura = riichi ? [pickInd()] : [];
      const input = {
        closed: h.closed, winTile: h.winTile, melds: h.melds, tsumo, riichi,
        ippatsu: riichi && chance(0.12), haitei: false, houtei: false,
        rinshan: false, chankan: false, bakaze, jikaze, dora, ura, honba: 0, kyotaku: 0,
        rules: { kuitan: true, kiriage: opt('o-kiriage'), doubleYakuman: false },
      };
      const r = S.score(input);
      if (!r.ok) continue;
      if (r.yakuman && !chance(0.1)) continue; // 役満はたまにだけ
      if (r.han >= 6 && !r.yakuman && chance(0.5)) continue; // 跳満以上は少なめに
      return { input, r, dealer, tsumo };
    }
    return null;
  }

  // ── 選択肢（近い翻・符の点数から3つ） ──
  function textFor(han, fu, dealer, tsumo, kiriage) {
    let base;
    if (han >= 13) base = 8000; else if (han >= 11) base = 6000; else if (han >= 8) base = 4000; else if (han >= 6) base = 3000;
    else { base = fu * Math.pow(2, han + 2); if (han >= 5 || base > 2000) base = 2000; if (kiriage && base >= 1920) base = 2000; }
    const up = x => Math.ceil(x / 100) * 100;
    if (!tsumo) return `${up(base * (dealer ? 6 : 4))}点`;
    if (dealer) return `${up(base * 2)}点オール`;
    return `${up(base)}・${up(base * 2)}点`;
  }
  function choices(p) {
    const correct = p.r.text;
    const set = new Set([correct]);
    const near = [];
    const han = p.r.yakuman ? 13 : p.r.han, fu = p.r.fu || 30;
    const k = p.input.rules.kiriage;
    for (const dh of [-1, 0, 1, 2, -2]) for (const df of [0, -10, 10, 20, -5, 5]) {
      const h = han + dh, f = fu + df;
      if (h < 1 || f < 20 || (f !== 25 && f % 10)) continue;
      near.push(textFor(h, f, p.dealer, p.tsumo, k));
    }
    near.push(textFor(han, fu, !p.dealer, p.tsumo, k)); // 親子を取り違えた点数
    if (p.r.yakuman) [6, 8, 11].forEach(h => near.push(textFor(h, 30, p.dealer, p.tsumo, k)));
    const pool = [...new Set(near)].filter(t => !set.has(t)).sort(() => Math.random() - 0.5);
    while (set.size < 4 && pool.length) set.add(pool.pop());
    // 足りないときは他の翻・符から補う
    for (let h = 1; h <= 13 && set.size < 4; h++) for (const f of [30, 40, 50, 60, 70]) {
      if (set.size >= 4) break;
      const t = textFor(h, f, p.dealer, p.tsumo, k);
      if (!set.has(t) && chance(0.5)) set.add(t);
    }
    return [...set].sort((a, b) => parseInt(a) - parseInt(b));
  }

  // ── 表示 ──
  let cur = null, answered = false;
  function render() {
    const q = document.getElementById('quiz');
    if (!cur) { q.innerHTML = '<div class="res-error">問題を作れませんでした。もう一度お試しください。</div>'; return; }
    const i = cur.input;
    const wind = t => '東南西北'[t - 27];
    const tags = [
      `<span class="q-tag hot">${cur.dealer ? '親' : '子'}</span>`,
      `<span class="q-tag hot">${cur.tsumo ? 'ツモ' : 'ロン'}</span>`,
      `<span class="q-tag">${wind(i.bakaze)}場・${wind(i.jikaze)}家</span>`,
    ];
    if (i.riichi) tags.push(`<span class="q-tag hot">リーチ</span>`);
    if (i.ippatsu) tags.push(`<span class="q-tag hot">一発</span>`);
    // 手牌：和了牌を1枚抜いて右に置く
    const rest = i.closed.slice(); rest.splice(rest.indexOf(i.winTile), 1);
    rest.sort((a, b) => S.norm(a) - S.norm(b) || a - b);
    let html = `<div class="q-situ">${tags.join('')}</div><div class="q-hand">`;
    html += rest.map(t => U.tileHTML(t)).join('');
    html += i.melds.map(m => `<span class="meld">${m.tiles.map(t => U.tileHTML(t)).join('')}<span class="meld-label">${{ chi: 'チー', pon: 'ポン', minkan: '明槓', ankan: '暗槓' }[m.type]}</span></span>`).join('');
    html += `<span class="q-win">${U.tileHTML(i.winTile)}<small>${cur.tsumo ? 'ツモ' : 'ロン'}</small></span></div>`;
    html += `<div class="q-dora">ドラ表示牌 ${i.dora.map(t => U.tileHTML(t, 'sm')).join('')}`;
    if (i.riichi) html += `　裏ドラ表示牌 ${i.ura.map(t => U.tileHTML(t, 'sm')).join('')}`;
    html += `</div>`;
    html += `<div class="q-question">何点？</div><div class="choices">`;
    cur.choices.forEach(c => {
      let cls = '';
      if (answered) { if (c === cur.r.text) cls = 'correct'; else if (c === cur.picked) cls = 'wrong'; }
      html += `<button class="choice ${cls}" data-c="${c}" ${answered ? 'disabled' : ''}>${c}</button>`;
    });
    html += `</div>`;
    if (answered) {
      const ok = cur.picked === cur.r.text;
      html += `<div class="verdict ${ok ? 'ok' : 'ng'}">${ok ? '⭕ 正解！' : '❌ 不正解'}</div>`;
      html += U.resultHTML(cur.r, cur.dealer, cur.tsumo);
      html += `<button class="btn-next" id="next">次の問題へ →</button>`;
    }
    q.innerHTML = html;
    document.getElementById('stats').innerHTML = `正解率 <b>${stats.total ? Math.round(stats.ok * 100 / stats.total) + '%' : '—'}</b>　正解 <b>${stats.ok}/${stats.total}</b>　連続 <b>${stats.streak}</b>　最高 <b>${stats.best}</b>`;
  }

  function answer(c) {
    if (answered) return;
    answered = true;
    cur.picked = c;
    const ok = c === cur.r.text;
    stats.total++;
    if (ok) { stats.ok++; stats.streak++; stats.best = Math.max(stats.best, stats.streak); } else stats.streak = 0;
    saveStats();
    render();
  }
  function next() {
    window.scrollTo({ top: 0 });
    answered = false;
    cur = makeProblem();
    if (cur) cur.choices = choices(cur);
    render();
  }

  document.getElementById('quiz').addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (b) return answer(b.dataset.c);
    if (e.target.id === 'next') next();
  });
  document.getElementById('reset').addEventListener('click', e => {
    const btn = e.target;
    if (btn.dataset.armed !== '1') { btn.dataset.armed = '1'; btn.textContent = 'もう一度押すとリセット'; setTimeout(() => { btn.dataset.armed = ''; btn.textContent = '成績をリセット'; }, 3000); return; }
    stats = { ok: 0, total: 0, streak: 0, best: 0 }; saveStats(); btn.dataset.armed = ''; btn.textContent = '成績をリセット'; render();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && answered) next(); });

  next();
})();
