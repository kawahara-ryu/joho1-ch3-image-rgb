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
        if (typeof LegoUI.notifyTsumibenClear === 'function') {
            LegoUI.notifyTsumibenClear(badges.length);
        }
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
    },

    /**
     * 9. 案4：全単元アプリ共通「折りたたみ式・つみべん携帯液晶ミニ相棒ギア」
     *    - 予想模試 / 電脳千本ノック / 総合ポータル / 本家つみべん生物では二重表示防止のため自動スキップ
     */
    initTsumibenCompanion() {
        if (typeof document === 'undefined' || !document.body) return;
        if (document.getElementById('lego-tsumi-gear')) return;
        if (window.LEGO_DISABLE_TSUMIBEN) return;
        if (window.MockBoost || document.getElementById('boost-title-hub') || document.getElementById('screen-exam')) return;
        if (document.getElementById('gradius-dock') || document.getElementById('senbon-battle-arena')) return;
        if (document.querySelector('.passport-body') || document.getElementById('worldmap-sfc-canvas')) return;
        if (document.getElementById('gear-device') || (document.title || '').includes('つみべん生物')) return;

        const PAL = {
            K: '#0D0E12', W: '#FFFFFF', A: '#FACC15', O: '#FB923C',
            R: '#EF4444', P: '#EC4899', C: '#06B6D4', V: '#7C3AED'
        };

        const SPRITES = {
            child_penguin: [
                ['....KKKKKKKK....', '...KKKKKKKKKK...', '..KKKKWWWWKKKK..', '..KWWWWKKWWWWK..', '.KWKWWKWWKWWKWK.', '.KKWWWWAAWWWWKK.', '.KKKKKAAAAKKKKK.', '.KKKWWWWWWWWKKK.', 'KK.KWWCCCCWWK.KK', 'KK.KWWCCCCWWK.KK', '...KWWCCCCWWK...', '...KWWWWWWWWK...', '....KK....KK....', '...AAA....AAA...', '................', '................'],
                ['.............C..', '....KKKKKKKK....', '...KKKKKKKKKK...', '..KKKKWWWWKKKK..', '..KWWWWKKWWWWK..', '.KWKWWKWWKWWKWK.', '.KKWWWWAAWWWWKK.', '.KKKKKAAAAKKKKK.', 'KK.KWWCCCCWWK.KK', '...KWWCCCCWWK...', '...KWWCCCCWWK...', '...KWWWWWWWWK...', '...AAA....AAA...', '................', '................', '................']
            ],
            child_banana: [
                ['......KKKK......', '.....KAAAAK.....', '....KPPPPPPK....', '....KAAAAAAK....', '....KWWAAWWK....', '....KWKAAKWK....', '....KAAAAAAK....', '....KAAKKAAK....', '..KKKAAAAAAKKK..', '.KAAKAAAAAAKAAK.', '.KAA.KAAAAK.AAK.', '.....KAAAAK.....', '.....KAAKAK.....', '.....KK..KK.....', '................', '................'],
                ['................', '......KKKK......', '.....KAAAAK.....', '....KPPPPPPK....', '....KAAAAAAK....', '....KWWAAWWK....', '....KWKAAKWK....', '....KAAAAAAK....', '.KKKKAAKKAAKKKK.', 'KAAAKAAAAAAKAAAK', '.....KAAAAK.....', '.....KAAAAK.....', '....KK....KK....', '................', '................', '................']
            ],
            child_shiba: [
                ['..KK........KK..', '.KAAK......KAAK.', '.KAAKKKKKKKKAAK.', '.KAAAAAAAAAAAAK.', 'KAAWWAAAAAAWWAAK', 'KAAWKAAAAAAKWAAK', 'KAAAAWWKKWWAAAAK', 'KAAAAWWWWWWAAAAK', '.KPPKKKKKKKKPPK.', '..KAAWWWWWWAAK..', '..KAAAAAAAAAAK..', '..KAAK....KAAK..', '..KKK......KKK..', '................', '................', '................'],
                ['................', '..KK........KK..', '.KAAK......KAAK.', '.KAAKKKKKKKKAAK.', '.KAAAAAAAAAAAAK.', 'KAAWWAAAAAAWWAAK', 'KAAWKAAAAAAKWAAK', 'KAAAAWWKKWWAAAAK', 'KAAAAWWWWWWAAAAK', '.KPPKKKKKKKKPPK.', '..KAAWWWWWWAAK..', '.KAAK......KAAK.', '.KKK........KKK.', '................', '................', '................']
            ],
            adult_tako: [
                ['...........AA...', '..........AA....', '....KKKKKKKK....', '...KPPPPPPPPK...', '..KPPPPPPPPPPK..', '.KPPPPPPPPPPPPK.', '.KAAWWAAAAWWAAK.', '.KAAWKAAAAKWAAK.', '.KAAAAAAAAAAAAK.', '.KAAAAAKKAAAAAK.', '..KAAAAAAAAAAK..', '...KAAAAAAAAK...', '....KKKKKKKK....', '................', '................', '................'],
                ['............AA..', '...........AA...', '....KKKKKKKK....', '...KPPPPPPPPK...', '..KPPPPPPPPPPK..', '.KPPPPPPPPPPPPK.', '.KAAWWAAAAWWAAK.', '.KAAWKAAAAKWAAK.', '.KAAAAAAAAAAAAK.', '.KAAAAAKKAAAAAK.', '..KAAAAAAAAAAK..', '...KAAAAAAAAK...', '....KKKKKKKK....', '................', '................', '................']
            ],
            child_chikuwa: [
                ['.....KKKKKK.....', '....KWWKKWWK....', '....KWWWWWWK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KWWAAWWK....', '....KWKAAKWK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KAAAAAAK....', '....KWWWWWWK....', '.....KKKKKK.....', '................', '................'],
                ['................', '.....KKKKKK.....', '....KWWKKWWK....', '....KWWWWWWK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KWWAAWWK....', '....KWKAAKWK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KWWWWWWK....', '.....KKKKKK.....', '................', '................']
            ],
            adult_ham: [
                ['..KK........KK..', '.KAAK......KAAK.', '.KWWWWWWWWWWWWK.', '.KWWWWWPPWWWWWK.', 'KAAAAAAAAAAAAAAK', 'KAAWWAAAAAAWWAAK', 'KAAWKAAAAAAKWAAK', 'KPPAAAAAAAAAAAPK', 'KPPAAAAWWAAAAPPK', '.KAAAAAWWAAAAAK.', '..KAAAAAAAAAAK..', '..KAAK....KAAK..', '..KKK......KKK..', '................', '................', '................'],
                ['................', '..KK........KK..', '.KAAK......KAAK.', '.KWWWWWWWWWWWWK.', '.KWWWWWPPWWWWWK.', 'KAAAAAAAAAAAAAAK', 'KAAWWAAAAAAWWAAK', 'KAAWKAAAAAAKWAAK', 'KPPAAAAWWAAAAPPK', 'KPPAAAAWWAAAAPPK', '..KAAAAAAAAAAK..', '.KAAK......KAAK.', '.KKK........KKK.', '................', '................', '................']
            ],
            char_eggplant: [
                ['......CCCC......', '.....CCCCCC.....', '....KKKKKKKK....', '...KPPPPPPPPK...', '..KPPPPPPPPPPK..', '..KPPWWPPWWPPK..', '..KPPWKPPKWPPK..', '..KPPPPPPPPPPK..', '..KPPPPKKPPPPK..', '..KPPPPPPPPPPK..', '...KPPPPPPPPK...', '....KKK..KKK....', '....KK....KK....', '................', '................', '................'],
                ['.....CCCCCC.....', '....KKKKKKKK....', '...KPPPPPPPPK...', '..KPPPPPPPPPPK..', '..KPPWWPPWWPPK..', '..KPPWKPPKWPPK..', '..KPPPPPPPPPPK..', '..KPPPPKKPPPPK..', '..KPPPPPPPPPPK..', '...KPPPPPPPPK...', '....KKK..KKK....', '....KK....KK....', '................', '................', '................', '................']
            ],
            baby_onigiri: [
                ['................', '................', '.......KK.......', '......KWWK......', '.....KWWWWK.....', '....KWWWWWWK....', '...KWWKWWKWWK...', '..KWWWWWWWWWWK..', '..KWWWWKKWWWWK..', '.KWWKKKKKKKKWWK.', '.KWWKKKKKKKKWWK.', '.KKKKKKKKKKKKKK.', '..KKKKKKKKKKKK..', '................', '................', '................'],
                ['................', '.......KK.......', '......KWWK......', '.....KWWWWK.....', '....KWWWWWWK....', '...KWWKWWKWWK...', '..KWWWWWWWWWWK..', '..KWWWWKKWWWWK..', '.KWWKKKKKKKKWWK.', '.KWWKKKKKKKKWWK.', '.KKKKKKKKKKKKKK.', '..KKKKKKKKKKKK..', '................', '................', '................', '................']
            ],
            char_broccoli: [
                ['....KKKKKKKK....', '..KKCCCCCCCCKK..', '.KCCCCCCCCCCCCK.', '.KCCKCCCCCCKCCK.', '.KCCCCCCCCCCCCK.', '..KKCCCCCCCCKK..', '....KWWAAWWK....', '....KWKAAKWK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KAAAAAAK....', '.....KK..KK.....', '....KK....KK....', '................', '................', '................'],
                ['..KKCCCCCCCCKK..', '.KCCCCCCCCCCCCK.', '.KCCKCCCCCCKCCK.', '.KCCCCCCCCCCCCK.', '..KKCCCCCCCCKK..', '....KWWAAWWK....', '....KWKAAKWK....', '....KAAAAAAK....', '....KAAKKAAK....', '....KAAAAAAK....', '.....KK..KK.....', '....KK....KK....', '................', '................', '................', '................']
            ],
            adult_info: [
                ['......C..C......', '..WWW.CCCC.WWW..', '.WKKKWKKKKWKKKW.', '.KKKKKKKKKKKKKK.', '.KCCCCCCCCCCCCK.', '.KCWWCCCCCCWWCK.', '.KKKKKKWWKKKKKK.', '..KKKWWWWWWKKK..', '.C.KKKKKKKKKK.C.', 'CC.KKKCCCCKKK.CC', '...KKKKKKKKKK...', '...KKKK..KKKK...', '..KKKK....KKKK..', '................', '................', '................'],
                ['.....C....C.....', '..WWW.CCCC.WWW..', '.WKKKWKKKKWKKKW.', '.KKKKKKKKKKKKKK.', '.KCCCCCCCCCCCCK.', '.KCWWCCCCCCWWCK.', '.KKKKKKWWKKKKKK.', '..KKKWWWWWWKKK..', 'CC.KKKKKKKKKK.CC', '.C.KKKCCCCKKK.C.', '...KKKKKKKKKK...', '...KKKK..KKKK...', '..KKKK....KKKK..', '................', '................', '................']
            ],
            char_cat: [
                ['..KK........KK..', '.KWWK......KWWK.', '.KWWKKKKKKKKWWK.', '.KWWWWWWWWWWWWK.', 'KWWKKWWWWWWKKWWK', 'KWWKWWKWWKWWKWWK', 'KWWWWWWPPWWWWWWK', 'KWWKWWKKKKWWKWWK', '.KWWWWWWWWWWWWK.', '..KWWWWWWWWWWK..', '..KWWKWWWWKWWK..', '..KWWK....KWWK..', '..KKK......KKK..', '................', '................', '................'],
                ['.KWWK......KWWK.', '.KWWKKKKKKKKWWK.', '.KWWWWWWWWWWWWK.', 'KWWKKWWWWWWKKWWK', 'KWWKWWKWWKWWKWWK', 'KWWWWWWPPWWWWWWK', 'KWWKWWKKKKWWKWWK', '.KWWWWWWWWWWWWK.', '..KWWWWWWWWWWK..', '..KWWKWWWWKWWK..', '..KWWK....KWWK..', '..KKK......KKK..', '................', '................', '................', '................']
            ],
            ult_kyomu_god: [
                ['..AA.AAAAAA.AA..', '.A..AAAAAAAA..A.', '...KKKKKKKKKK...', '..KWWKKKKKKWWK..', '.KWWKWWKKWWKWWK.', '.KWWWWWWWWWWWWK.', '.KWWWWWPPWWWWWK.', 'PP.KKAAAAAAKK.AA', 'PP.KKAWWWWAKK.AA', '.P.KKAAAAAAKK.A.', '...KKKKKKKKKK...', '...KKKK..KKKK...', '..AAAA....AAAA..', '................', '................', '................'],
                ['.AA..AAAAAA..AA.', '..A.AAAAAAAA.A..', '...KKKKKKKKKK...', '..KWWKKKKKKWWK..', '.KWWKWWKKWWKWWK.', '.KWWWWWWWWWWWWK.', 'PP.KWWWPPWWWK.AA', 'PP.KKAAAAAAKK.AA', '...KKAWWWWAKK...', '...KKAAAAAAKK...', '...KKKKKKKKKK...', '..AAAA....AAAA..', '................', '................', '................', '................']
            ]
        };

        const ROSTER = [
            { id: 'child_penguin', name: 'チルペンギン', idle: '単位のbit/Byteだけ指差し確認するペン…', ok: 'ナイスペン！その調子で14時間寝るペン！', ng: 'ドンマイペン…焦らず前提を1回読み直すペン', pet: 'なでなで助かるペン…コタツの夢を見るペン…' },
            { id: 'child_banana', name: 'ボクバナナ', idle: '今日も低燃費でいっしょに実験するバナ〜', ok: 'キレキレだバナ！完全栄養の頭脳バナ！', ng: '皮すべったバナ〜！もう1回落ち着いて挑むバナ', pet: 'よしよし最高バナ！やる気ちょっと回復バナ〜' },
            { id: 'child_shiba', name: '拒否柴', idle: '怪しい選択肢にはリード張って近づかないワン', ok: '完璧だワン！番犬も納得のクリアだワン！', ng: 'むっ、罠の匂いがするワン…見直すワン！', pet: 'なでられると拒否できなくなるワン…(うれし)' },
            { id: 'adult_tako', name: '熱々たこ焼き', idle: '外カリ中トロの思考回路で解くタコ〜', ok: 'アツアツ大成功やタコ！！満点コースや！', ng: 'ちょい焦げたタコ…ひっくり返してやり直すタコ', pet: 'ソース追加なでなで、極上の仕上がりやタコ〜' },
            { id: 'child_chikuwa', name: '虚無ちくわ', idle: '穴の向こうに正解が見える気がするちく…', ok: '見通しバッチリちくわ！スッと通ったちく！', ng: '穴が詰まったかも…整理してやり直すちく', pet: 'ちくわをなでる謎の優しさ、感謝するちく…' },
            { id: 'adult_ham', name: '実験ハムスター', idle: '回し車を回しながらデータ検証中ハム〜', ok: '頬袋パンパンの大収穫ハム！！えらいハム！', ng: '回し車から落ちたハム…もう1回チェックハム', pet: 'もふもふチャージ完了ハム！全速前進ハム！' },
            { id: 'char_eggplant', name: '眼鏡ナス', idle: '眼鏡の奥でロジックを冷静に観察中ナス…', ok: '理詰めの勝利ナス！眼鏡がキラーンと光るナス！', ng: '眼鏡が曇ったナス…条件文をよく読むナス', pet: 'ナスをなでるなんて通だな…ありがとうナス' },
            { id: 'baby_onigiri', name: '虚無おにぎり', idle: '海苔を巻きながらじっくり見守ってるにぎ…', ok: '具だくさんの神解答にぎ！お腹いっぱい！', ng: '塩加減ミスったかも…もう1回試すにぎ', pet: '握り直しなでなで、ツヤツヤになったにぎ〜' },
            { id: 'char_broccoli', name: '慎重ブロッコリー', idle: 'データの偏りと外れ値を見張ってるブロ…', ok: '完璧な分析ブロ！統計警察も拍手してるブロ！', ng: 'うっかりミス発生ブロ…グラフ見直すブロ', pet: 'もこもこ房をなでられて安心したブロ〜' },
            { id: 'adult_info', name: '電脳ロボ', idle: '情報Iの全単元ロジックを演算待機中ピピ…', ok: '演算パーフェクト！素晴らしいアルゴリズムだ！', ng: 'エラー検知！トレースしてデバッグするピピ！', pet: '冷却ファンが気持ちよく回転しているピピ！' },
            { id: 'char_cat', name: '虚無ねこ', idle: '時給1,100円で見守り中…終わったら寝るニャ…', ok: 'すごいニャ…これで定時退勤できそうだニャ！', ng: 'ハリセン痛いニャ…落ち着いて確認するニャ', pet: 'ゴロゴロ…(でも基本は虚無顔のままニャ)' }
        ];

        function pickInitialIdx() {
            const t = document.title || '';
            const rules = [
                [['ペンギン', '圧縮', 'モラル', 'テレビ'], 'child_penguin'],
                [['バナナ', '資料', 'RGB', 'フォト'], 'child_banana'],
                [['柴', '警備', '暗号', '公開鍵', '検疫'], 'child_shiba'],
                [['たこ焼き', 'PDCA', '回転寿司', '加算器'], 'adult_tako'],
                [['ちくわ', 'HTML', 'シムちくわ', 'コンビニ'], 'child_chikuwa'],
                [['ハムスター', 'DJ', '7セグ', '解体'], 'adult_ham'],
                [['ナス', '炎上', 'UI', '文字化け'], 'char_eggplant'],
                [['おにぎり', 'データベース', 'バイナリカフェ'], 'baby_onigiri'],
                [['ブロッコリー', '残差', '税務', 'クリーニング', '事件簿'], 'char_broccoli'],
                [['カラテ', 'アルゴリズム', 'サイバー', '電卓', 'ループ'], 'adult_info']
            ];
            for (const [keys, cid] of rules) {
                if (keys.some(k => t.includes(k))) {
                    const idx = ROSTER.findIndex(r => r.id === cid);
                    if (idx >= 0) return idx;
                }
            }
            let hash = 0;
            for (let i = 0; i < t.length; i++) hash = (hash * 31 + t.charCodeAt(i)) >>> 0;
            return hash % ROSTER.length;
        }

        const STORE_KEY = 'joho1_lego_tsumi_companion_v1';
        let st = { idx: pickInitialIdx(), hearts: 0, folded: window.innerWidth <= 720 };
        try {
            const raw = sessionStorage.getItem(STORE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (typeof parsed.idx === 'number') st.idx = parsed.idx % ROSTER.length;
                if (typeof parsed.hearts === 'number') st.hearts = parsed.hearts;
                if (typeof parsed.folded === 'boolean') st.folded = parsed.folded;
            }
        } catch (_) {}
        const saveSt = () => {
            try { sessionStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (_) {}
        };

        const gear = document.createElement('aside');
        gear.id = 'lego-tsumi-gear';
        gear.className = 'lego-tsumi-gear' + (st.folded ? ' is-folded' : '');
        gear.setAttribute('aria-label', 'つみべんミニ相棒ギア');
        gear.innerHTML = `
            <div class="lego-tsumi-mini-toast" id="lego-tsumi-mini-toast"></div>
            <div class="lego-tsumi-head">
                <span class="lego-tsumi-title" id="lego-tsumi-name">👾 相棒ギア</span>
                <div class="lego-tsumi-hbtns">
                    <button type="button" class="lego-tsumi-hbtn" id="lego-tsumi-swap" title="相棒キャラを切替">🔄</button>
                    <button type="button" class="lego-tsumi-hbtn" id="lego-tsumi-fold" title="最小化/展開">－</button>
                </div>
            </div>
            <div class="lego-tsumi-body">
                <div class="lego-tsumi-lcd" id="lego-tsumi-lcd" title="クリックでなでる / 展開">
                    <canvas id="lego-tsumi-cv" class="lego-tsumi-cv" width="44" height="44"></canvas>
                </div>
                <span class="lego-tsumi-fold-pill" id="lego-tsumi-pill">Lv.1 ♥0</span>
                <div class="lego-tsumi-right">
                    <div class="lego-tsumi-bubble" id="lego-tsumi-msg">一緒に解くぞ…</div>
                    <div class="lego-tsumi-foot">
                        <span class="lego-tsumi-lv" id="lego-tsumi-lv">Lv.1 ♥0</span>
                        <button type="button" class="lego-tsumi-pet-btn" id="lego-tsumi-pet">♥ なでる</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(gear);

        const cv = document.getElementById('lego-tsumi-cv');
        const lcd = document.getElementById('lego-tsumi-lcd');
        const nameEl = document.getElementById('lego-tsumi-name');
        const msgEl = document.getElementById('lego-tsumi-msg');
        const lvEl = document.getElementById('lego-tsumi-lv');
        const pillEl = document.getElementById('lego-tsumi-pill');
        const miniToast = document.getElementById('lego-tsumi-mini-toast');

        let tick = 0;
        let jumpFrames = 0;
        let miniToastTimer = null;

        function getLevel() {
            if (st.hearts >= 10) return { lv: 4, tag: 'MAX', aura: 'aura-gold' };
            if (st.hearts >= 6) return { lv: 3, tag: '3', aura: 'aura-gold' };
            if (st.hearts >= 3) return { lv: 2, tag: '2', aura: 'aura-cyan' };
            return { lv: 1, tag: '1', aura: '' };
        }

        function drawFrame() {
            if (!cv) return;
            const ch = ROSTER[st.idx] || ROSTER[0];
            const info = getLevel();
            const spriteKey = info.lv >= 4 ? 'ult_kyomu_god' : ch.id;
            const frames = SPRITES[spriteKey] || SPRITES.child_penguin;
            const rows = frames[tick % frames.length];
            const ctx = cv.getContext('2d');
            if (!ctx) return;
            const targetSize = st.folded ? 26 : 44;
            if (cv.width !== targetSize) { cv.width = targetSize; cv.height = targetSize; }
            ctx.clearRect(0, 0, targetSize, targetSize);

            const px = Math.max(1, Math.floor(targetSize / 18));
            const ox = Math.floor((targetSize - 16 * px) / 2);
            const jumpY = jumpFrames > 0 ? -Math.min(4, jumpFrames) : ((tick % 2 === 0) ? -1 : 1);
            const oy = Math.floor((targetSize - 16 * px) / 2) + jumpY;
            if (jumpFrames > 0) jumpFrames--;

            if (info.lv >= 2) {
                ctx.fillStyle = info.lv >= 3 ? 'rgba(250, 204, 21, 0.24)' : 'rgba(56, 189, 248, 0.22)';
                ctx.beginPath();
                ctx.arc(targetSize / 2, targetSize / 2, targetSize * 0.44, 0, Math.PI * 2);
                ctx.fill();
            }
            for (let r = 0; r < rows.length; r++) {
                for (let c = 0; c < rows[r].length; c++) {
                    const cell = rows[r][c];
                    if (cell === '.') continue;
                    ctx.fillStyle = PAL[cell] || '#0D0E12';
                    ctx.fillRect(ox + c * px, oy + r * px, px, px);
                }
            }
        }

        function spawnHeart() {
            if (!lcd) return;
            const h = document.createElement('span');
            h.className = 'lego-tsumi-float-heart';
            h.textContent = '♥';
            lcd.appendChild(h);
            setTimeout(() => h.remove(), 860);
        }

        function setSpeech(text, silentMiniToast = false) {
            if (msgEl) msgEl.textContent = text;
            if (st.folded && miniToast && !silentMiniToast) {
                miniToast.textContent = text;
                miniToast.classList.add('show');
                if (miniToastTimer) clearTimeout(miniToastTimer);
                miniToastTimer = setTimeout(() => miniToast.classList.remove('show'), 2400);
            }
        }

        function syncUI() {
            const ch = ROSTER[st.idx] || ROSTER[0];
            const info = getLevel();
            gear.classList.toggle('is-folded', st.folded);
            gear.classList.toggle('aura-cyan', info.aura === 'aura-cyan');
            gear.classList.toggle('aura-gold', info.aura === 'aura-gold');
            if (nameEl) nameEl.textContent = info.lv >= 4 ? `👑 虚無神(${ch.name})` : `👾 ${ch.name}`;
            if (lvEl) lvEl.textContent = `Lv.${info.tag} ♥${st.hearts}`;
            if (pillEl) pillEl.textContent = `Lv.${info.tag} ♥${st.hearts}`;
            drawFrame();
        }

        function react(type, extraText = '') {
            const ch = ROSTER[st.idx] || ROSTER[0];
            if (type === 'ok') {
                st.hearts += 1;
                jumpFrames = 4;
                spawnHeart();
                setSpeech(extraText || ch.ok);
            } else if (type === 'ng') {
                setSpeech(extraText || ch.ng);
            } else if (type === 'pet') {
                st.hearts += 1;
                jumpFrames = 3;
                spawnHeart();
                setSpeech(ch.pet);
            } else {
                setSpeech(ch.idle);
            }
            saveSt();
            syncUI();
        }

        const swapBtn = document.getElementById('lego-tsumi-swap');
        if (swapBtn) {
            swapBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                st.idx = (st.idx + 1) % ROSTER.length;
                jumpFrames = 2;
                saveSt();
                setSpeech((ROSTER[st.idx] || ROSTER[0]).idle);
                syncUI();
            });
        }

        const foldBtn = document.getElementById('lego-tsumi-fold');
        if (foldBtn) {
            foldBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                st.folded = true;
                saveSt();
                syncUI();
            });
        }

        const petBtn = document.getElementById('lego-tsumi-pet');
        if (petBtn) {
            petBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                react('pet');
            });
        }

        if (lcd) {
            lcd.addEventListener('click', (e) => {
                e.stopPropagation();
                if (st.folded) {
                    st.folded = false;
                    saveSt();
                    syncUI();
                } else {
                    react('pet');
                }
            });
        }

        gear.addEventListener('click', () => {
            if (st.folded) {
                st.folded = false;
                saveSt();
                syncUI();
            }
        });

        // LegoSoundEngine への非破壊フック（全単元アプリの正解/不正解音に自動連動）
        if (typeof window.LegoSoundEngine === 'function' && !window.LegoSoundEngine.prototype.__legoTsumiHooked) {
            window.LegoSoundEngine.prototype.__legoTsumiHooked = true;
            ['playSuccess', 'playFanfare', 'playHarisen', 'playAlert'].forEach((fnName) => {
                const orig = window.LegoSoundEngine.prototype[fnName];
                if (typeof orig !== 'function') return;
                window.LegoSoundEngine.prototype[fnName] = function () {
                    const ret = orig.apply(this, arguments);
                    if (window.LegoUI && typeof window.LegoUI._onTsumiSound === 'function') {
                        window.LegoUI._onTsumiSound(fnName);
                    }
                    return ret;
                };
            });
        }

        let lastSoundReactAt = 0;
        LegoUI._onTsumiSound = (fnName) => {
            lastSoundReactAt = Date.now();
            if (fnName === 'playSuccess' || fnName === 'playFanfare') react('ok');
            else if (fnName === 'playHarisen' || fnName === 'playAlert') react('ng');
        };

        // 独自Audio実装の初期10本アプリ・共通テスト演習ボタンとも自動連動
        document.addEventListener('click', (ev) => {
            const optBtn = ev.target && ev.target.closest ? ev.target.closest('.lego-exam-opt, .ls-opt-btn') : null;
            if (!optBtn) return;
            setTimeout(() => {
                if (Date.now() - lastSoundReactAt < 350) return;
                if (optBtn.classList.contains('correct')) react('ok');
                else if (optBtn.classList.contains('wrong')) react('ng');
            }, 40);
        }, true);

        let lastMutReactAt = 0;
        if (typeof MutationObserver === 'function') {
            const mo = new MutationObserver((muts) => {
                const now = Date.now();
                if (now - lastSoundReactAt < 450 || now - lastMutReactAt < 450) return;
                for (const m of muts) {
                    if (m.type === 'attributes' && m.target && m.target.classList) {
                        const cl = m.target.classList;
                        if (cl.contains('is-correct') || (cl.contains('correct') && (cl.contains('lego-exam-opt') || cl.contains('ls-opt-btn')))) {
                            lastMutReactAt = now;
                            react('ok');
                            return;
                        }
                        if (cl.contains('is-wrong') || (cl.contains('wrong') && (cl.contains('lego-exam-opt') || cl.contains('ls-opt-btn')))) {
                            lastMutReactAt = now;
                            react('ng');
                            return;
                        }
                    }
                }
            });
            mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
        }

        LegoUI.notifyTsumibenClear = (badgeCount = 0) => {
            lastSoundReactAt = Date.now();
            const msg = badgeCount > 0
                ? '🏆 バッジ付き完全クリア！最強の相棒だぞ！'
                : '🎉 クリアおめでとう！合言葉をコピーして提出だ！';
            react('ok', msg);
        };

        setSpeech((ROSTER[st.idx] || ROSTER[0]).idle, true);
        syncUI();
        setInterval(() => {
            tick = (tick + 1) % 2;
            drawFrame();
        }, 560);
    }
};

window.LegoUI = LegoUI;

if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => LegoUI.initTsumibenCompanion(), 80);
        });
    } else {
        setTimeout(() => LegoUI.initTsumibenCompanion(), 80);
    }
}
