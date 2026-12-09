// =============================================================
//  点数計算エンジン
//  牌ID: 0-8 萬子 / 9-17 筒子 / 18-26 索子 / 27-33 東南西北白発中
//        34,35,36 = 赤五萬・赤五筒・赤五索（計算時は 4,13,22 として扱い、赤ドラとして数える）
//
//  入力 input:
//    closed:   門前部分の牌（和了牌を含む）
//    winTile:  和了牌
//    melds:    [{ type: 'chi'|'pon'|'minkan'|'ankan', tiles: [...] }]
//    tsumo, riichi(0/1/2=ダブル), ippatsu, haitei, houtei, rinshan, chankan, tenhou, chiihou
//    bakaze, jikaze: 27-30（東南西北）
//    dora, ura: ドラ表示牌・裏ドラ表示牌の配列
//    honba, kyotaku
//    rules: { kuitan, kiriage, doubleYakuman }
// =============================================================
(function (root) {
  'use strict';

  const RED = { 34: 4, 35: 13, 36: 22 };
  const norm = t => (t in RED ? RED[t] : t);
  const isHonor = t => t >= 27;
  const isTerminal = t => t < 27 && (t % 9 === 0 || t % 9 === 8);
  const isYaochu = t => isHonor(t) || isTerminal(t);
  const suitOf = t => (t < 27 ? Math.floor(t / 9) : 3);
  const DRAGONS = [31, 32, 33];
  const WINDS = [27, 28, 29, 30];

  // ドラ表示牌 → ドラ
  function doraFrom(ind) {
    const t = norm(ind);
    if (t < 27) return Math.floor(t / 9) * 9 + ((t % 9) + 1) % 9;
    if (t <= 30) return 27 + ((t - 27) + 1) % 4;
    return 31 + ((t - 31) + 1) % 3;
  }

  // 面子と雀頭への分解（すべての分け方）
  function decompositions(counts, setsNeeded) {
    const out = [];
    const c = counts.slice();
    function sets(start, acc) {
      let i = start;
      while (i < 34 && c[i] === 0) i++;
      if (i >= 34) { if (acc.length === setsNeeded) out.push(acc.slice()); return; }
      if (acc.length >= setsNeeded) return;
      if (c[i] >= 3) { c[i] -= 3; acc.push({ kind: 'trip', tile: i }); sets(i, acc); acc.pop(); c[i] += 3; }
      if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) {
        c[i]--; c[i + 1]--; c[i + 2]--; acc.push({ kind: 'seq', tile: i }); sets(i, acc); acc.pop(); c[i]++; c[i + 1]++; c[i + 2]++;
      }
    }
    for (let p = 0; p < 34; p++) {
      if (c[p] < 2) continue;
      c[p] -= 2;
      const before = out.length;
      sets(0, []);
      for (let k = before; k < out.length; k++) out[k] = { pair: p, sets: out[k] };
      c[p] += 2;
    }
    return out;
  }

  // 待ちの形
  function waitKind(group, win) {
    if (group.kind === 'pair') return 'tanki';
    if (group.kind === 'trip') return 'shanpon';
    const pos = win - group.tile; // 0,1,2
    if (pos === 1) return 'kanchan';
    if (pos === 2 && group.tile % 9 === 0) return 'penchan';
    if (pos === 0 && group.tile % 9 === 6) return 'penchan';
    return 'ryanmen';
  }

  function payments(basePoints, isDealer, tsumo, honba, kyotaku) {
    const up = x => Math.ceil(x / 100) * 100;
    if (!tsumo) {
      const pay = up(basePoints * (isDealer ? 6 : 4)) + honba * 300;
      return { ron: pay, total: pay + kyotaku * 1000, text: `${pay}点` };
    }
    if (isDealer) {
      const each = up(basePoints * 2) + honba * 100;
      return { all: each, total: each * 3 + kyotaku * 1000, text: `${each}点オール` };
    }
    const child = up(basePoints) + honba * 100;
    const dealer = up(basePoints * 2) + honba * 100;
    return { child, dealer, total: child * 2 + dealer + kyotaku * 1000, text: `${child}・${dealer}点` };
  }

  function limitName(han, fu, yakuman, base) {
    if (yakuman) return yakuman >= 2 ? `${['', '', 'ダブル', 'トリプル', '四倍', '五倍', '六倍'][yakuman] || yakuman + '倍'}役満` : '役満';
    if (han >= 13) return '数え役満';
    if (han >= 11) return '三倍満';
    if (han >= 8) return '倍満';
    if (han >= 6) return '跳満';
    if (base >= 2000) return '満貫';
    return '';
  }

  function score(input) {
    const rules = Object.assign({ kuitan: true, kiriage: false, doubleYakuman: false }, input.rules || {});
    const melds = input.melds || [];
    const closedRaw = input.closed || [];
    const allRaw = closedRaw.concat(...melds.map(m => m.tiles));
    const closed = closedRaw.map(norm);
    const win = norm(input.winTile);
    const isDealer = input.jikaze === 27;
    const tsumo = !!input.tsumo;
    const honba = input.honba || 0, kyotaku = input.kyotaku || 0;

    // 枚数チェック
    const counts = new Array(34).fill(0);
    closed.forEach(t => counts[t]++);
    const total = new Array(34).fill(0);
    allRaw.map(norm).forEach(t => total[t]++);
    if (total.some(v => v > 4)) return { ok: false, error: '同じ牌が5枚以上あります' };
    if (closed.length + melds.length * 3 !== 14) return { ok: false, error: `牌の枚数が足りません（あと${14 - closed.length - melds.length * 3}枚）` };
    if (!closed.includes(win)) return { ok: false, error: '和了牌を選んでください' };
    for (const m of melds) {
      const t = m.tiles.map(norm).sort((a, b) => a - b);
      const okShape = m.type === 'chi'
        ? (t.length === 3 && t[0] < 27 && suitOf(t[0]) === suitOf(t[2]) && t[1] === t[0] + 1 && t[2] === t[0] + 2)
        : (t.every(x => x === t[0]) && t.length === (m.type === 'pon' ? 3 : 4));
      if (!okShape) return { ok: false, error: '鳴きの形が正しくありません' };
    }

    const menzen = melds.every(m => m.type === 'ankan');
    const kanCount = melds.filter(m => m.type === 'minkan' || m.type === 'ankan').length;

    // ドラ
    const doraTiles = (input.dora || []).map(doraFrom);
    const uraTiles = input.riichi ? (input.ura || []).map(doraFrom) : [];
    const countDora = list => list.reduce((s, d) => s + total[d], 0);
    const dora = countDora(doraTiles);
    const ura = countDora(uraTiles);
    const aka = allRaw.filter(t => t in RED).length;

    // 状況役（手の形によらない）
    function situationYaku() {
      const y = [];
      if (input.riichi === 2 && menzen) y.push(['ダブル立直', 2]);
      else if (input.riichi && menzen) y.push(['立直', 1]);
      if (input.ippatsu && input.riichi && menzen) y.push(['一発', 1]);
      if (tsumo && menzen) y.push(['門前清自摸和', 1]);
      if (input.haitei && tsumo) y.push(['海底摸月', 1]);
      if (input.houtei && !tsumo) y.push(['河底撈魚', 1]);
      if (input.rinshan && tsumo && kanCount) y.push(['嶺上開花', 1]);
      if (input.chankan && !tsumo) y.push(['槍槓', 1]);
      return y;
    }
    function situationYakuman() {
      const y = [];
      if (input.tenhou && isDealer && tsumo && menzen) y.push(['天和', 1]);
      if (input.chiihou && !isDealer && tsumo && menzen) y.push(['地和', 1]);
      return y;
    }

    const candidates = [];

    // ── 国士無双 ──
    if (menzen && melds.length === 0) {
      const yao = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
      if (yao.every(t => counts[t] >= 1) && yao.reduce((s, t) => s + counts[t], 0) === 14) {
        const thirteen = counts[win] === 2;
        const n = rules.doubleYakuman && thirteen ? 2 : 1;
        const ym = [[thirteen ? '国士無双十三面待ち' : '国士無双', n], ...situationYakuman()];
        candidates.push({ yakuman: ym, fuDetail: [], fu: 0 });
      }
    }

    // ── 七対子 ──
    let chiitoiOK = false;
    if (menzen && melds.length === 0 && counts.filter(v => v === 2).length === 7) {
      chiitoiOK = true;
      const tiles = closed;
      const yaku = situationYaku();
      yaku.push(['七対子', 2]);
      const ym = situationYakuman();
      if (tiles.every(isHonor)) ym.push(['字一色', 1]);
      if (tiles.every(t => !isHonor(t)) && tiles.every(t => t % 9 !== 0 && t % 9 !== 8)) {
        if (rules.kuitan || menzen) yaku.push(['断幺九', 1]);
      }
      if (tiles.every(isYaochu) && !tiles.every(isHonor)) yaku.push(['混老頭', 2]);
      const suits = new Set(tiles.filter(t => !isHonor(t)).map(suitOf));
      if (suits.size === 1) yaku.push(tiles.some(isHonor) ? ['混一色', 3] : ['清一色', 6]);
      candidates.push({ yaku, yakuman: ym, fu: 25, fuDetail: [['七対子', 25]] });
    }

    // ── 一般形 ──
    const setsNeeded = 4 - melds.length;
    for (const d of decompositions(counts, setsNeeded)) {
      // 和了牌をどの面子・雀頭で受けたか
      const options = [];
      if (d.pair === win) options.push({ idx: -1 });
      d.sets.forEach((s, i) => {
        if (s.kind === 'trip' && s.tile === win) options.push({ idx: i });
        if (s.kind === 'seq' && win >= s.tile && win <= s.tile + 2) options.push({ idx: i });
      });
      const seen = new Set();
      for (const o of options) {
        const key = o.idx === -1 ? 'p' : d.sets[o.idx].kind + d.sets[o.idx].tile + waitKind(d.sets[o.idx], win);
        if (seen.has(key)) continue;
        seen.add(key);
        candidates.push(evalNormal(d, o.idx));
      }
    }

    function evalNormal(d, winIdx) {
      const wait = winIdx === -1 ? 'tanki' : waitKind(d.sets[winIdx], win);
      // 全ての面子（open: 鳴き、concealed: 暗刻扱いか）
      const groups = d.sets.map((s, i) => ({
        kind: s.kind, tile: s.tile, kan: false, open: false,
        // ロンで完成させた刻子は明刻扱い
        concealed: s.kind === 'trip' ? !(i === winIdx && !tsumo) : true,
      }));
      for (const m of melds) {
        const t = Math.min(...m.tiles.map(norm));
        groups.push({
          kind: m.type === 'chi' ? 'seq' : 'trip', tile: t,
          kan: m.type === 'minkan' || m.type === 'ankan',
          open: m.type !== 'ankan', concealed: m.type === 'ankan',
        });
      }
      const pair = d.pair;
      const seqs = groups.filter(g => g.kind === 'seq');
      const trips = groups.filter(g => g.kind === 'trip');
      const allTiles = [];
      groups.forEach(g => { if (g.kind === 'seq') allTiles.push(g.tile, g.tile + 1, g.tile + 2); else allTiles.push(g.tile, g.tile, g.tile); });
      allTiles.push(pair, pair);
      const groupHas = (g, f) => g.kind === 'seq' ? [g.tile, g.tile + 1, g.tile + 2].some(f) : f(g.tile);

      // ── 役満 ──
      const ym = situationYakuman();
      const concealedTrips = trips.filter(g => g.concealed).length;
      if (concealedTrips === 4) {
        const tankiW = wait === 'tanki';
        ym.push([tankiW ? '四暗刻単騎' : '四暗刻', rules.doubleYakuman && tankiW ? 2 : 1]);
      }
      const dragonTrips = trips.filter(g => DRAGONS.includes(g.tile)).length;
      if (dragonTrips === 3) ym.push(['大三元', 1]);
      const windTrips = trips.filter(g => WINDS.includes(g.tile)).length;
      if (windTrips === 4) ym.push(['大四喜', rules.doubleYakuman ? 2 : 1]);
      else if (windTrips === 3 && WINDS.includes(pair)) ym.push(['小四喜', 1]);
      if (allTiles.every(isHonor)) ym.push(['字一色', 1]);
      if (allTiles.every(isTerminal)) ym.push(['清老頭', 1]);
      const green = [19, 20, 21, 23, 25, 32];
      if (allTiles.every(t => green.includes(t))) ym.push(['緑一色', 1]);
      if (groups.filter(g => g.kan).length === 4) ym.push(['四槓子', 1]);
      if (menzen && melds.length === 0) {
        const s = suitOf(closed[0]);
        if (closed.every(t => suitOf(t) === s) && s < 3) {
          const cnt = new Array(9).fill(0);
          closed.forEach(t => cnt[t % 9]++);
          const base = [3, 1, 1, 1, 1, 1, 1, 1, 3];
          if (cnt.every((v, i) => v >= base[i])) {
            const before = cnt.slice(); before[win % 9]--;
            const junsei = before.every((v, i) => v === base[i]);
            ym.push([junsei ? '純正九蓮宝燈' : '九蓮宝燈', rules.doubleYakuman && junsei ? 2 : 1]);
          }
        }
      }

      // ── 通常役 ──
      const yaku = situationYaku();
      const pinfu = menzen && seqs.length === 4 && wait === 'ryanmen' &&
        !DRAGONS.includes(pair) && pair !== input.bakaze && pair !== input.jikaze;
      if (pinfu) yaku.push(['平和', 1]);
      if (allTiles.every(t => !isYaochu(t)) && (menzen || rules.kuitan)) yaku.push(['断幺九', 1]);
      // 役牌
      for (const g of trips) {
        if (g.tile === 31) yaku.push(['役牌 白', 1]);
        if (g.tile === 32) yaku.push(['役牌 發', 1]);
        if (g.tile === 33) yaku.push(['役牌 中', 1]);
        if (g.tile === input.bakaze) yaku.push([`場風 ${'東南西北'[g.tile - 27]}`, 1]);
        if (g.tile === input.jikaze) yaku.push([`自風 ${'東南西北'[g.tile - 27]}`, 1]);
      }
      // 一盃口・二盃口（門前のみ）
      if (menzen) {
        const sc = {};
        seqs.filter(g => !g.open).forEach(g => { sc[g.tile] = (sc[g.tile] || 0) + 1; });
        const peiko = Object.values(sc).reduce((s, v) => s + Math.floor(v / 2), 0);
        if (peiko === 2) yaku.push(['二盃口', 3]);
        else if (peiko === 1) yaku.push(['一盃口', 1]);
      }
      // 三色同順・一気通貫
      for (let n = 0; n < 7; n++) {
        if ([0, 1, 2].every(s => seqs.some(g => g.tile === s * 9 + n))) { yaku.push(['三色同順', menzen ? 2 : 1]); break; }
      }
      for (let s = 0; s < 3; s++) {
        if ([0, 3, 6].every(n => seqs.some(g => g.tile === s * 9 + n))) { yaku.push(['一気通貫', menzen ? 2 : 1]); break; }
      }
      // 三色同刻
      for (let n = 0; n < 9; n++) {
        if ([0, 1, 2].every(s => trips.some(g => g.tile === s * 9 + n))) { yaku.push(['三色同刻', 2]); break; }
      }
      // 対々和・三暗刻・三槓子
      if (trips.length === 4) yaku.push(['対々和', 2]);
      if (concealedTrips === 3) yaku.push(['三暗刻', 2]);
      if (groups.filter(g => g.kan).length === 3) yaku.push(['三槓子', 2]);
      // 小三元
      if (dragonTrips === 2 && DRAGONS.includes(pair)) yaku.push(['小三元', 2]);
      // 混老頭・チャンタ・純チャン
      if (allTiles.every(isYaochu)) {
        yaku.push(['混老頭', 2]);
      } else if (seqs.length && groups.every(g => groupHas(g, isYaochu)) && isYaochu(pair)) {
        const honors = allTiles.some(isHonor);
        if (honors) yaku.push(['混全帯幺九', menzen ? 2 : 1]);
        else yaku.push(['純全帯幺九', menzen ? 3 : 2]);
      }
      // 混一色・清一色
      const suits = new Set(allTiles.filter(t => !isHonor(t)).map(suitOf));
      if (suits.size === 1) {
        if (allTiles.some(isHonor)) yaku.push(['混一色', menzen ? 3 : 2]);
        else yaku.push(['清一色', menzen ? 6 : 5]);
      }

      // ── 符 ──
      const fuDetail = [];
      let fu;
      if (pinfu && tsumo) { fu = 20; fuDetail.push(['平和ツモ（一律）', 20]); }
      else {
        fuDetail.push(['副底', 20]);
        let f = 20;
        if (menzen && !tsumo) { fuDetail.push(['門前ロン', 10]); f += 10; }
        if (tsumo && !pinfu) { fuDetail.push(['ツモ', 2]); f += 2; }
        for (const g of groups) {
          if (g.kind !== 'trip') continue;
          let v = g.concealed ? 4 : 2;
          if (isYaochu(g.tile)) v *= 2;
          if (g.kan) v *= 4;
          const name = `${g.kan ? (g.concealed ? '暗槓' : '明槓') : (g.concealed ? '暗刻' : '明刻')}（${isYaochu(g.tile) ? '么九牌' : '中張牌'}）`;
          fuDetail.push([name, v]); f += v;
        }
        let pf = 0;
        if (DRAGONS.includes(pair)) pf += 2;
        if (pair === input.bakaze) pf += 2;
        if (pair === input.jikaze) pf += 2;
        if (pf) { fuDetail.push(['役牌の雀頭', pf]); f += pf; }
        if (wait === 'kanchan' || wait === 'penchan' || wait === 'tanki') {
          fuDetail.push([{ kanchan: '嵌張待ち', penchan: '辺張待ち', tanki: '単騎待ち' }[wait], 2]); f += 2;
        }
        if (!menzen && f === 20) { fuDetail.push(['鳴きの平和形（30符に）', 10]); f = 30; }
        fu = Math.ceil(f / 10) * 10;
      }
      return { yaku, yakuman: ym, fu, fuDetail, wait };
    }

    if (!candidates.length) return { ok: false, error: '和了形になっていません' };

    // 各解釈の点数を出して、一番高いものを採用（高点法）
    let best = null;
    for (const c of candidates) {
      const r = finish(c);
      if (r && (!best || r.total > best.total || (r.total === best.total && r.han > best.han))) best = r;
    }
    if (!best) return { ok: false, error: '役がありません（ドラだけでは和了できません）' };
    return best;

    function finish(c) {
      const ymList = (c.yakuman || []);
      if (ymList.length) {
        const n = ymList.reduce((s, y) => s + y[1], 0);
        const base = 8000 * n;
        const pay = payments(base, isDealer, tsumo, honba, kyotaku);
        return {
          ok: true, yakuman: n, yaku: ymList.map(([name, v]) => ({ name, han: v >= 2 ? 'ダブル役満' : '役満' })),
          han: 13 * n, fu: c.fu, fuDetail: c.fuDetail || [], base, label: limitName(0, 0, n, base), ...pay, payments: pay,
          dora: 0, aka: 0, ura: 0, wait: c.wait,
        };
      }
      if (!c.yaku.length) return null;
      const yakuHan = c.yaku.reduce((s, y) => s + y[1], 0);
      const list = c.yaku.map(([name, han]) => ({ name, han }));
      if (dora) list.push({ name: 'ドラ', han: dora });
      if (aka) list.push({ name: '赤ドラ', han: aka });
      if (ura) list.push({ name: '裏ドラ', han: ura });
      const han = yakuHan + dora + aka + ura;
      let base;
      if (han >= 13) base = 8000;
      else if (han >= 11) base = 6000;
      else if (han >= 8) base = 4000;
      else if (han >= 6) base = 3000;
      else {
        base = c.fu * Math.pow(2, han + 2);
        if (han >= 5 || base > 2000) base = 2000;
        if (rules.kiriage && base >= 1920) base = 2000; // 4翻30符・3翻60符を満貫に切り上げ
      }
      const pay = payments(base, isDealer, tsumo, honba, kyotaku);
      return {
        ok: true, yakuman: 0, yaku: list, han, fu: c.fu, fuDetail: c.fuDetail, base,
        label: limitName(han, c.fu, 0, base), ...pay, payments: pay, dora, aka, ura, wait: c.wait,
      };
    }
  }

  const api = { score, doraFrom, norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ScoreEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
