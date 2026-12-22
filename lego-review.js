/**
 * LEGO Review & Guide Plugin (lego-review.js) v2.0（ユニバーサル対応版）
 * 1行 <script src="./lego-review.js"></script> を追加するだけで以下3機能を自動マウント：
 *  A. 誤答リベンジ復習ループ ＆ 弱点タグ診断カルテ（全問撃破で「★リベンジ完全制覇」ゴールド認定）
 *     - #quiz-list / #quiz-area / #ls-q-list（lego-suite動的モーダル） / #mock-questions-list 対応
 *  B. 🔰 ゼロからガイドモード（独自ガイドや LegoSuite が無いアプリにのみ自動挿入・二重表示防止）
 *  C. ✨ クリア紙吹雪（#screen-clear / #clear-screen / #screen-result / #result-screen 対応）
 *     ＆ 看板バナーのクリア済スタンプ演出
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
`;

    const TAG_RULES = [
        { tag: 'アルゴリズム/探索', re: /ソート|整列|バブル|選択|挿入|探索|二分|線形|迷路|BFS|DFS|キュー|スタック|再帰|計算量/, tip: 'トレース表で「1周ごとの変化」を紙に書くと一瞬で整理できるニャ！' },
        { tag: '境界値/配列', re: /境界|1ズレ|添字|配列|0始まり|n-2|n-1|桁あふれ|ループ|二重|インデックス/, tip: '配列は「0番〜要素数-1番」！端っこの値（最小-1 / 最小 / 最大）を必ず代入チェック！' },
        { tag: 'ネットワーク/IP', re: /HTTP|HTTPS|TLS|暗号|盗聴|改ざん|DNS|IP|TCP|UDP|ルータ|転送|DHCP|NAT|SMTP|POP|IMAP|404|500|LAN|パケット/, tip: '「名前解決=DNS / 配送=IP / 信頼分割=TCP / 暗号=HTTPS」の役割分担を押さえよう！' },
        { tag: '2進数/データ量', re: /2進|16進|RGB|bit|Byte|ビット|バイト|圧縮|補数|シフト|画素|標本|量子|符号|パリティ|ASCII|Unicode|加算器|論理|AND|OR|XOR|NOT/, tip: '公式忍術バー（右下）の「♪音データ」「▣画像量」「01 2進数」「∧論理回路」で即検算しよう！' },
        { tag: '統計/箱ひげ図', re: /箱ひげ|四分位|IQR|外れ値|中央値|平均|分散|相関|残差|回帰|検定|p値|度数|クロス|ヒストグラム|帰無仮説/, tip: '外れ値は「Q3 + 1.5×IQR」超え！相関≠因果（第三の要因）に注意！' },
        { tag: '知財/デザイン', re: /著作|特許|意匠|商標|実用新案|CC|ライセンス|UD|ユニバーサル|配色|コントラスト|著作権|PDCA|KPI|SQL|データベース|主キー|排他/, tip: '「無方式=著作権 / 審査あり20年=特許 / デザイン25年=意匠 / 10年更新=商標」を確認！' },
    ];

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
        _activeContainer: null,
    };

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
            if (b.closest('#lego-revenge-panel')) return false;
            if (b.classList.contains('elim-btn') || b.classList.contains('cut-btn') || b.classList.contains('ls-btn-hint') || b.classList.contains('hint-btn')) return false;
            const t = b.textContent || '';
            if (t.includes('✂') || t.includes('絞込') || t.includes('ヒント') || t.includes('スキャン')) return false;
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
        if (!state.revengeCompleted || state.goldApplied) return;
        const slot = document.getElementById('passcode-slot');
        if (!slot || slot.querySelector('.lego-gold-ribbon')) return;
        const ribbon = document.createElement('div');
        ribbon.className = 'lego-gold-ribbon';
        ribbon.textContent = '🏆 ★ リベンジ完全制覇ゴールド認定！誤答した問題をすべて自力で解き直しました！';
        slot.insertAdjacentElement('afterbegin', ribbon);
        state.goldApplied = true;
        const s = getSound();
        if (s && s.playStamp) s.playStamp();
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
            if (e.target.closest('#lego-revenge-panel')) return;
            // lego-suite.js の類題切替・シャッフル時はリセット
            if (e.target.closest('.ls-set-btn, #ls-mock-next-set, #ls-btn-shuffle')) {
                setTimeout(resetWrongMap, 20);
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
            }, 90);
        });

        // 既存コンテナ＆動的出現（#ls-q-list等）を軽量監視
        let scanScheduled = false;
        const scheduleScan = () => {
            if (scanScheduled || state._renderingRevenge) return;
            scanScheduled = true;
            setTimeout(() => {
                scanScheduled = false;
                document.querySelectorAll(QUIZ_CONTAINER_SEL).forEach(c => scanContainerForWrongs(c));
            }, 80);
        };
        const mo = new MutationObserver((mutations) => {
            if (state._renderingRevenge) return;
            for (const m of mutations) {
                if (m.target && m.target.closest && m.target.closest('#lego-revenge-panel')) continue;
                if (m.type === 'childList' && document.querySelector(QUIZ_CONTAINER_SEL)) {
                    scheduleScan();
                    return;
                }
                if (m.type === 'attributes' && m.target && m.target.closest && m.target.closest(QUIZ_CONTAINER_SEL)) {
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

    function init() {
        ensureStyles();
        mountGuideBar();
        watchQuizContainers();
        watchClearScreen();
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
