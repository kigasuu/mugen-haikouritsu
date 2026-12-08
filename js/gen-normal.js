// =============================================================
//  通常練習の問題生成
//  色ごとに「形パターン」を1つずつ選んで14枚を作り、条件を満たすまで作り直す。
// =============================================================
(function (root) {
  'use strict';
  const E = (typeof module !== 'undefined' && module.exports) ? require('./engine.js') : root.MahjongEngine;

const SP = {
  1:[ {p:[0], w:1, n:'浮き牌', cat:'float'} ],

  // ── 3枚 ────────────────────────────────────────────────────
  3:[
    // 対子系
    {p:[0,0,1], w:5,n:'対子+隣接上',   cat:'pair'},
    {p:[0,1,1], w:5,n:'隣接+対子',     cat:'pair'},
    {p:[0,0,2], w:5,n:'対子+嵌張上',   cat:'pair'},
    {p:[0,2,2], w:5,n:'嵌張+対子',     cat:'pair'},
    {p:[0,0,3], w:4,n:'対子+跳び嵌張', cat:'pair'},
    {p:[0,3,3], w:4,n:'跳び嵌張+対子', cat:'pair'},
    {p:[0,0,4], w:3,n:'対子+遠嵌張',   cat:'pair'},
    {p:[0,4,4], w:3,n:'遠嵌張+対子',   cat:'pair'},
    // 刻子
    {p:[0,0,0], w:2,n:'刻子',           cat:'kotsu'},
    // 搭子・連続系
    {p:[0,2,4], w:6,n:'ダブルカンチャン',cat:'seq'},
    {p:[0,1,3], w:4,n:'両面+嵌張',     cat:'seq'},
    {p:[0,2,3], w:4,n:'嵌張+両面',     cat:'seq'},
    {p:[0,1,4], w:3,n:'飛び搭子',      cat:'seq'},
    {p:[0,1,2], w:1,n:'順子',           cat:'seq'},
  ],

  // ── 4枚 ────────────────────────────────────────────────────
  4:[
    // ★ 2対子系 (重点強化)
    {p:[0,0,1,1], w:8,n:'連続2対子(柱形)',     cat:'pair'},
    {p:[0,0,2,2], w:8,n:'嵌張2対子',           cat:'pair'},
    {p:[0,0,3,3], w:7,n:'遠距離2対子',         cat:'pair'},
    {p:[0,0,4,4], w:6,n:'超遠距離2対子',       cat:'pair'},
    {p:[0,0,1,3], w:7,n:'対子+嵌張重複',       cat:'pair'},
    {p:[0,0,3,4], w:6,n:'対子+遠両面',         cat:'pair'},
    {p:[0,1,3,3], w:6,n:'嵌張+対子',           cat:'pair'},
    {p:[0,3,3,4], w:6,n:'対子+隣接',           cat:'pair'},
    {p:[0,1,1,3], w:7,n:'対子挟み嵌張',        cat:'pair'},
    {p:[0,2,2,3], w:6,n:'嵌張+対子+隣接',      cat:'pair'},
    {p:[0,1,2,2], w:5,n:'順子+対子',           cat:'pair'},
    {p:[0,0,1,2], w:5,n:'対子+順子',           cat:'pair'},
    // 刻子系
    {p:[0,0,0,1], w:5,n:'刻子+隣接',           cat:'kotsu'},
    {p:[0,0,0,2], w:5,n:'刻子+嵌張',           cat:'kotsu'},
    {p:[0,1,1,1], w:5,n:'隣接+刻子',           cat:'kotsu'},
    {p:[0,2,2,2], w:4,n:'嵌張+刻子',           cat:'kotsu'},
    // 連続・搭子系
    {p:[0,1,2,3], w:5,n:'4連続',               cat:'seq'},
    {p:[0,1,2,4], w:6,n:'順子+嵌張',           cat:'seq'},
    {p:[0,1,1,2], w:6,n:'はさみ形',            cat:'seq'},
    {p:[0,2,3,5], w:5,n:'ダブル嵌張',          cat:'seq'},
    {p:[0,2,4,5], w:5,n:'カンチャン+両面',     cat:'seq'},
    {p:[0,2,4,6], w:5,n:'トリプルカンチャン',  cat:'seq'},
    {p:[0,1,3,4], w:5,n:'嵌張+両面重複',       cat:'seq'},
    {p:[0,1,3,5], w:4,n:'飛び搭子+嵌張',       cat:'seq'},
    // 複合
    {p:[0,0,2,4], w:7,n:'対子+ダブルカンチャン', cat:'mix'},
    {p:[0,2,2,4], w:7,n:'カンチャン対子はさみ', cat:'mix'},
    {p:[0,2,4,4], w:7,n:'カンチャン+対子',     cat:'mix'},
    {p:[0,0,1,3], w:6,n:'対子+嵌張連続',       cat:'mix'},
    {p:[0,1,2,4], w:5,n:'4連+嵌張',            cat:'mix'},
    {p:[0,2,3,3], w:5,n:'嵌張+連続対子',       cat:'mix'},
  ],

  // ── 5枚 ────────────────────────────────────────────────────
  5:[
    // ★ 2対子+搭子 (重点強化)
    {p:[0,0,1,1,2], w:8,n:'2対子+隣接',          cat:'pair'},
    {p:[0,0,1,1,3], w:8,n:'2対子+嵌張',          cat:'pair'},
    {p:[0,0,1,1,4], w:7,n:'2対子+遠嵌張',        cat:'pair'},
    {p:[0,0,2,2,4], w:8,n:'嵌張2対子+カンチャン', cat:'pair'},
    {p:[0,0,2,4,4], w:8,n:'カンチャン+嵌張2対子', cat:'pair'},
    {p:[0,1,1,2,2], w:7,n:'3連続対子候補',       cat:'pair'},
    {p:[0,2,2,3,3], w:7,n:'嵌張2連続対子',       cat:'pair'},
    {p:[0,0,1,2,2], w:7,n:'2対子+順子',          cat:'pair'},
    {p:[0,0,3,3,4], w:6,n:'遠2対子+隣接',        cat:'pair'},
    {p:[0,0,3,3,5], w:6,n:'遠2対子+嵌張',        cat:'pair'},
    {p:[0,1,1,3,3], w:7,n:'嵌張挟み2対子',       cat:'pair'},
    {p:[0,0,2,2,3], w:6,n:'嵌張2対子+隣接',      cat:'pair'},
    {p:[0,1,3,3,4], w:6,n:'嵌張+対子+隣接',      cat:'pair'},
    {p:[0,1,1,2,3], w:6,n:'対子+3連',            cat:'pair'},
    // 刻子絡み
    {p:[0,0,0,1,2], w:5,n:'刻子+両面',           cat:'kotsu'},
    {p:[0,0,0,2,4], w:6,n:'刻子+ダブルカンチャン', cat:'kotsu'},
    {p:[0,0,0,1,3], w:5,n:'刻子+嵌張連続',       cat:'kotsu'},
    {p:[0,0,0,3,4], w:4,n:'刻子+遠両面',         cat:'kotsu'},
    {p:[0,1,2,2,2], w:5,n:'両面+刻子',           cat:'kotsu'},
    {p:[0,2,4,4,4], w:4,n:'ダブルカンチャン+刻子', cat:'kotsu'},
    // 4連系
    {p:[0,1,2,3,3], w:5,n:'4連+対子',            cat:'seq'},
    {p:[0,0,1,2,3], w:5,n:'対子+4連',            cat:'seq'},
    {p:[0,1,2,3,5], w:5,n:'4連+嵌張',            cat:'seq'},
    {p:[0,1,2,4,5], w:5,n:'順子+両面',           cat:'seq'},
    {p:[0,1,3,4,5], w:5,n:'嵌張+順子',           cat:'seq'},
    {p:[0,1,2,3,4], w:3,n:'5連続',               cat:'seq'},
    // 複合嵌張
    {p:[0,1,3,3,5], w:6,n:'嵌張+対子+嵌張',     cat:'mix'},
    {p:[0,2,3,3,5], w:6,n:'嵌張+対子+嵌張2',    cat:'mix'},
    {p:[0,0,2,4,5], w:6,n:'対子+ダブル嵌張+隣接', cat:'mix'},
    {p:[0,1,1,2,4], w:6,n:'はさみ+嵌張',         cat:'mix'},
    {p:[0,2,2,4,5], w:5,n:'対子+カンチャン+両面', cat:'mix'},
    {p:[0,0,2,3,5], w:5,n:'対子+嵌張+両面',      cat:'mix'},
    {p:[0,1,2,4,4], w:5,n:'順子+嵌張対子',       cat:'mix'},
    {p:[0,0,1,3,5], w:5,n:'対子+嵌張+嵌張',      cat:'mix'},
    {p:[0,2,4,4,6], w:5,n:'カンチャン対子カンチャン', cat:'mix'},
  ],

  // ── 6枚 ────────────────────────────────────────────────────
  6:[
    // ★ 3対子・2対子+搭子 (重点強化)
    {p:[0,0,1,1,2,2], w:8,n:'3連続対子(清一チートイ候補)',  cat:'pair'},
    {p:[0,0,2,2,4,4], w:8,n:'カンチャン3対子',              cat:'pair'},
    {p:[0,0,1,1,3,3], w:7,n:'2対子+嵌張2対子',             cat:'pair'},
    {p:[0,0,2,2,3,3], w:7,n:'嵌張2対子+連続2対子',         cat:'pair'},
    {p:[0,0,1,1,4,4], w:6,n:'分散3対子',                   cat:'pair'},
    {p:[0,0,3,3,5,5], w:6,n:'遠距離3対子',                 cat:'pair'},
    {p:[0,1,1,2,2,3], w:7,n:'3連続対子+両端',              cat:'pair'},
    {p:[0,1,1,3,3,4], w:6,n:'嵌張2対子+両端',              cat:'pair'},
    {p:[0,0,1,1,2,4], w:7,n:'2対子+嵌張+嵌張',            cat:'pair'},
    {p:[0,0,2,4,4,5], w:6,n:'嵌張対子+カンチャン+両面',    cat:'pair'},
    {p:[0,0,1,3,3,4], w:6,n:'2対子+嵌張挟み',             cat:'pair'},
    {p:[0,0,2,2,4,5], w:6,n:'嵌張2対子+カンチャン+隣接',  cat:'pair'},
    {p:[0,1,1,2,3,3], w:6,n:'対子+両面+対子',              cat:'pair'},
    {p:[0,0,1,2,4,4], w:6,n:'2対子+順子+嵌張',             cat:'pair'},
    // 刻子絡み
    {p:[0,0,0,1,1,2], w:6,n:'刻子+2対子',                  cat:'kotsu'},
    {p:[0,0,0,2,2,4], w:6,n:'刻子+嵌張2対子',              cat:'kotsu'},
    {p:[0,0,0,1,2,3], w:5,n:'刻子+3連',                    cat:'kotsu'},
    {p:[0,0,0,2,4,5], w:5,n:'刻子+ダブルカンチャン+両面',  cat:'kotsu'},
    {p:[0,1,2,2,2,3], w:5,n:'両面+刻子+隣接',              cat:'kotsu'},
    {p:[0,1,1,1,2,3], w:5,n:'隣接+刻子+両面',              cat:'kotsu'},
    {p:[0,0,0,1,1,1], w:3,n:'2刻子',                       cat:'kotsu'},
    // 連続・5連系
    {p:[0,1,2,3,4,5], w:3,n:'6連続',                       cat:'seq'},
    {p:[0,1,2,3,3,4], w:6,n:'順子+対子+順子',              cat:'seq'},
    {p:[0,0,1,2,3,4], w:5,n:'対子+5連',                    cat:'seq'},
    {p:[0,1,2,3,4,4], w:5,n:'5連+対子',                    cat:'seq'},
    {p:[0,1,2,4,5,6], w:5,n:'順子+嵌張+両面',              cat:'seq'},
    // 複合
    {p:[0,1,1,3,3,5], w:7,n:'嵌張2対子+嵌張2対子',         cat:'mix'},
    {p:[0,2,2,4,4,6], w:6,n:'3カンチャン対子',             cat:'mix'},
    {p:[0,0,1,2,3,5], w:5,n:'対子+4連+嵌張',               cat:'mix'},
    {p:[0,1,2,2,4,5], w:5,n:'順子+はさみ+両面',            cat:'mix'},
    {p:[0,0,2,3,4,4], w:6,n:'対子+順子+嵌張対子',         cat:'mix'},
    {p:[0,1,2,4,5,5], w:5,n:'順子+嵌張+対子',              cat:'mix'},
    {p:[0,0,1,3,4,5], w:5,n:'対子+嵌張+順子',              cat:'mix'},
    {p:[0,1,3,3,5,5], w:6,n:'嵌張+2対子+嵌張',            cat:'mix'},
    {p:[0,0,2,2,3,5], w:5,n:'嵌張2対子+嵌張',             cat:'mix'},
    {p:[0,0,1,2,2,4], w:5,n:'対子+順子+嵌張対子',         cat:'mix'},
  ],

  // ── 7枚 ────────────────────────────────────────────────────
  7:[
    // ★ 3対子+搭子・4対子候補
    {p:[0,0,1,1,2,2,3], w:7,n:'3連続対子+隣接',             cat:'pair'},
    {p:[0,0,1,1,2,2,4], w:7,n:'3連続対子+嵌張',             cat:'pair'},
    {p:[0,0,2,2,4,4,5], w:7,n:'3カンチャン対子+隣接',       cat:'pair'},
    {p:[0,0,2,2,4,4,6], w:6,n:'4カンチャン対子',            cat:'pair'},
    {p:[0,1,1,2,2,3,3], w:7,n:'3連続対子+両端',             cat:'pair'},
    {p:[0,0,1,1,3,3,4], w:6,n:'2対子+嵌張2対子+隣接',      cat:'pair'},
    {p:[0,0,1,1,3,3,5], w:6,n:'2対子+嵌張2対子+嵌張',      cat:'pair'},
    {p:[0,0,2,2,3,3,5], w:6,n:'嵌張2対子+連続2対子+嵌張',  cat:'pair'},
    {p:[0,1,1,3,3,5,5], w:6,n:'2嵌張2対子+嵌張2対子',      cat:'pair'},
    {p:[0,0,1,1,2,3,3], w:6,n:'2対子+両面+対子',           cat:'pair'},
    {p:[0,0,2,4,4,5,5], w:6,n:'嵌張対子+カンチャン+2対子', cat:'pair'},
    {p:[0,0,1,2,2,3,3], w:6,n:'対子+順子+2対子',           cat:'pair'},
    // 刻子絡み
    {p:[0,0,0,1,1,2,2], w:5,n:'刻子+2連続対子',            cat:'kotsu'},
    {p:[0,0,0,2,2,4,4], w:5,n:'刻子+嵌張2対子',            cat:'kotsu'},
    {p:[0,0,0,1,2,3,3], w:5,n:'刻子+両面+対子',            cat:'kotsu'},
    {p:[0,1,2,3,3,3,4], w:4,n:'順子+刻子+隣接',            cat:'kotsu'},
    {p:[0,0,0,1,2,2,4], w:5,n:'刻子+順子+嵌張対子',        cat:'kotsu'},
    // 連続系
    {p:[0,1,2,3,4,5,6], w:2,n:'7連続',                     cat:'seq'},
    {p:[0,1,2,3,3,4,5], w:5,n:'順子+対子+順子',            cat:'seq'},
    {p:[0,0,1,2,3,4,5], w:4,n:'対子+6連',                  cat:'seq'},
    {p:[0,1,2,3,4,5,5], w:4,n:'6連+対子',                  cat:'seq'},
    {p:[0,1,2,4,5,5,6], w:4,n:'順子+対子+両面',            cat:'seq'},
    // 複合
    {p:[0,0,1,1,2,4,4], w:6,n:'2対子+嵌張+嵌張対子',      cat:'mix'},
    {p:[0,0,2,2,4,5,5], w:6,n:'嵌張2対子+カンチャン+2対子', cat:'mix'},
    {p:[0,1,1,2,4,4,5], w:5,n:'対子+嵌張+嵌張2対子+隣接', cat:'mix'},
    {p:[0,0,1,2,4,4,5], w:5,n:'対子+順子+嵌張対子+隣接',  cat:'mix'},
    {p:[0,1,3,3,3,5,6], w:4,n:'嵌張+刻子+両面',           cat:'mix'},
    {p:[0,0,1,1,2,2,4], w:6,n:'3連続対子+嵌張',            cat:'mix'},
    {p:[0,2,2,3,3,5,5], w:6,n:'嵌張対子+連続対子+嵌張対子', cat:'mix'},
  ],

  // ── 8枚 ────────────────────────────────────────────────────
  8:[
    // ★ 4対子・3対子+搭子
    {p:[0,0,1,1,2,2,3,3], w:7,n:'4連続対子(清一七対子候補)', cat:'pair'},
    {p:[0,0,2,2,4,4,6,6], w:6,n:'4カンチャン対子',          cat:'pair'},
    {p:[0,0,1,1,3,3,4,4], w:7,n:'2対子+嵌張+2対子',         cat:'pair'},
    {p:[0,0,2,2,3,3,5,5], w:6,n:'嵌張2対子+連続2対子+嵌張', cat:'pair'},
    {p:[0,0,1,1,2,2,4,4], w:6,n:'3連続対子+嵌張2対子',      cat:'pair'},
    {p:[0,1,1,2,2,3,3,4], w:6,n:'3連続対子+両端2',          cat:'pair'},
    {p:[0,0,1,1,2,2,3,5], w:6,n:'3連続対子+嵌張',           cat:'pair'},
    {p:[0,0,1,1,3,3,5,5], w:6,n:'2対子+2嵌張2対子',         cat:'pair'},
    {p:[0,0,2,2,4,4,5,6], w:5,n:'3カンチャン対子+両面',     cat:'pair'},
    {p:[0,0,1,1,2,3,3,4], w:5,n:'2対子+両面+対子+隣接',     cat:'pair'},
    // 刻子絡み
    {p:[0,0,0,1,1,2,2,3], w:5,n:'刻子+3連続対子',           cat:'kotsu'},
    {p:[0,0,0,2,2,4,4,6], w:5,n:'刻子+3カンチャン対子',     cat:'kotsu'},
    {p:[0,0,0,1,2,3,4,4], w:4,n:'刻子+4連+対子',            cat:'kotsu'},
    {p:[0,0,1,1,1,2,3,4], w:5,n:'2対子+刻子+両面',          cat:'kotsu'},
    {p:[0,0,0,0,1,1,2,2], w:3,n:'槓子+2連続対子',           cat:'kotsu'},
    // 連続系
    {p:[0,1,2,3,4,5,6,7], w:2,n:'8連続',                    cat:'seq'},
    {p:[0,1,2,3,3,4,5,6], w:4,n:'順子+対子+順子2',          cat:'seq'},
    {p:[0,0,1,2,3,4,5,5], w:4,n:'対子+5連+対子',            cat:'seq'},
    // 複合
    {p:[0,0,1,1,2,2,4,5], w:6,n:'3連続対子+両面',           cat:'mix'},
    {p:[0,1,2,2,3,3,5,5], w:5,n:'順子+2対子+嵌張2対子',     cat:'mix'},
    {p:[0,0,2,2,3,4,4,6], w:5,n:'嵌張2対子+順子+嵌張対子', cat:'mix'},
    {p:[0,0,1,3,3,5,5,6], w:5,n:'対子+嵌張2対子+嵌張2対子+隣接', cat:'mix'},
  ],

  // ── 9枚 ────────────────────────────────────────────────────
  9:[
    // 4〜5対子系
    {p:[0,0,1,1,2,2,3,3,4], w:6,n:'4連続対子+隣接',         cat:'pair'},
    {p:[0,0,1,1,2,2,4,4,5], w:6,n:'3連続対子+嵌張2対子+隣接', cat:'pair'},
    {p:[0,0,2,2,4,4,6,6,7], w:5,n:'4カンチャン対子+隣接',   cat:'pair'},
    {p:[0,1,1,2,2,3,3,4,4], w:6,n:'4連続対子+両端',         cat:'pair'},
    {p:[0,0,1,1,3,3,4,4,6], w:5,n:'2対子+嵌張2対子+嵌張対子', cat:'pair'},
    // 刻子絡み
    {p:[0,0,0,1,1,2,2,3,3], w:4,n:'刻子+4連続対子',         cat:'kotsu'},
    {p:[0,0,0,2,2,4,4,5,5], w:4,n:'刻子+4カンチャン対子',   cat:'kotsu'},
    // 連続系
    {p:[0,1,2,3,4,5,6,7,8], w:2,n:'1-9全連続',              cat:'seq'},
    {p:[0,1,2,3,3,4,5,6,7], w:4,n:'順子+対子+順子+両面',   cat:'seq'},
    {p:[0,0,1,2,3,4,5,6,6], w:4,n:'対子+5連+対子',          cat:'seq'},
    // 複合
    {p:[0,0,1,1,2,2,4,5,5], w:5,n:'3連続対子+嵌張+対子',   cat:'mix'},
    {p:[0,1,1,3,3,5,5,6,6], w:5,n:'3嵌張2対子+連続2対子',  cat:'mix'},
    {p:[0,0,2,2,3,3,5,5,6], w:5,n:'嵌張2対子+連続2対子+嵌張+隣接', cat:'mix'},
  ],
};

// ═══════════════════════════════════════════════════════════════
//  スーツ配分パターン [man, pin, sou] 合計14, 各0 or 3以上
//  { d: 配分, w: 重み }
// ═══════════════════════════════════════════════════════════════
// 多対子パターンが出やすいよう7〜9枚スーツを増量
const DISTRIBUTIONS = [
  // ── 3スーツ (各3以上, 合計14) ──
  {d:[3,5,6],w:4},{d:[3,6,5],w:4},{d:[5,3,6],w:4},{d:[5,6,3],w:4},{d:[6,3,5],w:4},{d:[6,5,3],w:4},
  {d:[4,4,6],w:5},{d:[4,6,4],w:5},{d:[6,4,4],w:5},
  {d:[4,5,5],w:5},{d:[5,4,5],w:5},{d:[5,5,4],w:5},
  {d:[3,4,7],w:5},{d:[3,7,4],w:5},{d:[4,3,7],w:5},{d:[4,7,3],w:5},{d:[7,3,4],w:5},{d:[7,4,3],w:5},
  {d:[3,3,8],w:4},{d:[3,8,3],w:4},{d:[8,3,3],w:4},
  {d:[3,5,6],w:4},{d:[4,4,6],w:5},  // 頻出調整
  // ── 2スーツ (各0 or 5以上, 合計14) ──
  {d:[7,7,0],w:6},{d:[7,0,7],w:6},{d:[0,7,7],w:6},
  {d:[6,8,0],w:5},{d:[8,6,0],w:5},{d:[0,6,8],w:5},{d:[0,8,6],w:5},{d:[6,0,8],w:5},{d:[8,0,6],w:5},
  {d:[5,9,0],w:5},{d:[9,5,0],w:5},{d:[0,5,9],w:5},{d:[0,9,5],w:5},{d:[5,0,9],w:5},{d:[9,0,5],w:5},
  {d:[6,8,0],w:5},{d:[7,7,0],w:6}, // 頻出調整
  // ── 1スーツ集中 (9枚以上は後で複数スーツに振るが, 単一で9枚の場合) ──
  // ※ 合計14なので1スーツ最大9枚 → 残りは別スーツ必要のため純単色不可
];


  // 色の枚数配分。group ごとに出現率を決め、その中では均等に選ぶ。
  //  three: 3色（各3枚以上） / two: 2色 / float: 1色が浮き牌1枚だけ
  const DIST_GROUPS = [
    // 3枚だけの色（ほぼ面子確定で考えなくてよい）は簡単になりやすいので少なめ
    { w: 60, list: [[4,4,6],[4,4,6],[4,4,6],[4,5,5],[4,5,5],[4,5,5],[3,5,6],[3,4,7]] },
    { w: 25, list: [[7,7],[6,8],[5,9]] },
    { w: 15, list: [[1,6,7],[1,5,8],[1,4,9]] },
  ];
  const QUAD_RATE = 0.05;
  const NATURAL_RATE = 0.3;     // 実戦寄り（配牌からツモ・打牌を進めた手）の割合
  const SPLIT_RATE = 0.5;
  const SPLITS = { 6: [[3, 3]], 7: [[3, 4]], 8: [[4, 4], [3, 5]], 9: [[4, 5], [3, 6]] };      // 同じ牌4枚の手を残す割合
  const ISOLATED_MARGIN = 2;   // 浮き牌を切るのが正解のとき、他の打牌との差がこの枚数以内なら出題
  // 2番目に良い打牌の受け入れが、最善の何割以上あれば「迷う問題」とみなすか
  const CLOSE_RATIO = { 0: 0.4, 1: 0.4 };
  const MIN_OPTIONS = { 0: 2, 1: 3 }; // 向聴を保つ打牌が最低何種類あるか

  const rnd = n => Math.floor(Math.random() * n);
  function weightedPick(arr) {
    const total = arr.reduce((s, x) => s + x.w, 0);
    let r = Math.random() * total;
    for (const x of arr) { r -= x.w; if (r <= 0) return x; }
    return arr[arr.length - 1];
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // 対子系の形は出やすく設定されているので、全体の自然さのために重みを下げる
  const CAT_FACTOR = { pair: 0.15, kotsu: 0.5, seq: 1, mix: 1, float: 1 };
  for (const k in SP) for (const pt of SP[k]) pt.w = pt.w * (CAT_FACTOR[pt.cat] || 1);

  function buildCandidate(group) {
    group = group || weightedPick(DIST_GROUPS);
    const sizes = group.list[rnd(group.list.length)];
    const suits = shuffle([0, 1, 2]);
    const hand = [], suitPats = [];
    sizes.forEach((count, i) => {
      const s = suits[i];
      // 6枚以上の色は、半分の確率で2つの形を組み合わせて作る（形のバリエーションを増やす）
      const split = count >= 6 && Math.random() < SPLIT_RATE ? SPLITS[count][rnd(SPLITS[count].length)] : [count];
      const names = [];
      let cat = null;
      for (const size of split) {
        const pat = weightedPick(SP[size]);
        const base = rnd(9 - Math.max(...pat.p));
        pat.p.forEach(o => hand.push(s * 9 + base + o));
        names.push(pat.n);
        cat = split.length > 1 ? 'mix' : pat.cat;
      }
      suitPats.push({ suit: s, count, name: names.join('＋'), cat });
    });
    suitPats.sort((a, b) => a.suit - b.suit);
    return { hand: hand.sort((a, b) => a - b), suitPats };
  }

  // 問題として使えるか（使えるなら簡易解析を返す）
  // natural: 実戦寄りの手（4枚持ち・七対子も自然に出たものは許す）
  function check(hand, target, natural) {
    const c = E.countsOf(hand);
    if (c.some(v => v > 4)) return null;
    if (!natural && c.some(v => v === 4) && Math.random() >= QUAD_RATE) return null;
    if (E.shanten(c) === -1) return null; // すでに和了形の手は出さない
    if (E.bestDiscardShanten(c) !== target) return null;
    const an = E.analyze(hand);
    const good = an.results.filter(r => r.isGood);
    // 選択肢が少ない問題・答えが明らかな問題は除外
    if (good.length < MIN_OPTIONS[target]) return null;
    const vals = good.map(r => r.total).sort((a, b) => b - a);
    if (vals[0] - vals[vals.length - 1] < 2) return null;   // どれを切ってもほぼ同じ
    if (vals[1] < vals[0] * CLOSE_RATIO[target]) return null; // 2番手が大差で劣る
    // 浮き牌を切るだけで済む問題は除外（ターツを払う方が正解、または僅差の場合のみ残す）
    const iso = good.filter(r => E.isIsolated(c, r.tile));
    const non = good.filter(r => !E.isIsolated(c, r.tile));
    if (iso.length) {
      if (!non.length) return null;
      const bestIso = Math.max(...iso.map(r => r.total));
      const bestNon = Math.max(...non.map(r => r.total));
      if (bestIso - bestNon > ISOLATED_MARGIN) return null;
      // 最善が浮き牌切りだけ、という問題も出さない（浮き牌を残してターツを払うのが正解の問題に絞る）
      if (bestIso > bestNon) return null;
    }
    // 七対子が絡んで正解が変わる手は通常練習では出さない（一般形の練習に絞る）
    if (!natural && E.chiitoiShanten(c) <= target + 1 && chiitoiMatters(c, an)) return null;
    return an;
  }

  function chiitoiMatters(c, an) {
    for (const r of an.results) {
      c[r.tile]--;
      const s = E.normalShanten(c);
      let total = 0;
      if (s === r.shanten) {
        for (let t = 0; t < 34; t++) {
          if (c[t] + (t === r.tile ? 1 : 0) >= 4) continue;
          c[t]++; if (E.normalShanten(c) < s) total += 4 - (c[t] - 1 + (t === r.tile ? 1 : 0)); c[t]--;
        }
      }
      c[r.tile]++;
      if (s !== r.shanten || total !== r.total) return true;
    }
    return false;
  }

  // 形の署名（色と位置を無視した形）。直近に出た形と同じ問題を避けるのに使う
  function signature(hand) {
    const c = E.countsOf(hand);
    const parts = [];
    for (let s = 0; s < 3; s++) {
      const a = c.slice(s * 9, s * 9 + 9);
      let i = 0, j = 8;
      while (i < 9 && !a[i]) i++;
      while (j >= 0 && !a[j]) j--;
      if (i <= j) parts.push(a.slice(i, j + 1).join(''));
    }
    return parts.sort().join('|');
  }

  // 実戦寄りの手：字牌を除いた108枚の山から配牌13枚を取り、
  // ツモ → 打牌（基本は受け入れ最大、ときどき別の打牌）を繰り返して、目標の向聴数に届いた時点の14枚を使う
  function buildNatural(target) {
    const wall = [];
    for (let t = 0; t < 27; t++) for (let k = 0; k < 4; k++) wall.push(t);
    shuffle(wall);
    const hand = wall.splice(0, 13);
    for (let step = 0; step < 18 && wall.length; step++) {
      hand.push(wall.pop());
      const c = E.countsOf(hand);
      if (E.shanten(c) === -1) return null;
      const best = E.bestDiscardShanten(c);
      if (best === target) return hand.sort((a, b) => a - b);
      if (best < target) return null;
      const good = E.analyze(hand).results.filter(r => r.isGood);
      let pick;
      if (Math.random() < 0.8) {
        const mx = Math.max(...good.map(r => r.total));
        const top = good.filter(r => r.total === mx);
        pick = top[rnd(top.length)].tile;
      } else {
        pick = good[rnd(good.length)].tile;
      }
      hand.splice(hand.indexOf(pick), 1);
    }
    return null;
  }

  // opts.recent: 直近に出した形の署名（Set）。同じ形は出さない
  function generate(target, opts) {
    const recent = (opts && opts.recent) || null;
    // 3割は実戦寄りの手
    if (Math.random() < NATURAL_RATE) {
      for (let i = 0; i < 3000; i++) {
        const hand = buildNatural(target);
        if (!hand) continue;
        if (recent && recent.has(signature(hand))) continue;
        if (check(hand, target, true)) {
          return { hand, suitPats: [], natural: true, analysis: E.analyze(hand, { withShape: true }) };
        }
      }
    }
    // 形パターンから組み立てる。先に配分のグループを決め、その中で作り直す
    // （浮き牌入りの配分は、テンパイ問題では浮き牌切りが答えになりやすいので使わない）
    let group = weightedPick(DIST_GROUPS);
    if (target === 0 && group === DIST_GROUPS[2]) group = weightedPick(DIST_GROUPS.slice(0, 2));
    for (let i = 0; i < 20000; i++) {
      const cand = buildCandidate(group);
      if (recent && recent.has(signature(cand.hand))) continue;
      if (check(cand.hand, target)) {
        return { hand: cand.hand, suitPats: cand.suitPats, analysis: E.analyze(cand.hand, { withShape: true }) };
      }
    }
    return null;
  }

  const api = { generate, buildCandidate, buildNatural, check, signature, SP, DIST_GROUPS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NormalGenerator = api;
})(typeof window !== 'undefined' ? window : globalThis);
