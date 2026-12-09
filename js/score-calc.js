// =============================================================
//  点数計算機の画面処理
// =============================================================
(function () {
  'use strict';
  const S = ScoreEngine, U = ScoreUI;
  const RULE_KEY = 'haikouritsu-score-rules';

  const st = {
    closed: [],        // 門前の手牌（入力順）
    winIdx: -1,        // closed の中の和了牌の位置
    melds: [],         // { type, tiles }
    dora: [], ura: [],
    target: 'hand',    // 入力先：hand / dora / ura
    meldMode: '',      // '', chi, pon, minkan, ankan
    tsumo: false, dealer: false, bakaze: 27, jikaze: 28,
    flags: {},         // riichi, driichi, ippatsu, haitei, rinshan, chankan, tenhou
    honba: 0, kyotaku: 0,
    history: [],       // 「1つ戻す」用
  };

  // ── 枚数チェック ──
  const norm = S.norm;
  function allTiles() { return st.closed.concat(...st.melds.map(m => m.tiles), st.dora, st.ura); }
  function countOf(t) { const n = norm(t); return allTiles().filter(x => norm(x) === n).length; }
  function redUsed(t) { return allTiles().includes(t); }
  function canUse(t, n = 1) {
    if (t >= 34 && redUsed(t)) return false;
    return countOf(t) + n <= 4;
  }
  function handSize() { return st.closed.length + st.melds.length * 3; }

  function snapshot() {
    st.history.push(JSON.stringify({ closed: st.closed, winIdx: st.winIdx, melds: st.melds, dora: st.dora, ura: st.ura }));
    if (st.history.length > 100) st.history.shift();
  }

  // ── パレットのタップ ──
  function tapPalette(t) {
    if (st.target === 'dora' || st.target === 'ura') {
      const list = st[st.target];
      if (list.length >= 5 || !canUse(t)) return flash('これ以上入れられません');
      snapshot(); list.push(t); return update();
    }
    if (st.meldMode) return addMeld(t);
    if (handSize() >= 14) return flash('手牌は14枚です（鳴きは3枚として数えます）');
    if (!canUse(t)) return flash('同じ牌は4枚までです');
    snapshot();
    st.closed.push(t);
    st.winIdx = st.closed.length - 1; // 最後に入れた牌を和了牌に
    update();
  }

  function addMeld(t) {
    const type = st.meldMode;
    if (handSize() + 3 > 14 || st.melds.length >= 4) return flash('これ以上鳴けません');
    let tiles;
    const n = norm(t);
    if (type === 'chi') {
      if (n >= 27) return flash('字牌はチーできません');
      const s = Math.min(n, Math.floor(n / 9) * 9 + 6); // タップした牌を一番小さい牌に（8・9なら789）
      tiles = [s, s + 1, s + 2].map(x => (x === n ? t : x));
    } else {
      const k = type === 'pon' ? 3 : 4;
      tiles = new Array(k).fill(n);
      if (t >= 34) tiles[0] = t;
    }
    // 枚数チェック
    const add = {};
    tiles.forEach(x => { add[norm(x)] = (add[norm(x)] || 0) + 1; });
    for (const k in add) if (countOf(+k) + add[k] > 4) return flash('枚数が足りません（同じ牌は4枚まで）');
    if (tiles.some(x => x >= 34 && redUsed(x))) return flash('赤5は1枚までです');
    snapshot();
    st.melds.push({ type, tiles });
    setMeldMode('');
    update();
  }

  // 手牌の牌をタップ：和了牌に指定／和了牌なら削除
  function tapHand(i) {
    snapshot();
    if (i === st.winIdx) {
      st.closed.splice(i, 1);
      st.winIdx = st.closed.length - 1;
    } else {
      st.winIdx = i;
    }
    update();
  }
  function tapMeld(i) { snapshot(); st.melds.splice(i, 1); update(); }
  function tapDora(kind, i) { snapshot(); st[kind].splice(i, 1); update(); }

  window.undo = function () {
    const s = st.history.pop();
    if (!s) return;
    Object.assign(st, JSON.parse(s));
    update();
  };
  window.clearAll = function () {
    snapshot();
    st.closed = []; st.winIdx = -1; st.melds = []; st.dora = []; st.ura = [];
    update();
  };
  window.applyText = function () {
    const tiles = U.parseTiles(document.getElementById('text-hand').value);
    if (!tiles || !tiles.length) return flash('書き方を確認してください（例：123m456p789s11z55m）');
    snapshot();
    st.closed = tiles.slice(0, 14 - st.melds.length * 3);
    st.winIdx = st.closed.length - 1;
    update();
  };
  window.step = function (k, d) { st[k] = Math.max(0, Math.min(20, st[k] + d)); update(); };

  // ── セグメント・チップ ──
  function bindSeg(id, fn) {
    document.getElementById(id).addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      fn(b.dataset.v); update();
    });
  }
  function setSeg(id, v) {
    document.querySelectorAll(`#${id} button`).forEach(b => b.classList.toggle('on', b.dataset.v === String(v)));
  }
  function setMeldMode(v) { st.meldMode = v; if (v) st.target = 'hand'; }

  bindSeg('target-seg', v => { st.target = v; if (v !== 'hand') st.meldMode = ''; });
  bindSeg('meld-seg', v => setMeldMode(v));
  bindSeg('win-seg', v => { st.tsumo = v === 'tsumo'; });
  bindSeg('dealer-seg', v => { st.dealer = v === 'dealer'; if (st.dealer) st.jikaze = 27; else if (st.jikaze === 27) st.jikaze = 28; });
  bindSeg('bakaze-seg', v => { st.bakaze = +v; });
  bindSeg('jikaze-seg', v => { st.jikaze = +v; st.dealer = st.jikaze === 27; });
  document.getElementById('chips').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const k = b.dataset.k;
    st.flags[k] = !st.flags[k];
    if (k === 'riichi' && st.flags.riichi) st.flags.driichi = false;
    if (k === 'driichi' && st.flags.driichi) st.flags.riichi = false;
    update();
  });
  ['r-kuitan', 'r-kiriage', 'r-double'].forEach(id => document.getElementById(id).addEventListener('change', () => { saveRules(); update(); }));
  function rules() {
    return {
      kuitan: document.getElementById('r-kuitan').checked,
      kiriage: document.getElementById('r-kiriage').checked,
      doubleYakuman: document.getElementById('r-double').checked,
    };
  }
  function saveRules() { try { localStorage.setItem(RULE_KEY, JSON.stringify(rules())); } catch (e) {} }
  function loadRules() {
    try {
      const r = JSON.parse(localStorage.getItem(RULE_KEY) || 'null');
      if (!r) return;
      document.getElementById('r-kuitan').checked = !!r.kuitan;
      document.getElementById('r-kiriage').checked = !!r.kiriage;
      document.getElementById('r-double').checked = !!r.doubleYakuman;
    } catch (e) {}
  }

  // ── パレット ──
  function buildPalette() {
    const rows = [];
    for (let s = 0; s < 3; s++) {
      const ids = [...Array(9)].map((_, i) => s * 9 + i);
      ids.push(34 + s); // 赤5
      rows.push(ids);
    }
    rows.push([27, 28, 29, 30, 31, 32, 33]);
    const pal = document.getElementById('palette');
    pal.innerHTML = rows.map(r => `<div class="pal-row">${r.map(t => U.tileHTML(t, '', `data-t="${t}"`)).join('')}</div>`).join('');
    pal.addEventListener('click', e => { const el = e.target.closest('[data-t]'); if (el) tapPalette(+el.dataset.t); });
  }

  // ── 表示 ──
  let flashTimer = null;
  function flash(msg) {
    const h = document.getElementById('mode-hint');
    h.textContent = msg; h.style.color = '#fca5a5';
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { h.style.color = ''; update(); }, 1600);
  }

  function input() {
    return {
      closed: st.closed, winTile: st.closed[st.winIdx], melds: st.melds,
      tsumo: st.tsumo, riichi: st.flags.driichi ? 2 : st.flags.riichi ? 1 : 0,
      ippatsu: st.flags.ippatsu, haitei: st.flags.haitei && st.tsumo, houtei: st.flags.haitei && !st.tsumo,
      rinshan: st.flags.rinshan, chankan: st.flags.chankan,
      tenhou: st.flags.tenhou && st.dealer, chiihou: st.flags.tenhou && !st.dealer,
      bakaze: st.bakaze, jikaze: st.jikaze, dora: st.dora, ura: st.ura,
      honba: st.honba, kyotaku: st.kyotaku, rules: rules(),
    };
  }

  function update() {
    // 手牌（入力順のまま、和了牌以外を並べ替えて表示）
    const order = st.closed.map((t, i) => i).filter(i => i !== st.winIdx)
      .sort((a, b) => norm(st.closed[a]) - norm(st.closed[b]) || st.closed[a] - st.closed[b]);
    if (st.winIdx >= 0) order.push(st.winIdx);
    let hv = order.map(i => {
      const isWin = i === st.winIdx;
      return `<span style="position:relative;display:inline-flex;${isWin ? 'margin-left:8px' : ''}" data-h="${i}">${U.tileHTML(st.closed[i], isWin ? 'win' : '')}${isWin ? '<span class="win-label">和了</span>' : ''}</span>`;
    }).join('');
    hv += st.melds.map((m, i) => `<span class="meld" data-m="${i}">${m.tiles.map(t => U.tileHTML(t)).join('')}<span class="meld-label">${{ chi: 'チー', pon: 'ポン', minkan: '明槓', ankan: '暗槓' }[m.type]}</span></span>`).join('');
    document.getElementById('hand-view').innerHTML = hv || '<span class="hand-empty">まだ牌がありません</span>';
    const n = handSize();
    const cnt = document.getElementById('tile-count');
    cnt.textContent = `${n} / 14枚`;
    cnt.classList.toggle('full', n === 14);

    const dv = (kind) => st[kind].length ? st[kind].map((t, i) => `<span data-${kind}="${i}">${U.tileHTML(t, 'sm')}</span>`).join('') : '<span class="dora-empty">なし</span>';
    document.getElementById('dora-view').innerHTML = dv('dora');
    document.getElementById('ura-view').innerHTML = dv('ura');
    document.getElementById('ura-row').style.display = (st.flags.riichi || st.flags.driichi) ? '' : 'none';

    // パレットの使えない牌を薄く
    document.querySelectorAll('#palette [data-t]').forEach(el => el.classList.toggle('dim', !canUse(+el.dataset.t)));

    // セグメント
    setSeg('target-seg', st.target);
    setSeg('meld-seg', st.meldMode);
    setSeg('win-seg', st.tsumo ? 'tsumo' : 'ron');
    setSeg('dealer-seg', st.dealer ? 'dealer' : 'child');
    setSeg('bakaze-seg', st.bakaze);
    setSeg('jikaze-seg', st.jikaze);

    // チップ（状況に合わないものは押せない）
    const riichi = st.flags.riichi || st.flags.driichi;
    const menzen = st.melds.every(m => m.type === 'ankan');
    const hasKan = st.melds.some(m => m.type === 'minkan' || m.type === 'ankan');
    const rule = { riichi: menzen, driichi: menzen, ippatsu: riichi, haitei: true, rinshan: st.tsumo && hasKan, chankan: !st.tsumo, tenhou: st.tsumo && menzen };
    document.querySelectorAll('#chips button').forEach(b => {
      const k = b.dataset.k;
      b.disabled = !rule[k];
      if (b.disabled) st.flags[k] = false;
      b.classList.toggle('on', !!st.flags[k]);
    });
    document.getElementById('chip-haitei').textContent = st.tsumo ? '海底摸月' : '河底撈魚';
    document.getElementById('chip-tenhou').textContent = st.dealer ? '天和' : '地和';
    document.getElementById('honba').textContent = st.honba;
    document.getElementById('kyotaku').textContent = st.kyotaku;

    // 案内
    const hint = document.getElementById('mode-hint');
    if (hint.style.color === '') {
      hint.textContent = st.target === 'dora' ? 'ドラ表示牌をタップ（ドラは自動で判定。表示牌をタップで削除）'
        : st.target === 'ura' ? '裏ドラ表示牌をタップ（リーチ時のみ数えます）'
        : st.meldMode === 'chi' ? 'チー：順子の一番小さい牌をタップ（例：3をタップ→345）'
        : st.meldMode ? `${{ pon: 'ポン', minkan: '明槓', ankan: '暗槓' }[st.meldMode]}：その牌をタップ`
        : '鳴いた牌は「鳴き」を選んでからタップ。鳴いた面子はタップで削除。';
    }

    // 計算
    const r = n === 14 ? S.score(input()) : (n ? { ok: false, error: `あと${14 - n}枚入力してください` } : null);
    document.getElementById('result').innerHTML = U.resultHTML(r, st.dealer, st.tsumo);
    document.getElementById('sticky').innerHTML = r && r.ok ? U.shortText(r, st.dealer, st.tsumo) + '　<span style="font-size:13px">▼詳細</span>' : (r ? r.error : '牌をタップして手牌を入力');
  }

  document.getElementById('hand-view').addEventListener('click', e => {
    const h = e.target.closest('[data-h]'); if (h) return tapHand(+h.dataset.h);
    const m = e.target.closest('[data-m]'); if (m) return tapMeld(+m.dataset.m);
  });
  document.getElementById('dora-view').addEventListener('click', e => { const d = e.target.closest('[data-dora]'); if (d) tapDora('dora', +d.dataset.dora); });
  document.getElementById('ura-view').addEventListener('click', e => { const d = e.target.closest('[data-ura]'); if (d) tapDora('ura', +d.dataset.ura); });
  document.getElementById('sticky').addEventListener('click', () => document.getElementById('result').scrollIntoView({ behavior: 'smooth' }));
  document.getElementById('text-hand').addEventListener('keydown', e => { if (e.key === 'Enter') window.applyText(); });

  loadRules();
  buildPalette();
  update();
})();
