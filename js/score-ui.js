// =============================================================
//  点数計算ページ共通の表示部品（点数計算機・点数練習）
// =============================================================
(function (root) {
  'use strict';
  const HONOR_FILES = ['ton', 'nan', 'sya', 'pe', 'haku', 'hatsu', 'tyun'];
  const HONOR_NAMES = ['東', '南', '西', '北', '白', '發', '中'];
  const RED_BASE = { 34: 4, 35: 13, 36: 22 };

  function tileSrc(t) {
    if (t in RED_BASE) return `img/5${'mps'[t - 34]}.png`;
    if (t >= 27) return `img/${HONOR_FILES[t - 27]}.png`;
    return `img/${(t % 9) + 1}${'mps'[Math.floor(t / 9)]}.png`;
  }
  function tileName(t) {
    if (t in RED_BASE) return `赤5${'萬筒索'[t - 34]}`;
    if (t >= 27) return HONOR_NAMES[t - 27];
    return `${(t % 9) + 1}${'萬筒索'[Math.floor(t / 9)]}`;
  }
  // 牌のHTML（赤5は「赤」の印を付ける）
  function tileHTML(t, cls = '', attrs = '') {
    const red = t in RED_BASE ? ' red' : '';
    return `<span class="t${red} ${cls}" ${attrs}><img src="${tileSrc(t)}" alt="${tileName(t)}"></span>`;
  }

  // 「123m456p789s11z」形式 → 牌ID（0は赤5）
  function parseTiles(str) {
    const out = [];
    const re = /(\d+)([mpsz])/g;
    let m, used = 0;
    const s = (str || '').replace(/\s/g, '');
    while ((m = re.exec(s))) {
      used += m[0].length;
      const k = 'mpsz'.indexOf(m[2]);
      for (const ch of m[1]) {
        const n = +ch;
        if (k === 3) { if (n < 1 || n > 7) return null; out.push(27 + n - 1); }
        else if (n === 0) out.push(34 + k);
        else out.push(k * 9 + n - 1);
      }
    }
    if (used !== s.length) return null;
    return out;
  }

  // 結果パネルのHTML
  function resultHTML(r, isDealer, tsumo) {
    if (!r) return '<div class="res-error">手牌を入力してください</div>';
    if (!r.ok) return `<div class="res-error">${r.error}</div>`;
    const who = `${isDealer ? '親' : '子'}の${tsumo ? 'ツモ' : 'ロン'}`;
    let pay;
    if (r.ron !== undefined) pay = `${r.ron.toLocaleString()}点`;
    else if (r.all !== undefined) pay = `${r.all.toLocaleString()}点オール`;
    else pay = `子 ${r.child.toLocaleString()}点・親 ${r.dealer.toLocaleString()}点`;
    const head = r.yakuman ? (r.label) : `${r.han}翻${r.fu}符`;
    let html = `<div class="res-main">
      <div class="res-sub">${who}　${head}</div>
      <div><span class="res-points">${pay}</span>${r.label && !r.yakuman ? `<span class="res-limit">${r.label}</span>` : ''}${r.yakuman ? `<span class="res-limit">${r.label}</span>` : ''}</div>
      <div class="res-sub">受け取り合計 ${r.total.toLocaleString()}点${r.total !== baseTotal(r) ? '（本場・供託込み）' : ''}</div>
    </div>`;
    html += `<div class="res-cols"><div class="res-box"><h3>役</h3>`;
    r.yaku.forEach(y => { html += `<div class="res-line"><span>${y.name}</span><b>${typeof y.han === 'number' ? y.han + '翻' : y.han}</b></div>`; });
    if (!r.yakuman) html += `<div class="res-line res-total"><span>合計</span><b>${r.han}翻</b></div>`;
    html += `</div>`;
    if (!r.yakuman) {
      html += `<div class="res-box"><h3>符の内訳</h3>`;
      r.fuDetail.forEach(f => { html += `<div class="res-line"><span>${f[0]}</span><b>${f[1]}符</b></div>`; });
      const raw = r.fuDetail.reduce((s, f) => s + f[1], 0);
      html += `<div class="res-line res-total"><span>合計${raw !== r.fu && r.fu !== 25 ? `（${raw}符を切り上げ）` : ''}</span><b>${r.fu}符</b></div>`;
      if (r.han >= 5) html += `<p class="hint">5翻以上は符に関係なく${r.label}です。</p>`;
      html += `</div>`;
    }
    html += `</div>`;
    return html;
  }
  function baseTotal(r) {
    if (r.ron !== undefined) return r.ron;
    if (r.all !== undefined) return r.all * 3;
    return r.child * 2 + r.dealer;
  }
  function shortText(r, isDealer, tsumo) {
    if (!r || !r.ok) return '';
    const who = `${isDealer ? '親' : '子'}${tsumo ? 'ツモ' : 'ロン'}`;
    return `${who}　<b>${r.text}</b>　${r.yakuman ? r.label : `${r.han}翻${r.fu}符${r.label ? '・' + r.label : ''}`}`;
  }

  root.ScoreUI = { tileSrc, tileName, tileHTML, parseTiles, resultHTML, shortText, HONOR_NAMES };
})(window);
