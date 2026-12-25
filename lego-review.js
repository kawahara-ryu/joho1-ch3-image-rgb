/**
 * LEGO Review & Guide Plugin (lego-review.js) v3.0（ユニバーサル＋3ステップ並走ガイド対応版）
 * 1行 <script src="./lego-review.js"></script> を追加するだけで以下4機能を自動マウント：
 *  A. 誤答リベンジ復習ループ ＆ 弱点タグ診断カルテ（全問撃破で「★リベンジ完全制覇」ゴールド認定）
 *     - #quiz-list / #quiz-area / #ls-q-list（lego-suite動的モーダル） / #mock-questions-list 対応
 *  B. 🔰 ゼロからガイドモード（独自ガイドや LegoSuite が無いアプリにのみ自動挿入・二重表示防止）
 *  C. ✨ クリア紙吹雪（#screen-clear / #clear-screen / #screen-result / #result-screen 対応）
 *     ＆ 看板バナーのクリア済スタンプ演出
 *  D. 🐣 共通テスト演習「3ステップ並走ガイドモード」（ON/OFF切替式・localStorage保存）
 *     - ① 📍 見る場所光リング誘導
 *     - ② 💡 段階ヒント (1/2 基本の型 → 2/2 この問の着眼点)
 *     - ③ ✂️ 50:50 絞込＆消去理由（正解二重確認ガードで誤消去ゼロ）
 *     - 🔍 引っかけ語強調 ＆ 🎯 1問集中切替（LegoDeepLearn 搭載時は重複防止で自動譲歩）
 *
 * ※ transform: scale() 脈動は不使用（box-shadowのみ）
 * ※ 合字防止CSSを先頭に必須記載
 * ※ MutationObserver 再入ガード完備
 */
