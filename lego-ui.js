/**
 * LEGO UI Components v3.0 (lego-ui.js)
 * 再利用可能な純Vanilla教育UI部品集:
 *  1. LegoPasscodeBox   : Google Classroom 提出用あいことば＋上位バッジ(★/👑/⚡)＋ワンクリックコピー
 *  2. LegoToraModal     : タブ切替式の「📘 虎の巻（公式集）」モーダル
 *  3. LegoMiniExam      : 共通テスト実戦スピード小テスト（均等シャッフル・即時解説・再挑戦）
 *  4. LegoReverseOrder  : 出力指定から入力を逆算させる「客猫オーダーパズル」
 *  5. LegoScratchpad    : 画面上の半透明「✏️ 計算メモ帳」＋2進数重み(8|4|2|1)タップ補助バー
 *  6. LegoCramCard      : テスト直前スマホ用カンペ画像(9:16 PNG) Canvas自動生成＆保存
 *  7. LegoLicenseCard   : ランダム二つ名つき「🪪 デジタル認定免許証」DOM描画＆PNG保存
 *  8. LegoStampBook     : 同一オリジン localStorage 全アプリ横断スタンプラリー＆図鑑連携API
 */

const LEGO_STAMP_STORAGE_KEY = 'joho1_stamp_book_v1';

