// =============================================================
//  解いた問題の履歴（通常練習・今日の1問・染め手道場で共通）
//  このブラウザの localStorage に最大100件。押すとその問題を解答結果つきで開く。
// =============================================================
(function (root) {
  'use strict';
  const KEY = 'haikouritsu-history';
  const OLD_KEY = 'haikouritsu-history-normal';
  const MAX = 100;
  const HONOR_FILES = ['ton', 'nan', 'sya', 'pe', 'haku', 'hatsu', 'tyun'];
  let panelOpen = null; // null = 画面幅で決める

  // ── 手牌の文字列化（例：35677m22345p4456s11z） ──
  function encode(hand) {
    let out = '';
    for (let s = 0; s < 4; s++) {
      const lo = s * 9, hi = s === 3 ? 34 : lo + 9;
      const d = hand.filter(t => t >= lo && t < hi).map(t => t - lo + 1).join('');
      if (d) out += d + 'mpsz'[s];
    }
    return out;
  }
  function decode(str) {
    if (!/^(\d+[mpsz]){1,4}$/.test(str || '')) return null;
    const hand = [];
    for (const g of str.match(/\d+[mpsz]/g)) {
      const s = 'mpsz'.indexOf(g.slice(-1));
      for (const ch of g.slice(0, -1)) {
        const n = +ch;
        if (n < 1 || n > (s === 3 ? 7 : 9)) return null;
        hand.push(s * 9 + n - 1);
      }
    }
    hand.sort((a, b) => a - b);
    const c = new Array(34).fill(0);
    hand.forEach(t => c[t]++);
    if (hand.length !== 14 || c.some(v => v > 4)) return null;
    return hand;
  }

  function load() {
    try {
      let h = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!Array.isArray(h)) {
        // 以前の通常練習だけの履歴を引き継ぐ
        const old = JSON.parse(localStorage.getItem(OLD_KEY) || '[]');
        h = Array.isArray(old) ? old.map(e => ({ ...e, k: e.d ? 'daily' : 'normal' })) : [];
        localStorage.setItem(KEY, JSON.stringify(h));
      }
      return h;
    } catch (e) { return []; }
  }
  function save(h) { try { localStorage.setItem(KEY, JSON.stringify(h.slice(0, MAX))); } catch (e) {} }
  function add(entry) { const h = load(); h.unshift(entry); save(h); }

  // 履歴の1件を開くURL（解答結果つき）
  function entryURL(e) {
    if (e.k === 'daily') return `index.html?d=${e.d}`;
    if (e.k === 'flush' && e.d) return `chiitsu.html?d=${e.d}`;
    const page = e.k === 'flush' ? 'chiitsu.html' : 'index.html';
    return `${page}?q=${e.q}&m=${e.m}&c=${e.c}`;
  }
  function label(e) {
    const shan = e.m === 0 ? 'テンパイ' : '一向聴';
    if (e.k === 'daily') return `今日の1問 ${+e.d.slice(5, 7)}/${+e.d.slice(8, 10)}`;
    if (e.k === 'flush' && e.d) return `染め手1問 ${+e.d.slice(5, 7)}/${+e.d.slice(8, 10)}`;
    if (e.k === 'flush') return `${e.f === 'honitsu' ? '混一色' : '清一色'}・${shan}`;
    return `通常・${shan}`;
  }
  function miniTiles(q) {
    const hand = decode(q);
    if (!hand) return '';
    return hand.map(t => {
      const src = t >= 27 ? HONOR_FILES[t - 27] : `${(t % 9) + 1}${'mps'[Math.floor(t / 9)]}`;
      return `<img src="img/${src}.png" alt="">`;
    }).join('');
  }

  // boxId の要素に履歴パネルを描く。currentQ: 今表示中の問題（強調表示）
  function render(boxId, currentQ) {
    const box = document.getElementById(boxId);
    if (!box) return;
    const h = load();
    const open = panelOpen === null ? window.innerWidth >= 1660 : panelOpen;
    let list = '';
    h.forEach(e => {
      const cur = e.q === currentQ ? ' hist-current' : '';
      list += `<a class="hist-item${cur}" href="${entryURL(e)}">
        <span class="hist-mark">${e.ok ? '⭕' : '❌'}</span>
        <span class="hist-body"><span class="hist-label">${label(e)}</span><span class="hist-tiles">${miniTiles(e.q)}</span></span>
      </a>`;
    });
    if (!list) list = '<div class="hist-empty">解いた問題がここに残ります。<br>押すとその問題と解答結果に戻れます。</div>';
    const ok = h.filter(e => e.ok).length;
    box.innerHTML = `<details class="hist-details" ${open ? 'open' : ''}>
      <summary>これまでの問題 <span class="hist-count">${h.length}問・正解${ok}</span></summary>
      <div class="hist-list">${list}</div>
      ${h.length ? '<button type="button" class="hist-clear">履歴を消す</button>' : ''}
    </details>`;
    box.querySelector('details').addEventListener('toggle', ev => { panelOpen = ev.target.open; });
    const clr = box.querySelector('.hist-clear');
    if (clr) clr.addEventListener('click', () => {
      if (clr.dataset.armed !== '1') {
        clr.dataset.armed = '1'; clr.textContent = 'もう一度押すと消去';
        setTimeout(() => { clr.dataset.armed = ''; clr.textContent = '履歴を消す'; }, 3000);
        return;
      }
      save([]); render(boxId, currentQ);
    });
  }

  root.PlayHistory = { encode, decode, load, add, render };
})(window);
