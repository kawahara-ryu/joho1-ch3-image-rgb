/**
 * 情報I 公式忍術バー (lego-ninjutsu.js)
 * 忍者ハットリくん(12種忍術横並びバー) & アルゴスの戦士オマージュ
 * 置くだけで右下の電卓ボタンの左隣に「🥷 忍術公式」トグルボタンと横並び12忍術早見バーを自動マウント。
 */
(function () {
    'use strict';

    if (window.LegoNinjutsu) return;

    const NINJUTSU_ITEMS = [
        {
            id: 'bin', icon: '01', name: '2進数',
            title: '2進数の重み（128|64|32|16|8|4|2|1）',
            html: '<div class="nj-conv"><label>10進→2進：</label><input type="number" id="nj-dec-in" min="0" max="255" value="13"> <button type="button" id="nj-conv-btn">変換</button><div id="nj-conv-out" class="nj-out">13 = <strong>00001101</strong> (16進: <strong>0D</strong>)</div></div><p class="nj-p">2の補数は「全ビット反転 → +1」。負の数チェックの鉄板！</p>'
        },
        {
            id: 'hex', icon: '0F', name: '16進数',
            title: '4bit区切り → 16進数（0〜F）',
            html: '<table class="nj-tbl"><tr><th>10進</th><th>10</th><th>11</th><th>12</th><th>13</th><th>14</th><th>15</th></tr><tr><td>16進</td><td><strong>A</strong></td><td><strong>B</strong></td><td><strong>C</strong></td><td><strong>D</strong></td><td><strong>E</strong></td><td><strong>F</strong></td></tr><tr><td>2進</td><td>1010</td><td>1011</td><td>1100</td><td>1101</td><td>1110</td><td>1111</td></tr></table>'
        },
        {
            id: 'byte', icon: '÷8', name: '÷8/×8',
            title: '単位換算（bit ↔ Byte）',
            html: '<p class="nj-p"><strong>1 Byte = 8 bit</strong>。bit → Byte は <code>÷ 8</code>、Byte → bit は <code>× 8</code>！</p><p class="nj-p">通信速度(bps)は基本 <strong>bit</strong>、ファイル容量(B/KB/MB)は <strong>Byte</strong>。</p>'
        },
        {
            id: 'sound', icon: '♪', name: '音データ',
            title: '非圧縮PCM音声データ量（Byte）',
            html: '<p class="nj-p"><code>標本化周波数(Hz) × 量子化bit × チャンネル数 × 秒 ÷ 8</code>（ステレオ=2ch / モノラル=1ch）</p>' +
                '<div class="nj-conv">' +
                '<label>Hz</label><input type="number" class="nj-mini-in" id="nj-snd-hz" min="1" value="44100">' +
                '<label>bit</label><input type="number" class="nj-mini-in" id="nj-snd-bit" min="1" value="16">' +
                '<label>ch</label><input type="number" class="nj-mini-in" id="nj-snd-ch" min="1" max="8" value="2">' +
                '<label>秒</label><input type="number" class="nj-mini-in" id="nj-snd-sec" min="0" step="0.1" value="10">' +
                '<div id="nj-snd-out" class="nj-out"></div></div>' +
                '<p class="nj-p">bpsを求める時は ÷8 不要！</p>'
        },
        {
            id: 'img', icon: '▣', name: '画像量',
            title: '非圧縮画像データ量（Byte）',
            html: '<p class="nj-p"><code>横画素 × 縦画素 × 色深度(bit) ÷ 8</code>（フルカラーRGB=24bit=3Byte/画素）</p>' +
                '<div class="nj-conv">' +
                '<label>横px</label><input type="number" class="nj-mini-in" id="nj-img-w" min="1" value="1920">' +
                '<label>縦px</label><input type="number" class="nj-mini-in" id="nj-img-h" min="1" value="1080">' +
                '<label>bit</label><input type="number" class="nj-mini-in" id="nj-img-bit" min="1" value="24">' +
                '<div id="nj-img-out" class="nj-out"></div></div>'
        },
        {
            id: 'pcm', icon: '∿', name: '標本量子',
            title: 'アナログ → デジタル 3工程',
            html: '<p class="nj-p">必ず <strong>①標本化</strong>（一定間隔で読取）→ <strong>②量子化</strong>（近い整数値へ丸め）→ <strong>③符号化</strong>（0と1化）の順！</p><p class="nj-p">2ⁿ階調 = n bit（16階調は4bitで4階調(2bit)の<strong>2倍</strong>）。</p>'
        },
        {
            id: 'logic', icon: '∧', name: '論理回路',
            title: '基本ゲート真理値 ＆ リアルタイム点灯',
            html: '<div class="nj-conv">' +
                '<button type="button" class="nj-bit-btn on" id="nj-log-a">A = 1</button>' +
                '<button type="button" class="nj-bit-btn" id="nj-log-b">B = 0</button>' +
                '<div id="nj-log-out" class="nj-gate-row"></div></div>' +
                '<table class="nj-tbl"><tr><th>A,B</th><th>AND</th><th>OR</th><th>XOR</th></tr><tr><td>0,0</td><td>0</td><td>0</td><td>0</td></tr><tr><td>0,1</td><td>0</td><td>1</td><td>1</td></tr><tr><td>1,0</td><td>0</td><td>1</td><td>1</td></tr><tr><td>1,1</td><td>1</td><td>1</td><td>0</td></tr></table><p class="nj-p">NOTは反転（○印）。XORは「異なれば1」。</p>'
        },
        {
            id: 'nw', icon: 'NW', name: 'NW/HTTP',
            title: 'HTTPステータス＆基本プロトコル',
            html: '<p class="nj-p"><code>200</code>=正常 / <code>404</code>=ファイル未発見 / <code>500</code>=サーバ内部障害</p><p class="nj-p">DNS=名前解決 / DHCP=IP自動割当 / NAT=アドレス変換 / SMTP=送信 / POP・IMAP=受信</p>'
        },
        {
            id: 'sql', icon: 'DB', name: 'SQL順',
            title: 'SQL 基本実行順序',
            html: '<p class="nj-p"><code>FROM(表) → WHERE(行絞込) → GROUP BY(集計) → ORDER BY(並替)</code></p><p class="nj-p">主キー=重複・空欄NG。同時更新の衝突防止=<strong>排他制御(ロック)</strong>。</p>'
        },
        {
            id: 'dncl', icon: '{ }', name: 'DNCL罠',
            title: '共通テスト DNCL 3大落とし穴',
            html: '<p class="nj-p">① 左シフトは <code>0 〜 n-2</code>（n-1は配列外）<br>② 同着で最小番号残しは <code>&lt;</code>（<code>&lt;=</code>は上書き）<br>③ 二分探索は <code>chuo + 1</code> / <code>chuo - 1</code>（±1忘れは無限ループ）</p>'
        },
        {
            id: 'stat', icon: 'σ', name: '統計箱',
            title: '箱ひげ図・IQR＆外れ値閾値・残差・仮説検定',
            html: '<div class="nj-conv">' +
                '<label>Q1</label><input type="number" class="nj-mini-in" id="nj-st-q1" step="0.5" value="40">' +
                '<label>Q3</label><input type="number" class="nj-mini-in" id="nj-st-q3" step="0.5" value="72">' +
                '<div id="nj-st-out" class="nj-out"></div></div>' +
                '<p class="nj-p">四分位範囲 = <code>Q3 - Q1</code> / 残差 = <code>実測値 - 推定値</code></p><p class="nj-p">有意水準5%：<strong>p値 &lt; 0.05</strong> で帰無仮説を棄却。相関≠因果（第三の要因を疑う）。</p>'
        },
        {
            id: 'ip', icon: '©', name: '知財CC',
            title: '産業財産権・著作権・CC記号',
            html: '<p class="nj-p">特許(20年) / 実用新案(10年・無審査) / 意匠(25年) / 商標(10年更新可) / 著作権(無方式・死後70年)</p><p class="nj-p">CC：<code>BY</code>(表示) / <code>NC</code>(非営利) / <code>ND</code>(改変禁) / <code>SA</code>(継承)</p>'
        },
    ];

    const CSS = `
*, *::before, *::after {
    font-variant-ligatures: none !important;
    font-feature-settings: "liga" 0, "calt" 0 !important;
}
#nj-fab {
    position: fixed; right: 112px; bottom: 16px; z-index: 9400;
    background: #0B193C; color: #FACC15; border: 2px solid #FACC15;
    border-radius: 999px; padding: 9px 13px; font-weight: 900; font-size: 0.78rem;
    cursor: pointer; box-shadow: 0 4px 14px rgba(0,0,0,0.45);
    font-family: 'Segoe UI', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
    line-height: 1;
}
#nj-fab:hover { background: #1E3A8A; }
#nj-drawer {
    position: fixed; left: 12px; right: 12px; bottom: 64px; z-index: 9400;
    max-width: 820px; margin: 0 auto;
    background: #050B18; color: #F8FAFC; border: 3px double #FACC15;
    border-radius: 12px; padding: 10px 12px;
    box-shadow: 0 12px 32px rgba(0,0,0,0.7);
    display: none;
    font-family: 'Segoe UI', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif;
}
#nj-drawer.open { display: block; }
.nj-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px; }
.nj-head strong { color: #FACC15; font-size: 0.86rem; }
.nj-close { background: #1E293B; color: #FFF; border: 1.5px solid #94A3B8; border-radius: 6px; padding: 3px 9px; font-weight: 900; cursor: pointer; font-size: 0.76rem; }
.nj-bar {
    display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 5px; margin-bottom: 8px;
}
@media (max-width: 560px) { .nj-bar { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.nj-chip {
    background: #0F172A; color: #CBD5E1; border: 1.5px solid #38BDF8; border-radius: 6px;
    padding: 5px 3px; cursor: pointer; text-align: center; font-size: 0.68rem; font-weight: 800; min-width: 0;
}
.nj-chip span { display: block; font-family: Consolas, monospace; color: #FACC15; font-size: 0.76rem; }
.nj-chip.active { background: #FACC15; color: #050B18; border-color: #FEF08A; }
.nj-chip.active span { color: #050B18; }
.nj-body { background: #0B193C; border: 1.5px solid #38BDF8; border-radius: 8px; padding: 9px 11px; font-size: 0.8rem; line-height: 1.5; }
.nj-body-title { color: #38BDF8; font-weight: 900; margin-bottom: 4px; font-size: 0.84rem; }
.nj-p { margin: 3px 0; }
.nj-body code { background: #020617; color: #FEF08A; padding: 1px 5px; border-radius: 4px; font-family: Consolas, monospace; }
.nj-tbl { width: 100%; border-collapse: collapse; font-family: Consolas, monospace; font-size: 0.74rem; margin: 4px 0; }
.nj-tbl th, .nj-tbl td { border: 1px solid #475569; padding: 3px 5px; text-align: center; }
.nj-tbl th { background: #1E3A8A; color: #FACC15; }
.nj-conv { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 4px; }
.nj-conv input { width: 72px; background: #020617; color: #FEF08A; border: 1.5px solid #38BDF8; border-radius: 5px; padding: 3px 6px; font-family: Consolas, monospace; font-weight: 800; }
.nj-conv button { background: #FACC15; color: #050B18; border: none; border-radius: 5px; padding: 4px 10px; font-weight: 900; cursor: pointer; font-size: 0.76rem; }
.nj-out { width: 100%; color: #86EFAC; font-family: Consolas, monospace; font-size: 0.82rem; word-break: break-word; }
.nj-mini-in { width: 62px !important; max-width: 100%; font-size: 0.78rem; padding: 3px 4px !important; }
.nj-bit-btn { background: #1E293B; color: #CBD5E1; border: 2px solid #64748B; border-radius: 6px; padding: 4px 10px; font-family: Consolas, monospace; font-weight: 900; font-size: 0.78rem; cursor: pointer; }
.nj-bit-btn.on { background: #FACC15; color: #050B18; border-color: #FEF08A; }
.nj-gate-row { display: flex; flex-wrap: wrap; gap: 5px; width: 100%; margin-top: 2px; }
.nj-gate-pill { background: #0F172A; color: #94A3B8; border: 1.5px solid #475569; border-radius: 5px; padding: 3px 7px; font-family: Consolas, monospace; font-size: 0.74rem; font-weight: 800; }
.nj-gate-pill.hi { background: #14532D; color: #86EFAC; border-color: #22C55E; }
.nj-warn { color: #FCA5A5; }
`;

    let activeId = 'bin';
    let drawer = null;
    let logicA = 1;
    let logicB = 0;

    function mount() {
        if (document.getElementById('nj-fab')) return;
        const st = document.createElement('style');
        st.textContent = CSS;
        document.head.appendChild(st);

        const fab = document.createElement('button');
        fab.type = 'button';
        fab.id = 'nj-fab';
        fab.textContent = '🥷 忍術公式';
        fab.title = '情報I 公式忍術バー（12種早見＆2進変換）';
        fab.addEventListener('click', toggle);
        document.body.appendChild(fab);

        drawer = document.createElement('div');
        drawer.id = 'nj-drawer';
        drawer.setAttribute('role', 'dialog');
        drawer.setAttribute('aria-label', '情報I 公式忍術バー');
        drawer.innerHTML =
            '<div class="nj-head"><strong>🥷 情報I 公式忍術バー（12種早見ベルト）</strong>' +
            '<button type="button" class="nj-close" id="nj-close-btn">✕ 閉じる</button></div>' +
            '<div class="nj-bar" id="nj-bar"></div>' +
            '<div class="nj-body" id="nj-body"></div>';
        document.body.appendChild(drawer);

        document.getElementById('nj-close-btn').addEventListener('click', close);
        renderBar();
        renderDetail();
    }

    function renderBar() {
        const bar = document.getElementById('nj-bar');
        if (!bar) return;
        bar.innerHTML = NINJUTSU_ITEMS.map(item =>
            `<button type="button" class="nj-chip ${item.id === activeId ? 'active' : ''}" data-nj="${item.id}"><span>${item.icon}</span>${item.name}</button>`
        ).join('');
        bar.querySelectorAll('.nj-chip').forEach(btn => {
            btn.addEventListener('click', () => {
                activeId = btn.dataset.nj;
                renderBar();
                renderDetail();
            });
        });
    }

    function renderDetail() {
        const body = document.getElementById('nj-body');
        if (!body) return;
        const item = NINJUTSU_ITEMS.find(x => x.id === activeId) || NINJUTSU_ITEMS[0];
        body.innerHTML = `<div class="nj-body-title">📜 ${item.title}</div>${item.html}`;
        if (item.id === 'bin') {
            const btn = document.getElementById('nj-conv-btn');
            const inp = document.getElementById('nj-dec-in');
            const out = document.getElementById('nj-conv-out');
            const update = () => {
                const n = Math.max(0, Math.min(255, parseInt(inp.value || '0', 10) || 0));
                inp.value = String(n);
                if (out) out.innerHTML = `${n} = <strong>${n.toString(2).padStart(8, '0')}</strong> (16進: <strong>${n.toString(16).toUpperCase().padStart(2, '0')}</strong>)`;
            };
            if (btn) btn.addEventListener('click', update);
            if (inp) inp.addEventListener('input', update);
        } else if (item.id === 'sound') {
            const hzEl = document.getElementById('nj-snd-hz');
            const bitEl = document.getElementById('nj-snd-bit');
            const chEl = document.getElementById('nj-snd-ch');
            const secEl = document.getElementById('nj-snd-sec');
            const out = document.getElementById('nj-snd-out');
            const update = () => {
                const hz = Math.max(0, parseFloat(hzEl?.value || '0') || 0);
                const bit = Math.max(0, parseFloat(bitEl?.value || '0') || 0);
                const ch = Math.max(0, parseFloat(chEl?.value || '0') || 0);
                const sec = Math.max(0, parseFloat(secEl?.value || '0') || 0);
                const bps = hz * bit * ch;
                const bytes = (bps * sec) / 8;
                const kb = bytes / 1000;
                const mb = bytes / 1000000;
                if (out) {
                    out.innerHTML = `速度: <strong>${bps.toLocaleString()} bps</strong> (${(bps / 1000).toFixed(1)} kbps)<br>` +
                        `容量: <strong>${Math.round(bytes).toLocaleString()} Byte</strong> = <strong>${kb.toFixed(2)} KB</strong> = <strong>${mb.toFixed(3)} MB</strong>`;
                }
            };
            [hzEl, bitEl, chEl, secEl].forEach(el => { if (el) el.addEventListener('input', update); });
            update();
        } else if (item.id === 'img') {
            const wEl = document.getElementById('nj-img-w');
            const hEl = document.getElementById('nj-img-h');
            const bEl = document.getElementById('nj-img-bit');
            const out = document.getElementById('nj-img-out');
            const update = () => {
                const w = Math.max(0, parseFloat(wEl?.value || '0') || 0);
                const h = Math.max(0, parseFloat(hEl?.value || '0') || 0);
                const bit = Math.max(0, parseFloat(bEl?.value || '0') || 0);
                const px = w * h;
                const bytes = (px * bit) / 8;
                const kb = bytes / 1000;
                const mb = bytes / 1000000;
                if (out) {
                    out.innerHTML = `画素数: <strong>${Math.round(px).toLocaleString()} px</strong><br>` +
                        `容量: <strong>${Math.round(bytes).toLocaleString()} Byte</strong> = <strong>${kb.toFixed(2)} KB</strong> = <strong>${mb.toFixed(3)} MB</strong>`;
                }
            };
            [wEl, hEl, bEl].forEach(el => { if (el) el.addEventListener('input', update); });
            update();
        } else if (item.id === 'logic') {
            const btnA = document.getElementById('nj-log-a');
            const btnB = document.getElementById('nj-log-b');
            const out = document.getElementById('nj-log-out');
            const update = () => {
                if (btnA) { btnA.textContent = `A = ${logicA}`; btnA.classList.toggle('on', logicA === 1); }
                if (btnB) { btnB.textContent = `B = ${logicB}`; btnB.classList.toggle('on', logicB === 1); }
                const gates = [
                    ['AND', logicA & logicB],
                    ['OR', logicA | logicB],
                    ['XOR', logicA ^ logicB],
                    ['NOT A', logicA ? 0 : 1],
                    ['NOT B', logicB ? 0 : 1],
                ];
                if (out) {
                    out.innerHTML = gates.map(([name, val]) =>
                        `<span class="nj-gate-pill ${val ? 'hi' : ''}">${name}: ${val}</span>`
                    ).join('');
                }
            };
            if (btnA) btnA.addEventListener('click', () => { logicA = logicA ? 0 : 1; update(); });
            if (btnB) btnB.addEventListener('click', () => { logicB = logicB ? 0 : 1; update(); });
            update();
        } else if (item.id === 'stat') {
            const q1El = document.getElementById('nj-st-q1');
            const q3El = document.getElementById('nj-st-q3');
            const out = document.getElementById('nj-st-out');
            const update = () => {
                const q1 = parseFloat(q1El?.value || '0') || 0;
                const q3 = parseFloat(q3El?.value || '0') || 0;
                if (out) {
                    if (q3 < q1) {
                        out.innerHTML = '<span class="nj-warn">⚠ Q3 は Q1 以上にしてください</span>';
                    } else {
                        const iqr = q3 - q1;
                        const lo = q1 - 1.5 * iqr;
                        const hi = q3 + 1.5 * iqr;
                        const fmt = (n) => Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
                        out.innerHTML = `IQR = <strong>${fmt(iqr)}</strong><br>` +
                            `外れ値下限: <strong>${fmt(lo)}</strong> ／ 上限: <strong>${fmt(hi)}</strong>`;
                    }
                }
            };
            [q1El, q3El].forEach(el => { if (el) el.addEventListener('input', update); });
            update();
        }
    }

    function open() {
        if (!drawer) mount();
        if (drawer) drawer.classList.add('open');
    }

    function close() {
        if (drawer) drawer.classList.remove('open');
    }

    function toggle() {
        if (!drawer) mount();
        if (drawer) drawer.classList.toggle('open');
    }

    window.LegoNinjutsu = { open, close, toggle };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount);
    } else {
        mount();
    }
})();