const LegoUI = {
    /**
     * 1. Google Classroom 提出用あいことばBOXをマウント（上位バッジ opts 対応）
     * opts = { badges: ['★', '👑'], badgeDefs: [{ icon: '★', label: 'ノーミス', earned: true }, ...] }
     */
    mountPasscodeBox(containerId, passcodeText, soundEngine = null, opts = {}) {
        const root = document.getElementById(containerId);
        if (!root) return;
        const badges = Array.isArray(opts.badges) ? opts.badges.filter(Boolean) : [];
        const finalPasscode = badges.length ? `${passcodeText} ${badges.join('')}` : passcodeText;
        const badgeDefs = Array.isArray(opts.badgeDefs) ? opts.badgeDefs : [];
        const valId = `${containerId}-val`;
        const toastId = `${containerId}-toast`;

        const badgesHtml = badgeDefs.length
            ? `<div class="lego-passcode-badges">
                ${badgeDefs.map(b => `<span class="lego-pbadge-chip ${b.earned ? 'earned' : ''}">${b.icon} ${b.label}${b.earned ? ' 獲得!' : ''}</span>`).join('')}
               </div>`
            : '';

        root.innerHTML = `
            <div class="lego-passcode-box">
                <div class="lego-passcode-top-row">
                    <span class="lego-hanko-seal" aria-hidden="true">${badges.length ? '皆伝<br>之印' : '合格<br>之印'}</span>
                    <div class="lego-passcode-head">📋 Google Classroomの解答に以下の「あいことば」を入力してください。</div>
                </div>
                <div class="lego-passcode-row">
                    <span class="lego-passcode-val" id="${valId}"></span>
                    <button type="button" class="lego-btn-copy" id="${containerId}-btn">📋 合言葉をコピー</button>
                </div>
                ${badgesHtml}
                <div class="lego-copy-toast" id="${toastId}"></div>
            </div>
        `;
        const valEl = document.getElementById(valId);
        const btnEl = document.getElementById(`${containerId}-btn`);
        const toastEl = document.getElementById(toastId);
        if (valEl) valEl.textContent = finalPasscode;

        // 既知のあいことばに一致すれば同一オリジン localStorage スタンプ帳へ自動刻印
        const AUTO_STAMP_MAP = {
            '論理ゲートを重ねてコンピュータは計算するニャ': { id: 'ch3-adder', title: '半加算器と全加算器の電脳キッチン', chapter: 3, charName: '論理シェフ猫' },
            '標本化と量子化と符号化で音はビットになるニャ': { id: 'ch3-pcm-dj', title: '音のデジタル化とPCM脱力DJブース', chapter: 3, charName: 'DJネコビッツ' },
            '7本LEDは消灯込み128通りで積の法則ニャ': { id: 'ch3-7seg', title: '7セグメントLED電光修理工房', chapter: 3, charName: 'LED職人おにぎり＆柴犬' },
            '繰返しゲノムは辞書記号で階層圧縮するペン': { id: 'ch3-genome', title: 'ゲノム文字列圧縮と脱力バイオラボ', chapter: 3, charName: 'ボクバナナ＆チルペンギン' }
        };
        const autoEntry = AUTO_STAMP_MAP[passcodeText];
        if (autoEntry && !opts.skipAutoStamp) {
            LegoUI.recordStamp(autoEntry.id, {
                ...autoEntry,
                rank: badges.length ? 'SSS' : 'AAA',
                badges,
                passcode: passcodeText
            });
        }
        if (btnEl) {
            btnEl.addEventListener('click', () => {
                if (soundEngine && soundEngine.playSuccess) soundEngine.playSuccess();
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(finalPasscode).catch(() => {});
                }
                if (toastEl) {
                    toastEl.textContent = badges.length
                        ? `上位バッジ(${badges.join('')})付きでコピーしたニャ！Classroomに貼ってドヤ顔で提出するニャ！`
                        : 'コピーしたニャ！Classroomに貼り付けて提出して、早く寝るニャ！';
                }
            });
        }
    },

    /**
     * 2. タブ切替式「📘 虎の巻」モーダル制御オブジェクトを生成
     */
    createToraModal({ modalId, title, tabs, soundEngine = null }) {
        let backdrop = document.getElementById(modalId);
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = modalId;
            backdrop.className = 'lego-modal-backdrop';
            document.body.appendChild(backdrop);
        }
        backdrop.innerHTML = `
            <div class="lego-modal-window" role="dialog" aria-modal="true">
                <div class="lego-modal-header">
                    <h3>${title}</h3>
                    <button type="button" class="lego-modal-close" data-close="1">✖</button>
                </div>
                <div class="lego-modal-tabs" id="${modalId}-tabs"></div>
                <div class="lego-modal-body" id="${modalId}-body"></div>
                <div class="lego-modal-footer">
                    <button type="button" class="lego-tab-btn" data-close="1">閉じる</button>
                </div>
            </div>
        `;

        const tabsWrap = document.getElementById(`${modalId}-tabs`);
        const bodyEl = document.getElementById(`${modalId}-body`);

        const selectTab = (idx) => {
            if (soundEngine && soundEngine.playClick) soundEngine.playClick();
            if (!tabsWrap || !bodyEl || !tabs[idx]) return;
            tabsWrap.querySelectorAll('.lego-tab-btn').forEach((b, i) => {
                b.classList.toggle('active', i === idx);
            });
            bodyEl.innerHTML = tabs[idx].html;
        };

        if (tabsWrap) {
            tabs.forEach((t, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'lego-tab-btn' + (idx === 0 ? ' active' : '');
                btn.textContent = t.label;
                btn.addEventListener('click', () => selectTab(idx));
                tabsWrap.appendChild(btn);
            });
        }

        const close = () => {
            if (soundEngine && soundEngine.playClick) soundEngine.playClick();
            backdrop.classList.remove('active');
        };
        const open = (tabIdx = 0) => {
            selectTab(tabIdx);
            backdrop.classList.add('active');
        };

        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop || e.target.dataset.close === '1') close();
        });

        return { open, close, selectTab };
    },

    /**
     * 均等バランスシャッフル用スロット生成（4択の正解位置偏り防止）
     */
    buildBalancedSlots(count, numChoices = 4) {
        const slots = [];
        while (slots.length < count) {
            const batch = Array.from({ length: numChoices }, (_, i) => i);
            for (let i = batch.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [batch[i], batch[j]] = [batch[j], batch[i]];
            }
            slots.push(...batch);
        }
        return slots.slice(0, count);
    },

    /**
     * 3. 共通テスト実戦スピード小テスト（均等シャッフル＋即時正誤＋解説＋再挑戦）
     */
    createMiniExamModal({ modalId, title, questions, soundEngine = null, onAnswer = null }) {
        let backdrop = document.getElementById(modalId);
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = modalId;
            backdrop.className = 'lego-modal-backdrop';
            document.body.appendChild(backdrop);
        }

        let answers = {};
        let shuffledQuestions = [];

        const prepareShuffled = () => {
            const targetSlots = LegoUI.buildBalancedSlots(questions.length, 4);
            shuffledQuestions = questions.map((q, qIdx) => {
                const correctText = q.opts[q.ans];
                const distractors = q.opts.filter((_, idx) => idx !== q.ans);
                for (let i = distractors.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [distractors[i], distractors[j]] = [distractors[j], distractors[i]];
                }
                const ansSlot = targetSlots[qIdx] % q.opts.length;
                const newOpts = [];
                let dIdx = 0;
                for (let s = 0; s < q.opts.length; s++) {
                    newOpts.push(s === ansSlot ? correctText : distractors[dIdx++]);
                }
                return { ...q, opts: newOpts, ans: ansSlot };
            });
        };

        prepareShuffled();

        const render = () => {
            const bodyEl = document.getElementById(`${modalId}-body`);
            if (!bodyEl) return;
            bodyEl.innerHTML = '';

            if (Object.keys(answers).length === shuffledQuestions.length) {
                const correctCount = shuffledQuestions.filter((q, idx) => answers[idx] === q.ans).length;
                const banner = document.createElement('div');
                banner.className = 'lego-exam-banner';
                banner.innerHTML = `
                    <div style="font-size:1.8rem;">🏆</div>
                    <div style="font-weight:900; color:#FACC15; font-size:1.05rem;">
                        実戦特訓クリア：${correctCount} / ${shuffledQuestions.length} 問正解！
                    </div>
                    <div style="font-size:0.86rem; margin-top:4px; margin-bottom:10px;">
                        ${correctCount === shuffledQuestions.length
                            ? '全問満点ニャ…合格証もらったし今日は定時退勤して寝るニャ…'
                            : '間違えた問題の解説をチェックして、もう1回ラボで実験してみるニャ！'}
                    </div>
                    <button type="button" class="lego-tab-btn" id="${modalId}-retry">🔀 選択肢をシャッフルして再挑戦</button>
                `;
                bodyEl.appendChild(banner);
                const retryBtn = document.getElementById(`${modalId}-retry`);
                if (retryBtn) {
                    retryBtn.addEventListener('click', () => {
                        if (soundEngine && soundEngine.playClick) soundEngine.playClick();
                        answers = {};
                        prepareShuffled();
                        render();
                    });
                }
            }

            shuffledQuestions.forEach((q, qIdx) => {
                const box = document.createElement('div');
                box.className = 'lego-exam-q';
                const chosen = answers[qIdx];
                const answered = chosen !== undefined;
                box.innerHTML = `
                    <div class="lego-exam-q-title">📝 ${q.title}</div>
                    <div class="lego-exam-q-text">${q.text}</div>
                    <div class="lego-exam-opts" data-q="${qIdx}"></div>
                    <div class="lego-exam-exp" style="display:${answered ? 'block' : 'none'};">
                        ${answered ? (chosen === q.ans ? '✅ <strong>正解ニャ！</strong><br>' : '❌ <strong>不正解ニャ！</strong><br>') + q.exp : ''}
                    </div>
                    ${(answered && q.conceptCard && q.conceptCard.img) ? `
                    <div class="lego-concept-card">
                        <img src="${q.conceptCard.img}" alt="${q.conceptCard.title || '1コマ図解イラスト'}" loading="lazy">
                        <div class="lego-concept-meta">
                            <h5>${q.conceptCard.title || '🧠 1コマで一生忘れない！'}</h5>
                            <p>${q.conceptCard.caption || ''}</p>
                        </div>
                    </div>` : ''}
                `;
                const optsWrap = box.querySelector('.lego-exam-opts');
                q.opts.forEach((optText, oIdx) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'lego-exam-opt';
                    btn.textContent = `${oIdx + 1}. ${optText}`;
                    if (answered) {
                        btn.disabled = true;
                        if (oIdx === q.ans) btn.classList.add('correct');
                        else if (oIdx === chosen) btn.classList.add('wrong');
                    } else {
                        btn.addEventListener('click', () => {
                            answers[qIdx] = oIdx;
                            const isCorrect = oIdx === q.ans;
                            if (soundEngine) {
                                if (isCorrect) soundEngine.playSuccess();
                                else soundEngine.playHarisen();
                            }
                            if (onAnswer) onAnswer(isCorrect, qIdx, optText);
                            render();
                        });
                    }
                    optsWrap.appendChild(btn);
                });
                bodyEl.appendChild(box);
            });
            if (window.LegoReview && typeof window.LegoReview.syncGuideUI === 'function') {
                window.LegoReview.syncGuideUI();
            }
        };

        backdrop.innerHTML = `
            <div class="lego-modal-window lego-modal-wide" role="dialog" aria-modal="true">
                <div class="lego-modal-header">
                    <h3>${title}</h3>
                    <button type="button" class="lego-modal-close" data-close="1">✖</button>
                </div>
                <div class="lego-modal-body lego-exam-grid-body" id="${modalId}-body"></div>
                <div class="lego-modal-footer">
                    <button type="button" class="lego-tab-btn" data-close="1">閉じる</button>
                </div>
            </div>
        `;

        const close = () => {
            if (soundEngine && soundEngine.playClick) soundEngine.playClick();
            backdrop.classList.remove('active');
        };
        const open = () => {
            if (soundEngine && soundEngine.playClick) soundEngine.playClick();
            render();
            backdrop.classList.add('active');
        };
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop || e.target.dataset.close === '1') close();
        });

        return { open, close };
    },

    /**
     * 4. 逆引きオーダーパズル（出力指定から入力を逆算させる汎用コントローラ）
     */
    mountReverseOrder({ containerId, orders, soundEngine = null, onAllClear = null }) {
        const root = document.getElementById(containerId);
        if (!root || !orders || !orders.length) return;
        let idx = 0;
        let cleared = 0;

        const render = (feedback = '', isOk = true) => {
            const cur = orders[idx];
            const finished = cleared >= orders.length;
            root.innerHTML = `
                <div class="lego-order-card">
                    <div class="lego-order-head">
                        <span>🎯 逆引きオーダー！共通テスト実践パズル</span>
                        <span>達成: ${cleared} / ${orders.length}</span>
                    </div>
                    <div style="font-size:0.9rem; margin-bottom:10px;">
                        🐱 <strong>客猫の注文：</strong>${finished ? '全オーダー制覇ニャ！天才シェフ認定ニャ！' : cur.prompt}
                    </div>
                    <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between;">
                        <span style="font-family:var(--lego-font-mono); font-weight:800; color:var(--lego-gold);">
                            ${finished ? '🏆 ALL CLEAR' : '目標：' + cur.targetLabel}
                        </span>
                        ${finished ? '' : '<button type="button" class="lego-btn-copy" id="' + containerId + '-submit">🛎️ この設定で提供するニャ！</button>'}
                    </div>
                    <div class="lego-order-msg ${isOk ? 'ok' : 'ng'}">${feedback}</div>
                </div>
            `;
            const btn = document.getElementById(`${containerId}-submit`);
            if (btn) {
                btn.addEventListener('click', () => {
                    if (cur.check()) {
                        if (soundEngine && soundEngine.playSuccess) soundEngine.playSuccess();
                        cleared++;
                        if (cleared >= orders.length) {
                            render('🎉 全オーダー完全制覇ニャ！逆算思考マスターだニャ！', true);
                            if (onAllClear) onAllClear();
                        } else {
                            idx = (idx + 1) % orders.length;
                            render('🌟 完璧ニャ！次の客猫の注文いくニャ！', true);
                        }
                    } else {
                        if (soundEngine && soundEngine.playHarisen) soundEngine.playHarisen();
                        render(`❌ 条件が違うニャ！ヒント：${cur.hint}`, false);
                    }
                });
            }
        };

        render();
    },

    /**
     * 5. ④ 画面上の半透明「✏️ 計算メモ帳（スクラッチパッド）」＋2進数重み(8|4|2|1)バー
     */
    createScratchpad({ soundEngine = null, showBitHelper = true } = {}) {
        let panel = document.getElementById('lego-scratchpad-panel');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'lego-scratchpad-panel';
            panel.className = 'lego-scratch-panel';
            panel.innerHTML = `
                <div class="lego-scratch-head">
                    <span>✏️ 計算メモ帳（指・マウスで自由に筆算）</span>
                    <button type="button" class="lego-modal-close" id="lego-sc-close">✖</button>
                </div>
                <div class="lego-scratch-tools">
                    <button type="button" class="lego-pen-dot active" data-color="#00F0FF" style="background:#00F0FF;" title="シアン"></button>
                    <button type="button" class="lego-pen-dot" data-color="#FACC15" style="background:#FACC15;" title="イエロー"></button>
                    <button type="button" class="lego-pen-dot" data-color="#FF3B9A" style="background:#FF3B9A;" title="ピンク"></button>
                    <button type="button" class="lego-sc-btn" id="lego-sc-undo">↩ 戻す</button>
                    <button type="button" class="lego-sc-btn" id="lego-sc-clear">🗑️ 全消去</button>
                    <button type="button" class="lego-sc-btn" id="lego-sc-alpha">🪟 濃さ切替</button>
                </div>
                ${showBitHelper ? `
                <div class="lego-bit-helper">
                    <div class="lego-bit-toggles" id="lego-bit-toggles">
                        <button type="button" class="lego-bit-key" data-w="8">8</button>
                        <button type="button" class="lego-bit-key" data-w="4">4</button>
                        <button type="button" class="lego-bit-key" data-w="2">2</button>
                        <button type="button" class="lego-bit-key" data-w="1">1</button>
                    </div>
                    <span id="lego-bit-sum" style="color:#A3E635; font-weight:900;">0000₂ = 0</span>
                </div>` : ''}
                <canvas id="lego-scratch-canvas" class="lego-scratch-canvas" width="420" height="220"></canvas>
            `;
            document.body.appendChild(panel);
        }

        const canvas = document.getElementById('lego-scratch-canvas');
        const ctx = canvas ? canvas.getContext('2d') : null;
        let penColor = '#00F0FF';
        let drawing = false;
        const strokes = [];
        let curStroke = null;
        const bitState = { 8: 0, 4: 0, 2: 0, 1: 0 };

        const redraw = () => {
            if (!ctx || !canvas) return;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            // 薄い方眼ガイド
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
            ctx.lineWidth = 1;
            for (let gx = 20; gx < canvas.width; gx += 20) {
                ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, canvas.height); ctx.stroke();
            }
            for (let gy = 20; gy < canvas.height; gy += 20) {
                ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(canvas.width, gy); ctx.stroke();
            }
            strokes.forEach(st => {
                if (st.pts.length < 2) return;
                ctx.strokeStyle = st.color;
                ctx.lineWidth = 2.6;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.beginPath();
                st.pts.forEach((pt, idx) => {
                    if (idx === 0) ctx.moveTo(pt.x, pt.y);
                    else ctx.lineTo(pt.x, pt.y);
                });
                ctx.stroke();
            });
        };

        const getPt = (e) => {
            const rect = canvas.getBoundingClientRect();
            return {
                x: (e.clientX - rect.left) * (canvas.width / rect.width),
                y: (e.clientY - rect.top) * (canvas.height / rect.height)
            };
        };

        if (canvas) {
            canvas.addEventListener('pointerdown', (e) => {
                drawing = true;
                canvas.setPointerCapture(e.pointerId);
                curStroke = { color: penColor, pts: [getPt(e)] };
                strokes.push(curStroke);
            });
            canvas.addEventListener('pointermove', (e) => {
                if (!drawing || !curStroke) return;
                curStroke.pts.push(getPt(e));
                redraw();
            });
            const endDraw = () => { drawing = false; curStroke = null; };
            canvas.addEventListener('pointerup', endDraw);
            canvas.addEventListener('pointercancel', endDraw);
            redraw();
        }

        panel.querySelectorAll('.lego-pen-dot').forEach(dot => {
            dot.addEventListener('click', () => {
                if (soundEngine && soundEngine.playClick) soundEngine.playClick();
                penColor = dot.dataset.color;
                panel.querySelectorAll('.lego-pen-dot').forEach(d => d.classList.toggle('active', d === dot));
            });
        });

        const undoBtn = document.getElementById('lego-sc-undo');
        if (undoBtn) undoBtn.addEventListener('click', () => {
            if (soundEngine && soundEngine.playClick) soundEngine.playClick();
            strokes.pop();
            redraw();
        });

        const clearBtn = document.getElementById('lego-sc-clear');
        if (clearBtn) clearBtn.addEventListener('click', () => {
            if (soundEngine && soundEngine.playClick) soundEngine.playClick();
            strokes.length = 0;
            redraw();
        });

        const alphaBtn = document.getElementById('lego-sc-alpha');
        if (alphaBtn) alphaBtn.addEventListener('click', () => {
            if (soundEngine && soundEngine.playClick) soundEngine.playClick();
            panel.classList.toggle('solid');
        });

        const closeBtn = document.getElementById('lego-sc-close');
        if (closeBtn) closeBtn.addEventListener('click', () => {
            if (soundEngine && soundEngine.playClick) soundEngine.playClick();
            panel.classList.remove('active');
        });

        const bitWrap = document.getElementById('lego-bit-toggles');
        const bitSumEl = document.getElementById('lego-bit-sum');
        if (bitWrap) {
            bitWrap.querySelectorAll('.lego-bit-key').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (soundEngine && soundEngine.playClick) soundEngine.playClick();
                    const w = Number(btn.dataset.w);
                    bitState[w] = bitState[w] ? 0 : 1;
                    btn.classList.toggle('on', Boolean(bitState[w]));
                    const binStr = `${bitState[8]}${bitState[4]}${bitState[2]}${bitState[1]}`;
                    const dec = bitState[8] * 8 + bitState[4] * 4 + bitState[2] * 2 + bitState[1];
                    if (bitSumEl) bitSumEl.textContent = `${binStr}₂ = ${dec}`;
                });
            });
        }

        const toggle = () => {
            if (soundEngine && soundEngine.playClick) soundEngine.playClick();
            panel.classList.toggle('active');
            if (panel.classList.contains('active')) redraw();
        };
        const close = () => panel.classList.remove('active');
        return { toggle, close, open: () => { panel.classList.add('active'); redraw(); } };
    },

    /**
     * 6. ③ テスト直前スマホ用カンペ画像（9:16 PNG）モーダル表示＆保存
     */
    openCramCardModal({ unitTitle, subtitle = '高校「情報I」テスト直前カンペ', mascotSrc = '', mascotQuote = '', formulas = [], weaknesses = [], passcode = '', rank = 'AAA', soundEngine = null }) {
        let backdrop = document.getElementById('lego-cram-modal');
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = 'lego-cram-modal';
            backdrop.className = 'lego-modal-backdrop';
            backdrop.innerHTML = `
                <div class="lego-modal-window" style="max-width:520px;" role="dialog" aria-modal="true">
                    <div class="lego-modal-header">
                        <h3>📱 テスト直前スマホ用カンペ画像（9:16）</h3>
                        <button type="button" class="lego-modal-close" data-close="1">✖</button>
                    </div>
                    <div class="lego-modal-body">
                        <div class="lego-cram-wrap">
                            <canvas id="lego-cram-canvas" width="720" height="1280" class="lego-cram-preview"></canvas>
                            <div style="display:flex; flex-wrap:wrap; gap:8px; justify-content:center;">
                                <button type="button" class="lego-btn-copy" id="lego-cram-dl">📥 スマホ用カンペ画像を保存（PNG）</button>
                            </div>
                            <div id="lego-cram-note" style="font-size:0.78rem; color:#94A3B8; text-align:center;">
                                通学中やテスト5分前にカメラロールで見返すのに最適な縦長9:16サイズだニャ！
                            </div>
                        </div>
                    </div>
                    <div class="lego-modal-footer">
                        <button type="button" class="lego-tab-btn" data-close="1">閉じる</button>
                    </div>
                </div>
            `;
            document.body.appendChild(backdrop);
            backdrop.addEventListener('click', (e) => {
                if (e.target === backdrop || e.target.dataset.close === '1') {
                    if (soundEngine && soundEngine.playClick) soundEngine.playClick();
                    backdrop.classList.remove('active');
                }
            });
        }

        const canvas = document.getElementById('lego-cram-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;

        const wrapText = (text, maxW, fontStr) => {
            ctx.font = fontStr;
            const lines = [];
            let cur = '';
            for (const ch of String(text)) {
                if (ctx.measureText(cur + ch).width > maxW && cur.length > 0) {
                    lines.push(cur);
                    cur = ch;
                } else {
                    cur += ch;
                }
            }
            if (cur) lines.push(cur);
            return lines;
        };

        const paintCard = (imgObj = null) => {
            // 背景グラデーション
            const bg = ctx.createLinearGradient(0, 0, W, H);
            bg.addColorStop(0, '#090D22');
            bg.addColorStop(0.5, '#190E36');
            bg.addColorStop(1, '#08182C');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            // ネオン方眼
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
            ctx.lineWidth = 1;
            for (let x = 0; x < W; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
            for (let y = 0; y < H; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

            // 外枠
            ctx.strokeStyle = '#00F0FF';
            ctx.lineWidth = 6;
            ctx.strokeRect(20, 20, W - 40, H - 40);

            // トップ帯
            ctx.fillStyle = '#FF2E93';
            ctx.fillRect(42, 44, W - 84, 48);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 24px "M PLUS Rounded 1c", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(subtitle, W / 2, 76);

            // タイトル
            ctx.fillStyle = '#FACC15';
            ctx.font = '900 34px "M PLUS Rounded 1c", sans-serif';
            ctx.fillText(unitTitle, W / 2, 138);

            // マスコット＆ツッコミ吹き出しエリア
            const mx = 118, my = 228, mr = 64;
            ctx.save();
            ctx.beginPath();
            ctx.arc(mx, my, mr, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();
            if (imgObj) {
                ctx.drawImage(imgObj, mx - mr, my - mr, mr * 2, mr * 2);
            } else {
                ctx.fillStyle = '#1E293B';
                ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
            }
            ctx.restore();
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.stroke();

            // 吹き出し
            ctx.fillStyle = 'rgba(255, 46, 147, 0.16)';
            ctx.fillRect(200, 170, W - 246, 118);
            ctx.strokeStyle = '#FF2E93';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(200, 170, W - 246, 118);
            ctx.textAlign = 'left';
            ctx.fillStyle = '#F9A8D4';
            ctx.font = 'bold 18px "M PLUS Rounded 1c", sans-serif';
            ctx.fillText(`RANK: ${rank} // 直前ツッコミ`, 216, 198);
            ctx.fillStyle = '#FFFFFF';
            const qLines = wrapText(mascotQuote || 'これだけ見てテスト本番で満点とるニャ！', W - 278, 'bold 21px "M PLUS Rounded 1c", sans-serif');
            qLines.slice(0, 3).forEach((ln, idx) => ctx.fillText(ln, 216, 228 + idx * 26));

            // 最重要公式カード群
            let curY = 318;
            ctx.fillStyle = '#00F0FF';
            ctx.font = '900 24px "M PLUS Rounded 1c", sans-serif';
            ctx.fillText('⚡ テスト必出！最重要公式＆ポイント', 46, curY);
            curY += 16;

            formulas.slice(0, 4).forEach((rawF, fIdx) => {
                const f = typeof rawF === 'string'
                    ? { head: `公式 ${fIdx + 1}`, body: rawF }
                    : { head: rawF.head || `公式 ${fIdx + 1}`, body: rawF.body || '' };
                const bodyLines = wrapText(f.body, W - 124, 'bold 21px "M PLUS Rounded 1c", sans-serif');
                const boxH = 44 + bodyLines.length * 28;
                ctx.fillStyle = 'rgba(13, 22, 48, 0.92)';
                ctx.fillRect(46, curY, W - 92, boxH);
                ctx.strokeStyle = 'rgba(0, 240, 255, 0.65)';
                ctx.lineWidth = 2;
                ctx.strokeRect(46, curY, W - 92, boxH);

                ctx.fillStyle = '#A3E635';
                ctx.font = '900 21px "M PLUS Rounded 1c", sans-serif';
                ctx.fillText(f.head, 62, curY + 30);

                ctx.fillStyle = '#F8FAFC';
                ctx.font = 'bold 21px "M PLUS Rounded 1c", sans-serif';
                bodyLines.forEach((ln, i) => ctx.fillText(ln, 62, curY + 60 + i * 28));
                curY += boxH + 14;
            });

            // 今回の弱点カルテ枠
            curY = Math.max(curY + 8, 860);
            ctx.fillStyle = '#FACC15';
            ctx.font = '900 24px "M PLUS Rounded 1c", sans-serif';
            ctx.fillText('🩺 あなたの弱点カルテ（本番で要注意！）', 46, curY);
            curY += 16;

            const wItems = weaknesses.length
                ? weaknesses.slice(0, 2)
                : [{ name: '✨ 弱点なし・完全無欠コンディション！', tip: '本番も公式と単位変換（bit÷8等）を指差し確認すれば満点確定！' }];

            wItems.forEach(w => {
                const tLines = wrapText(w.tip, W - 124, 'bold 19px "M PLUS Rounded 1c", sans-serif');
                const bh = 42 + tLines.length * 25;
                ctx.fillStyle = 'rgba(250, 204, 21, 0.12)';
                ctx.fillRect(46, curY, W - 92, bh);
                ctx.strokeStyle = '#FACC15';
                ctx.lineWidth = 2;
                ctx.strokeRect(46, curY, W - 92, bh);

                ctx.fillStyle = '#FEF08A';
                ctx.font = '900 20px "M PLUS Rounded 1c", sans-serif';
                ctx.fillText(`【${w.name}】`, 62, curY + 29);

                ctx.fillStyle = '#FFFFFF';
                ctx.font = 'bold 19px "M PLUS Rounded 1c", sans-serif';
                tLines.forEach((ln, i) => ctx.fillText(ln, 62, curY + 56 + i * 25));
                curY += bh + 12;
            });

            // フッター＆あいことば
            ctx.fillStyle = 'rgba(0, 240, 255, 0.14)';
            ctx.fillRect(46, H - 128, W - 92, 78);
            ctx.strokeStyle = '#00F0FF';
            ctx.lineWidth = 2;
            ctx.strokeRect(46, H - 128, W - 92, 78);
            ctx.textAlign = 'center';
            ctx.fillStyle = '#94A3B8';
            ctx.font = 'bold 16px "M PLUS Rounded 1c", sans-serif';
            ctx.fillText('高校「情報I」モモ肉マン・デジタル教材スタジオ', W / 2, H - 98);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '900 20px "M PLUS Rounded 1c", sans-serif';
            ctx.fillText(`🔑 ${passcode || unitTitle}`, W / 2, H - 66);
            ctx.textAlign = 'left';
        };

        if (mascotSrc) {
            const img = new Image();
            img.onload = () => paintCard(img);
            img.onerror = () => paintCard(null);
            img.src = mascotSrc;
        } else {
            paintCard(null);
        }

        const dlBtn = document.getElementById('lego-cram-dl');
        if (dlBtn) {
            dlBtn.onclick = () => {
                if (soundEngine && soundEngine.playSuccess) soundEngine.playSuccess();
                try {
                    const a = document.createElement('a');
                    a.download = `joho1_cram_card_${Date.now()}.png`;
                    a.href = canvas.toDataURL('image/png');
                    a.click();
                    const note = document.getElementById('lego-cram-note');
                    if (note) note.textContent = '✅ スマホ用カンペPNGを保存したニャ！テスト直前に見返そうニャ！';
                } catch (_) {
                    const note = document.getElementById('lego-cram-note');
                    if (note) note.textContent = '📱 画像を長押し／右クリックして保存して使ってね！';
                }
            };
        }

        if (soundEngine && soundEngine.playClick) soundEngine.playClick();
        backdrop.classList.add('active');
    },

    /**
     * 7. ⑥ ランダム二つ名つき「🪪 デジタル認定免許証」をDOMへ描画
     */
    renderLicenseCard(containerId, {
        licenseTitle = '情報I マスター認定免許証',
        rank = 'AAA',
        mascotSrc = '',
        accessoryEmoji = '',
        epithet = '深夜の44.1kHz職人',
        jobTitle = '時給1,100円 深夜見習い',
        score = 0,
        maxCombo = 0,
        achievements = [],
        onOpenCram = null,
        soundEngine = null
    }) {
        const root = document.getElementById(containerId);
        if (!root) return;
        const today = new Date();
        const dateStr = `${today.getFullYear()}/${String(today.getMonth() + 1).padStart(2, '0')}/${String(today.getDate()).padStart(2, '0')}`;
        const achHtml = achievements.length
            ? achievements.map(a => `<span class="lego-ach-pill">${a}</span>`).join('')
            : '<span class="lego-ach-pill">🎯 初回クリア達成</span>';

        root.innerHTML = `
            <div class="lego-license-card">
                <div class="lego-license-top">
                    <span class="lego-license-brand">🪪 ${licenseTitle}</span>
                    <div style="display:inline-flex;align-items:center;gap:8px;">
                        <span class="lego-hanko-seal mini" aria-hidden="true">認定</span>
                        <span class="lego-license-rank">RANK ${rank}</span>
                    </div>
                </div>
                <div class="lego-license-grid">
                    <div class="lego-license-photo">
                        ${mascotSrc ? `<img src="${mascotSrc}" alt="認定キャラクター">` : ''}
                        ${accessoryEmoji ? `<span class="lego-license-acc">${accessoryEmoji}</span>` : ''}
                    </div>
                    <div>
                        <div class="lego-license-epithet">「${epithet}」</div>
                        <div class="lego-license-meta">
                            役職：<strong>${jobTitle}</strong> ／ 交付日：${dateStr}<br>
                            SCORE：<strong>${String(score).padStart(6, '0')}</strong> ／ MAX COMBO：<strong>${maxCombo} HITS</strong>
                        </div>
                        <div class="lego-license-ach-row">${achHtml}</div>
                    </div>
                </div>
                <div class="lego-license-actions">
                    <button type="button" class="lego-tab-btn" id="${containerId}-cram-btn">📱 テスト直前スマホ用カンペ画像を保存 (9:16)</button>
                </div>
            </div>
        `;

        const cramBtn = document.getElementById(`${containerId}-cram-btn`);
        if (cramBtn && onOpenCram) {
            cramBtn.addEventListener('click', () => {
                if (soundEngine && soundEngine.playClick) soundEngine.playClick();
                onOpenCram();
            });
        }
    },

    /**
     * 8. ⑪ 同一オリジン localStorage 全アプリ横断スタンプラリー＆図鑑連携API
     */
    getStampBook() {
        try {
            const raw = window.localStorage.getItem(LEGO_STAMP_STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : {};
            return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (_) {
            return {};
        }
    },

    recordStamp(appId, payload = {}) {
        if (!appId) return null;
        try {
            const book = LegoUI.getStampBook();
            const prev = book[appId] || {};
            const mergedBadges = Array.from(new Set([...(prev.badges || []), ...(payload.badges || [])]));
            const mergedAch = Array.from(new Set([...(prev.achievements || []), ...(payload.achievements || [])]));
            book[appId] = {
                ...prev,
                ...payload,
                bestScore: Math.max(Number(prev.bestScore || 0), Number(payload.bestScore || 0)),
                badges: mergedBadges,
                achievements: mergedAch,
                clearedAt: new Date().toISOString()
            };
            window.localStorage.setItem(LEGO_STAMP_STORAGE_KEY, JSON.stringify(book));
            return book[appId];
        } catch (_) {
            return null;
        }
    },

    getStampCount() {
        return Object.keys(LegoUI.getStampBook()).length;
    }
};

window.LegoUI = LegoUI;
