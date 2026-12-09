/**
 * LEGO Suite Engine v1.0 (lego-suite.js)
 * 1行の初期化 LegoSuite.create(config) で、以下すべての全マシマシ学習機能を自動統合:
 *  - 見開き2カラム共通テスト演習（厳選2類題：①基本・②応用＋レスキューガイド＋個別ヒント）
 *  - ① 脱力キャラの『盛大な勘違い答案』赤ペン添削（全3問）
 *  - ② 誤答パターン別『つまずき病名カルテ』
 *  - ③ テスト直前スマホ用カンペ画像(9:16 PNG)
 *  - ④ 半透明計算メモ帳（8|4|2|1補助バー付き）
 *  - ⑤ 60秒スピード検定（ノーヒント動的生成タイムアタック）
 *  - ⑥ ランダム二つ名つきデジタル認定免許証
 *  - ⑦ 上位あいことばバッジ（★/👑/⚡）
 *  - ⑧ キャラ着せ替え・役職昇格・隠し実績
 *  - ⑩ 先生用『教室プロジェクター投影ライブバトル』
 *  - ⑪ 同一オリジン localStorage スタンプラリー自動刻印
 */

const LegoSuite = {
    create(cfg) {
        const sound = cfg.sound || null;
        const profileKey = `joho1_suite_prof_${cfg.appId}_v1`;
        const getScore = () => Number(cfg.getScore ? cfg.getScore() : 0);
        const addScore = (pts, title, sub) => { if (cfg.addScore) cfg.addScore(pts, title, sub); };
        const onMiss = (title, sub) => { if (cfg.onMiss) cfg.onMiss(title, sub); };

        const jobLadder = cfg.jobLadder || [
            { minScore: 0, title: '時給1,100円 深夜見習い' },
            { minScore: 1000, title: 'バイトリーダー' },
            { minScore: 2500, title: '副店長' },
            { minScore: 4500, title: '名誉コタツ取締役' }
        ];

        const wardrobeItems = cfg.wardrobeItems || [
            { id: 'none', emoji: '', name: '標準（すっぴん虚無）', needScore: 0 },
            { id: 'glasses', emoji: '🕶️', name: 'パリピサングラス', needScore: 300 },
            { id: 'ribbon', emoji: '🎀', name: 'ネオン推しリボン', needScore: 800 },
            { id: 'scarf', emoji: '🧣', name: 'コタツ愛用マフラー', needScore: 1500 },
            { id: 'crown', emoji: '👑', name: 'プラチナ黄金王冠', needScore: 2500 },
            { id: 'sparkle', emoji: '✨', name: '伝説マスターオーラ', needScore: 4000 }
        ];

        const achievementsDef = cfg.achievements || [
            { id: 'solo_genius', icon: '🧠', name: '完全独力マスター', cond: '共通テスト演習をヒント0回で満点' },
            { id: 'all_sets', icon: '👑', name: '全パターン完全制覇', cond: '基本・応用の2類題すべて満点達成' },
            { id: 'redpen_master', icon: '🖍️', name: '鬼の赤ペン先生', cond: '勘違い答案・赤ペン添削 全3問突破' },
            { id: 'speed_master', icon: '⚡', name: '音速スピード職人', cond: '60秒スピード検定で10問以上正解' }
        ];

        const profile = {
            equippedAcc: 'none',
            achievements: [],
            clearedSets: [],
            noMissClear: false,
            speedBest: 0,
            redPenSolved: [],
            mistakes: {},
            epithet: ''
        };

        const loadProfile = () => {
            try {
                const raw = window.localStorage.getItem(profileKey);
                if (!raw) return;
                const d = JSON.parse(raw);
                if (d && typeof d === 'object') {
                    Object.assign(profile, d);
                    if (!Array.isArray(profile.achievements)) profile.achievements = [];
                    if (!Array.isArray(profile.clearedSets)) profile.clearedSets = [];
                    if (!Array.isArray(profile.redPenSolved)) profile.redPenSolved = [];
                    if (!profile.mistakes || typeof profile.mistakes !== 'object') profile.mistakes = {};
                }
            } catch (_) {}
        };

        const saveProfile = () => {
            try { window.localStorage.setItem(profileKey, JSON.stringify(profile)); } catch (_) {}
        };

        loadProfile();

        const playClick = () => { if (sound && sound.playClick) sound.playClick(); };
        const playSuccess = () => { if (sound && sound.playSuccess) sound.playSuccess(); };
        const playHarisen = () => { if (sound && sound.playHarisen) sound.playHarisen(); };
        const playFanfare = () => { if (sound && sound.playFanfare) sound.playFanfare(); };

        const getJobTitle = () => {
            const sc = getScore();
            let cur = jobLadder[0].title;
            jobLadder.forEach(j => { if (sc >= j.minScore) cur = j.title; });
            return cur;
        };

        const getEquippedEmoji = () => {
            const it = wardrobeItems.find(w => w.id === profile.equippedAcc);
            return it ? it.emoji : '';
        };

        const syncVisuals = () => {
            if (cfg.onSyncVisuals) cfg.onSyncVisuals(getEquippedEmoji(), getJobTitle());
        };

        const unlockAch = (achId) => {
            if (profile.achievements.includes(achId)) return;
            const def = achievementsDef.find(a => a.id === achId);
            if (!def) return;
            profile.achievements.push(achId);
            saveProfile();
            playFanfare();
            addScore(150, `🏆 隠し実績解除！`, `${def.icon} ${def.name}`);
        };

        const recordMistake = (diag) => {
            if (!diag || !diag.id) return;
            if (!profile.mistakes[diag.id]) profile.mistakes[diag.id] = { ...diag, count: 0 };
            profile.mistakes[diag.id].count++;
            saveProfile();
        };

        const renderKarteBox = (containerId) => {
            const el = document.getElementById(containerId);
            if (!el) return;
            const list = Object.values(profile.mistakes || {}).sort((a, b) => b.count - a.count);
            if (!list.length) {
                el.innerHTML = `
                    <div class="ls-karte-box healthy">
                        <div class="ls-karte-head">🩺 つまずき診断カルテ：異常なし（パーフェクト健康体！）</div>
                        <div style="font-size:0.8rem; color:#D1FAE5;">今のところ典型ミスは未発症だニャ！本番もこの調子で指差し確認しよう！</div>
                    </div>`;
                return;
            }
            el.innerHTML = `
                <div class="ls-karte-box">
                    <div class="ls-karte-head">🩺 あなたのつまずき診断カルテ（テスト前にここだけ見直せ！）</div>
                    ${list.slice(0, 3).map(m => `
                        <div class="ls-karte-item">
                            <strong>【${m.name}】（検知 ${m.count}回）</strong>
                            💊 処方箋：${m.tip}
                        </div>
                    `).join('')}
                </div>`;
        };

        // 共通モーダル生成ヘルパー
        const ensureBackdrop = (id, windowCls, titleText, extraFooterHtml = '') => {
            let bd = document.getElementById(id);
            if (!bd) {
                bd = document.createElement('div');
                bd.id = id;
                bd.className = 'lego-modal-backdrop';
                bd.innerHTML = `
                    <div class="lego-modal-window ${windowCls}" role="dialog" aria-modal="true">
                        <div class="lego-modal-header">
                            <h3>${titleText}</h3>
                            <button type="button" class="lego-modal-close" data-ls-close="1">✖</button>
                        </div>
                        <div class="ls-slot-top"></div>
                        <div class="lego-modal-body ls-slot-body"></div>
                        <div class="lego-modal-footer">
                            ${extraFooterHtml}
                            <button type="button" class="lego-tab-btn" data-ls-close="1">閉じる</button>
                        </div>
                    </div>`;
                document.body.appendChild(bd);
                bd.addEventListener('click', (e) => {
                    if (e.target === bd || e.target.dataset.lsClose === '1') {
                        playClick();
                        bd.classList.remove('active');
                        if (id === 'ls-modal-speed') stopSpeedTimer();
                    }
                });
            }
            return bd;
        };

        // ========== A. 見開き2カラム共通テスト演習（厳選2類題） ==========
        const mockState = { setIdx: 0, rescueOpen: false, hintOpen: {}, answers: {}, shuffled: [] };
        const problemSets = cfg.problemSets || [];

        const prepareMock = () => {
            const ps = problemSets[mockState.setIdx] || problemSets[0];
            if (!ps) return;
            mockState.shuffled = ps.blanks.map(q => {
                if (q.shuffle === false) return { ...q, opts: [...q.opts], ans: q.ans };
                const correctTxt = q.opts[q.ans];
                const dists = q.opts.filter((_, i) => i !== q.ans);
                for (let i = dists.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [dists[i], dists[j]] = [dists[j], dists[i]];
                }
                const ansSlot = Math.floor(Math.random() * q.opts.length);
                const opts = [];
                let di = 0;
                for (let s = 0; s < q.opts.length; s++) opts.push(s === ansSlot ? correctTxt : dists[di++]);
                return { ...q, opts, ans: ansSlot };
            });
        };

        const renderMockModal = () => {
            const bd = ensureBackdrop(
                'ls-modal-mock',
                'lego-modal-wide ls-wide-window',
                cfg.mockTitle || `📝 共通テスト実戦演習：${cfg.unitTitle}`,
                '<button type="button" class="lego-tab-btn" id="ls-mock-next-set">🎲 別の類題へチェンジ</button>'
            );
            const topSlot = bd.querySelector('.ls-slot-top');
            const bodySlot = bd.querySelector('.ls-slot-body');
            const ps = problemSets[mockState.setIdx] || problemSets[0];
            if (!ps) return;
            if (!mockState.shuffled.length) prepareMock();

            const total = mockState.shuffled.length;
            const answeredCnt = Object.keys(mockState.answers).length;

            topSlot.className = 'ls-slot-top ls-topbar-fixed';
            topSlot.innerHTML = `
                <div class="ls-set-bar">
                    ${problemSets.map((s, i) => `
                        <button type="button" class="ls-set-btn ${i === mockState.setIdx ? 'active' : ''}" data-set="${i}">
                            ${s.shortName}<small>${s.badge}</small>
                        </button>`).join('')}
                </div>
                <div class="ls-score-strip">
                    <span>🎯 進捗：<strong class="mono" style="color:#00F0FF;">${answeredCnt} / ${total} 空欄解答</strong></span>
                    <div class="ls-strip-btns">
                        <button type="button" class="ls-mini-btn gold" id="ls-btn-rescue">
                            ${mockState.rescueOpen ? '🧭 解き方ガイドを閉じる' : '🧭 解き方レスキューガイド'}
                        </button>
                        <button type="button" class="ls-mini-btn cyan" id="ls-btn-shuffle">🔀 選択肢をシャッフルして解き直す</button>
                    </div>
                </div>`;

            topSlot.querySelectorAll('.ls-set-btn').forEach(b => {
                b.onclick = () => {
                    playClick();
                    mockState.setIdx = Number(b.dataset.set);
                    mockState.answers = {};
                    mockState.hintOpen = {};
                    prepareMock();
                    renderMockModal();
                };
            });
            const rBtn = document.getElementById('ls-btn-rescue');
            if (rBtn) rBtn.onclick = () => { playClick(); mockState.rescueOpen = !mockState.rescueOpen; renderMockModal(); };
            const sBtn = document.getElementById('ls-btn-shuffle');
            if (sBtn) sBtn.onclick = () => { playClick(); mockState.answers = {}; mockState.hintOpen = {}; prepareMock(); renderMockModal(); };
            const nBtn = document.getElementById('ls-mock-next-set');
            if (nBtn) nBtn.onclick = () => {
                playClick();
                mockState.setIdx = (mockState.setIdx + 1) % problemSets.length;
                mockState.answers = {};
                mockState.hintOpen = {};
                prepareMock();
                renderMockModal();
            };

            const prevLeftScroll = bodySlot.querySelector('.ls-pane-left')?.scrollTop || 0;
            const prevRightScroll = bodySlot.querySelector('.ls-pane-right')?.scrollTop || 0;

            bodySlot.className = 'lego-modal-body ls-slot-body ls-split-body';
            const rescueHtml = mockState.rescueOpen ? `
                <div class="ls-rescue-panel">
                    <div class="ls-rescue-title">🧭 分からない人向け：3ステップ攻略ガイド（${ps.shortName}）</div>
                    <div class="ls-rescue-grid">
                        ${(ps.rescueSteps || []).map(st => `<div class="ls-rescue-card"><strong>${st.head}</strong>${st.body}</div>`).join('')}
                    </div>
                </div>` : '';

            let bannerHtml = '';
            if (answeredCnt === total) {
                const okCnt = mockState.shuffled.filter((q, i) => mockState.answers[i] === q.ans).length;
                bannerHtml = `
                    <div class="lego-exam-banner">
                        <div style="font-size:1.6rem;">🏆</div>
                        <div style="font-weight:900; color:#FACC15; font-size:1.06rem;">${ps.shortName} 採点完了：${okCnt} / ${total} 問正解！</div>
                        <div style="font-size:0.84rem; margin-top:4px;">
                            ${okCnt === total ? '✨ 全空欄パーフェクト！別の類題も制覇して上位バッジ👑をゲットしよう！' : '間違えた空欄の解説と診断カルテを確認して満点を狙おう！'}
                        </div>
                    </div>`;
            }

            bodySlot.innerHTML = `
                <div class="ls-pane-left">
                    ${rescueHtml}
                    <div class="ls-passage-card">
                        <div class="ls-passage-title">📖 ${ps.shortName}：文章と図表を読み、空欄を右（スマホは下）から選べ。</div>
                        <div id="ls-passage-html">${ps.passageHtml}</div>
                    </div>
                </div>
                <div class="ls-pane-right">
                    ${bannerHtml}
                    <div class="ls-q-list" id="ls-q-list"></div>
                </div>`;

            // 本文中空欄チップの同期
            mockState.shuffled.forEach((q, idx) => {
                const chosen = mockState.answers[idx];
                const chip = bodySlot.querySelector(`#ls-chip-${idx}`);
                if (chip) {
                    if (chosen === undefined) { chip.textContent = q.label; chip.className = 'ls-blank-chip'; }
                    else { chip.textContent = `${q.label}: ${q.opts[chosen]}`; chip.className = `ls-blank-chip ${chosen === q.ans ? 'ok' : 'ng'}`; }
                }
                bodySlot.querySelectorAll(`.ls-blank-ref[data-ref="${idx}"]`).forEach(ref => {
                    if (chosen === undefined) { ref.textContent = q.label; ref.className = 'ls-blank-ref'; }
                    else { ref.textContent = q.opts[chosen]; ref.className = `ls-blank-ref ${chosen === q.ans ? 'ok' : 'ng'}`; }
                });
            });

            const qList = document.getElementById('ls-q-list');
            mockState.shuffled.forEach((q, qIdx) => {
                const chosen = mockState.answers[qIdx];
                const answered = chosen !== undefined;
                const hOpen = Boolean(mockState.hintOpen[qIdx]);
                const diag = (answered && chosen !== q.ans && cfg.diagnoseMistake) ? cfg.diagnoseMistake(q, q.opts[chosen], ps) : null;

                const card = document.createElement('div');
                card.className = 'ls-q-card';
                card.innerHTML = `
                    <div class="ls-q-head">
                        <div class="ls-q-title"><span class="ls-blank-tag">${q.label}</span>${q.title}</div>
                        <button type="button" class="ls-btn-hint">${hOpen ? '💡 ヒントを隠す' : '💡 ヒントを見る'}</button>
                    </div>
                    ${hOpen ? `<div class="ls-hint-box">💡 <strong>ヒント：</strong>${q.hint}</div>` : ''}
                    <div class="ls-opts-grid"></div>
                    <div class="ls-exp-box" style="display:${answered ? 'block' : 'none'};">
                        ${answered ? (chosen === q.ans ? '✅ <strong>正解！</strong> ' : '❌ <strong>不正解！</strong> ') + q.exp : ''}
                        ${diag ? `<div class="ls-inline-karte">🩺 <strong>診断カルテ：【${diag.name}】</strong><br>💊 処方箋：${diag.tip}</div>` : ''}
                    </div>`;

                card.querySelector('.ls-btn-hint').onclick = () => {
                    playClick();
                    mockState.hintOpen[qIdx] = !mockState.hintOpen[qIdx];
                    renderMockModal();
                };

                const optsWrap = card.querySelector('.ls-opts-grid');
                q.opts.forEach((optTxt, oIdx) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'ls-opt-btn';
                    btn.textContent = `${oIdx + 1}. ${optTxt}`;
                    if (answered) {
                        btn.disabled = true;
                        if (oIdx === q.ans) btn.classList.add('correct');
                        else if (oIdx === chosen) btn.classList.add('wrong');
                    } else {
                        btn.onclick = () => {
                            mockState.answers[qIdx] = oIdx;
                            if (oIdx === q.ans) {
                                playSuccess();
                                addScore(200, `空欄［${q.label}］JUST!!`, `${optTxt} 正解 +200`);
                            } else {
                                playHarisen();
                                onMiss(`空欄［${q.label}］MISS`, '解説＆カルテを確認しよう！');
                                if (cfg.diagnoseMistake) recordMistake(cfg.diagnoseMistake(q, optTxt, ps));
                            }
                            if (Object.keys(mockState.answers).length === mockState.shuffled.length) {
                                const allOk = mockState.shuffled.every((mq, mi) => mockState.answers[mi] === mq.ans);
                                if (allOk) {
                                    if (!profile.clearedSets.includes(mockState.setIdx)) profile.clearedSets.push(mockState.setIdx);
                                    profile.noMissClear = true;
                                    saveProfile();
                                    const usedHint = Object.values(mockState.hintOpen).some(Boolean) || mockState.rescueOpen;
                                    if (!usedHint) unlockAch('solo_genius');
                                    if (profile.clearedSets.length >= problemSets.length) unlockAch('all_sets');
                                }
                            }
                            renderMockModal();
                        };
                    }
                    optsWrap.appendChild(btn);
                });
                qList.appendChild(card);
            });

            const newL = bodySlot.querySelector('.ls-pane-left');
            const newR = bodySlot.querySelector('.ls-pane-right');
            if (newL) newL.scrollTop = prevLeftScroll;
            if (newR) newR.scrollTop = prevRightScroll;
            bd.classList.add('active');
        };

        // ========== B. ① 赤ペン添削モーダル（全3問） ==========
        const rpCases = cfg.redPenCases || [];
        const rpState = { idx: 0, spotted: {}, safeMiss: {}, shuffled: {}, answered: {} };

        const renderRedPenModal = () => {
            const bd = ensureBackdrop('ls-modal-redpen', 'lego-modal-wide', '🖍️ 脱力キャラの『盛大な勘違い答案』を赤ペン添削せよ！（全3問）');
            const topSlot = bd.querySelector('.ls-slot-top');
            const bodySlot = bd.querySelector('.ls-slot-body');
            if (!rpCases.length) return;

            rpCases.forEach((c, i) => {
                if (!rpState.shuffled[i]) {
                    const correctTxt = c.tsukkomiOpts[c.tsukkomiAns];
                    const dists = c.tsukkomiOpts.filter((_, k) => k !== c.tsukkomiAns).sort(() => Math.random() - 0.5);
                    const slot = Math.floor(Math.random() * c.tsukkomiOpts.length);
                    const opts = [];
                    let di = 0;
                    for (let s = 0; s < c.tsukkomiOpts.length; s++) opts.push(s === slot ? correctTxt : dists[di++]);
                    rpState.shuffled[i] = { opts, ans: slot };
                }
            });

            const idx = rpState.idx;
            const c = rpCases[idx];
            const sh = rpState.shuffled[idx];
            const spotted = Boolean(rpState.spotted[idx]);
            const chosen = rpState.answered[idx];
            const answered = chosen !== undefined;

            topSlot.className = 'ls-slot-top lego-modal-tabs';
            topSlot.innerHTML = rpCases.map((item, i) => `
                <button type="button" class="lego-tab-btn ${i === idx ? 'active' : ''}" data-rp="${i}">
                    ${profile.redPenSolved.includes(item.id) ? '✅ ' : '🖍️ '}${item.tab}
                </button>`).join('');
            topSlot.querySelectorAll('.lego-tab-btn').forEach(b => {
                b.onclick = () => { playClick(); rpState.idx = Number(b.dataset.rp); renderRedPenModal(); };
            });

            bodySlot.innerHTML = `
                <div style="background:rgba(250,204,21,0.12); border-left:4px solid #FACC15; padding:9px 12px; border-radius:0 8px 8px 0; font-size:0.88rem; margin-bottom:12px;">
                    ${c.intro}（制覇：<strong>${profile.redPenSolved.length} / ${rpCases.length}</strong>）
                </div>
                <div class="ls-rp-sheet">
                    <div class="ls-rp-meta"><span>${c.student}</span><span>赤ペン採点モード</span></div>
                    <div class="ls-rp-sentence" id="ls-rp-segs"></div>
                </div>
                <div id="ls-rp-step2"></div>`;

            const segWrap = bodySlot.querySelector('#ls-rp-segs');
            c.segments.forEach((seg, si) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'ls-rp-seg' + (spotted && seg.isWrong ? ' spotted' : (rpState.safeMiss[`${idx}-${si}`] ? ' safe-miss' : ''));
                btn.textContent = seg.text;
                btn.onclick = () => {
                    if (seg.isWrong) {
                        playSuccess();
                        rpState.spotted[idx] = true;
                        addScore(150, '赤ペン発見!!', '勘違い箇所をロックオン +150');
                    } else {
                        playHarisen();
                        rpState.safeMiss[`${idx}-${si}`] = true;
                        onMiss('そこは正しいよ！', '別の怪しいフレーズをタップ！');
                    }
                    renderRedPenModal();
                };
                segWrap.appendChild(btn);
            });

            const step2 = bodySlot.querySelector('#ls-rp-step2');
            if (!spotted) {
                step2.innerHTML = '<div style="text-align:center; color:#FACC15; font-size:0.9rem; font-weight:800;">👆 上の答案用紙から<strong>「間違っている部分（黄色枠）」</strong>をタップして赤ペンを入れよう！</div>';
            } else {
                step2.innerHTML = `
                    <div class="ls-rp-tsukkomi">
                        <div style="font-weight:900; color:#FACC15; margin-bottom:10px; font-size:0.98rem;">${c.tsukkomiPrompt}</div>
                        <div class="ls-opts-grid" id="ls-rp-opts"></div>
                        ${answered ? `
                            <div class="ls-exp-box">
                                ${chosen === sh.ans ? '✅ <strong>完全論破！</strong> ' : '❌ <strong>おしい！</strong> '}${c.exp}
                                ${idx + 1 < rpCases.length ? `<div style="margin-top:8px;"><button type="button" class="ls-mini-btn cyan" id="ls-rp-next">次の答案を添削 ▶</button></div>` : ''}
                            </div>` : ''}
                    </div>`;
                const ow = step2.querySelector('#ls-rp-opts');
                sh.opts.forEach((t, oi) => {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'ls-opt-btn' + (answered ? (oi === sh.ans ? ' correct' : (oi === chosen ? ' wrong' : '')) : '');
                    b.disabled = answered;
                    b.textContent = `${oi + 1}. ${t}`;
                    b.onclick = () => {
                        rpState.answered[idx] = oi;
                        if (oi === sh.ans) {
                            playSuccess();
                            addScore(300, 'ズバッと論破!!', `${c.tab} 赤ペン添削クリア +300`);
                            if (!profile.redPenSolved.includes(c.id)) { profile.redPenSolved.push(c.id); saveProfile(); }
                            if (profile.redPenSolved.length >= rpCases.length) unlockAch('redpen_master');
                        } else {
                            playHarisen();
                            onMiss('ツッコミ不発！', '解説を確認しよう！');
                            if (c.diag) recordMistake(c.diag);
                        }
                        renderRedPenModal();
                    };
                    ow.appendChild(b);
                });
                const nxt = step2.querySelector('#ls-rp-next');
                if (nxt) nxt.onclick = () => { playClick(); rpState.idx = idx + 1; renderRedPenModal(); };
            }
            bd.classList.add('active');
        };

        // ========== C. ⑤ 60秒スピード検定 ==========
        const spState = { running: false, timeLeft: 60, correct: 0, combo: 0, pts: 0, timerId: null, curQ: null, lastMsg: '' };
        const stopSpeedTimer = () => { if (spState.timerId) { clearInterval(spState.timerId); spState.timerId = null; } };

        const answerSpeed = (oi) => {
            if (!spState.running || !spState.curQ) return;
            if (oi === spState.curQ.ans) {
                playSuccess();
                spState.correct++;
                spState.combo++;
                const mult = spState.combo >= 8 ? 3 : (spState.combo >= 4 ? 2 : 1);
                const gain = 100 * mult;
                spState.pts += gain;
                addScore(gain, 'SPEED HIT!!', `${spState.combo}連続コンボ +${gain}`);
                spState.lastMsg = `✅ 正解！ +${gain}pt（${spState.combo}連続コンボ ×${mult}）`;
                if (spState.correct >= 10) unlockAch('speed_master');
            } else {
                playHarisen();
                spState.combo = 0;
                spState.timeLeft = Math.max(1, spState.timeLeft - 3);
                spState.lastMsg = `❌ 不正解（正解：${spState.curQ.opts[spState.curQ.ans]}） -3秒ペナルティ！`;
            }
            spState.curQ = cfg.generateSpeedQ();
            renderSpeedModal(false);
        };

        const finishSpeed = () => {
            stopSpeedTimer();
            spState.running = false;
            playFanfare();
            if (spState.correct > profile.speedBest) { profile.speedBest = spState.correct; saveProfile(); }
            if (spState.correct >= 10) unlockAch('speed_master');
            renderSpeedModal(true);
        };

        const startSpeed = () => {
            playClick();
            stopSpeedTimer();
            spState.running = true;
            spState.timeLeft = 60;
            spState.correct = 0;
            spState.combo = 0;
            spState.pts = 0;
            spState.lastMsg = '🔥 スタート！ノーヒントで何問解けるか挑戦！';
            spState.curQ = cfg.generateSpeedQ();
            renderSpeedModal(false);
            spState.timerId = setInterval(() => {
                spState.timeLeft--;
                if (spState.timeLeft <= 0) { spState.timeLeft = 0; finishSpeed(); }
                else { const t = document.getElementById('ls-sp-time'); if (t) t.textContent = `${spState.timeLeft}s`; }
            }, 1000);
        };

        const renderSpeedModal = (showResult = false) => {
            const bd = ensureBackdrop('ls-modal-speed', 'lego-modal-wide', '⚡ 60秒スピード検定（ノーヒント1問1答・無限シャッフル）');
            const body = bd.querySelector('.ls-slot-body');
            if (!spState.running && !showResult) {
                body.innerHTML = `
                    <div style="text-align:center; padding:24px 12px;">
                        <div style="font-size:2.6rem; margin-bottom:8px;">⚡</div>
                        <h4 style="margin:0 0 10px; color:#FACC15; font-size:1.25rem;">60秒スピード検定：${cfg.unitTitle}</h4>
                        <p style="font-size:0.94rem; color:#CBD5E1; line-height:1.7; margin-bottom:18px;">
                            毎回数値・問題がランダム生成されるノーヒント1問1答！<br>
                            <strong>10問以上正解</strong>で上位あいことばバッジ<strong>「⚡」</strong>＆隠し実績を解禁！<br>
                            <span style="color:#A3E635;">現在の自己ベスト：<strong>${profile.speedBest} 問正解</strong></span>
                        </p>
                        <button type="button" class="ls-cta-btn" id="ls-sp-start">⚡ 60秒アタック開始！</button>
                    </div>`;
                const sb = document.getElementById('ls-sp-start');
                if (sb) sb.onclick = startSpeed;
            } else if (showResult) {
                const ok = spState.correct >= 10;
                body.innerHTML = `
                    <div class="lego-exam-banner" style="padding:24px;">
                        <div style="font-size:2.3rem;">${ok ? '🏆' : '⚡'}</div>
                        <div style="font-size:1.25rem; font-weight:900; color:#FACC15;">TIME UP!! 結果：${spState.correct} 問正解（${spState.pts} pt）</div>
                        <div style="font-size:0.9rem; margin:8px 0 14px; color:#E2E8F0;">
                            ${ok ? '🎉 10問突破！上位バッジ「⚡」＆隠し実績達成！' : 'あと少し！10問正解で上位バッジ「⚡」が解禁されるよ！'}
                        </div>
                        <div style="color:#A3E635; margin-bottom:14px;">自己ベスト：${profile.speedBest} 問</div>
                        <button type="button" class="ls-cta-btn" id="ls-sp-retry">🔁 もう1回 60秒チャレンジ</button>
                    </div>`;
                const rb = document.getElementById('ls-sp-retry');
                if (rb) rb.onclick = startSpeed;
            } else {
                const q = spState.curQ;
                body.innerHTML = `
                    <div class="ls-speed-hud">
                        <div class="ls-speed-cell"><small>残り時間</small><strong id="ls-sp-time" style="color:#FF3B9A;">${spState.timeLeft}s</strong></div>
                        <div class="ls-speed-cell"><small>正解数</small><strong style="color:#A3E635;">${spState.correct} 問</strong></div>
                        <div class="ls-speed-cell"><small>コンボ</small><strong style="color:#FACC15;">${spState.combo}</strong></div>
                        <div class="ls-speed-cell"><small>獲得PT</small><strong>${spState.pts}</strong></div>
                    </div>
                    <div class="ls-speed-card">
                        <span class="ls-speed-tag">${q.tag}</span>
                        <div class="ls-speed-txt">${q.text}</div>
                        <div class="ls-speed-opts" id="ls-sp-opts"></div>
                    </div>
                    <div style="text-align:center; font-size:0.9rem; font-weight:800; color:#00F0FF;">${spState.lastMsg}</div>`;
                const ow = document.getElementById('ls-sp-opts');
                q.opts.forEach((t, oi) => {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'ls-speed-opt';
                    b.textContent = t;
                    b.onclick = () => answerSpeed(oi);
                    ow.appendChild(b);
                });
            }
            bd.classList.add('active');
        };

        // ========== D. ⑧ 着せ替え＆昇格＆隠し実績 ==========
        const renderWardrobeModal = () => {
            const bd = ensureBackdrop('ls-modal-wardrobe', 'lego-modal-wide', `👗 ${cfg.charName} 着せ替え・昇格＆隠し実績`);
            const body = bd.querySelector('.ls-slot-body');
            const sc = getScore();
            const nextJob = jobLadder.find(j => j.minScore > sc);
            body.innerHTML = `
                <div class="ls-wardrobe-top">
                    <div class="ls-wardrobe-av">
                        <img src="${cfg.mascotSrc}" alt="${cfg.charName}">
                        <span class="ls-wardrobe-acc">${getEquippedEmoji()}</span>
                    </div>
                    <div>
                        <div style="font-size:0.78rem; color:#00F0FF; font-weight:800;">現在のバイト役職（スコア連動自動昇格）</div>
                        <div style="font-size:1.2rem; font-weight:900; color:#FACC15; margin:3px 0 6px;">${getJobTitle()}</div>
                        <div style="font-size:0.84rem; color:#CBD5E1;">
                            現在スコア：<strong class="mono" style="color:#A3E635;">${sc} pt</strong>
                            ${nextJob ? ` ／ 次「${nextJob.title}」まであと <strong>${nextJob.minScore - sc} pt</strong>` : ' ／ 🏆 最高位到達！'}
                        </div>
                    </div>
                </div>
                <div style="font-weight:900; color:#00F0FF; font-size:0.9rem; margin-bottom:8px;">👗 着せ替えアイテム（スコア到達で無料解放）</div>
                <div class="ls-wardrobe-grid" id="ls-w-items"></div>
                <div style="font-weight:900; color:#FACC15; font-size:0.9rem; margin-bottom:8px;">🏆 隠し実績コレクション（${profile.achievements.length} / ${achievementsDef.length}）</div>
                <div class="ls-ach-grid">
                    ${achievementsDef.map(a => {
                        const done = profile.achievements.includes(a.id);
                        return `<div class="ls-ach-card ${done ? 'unlocked' : ''}">
                            <div style="font-weight:900; color:${done ? '#FACC15' : '#94A3B8'};">${done ? a.icon : '🔒'} ${a.name}</div>
                            <div style="font-size:0.75rem; color:#CBD5E1; margin-top:2px;">条件：${a.cond}</div>
                        </div>`;
                    }).join('')}
                </div>`;
            const wWrap = document.getElementById('ls-w-items');
            wardrobeItems.forEach(it => {
                const unlocked = sc >= it.needScore;
                const eq = profile.equippedAcc === it.id;
                const b = document.createElement('button');
                b.type = 'button';
                b.className = `ls-wardrobe-btn ${eq ? 'equipped' : ''} ${unlocked ? '' : 'locked'}`;
                b.innerHTML = `<div style="font-size:1.5rem;">${it.emoji || '✨'}</div><div>${it.name}</div><small style="color:${eq ? '#A3E635' : (unlocked ? '#00F0FF' : '#94A3B8')};">${eq ? '✅ 装着中' : (unlocked ? 'クリックで装着' : `🔒 ${it.needScore}pt`)}</small>`;
                b.onclick = () => {
                    if (!unlocked) { playHarisen(); onMiss('SCORE不足！', `あと ${it.needScore - sc} pt で解放！`); return; }
                    playSuccess();
                    profile.equippedAcc = it.id;
                    saveProfile();
                    syncVisuals();
                    renderWardrobeModal();
                };
                wWrap.appendChild(b);
            });
            bd.classList.add('active');
        };

        // ========== E. ⑩ 先生用プロジェクター投影モード ==========
        const projQs = cfg.projectorQuestions || [];
        const projState = { idx: 0, revealed: false, rolling: false };

        const renderProjectorModal = () => {
            const bd = ensureBackdrop('ls-modal-proj', 'lego-modal-wide ls-wide-window', `📺 教室プロジェクター投影モード：${cfg.unitTitle}（全${projQs.length}問）`);
            const body = bd.querySelector('.ls-slot-body');
            if (!projQs.length) return;
            const item = projQs[projState.idx];
            body.innerHTML = `
                <div class="ls-proj-stage">
                    <div class="ls-proj-badge">${item.badge}（${projState.idx + 1} / ${projQs.length}）</div>
                    <div class="ls-proj-q">${item.q}</div>
                    <div class="ls-proj-choices">
                        ${item.choices.map((c, ci) => `<div class="ls-proj-choice ${projState.revealed ? (ci === item.ans ? 'ok' : 'dim') : ''}">${c}</div>`).join('')}
                    </div>
                    ${projState.revealed ? `<div class="ls-proj-exp">💡 <strong>正解：${item.choices[item.ans]}</strong><br>${item.exp}</div>` : ''}
                    <div class="ls-proj-ctrls">
                        <button type="button" class="lego-tab-btn" id="ls-proj-prev">◀ 前の問題</button>
                        <button type="button" class="ls-cta-btn" id="ls-proj-roll">🥁 ドラムロール ➔ 正解発表！</button>
                        <button type="button" class="lego-tab-btn" id="ls-proj-next">次の問題 ▶</button>
                    </div>
                </div>`;
            document.getElementById('ls-proj-prev').onclick = () => { playClick(); projState.idx = (projState.idx - 1 + projQs.length) % projQs.length; projState.revealed = false; renderProjectorModal(); };
            document.getElementById('ls-proj-next').onclick = () => { playClick(); projState.idx = (projState.idx + 1) % projQs.length; projState.revealed = false; renderProjectorModal(); };
            document.getElementById('ls-proj-roll').onclick = () => {
                if (projState.rolling) return;
                projState.rolling = true;
                if (sound && sound.initCtx) sound.initCtx();
                let step = 0;
                const iv = setInterval(() => {
                    if (sound && sound.playTone) sound.playTone(180 + step * 35, 0.06, 'triangle', 0.16);
                    step++;
                    if (step >= 10) {
                        clearInterval(iv);
                        projState.rolling = false;
                        projState.revealed = true;
                        playFanfare();
                        renderProjectorModal();
                    }
                }, 110);
            };
            bd.classList.add('active');
        };

        // ========== F. 🔥 特訓＆推しハブモーダル ==========
        const openHub = () => {
            playClick();
            const bd = ensureBackdrop('ls-modal-hub', 'lego-modal-wide', `🔥 ${cfg.unitTitle}：特訓＆推し機能メニュー`);
            const body = bd.querySelector('.ls-slot-body');
            const extras = cfg.extraHubCards || [];
            body.innerHTML = `
                <div class="ls-hub-grid">
                    <button type="button" class="ls-hub-card pink" id="ls-hb-rp">
                        <span class="ls-hub-ico">🖍️</span><strong>勘違い答案・赤ペン添削</strong><small>脱力キャラのヤバい誤答をツッコミ論破！（全3問）</small>
                    </button>
                    <button type="button" class="ls-hub-card gold" id="ls-hb-sp">
                        <span class="ls-hub-ico">⚡</span><strong>60秒スピード検定</strong><small>毎回数値が変わる1問1答タイムアタック！</small>
                    </button>
                    <button type="button" class="ls-hub-card cyan" id="ls-hb-wd">
                        <span class="ls-hub-ico">👗</span><strong>着せ替え・昇格＆隠し実績</strong><small>${cfg.charName}カスタム・役職昇格・隠し称号</small>
                    </button>
                    <button type="button" class="ls-hub-card lime" id="ls-hb-cr">
                        <span class="ls-hub-ico">📱</span><strong>テスト直前スマホ用カンペ</strong><small>公式＋弱点カルテを9:16壁紙PNGで保存！</small>
                    </button>
                    ${extras.map((ex, i) => `
                        <button type="button" class="ls-hub-card" data-extra="${i}">
                            <span class="ls-hub-ico">${ex.icon}</span><strong>${ex.title}</strong><small>${ex.desc}</small>
                        </button>`).join('')}
                </div>
                <div id="ls-hub-karte"></div>`;
            const closeHub = () => bd.classList.remove('active');
            document.getElementById('ls-hb-rp').onclick = () => { closeHub(); renderRedPenModal(); };
            document.getElementById('ls-hb-sp').onclick = () => { closeHub(); stopSpeedTimer(); spState.running = false; renderSpeedModal(false); };
            document.getElementById('ls-hb-wd').onclick = () => { closeHub(); renderWardrobeModal(); };
            document.getElementById('ls-hb-cr').onclick = () => { closeHub(); openCramCard(); };
            body.querySelectorAll('[data-extra]').forEach(btn => {
                btn.onclick = () => { closeHub(); const ex = extras[Number(btn.dataset.extra)]; if (ex && ex.onClick) ex.onClick(); };
            });
            renderKarteBox('ls-hub-karte');
            bd.classList.add('active');
        };

        // ========== G. ④ メモ帳 / ③ 9:16カンペ / ⑥ 免許証 / ⑦ 上位バッジ / ⑪ スタンプ ==========
        let scratchCtrl = null;
        const toggleScratchpad = () => {
            if (!scratchCtrl) scratchCtrl = LegoUI.createScratchpad({ soundEngine: sound, showBitHelper: cfg.showBitHelper !== false });
            scratchCtrl.toggle();
        };

        const computeEpithet = () => {
            if (profile.achievements.includes('all_sets')) return `共通テスト全制覇・${cfg.shortUnit || cfg.unitTitle}絶対王者`;
            if (profile.achievements.includes('speed_master')) return `音速の${cfg.shortUnit || cfg.unitTitle}職人`;
            if (profile.achievements.includes('redpen_master')) return `勘違いを一刀両断する赤ペン先生`;
            const pool = cfg.epithets || ['深夜のデジタル職人', 'ノーミス攻略マスター', 'コタツを愛する情報Iの達人'];
            if (!profile.epithet) {
                profile.epithet = pool[Math.floor(Math.random() * pool.length)];
                saveProfile();
            }
            return profile.epithet;
        };

        const getBadgeInfo = () => {
            const hasStar = profile.noMissClear || Object.keys(profile.mistakes || {}).length === 0;
            const hasCrown = profile.clearedSets.length >= problemSets.length && problemSets.length > 0;
            const hasBolt = profile.speedBest >= 10 || profile.achievements.includes('speed_master');
            const badges = [];
            if (hasStar) badges.push('★');
            if (hasCrown) badges.push('👑');
            if (hasBolt) badges.push('⚡');
            return {
                badges,
                badgeDefs: [
                    { icon: '★', label: 'ノーミス／無傷', earned: hasStar },
                    { icon: '👑', label: `全${problemSets.length}類題制覇`, earned: hasCrown },
                    { icon: '⚡', label: '60秒検定10問突破', earned: hasBolt }
                ]
            };
        };

        const openCramCard = () => {
            const sc = getScore();
            const rank = sc >= 3500 ? 'SSS' : (sc >= 1800 ? 'AAA' : 'AA');
            const { badges } = getBadgeInfo();
            const weaknesses = Object.values(profile.mistakes || {}).map(m => ({ name: m.name, tip: m.tip }));
            LegoUI.openCramCardModal({
                unitTitle: cfg.unitTitle,
                subtitle: `高校「情報I」第${cfg.chapter || 3}章 テスト直前カンペ`,
                mascotSrc: cfg.mascotSrc,
                mascotQuote: cfg.mascotQuote || 'これだけ確認すれば本番テスト満点だニャ！',
                rank,
                passcode: badges.length ? `${cfg.passcode} ${badges.join('')}` : cfg.passcode,
                formulas: cfg.cramFormulas || [],
                weaknesses,
                soundEngine: sound
            });
        };

        const mountClearExtras = ({ licenseSlotId, karteSlotId, stampChipId, passcodeSlotId, maxCombo = 0 }) => {
            const sc = getScore();
            const rank = sc >= 3500 ? 'SSS' : (sc >= 1800 ? 'AAA' : 'AA');
            const epithet = computeEpithet();
            const jobTitle = getJobTitle();
            const { badges, badgeDefs } = getBadgeInfo();
            const achLabels = profile.achievements
                .map(id => achievementsDef.find(a => a.id === id))
                .filter(Boolean)
                .map(a => `${a.icon} ${a.name}`);

            if (licenseSlotId) {
                LegoUI.renderLicenseCard(licenseSlotId, {
                    licenseTitle: `情報I ${cfg.unitTitle}マスター認定免許証`,
                    rank,
                    mascotSrc: cfg.mascotSrc,
                    accessoryEmoji: getEquippedEmoji(),
                    epithet,
                    jobTitle,
                    score: sc,
                    maxCombo,
                    achievements: achLabels,
                    onOpenCram: openCramCard,
                    soundEngine: sound
                });
            }
            if (karteSlotId) renderKarteBox(karteSlotId);
            if (passcodeSlotId) {
                LegoUI.mountPasscodeBox(passcodeSlotId, cfg.passcode, sound, { badges, badgeDefs, skipAutoStamp: true });
            }
            LegoUI.recordStamp(cfg.appId, {
                title: cfg.appTitle || cfg.unitTitle,
                chapter: cfg.chapter || 3,
                charName: cfg.charName,
                bestScore: sc,
                rank,
                epithet,
                jobTitle,
                badges,
                achievements: achLabels,
                passcode: cfg.passcode
            });
            const scEl = stampChipId ? document.getElementById(stampChipId) : null;
            if (scEl) {
                scEl.textContent = `🏅 スタンプラリー自動刻印完了！（現在 ${LegoUI.getStampCount()} 個のアプリ制覇記録を保存済み）`;
            }
            syncVisuals();
        };

        return {
            openMock: () => { playClick(); renderMockModal(); },
            openRedPen: () => { playClick(); renderRedPenModal(); },
            openSpeed: () => { playClick(); stopSpeedTimer(); spState.running = false; renderSpeedModal(false); },
            openWardrobe: () => { playClick(); renderWardrobeModal(); },
            openProjector: () => { playClick(); projState.revealed = false; projState.rolling = false; renderProjectorModal(); },
            openHub,
            openCramCard,
            toggleScratchpad,
            mountClearExtras,
            syncVisuals,
            unlockAch,
            profile,
            _mockState: mockState,
            _rpState: rpState,
            _spState: spState,
            _answerSpeed: answerSpeed,
            _problemSets: problemSets,
            _redPenCases: rpCases
        };
    }
};

window.LegoSuite = LegoSuite;
