// =============================================================
//  解答後の「全打牌の比較」一覧（通常練習・染め手道場で共通）
//  並び順：選んだ打牌を一番上 → 残りは向聴数 → 受け入れ枚数（多い順）→ 手牌の並び順。
//  1つの打牌を1行で「打○ 12枚 4種 良形4枚 ＋受け入れ牌」と表示する。
//  向聴が戻る打牌は受け入れ牌を省略し、同じ一覧の中に並べる。
// =============================================================
(function (root) {
  'use strict';

  function shanText(s) {
    if (s < 0) return '和了';
    if (s === 0) return 'テンパイ';
    return s + '向聴';
  }

  // tileHTML: 各ページの牌描画関数 / chosen: 選んだ牌 / targetShan: 0=テンパイ, 1=一向聴
  function discardListHTML(analysis, chosen, tileHTML, targetShan) {
    const rest = analysis.results.filter(r => r.tile !== chosen)
      .sort((a, b) => a.shanten - b.shanten || b.total - a.total || a.tile - b.tile);
    const mine = analysis.results.find(r => r.tile === chosen);
    const rows = mine ? [mine, ...rest] : rest;

    let html = `<div class="dl-section">
      <div class="dl-title">全打牌の比較<span class="dl-sub">（${targetShan === 0 ? 'テンパイの待ち' : '受け入れ'}・多い順）</span></div>`;
    if (analysis.chiitoi) {
      html += `<div class="dl-legend">※ この手は七対子の形も受け入れ・向聴数に関わっています（七対子を含めて計算）。</div>`;
    }
    if (analysis.minShan === 1) {
      html += `<div class="dl-legend"><span class="dl-legend-mark"></span>青い枠の牌＝引くと良形（両面・多面待ち）でテンパイできる牌。「良形○枚」はその合計枚数です。</div>`;
    }

    for (const r of rows) {
      const isChosen = r.tile === chosen;
      let cls = '', tag = '';
      if (r.isOptimal && isChosen) { cls = 'dl-best'; tag = '<span class="dl-tag dl-tag-best">★ 最善 ✓あなた</span>'; }
      else if (r.isOptimal)        { cls = 'dl-best'; tag = '<span class="dl-tag dl-tag-best">★ 最善</span>'; }
      else if (isChosen)           { cls = 'dl-chosen'; tag = '<span class="dl-tag dl-tag-chosen">✗ あなた</span>'; }
      if (!r.isGood) cls += ' dl-backrow';

      let info;
      if (r.isGood) {
        const good = r.goodCount !== null && r.goodCount !== undefined
          ? `<span class="dl-good">良形${r.goodCount}枚</span>` : '';
        info = `<span class="dl-total">${r.total}枚</span><span class="dl-kinds">${r.accepted.length}種</span>${good}`;
      } else {
        info = `<span class="dl-back-shan">${shanText(r.shanten)}に戻る</span>`;
      }
      const tiles = r.isGood ? r.accepted.map(a => `
          <div class="dl-tile${a.good ? ' dl-tile-good' : ''}">${tileHTML(a.tile, { size: 'sm' })}<div class="dl-count">×${a.count}</div></div>`).join('') : '';

      html += `<div class="dl-row ${cls}">
        <div class="dl-left">
          ${tag}
          <div class="dl-discard"><span class="dl-da">打</span>${tileHTML(r.tile, { size: 'sm' })}</div>
          <div class="dl-info">${info}</div>
        </div>
        <div class="dl-tiles">${tiles}</div>
      </div>`;
    }
    html += `</div>`;
    return html;
  }

  root.ResultList = { discardListHTML };
})(window);
