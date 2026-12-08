// =============================================================
//  解答後の「打牌ごとの受け入れ」一覧（通常練習・染め手道場で共通）
//  最善手と同じ向聴数になる打牌は、受け入れ牌をすべて並べて表示する。
//  向聴が戻る打牌は折りたたみの中にまとめる。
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
    const keep = analysis.results.filter(r => r.isGood)
      .sort((a, b) => b.total - a.total || (b.goodCount || 0) - (a.goodCount || 0));
    const back = analysis.results.filter(r => !r.isGood)
      .sort((a, b) => a.shanten - b.shanten || b.total - a.total);

    const title = targetShan === 0 ? 'テンパイになる打牌と待ち' : `${shanText(analysis.minShan)}を保つ打牌と受け入れ`;
    let html = `<div class="dl-section">
      <div class="dl-title">${title}<span class="dl-sub">（${keep.length}通り）</span></div>`;

    for (const r of keep) {
      const isChosen = r.tile === chosen;
      let cls = '', tag = '';
      if (r.isOptimal && isChosen) { cls = 'dl-best dl-mine'; tag = '<span class="dl-tag dl-tag-best">★ 最善（あなたの選択）</span>'; }
      else if (r.isOptimal)        { cls = 'dl-best';         tag = '<span class="dl-tag dl-tag-best">★ 最善</span>'; }
      else if (isChosen)           { cls = 'dl-chosen';       tag = '<span class="dl-tag dl-tag-chosen">あなたの選択</span>'; }

      const good = r.goodCount !== null && r.goodCount !== undefined
        ? `<span class="dl-good">良形 ${r.goodCount}枚</span>` : '';
      html += `<div class="dl-row ${cls}">
        <div class="dl-head">
          <div class="dl-discard"><span class="dl-da">打</span>${tileHTML(r.tile, { size: 'sm' })}</div>
          <div class="dl-info">
            <span class="dl-total">${r.total}枚</span>
            <span class="dl-kinds">${r.accepted.length}種</span>
            ${good}
            ${tag}
          </div>
        </div>
        <div class="dl-tiles">${r.accepted.map(a => `
          <div class="dl-tile">${tileHTML(a.tile, { size: 'sm' })}<div class="dl-count">×${a.count}</div></div>`).join('')}
        </div>
      </div>`;
    }
    html += `</div>`;

    if (back.length) {
      html += `<details class="full-cmp dl-back"><summary>向聴が戻る打牌（${back.length}通り）</summary><div class="dl-back-body">`;
      for (const r of back) {
        const isChosen = r.tile === chosen;
        html += `<div class="dl-back-item ${isChosen ? 'dl-chosen' : ''}">
          ${tileHTML(r.tile, { size: 'sm' })}
          <span class="dl-back-shan">${shanText(r.shanten)}</span>
          ${isChosen ? '<span class="dl-tag dl-tag-chosen">あなたの選択</span>' : ''}
        </div>`;
      }
      html += `</div></details>`;
    }
    return html;
  }

  root.ResultList = { discardListHTML };
})(window);