(function () {
    'use strict';

    if (window.LegoReview) return;

    const QUIZ_CONTAINER_SEL = '#quiz-list, #quiz-area, #ls-q-list, #mock-questions-list';
    const QUIZ_CARD_SEL = '.quiz-card, .q-card, .exam-card, .ls-q-card, .mock-q-card';
    const OPT_BTN_SEL = 'button.opt-btn, .ls-opt-btn, .quiz-opt, .q-opts button, .quiz-opts button, .choices button';
    const CLEAR_SCREEN_SEL = '#screen-clear, #clear-screen, #screen-result, #result-screen';

    const CSS = `
*, *::before, *::after {
    font-variant-ligatures: none !important;
    font-feature-settings: "liga" 0, "calt" 0 !important;
}
/* 🔰 ゼロからガイドバー（通常フロー配置で他UIを隠さない） */
.lego-guide-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    background: linear-gradient(90deg, #0B193C, #172554);
    border: 2px solid #38BDF8;
    border-radius: 10px;
    padding: 7px 11px;
    margin: 0 0 10px 0;
    color: #F8FAFC;
    font-size: 0.80rem;
    line-height: 1.4;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
    font-family: 'Segoe UI', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
}
.lego-guide-bar.is-collapsed .lego-guide-text { display: none; }
.lego-guide-left { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 180px; }
.lego-guide-pill {
    background: #FACC15;
    color: #050B18;
    font-weight: 900;
    font-size: 0.72rem;
    padding: 2px 8px;
    border-radius: 999px;
    white-space: nowrap;
}
.lego-guide-text { color: #E0F2FE; font-weight: 700; }
.lego-guide-toggle {
    background: #1E293B;
    color: #FEF08A;
    border: 1.5px solid #FACC15;
    border-radius: 6px;
    padding: 3px 9px;
    font-size: 0.72rem;
    font-weight: 900;
    cursor: pointer;
    white-space: nowrap;
}
.lego-guide-toggle:hover { background: #334155; }

/* 光リング誘導（box-shadowのみ・transform: scale不使用） */
@keyframes legoGuideRing {
    0% { box-shadow: 0 0 0 0 rgba(250, 204, 21, 0.75); }
    70% { box-shadow: 0 0 0 7px rgba(250, 204, 21, 0); }
    100% { box-shadow: 0 0 0 0 rgba(250, 204, 21, 0); }
}
.lego-guide-ring {
    outline: 2px solid #FACC15 !important;
    outline-offset: 2px;
    animation: legoGuideRing 1.6s ease-out infinite;
}

/* 🔥 誤答リベンジ復習パネル */
.lego-revenge-panel {
    margin: 14px 0 8px 0;
    background: #0F172A;
    border: 2px solid #F97316;
    border-radius: 12px;
    padding: 12px 14px;
    color: #F8FAFC;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
    font-family: 'Segoe UI', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
}
.lego-revenge-panel.is-complete {
    border-color: #FACC15;
    background: linear-gradient(135deg, #1E1B4B, #422006);
}
.lego-rv-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 8px;
}
.lego-rv-title { font-size: 0.92rem; font-weight: 900; color: #FDBA74; }
.lego-revenge-panel.is-complete .lego-rv-title { color: #FEF08A; }
.lego-rv-tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 8px 0; }
.lego-rv-tag {
    background: rgba(249, 115, 22, 0.18);
    border: 1px solid #FB923C;
    color: #FED7AA;
    font-size: 0.72rem;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: 999px;
}
.lego-rv-advice {
    background: rgba(15, 23, 42, 0.7);
    border-left: 3px solid #FACC15;
    padding: 6px 10px;
    border-radius: 4px;
    font-size: 0.78rem;
    color: #FEF9C3;
    margin-bottom: 10px;
}
.lego-rv-btn {
    background: linear-gradient(135deg, #F97316, #EA580C);
    color: #FFF;
    border: 2px solid #FED7AA;
    border-radius: 8px;
    padding: 8px 16px;
    font-weight: 900;
    font-size: 0.84rem;
    cursor: pointer;
}
.lego-rv-btn:hover { filter: brightness(1.08); }
.lego-rv-card {
    margin-top: 10px;
    background: #020617;
    border: 2px solid #38BDF8;
    border-radius: 10px;
    padding: 11px 12px;
}
.lego-rv-qhead { font-size: 0.78rem; color: #38BDF8; font-weight: 900; margin-bottom: 4px; }
.lego-rv-qtext { font-size: 0.88rem; color: #F8FAFC; font-weight: 700; margin-bottom: 8px; line-height: 1.5; }
.lego-rv-opts { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 7px; }
.lego-rv-opt {
    background: #1E293B;
    color: #F8FAFC;
    border: 1.5px solid #64748B;
    border-radius: 8px;
    padding: 8px 10px;
    font-size: 0.82rem;
    font-weight: 700;
    text-align: left;
    cursor: pointer;
}
.lego-rv-opt:hover:not(:disabled) { border-color: #FACC15; background: #334155; }
.lego-rv-opt.correct { background: #14532D; border-color: #22C55E; color: #DCFCE7; }
.lego-rv-opt.wrong { background: #7F1D1D; border-color: #EF4444; color: #FEE2E2; }
.lego-rv-exp {
    margin-top: 8px;
    padding: 8px 10px;
    border-radius: 6px;
    font-size: 0.80rem;
    line-height: 1.45;
    background: #0B193C;
    border-left: 3px solid #22C55E;
    color: #E2E8F0;
}
.lego-rv-exp.miss { border-left-color: #EF4444; }

/* 🏆 ゴールド完全制覇バッジ（クリア画面用） */
.lego-gold-ribbon {
    margin: 10px auto 6px auto;
    padding: 8px 14px;
    border-radius: 10px;
    background: linear-gradient(135deg, #FEF08A, #F59E0B);
    color: #050B18;
    border: 2px solid #FFFBEB;
    font-weight: 900;
    font-size: 0.86rem;
    text-align: center;
    box-shadow: 0 4px 14px rgba(245, 158, 11, 0.45);
}

/* 看板バナー上のクリア済スタンプ */
.hero-banner-wrap { position: relative; }
.lego-clear-stamp {
    position: absolute;
    right: 10px;
    bottom: 10px;
    background: #DC2626;
    color: #FEF08A;
    border: 3px double #FEF08A;
    border-radius: 50%;
    width: 68px;
    height: 68px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    font-weight: 900;
    font-size: 0.68rem;
    line-height: 1.1;
    transform: rotate(-12deg);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
    pointer-events: none;
}

/* 🐣 共通テスト演習：3ステップ並走ガイドモード (v3.0) */
.lego-cg-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    background: linear-gradient(135deg, #172554, #1E1B4B);
    border: 2px solid #FACC15;
    border-radius: 12px;
    padding: 8px 12px;
    margin: 0 0 12px 0;
    color: #F8FAFC;
    font-family: 'Segoe UI', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
}
.lego-cg-bar.is-on {
    background: linear-gradient(135deg, #064E3B, #1E3A8A);
    border-color: #4ADE80;
    box-shadow: 0 0 0 2px rgba(74, 222, 128, 0.3), 0 6px 16px rgba(0, 0, 0, 0.4);
}
.lego-cg-bar-left {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    flex: 1;
    min-width: 210px;
}
.lego-cg-master-btn {
    background: linear-gradient(135deg, #FACC15, #F59E0B);
    color: #050B18;
    border: 2px solid #FEF9C3;
    border-radius: 999px;
    padding: 6px 14px;
    font-weight: 900;
    font-size: 0.80rem;
    cursor: pointer;
    white-space: nowrap;
}
.lego-cg-master-btn:hover { filter: brightness(1.06); }
.lego-cg-bar.is-on .lego-cg-master-btn {
    background: linear-gradient(135deg, #4ADE80, #10B981);
    color: #022C22;
    border-color: #DCFCE7;
}
.lego-cg-bar-note {
    font-size: 0.74rem;
    color: #E0F2FE;
    font-weight: 700;
    line-height: 1.35;
}
.lego-cg-bar-tools {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
}
.lego-cg-tool-btn {
    background: #0F172A;
    color: #E2E8F0;
    border: 1.5px solid #64748B;
    border-radius: 8px;
    padding: 5px 10px;
    font-size: 0.74rem;
    font-weight: 800;
    cursor: pointer;
    white-space: nowrap;
}
.lego-cg-tool-btn:hover { border-color: #FACC15; color: #FEF08A; }
.lego-cg-tool-btn.active {
    background: #1D4ED8;
    border-color: #93C5FD;
    color: #FFFFFF;
}
.lego-cg-panel {
    margin: 8px 0 10px 0;
    background: linear-gradient(180deg, #0B193C, #0F172A);
    border: 2px solid #38BDF8;
    border-radius: 10px;
    padding: 8px 10px;
    color: #F8FAFC;
    font-family: 'Segoe UI', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
}
.lego-cg-panel-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 6px;
    font-size: 0.76rem;
    font-weight: 900;
    color: #7DD3FC;
}
.lego-cg-step-btns {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}
.lego-cg-step-btn {
    background: #1E293B;
    color: #FEF08A;
    border: 1.5px solid #FACC15;
    border-radius: 8px;
    padding: 5px 10px;
    font-size: 0.75rem;
    font-weight: 900;
    cursor: pointer;
    line-height: 1.25;
}
.lego-cg-step-btn:hover:not(:disabled) { background: #334155; }
.lego-cg-step-btn.cyan {
    border-color: #38BDF8;
    color: #E0F2FE;
}
.lego-cg-step-btn.pink {
    border-color: #F472B6;
    color: #FCE7F3;
}
.lego-cg-step-btn.active {
    background: #1E3A8A;
    border-color: #93C5FD;
    color: #FFFFFF;
}
.lego-cg-step-btn.used,
.lego-cg-step-btn:disabled {
    opacity: 0.68;
    cursor: default;
}
.lego-cg-msg {
    margin-top: 7px;
    padding: 6px 9px;
    border-radius: 7px;
    font-size: 0.77rem;
    line-height: 1.48;
    background: rgba(15, 23, 42, 0.9);
    color: #F1F5F9;
    border-left: 3px solid #38BDF8;
}
.lego-cg-msg.hint { border-left-color: #FACC15; }
.lego-cg-msg.elim { border-left-color: #F472B6; }
.lego-cg-tag {
    display: inline-block;
    background: #FACC15;
    color: #050B18;
    font-weight: 900;
    font-size: 0.68rem;
    padding: 1px 6px;
    border-radius: 999px;
    margin-right: 5px;
    vertical-align: middle;
}
.lego-cg-tag.step2 { background: #38BDF8; color: #050B18; }
.lego-cg-tag.elim { background: #F472B6; color: #050B18; }
.lego-cg-elim-list {
    list-style: none;
    margin: 5px 0 3px 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
}
.lego-cg-elim-list li {
    background: rgba(244, 114, 182, 0.12);
    border: 1px solid rgba(244, 114, 182, 0.35);
    border-radius: 6px;
    padding: 4px 8px;
    font-size: 0.75rem;
    line-height: 1.4;
}
.lego-cg-cut,
.lego-cg-cut > button.opt-btn,
.lego-cg-cut > .quiz-opt,
.lego-cg-cut > .ls-opt-btn {
    opacity: 0.42 !important;
    text-decoration: line-through !important;
    filter: grayscale(0.65);
}
button.lego-cg-cut {
    opacity: 0.42 !important;
    text-decoration: line-through !important;
    filter: grayscale(0.65);
}
.lego-cg-hide-legacy { display: none !important; }
mark.lego-cg-trap {
    background: rgba(250, 204, 21, 0.32);
    color: #FEF08A;
    border-bottom: 2px solid #FACC15;
    padding: 0 2px;
    border-radius: 3px;
    font-weight: 900;
}
.lego-cg-focus-hidden { display: none !important; }
.lego-cg-focus-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    background: #0F172A;
    border: 1.5px solid #38BDF8;
    border-radius: 10px;
    padding: 7px 12px;
    margin: 0 0 10px 0;
    color: #E0F2FE;
    font-size: 0.80rem;
    font-weight: 900;
}
.lego-cg-manual-wrap {
    display: flex;
    align-items: stretch;
    gap: 5px;
    width: 100%;
}
.lego-cg-manual-wrap > button:first-child { flex: 1; min-width: 0; }
.lego-cg-manual-cut {
    flex: 0 0 auto;
    background: #1E293B;
    color: #E2E8F0;
    border: 1.5px solid #475569;
    border-radius: 8px;
    padding: 0 9px;
    cursor: pointer;
    font-size: 0.82rem;
}
.lego-cg-manual-cut.active {
    background: #9D174D;
    border-color: #F9A8D4;
    color: #FFFFFF;
}
/* 🔍 共通テスト演習SVGの特大クッキリ表示 ＆ ワンタップ拡大モーダル (v3.2) */
.quiz-visual svg,
.q-visual svg,
.ls-visual svg {
    width: 100% !important;
    max-width: 720px !important;
    height: auto !important;
    display: block !important;
    margin: 0 auto !important;
    cursor: zoom-in;
}
.lego-svg-zoom-bg {
    position: fixed;
    inset: 0;
    z-index: 9990;
    background: rgba(2, 6, 23, 0.88);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
}
.lego-svg-zoom-card {
    width: min(94vw, 960px);
    max-height: 90vh;
    overflow: auto;
    background: #0B1224;
    border: 2.5px solid #FACC15;
    border-radius: 14px;
    padding: 12px 14px 16px 14px;
    box-shadow: 0 18px 50px rgba(0, 0, 0, 0.7);
}
.lego-svg-zoom-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 10px;
    color: #FEF08A;
    font-size: 0.86rem;
    font-weight: 900;
    font-family: 'Segoe UI', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
}
.lego-svg-zoom-close {
    background: #DC2626;
    color: #FFFFFF;
    border: 1.5px solid #FCA5A5;
    border-radius: 8px;
    padding: 5px 12px;
    font-size: 0.8rem;
    font-weight: 900;
    cursor: pointer;
    white-space: nowrap;
}
.lego-svg-zoom-close:hover { filter: brightness(1.1); }
.lego-svg-zoom-body svg {
    width: 100% !important;
    max-width: 100% !important;
    height: auto !important;
    display: block !important;
    margin: 0 auto !important;
}

/* 📊 共通テスト模試クオリティ資料コンポーネント (v3.3) */
.mock-vis-wrap {
    text-align: left;
    background: #071022;
    border: 1.5px solid #334155;
    border-radius: 10px;
    padding: 9px 10px;
    color: #E2E8F0;
    font-family: 'BIZ UDPGothic', 'Segoe UI', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
    line-height: 1.45;
    width: 100%;
    box-sizing: border-box;
}
.mock-vis-cap {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.78rem;
    font-weight: 900;
    color: #FEF08A;
    border-left: 3.5px solid #38BDF8;
    padding-left: 7px;
    margin: 0 0 7px 0;
}
.mock-vis-dual {
    display: grid;
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
    gap: 9px;
    align-items: stretch;
}
.mock-vis-dual > * { min-width: 0; }
.mock-vis-dual svg {
    width: 100% !important;
    max-width: 100% !important;
    height: auto !important;
}
.mock-dncl {
    background: #0B152B;
    border: 1.2px solid #475569;
    border-radius: 8px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
}
.mock-dncl-head {
    background: #1E293B;
    color: #7DD3FC;
    font-size: 0.72rem;
    font-weight: 800;
    padding: 4px 8px;
    border-bottom: 1px solid #334155;
}
.mock-dncl-body {
    margin: 0;
    padding: 7px 9px;
    font-family: 'BIZ UDGothic', 'Consolas', 'MS Gothic', monospace;
    font-size: 0.80rem;
    line-height: 1.62;
    color: #F1F5F9;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    text-align: left;
}
.mock-dncl-body .mock-ln {
    display: inline-block;
    min-width: 20px;
    color: #64748B;
    font-weight: 700;
    margin-right: 6px;
    user-select: none;
}
.mock-dncl-body .kw { color: #7DD3FC; font-weight: 800; }
.mock-dncl-body .num { color: #FDE047; font-weight: 800; }
.mock-dncl-body .str { color: #86EFAC; font-weight: 700; }
.mock-dncl-body .cmt { color: #94A3B8; font-size: 0.74rem; }
.mock-dncl-body .blank {
    display: inline-block;
    background: rgba(250, 204, 21, 0.18);
    border: 1.5px solid #FACC15;
    color: #FEF08A;
    font-weight: 900;
    border-radius: 4px;
    padding: 0 6px;
    line-height: 1.3;
    margin: 0 1px;
}
.mock-tbl-box {
    background: #0B152B;
    border: 1.2px solid #475569;
    border-radius: 8px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
}
.mock-tbl-head {
    background: #1E293B;
    color: #FDE047;
    font-size: 0.72rem;
    font-weight: 800;
    padding: 4px 8px;
    border-bottom: 1px solid #334155;
}
.mock-tbl {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.77rem;
    color: #F1F5F9;
    margin: 0;
}
.mock-tbl th, .mock-tbl td {
    border: 1px solid #334155;
    padding: 5px 6px;
    text-align: center;
    vertical-align: middle;
}
.mock-tbl th {
    background: #0F172A;
    color: #BAE6FD;
    font-weight: 800;
    font-size: 0.73rem;
}
.mock-tbl tr:nth-child(even) td { background: rgba(30, 41, 59, 0.45); }
.mock-tbl td.q-blank {
    background: rgba(250, 204, 21, 0.16) !important;
    color: #FEF08A;
    font-weight: 900;
    border-color: #CA8A04;
}
.mock-tbl td.ok-mark { color: #86EFAC; font-weight: 900; }
.mock-tbl td.ng-mark { color: #FDA4AF; font-weight: 900; }
.mock-vis-svg-box {
    background: #0B152B;
    border: 1.2px solid #475569;
    border-radius: 8px;
    padding: 6px;
    display: flex;
    flex-direction: column;
    justify-content: center;
}
.mock-vis-svg-box svg {
    border-radius: 4px;
}
.mock-vis-note {
    margin-top: 6px;
    font-size: 0.72rem;
    color: #CBD5E1;
    background: rgba(30, 41, 59, 0.65);
    border-left: 3px solid #FACC15;
    padding: 4px 8px;
    border-radius: 4px;
}
@media (max-width: 680px) {
    .mock-vis-dual { grid-template-columns: 1fr; }
    .mock-dncl-body { font-size: 0.74rem; line-height: 1.5; }
    .mock-tbl { font-size: 0.72rem; }
    .mock-tbl th, .mock-tbl td { padding: 4px 4px; }
}
/* ✨ v4.0: ①行指差し＆表メモ入力 ②DNCL日本語ルビ ③自動オープン ④自信度 ⑤計算メモ＆蛍光ペン ⑥納得カード */
.mock-code-line {
    display: block;
    padding: 1px 4px;
    border-left: 3px solid transparent;
    border-radius: 3px;
    cursor: pointer;
    transition: background 0.12s;
}
.mock-code-line:hover { background: rgba(56, 189, 248, 0.12); }
.mock-code-line.is-pointed {
    background: rgba(250, 204, 21, 0.18);
    border-left-color: #FACC15;
}
.mock-ruby {
    display: none;
    color: #93C5FD;
    font-family: 'BIZ UDPGothic', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
    font-size: 0.69rem;
    font-weight: 700;
    padding-left: 26px;
    line-height: 1.3;
    margin: 1px 0 3px 0;
}
.mock-dncl.is-ruby-on .mock-ruby { display: block; }
.mock-cell-input {
    width: 100%;
    min-width: 44px;
    max-width: 84px;
    background: rgba(15, 23, 42, 0.9);
    color: #FEF08A;
    border: 1px dashed #FACC15;
    border-radius: 4px;
    padding: 2px 4px;
    font-size: 0.76rem;
    font-weight: 800;
    text-align: center;
    box-sizing: border-box;
}
.mock-cell-input::placeholder { color: #CA8A04; }
.mock-tbl td.q-blank.is-revealed,
.mock-dncl-body .blank.is-revealed {
    background: rgba(34, 197, 94, 0.24) !important;
    border: 1.5px solid #22C55E !important;
    color: #DCFCE7 !important;
    font-weight: 900;
}
.mock-reveal-diff {
    display: block;
    font-size: 0.68rem;
    color: #FDE047;
    margin-top: 1px;
    font-weight: 700;
}
.lego-cg-conf-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 7px;
    padding-top: 6px;
    border-top: 1px dashed #334155;
    font-size: 0.73rem;
    color: #CBD5E1;
    font-weight: 800;
}
.lego-cg-conf-btn {
    background: #1E293B;
    color: #E2E8F0;
    border: 1.5px solid #475569;
    border-radius: 999px;
    padding: 3px 10px;
    font-size: 0.72rem;
    font-weight: 800;
    cursor: pointer;
}
.lego-cg-conf-btn:hover { border-color: #FACC15; }
.lego-cg-conf-btn.active.c-high { background: #14532D; border-color: #4ADE80; color: #DCFCE7; }
.lego-cg-conf-btn.active.c-mid { background: #78350F; border-color: #FACC15; color: #FEF08A; }
.lego-cg-conf-btn.active.c-low { background: #831843; border-color: #F472B6; color: #FCE7F3; }
.lego-cg-memo-wrap {
    margin-top: 7px;
    padding: 6px 8px;
    background: rgba(2, 6, 23, 0.75);
    border: 1px solid #475569;
    border-radius: 7px;
}
.lego-cg-memo {
    width: 100%;
    min-height: 54px;
    resize: vertical;
    background: #0F172A;
    color: #F8FAFC;
    border: 1px solid #64748B;
    border-radius: 5px;
    padding: 5px 8px;
    font-size: 0.78rem;
    font-family: 'BIZ UDGothic', 'Consolas', 'Meiryo', monospace;
    box-sizing: border-box;
}
.lego-cg-memo:focus { outline: 1.5px solid #38BDF8; border-color: #38BDF8; }
mark.lego-cg-trap { cursor: pointer; }
mark.lego-cg-trap.is-pinned {
    background: #FACC15 !important;
    color: #050B18 !important;
    box-shadow: 0 0 0 1px #FEF08A;
}
.lego-cg-lucky-note {
    margin-top: 7px;
    padding: 6px 9px;
    border-radius: 7px;
    background: rgba(244, 114, 182, 0.16);
    border: 1px solid #F472B6;
    color: #FCE7F3;
    font-size: 0.76rem;
    font-weight: 800;
}
.lego-cg-gotit-box {
    margin-top: 8px;
    padding: 7px 10px;
    border-radius: 8px;
    background: rgba(14, 116, 144, 0.18);
    border: 1.5px solid #38BDF8;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 0.76rem;
    color: #E0F2FE;
}
.lego-cg-gotit-btn {
    background: #0284C7;
    color: #FFFFFF;
    border: 1.5px solid #7DD3FC;
    border-radius: 8px;
    padding: 4px 11px;
    font-size: 0.74rem;
    font-weight: 900;
    cursor: pointer;
    white-space: nowrap;
}
.lego-cg-gotit-btn.is-done {
    background: #15803D;
    border-color: #86EFAC;
    color: #DCFCE7;
}
.lego-learned-card {
    margin: 10px auto 6px auto;
    padding: 10px 14px;
    border-radius: 10px;
    background: linear-gradient(135deg, #0F172A, #172554);
    border: 2px solid #38BDF8;
    color: #E0F2FE;
    text-align: left;
    font-family: 'Segoe UI', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
}
.lego-learned-card h4 {
    margin: 0 0 6px 0;
    font-size: 0.86rem;
    color: #FEF08A;
}
.lego-learned-card ul {
    margin: 0;
    padding-left: 18px;
    font-size: 0.78rem;
    line-height: 1.48;
}
@media (max-width: 600px) {
    .lego-cg-bar { padding: 7px 9px; }
    .lego-cg-master-btn { font-size: 0.76rem; padding: 6px 11px; }
    .lego-cg-step-btn { font-size: 0.72rem; padding: 5px 8px; flex: 1 1 auto; text-align: center; }
    .lego-cg-bar-note { font-size: 0.70rem; }
}

/* ======== v5.0: FAB被り根治・拡大ペン・スポットライト・ミニ実験・反証＆1コマ図解 ======== */
.quiz-list, #quiz-list, #quiz-container, .q-list, #ls-q-list {
    padding-bottom: 92px !important;
}
body.lego-fab-docked #nj-fab,
body.lego-fab-docked #lego-calc-fab {
    opacity: 0.42 !important;
    padding: 4px 8px !important;
    font-size: 0.66rem !important;
    bottom: 6px !important;
}
body.lego-fab-docked #nj-fab:hover,
body.lego-fab-docked #lego-calc-fab:hover { opacity: 1 !important; }
body.lego-fab-docked #nj-fab { right: 64px !important; }
body.lego-fab-docked #lego-calc-fab { right: 6px !important; }
@media (max-width: 540px) {
    #nj-fab, #lego-calc-fab {
        padding: 6px 9px !important;
        font-size: 0.70rem !important;
        bottom: 8px !important;
    }
    #nj-fab { right: 86px !important; }
    #lego-calc-fab { right: 8px !important; }
}

.mock-vis-wrap { position: relative; }
.mock-vis-cap {
    flex-wrap: wrap !important;
    gap: 4px 8px !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
}
.mock-vis-cap code {
    overflow-wrap: anywhere !important;
    word-break: break-word !important;
}
.lego-vis-zoom-btn {
    margin-left: auto;
    background: #1E293B;
    color: #7DD3FC;
    border: 1.5px solid #38BDF8;
    border-radius: 999px;
    padding: 2px 9px;
    font-size: 0.69rem;
    font-weight: 900;
    cursor: pointer;
    white-space: nowrap;
}
.lego-vis-zoom-btn:hover { background: #0C4A6E; color: #FEF08A; border-color: #FACC15; }
.lego-zoom-tools {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    align-items: center;
}
.lego-zoom-tool {
    background: #1E293B;
    color: #E2E8F0;
    border: 1.5px solid #475569;
    border-radius: 7px;
    padding: 4px 9px;
    font-size: 0.74rem;
    font-weight: 800;
    cursor: pointer;
    white-space: nowrap;
}
.lego-zoom-tool.active { background: #78350F; color: #FEF08A; border-color: #FACC15; }
.lego-zoom-stage {
    position: relative;
    background: #071022;
    border-radius: 10px;
    overflow: hidden;
    padding: 8px;
}
.lego-zoom-stage.has-grid::after {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    background-image:
        linear-gradient(to right, rgba(56, 189, 248, 0.24) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(56, 189, 248, 0.24) 1px, transparent 1px);
    background-size: 32px 32px;
    z-index: 2;
}
.lego-zoom-ink {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 3;
    pointer-events: none;
}
.lego-zoom-ink.is-drawing {
    pointer-events: auto;
    cursor: crosshair;
    touch-action: none;
}
.lego-svg-zoom-body .mock-vis-wrap { margin: 0; }
.lego-svg-zoom-body .lego-vis-zoom-btn { display: none; }
.lego-svg-zoom-body img { max-width: 100%; height: auto; display: block; margin: 0 auto; border-radius: 8px; }

/* ① スポットライト脈動（transform: scale() 禁止・box-shadow のみ） */
@keyframes legoSpotPulse {
    0%, 100% { box-shadow: 0 0 0 2px #FACC15, 0 0 0 5px rgba(250, 204, 21, 0.35); }
    50% { box-shadow: 0 0 0 3px #FEF08A, 0 0 0 11px rgba(250, 204, 21, 0.12); }
}
.lego-spot-pulse {
    animation: legoSpotPulse 1.4s ease-in-out infinite !important;
    outline: 2px solid #FACC15 !important;
    background-color: rgba(250, 204, 21, 0.14) !important;
    border-radius: 4px;
    position: relative;
    z-index: 2;
}
.mock-code-line.is-step-active {
    background: rgba(250, 204, 21, 0.22) !important;
    box-shadow: inset 4px 0 0 #FACC15;
    color: #FEF08A !important;
}

/* ② 解答後ミニ実験ウィジェット */
.lego-mini-lab {
    margin-top: 9px;
    padding: 9px 11px;
    border-radius: 10px;
    background: linear-gradient(145deg, #071426, #0F2038);
    border: 1.5px solid #22D3EE;
    color: #E0F2FE;
    font-family: 'BIZ UDPGothic', 'Segoe UI', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
    font-size: 0.78rem;
}
.lego-lab-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 7px;
    color: #67E8F9;
    font-weight: 900;
    font-size: 0.80rem;
}
.lego-lab-btns { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
.lego-lab-btn {
    background: #1E293B;
    color: #F8FAFC;
    border: 1.5px solid #38BDF8;
    border-radius: 7px;
    padding: 4px 10px;
    font-size: 0.74rem;
    font-weight: 800;
    cursor: pointer;
}
.lego-lab-btn:hover { background: #0C4A6E; }
.lego-lab-btn.primary { background: #0284C7; border-color: #7DD3FC; color: #FFFFFF; }
.lego-lab-btn.active { background: #BE123C; border-color: #FDA4AF; color: #FFFFFF; }
.lego-lab-note {
    margin-top: 6px;
    padding: 5px 8px;
    border-radius: 6px;
    background: rgba(250, 204, 21, 0.14);
    border: 1px solid rgba(250, 204, 21, 0.5);
    color: #FEF08A;
    font-weight: 700;
    font-size: 0.75rem;
}
.lego-lab-slider-row {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 6px;
}
.lego-lab-slider-row input[type="range"] { flex: 1 1 180px; accent-color: #FACC15; }
.lego-lab-bits { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; margin: 6px 0; }
.lego-bit-tile {
    width: 64px;
    padding: 6px 4px;
    border-radius: 8px;
    background: #1E293B;
    border: 2px solid #475569;
    color: #CBD5E1;
    font-family: Consolas, monospace;
    font-weight: 900;
    font-size: 1.05rem;
    cursor: pointer;
    text-align: center;
}
.lego-bit-tile.is-on {
    background: #064E3B;
    border-color: #34D399;
    color: #FEF08A;
}
.lego-bit-tile small { display: block; font-size: 0.65rem; color: #93C5FD; font-weight: 700; }

/* ⑤ 誤答ビジュアル反証カード */
.lego-counter-card {
    margin-top: 8px;
    padding: 8px 10px;
    border-radius: 9px;
    background: rgba(127, 29, 29, 0.28);
    border: 1.5px solid #FB7185;
    color: #FFE4E6;
    font-size: 0.77rem;
    line-height: 1.48;
}
.lego-counter-card strong.cc-head { color: #FCA5A5; display: block; margin-bottom: 3px; font-size: 0.80rem; }
.lego-counter-row {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 6px 8px;
    align-items: start;
}
.lego-counter-badge {
    background: #DC2626;
    color: #FFFFFF;
    border-radius: 5px;
    padding: 1px 6px;
    font-size: 0.69rem;
    font-weight: 900;
    white-space: nowrap;
}
.lego-counter-badge.ok { background: #15803D; }

/* ③ 脱力キャラ1コマ図解イラストカード */
.lego-concept-card {
    margin-top: 9px;
    padding: 9px 10px;
    border-radius: 10px;
    background: #0B152B;
    border: 2px solid #FACC15;
    display: grid;
    grid-template-columns: minmax(140px, 220px) minmax(0, 1fr);
    gap: 10px;
    align-items: center;
    color: #F8FAFC;
    font-family: 'BIZ UDPGothic', 'Segoe UI', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
}
.lego-concept-card img {
    width: 100%;
    height: auto;
    border-radius: 7px;
    border: 1.5px solid #334155;
    cursor: zoom-in;
    display: block;
}
.lego-concept-meta h5 {
    margin: 0 0 4px 0;
    font-size: 0.84rem;
    color: #FEF08A;
}
.lego-concept-meta p {
    margin: 0;
    font-size: 0.76rem;
    line-height: 1.48;
    color: #E0F2FE;
}
@media (max-width: 560px) {
    .lego-concept-card { grid-template-columns: 1fr; }
}

/* ======== v6.0: 用語ポップ辞書 / 3秒理由チェック / モーダル＆Suite開通 ======== */
.lego-gloss-term {
    border-bottom: 1.5px dotted #38BDF8;
    color: inherit;
    cursor: help;
    background: rgba(56, 189, 248, 0.08);
    border-radius: 3px;
    padding: 0 2px;
    font-weight: 800;
}
.lego-gloss-term:hover,
.lego-gloss-term:focus {
    background: rgba(250, 204, 21, 0.22);
    border-bottom-color: #FACC15;
    outline: none;
}
.lego-gloss-pop-bg {
    position: fixed;
    inset: 0;
    z-index: 9995;
    background: rgba(2, 6, 23, 0.62);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
}
.lego-gloss-pop {
    width: min(94vw, 440px);
    background: #0B152B;
    border: 2.5px solid #38BDF8;
    border-radius: 14px;
    padding: 13px 15px;
    color: #F8FAFC;
    box-shadow: 0 18px 46px rgba(0, 0, 0, 0.72);
    font-family: 'BIZ UDPGothic', 'Segoe UI', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
}
.lego-gloss-pop-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 8px;
}
.lego-gloss-pop-head strong { color: #FEF08A; font-size: 0.96rem; }
.lego-gloss-pop-close {
    background: #334155;
    color: #F8FAFC;
    border: 1px solid #64748B;
    border-radius: 6px;
    padding: 2px 9px;
    font-size: 0.76rem;
    font-weight: 900;
    cursor: pointer;
}
.lego-gloss-pop-desc { font-size: 0.84rem; line-height: 1.55; color: #E0F2FE; margin: 0 0 8px 0; }
.lego-gloss-pop-ex {
    font-size: 0.77rem;
    line-height: 1.48;
    color: #FEF08A;
    background: rgba(250, 204, 21, 0.12);
    border-left: 3px solid #FACC15;
    border-radius: 4px;
    padding: 6px 9px;
    margin: 0;
}

.lego-why-box {
    margin-top: 8px;
    padding: 8px 10px;
    border-radius: 9px;
    background: rgba(124, 58, 237, 0.16);
    border: 1.5px solid #A78BFA;
    color: #EDE9FE;
    font-size: 0.77rem;
}
.lego-why-box strong.why-head { display: block; color: #DDD6FE; margin-bottom: 5px; font-size: 0.80rem; }
.lego-why-opts { display: flex; flex-direction: column; gap: 4px; }
.lego-why-btn {
    text-align: left;
    background: #1E293B;
    color: #F1F5F9;
    border: 1.5px solid #475569;
    border-radius: 7px;
    padding: 5px 9px;
    font-size: 0.74rem;
    font-weight: 700;
    cursor: pointer;
}
.lego-why-btn:hover { border-color: #C4B5FD; }
.lego-why-btn.is-ok { background: #14532D; border-color: #4ADE80; color: #DCFCE7; }
.lego-why-btn.is-ng { background: #7F1D1D; border-color: #FB7185; color: #FFE4E6; }
.lego-why-res { margin-top: 5px; font-weight: 800; color: #86EFAC; font-size: 0.74rem; }
.ls-figure-title { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
`;

    const TAG_RULES = [
        { tag: '統計/箱ひげ図', re: /クロス集計|シンプソン|層別|モデル化|単純化|乱数|打率|有意水準|標準偏差|偏差値|散布図|回帰|検定|p値|度数|ヒストグラム|帰無仮説|棄却|箱ひげ|四分位|IQR|外れ値|中央値|平均|分散|相関|残差/, tip: '縦横の合計・層別した分母・p値と有意水準(5%)の大小関係を冷静に比べよう！相関≠因果にも要注意！' },
        { tag: '境界値/配列', re: /配列|0始まり|添字|n-2|n-1|桁あふれ|インデックス/, tip: '配列は「0番〜要素数-1番」！端っこの値（最小-1 / 最小 / 最大）を必ず代入チェックしよう！' },
        { tag: '反復/条件分岐', re: /while|for|ループ|繰り返し|if-elseif|剰余|境界条件/, tip: '1周ごとの変数変化をトレース表に書いて、終了条件の直前・直後と分岐の順番を確認しよう！' },
        { tag: 'アルゴリズム/探索', re: /ソート|整列|バブル|選択|挿入|探索|二分|線形|迷路|BFS|DFS|キュー|スタック|再帰|計算量/, tip: 'トレース表で「1周ごとの変化」を紙に書くと一瞬で整理できるニャ！' },
        { tag: 'ネットワーク/IP', re: /HTTP|HTTPS|TLS|暗号|盗聴|改ざん|DNS|IP|TCP|UDP|ルータ|転送|DHCP|NAT|SMTP|POP|IMAP|404|500|LAN|パケット/, tip: '「名前解決=DNS / 配送=IP / 信頼分割=TCP / 暗号=HTTPS」の役割分担を押さえよう！' },
        { tag: '2進数/データ量', re: /2進|16進|RGB|bit|Byte|ビット|バイト|圧縮|補数|シフト|画素|標本|量子|符号|パリティ|ASCII|Unicode|加算器|論理|AND|OR|XOR|NOT/, tip: '公式忍術バー（右下）の「♪音データ」「▣画像量」「01 2進数」「∧論理回路」で即検算しよう！' },
        { tag: '知財/デザイン', re: /著作|特許|意匠|商標|実用新案|CC|ライセンス|UD|ユニバーサル|配色|コントラスト|著作権|PDCA|KPI|SQL|データベース|主キー|排他/, tip: '「無方式=著作権 / 審査あり20年=特許 / デザイン25年=意匠 / 10年更新=商標」を確認！' },
    ];

    const GUIDE_STORAGE_KEY = 'joho1_quiz_guide_mode_v1';
    const RUBY_STORAGE_KEY = 'joho1_quiz_dncl_ruby_v1';
    const CG_TRAP_RE = /(誤っている|適切でない|正しくない|該当しない|言えない|以上|以下|未満|すべて|必ず|最大|最小|反転|棄却できない|棄却)/g;

    const state = {
        wrongMap: new Map(), // qKey -> { key, title, text, opts, ans, exp, tag, tip, resolved }
        revengeQueue: [],
        revengePos: 0,
        revengeActive: false,
        revengeCompleted: false,
        guideOpen: true,
        guideRingEl: null,
        confettiFired: false,
        goldApplied: false,
        _updatingGuide: false,
        _renderingRevenge: false,
        _renderingGuideUI: false,
        _activeContainer: null,
        cgEnabled: false,
        cgTrapOn: true,
        cgRubyOn: false,
        cgFocusMode: false,
        cgFocusIdx: 0,
        cgCardState: new Map(),
        cgLastRingEl: null,
        cgFabDocked: false,
        learnedPoints: new Map(), // qKey -> pointText
    };

    try {
        state.cgEnabled = localStorage.getItem(GUIDE_STORAGE_KEY) === '1';
        state.cgRubyOn = localStorage.getItem(RUBY_STORAGE_KEY) === '1';
        state.cgFabDocked = localStorage.getItem('joho1_fab_docked_v1') === '1';
        if (state.cgFabDocked) document.body?.classList.add('lego-fab-docked');
    } catch (_e) {
        state.cgEnabled = false;
        state.cgRubyOn = false;
    }

    function getSound() {
        if (typeof sound !== 'undefined' && sound) return sound;
        if (window.sound) return window.sound;
        return null;
    }

    function escapeHtml(s) {
        return String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\x22/g, '&quot;')
            .replace(/\x27/g, '&#39;');
    }

    function detectTag(text) {
        for (const r of TAG_RULES) {
            if (r.re.test(text)) return { tag: r.tag, tip: r.tip };
        }
        return { tag: '総合/情報I', tip: '「📘 虎の巻」と「🥷 忍術公式」を見比べて、キーワードの対比を整理しよう！' };
    }

    function filterOptionButtons(card) {
        let btns = Array.from(card.querySelectorAll(OPT_BTN_SEL));
        if (!btns.length) btns = Array.from(card.querySelectorAll('button'));
        return btns.filter(b => {
            if (b.closest('#lego-revenge-panel') || b.closest('.lego-cg-panel') || b.closest('.lego-cg-bar') || b.closest('.lego-cg-focus-nav')) return false;
            if (b.classList.contains('elim-btn') || b.classList.contains('quiz-elim-btn') || b.classList.contains('cut-btn') || b.classList.contains('ls-btn-hint') || b.classList.contains('hint-btn') || b.classList.contains('lego-cg-manual-cut') || b.classList.contains('lego-cg-step-btn') || b.classList.contains('guide-cut-btn') || b.classList.contains('quiz-guide-btn') || b.classList.contains('btn-anat-all')) return false;
            const t = b.textContent || '';
            if (t.includes('✂') || t.includes('絞込') || t.includes('ヒント') || t.includes('スキャン') || t.includes('解剖')) return false;
            return true;
        });
    }

    function extractCardInfo(card, idx, containerId) {
        const titleEl = card.querySelector('.ls-q-title, .q-head, .quiz-title, h3, h4, strong');
        const title = titleEl ? titleEl.textContent.trim().slice(0, 70) : `Q${idx + 1}`;
        const textEl = card.querySelector('.q-text, .quiz-text, .q-body, .mock-q-prompt, p');
        const rawText = textEl ? textEl.textContent.trim() : title;
        const expEl = card.querySelector('.ls-exp-box, .q-exp, .quiz-exp, .exp-box');
        const exp = expEl ? expEl.textContent.replace(/🩺[\s\S]*$/, '').trim() : '正解の定義と図表の条件をもう一度見直そう！';

        let opts = [];
        let ans = -1;
        let qText = rawText;
        let qExp = exp;

        // 動的モーダル（#ls-q-list）以外はグローバル quizData / quizDataRaw を優先参照
        const isSuiteModal = containerId === 'ls-q-list';
        if (!isSuiteModal) {
            const gList = Array.isArray(window.quizData) ? window.quizData
                : (typeof quizData !== 'undefined' && Array.isArray(quizData) ? quizData : null);
            const rawList = Array.isArray(window.quizDataRaw) ? window.quizDataRaw
                : (typeof quizDataRaw !== 'undefined' && Array.isArray(quizDataRaw) ? quizDataRaw : null);

            const matchItem = (list) => {
                if (!list) return null;
                return list.find(it => it && it.title && title && (title.includes(it.title.slice(0, 10)) || it.title.includes(title.slice(0, 10)))) || list[idx] || null;
            };
            const src = matchItem(gList) || matchItem(rawList);
            if (src && Array.isArray(src.opts) && src.opts.length >= 2) {
                opts = src.opts.map(o => typeof o === 'object' ? (o.label || o.text || String(o)) : String(o));
                if (typeof src.ans === 'number') ans = src.ans;
                else if (typeof src.answer === 'number') ans = src.answer;
                else if (typeof src.opts[0] === 'object') {
                    ans = src.opts.findIndex(o => o && (o.ok || o.correct));
                }
                if (src.text) qText = String(src.text).replace(/<[^>]+>/g, '');
                if (src.exp) qExp = String(src.exp).replace(/<[^>]+>/g, '');
            }
        }

        // DOMフォールバック（lego-suite.js の .ls-q-card やシャッフル済みボタンをそのまま正確に取得！）
        if (opts.length < 2 || ans < 0) {
            const optBtns = filterOptionButtons(card);
            if (optBtns.length >= 2) {
                opts = optBtns.map(b => b.textContent.trim().replace(/^\d+\.\s*/, ''));
                const correctIdx = optBtns.findIndex(b => b.classList.contains('correct') || b.classList.contains('ok') || b.classList.contains('picked-ok'));
                if (correctIdx >= 0) ans = correctIdx;
            }
        }

        const tagInfo = detectTag(title + ' ' + qText + ' ' + opts.join(' ') + ' ' + qExp);
        return {
            key: `${containerId || 'q'}-${idx}`,
            title,
            text: qText,
            opts,
            ans,
            exp: qExp,
            tag: tagInfo.tag,
            tip: tagInfo.tip,
            resolved: false
        };
    }

    function ensureStyles() {
        if (document.getElementById('lego-review-style')) return;
        const st = document.createElement('style');
        st.id = 'lego-review-style';
        st.textContent = CSS;
        document.head.appendChild(st);
    }

    function getActiveQuizContainer() {
        if (state._activeContainer && document.body.contains(state._activeContainer)) {
            return state._activeContainer;
        }
        return document.querySelector(QUIZ_CONTAINER_SEL);
    }

    function getQuizCards(container) {
        if (!container) return [];
        return Array.from(container.querySelectorAll(QUIZ_CARD_SEL)).filter(el => !el.closest('#lego-revenge-panel'));
    }

    function resetWrongMap() {
        state.wrongMap.clear();
        state.revengeQueue = [];
        state.revengePos = 0;
        state.revengeActive = false;
        state.revengeCompleted = false;
        state.goldApplied = false;
        const panel = document.getElementById('lego-revenge-panel');
        if (panel) panel.style.display = 'none';
    }

    function recordWrong(card, idx, container) {
        if (state.revengeCompleted) state.revengeCompleted = false;
        state._activeContainer = container;
        const info = extractCardInfo(card, idx, container ? container.id : 'q');
        const existing = state.wrongMap.get(info.key);
        if (existing) {
            existing.resolved = false;
            if (info.ans >= 0 && info.opts.length >= 2) {
                existing.ans = info.ans;
                existing.opts = info.opts;
                existing.exp = info.exp;
            }
        } else {
            state.wrongMap.set(info.key, info);
        }
        renderRevengePanel();
    }

    function recordCorrect(card, idx, container) {
        const key = `${container ? container.id : 'q'}-${idx}`;
        const existing = state.wrongMap.get(key);
        if (existing && !state.revengeActive) {
            existing.resolved = true;
            if (Array.from(state.wrongMap.values()).every(v => v.resolved)) {
                state.revengeCompleted = true;
                applyGoldBadgeIfClear();
            }
            renderRevengePanel();
        }
    }

    function ensureRevengeContainer() {
        const list = getActiveQuizContainer();
        if (!list || !list.parentElement) return null;
        let panel = document.getElementById('lego-revenge-panel');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'lego-revenge-panel';
            panel.className = 'lego-revenge-panel';
            panel.style.display = 'none';
        }
        // 動的モーダル再描画でlistが作り直された場合も正しい位置へ再配置
        if (panel.previousElementSibling !== list) {
            list.insertAdjacentElement('afterend', panel);
        }
        return panel;
    }

    function renderRevengePanel() {
        if (state._renderingRevenge) return;
        const items = Array.from(state.wrongMap.values());
        if (!items.length) return;
        state._renderingRevenge = true;
        try {
            const panel = ensureRevengeContainer();
            if (!panel) return;
            panel.style.display = 'block';

            const pending = items.filter(x => !x.resolved);
            const tags = Array.from(new Set((pending.length ? pending : items).map(x => x.tag)));
            const firstTip = (pending[0] || items[0]).tip;

            if (pending.length === 0) {
                panel.classList.add('is-complete');
                panel.innerHTML = `
                    <div class="lego-rv-head">
                        <span class="lego-rv-title">🏆 リベンジ完全制覇！誤答した全 ${items.length} 問を撃破しました！</span>
                        <span class="lego-rv-tag" style="border-color:#FACC15;color:#FEF08A;">★ ゴールド認定</span>
                    </div>
                    <div class="lego-rv-advice" style="margin-bottom:0;">クリア画面のあいことばに「★リベンジ完全制覇」ゴールドリボンが付与されるよ！</div>
                `;
                state.revengeActive = false;
                state.revengeCompleted = true;
                applyGoldBadgeIfClear();
                return;
            }

            panel.classList.remove('is-complete');
            const tagsHtml = tags.map(t => `<span class="lego-rv-tag">弱点: ${escapeHtml(t)}</span>`).join('');

            let quizHtml = '';
            if (state.revengeActive && state.revengeQueue[state.revengePos]) {
                const cur = state.revengeQueue[state.revengePos];
                const optsHtml = cur.opts && cur.opts.length >= 2 && cur.ans >= 0
                    ? cur.opts.map((o, oi) => `<button type="button" class="lego-rv-opt" data-rv-opt="${oi}">${oi + 1}. ${escapeHtml(o)}</button>`).join('')
                    : `<button type="button" class="lego-rv-opt" data-rv-self="1">✅ 本体の解説を読み直して理解した！（撃破）</button>`;
                quizHtml = `
                    <div class="lego-rv-card" id="lego-rv-active-card">
                        <div class="lego-rv-qhead">🔥 リベンジ ${state.revengePos + 1} / ${state.revengeQueue.length} — ${escapeHtml(cur.title)} [${escapeHtml(cur.tag)}]</div>
                        <div class="lego-rv-qtext">${escapeHtml(cur.text)}</div>
                        <div class="lego-rv-opts">${optsHtml}</div>
                        <div id="lego-rv-exp-slot"></div>
                    </div>
                `;
            }

            panel.innerHTML = `
                <div class="lego-rv-head">
                    <span class="lego-rv-title">🔥 間違えた問題だけリベンジ復習（残 ${pending.length} / ${items.length} 問）</span>
                    ${state.revengeActive ? '' : `<button type="button" class="lego-rv-btn" id="lego-rv-start-btn">🔥 リベンジ開始（${pending.length}問）</button>`}
                </div>
                <div class="lego-rv-tags">${tagsHtml}</div>
                <div class="lego-rv-advice">💡 弱点カルテ：${escapeHtml(firstTip)}</div>
                ${quizHtml}
            `;

            const startBtn = document.getElementById('lego-rv-start-btn');
            if (startBtn) {
                startBtn.addEventListener('click', () => {
                    const s = getSound();
                    if (s && s.playClick) s.playClick();
                    state.revengeQueue = pending.slice().sort(() => Math.random() - 0.5);
                    state.revengePos = 0;
                    state.revengeActive = true;
                    renderRevengePanel();
                });
            }

            panel.querySelectorAll('[data-rv-opt]').forEach(btn => {
                btn.addEventListener('click', () => handleRevengeAnswer(Number(btn.dataset.rvOpt), btn));
            });
            const selfBtn = panel.querySelector('[data-rv-self]');
            if (selfBtn) {
                selfBtn.addEventListener('click', () => handleRevengeSelfDone());
            }
        } finally {
            state._renderingRevenge = false;
        }
    }

    function handleRevengeAnswer(choiceIdx, clickedBtn) {
        const cur = state.revengeQueue[state.revengePos];
        if (!cur) return;
        const s = getSound();
        const card = document.getElementById('lego-rv-active-card');
        if (!card) return;
        const expSlot = document.getElementById('lego-rv-exp-slot');
        const allBtns = card.querySelectorAll('[data-rv-opt]');

        if (choiceIdx === cur.ans) {
            if (s && s.playSuccess) s.playSuccess();
            clickedBtn.classList.add('correct');
            allBtns.forEach(b => b.disabled = true);
            cur.resolved = true;
            if (expSlot) {
                expSlot.innerHTML = `<div class="lego-rv-exp"><strong>🎯 リベンジ成功！</strong> ${escapeHtml(cur.exp)}</div>
                    <div style="margin-top:8px;"><button type="button" class="lego-rv-btn" id="lego-rv-next-btn">${state.revengePos + 1 < state.revengeQueue.length ? '次のリベンジへ ▶' : '🏆 結果を見る'}</button></div>`;
                document.getElementById('lego-rv-next-btn')?.addEventListener('click', () => {
                    state.revengePos++;
                    if (state.revengePos >= state.revengeQueue.length) {
                        state.revengeActive = false;
                    }
                    renderRevengePanel();
                });
            }
        } else {
            if (s && s.playAlert) s.playAlert();
            clickedBtn.classList.add('wrong');
            if (expSlot) {
                expSlot.innerHTML = `<div class="lego-rv-exp miss"><strong>まだ惜しい！</strong> ヒント：${escapeHtml(cur.tip)}</div>`;
            }
        }
    }

    function handleRevengeSelfDone() {
        const cur = state.revengeQueue[state.revengePos];
        if (!cur) return;
        const s = getSound();
        if (s && s.playSuccess) s.playSuccess();
        cur.resolved = true;
        state.revengePos++;
        if (state.revengePos >= state.revengeQueue.length) state.revengeActive = false;
        renderRevengePanel();
    }

    function applyGoldBadgeIfClear() {
        const slot = document.getElementById('passcode-slot');
        if (!slot) return;
        if (state.revengeCompleted && !state.goldApplied && !slot.querySelector('.lego-gold-ribbon')) {
            const ribbon = document.createElement('div');
            ribbon.className = 'lego-gold-ribbon';
            ribbon.textContent = '🏆 ★ リベンジ完全制覇ゴールド認定！誤答した問題をすべて自力で解き直しました！';
            slot.insertAdjacentElement('afterbegin', ribbon);
            state.goldApplied = true;
            const s = getSound();
            if (s && s.playStamp) s.playStamp();
        }
        // ⑥ 今日つかんだ必殺ポイントまとめカード
        if (state.learnedPoints.size > 0 && !slot.querySelector('.lego-learned-card')) {
            const card = document.createElement('div');
            card.className = 'lego-learned-card';
            const items = Array.from(state.learnedPoints.values()).map(txt => `<li>${escapeHtml(txt)}</li>`).join('');
            card.innerHTML = `<h4>🧠 今日つかんだ必殺ポイント（${state.learnedPoints.size}個）</h4><ul>${items}</ul>`;
            slot.insertAdjacentElement('afterend', card);
        }
    }

    function scanContainerForWrongs(container) {
        if (!container || state._renderingRevenge) return;
        const cards = getQuizCards(container);
        cards.forEach((card, idx) => {
            if (card.classList.contains('q-ng') || card.querySelector('button.wrong, .ls-opt-btn.wrong, .picked-ng, .wrong')) {
                if (!card.dataset.legoWrongLogged) {
                    card.dataset.legoWrongLogged = '1';
                    recordWrong(card, idx, container);
                }
            }
        });
        // lego-suite.js 等で再描画された後も既記録の誤答があればリベンジパネルを再マウント
        if (state.wrongMap.size > 0) {
            const p = document.getElementById('lego-revenge-panel');
            if (!p || !document.body.contains(p) || p.previousElementSibling !== container) {
                state._activeContainer = container;
                renderRevengePanel();
            }
        }
    }

    function watchQuizContainers() {
        // document.body レベルのクリック委譲（後から作られる動的モーダルにも対応）
        document.body.addEventListener('click', (e) => {
            if (e.target.closest('#lego-revenge-panel') || e.target.closest('.lego-cg-bar') || e.target.closest('.lego-cg-panel') || e.target.closest('.lego-cg-focus-nav') || e.target.closest('.lego-cg-manual-cut')) return;
            // lego-suite.js の類題切替・シャッフル時はリセット
            if (e.target.closest('.ls-set-btn, #ls-mock-next-set, #ls-btn-shuffle')) {
                setTimeout(() => {
                    resetWrongMap();
                    state.cgCardState.clear();
                    state.cgFocusIdx = 0;
                    syncAllQuizGuides();
                }, 30);
                return;
            }
            const container = e.target.closest(QUIZ_CONTAINER_SEL);
            if (!container) return;
            const btn = e.target.closest('button');
            if (!btn) return;
            state._activeContainer = container;
            setTimeout(() => {
                const fresh = document.getElementById(container.id) || container;
                const cards = getQuizCards(fresh);
                cards.forEach((card, idx) => {
                    if (card.classList.contains('q-ng') || card.querySelector('button.wrong, .ls-opt-btn.wrong, .picked-ng')) {
                        if (!card.dataset.legoWrongLogged) {
                            card.dataset.legoWrongLogged = '1';
                            recordWrong(card, idx, fresh);
                        }
                    } else if (btn.closest(QUIZ_CARD_SEL) === card && (btn.classList.contains('correct') || btn.classList.contains('ok') || btn.classList.contains('picked-ok'))) {
                        recordCorrect(card, idx, fresh);
                    }
                });
                scanContainerForWrongs(fresh);
                syncGuideForContainer(fresh);
            }, 90);
        });

        // 既存コンテナ＆動的出現（#ls-q-list等）を軽量監視
        let scanScheduled = false;
        const scheduleScan = () => {
            if (scanScheduled || state._renderingRevenge || state._renderingGuideUI) return;
            scanScheduled = true;
            setTimeout(() => {
                scanScheduled = false;
                document.querySelectorAll(QUIZ_CONTAINER_SEL).forEach(c => {
                    scanContainerForWrongs(c);
                    syncGuideForContainer(c);
                });
            }, 60);
        };
        const mo = new MutationObserver((mutations) => {
            if (state._renderingRevenge || state._renderingGuideUI) return;
            for (const m of mutations) {
                if (m.target && m.target.closest && m.target.closest('#lego-revenge-panel, .lego-cg-bar, .lego-cg-panel, .lego-cg-focus-nav, .lego-cg-manual-cut')) continue;
                if (m.type === 'childList') {
                    // 演習コンテナ内側での変更、または新規コンテナが追加されたときだけ反応
                    const inQuiz = m.target && m.target.closest && m.target.closest(QUIZ_CONTAINER_SEL);
                    let addedQuiz = false;
                    if (!inQuiz && m.addedNodes && m.addedNodes.length) {
                        for (const node of m.addedNodes) {
                            if (node.nodeType !== 1) continue;
                            if ((node.matches && node.matches(QUIZ_CONTAINER_SEL)) || (node.querySelector && node.querySelector(QUIZ_CONTAINER_SEL))) {
                                addedQuiz = true;
                                break;
                            }
                        }
                    }
                    if (inQuiz || addedQuiz) {
                        scheduleScan();
                        return;
                    }
                } else if (m.type === 'attributes' && m.target && m.target.closest && m.target.closest(QUIZ_CONTAINER_SEL)) {
                    scheduleScan();
                    return;
                }
            }
        });
        mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    }

    /* -------- B. 🔰 ゼロからガイドバー（重複防止スマートガード付） -------- */
    function getActiveGuideEntry() {
        const cfg = window.LEGO_ENHANCE_CFG || {};
        const guides = cfg.guides || {};
        const activePane = document.querySelector('#screen-play .stage-pane.active, #screen-play .tab-pane.active');
        const id = activePane ? activePane.id : '';
        if (id && guides[id]) return guides[id];
        if (guides.default) return guides.default;
        return { text: '上のタブでステージを進めて、最後は「共通テスト演習(6問)」を解いてあいことばをGETしよう！', target: '' };
    }

    function updateGuideBar() {
        if (state._updatingGuide) return;
        state._updatingGuide = true;
        try {
            const bar = document.getElementById('lego-guide-bar');
            if (!bar) return;
            const entry = getActiveGuideEntry();
            const textEl = bar.querySelector('.lego-guide-text');
            const nextText = typeof entry === 'string' ? entry : entry.text;
            if (textEl && textEl.textContent !== nextText) textEl.textContent = nextText;

            const nextTgt = (state.guideOpen && entry && entry.target) ? document.querySelector(entry.target) : null;
            if (state.guideRingEl !== nextTgt) {
                if (state.guideRingEl) state.guideRingEl.classList.remove('lego-guide-ring');
                if (nextTgt) nextTgt.classList.add('lego-guide-ring');
                state.guideRingEl = nextTgt;
            }
        } finally {
            state._updatingGuide = false;
        }
    }

    function shouldSkipGuideBar() {
        const cfg = window.LEGO_ENHANCE_CFG || {};
        if (cfg.disableGuide === true) return true;
        // 明示的な guides 設定がある新作群は常にゼロからガイドを表示
        if (cfg.guides && Object.keys(cfg.guides).length > 0) return false;
        // 独自ガイドを持つアプリや lego-suite 搭載アプリでは二重表示を防ぐ
        if (window.LegoSuite) return true;
        if (document.querySelector('.guide-bar, #btn-guide-toggle, #sim-step-guide, #mock-guide-pill, .step-guide')) return true;
        return false;
    }

    function mountGuideBar() {
        const screenPlay = document.getElementById('screen-play');
        if (!screenPlay || document.getElementById('lego-guide-bar')) return;
        if (shouldSkipGuideBar()) return;

        const bar = document.createElement('div');
        bar.id = 'lego-guide-bar';
        bar.className = 'lego-guide-bar';
        bar.innerHTML = `
            <div class="lego-guide-left">
                <span class="lego-guide-pill">🔰 ゼロからガイド</span>
                <span class="lego-guide-text"></span>
            </div>
            <button type="button" class="lego-guide-toggle" id="lego-guide-toggle">隠す</button>
        `;
        const tabs = screenPlay.querySelector('.st-tabs');
        if (tabs) tabs.insertAdjacentElement('afterend', bar);
        else screenPlay.insertAdjacentElement('afterbegin', bar);

        document.getElementById('lego-guide-toggle')?.addEventListener('click', () => {
            state.guideOpen = !state.guideOpen;
            bar.classList.toggle('is-collapsed', !state.guideOpen);
            const btn = document.getElementById('lego-guide-toggle');
            if (btn) btn.textContent = state.guideOpen ? 'ガイド表示' : '隠す';
            updateGuideBar();
        });

        let lastPaneId = '';
        const mo = new MutationObserver(() => {
            if (state._updatingGuide) return;
            const ap = document.querySelector('#screen-play .stage-pane.active, #screen-play .tab-pane.active');
            const curId = ap ? ap.id : '';
            if (curId !== lastPaneId) {
                lastPaneId = curId;
                updateGuideBar();
            }
        });
        mo.observe(screenPlay, { subtree: true, attributes: true, attributeFilter: ['class'] });
        const initPane = document.querySelector('#screen-play .stage-pane.active, #screen-play .tab-pane.active');
        lastPaneId = initPane ? initPane.id : '';
        updateGuideBar();
    }

    /* -------- C. ✨ クリア紙吹雪＆スタンプ -------- */
    function launchConfetti() {
        if (document.getElementById('lego-confetti-cv')) return;
        const cv = document.createElement('canvas');
        cv.id = 'lego-confetti-cv';
        cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9900;';
        cv.width = window.innerWidth;
        cv.height = window.innerHeight;
        document.body.appendChild(cv);
        const ctx = cv.getContext('2d');
        const colors = ['#FACC15', '#38BDF8', '#F472B6', '#4ADE80', '#FB923C', '#C084FC'];
        const pieces = Array.from({ length: 85 }, () => ({
            x: Math.random() * cv.width,
            y: -20 - Math.random() * 140,
            w: 6 + Math.random() * 7,
            h: 4 + Math.random() * 6,
            vx: -2.2 + Math.random() * 4.4,
            vy: 2.8 + Math.random() * 4.2,
            rot: Math.random() * Math.PI * 2,
            vr: -0.14 + Math.random() * 0.28,
            c: colors[Math.floor(Math.random() * colors.length)]
        }));

        const start = performance.now();
        function frame(now) {
            const elapsed = now - start;
            ctx.clearRect(0, 0, cv.width, cv.height);
            const alpha = elapsed > 2300 ? Math.max(0, 1 - (elapsed - 2300) / 700) : 1;
            ctx.globalAlpha = alpha;
            pieces.forEach(p => {
                p.x += p.vx;
                p.y += p.vy;
                p.rot += p.vr;
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.fillStyle = p.c;
                ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                ctx.restore();
            });
            if (elapsed < 3000) requestAnimationFrame(frame);
            else cv.remove();
        }
        requestAnimationFrame(frame);
    }

    function watchClearScreen() {
        const screens = document.querySelectorAll(CLEAR_SCREEN_SEL);
        if (!screens.length) return;
        const onCheck = () => {
            const activeSc = Array.from(screens).find(sc => sc.classList.contains('active'));
            if (!activeSc) {
                state.confettiFired = false;
                return;
            }
            if (!state.confettiFired) {
                state.confettiFired = true;
                const s = getSound();
                if (s && s.playConfetti) s.playConfetti();
                launchConfetti();
                const bWrap = activeSc.querySelector('.hero-banner-wrap');
                if (bWrap && !bWrap.querySelector('.lego-clear-stamp')) {
                    const st = document.createElement('div');
                    st.className = 'lego-clear-stamp';
                    st.innerHTML = '<span>CLEAR</span><span>合格印</span>';
                    bWrap.appendChild(st);
                }
            }
            applyGoldBadgeIfClear();
        };
        const mo = new MutationObserver(onCheck);
        screens.forEach(sc => mo.observe(sc, { attributes: true, attributeFilter: ['class'] }));
        onCheck();
    }

    /* -------- D. 🐣 共通テスト演習：3ステップ並走ガイドモード (v3.0) -------- */
    function normOptText(s) {
        return String(s || '')
            .replace(/^\s*(?:[⓪①②③④⑤⑥⑦⑧⑨]|\d+[.．)）]|[ア-ン][.．)）])\s*/u, '')
            .replace(/[\s\u3000]+/g, ' ')
            .trim();
    }

    function hasExternalDeepLearn(container) {
        if (window.LegoDeepLearn) return true;
        const scope = (container && container.parentElement) || document;
        return Boolean(scope.querySelector('.ldl-toolbar'));
    }

    function getQuizDataPool(containerId) {
        if (containerId === 'ls-q-list') return null;
        if (Array.isArray(window.LEGO_QUIZ_DATA) && window.LEGO_QUIZ_DATA.length) return window.LEGO_QUIZ_DATA;
        if (typeof quizData !== 'undefined' && Array.isArray(quizData) && quizData.length) return quizData;
        if (Array.isArray(window.quizData) && window.quizData.length) return window.quizData;
        if (Array.isArray(window.QUIZZES) && window.QUIZZES.length) return window.QUIZZES;
        if (typeof quizDataRaw !== 'undefined' && Array.isArray(quizDataRaw) && quizDataRaw.length) return quizDataRaw;
        if (Array.isArray(window.quizDataRaw) && window.quizDataRaw.length) return window.quizDataRaw;
        return null;
    }

    function resolveCardSource(card, idx, containerId) {
        const pool = getQuizDataPool(containerId);
        if (!pool) return null;
        const optBtn0 = filterOptionButtons(card)[0];
        if (optBtn0 && optBtn0.dataset && optBtn0.dataset.qid !== undefined) {
            const dq = Number(optBtn0.dataset.qid);
            const byId = pool.find(it => it && (it.id === dq || String(it.id) === String(optBtn0.dataset.qid)));
            if (byId) return byId;
        }
        const titleEl = card.querySelector('.ls-q-title, .q-head, .quiz-qtitle, .quiz-title, h3, h4');
        const title = titleEl ? titleEl.textContent.trim() : '';
        if (title) {
            const byTitle = pool.find(it => {
                if (!it) return false;
                const t = it.title || it.tag || '';
                return t && t.length >= 4 && (title.includes(t.slice(0, 10)) || t.includes(title.slice(0, 10)));
            });
            if (byTitle) return byTitle;
        }
        const qNumMatch = (card.id || '').match(/(\d+)$/);
        if (qNumMatch && pool[Number(qNumMatch[1])]) return pool[Number(qNumMatch[1])];
        return pool[idx] || null;
    }

    function getCardKey(card, idx, container, src) {
        const cid = (container && container.id) || 'q';
        if (src && src.id !== undefined) return `${cid}-id-${src.id}`;
        const optBtn0 = filterOptionButtons(card)[0];
        if (optBtn0 && optBtn0.dataset && optBtn0.dataset.qid !== undefined) return `${cid}-dq-${optBtn0.dataset.qid}`;
        return `${cid}-idx-${idx}`;
    }

    function getCardGuideState(qKey) {
        if (!state.cgCardState.has(qKey)) {
            state.cgCardState.set(qKey, {
                step1On: false,
                hintLevel: 0,
                used5050: false,
                elimRows: [],
                elimKeys: new Set(),
                manualCutKeys: new Set(),
                confidence: '', // 'high' | 'mid' | 'low'
                luckyCaught: false,
                memoOpen: false,
                memoText: '',
                gotIt: false,
                pointedLines: new Set(),
                cellMemos: {}, // cellIdx -> text
            });
        }
        return state.cgCardState.get(qKey);
    }

    function buildDnclRubyText(rawLine) {
        const line = String(rawLine || '').replace(/^\s*\d+\s*/, '').replace(/#.*$/, '').trim();
        if (!line) return '';
        if (line.includes('［ ？ ］') || line.includes('[ ? ]') || line.includes('？')) {
            return '空欄に当てはまる式・値を入れて考えよう！';
        }
        if (/^while\s+(.+):?$/i.test(line)) {
            const cond = line.replace(/^while\s+/i, '').replace(/:$/, '')
                .replace(/>=/g, '以上').replace(/<=/g, '以下').replace(/!=/g, 'と違う').replace(/==/g, 'と同じ');
            return `「${cond}」の間ずっと繰り返す`;
        }
        const mFor = line.match(/^for\s+(\w+)\s*[←=]\s*(\S+)\s+to\s+(\S+):?$/i);
        if (mFor) {
            return `変数 ${mFor[1]} を ${mFor[2]} から ${mFor[3]} まで1ずつ増やして繰り返す`;
        }
        if (/^そうでなくもし\s+/.test(line) || /^elseif\s+/i.test(line)) {
            const c = line.replace(/^(そうでなくもし|elseif)\s+/i, '').replace(/\s*(ならば)?:?$/, '')
                .replace(/>=/g, '以上').replace(/<=/g, '以下').replace(/==/g, 'と同じ').replace(/!=/g, 'と違う').replace(/%/g, 'の余り');
            return `前の条件がダメで、もし「${c}」なら実行`;
        }
        if (/^もし\s+/.test(line) || /^if\s+/i.test(line)) {
            const c = line.replace(/^(もし|if)\s+/i, '').replace(/\s*(ならば)?:?$/, '')
                .replace(/>=/g, '以上').replace(/<=/g, '以下').replace(/==/g, 'と同じ').replace(/!=/g, 'と違う').replace(/%/g, 'を割った余り');
            return `もし「${c}」が真（○）なら次を実行`;
        }
        if (/^そうでなければ/.test(line) || /^else:?/i.test(line)) {
            return '上のどの条件にも当てはまらないときに実行';
        }
        if (/^(表示する|表示)\s*\(/.test(line)) {
            const inner = line.replace(/^(表示する|表示)\s*\(/, '').replace(/\)$/, '');
            return `画面に ${inner} を表示する`;
        }
        if (line.includes('←')) {
            const parts = line.split('←');
            const lhs = parts[0].trim();
            const rhs = parts.slice(1).join('←').trim()
                .replace(/要素数\(([^)]+)\)/g, '$1の個数')
                .replace(/\s*÷\s*/g, '÷(切捨)')
                .replace(/%/g, 'の余り');
            return `${lhs} に「${rhs}」の結果を入れる`;
        }
        return '';
    }

    function enhanceMockDnclInCard(card, cs) {
        card.querySelectorAll('.mock-dncl').forEach(box => {
            box.classList.toggle('is-ruby-on', Boolean(state.cgRubyOn));
            const body = box.querySelector('.mock-dncl-body');
            if (!body || body.dataset.legoDnclReady === '1') {
                if (body) {
                    body.querySelectorAll('.mock-code-line').forEach((lnEl, li) => {
                        lnEl.classList.toggle('is-pointed', cs.pointedLines.has(li));
                    });
                }
                return;
            }
            body.dataset.legoDnclReady = '1';
            const linesHtml = body.innerHTML.split('\n');
            body.innerHTML = linesHtml.map((lh, li) => {
                const tmp = document.createElement('span');
                tmp.innerHTML = lh;
                const plain = tmp.textContent || '';
                const ruby = buildDnclRubyText(plain);
                const rubyHtml = ruby ? `<span class="mock-ruby">↳ ${escapeHtml(ruby)}</span>` : '';
                return `<span class="mock-code-line" data-line-idx="${li}">${lh}${rubyHtml}</span>`;
            }).join('');
            body.querySelectorAll('.mock-code-line').forEach(lnEl => {
                const li = Number(lnEl.dataset.lineIdx);
                lnEl.classList.toggle('is-pointed', cs.pointedLines.has(li));
                lnEl.addEventListener('click', (e) => {
                    if (e.target.closest('input')) return;
                    if (cs.pointedLines.has(li)) cs.pointedLines.delete(li);
                    else cs.pointedLines.add(li);
                    lnEl.classList.toggle('is-pointed', cs.pointedLines.has(li));
                    const s = getSound();
                    if (s && s.playClick) s.playClick();
                });
            });
        });
    }

    function enhanceMockTablesAndReveals(card, cs, answered) {
        // ① トレース表の q-blank セルへ仮メモ入力（未解答時）＆ ③ 解答後の自動オープン
        const blanks = Array.from(card.querySelectorAll('.mock-tbl td.q-blank, .mock-dncl-body .blank'));
        blanks.forEach((el, bi) => {
            const isTd = el.tagName === 'TD';
            const revealVal = el.dataset.reveal || '';
            if (answered && revealVal) {
                if (!el.classList.contains('is-revealed')) {
                    el.classList.add('is-revealed');
                    const userMemo = String(cs.cellMemos[bi] || '').trim();
                    if (userMemo) {
                        const okMemo = normOptText(userMemo) === normOptText(revealVal);
                        el.innerHTML = okMemo
                            ? `⭕ ${escapeHtml(revealVal)}`
                            : `${escapeHtml(revealVal)}<span class="mock-reveal-diff">メモ:${escapeHtml(userMemo)}</span>`;
                    } else {
                        el.textContent = revealVal;
                    }
                }
                return;
            }
            // 未解答の表セルなら仮メモ入力欄へアップグレード（1回のみ）
            if (isTd && !el.querySelector('.mock-cell-input')) {
                const savedVal = cs.cellMemos[bi] || '';
                el.innerHTML = '';
                const inp = document.createElement('input');
                inp.type = 'text';
                inp.className = 'mock-cell-input';
                inp.placeholder = '？';
                inp.value = savedVal;
                inp.setAttribute('aria-label', `空欄${bi + 1}の予想メモ`);
                inp.addEventListener('input', () => {
                    cs.cellMemos[bi] = inp.value;
                });
                el.appendChild(inp);
            }
        });
    }

    function isCardAnswered(card, optBtns) {
        if (card.classList.contains('q-ok') || card.classList.contains('q-ng') || card.classList.contains('answered')) return true;
        return optBtns.some(b =>
            b.classList.contains('correct') ||
            b.classList.contains('wrong') ||
            b.classList.contains('picked-ok') ||
            b.classList.contains('picked-ng') ||
            b.classList.contains('ok')
        );
    }

    function getOptKey(btn, dispIdx) {
        if (btn && btn.dataset && btn.dataset.oid !== undefined) return `oid-${btn.dataset.oid}`;
        return `di-${dispIdx}`;
    }

    function findCorrectOptionInfo(optBtns, src) {
        if (!optBtns || optBtns.length < 4) return { btnIdx: -1, btn: null, ansText: '' };

        // 1) data-correct="1" 属性が明示されている場合
        const dcIdx = optBtns.findIndex(b => b.dataset && b.dataset.correct === '1');
        if (dcIdx >= 0) {
            return { btnIdx: dcIdx, btn: optBtns[dcIdx], ansText: normOptText(optBtns[dcIdx].textContent) };
        }

        if (!src || !Array.isArray(src.opts) || typeof src.ans !== 'number' || !src.opts[src.ans]) {
            return { btnIdx: -1, btn: null, ansText: '' };
        }
        const rawAnsObj = src.opts[src.ans];
        const rawAnsText = typeof rawAnsObj === 'object' ? (rawAnsObj.label || rawAnsObj.text || '') : String(rawAnsObj);
        const targetNorm = normOptText(rawAnsText);

        // 2) data-oid が元インデックスを指す場合（ファミちくわ型）
        if (optBtns.some(b => b.dataset && b.dataset.oid !== undefined)) {
            const byOid = optBtns.findIndex(b => b.dataset && Number(b.dataset.oid) === src.ans);
            if (byOid >= 0) {
                const bNorm = normOptText(optBtns[byOid].textContent);
                if (bNorm === targetNorm || bNorm.includes(targetNorm) || targetNorm.includes(bNorm)) {
                    return { btnIdx: byOid, btn: optBtns[byOid], ansText: targetNorm };
                }
            }
            return { btnIdx: -1, btn: null, ansText: '' };
        }

        // 3) テキスト完全一致／インデックス＋テキスト二重確認
        const textMatches = optBtns
            .map((b, i) => ({ i, norm: normOptText(b.textContent) }))
            .filter(x => x.norm === targetNorm);
        if (textMatches.length === 1) {
            return { btnIdx: textMatches[0].i, btn: optBtns[textMatches[0].i], ansText: targetNorm };
        }
        if (optBtns[src.ans] && normOptText(optBtns[src.ans].textContent) === targetNorm) {
            return { btnIdx: src.ans, btn: optBtns[src.ans], ansText: targetNorm };
        }
        return { btnIdx: -1, btn: null, ansText: '' };
    }

    function buildSafeStep2Hint(card, src) {
        const externalHints = window.LEGO_QUIZ_HINTS || {};
        const keyCand = src && src.id !== undefined ? String(src.id) : '';
        if (src && (src.guideHint || src.hint)) return String(src.guideHint || src.hint);
        if (keyCand && externalHints[keyCand]) return String(externalHints[keyCand]);
        // ネタバレ事故ゼロ保証のため解説文(exp)からの自動切り出しは行わず、安全な思考ステップを提示
        const hasVis = Boolean(card.querySelector('.quiz-visual, .q-visual, svg, table, .dncl-code'));
        if (hasVis) {
            return '図表・コードの数値や条件を1つずつ確認しながら、「明らかに矛盾する選択肢」を外していこう！特に境界（以上/未満・±1ズレ）に要注意。';
        }
        return '問題文の「条件語（誤っている・以上・未満・すべて・必ず など）」に印を付け、残った選択肢と1つずつ照らし合わせてみよう！';
    }

    function getStep1Target(card) {
        const vis = card.querySelector('.quiz-visual, .q-visual, .data-tbl, svg, .dncl-code');
        if (vis) {
            return { el: vis, msg: '上の図表・コードの「項目名・単位・数値の境界」にまず注目しよう！' };
        }
        const pt = card.querySelector('.quiz-qtext, .quiz-text, .q-text, .q-body, p');
        if (pt) {
            return { el: pt, msg: '問題文の末尾（「正しい／誤っている」など）と数字の条件を指差し確認しよう！' };
        }
        return { el: null, msg: '設問の条件と各選択肢のキーワードを縦に並べて見比べよう！' };
    }

    function applyTrapHighlightToCard(card, enabled) {
        const target = card.querySelector('.quiz-qtext, .quiz-text, .q-text, .q-body');
        if (!target) return;
        if (!target.dataset.legoOrigHtml) {
            target.dataset.legoOrigHtml = target.innerHTML;
        }
        const orig = target.dataset.legoOrigHtml;
        if (!enabled) {
            if (target.dataset.legoTrapApplied === '1') {
                target.innerHTML = orig;
                target.dataset.legoTrapApplied = '0';
            }
            return;
        }
        if (target.dataset.legoTrapApplied === '1') return;
        const tmp = document.createElement('div');
        tmp.innerHTML = orig;
        const walk = (node) => {
            if (node.nodeType === 3) {
                const txt = node.nodeValue;
                if (!txt || !CG_TRAP_RE.test(txt)) return;
                CG_TRAP_RE.lastIndex = 0;
                const span = document.createElement('span');
                span.innerHTML = escapeHtml(txt).replace(CG_TRAP_RE, '<mark class="lego-cg-trap">$1</mark>');
                node.parentNode.replaceChild(span, node);
            } else if (node.nodeType === 1 && !['CODE', 'MARK', 'SCRIPT', 'STYLE', 'SVG'].includes(node.tagName)) {
                Array.from(node.childNodes).forEach(walk);
            }
        };
        walk(tmp);
        target.innerHTML = tmp.innerHTML;
        target.dataset.legoTrapApplied = '1';
    }

    function ensureGuideControlBar(container) {
        if (!container || !container.parentElement) return null;
        const barId = `lego-cg-bar-${container.id || 'default'}`;
        const navId = `lego-cg-focus-nav-${container.id || 'default'}`;
        let bar = document.getElementById(barId);
        const hasDncl = Boolean(container.querySelector('.mock-dncl'));
        if (!bar) {
            bar = document.createElement('div');
            bar.id = barId;
            bar.className = 'lego-cg-bar';
            bar.innerHTML = `
                <div class="lego-cg-bar-left">
                    <button type="button" class="lego-cg-master-btn" data-cg-act="toggle-mode"></button>
                    <span class="lego-cg-bar-note"></span>
                </div>
                <div class="lego-cg-bar-tools" data-cg-tools="1">
                    <button type="button" class="lego-cg-tool-btn" data-cg-act="toggle-ruby"></button>
                    <button type="button" class="lego-cg-tool-btn" data-cg-act="toggle-trap"></button>
                    <button type="button" class="lego-cg-tool-btn" data-cg-act="toggle-focus"></button>
                    <button type="button" class="lego-cg-tool-btn" data-cg-act="toggle-fab"></button>
                </div>
            `;
        }
        // イベントは bar へ1回だけ委譲（DOM再利用のためクリック途中の要素消失ゼロ）
        if (!bar.dataset.cgBound) {
            bar.dataset.cgBound = '1';
            bar.addEventListener('click', (e) => {
                const targetBtn = e.target.closest('[data-cg-act]');
                if (!targetBtn) return;
                const act = targetBtn.dataset.cgAct;
                const s = getSound();
                if (s && s.playClick) s.playClick();
                const freshC = document.getElementById(container.id) || container;
                if (act === 'toggle-mode') {
                    setGuideMode(!state.cgEnabled);
                } else if (act === 'toggle-ruby') {
                    state.cgRubyOn = !state.cgRubyOn;
                    try { localStorage.setItem(RUBY_STORAGE_KEY, state.cgRubyOn ? '1' : '0'); } catch (_e) { /* ignore */ }
                    syncGuideForContainer(freshC);
                } else if (act === 'toggle-trap') {
                    state.cgTrapOn = !state.cgTrapOn;
                    syncGuideForContainer(freshC);
                } else if (act === 'toggle-focus') {
                    state.cgFocusMode = !state.cgFocusMode;
                    state.cgFocusIdx = 0;
                    syncGuideForContainer(freshC);
                } else if (act === 'toggle-fab') {
                    state.cgFabDocked = !state.cgFabDocked;
                    document.body.classList.toggle('lego-fab-docked', state.cgFabDocked);
                    try { localStorage.setItem('joho1_fab_docked_v1', state.cgFabDocked ? '1' : '0'); } catch (_e) { /* ignore */ }
                    syncGuideForContainer(freshC);
                }
            });
        }
        if (bar.nextElementSibling !== container && bar.nextElementSibling?.id !== navId) {
            container.insertAdjacentElement('beforebegin', bar);
        }

        const extDL = hasExternalDeepLearn(container);
        bar.classList.toggle('is-on', state.cgEnabled);

        const modeBtn = bar.querySelector('[data-cg-act="toggle-mode"]');
        const nextModeTxt = state.cgEnabled ? '🐣 ガイドモード: ON（並走中）' : '🐣 ガイドモード: OFF';
        if (modeBtn && modeBtn.textContent !== nextModeTxt) modeBtn.textContent = nextModeTxt;

        const noteEl = bar.querySelector('.lego-cg-bar-note');
        const nextNote = state.cgEnabled
            ? '①見る場所 → ②ヒント → ③50:50（コード行タップで指差し・表は入力OK）'
            : '苦手な人はON！ヒント・50:50・日本語訳で自力突破をサポート';
        if (noteEl && noteEl.textContent !== nextNote) noteEl.textContent = nextNote;

        const toolsEl = bar.querySelector('[data-cg-tools]');
        if (toolsEl) {
            toolsEl.style.display = (extDL && !hasDncl) ? 'none' : 'flex';
            let rubyBtn = toolsEl.querySelector('[data-cg-act="toggle-ruby"]');
            if (rubyBtn) {
                rubyBtn.style.display = hasDncl ? 'inline-block' : 'none';
                const nextRubyTxt = `🔤 日本語訳: ${state.cgRubyOn ? 'ON' : 'OFF'}`;
                if (rubyBtn.textContent !== nextRubyTxt) rubyBtn.textContent = nextRubyTxt;
                rubyBtn.classList.toggle('active', state.cgRubyOn);
            }
            const trapBtn = toolsEl.querySelector('[data-cg-act="toggle-trap"]');
            if (trapBtn) {
                trapBtn.style.display = extDL ? 'none' : 'inline-block';
                const nextTrapTxt = `🔍 引っかけ語強調: ${state.cgTrapOn ? 'ON' : 'OFF'}`;
                if (trapBtn.textContent !== nextTrapTxt) trapBtn.textContent = nextTrapTxt;
                trapBtn.classList.toggle('active', state.cgTrapOn);
            }
            const focusBtn = toolsEl.querySelector('[data-cg-act="toggle-focus"]');
            if (focusBtn) {
                focusBtn.style.display = extDL ? 'none' : 'inline-block';
                const nextFocusTxt = state.cgFocusMode ? '📋 全問一覧に戻す' : '🎯 1問集中';
                if (focusBtn.textContent !== nextFocusTxt) focusBtn.textContent = nextFocusTxt;
                focusBtn.classList.toggle('active', state.cgFocusMode);
            }
            const fabBtn = toolsEl.querySelector('[data-cg-act="toggle-fab"]');
            if (fabBtn) {
                const hasFab = Boolean(document.querySelector('#nj-fab, #lego-calc-fab'));
                fabBtn.style.display = hasFab ? 'inline-block' : 'none';
                const nextFabTxt = state.cgFabDocked ? '🧰 ツール戻す' : '🧰 ツール収納';
                if (fabBtn.textContent !== nextFabTxt) fabBtn.textContent = nextFabTxt;
                fabBtn.classList.toggle('active', state.cgFabDocked);
            }
        }
        return bar;
    }

    function syncFocusNav(container, cards) {
        const navId = `lego-cg-focus-nav-${container.id || 'default'}`;
        let nav = document.getElementById(navId);
        const extDL = hasExternalDeepLearn(container);
        if (extDL || !state.cgFocusMode || cards.length <= 1) {
            cards.forEach(c => c.classList.remove('lego-cg-focus-hidden'));
            if (nav) nav.remove();
            return;
        }
        if (state.cgFocusIdx < 0) state.cgFocusIdx = 0;
        if (state.cgFocusIdx >= cards.length) state.cgFocusIdx = cards.length - 1;
        cards.forEach((c, i) => {
            c.classList.toggle('lego-cg-focus-hidden', i !== state.cgFocusIdx);
        });
        if (!nav) {
            nav = document.createElement('div');
            nav.id = navId;
            nav.className = 'lego-cg-focus-nav';
        }
        if (nav.nextElementSibling !== container) {
            container.insertAdjacentElement('beforebegin', nav);
        }
        const navSig = `${state.cgFocusIdx}|${cards.length}`;
        if (nav.dataset.cgNavSig !== navSig) {
            nav.dataset.cgNavSig = navSig;
            nav.innerHTML = `
                <button type="button" class="lego-cg-tool-btn" data-cg-nav="-1" ${state.cgFocusIdx === 0 ? 'disabled' : ''}>◀ 前の問題</button>
                <span>🎯 1問集中表示：Q${state.cgFocusIdx + 1} / ${cards.length}</span>
                <button type="button" class="lego-cg-tool-btn" data-cg-nav="1" ${state.cgFocusIdx === cards.length - 1 ? 'disabled' : ''}>次の問題 ▶</button>
            `;
            nav.querySelectorAll('[data-cg-nav]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const s = getSound();
                    if (s && s.playClick) s.playClick();
                    const freshC = document.getElementById(container.id) || container;
                    const maxIdx = Math.max(0, getQuizCards(freshC).length - 1);
                    state.cgFocusIdx = Math.max(0, Math.min(maxIdx, state.cgFocusIdx + Number(btn.dataset.cgNav)));
                    syncGuideForContainer(freshC);
                });
            });
        }
    }

    function applyManualCutButtons(card, optBtns, cs) {
        const hasNativeElim = Boolean(card.querySelector('.quiz-elim-btn, .elim-btn, .cut-btn'));
        if (hasNativeElim) return;
        optBtns.forEach((btn, i) => {
            if (!state.cgEnabled) return;
            const existingWrap = btn.closest('.lego-cg-manual-wrap');
            const oKey = getOptKey(btn, i);
            if (!existingWrap) {
                const wrap = document.createElement('div');
                wrap.className = 'lego-cg-manual-wrap';
                btn.parentNode.insertBefore(wrap, btn);
                wrap.appendChild(btn);
                const cutBtn = document.createElement('button');
                cutBtn.type = 'button';
                cutBtn.className = 'lego-cg-manual-cut';
                cutBtn.textContent = '✂️';
                cutBtn.title = '消去法（取り消し線）';
                cutBtn.setAttribute('aria-label', `選択肢${i + 1}に取消線`);
                cutBtn.addEventListener('click', () => {
                    const s = getSound();
                    if (s && s.playClick) s.playClick();
                    if (cs.manualCutKeys.has(oKey)) cs.manualCutKeys.delete(oKey);
                    else cs.manualCutKeys.add(oKey);
                    applyCutClasses(card, optBtns, cs);
                    cutBtn.classList.toggle('active', cs.manualCutKeys.has(oKey));
                });
                wrap.appendChild(cutBtn);
            }
            const cBtn = btn.closest('.lego-cg-manual-wrap')?.querySelector('.lego-cg-manual-cut');
            if (cBtn) cBtn.classList.toggle('active', cs.manualCutKeys.has(oKey));
        });
    }

    function applyCutClasses(card, optBtns, cs) {
        optBtns.forEach((btn, i) => {
            const oKey = getOptKey(btn, i);
            const row = btn.closest('.quiz-opt-row') || btn.closest('.lego-cg-manual-wrap') || btn;
            const shouldCut = state.cgEnabled && (cs.elimKeys.has(oKey) || cs.manualCutKeys.has(oKey));
            row.classList.toggle('lego-cg-cut', shouldCut);
            if (row !== btn) btn.classList.remove('lego-cg-cut');
        });
    }

    function renderGuidePanelForCard(card, idx, container) {
        const src = resolveCardSource(card, idx, container.id);
        const qKey = getCardKey(card, idx, container, src);
        const cs = getCardGuideState(qKey);
        const optBtns = filterOptionButtons(card);
        const answered = isCardAnswered(card, optBtns);
        const legacyNodes = card.querySelectorAll('.quiz-guide-row, .guide-cut-btn, .guide-cut-box');

        const corr = findCorrectOptionInfo(optBtns, src);
        const can5050 = !answered && optBtns.length >= 4 && corr.btnIdx >= 0;

        // ① DNCL行指差し・② 日本語ルビ・③ 表仮メモ＆解答連動自動オープン・⑦ 拡大ペンボタン付与
        enhanceMockDnclInCard(card, cs);
        enhanceMockTablesAndReveals(card, cs, answered);
        attachVisZoomButtons(card);
        applySpotlightForCard(card, state.cgEnabled && cs.step1On);

        // ④ まぐれ正解キャッチ（勘/迷い で正解した場合、リベンジ復習パネルへ自動追加）
        const isCorrectNow = answered && optBtns.some(b => b.classList.contains('correct') || b.classList.contains('picked-ok') || b.classList.contains('ok'));
        if (isCorrectNow && (cs.confidence === 'low' || cs.confidence === 'mid') && !cs.luckyCaught) {
            cs.luckyCaught = true;
            card.dataset.legoWrongLogged = '1';
            recordWrong(card, idx, container);
        }

        // ガイドモードOFF時はパネル撤去＆既存表示復帰（解答後のミニ実験・図解カード・反証カードは常に表示！）
        if (!state.cgEnabled) {
            card.querySelector('.lego-cg-panel')?.remove();
            card.querySelector('.lego-cg-gotit-box')?.remove();
            legacyNodes.forEach(el => el.classList.remove('lego-cg-hide-legacy'));
            applyCutClasses(card, optBtns, cs);
            applyPostAnswerEnhancements(card, src, optBtns, answered);
            return;
        }

        // 既存単発ガイドと二重にならないよう一時非表示
        legacyNodes.forEach(el => el.classList.add('lego-cg-hide-legacy'));

        let panel = card.querySelector('.lego-cg-panel');
        if (!panel) {
            panel = document.createElement('div');
            panel.className = 'lego-cg-panel';
            const optsWrap = card.querySelector('.quiz-opts, .q-opts, .choices, .ls-opts');
            if (optsWrap) optsWrap.insertAdjacentElement('beforebegin', panel);
            else card.appendChild(panel);
        }

        const panelSig = `${answered ? 1 : 0}|${cs.step1On ? 1 : 0}|${cs.hintLevel}|${cs.used5050 ? 1 : 0}|${can5050 ? 1 : 0}|${cs.elimRows.length}|${cs.confidence}|${cs.memoOpen ? 1 : 0}|${cs.luckyCaught ? 1 : 0}`;
        if (panel.dataset.cgSig !== panelSig) {
            panel.dataset.cgSig = panelSig;

            const step1 = getStep1Target(card);
            const qTitleText = (card.querySelector('.quiz-qtitle, .q-head, .quiz-title, .ls-q-title, h3, h4')?.textContent || '').trim();
            const qBodyText = (card.querySelector('.quiz-qtext, .quiz-text, .q-text, .q-body')?.textContent || '').trim();
            const detectSrc = `${(src && (src.tag || src.title)) || ''} ${qTitleText} ${qBodyText}`.trim();
            const tagInfo = detectTag(detectSrc);
            const hint1Text = (src && src.hint1) || tagInfo.tip;
            const hint2Text = buildSafeStep2Hint(card, src);

            let extraHtml = '';
            if (cs.step1On) {
                extraHtml += `<div class="lego-cg-msg"><span class="lego-cg-tag step2">①見る場所</span>${escapeHtml(step1.msg)}</div>`;
            }
            if (cs.hintLevel >= 1) {
                let hHtml = `<div><span class="lego-cg-tag">ヒント1・基本の型</span>${escapeHtml(hint1Text)}</div>`;
                if (cs.hintLevel >= 2) {
                    hHtml += `<div style="margin-top:4px;"><span class="lego-cg-tag step2">ヒント2・着眼点</span>${escapeHtml(hint2Text)}</div>`;
                }
                extraHtml += `<div class="lego-cg-msg hint">${hHtml}</div>`;
            }
            if (cs.used5050 && cs.elimRows.length > 0 && !answered) {
                const lis = cs.elimRows.map(it =>
                    `<li><strong>✂️ 選択肢${it.num}</strong>（${escapeHtml(it.shortOpt)}）：${escapeHtml(it.reason)}</li>`
                ).join('');
                extraHtml += `
                    <div class="lego-cg-msg elim">
                        <div><span class="lego-cg-tag elim">③消去法ガイド</span>以下の2つは候補から外せるよ！残った2つを比べよう。</div>
                        <ul class="lego-cg-elim-list">${lis}</ul>
                    </div>`;
            }
            if (cs.memoOpen) {
                extraHtml += `<div class="lego-cg-memo-wrap"><textarea class="lego-cg-memo" data-cg-memo="1" placeholder="📝 途中式やメモ（例：hp=10→7→4→1→-2）">${escapeHtml(cs.memoText)}</textarea></div>`;
            }
            if (cs.luckyCaught) {
                extraHtml += `<div class="lego-cg-lucky-note">🍀 まぐれ正解キャッチ！「${cs.confidence === 'low' ? '🎲 勘' : '△ 迷い'}」で正解したため、下のリベンジ復習パネルへ追加したよ！</div>`;
            }

            const confHtml = !answered ? `
                <div class="lego-cg-conf-row">
                    <span>自信度：</span>
                    <button type="button" class="lego-cg-conf-btn c-high ${cs.confidence === 'high' ? 'active' : ''}" data-cg-conf="high">◎ 自信</button>
                    <button type="button" class="lego-cg-conf-btn c-mid ${cs.confidence === 'mid' ? 'active' : ''}" data-cg-conf="mid">△ 迷い</button>
                    <button type="button" class="lego-cg-conf-btn c-low ${cs.confidence === 'low' ? 'active' : ''}" data-cg-conf="low">🎲 勘</button>
                </div>` : '';

            const s2Label = cs.hintLevel === 0
                ? '② 💡 ヒント (1/2)'
                : (cs.hintLevel === 1 ? '② 💡 もう1歩ヒント (2/2)' : '② 💡 ヒント全開中 (2/2)');

            panel.innerHTML = `
                <div class="lego-cg-panel-head">
                    <span>🐣 3ステップ並走ガイド</span>
                    <span>${answered ? '✅ 解答済み' : '焦らず1ステップずつ進めよう！'}</span>
                </div>
                <div class="lego-cg-step-btns">
                    <button type="button" class="lego-cg-step-btn cyan ${cs.step1On ? 'active' : ''}" data-cg-s1="1">① 📍 見る場所</button>
                    <button type="button" class="lego-cg-step-btn ${cs.hintLevel > 0 ? 'active' : ''}" data-cg-s2="1">${s2Label}</button>
                    ${(can5050 || (cs.used5050 && !answered))
                        ? `<button type="button" class="lego-cg-step-btn pink ${cs.used5050 ? 'used' : ''}" data-cg-s3="1" ${cs.used5050 ? 'disabled' : ''}>${cs.used5050 ? '③ ✅ 50:50 絞込中' : '③ ✂️ 50:50 絞る＆理由'}</button>`
                        : ''}
                    <button type="button" class="lego-cg-step-btn cyan ${cs.memoOpen ? 'active' : ''}" data-cg-memo-btn="1">📝 メモ</button>
                </div>
                ${confHtml}
                ${extraHtml}
            `;

            panel.querySelector('[data-cg-s1]')?.addEventListener('click', () => {
                const s = getSound();
                if (s && s.playClick) s.playClick();
                cs.step1On = !cs.step1On;
                if (state.cgLastRingEl) {
                    state.cgLastRingEl.classList.remove('lego-guide-ring');
                    state.cgLastRingEl = null;
                }
                if (cs.step1On && step1.el) {
                    step1.el.classList.add('lego-guide-ring');
                    state.cgLastRingEl = step1.el;
                    step1.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
                syncGuideForContainer(container);
            });

            panel.querySelector('[data-cg-s2]')?.addEventListener('click', () => {
                const s = getSound();
                if (s && s.playClick) s.playClick();
                cs.hintLevel = cs.hintLevel < 2 ? cs.hintLevel + 1 : 2;
                syncGuideForContainer(container);
            });

            panel.querySelector('[data-cg-s3]')?.addEventListener('click', () => {
                if (cs.used5050) return;
                const s = getSound();
                if (s && s.playClick) s.playClick();
                const freshBtns = filterOptionButtons(card);
                const freshCorr = findCorrectOptionInfo(freshBtns, src);
                if (freshCorr.btnIdx < 0) return;

                const wrongs = freshBtns
                    .map((b, i) => ({ b, i, norm: normOptText(b.textContent) }))
                    .filter(x => x.i !== freshCorr.btnIdx);
                const pickCount = Math.min(2, Math.max(1, wrongs.length - 1));
                const chosen = wrongs.slice(0, pickCount);
                const elimDict = (src && src.elimReasons) || window.LEGO_QUIZ_ELIM || {};

                cs.used5050 = true;
                cs.elimKeys = new Set();
                cs.elimRows = chosen.map(it => {
                    cs.elimKeys.add(getOptKey(it.b, it.i));
                    const shortOpt = it.norm.length > 24 ? it.norm.slice(0, 24) + '…' : it.norm;
                    const reason = elimDict[it.norm] || elimDict[it.b.textContent.trim()] || '問題文や図表の条件・定義と矛盾するため候補から外せるよ！';
                    return { num: it.i + 1, shortOpt, reason };
                });
                syncGuideForContainer(container);
            });

            panel.querySelector('[data-cg-memo-btn]')?.addEventListener('click', () => {
                const s = getSound();
                if (s && s.playClick) s.playClick();
                cs.memoOpen = !cs.memoOpen;
                syncGuideForContainer(container);
            });

            panel.querySelector('[data-cg-memo]')?.addEventListener('input', (e) => {
                cs.memoText = e.target.value;
            });

            panel.querySelectorAll('[data-cg-conf]').forEach(cb => {
                cb.addEventListener('click', () => {
                    const s = getSound();
                    if (s && s.playClick) s.playClick();
                    cs.confidence = cb.dataset.cgConf;
                    syncGuideForContainer(container);
                });
            });
        }

        // ⑥ 解答後の「1行ポイント納得チェック」ボタン
        if (answered) {
            let gBox = card.querySelector('.lego-cg-gotit-box');
            if (!gBox) {
                const qTitle = (card.querySelector('.quiz-qtitle, .q-head, .quiz-title, h3, h4')?.textContent || 'この問題').trim().slice(0, 28);
                const qTextForTag = (card.querySelector('.quiz-qtext, .quiz-text, .q-text')?.textContent || '').trim();
                const pointLine = (src && src.guideHint) || detectTag(`${qTitle} ${qTextForTag}`).tip;
                gBox = document.createElement('div');
                gBox.className = 'lego-cg-gotit-box';
                gBox.innerHTML = `<span>💡 <strong>本番ポイント：</strong>${escapeHtml(pointLine)}</span><button type="button" class="lego-cg-gotit-btn" data-cg-gotit="1"></button>`;
                card.appendChild(gBox);
                gBox.querySelector('[data-cg-gotit]')?.addEventListener('click', () => {
                    const s = getSound();
                    if (s && s.playClick) s.playClick();
                    cs.gotIt = !cs.gotIt;
                    if (cs.gotIt) state.learnedPoints.set(qKey, `${qTitle}：${pointLine}`);
                    else state.learnedPoints.delete(qKey);
                    const gb = gBox.querySelector('[data-cg-gotit]');
                    if (gb) {
                        gb.classList.toggle('is-done', cs.gotIt);
                        gb.textContent = cs.gotIt ? '✅ 習得済み！' : '💡 なるほど！覚えた';
                    }
                    applyGoldBadgeIfClear();
                });
            }
            const gBtn = gBox.querySelector('[data-cg-gotit]');
            if (gBtn) {
                gBtn.classList.toggle('is-done', cs.gotIt);
                const nextGt = cs.gotIt ? '✅ 習得済み！' : '💡 なるほど！覚えた';
                if (gBtn.textContent !== nextGt) gBtn.textContent = nextGt;
            }
        } else {
            card.querySelector('.lego-cg-gotit-box')?.remove();
        }

        // ⑤ 強調語ピン留めイベント（1回委譲）
        if (!card.dataset.legoPinBound) {
            card.dataset.legoPinBound = '1';
            card.addEventListener('click', (e) => {
                const mk = e.target.closest('mark.lego-cg-trap');
                if (!mk) return;
                mk.classList.toggle('is-pinned');
            });
        }

        applyManualCutButtons(card, optBtns, cs);
        applyCutClasses(card, optBtns, cs);
        applyPostAnswerEnhancements(card, src, optBtns, answered);
    }

    function syncGuideForContainer(container) {
        if (!container || state._renderingGuideUI) return;
        state._renderingGuideUI = true;
        try {
            const cards = getQuizCards(container);
            if (!cards.length) return;
            ensureGuideControlBar(container);
            const extDL = hasExternalDeepLearn(container);
            syncFocusNav(container, cards);
            cards.forEach((card, idx) => {
                if (!extDL) applyTrapHighlightToCard(card, state.cgEnabled && state.cgTrapOn);
                renderGuidePanelForCard(card, idx, container);
            });
        } finally {
            state._renderingGuideUI = false;
        }
    }

    function setGuideMode(enabled) {
        state.cgEnabled = Boolean(enabled);
        try {
            localStorage.setItem(GUIDE_STORAGE_KEY, state.cgEnabled ? '1' : '0');
        } catch (_e) { /* ignore */ }
        if (!state.cgEnabled && state.cgLastRingEl) {
            state.cgLastRingEl.classList.remove('lego-guide-ring');
            state.cgLastRingEl = null;
        }
        if (!state.cgEnabled) {
            state.cgFocusMode = false;
            document.querySelectorAll('.lego-spot-pulse').forEach(el => el.classList.remove('lego-spot-pulse'));
        }
        syncAllQuizGuides();
    }

    /* -------- v5.0: ① スポットライト連動 / ② 解答後ミニ実験 / ③ 1コマ図解 / ⑤ 誤答反証 / ⑦ 拡大＆ペン -------- */
    function getSpotlightTargets(card) {
        const explicit = Array.from(card.querySelectorAll('[data-focus]'));
        if (explicit.length) return explicit;
        const auto = [];
        card.querySelectorAll('.mock-tbl td.q-blank, .mock-tbl th.q-blank, .mock-dncl-body .blank, .cell-blank').forEach(el => {
            auto.push(el);
        });
        if (!auto.length) {
            card.querySelectorAll('.mock-tbl tbody tr').forEach(tr => {
                if (/[？?※]/.test(tr.textContent || '')) auto.push(tr);
            });
        }
        if (!auto.length) {
            card.querySelectorAll('.mock-code-line').forEach(ln => {
                if (/(もし|for|while|繰り返|比較)/.test(ln.textContent || '')) auto.push(ln);
            });
        }
        return auto.slice(0, 6);
    }

    function applySpotlightForCard(card, active) {
        const prev = card.querySelectorAll('.lego-spot-pulse');
        if (!active) {
            prev.forEach(el => el.classList.remove('lego-spot-pulse'));
            return;
        }
        const targets = getSpotlightTargets(card);
        if (!targets.length) return;
        targets.forEach(el => {
            if (!el.classList.contains('lego-spot-pulse')) el.classList.add('lego-spot-pulse');
        });
    }

    function attachVisZoomButtons(card) {
        card.querySelectorAll('.mock-vis-wrap').forEach(wrap => {
            const cap = wrap.querySelector('.mock-vis-cap');
            if (!cap || cap.querySelector('.lego-vis-zoom-btn')) return;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'lego-vis-zoom-btn';
            btn.textContent = '🔍 拡大＆ペン';
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                openSvgZoom(wrap);
            });
            cap.appendChild(btn);
        });
        // ⑥ LegoSuite (.ls-figure-box) へも拡大＆ペンを開通
        card.querySelectorAll('.ls-figure-box').forEach(box => {
            const title = box.querySelector('.ls-figure-title');
            if (!title || title.querySelector('.lego-vis-zoom-btn')) return;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'lego-vis-zoom-btn';
            btn.textContent = '🔍 拡大＆ペン';
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                openSvgZoom(box);
            });
            title.appendChild(btn);
        });
    }

    /* -------- v6.0: ① 1秒かみくだき用語ポップ辞書（約60語） -------- */
    const GLOSSARY_DICT = {
        '無方式主義': ['登録や届出なしで、作品を作った瞬間に自動で権利が発生する仕組み。', 'コタツで描いたイラストにその場で光る盾が付く感じペン！'],
        '産業財産権': ['特許・実用新案・意匠・商標の4つ。特許庁への出願と登録が必須。', '役所の窓口に書類を持って並ぶ3匹の柴犬のイメージワン！'],
        'パブリックドメイン': ['保護期間が切れるなどして、誰でも自由に使えるようになった状態。', '昔のクラシック曲はみんなのもの。自演投稿もOKタコ！'],
        'クリエイティブ・コモンズ': ['作者が「この条件を守れば使っていいよ」と示す国際ライセンス記号。', 'BY(表示)・NC(非営利)・ND(改変禁止)・SA(継承)の4つ！'],
        '同一性保持権': ['作品を作者の意に反して勝手に書き換えられない権利（著作者人格権）。', '人の文章を勝手に面白く改変して引用するのはNGだよ！'],
        'ジオタグ': ['写真ファイルに自動で埋め込まれる撮影場所（GPS緯度・経度）のデータ。', 'SNS投稿前にスマホ設定で位置情報OFFにしようペン！'],
        'Exif': ['写真に保存される撮影日時・機種・GPS位置などの隠しメモ情報。', 'ファイル名を英語に変えてもExifは消えないから要注意！'],
        'ランサムウェア': ['PCのファイルを勝手に暗号化し「元に戻すなら身代金」と脅すウイルス。', '感染疑いの1秒目はLANケーブルをぶっち切るのが鉄則！'],
        '二要素認証': ['知識(PW)・所持(スマホ)・生体(指紋)から「異なる2種類」を使う認証。', 'PW＋秘密の質問は同じ「知識」同士なので二要素じゃないよ！'],
        'BCC': ['他の受信者にメールアドレスを見せない一斉メール送信用の宛先欄。', '面識のない人へCCやTOで送るとアドレス漏えい事故になるよ！'],
        'ユニバーサルデザイン': ['年齢・障害・言語に関わらず、最初から誰でも使いやすい設計。', '色だけでなく形や記号も併記するとみんなに優しいよ！'],
        'コントラスト': ['文字と背景の明るさ（明度）の差。大きいほどクッキリ読みやすい。', '白黒印刷してつぶれる配色はコントラスト不足のサイン！'],
        '標本化': ['連続的なアナログ波を、一定の時間間隔ごとに切り取って読む工程。', 'アナログ→デジタル化の1番最初（サンプリング）だよ！'],
        '量子化': ['標本化で取った高さを、決められた段階（整数値）に丸める工程。', 'デジタル化2番目。段階数＝2のビット乗で決まるよ！'],
        '符号化': ['量子化した整数値を、0と1の2進数ビット列に直す最後の工程。', '標本化 → 量子化 → 符号化 の順番を丸暗記しよう！'],
        '2の補数': ['コンピュータで負の整数を表す方式。全ビット反転して＋1する。', '4bitなら -8 〜 +7（0が正側なので負が1個多いよ）。'],
        'ビットシフト': ['2進数の並びを左・右へずらす操作。左1bitで×2倍、右1bitで÷2。', '空いた端っこには原則 0 を埋めて数えるよ！'],
        'オーバーフロー': ['計算結果が箱の桁数に入りきらず、あふれて正しい値にならない現象。', '電卓の4マス画面から数字ブロックが落ちる感じちく！'],
        '丸め誤差': ['小数を限られた桁数で四捨五入・切り捨てした時に出るわずかなズレ。', '0.1を2進数で無限に書けないから少しずつ誤差が溜まるよ。'],
        'ハフマン符号': ['よく出る文字に短い符号、珍しい文字に長い符号を振る可逆圧縮。', '全部の出現回数が均等なデータだと全然縮まないよ！'],
        '接頭語条件': ['どの符号も他の符号の先頭と重ならない条件。区切りなしで復号可能。', 'すべての文字を「木の葉」に置けば自動で満たすよ！'],
        'パリティビット': ['送信データの「1の個数」を偶数（または奇数）にそろえる誤り検査ビット。', '1次元だと2bit同時誤りはすり抜け、2次元なら1bit訂正可！'],
        '二分探索': ['整列済み配列の中央と比べ、毎回候補を半分に捨てて探す高速探索。', '1000件でも最大約10回！整列済みが絶対条件だよ！'],
        '線形探索': ['配列の先頭から1つずつ順番に調べる探索。未整列でも使える。', '最大比較回数はデータ数 N 回そのままだよ。'],
        'バブルソート': ['隣り合う2つを比べて順番が逆なら交換するのを繰り返す整列法。', '比較回数は n×(n-1)÷2 回（二重ループなので O(n²)）。'],
        '選択ソート': ['未整列部分から最小値を見つけ出し、先頭要素と1回だけ交換する整列法。', '1周目では途中の要素は動かさないのが見分けるコツ！'],
        '幅優先探索': ['スタートから近い順に広く探索する方法。キュー（FIFO）を使う。', '重みのない迷路で最短手数を必ず見つけられる強みがあるよ！'],
        '深さ優先探索': ['行けるところまで奥へ潜り、行き止まりで戻る探索。スタック（LIFO）を使う。', '迷路の枝を1本ずつ奥まで攻めていくスタイルだよ。'],
        'キュー': ['先に入れたデータから先に出る「先入れ先出し（FIFO）」構造。', 'レジ待ちの行列と同じ！幅優先探索（BFS）で使うよ。'],
        'スタック': ['最後に入れたデータから先に出る「後入れ先出し（LIFO）」構造。', '積み上げたお皿・本の山と同じ！深さ優先探索で使うよ。'],
        '計算量': ['データ数 n が増えたときに処理回数がどのくらい増えるかの目安。', 'O(n²) は n が10倍になると処理が約100倍かかるよ！'],
        'DNS': ['ドメイン名（例 lms.gakkou.jp）をIPアドレスへ変換する仕組み。', 'インターネットの電話帳！まずここで住所を調べるよ。'],
        'IPアドレス': ['ネットワーク上で機器を識別する論理的な住所（例 203.0.113.2）。', 'インターネット層でルータがこれを見て転送先を決めるよ！'],
        'ポート番号': ['1台のコンピュータ内のどのアプリ窓口へ渡すか区別する番号。', 'HTTP=80、HTTPS=443、DNS=53、SMTP=25 を覚えよう！'],
        'TCP': ['到達確認・順序保証・再送制御を備えた確実性重視の通信プロトコル。', 'Webやファイル転送など、1文字でも欠けると困る通信向き！'],
        'UDP': ['再送などの確認を省いた低遅延・高速重視の通信プロトコル。', '音声通話やライブ配信など、リアルタイム性重視の通信向き！'],
        'HTTPS': ['HTTPにTLS暗号化を加えた安全なWeb通信（標準ポート443）。', '鍵マークが付いて盗聴・改ざん・なりすましを防げるよ！'],
        '公開鍵暗号': ['暗号化に「公開鍵」、復号に本人だけの「秘密鍵」を使う暗号方式。', '誰でも閉められる南京錠を配り、開ける鍵は自分だけ持つよ！'],
        '共通鍵暗号': ['暗号化と復号に同じ1本の鍵を使う方式。高速だが鍵の受け渡しが課題。', '鍵を途中で盗まれたら全部読まれちゃうのが弱点だよ。'],
        'デジタル署名': ['送信者の「秘密鍵」で作成し、受信者が「公開鍵」で本人と改ざんを検証。', '公開鍵暗号とは鍵を使う向きが逆になるから要注意！'],
        'ファイアウォール': ['ルール表に基づき通信を許可／拒否して内部網を守る防火壁。', '表の上から順に照合して最初に当てはまった行を実行するよ！'],
        'ホワイトリスト': ['「必要なものだけ許可し、その他すべてを拒否する」安全重視の方針。', 'ブラックリスト（危ないものだけ拒否）と逆の考え方だよ。'],
        'DDoS': ['複数の踏み台端末から一斉に大量通信を送り、サーバを停止させる攻撃。', '何百人も同時にレジに押しかけてパンクさせるイメージ！'],
        'フィッシング': ['本物そっくりの偽サイトへ誘導してIDやパスワードを盗み取る手口。', 'メールのURLをすぐ踏まず、公式ブックマークから開こう！'],
        'クロス集計': ['2つ以上の条件を組み合わせて縦・横に集計し、傾向や偏りを探す表。', '縦横の合計から空欄を逆算できる定番問題だよ！'],
        'シンプソンのパラドックス': ['全体集計と条件別（層別）集計で大小順位が逆転する現象。', '分母（母数）の偏りが原因！必ず条件別に確認しよう。'],
        '層別': ['データを背景条件（男女・投手左右など）ごとにグループ分けして分析すること。', 'シンプソンの逆転を見抜くための最強テクニックだよ！'],
        'モデル化': ['現実の複雑な現象から本質だけ抜き出し、図や式へ単純化すること。', '単純化するため「現実との誤差」は必ず生じうるよ！'],
        '一様乱数': ['指定範囲のどの数も同じ確率で出る乱数（多くは 0以上1未満）。', '確率0.30なら「r < 0.30」の幅0.30区間を割り当てるよ！'],
        '帰無仮説': ['仮説検定で「差や効果は無い（偶然だ）」と仮に立てる出発点の仮説。', 'これを棄却できるくらい珍しい確率(p値)か調べるよ！'],
        '有意水準': ['「偶然とは言いにくい」と判断する基準ライン（一般に 5% や 1%）。', '結果を見た後に都合よく変更するのは絶対NGだよ！'],
        'p値': ['帰無仮説のもとで、観測結果以上に極端なことが起きる確率。', 'p値 < 有意水準なら棄却、p値 ≧ 有意水準なら棄却できない！'],
        '棄却': ['p値が有意水準未満のとき、帰無仮説を退けて差があると判断すること。', '「棄却できない」は「効果ゼロの証明」ではないのが頻出罠！'],
        '最小二乗法': ['各点と直線の縦ズレ（残差）の二乗和を最小にする回帰直線の求め方。', 'ただの残差の和だとプラスとマイナスが打ち消し合うから二乗するよ。'],
        '回帰直線': ['散布図の傾向を最もよく表す直線（y = ax + b）。予測に使う。', '傾き a の符号と相関係数 r の符号は必ず一致するよ！'],
        '残差': ['実測値から予測値（回帰直線上の値）を引いた縦のズレ（誤差）。', '予測の当たり具合をチェックするときにプロットするよ。'],
        '外れ値': ['他のデータから極端に大きく離れた異常値・極端な値。', '平均・相関係数・回帰直線を大きく歪めるから要注意！'],
        '外挿': ['観測したデータ範囲の外側まで回帰直線を延ばして予測すること。', '範囲外では傾向が変わりやすく、予測が大きく外れる危険あり！'],
        '相関係数': ['2変数の直線的な関係の向きと強さを -1〜+1 で表す指標（r）。', '相関があっても「因果関係（Aが原因でBが起きる）」は断定不可！'],
        '因果関係': ['一方（原因）を変えると他方（結果）が直接変わるという結びつき。', 'アイスと水難事故は「気温」という第三の要因（疑似相関）に注意！'],
        '四分位範囲': ['第3四分位数（Q3）から第1四分位数（Q1）を引いた箱全体の幅。', '真ん中50%の散らばり具合を表し、外れ値に影響されにくいよ！'],
        '箱ひげ図': ['最小値・Q1・中央値・Q3・最大値の5数要約をひと目で見る図。', '箱の幅が小さいほど中央付近にデータがぎゅっと集まっているよ！'],
    };
    const GLOSS_KEYS = Object.keys(GLOSSARY_DICT).sort((a, b) => b.length - a.length);
    const GLOSS_RE = new RegExp(`(${GLOSS_KEYS.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');

    function closeGlossPop() {
        document.getElementById('lego-gloss-pop-bg')?.remove();
    }

    function openGlossPop(term) {
        const entry = GLOSSARY_DICT[term];
        if (!entry) return;
        closeGlossPop();
        const bg = document.createElement('div');
        bg.id = 'lego-gloss-pop-bg';
        bg.className = 'lego-gloss-pop-bg';
        bg.setAttribute('role', 'dialog');
        bg.setAttribute('aria-modal', 'true');
        bg.innerHTML = `
            <div class="lego-gloss-pop">
                <div class="lego-gloss-pop-head">
                    <strong>📖 ${escapeHtml(term)}</strong>
                    <button type="button" class="lego-gloss-pop-close" id="lego-gloss-close">✕</button>
                </div>
                <p class="lego-gloss-pop-desc">${escapeHtml(entry[0])}</p>
                <p class="lego-gloss-pop-ex">💬 ${escapeHtml(entry[1])}</p>
            </div>`;
        bg.addEventListener('click', (e) => {
            if (e.target === bg) closeGlossPop();
        });
        bg.querySelector('#lego-gloss-close')?.addEventListener('click', closeGlossPop);
        document.body.appendChild(bg);
        const s = getSound();
        if (s && s.playClick) s.playClick();
    }

    function applyGlossaryToEl(el) {
        if (!el || el.dataset.legoGlossApplied === '1') return;
        el.dataset.legoGlossApplied = '1';
        const walk = (node) => {
            if (node.nodeType === 3) {
                const txt = node.nodeValue;
                if (!txt || txt.length < 2) return;
                GLOSS_RE.lastIndex = 0;
                if (!GLOSS_RE.test(txt)) return;
                GLOSS_RE.lastIndex = 0;
                const span = document.createElement('span');
                span.innerHTML = escapeHtml(txt).replace(GLOSS_RE, (m) => `<span class="lego-gloss-term" tabindex="0" role="button" data-term="${escapeHtml(m)}">${escapeHtml(m)}</span>`);
                node.parentNode.replaceChild(span, node);
            } else if (node.nodeType === 1) {
                const tg = node.tagName;
                if (['CODE', 'MARK', 'SCRIPT', 'STYLE', 'SVG', 'BUTTON', 'INPUT', 'TEXTAREA'].includes(tg)) return;
                if (node.classList && (node.classList.contains('lego-gloss-term') || node.classList.contains('mock-vis-wrap'))) return;
                Array.from(node.childNodes).forEach(walk);
            }
        };
        walk(el);
    }

    function watchGlossaryClicks() {
        if (document.body.dataset.legoGlossBound) return;
        document.body.dataset.legoGlossBound = '1';
        document.body.addEventListener('click', (e) => {
            const tm = e.target.closest('.lego-gloss-term');
            if (!tm) return;
            e.stopPropagation();
            openGlossPop(tm.dataset.term || tm.textContent.trim());
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeGlossPop();
        });
    }

    /* -------- v6.0: ② 正解直後「なぜそうなる？ 1タップ理由チェック」 -------- */
    function mountWhyCheck(card, src, qKey) {
        if (!state.cgEnabled || card.querySelector('.lego-why-box')) return;
        const okTextRaw = String((src && (src.guideHint || src.exp)) || '').trim();
        if (!okTextRaw) return;
        const okShort = okTextRaw.length > 46 ? okTextRaw.slice(0, 46) + '…' : okTextRaw;
        const poolNg = [
            '数値や記号をそのまま暗記した勘が当たっただけ',
            '問題文の雰囲気だけで一番長い選択肢を選んだ',
            '他の選択肢と文字数が違うという理由だけで決めた',
            '条件（以上/未満・反転・分母）は特に確認していない',
        ];
        const seed = qKey.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);
        const ng1 = poolNg[seed % poolNg.length];
        const ng2 = poolNg[(seed + 1) % poolNg.length];
        const items = [
            { text: okShort, ok: true },
            { text: ng1, ok: false },
            { text: ng2, ok: false },
        ];
        const shift = seed % 3;
        const ordered = [items[shift], items[(shift + 1) % 3], items[(shift + 2) % 3]];
        const box = document.createElement('div');
        box.className = 'lego-why-box';
        box.innerHTML = `
            <strong class="why-head">🗣️ 3秒定着チェック：結局なにが決め手だった？</strong>
            <div class="lego-why-opts">${ordered.map(it => `<button type="button" class="lego-why-btn" data-why-ok="${it.ok ? '1' : '0'}">${escapeHtml(it.text)}</button>`).join('')}</div>
            <div class="lego-why-res"></div>`;
        box.querySelectorAll('.lego-why-btn').forEach(b => {
            b.addEventListener('click', () => {
                const isOk = b.dataset.whyOk === '1';
                const s = getSound();
                if (isOk) {
                    b.classList.add('is-ok');
                    box.querySelector('.lego-why-res').textContent = '🎯 理由まで言語化クリア！本番でも再現できるよ！';
                    if (s && s.playSuccess) s.playSuccess();
                } else {
                    b.classList.add('is-ng');
                    box.querySelector('.lego-why-res').textContent = '💡 惜しい！「決め手のルール・条件」の方を選び直してみよう！';
                    if (s && s.playClick) s.playClick();
                }
            });
        });
        const gotIt = card.querySelector('.lego-cg-gotit-box');
        if (gotIt) gotIt.insertAdjacentElement('beforebegin', box);
        else card.appendChild(box);
    }

    /* -------- v6.0: ⑥ モーダル演習（.lego-exam-q）＆ LegoSuite（.ls-figure-box）一括開通 -------- */
    function enhanceMiniExamAndSuite() {
        // 1) createMiniExamModal 型 (.lego-exam-q)
        document.querySelectorAll('.lego-exam-q').forEach((box) => {
            attachVisZoomButtons(box);
            box.querySelectorAll('.lego-exam-q-text, .lego-exam-exp').forEach(el => applyGlossaryToEl(el));
            const answered = Boolean(box.querySelector('.lego-exam-opt.correct, .lego-exam-opt.wrong'));
            const qKey = 'me-' + (box.querySelector('.lego-exam-q-title')?.textContent || '').slice(0, 24);
            const cs = getCardGuideState(qKey);
            enhanceMockTablesAndReveals(box, cs, answered);
            box.querySelectorAll('.lego-concept-card img').forEach(im => {
                if (im.dataset.zoomBound) return;
                im.dataset.zoomBound = '1';
                im.addEventListener('click', (e) => {
                    e.stopPropagation();
                    openSvgZoom(im);
                });
            });
        });
        // 2) LegoSuite 型 (.ls-q-card / .ls-figure-box)
        document.querySelectorAll('#ls-q-list, .ls-modal-body, .ls-figure-box').forEach(root => {
            attachVisZoomButtons(root);
            root.querySelectorAll('.ls-passage-text').forEach(el => applyGlossaryToEl(el));
        });
    }

    function renderMiniLabHtml(type, cfg) {
        if (type === 'dncl-step') {
            return `
                <div class="lego-lab-head">
                    <span>▶ ミニ実験：1行ずつトレース再生</span>
                    <div class="lego-lab-btns">
                        <button type="button" class="lego-lab-btn primary" data-lab-act="step">▶ 1行進める</button>
                        <button type="button" class="lego-lab-btn" data-lab-act="reset">↺ 最初へ</button>
                    </div>
                </div>
                <div class="lego-lab-trace-slot"></div>`;
        }
        if (type === 'extrapolation') {
            return `
                <div class="lego-lab-head">
                    <span>📈 ミニ実験：外挿スライダー（直線予測 vs 現実の飽和曲線）</span>
                </div>
                <div class="lego-lab-slider-row">
                    <span>予測したい x = <strong class="lego-lab-xval">40</strong></span>
                    <input type="range" min="10" max="120" step="5" value="40" data-lab-range="1">
                    <span class="lego-lab-zone" style="font-weight:900; color:#86EFAC;">観測範囲（内挿）</span>
                </div>
                <div class="lego-lab-svg-slot"></div>
                <div class="lego-lab-note lego-lab-ext-note">スライダーを右（x &gt; 40 の外挿エリア）へ動かしてズレを見てみよう！</div>`;
        }
        if (type === 'outlier') {
            return `
                <div class="lego-lab-head">
                    <span>⚖️ ミニ実験：外れ値（190点）を1人足したらどう動く？</span>
                    <div class="lego-lab-btns">
                        <button type="button" class="lego-lab-btn primary" data-lab-act="toggle-outlier">＋ 外れ値 190点 を追加</button>
                    </div>
                </div>
                <div class="lego-lab-svg-slot"></div>
                <div class="lego-lab-note lego-lab-out-note">元データ [40, 50, 55, 60, 65] の平均と中央値を比べよう！</div>`;
        }
        if (type === 'simpson') {
            return `
                <div class="lego-lab-head">
                    <span>🔀 ミニ実験：シンプソンの逆転ワンタップ比較</span>
                    <div class="lego-lab-btns">
                        <button type="button" class="lego-lab-btn primary active" data-lab-act="sim-all">単純集計（全体）</button>
                        <button type="button" class="lego-lab-btn" data-lab-act="sim-cross">クロス集計（左右別）</button>
                    </div>
                </div>
                <div class="lego-lab-svg-slot"></div>
                <div class="lego-lab-note lego-lab-sim-note">全体だけ見ると A(.300) が B(.260) に勝っているように見えるよ…</div>`;
        }
        if (type === 'binary-shift') {
            return `
                <div class="lego-lab-head">
                    <span>💡 ミニ実験：4bitスイッチ ＆ 左シフト（×2倍）体感</span>
                    <div class="lego-lab-btns">
                        <button type="button" class="lego-lab-btn primary" data-lab-act="shl">≪ 左シフト（×2）</button>
                        <button type="button" class="lego-lab-btn" data-lab-act="shr">≫ 右シフト（÷2）</button>
                    </div>
                </div>
                <div class="lego-lab-bits"></div>
                <div class="lego-lab-note lego-lab-bin-note"></div>`;
        }
        return '';
    }

    function mountMiniLab(card, wrap, src) {
        if (card.querySelector('.lego-mini-lab')) return;
        const type = (src && src.miniLab && src.miniLab.type) || (wrap && wrap.dataset.lab) || '';
        if (!type) return;
        let steps = (src && src.miniLab && src.miniLab.steps) || null;
        if (!steps && wrap && wrap.dataset.labSteps) {
            try { steps = JSON.parse(wrap.dataset.labSteps); } catch (_e) { steps = null; }
        }
        const lab = document.createElement('div');
        lab.className = 'lego-mini-lab';
        lab.dataset.labType = type;
        const inner = renderMiniLabHtml(type, { steps });
        if (!inner) return;
        lab.innerHTML = inner;

        const expAnchor = card.querySelector('.quiz-exp, .q-exp');
        if (expAnchor) expAnchor.insertAdjacentElement('afterend', lab);
        else card.appendChild(lab);

        const s = () => getSound();

        if (type === 'dncl-step' && Array.isArray(steps) && steps.length) {
            let stepIdx = -1;
            const slot = lab.querySelector('.lego-lab-trace-slot');
            const keys = Object.keys(steps[0].vars || {});
            const renderStep = () => {
                card.querySelectorAll('.mock-code-line').forEach(ln => ln.classList.remove('is-step-active'));
                if (stepIdx >= 0 && stepIdx < steps.length) {
                    const st = steps[stepIdx];
                    const lnEl = card.querySelector(`.mock-code-line[data-line-idx="${st.line - 1}"]`);
                    if (lnEl) lnEl.classList.add('is-step-active');
                }
                const rows = steps.slice(0, Math.max(0, stepIdx + 1)).map((st, i) => `
                    <tr style="${i === stepIdx ? 'background:rgba(250,204,21,0.18);' : ''}">
                        <td><strong>${i + 1}</strong></td>
                        <td>L${escapeHtml(String(st.line))}</td>
                        ${keys.map(k => `<td><code>${escapeHtml(String(st.vars[k]))}</code></td>`).join('')}
                        <td style="text-align:left;">${escapeHtml(st.note || '')}</td>
                    </tr>`).join('');
                slot.innerHTML = `
                    <table class="mock-tbl" style="margin-top:4px;">
                        <thead><tr><th>順</th><th>行</th>${keys.map(k => `<th>${escapeHtml(k)}</th>`).join('')}<th>変化メモ</th></tr></thead>
                        <tbody>${rows || `<tr><td colspan="${keys.length + 3}" style="color:#94A3B8;">「▶ 1行進める」を押すと上から1コマずつ動くよ！</td></tr>`}</tbody>
                    </table>`;
            };
            renderStep();
            lab.querySelector('[data-lab-act="step"]')?.addEventListener('click', () => {
                if (s()?.playClick) s().playClick();
                if (stepIdx < steps.length - 1) stepIdx++;
                renderStep();
            });
            lab.querySelector('[data-lab-act="reset"]')?.addEventListener('click', () => {
                if (s()?.playClick) s().playClick();
                stepIdx = -1;
                renderStep();
            });
        } else if (type === 'extrapolation') {
            const slot = lab.querySelector('.lego-lab-svg-slot');
            const rng = lab.querySelector('[data-lab-range]');
            const xv = lab.querySelector('.lego-lab-xval');
            const zone = lab.querySelector('.lego-lab-zone');
            const note = lab.querySelector('.lego-lab-ext-note');
            const drawExt = (x) => {
                const linY = 12 + 0.9 * x;
                const realY = 10 + 48 * (1 - Math.exp(-x / 35));
                const diff = Math.abs(linY - realY).toFixed(1);
                const sx = (v) => 44 + (v / 125) * 485;
                const sy = (v) => 122 - (v / 130) * 104;
                let curve = '';
                for (let t = 5; t <= 120; t += 5) curve += `${t === 5 ? 'M' : 'L'}${sx(t).toFixed(1)},${sy(10 + 48 * (1 - Math.exp(-t / 35))).toFixed(1)} `;
                if (xv) xv.textContent = String(x);
                if (zone) {
                    zone.textContent = x <= 40 ? '🟢 観測範囲（内挿）' : '🔴 観測外エリア（外挿！）';
                    zone.style.color = x <= 40 ? '#86EFAC' : '#FCA5A5';
                }
                if (note) {
                    note.textContent = x <= 40
                        ? `x=${x}：直線予測 ${linY.toFixed(1)} vs 実態 ${realY.toFixed(1)}（ズレ ${diff}）→ 観測範囲内ならかなり近い！`
                        : `⚠️ x=${x}（外挿）：直線予測 ${linY.toFixed(1)} vs 実態 ${realY.toFixed(1)} → ズレ ${diff} と大ハズレ！`;
                }
                slot.innerHTML = `<svg viewBox="0 0 560 142" style="width:100%;height:auto;display:block;border-radius:6px;background:#050D1C;">
                    <rect x="${sx(10)}" y="14" width="${sx(40) - sx(10)}" height="108" fill="rgba(16,185,129,0.14)"/>
                    <rect x="${sx(40)}" y="14" width="${sx(120) - sx(40)}" height="108" fill="rgba(239,68,68,0.12)"/>
                    <line x1="44" y1="122" x2="534" y2="122" stroke="#64748B" stroke-width="1.5"/>
                    <line x1="44" y1="14" x2="44" y2="122" stroke="#64748B" stroke-width="1.5"/>
                    <line x1="${sx(40)}" y1="14" x2="${sx(40)}" y2="122" stroke="#FACC15" stroke-dasharray="4 3" stroke-width="1.5"/>
                    <path d="${curve}" fill="none" stroke="#34D399" stroke-width="2.6"/>
                    <line x1="${sx(10)}" y1="${sy(12 + 9)}" x2="${sx(120)}" y2="${sy(12 + 108)}" stroke="#FB7185" stroke-width="2.2" stroke-dasharray="6 4"/>
                    <line x1="${sx(x)}" y1="${sy(linY)}" x2="${sx(x)}" y2="${sy(realY)}" stroke="#FACC15" stroke-width="2.4"/>
                    <circle cx="${sx(x)}" cy="${sy(linY)}" r="5" fill="#FB7185"/>
                    <circle cx="${sx(x)}" cy="${sy(realY)}" r="5" fill="#34D399"/>
                    <text x="${sx(25)}" y="26" fill="#86EFAC" font-size="9.5" text-anchor="middle">内挿10〜40</text>
                    <text x="${sx(82)}" y="26" fill="#FCA5A5" font-size="9.5" text-anchor="middle">外挿（危険ゾーン）</text>
                    <text x="530" y="136" fill="#94A3B8" font-size="9.5" text-anchor="end">x（入力値）</text>
                    <text x="${sx(x)}" y="11" fill="#FEF08A" font-size="9.5" font-weight="bold" text-anchor="middle">▼ x=${x}</text>
                </svg>`;
            };
            drawExt(40);
            rng?.addEventListener('input', () => drawExt(Number(rng.value)));
        } else if (type === 'outlier') {
            let withOut = false;
            const slot = lab.querySelector('.lego-lab-svg-slot');
            const note = lab.querySelector('.lego-lab-out-note');
            const btn = lab.querySelector('[data-lab-act="toggle-outlier"]');
            const drawOut = () => {
                const arr = withOut ? [40, 50, 55, 60, 65, 190] : [40, 50, 55, 60, 65];
                const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
                const sArr = arr.slice().sort((a, b) => a - b);
                const mid = Math.floor(sArr.length / 2);
                const med = sArr.length % 2 ? sArr[mid] : (sArr[mid - 1] + sArr[mid]) / 2;
                const sx = (v) => 38 + (v / 200) * 484;
                if (btn) {
                    btn.textContent = withOut ? '↩ 外れ値を外す' : '＋ 外れ値 190点 を追加';
                    btn.classList.toggle('active', withOut);
                }
                if (note) {
                    note.textContent = withOut
                        ? `外れ値190を追加 → 平均は ${mean.toFixed(1)} へ大ジャンプ！でも中央値は ${med.toFixed(1)} のまま！`
                        : `元データ [40, 50, 55, 60, 65]：平均 = ${mean.toFixed(1)}、中央値 = ${med.toFixed(1)}（ほぼ同じ）`;
                }
                slot.innerHTML = `<svg viewBox="0 0 560 98" style="width:100%;height:auto;display:block;border-radius:6px;background:#050D1C;">
                    <line x1="38" y1="68" x2="522" y2="68" stroke="#64748B" stroke-width="2"/>
                    ${[0, 50, 100, 150, 200].map(v => `<text x="${sx(v)}" y="85" fill="#94A3B8" font-size="9.5" text-anchor="middle">${v}</text>`).join('')}
                    ${arr.map(v => `<circle cx="${sx(v)}" cy="68" r="${v === 190 ? 8 : 5.5}" fill="${v === 190 ? '#FB7185' : '#38BDF8'}" stroke="#FFF" stroke-width="1.2"/>`).join('')}
                    <line x1="${sx(med)}" y1="22" x2="${sx(med)}" y2="64" stroke="#34D399" stroke-width="3"/>
                    <text x="${sx(med)}" y="16" fill="#86EFAC" font-size="10.5" font-weight="bold" text-anchor="middle">中央 ${med.toFixed(1)}</text>
                    <line x1="${sx(mean)}" y1="36" x2="${sx(mean)}" y2="64" stroke="#FACC15" stroke-width="3"/>
                    <text x="${sx(mean)}" y="31" fill="#FEF08A" font-size="10.5" font-weight="bold" text-anchor="middle">平均 ${mean.toFixed(1)}</text>
                </svg>`;
            };
            drawOut();
            btn?.addEventListener('click', () => {
                if (s()?.playClick) s().playClick();
                withOut = !withOut;
                drawOut();
            });
        } else if (type === 'simpson') {
            const slot = lab.querySelector('.lego-lab-svg-slot');
            const note = lab.querySelector('.lego-lab-sim-note');
            const bAll = lab.querySelector('[data-lab-act="sim-all"]');
            const bCr = lab.querySelector('[data-lab-act="sim-cross"]');
            const drawSim = (mode) => {
                bAll?.classList.toggle('active', mode === 'all');
                bCr?.classList.toggle('active', mode === 'cross');
                if (mode === 'all') {
                    if (note) note.textContent = '単純集計では A(.300) が上。でも実は「打ちやすい右投手」との対戦数に偏りがある！';
                    slot.innerHTML = `<svg viewBox="0 0 560 90" style="width:100%;height:auto;display:block;border-radius:6px;background:#050D1C;">
                        <text x="16" y="20" fill="#FDE68A" font-size="11" font-weight="bold">【全体】打率比較</text>
                        <text x="16" y="45" fill="#E2E8F0" font-size="11">選手A (30/100)</text>
                        <rect x="130" y="33" width="300" height="16" rx="3" fill="#EF4444"/><text x="440" y="46" fill="#FCA5A5" font-size="11.5" font-weight="bold">.300 ← 1位に見せかけ！</text>
                        <text x="16" y="72" fill="#E2E8F0" font-size="11">選手B (26/100)</text>
                        <rect x="130" y="60" width="260" height="16" rx="3" fill="#22D3EE"/><text x="400" y="73" fill="#BAE6FD" font-size="11.5" font-weight="bold">.260</text>
                    </svg>`;
                } else {
                    if (note) note.textContent = '🔥 逆転！投手左右別（層別）にすると、対右も対左も「選手B」の方が高打率！これがシンプソンのパラドックス！';
                    slot.innerHTML = `<svg viewBox="0 0 560 112" style="width:100%;height:auto;display:block;border-radius:6px;background:#050D1C;">
                        <text x="16" y="19" fill="#86EFAC" font-size="11" font-weight="bold">【対右投手】</text>
                        <text x="16" y="38" fill="#E2E8F0" font-size="10.5">A: 28/80</text><rect x="92" y="27" width="245" height="12" rx="2" fill="#EF4444"/><text x="345" y="37" fill="#FCA5A5" font-size="10.5">.350</text>
                        <text x="16" y="54" fill="#E2E8F0" font-size="10.5">B: 8/20</text><rect x="92" y="43" width="280" height="12" rx="2" fill="#22C55E"/><text x="380" y="53" fill="#86EFAC" font-size="10.5" font-weight="bold">.400 ✓ Bが上！</text>
                        <text x="16" y="75" fill="#86EFAC" font-size="11" font-weight="bold">【対左投手】</text>
                        <text x="16" y="92" fill="#E2E8F0" font-size="10.5">A: 2/20</text><rect x="92" y="81" width="70" height="12" rx="2" fill="#EF4444"/><text x="170" y="91" fill="#FCA5A5" font-size="10.5">.100</text>
                        <text x="16" y="106" fill="#E2E8F0" font-size="10.5">B: 18/80</text><rect x="92" y="95" width="158" height="12" rx="2" fill="#22C55E"/><text x="258" y="105" fill="#86EFAC" font-size="10.5" font-weight="bold">.225 ✓ Bが上！</text>
                    </svg>`;
                }
            };
            drawSim('all');
            bAll?.addEventListener('click', () => { if (s()?.playClick) s().playClick(); drawSim('all'); });
            bCr?.addEventListener('click', () => { if (s()?.playClick) s().playClick(); drawSim('cross'); });
        } else if (type === 'binary-shift') {
            let bits = [0, 0, 1, 1];
            const box = lab.querySelector('.lego-lab-bits');
            const note = lab.querySelector('.lego-lab-bin-note');
            const drawBin = () => {
                const val = bits[0] * 8 + bits[1] * 4 + bits[2] * 2 + bits[3];
                box.innerHTML = bits.map((b, i) => `
                    <button type="button" class="lego-bit-tile ${b ? 'is-on' : ''}" data-bi="${i}">
                        <small>2^${3 - i} = ${8 >> i}</small>${b}
                    </button>`).join('');
                note.textContent = `2進数 ${bits.join('')} ＝ 10進数 ${val}（左へ1bitシフトで ×2、空いた右端には 0 が入るよ！）`;
                box.querySelectorAll('[data-bi]').forEach(tb => {
                    tb.addEventListener('click', () => {
                        if (s()?.playClick) s().playClick();
                        const i = Number(tb.dataset.bi);
                        bits[i] = bits[i] ? 0 : 1;
                        drawBin();
                    });
                });
            };
            drawBin();
            lab.querySelector('[data-lab-act="shl"]')?.addEventListener('click', () => {
                if (s()?.playClick) s().playClick();
                bits = [bits[1], bits[2], bits[3], 0];
                drawBin();
            });
            lab.querySelector('[data-lab-act="shr"]')?.addEventListener('click', () => {
                if (s()?.playClick) s().playClick();
                bits = [0, bits[0], bits[1], bits[2]];
                drawBin();
            });
        }
    }

    function applyPostAnswerEnhancements(card, src, optBtns, answered) {
        // v6.0: 問題文・解説へ用語ポップ辞書を1回だけ適用（解答前後とも安全）
        card.querySelectorAll('.q-text, .quiz-text, .quiz-qtext, .q-body, .quiz-exp, .q-exp').forEach(el => applyGlossaryToEl(el));

        if (!answered) {
            card.querySelector('.lego-mini-lab')?.remove();
            card.querySelector('.lego-counter-card')?.remove();
            card.querySelector('.lego-concept-card')?.remove();
            card.querySelector('.lego-why-box')?.remove();
            return;
        }
        const wrap = card.querySelector('.mock-vis-wrap');

        // ② 正解直後「なぜそうなる？ 1タップ理由チェック」
        const pickedOk = optBtns.some(b => b.classList.contains('correct') || b.classList.contains('picked-ok') || b.classList.contains('ok'));
        const pickedNg = optBtns.some(b => b.classList.contains('wrong') || b.classList.contains('picked-ng'));
        if (pickedOk && !pickedNg) {
            mountWhyCheck(card, src, (card.id || 'q') + '-' + (card.querySelector('.q-head, .quiz-head')?.textContent || '').slice(0, 12));
        }

        // ⑤ 誤答ビジュアル反証カード
        const wrongPicked = optBtns.find(b => b.classList.contains('wrong') || b.classList.contains('picked-ng'));
        if (wrongPicked && !card.querySelector('.lego-counter-card')) {
            const elimDict = (src && src.elimReasons) || {};
            const rawTxt = wrongPicked.textContent.trim();
            const normTxt = normOptText(rawTxt);
            const reason = elimDict[normTxt] || elimDict[rawTxt] || '';
            const corrInfo = findCorrectOptionInfo(optBtns, src);
            if (reason || corrInfo.ansText) {
                const cc = document.createElement('div');
                cc.className = 'lego-counter-card';
                cc.innerHTML = `
                    <strong class="cc-head">💥 なぜこの選択肢だとダメ？（反証チェック）</strong>
                    <div class="lego-counter-row">
                        <span class="lego-counter-badge">選んだ肢</span>
                        <span>${escapeHtml(normTxt)} → ${escapeHtml(reason || '問題文・図表の条件と一致しないよ！')}</span>
                        ${corrInfo.ansText ? `<span class="lego-counter-badge ok">正解の核</span><span>${escapeHtml(corrInfo.ansText)}</span>` : ''}
                    </div>`;
                const expEl = card.querySelector('.quiz-exp, .q-exp');
                if (expEl) expEl.insertAdjacentElement('afterend', cc);
                else card.appendChild(cc);
            }
        }

        // ② 解答後ミニ実験マウント
        mountMiniLab(card, wrap, src);

        // ③ 脱力キャラ1コマ図解カード（相対パス ./card_*.jpg）
        const cCard = (src && src.conceptCard) || (wrap && wrap.dataset.conceptImg ? {
            img: wrap.dataset.conceptImg,
            title: wrap.dataset.conceptTitle || '🧠 1コマ直感メモ',
            caption: wrap.dataset.conceptCaption || ''
        } : null);
        if (cCard && cCard.img && !card.querySelector('.lego-concept-card')) {
            const el = document.createElement('div');
            el.className = 'lego-concept-card';
            el.innerHTML = `
                <img src="${escapeHtml(cCard.img)}" alt="${escapeHtml(cCard.title || '1コマ図解イラスト')}" loading="lazy">
                <div class="lego-concept-meta">
                    <h5>${escapeHtml(cCard.title || '🧠 1コマで一生忘れない！')}</h5>
                    <p>${escapeHtml(cCard.caption || '')}</p>
                </div>`;
            el.querySelector('img')?.addEventListener('click', (e) => {
                e.stopPropagation();
                openSvgZoom(e.currentTarget);
            });
            const anchor = card.querySelector('.lego-mini-lab') || card.querySelector('.lego-counter-card') || card.querySelector('.quiz-exp, .q-exp');
            if (anchor) anchor.insertAdjacentElement('afterend', el);
            else card.appendChild(el);
        }
    }

    /* -------- E. 🔍 演習図表ワンタップ拡大＆書き込みペンモーダル (v5.0) -------- */
    function closeSvgZoom() {
        const m = document.getElementById('lego-svg-zoom-modal');
        if (m) m.remove();
    }

    function openSvgZoom(targetEl) {
        if (!targetEl) return;
        closeSvgZoom();
        const modal = document.createElement('div');
        modal.id = 'lego-svg-zoom-modal';
        modal.className = 'lego-svg-zoom-bg';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.innerHTML = `
            <div class="lego-svg-zoom-card">
                <div class="lego-svg-zoom-head">
                    <span>🔍 図表拡大 ＆ 書き込みペン</span>
                    <div class="lego-zoom-tools">
                        <button type="button" class="lego-zoom-tool" data-zt="red">🔴 赤ペン</button>
                        <button type="button" class="lego-zoom-tool" data-zt="hi">🟡 蛍光</button>
                        <button type="button" class="lego-zoom-tool" data-zt="grid">📏 補助線</button>
                        <button type="button" class="lego-zoom-tool" data-zt="clear">🧹 消す</button>
                        <button type="button" class="lego-svg-zoom-close" id="lego-svg-zoom-close">✕ 閉じる</button>
                    </div>
                </div>
                <div class="lego-svg-zoom-body" id="lego-svg-zoom-body">
                    <div class="lego-zoom-stage" id="lego-zoom-stage">
                        <div class="lego-zoom-content" id="lego-zoom-content"></div>
                        <canvas class="lego-zoom-ink" id="lego-zoom-ink"></canvas>
                    </div>
                </div>
            </div>
        `;
        const clone = targetEl.cloneNode(true);
        if (clone.tagName === 'SVG' || clone.tagName === 'svg') {
            clone.style.maxWidth = '100%';
            clone.style.width = '100%';
            clone.style.height = 'auto';
            clone.style.cursor = 'default';
        }
        const content = modal.querySelector('#lego-zoom-content');
        if (content) content.appendChild(clone);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeSvgZoom();
        });
        modal.querySelector('#lego-svg-zoom-close')?.addEventListener('click', closeSvgZoom);
        document.body.appendChild(modal);

        // Pointer Events 書き込みペン初期化
        const stage = modal.querySelector('#lego-zoom-stage');
        const cv = modal.querySelector('#lego-zoom-ink');
        const ctx = cv ? cv.getContext('2d') : null;
        let penMode = 'none'; // 'none' | 'red' | 'hi'
        let drawing = false;
        const resizeCanvas = () => {
            if (!cv || !stage) return;
            const rect = stage.getBoundingClientRect();
            const dpr = window.devicePixelRatio || 1;
            cv.width = Math.max(1, Math.round(rect.width * dpr));
            cv.height = Math.max(1, Math.round(rect.height * dpr));
            if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        requestAnimationFrame(resizeCanvas);

        const setPen = (mode) => {
            penMode = penMode === mode ? 'none' : mode;
            if (cv) cv.classList.toggle('is-drawing', penMode !== 'none');
            modal.querySelectorAll('[data-zt="red"], [data-zt="hi"]').forEach(b => {
                b.classList.toggle('active', b.dataset.zt === penMode);
            });
        };
        modal.querySelector('[data-zt="red"]')?.addEventListener('click', () => setPen('red'));
        modal.querySelector('[data-zt="hi"]')?.addEventListener('click', () => setPen('hi'));
        modal.querySelector('[data-zt="grid"]')?.addEventListener('click', (e) => {
            stage?.classList.toggle('has-grid');
            e.currentTarget.classList.toggle('active');
        });
        modal.querySelector('[data-zt="clear"]')?.addEventListener('click', () => {
            if (ctx && cv) ctx.clearRect(0, 0, cv.width, cv.height);
        });

        if (cv && ctx) {
            const getPos = (ev) => {
                const r = cv.getBoundingClientRect();
                return { x: ev.clientX - r.left, y: ev.clientY - r.top };
            };
            cv.addEventListener('pointerdown', (ev) => {
                if (penMode === 'none') return;
                drawing = true;
                cv.setPointerCapture?.(ev.pointerId);
                const p = getPos(ev);
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                if (penMode === 'red') {
                    ctx.strokeStyle = 'rgba(244, 63, 94, 0.92)';
                    ctx.lineWidth = 3.5;
                } else {
                    ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
                    ctx.lineWidth = 14;
                }
            });
            cv.addEventListener('pointermove', (ev) => {
                if (!drawing) return;
                const p = getPos(ev);
                ctx.lineTo(p.x, p.y);
                ctx.stroke();
            });
            const endDraw = () => { drawing = false; };
            cv.addEventListener('pointerup', endDraw);
            cv.addEventListener('pointercancel', endDraw);
        }

        const s = getSound();
        if (s && s.playClick) s.playClick();
    }

    function watchSvgZoom() {
        if (document.body.dataset.legoSvgZoomBound) return;
        document.body.dataset.legoSvgZoomBound = '1';
        document.body.addEventListener('click', (e) => {
            if (e.target.closest('#lego-svg-zoom-modal')) return;
            const svg = e.target.closest('.quiz-visual svg, .q-visual svg, .ls-visual svg, .lego-exam-q svg, .ls-figure-box svg');
            if (!svg) return;
            openSvgZoom(svg);
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeSvgZoom();
        });
    }

    function syncAllQuizGuides() {
        document.querySelectorAll(QUIZ_CONTAINER_SEL).forEach(c => syncGuideForContainer(c));
        enhanceMiniExamAndSuite();
    }

    function init() {
        ensureStyles();
        mountGuideBar();
        watchQuizContainers();
        watchClearScreen();
        watchSvgZoom();
        watchGlossaryClicks();
        syncAllQuizGuides();
        setTimeout(syncAllQuizGuides, 260);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.LegoReview = {
        getState: () => state,
        resetWrongMap,
        launchConfetti,
        updateGuideBar,
        setGuideMode,
        isGuideMode: () => state.cgEnabled,
        syncGuideUI: syncAllQuizGuides,
        openRevenge: () => {
            const items = Array.from(state.wrongMap.values()).filter(x => !x.resolved);
            if (!items.length) return false;
            state.revengeQueue = items.slice();
            state.revengePos = 0;
            state.revengeActive = true;
            renderRevengePanel();
            return true;
        }
    };
})();
