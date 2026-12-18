/**
 * LEGO Floating Calculator v1.0 (lego-calc.js)
 * 高校「情報I」計算系アプリ共通・1ファイル完結フローティング情報Iサイバー電卓
 * - 外部依存なし・CSS自動注入・相対パス1ファイル同梱でGitHub Pages完全対応
 * - 共通テスト演習モーダル（z-index: 900）の前面（z-index: 985）で常時呼び出し可能
 * - ドラッグ移動・半透明透かし切替・情報Iショートカット(÷8 / ×8 / ×100 / 2^n / %余)
 * - eval不使用の安全な再帰下降数式パーサ ＋ PCキーボード直接入力対応
 */
(function () {
    if (window.LegoCalc) return;

    const STYLE_ID = 'lego-calc-style';
    const CSS_TEXT = `
#lego-calc-fab, #lego-calc-panel, #lego-calc-panel * {
    font-variant-ligatures: none !important;
    font-feature-settings: "liga" 0, "calt" 0 !important;
    box-sizing: border-box;
}
#lego-calc-fab {
    position: fixed;
    right: 16px;
    bottom: 16px;
    z-index: 100080;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 10px 14px;
    border-radius: 999px;
    border: 2px solid #FACC15;
    background: rgba(14, 19, 36, 0.96);
    color: #FEF08A;
    font-family: "M PLUS Rounded 1c", system-ui, sans-serif;
    font-size: 0.84rem;
    font-weight: 900;
    cursor: pointer;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55), 0 0 14px rgba(250, 204, 21, 0.25);
    transition: background 0.15s, border-color 0.15s;
}
#lego-calc-fab:hover {
    background: #1C2748;
    border-color: #00F0FF;
    color: #FFFFFF;
}
#lego-calc-fab.is-open {
    border-color: #00F0FF;
    background: rgba(0, 240, 255, 0.2);
    color: #FFFFFF;
}
#lego-calc-panel {
    position: fixed;
    right: 16px;
    bottom: 66px;
    z-index: 100085;
    width: 304px;
    max-width: calc(100vw - 20px);
    background: rgba(11, 16, 32, 0.97);
    border: 2px solid #FACC15;
    border-radius: 16px;
    padding: 10px;
    color: #F8FAFC;
    font-family: "M PLUS Rounded 1c", system-ui, sans-serif;
    box-shadow: 0 14px 38px rgba(0, 0, 0, 0.68), 0 0 22px rgba(250, 204, 21, 0.16);
    display: none;
    user-select: none;
}
#lego-calc-panel.active {
    display: block;
}
#lego-calc-panel.ghost {
    background: rgba(11, 16, 32, 0.72);
    backdrop-filter: blur(4px);
}
.lcalc-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    margin-bottom: 7px;
    padding: 2px 2px 5px;
    border-bottom: 1px solid rgba(250, 204, 21, 0.28);
    cursor: grab;
    touch-action: none;
}
.lcalc-head:active { cursor: grabbing; }
.lcalc-title {
    font-size: 0.8rem;
    font-weight: 900;
    color: #FACC15;
    white-space: nowrap;
}
.lcalc-head-btns {
    display: flex;
    gap: 4px;
}
.lcalc-hbtn {
    background: #1E293B;
    color: #CBD5E1;
    border: 1px solid #475569;
    border-radius: 6px;
    padding: 2px 7px;
    font-size: 0.72rem;
    font-weight: 800;
    cursor: pointer;
    font-family: inherit;
}
.lcalc-hbtn:hover { border-color: #00F0FF; color: #FFFFFF; }
.lcalc-screen {
    background: #050914;
    border: 1.5px solid rgba(0, 240, 255, 0.52);
    border-radius: 10px;
    padding: 7px 10px;
    margin-bottom: 7px;
    text-align: right;
    min-height: 58px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    overflow: hidden;
}
.lcalc-expr {
    font-family: "JetBrains Mono", Consolas, Monaco, monospace;
    font-size: 0.78rem;
    color: #94A3B8;
    min-height: 1.1em;
    white-space: nowrap;
    overflow-x: auto;
}
.lcalc-res {
    font-family: "JetBrains Mono", Consolas, Monaco, monospace;
    font-size: 1.42rem;
    font-weight: 900;
    color: #00F0FF;
    white-space: nowrap;
    overflow-x: auto;
}
.lcalc-shortcuts {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 5px;
    margin-bottom: 5px;
}
.lcalc-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 5px;
}
.lcalc-key {
    height: 40px;
    border-radius: 8px;
    border: 1.5px solid #334155;
    background: #151F3B;
    color: #F8FAFC;
    font-family: "JetBrains Mono", "M PLUS Rounded 1c", monospace;
    font-size: 0.92rem;
    font-weight: 900;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    line-height: 1.05;
    padding: 0;
}
.lcalc-key:hover {
    background: #213059;
    border-color: #00F0FF;
}
.lcalc-key.info {
    height: 36px;
    font-size: 0.76rem;
    border-color: rgba(250, 204, 21, 0.65);
    background: rgba(250, 204, 21, 0.14);
    color: #FEF08A;
}
.lcalc-key.info small {
    font-size: 0.54rem;
    color: #FDE047;
    font-weight: 700;
}
.lcalc-key.op {
    border-color: rgba(0, 240, 255, 0.55);
    background: rgba(0, 240, 255, 0.13);
    color: #00F0FF;
}
.lcalc-key.fn {
    background: #1B243E;
    color: #CBD5E1;
    font-size: 0.82rem;
}
.lcalc-key.eq {
    border-color: #FF2E93;
    background: linear-gradient(135deg, #FF2E93, #9333EA);
    color: #FFFFFF;
    font-size: 1.06rem;
}
.lcalc-hist-wrap {
    margin-top: 7px;
    padding-top: 6px;
    border-top: 1px dashed #334155;
}
.lcalc-hist-head {
    font-size: 0.68rem;
    font-weight: 800;
    color: #94A3B8;
    margin-bottom: 3px;
}
.lcalc-hist {
    display: flex;
    flex-direction: column;
    gap: 3px;
}
.lcalc-hist-empty {
    font-size: 0.7rem;
    color: #64748B;
}
.lcalc-hist-item {
    width: 100%;
    text-align: right;
    padding: 3px 7px;
    border-radius: 6px;
    border: 1px solid #28365A;
    background: #090E1D;
    color: #E2E8F0;
    font-family: "JetBrains Mono", Consolas, monospace;
    font-size: 0.72rem;
    cursor: pointer;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.lcalc-hist-item:hover {
    border-color: #00F0FF;
    color: #00F0FF;
}
@media (max-width: 500px) {
    #lego-calc-fab { right: 10px; bottom: 10px; padding: 8px 12px; font-size: 0.78rem; }
    #lego-calc-panel { right: 10px; bottom: 56px; width: calc(100vw - 20px); max-width: 320px; }
}
`;

    let expr = '';
    let justEvaluated = false;
    let history = [];
    let isOpen = false;
    let mounted = false;

    function formatDisp(str) {
        return str.replace(/\*/g, '×').replace(/\//g, '÷') || '0';
    }

    function formatNum(n) {
        if (!Number.isFinite(n)) return 'エラー';
        return String(Number(n.toPrecision(12)));
    }

    // eval不使用の安全な再帰下降数式パーサ
    function safeEval(rawExpr) {
        const tokens = [];
        let i = 0;
        const s = String(rawExpr).replace(/\s+/g, '');
        while (i < s.length) {
            const ch = s[i];
            if ((ch >= '0' && ch <= '9') || ch === '.') {
                let num = '';
                let dots = 0;
                while (i < s.length && ((s[i] >= '0' && s[i] <= '9') || s[i] === '.')) {
                    if (s[i] === '.') dots++;
                    if (dots > 1) return NaN;
                    num += s[i++];
                }
                tokens.push({ t: 'n', v: parseFloat(num) });
            } else if ('+-*/%^()'.includes(ch)) {
                tokens.push({ t: 'o', v: ch });
                i++;
            } else {
                return NaN;
            }
        }
        if (!tokens.length) return 0;

        let pos = 0;
        const peek = () => tokens[pos];
        const eat = () => tokens[pos++];

        function parseAdd() {
            let left = parseMul();
            while (peek() && peek().t === 'o' && (peek().v === '+' || peek().v === '-')) {
                const op = eat().v;
                const right = parseMul();
                left = op === '+' ? left + right : left - right;
            }
            return left;
        }
        function parseMul() {
            let left = parsePow();
            while (peek() && peek().t === 'o' && (peek().v === '*' || peek().v === '/' || peek().v === '%')) {
                const op = eat().v;
                const right = parsePow();
                if (op === '*') left *= right;
                else if (op === '/') { if (right === 0) return NaN; left /= right; }
                else { if (right === 0) return NaN; left %= right; }
            }
            return left;
        }
        function parsePow() {
            let base = parseUnary();
            if (peek() && peek().t === 'o' && peek().v === '^') {
                eat();
                const exp = parsePow();
                base = Math.pow(base, exp);
            }
            return base;
        }
        function parseUnary() {
            if (peek() && peek().t === 'o' && peek().v === '-') { eat(); return -parseUnary(); }
            if (peek() && peek().t === 'o' && peek().v === '+') { eat(); return parseUnary(); }
            return parsePrimary();
        }
        function parsePrimary() {
            const tk = peek();
            if (!tk) return NaN;
            if (tk.t === 'n') { eat(); return tk.v; }
            if (tk.t === 'o' && tk.v === '(') {
                eat();
                const v = parseAdd();
                if (!peek() || peek().v !== ')') return NaN;
                eat();
                return v;
            }
            return NaN;
        }
        const out = parseAdd();
        if (pos !== tokens.length) return NaN;
        return out;
    }

    function updateScreen(fixedRes = null) {
        const exprEl = document.getElementById('lcalc-expr');
        const resEl = document.getElementById('lcalc-res');
        if (exprEl) exprEl.textContent = formatDisp(expr);
        if (resEl) {
            if (fixedRes !== null) {
                resEl.textContent = fixedRes;
            } else if (!expr) {
                resEl.textContent = '0';
            } else {
                const v = safeEval(expr);
                resEl.textContent = Number.isFinite(v) ? `= ${formatNum(v)}` : '...';
            }
        }
    }

    function renderHistory() {
        const wrap = document.getElementById('lcalc-hist');
        if (!wrap) return;
        if (!history.length) {
            wrap.innerHTML = '<span class="lcalc-hist-empty">履歴なし（計算するとここに残ります）</span>';
            return;
        }
        wrap.innerHTML = '';
        history.forEach(item => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'lcalc-hist-item';
            b.textContent = `${item.expr} = ${item.res}`;
            b.addEventListener('click', () => {
                expr = item.res;
                justEvaluated = false;
                updateScreen(item.res);
            });
            wrap.appendChild(b);
        });
    }

    function inputToken(tok) {
        const isOp = ['+', '-', '*', '/', '%', '^'].includes(tok[0]);
        if (justEvaluated) {
            if (!isOp) expr = '';
            justEvaluated = false;
        }
        expr += tok;
        updateScreen();
    }

    function shortcut(suffix) {
        if (!expr) return;
        justEvaluated = false;
        expr = `(${expr})${suffix}`;
        evaluate();
    }

    function clearAll() {
        expr = '';
        justEvaluated = false;
        updateScreen('0');
    }

    function backspace() {
        justEvaluated = false;
        expr = expr.slice(0, -1);
        updateScreen();
    }

    function evaluate() {
        if (!expr) return;
        const raw = expr;
        const v = safeEval(raw);
        const f = formatNum(v);
        if (f === 'エラー') {
            updateScreen('エラー');
            justEvaluated = true;
            return;
        }
        history.unshift({ expr: formatDisp(raw), res: f });
        if (history.length > 3) history.pop();
        renderHistory();

        expr = f;
        justEvaluated = true;
        const exprEl = document.getElementById('lcalc-expr');
        const resEl = document.getElementById('lcalc-res');
        if (exprEl) exprEl.textContent = `${formatDisp(raw)} =`;
        if (resEl) resEl.textContent = f;
    }

    function setOpen(next) {
        mount();
        isOpen = Boolean(next);
        const panel = document.getElementById('lego-calc-panel');
        const fab = document.getElementById('lego-calc-fab');
        if (panel) panel.classList.toggle('active', isOpen);
        if (fab) {
            fab.classList.toggle('is-open', isOpen);
            fab.textContent = isOpen ? '🧮 電卓を閉じる' : '🧮 電卓';
        }
    }

    function toggle() {
        setOpen(!isOpen);
    }

    function enableDrag(panel, handle) {
        let dragging = false;
        let startX = 0, startY = 0, origLeft = 0, origTop = 0;

        handle.addEventListener('pointerdown', (e) => {
            if (e.target.closest('button')) return;
            dragging = true;
            handle.setPointerCapture(e.pointerId);
            const rect = panel.getBoundingClientRect();
            origLeft = rect.left;
            origTop = rect.top;
            startX = e.clientX;
            startY = e.clientY;
            panel.style.left = `${origLeft}px`;
            panel.style.top = `${origTop}px`;
            panel.style.right = 'auto';
            panel.style.bottom = 'auto';
        });

        handle.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            const maxL = Math.max(8, window.innerWidth - panel.offsetWidth - 8);
            const maxT = Math.max(8, window.innerHeight - panel.offsetHeight - 8);
            const nl = Math.min(maxL, Math.max(8, origLeft + dx));
            const nt = Math.min(maxT, Math.max(8, origTop + dy));
            panel.style.left = `${nl}px`;
            panel.style.top = `${nt}px`;
        });

        const endDrag = () => { dragging = false; };
        handle.addEventListener('pointerup', endDrag);
        handle.addEventListener('pointercancel', endDrag);
    }

    function mount() {
        if (mounted || !document.body) return;
        mounted = true;

        if (!document.getElementById(STYLE_ID)) {
            const st = document.createElement('style');
            st.id = STYLE_ID;
            st.textContent = CSS_TEXT;
            document.head.appendChild(st);
        }

        const fab = document.createElement('button');
        fab.type = 'button';
        fab.id = 'lego-calc-fab';
        fab.textContent = '🧮 電卓';
        fab.title = '情報I サイバー電卓を開く（ドラッグ移動可）';
        fab.addEventListener('click', toggle);
        document.body.appendChild(fab);

        const panel = document.createElement('aside');
        panel.id = 'lego-calc-panel';
        panel.setAttribute('aria-label', '情報I サイバー電卓');
        panel.innerHTML = `
            <div class="lcalc-head" id="lcalc-drag-handle" title="ドラッグして好きな場所へ移動できます">
                <span class="lcalc-title">🧮 情報I 電卓（移動可）</span>
                <div class="lcalc-head-btns">
                    <button type="button" class="lcalc-hbtn" id="lcalc-ghost-btn" title="半透明透かし切替">🪟透け</button>
                    <button type="button" class="lcalc-hbtn" id="lcalc-close-btn" title="閉じる">✖</button>
                </div>
            </div>
            <div class="lcalc-screen">
                <div id="lcalc-expr" class="lcalc-expr">0</div>
                <div id="lcalc-res" class="lcalc-res">0</div>
            </div>
            <div class="lcalc-shortcuts">
                <button type="button" class="lcalc-key info" data-sc="/8">÷8<small>bit→B</small></button>
                <button type="button" class="lcalc-key info" data-sc="*8">×8<small>B→bit</small></button>
                <button type="button" class="lcalc-key info" data-sc="*100">×100<small>%</small></button>
                <button type="button" class="lcalc-key info" data-in="2^">2ⁿ<small>べき乗</small></button>
            </div>
            <div class="lcalc-grid">
                <button type="button" class="lcalc-key fn" data-act="C">C</button>
                <button type="button" class="lcalc-key fn" data-act="BS">⌫</button>
                <button type="button" class="lcalc-key op" data-in="%">%余</button>
                <button type="button" class="lcalc-key op" data-in="/">÷</button>

                <button type="button" class="lcalc-key" data-in="7">7</button>
                <button type="button" class="lcalc-key" data-in="8">8</button>
                <button type="button" class="lcalc-key" data-in="9">9</button>
                <button type="button" class="lcalc-key op" data-in="*">×</button>

                <button type="button" class="lcalc-key" data-in="4">4</button>
                <button type="button" class="lcalc-key" data-in="5">5</button>
                <button type="button" class="lcalc-key" data-in="6">6</button>
                <button type="button" class="lcalc-key op" data-in="-">−</button>

                <button type="button" class="lcalc-key" data-in="1">1</button>
                <button type="button" class="lcalc-key" data-in="2">2</button>
                <button type="button" class="lcalc-key" data-in="3">3</button>
                <button type="button" class="lcalc-key op" data-in="+">＋</button>

                <button type="button" class="lcalc-key fn" data-in="(">(</button>
                <button type="button" class="lcalc-key" data-in="0">0</button>
                <button type="button" class="lcalc-key" data-in=".">.</button>
                <button type="button" class="lcalc-key eq" data-act="EQ">＝</button>

                <button type="button" class="lcalc-key fn" data-in=")">)</button>
                <button type="button" class="lcalc-key fn" data-in="00">00</button>
                <button type="button" class="lcalc-key fn" data-in="000">000</button>
                <button type="button" class="lcalc-key fn" data-in="^">^</button>
            </div>
            <div class="lcalc-hist-wrap">
                <div class="lcalc-hist-head">📜 履歴（タップで再利用）</div>
                <div id="lcalc-hist" class="lcalc-hist">
                    <span class="lcalc-hist-empty">履歴なし（計算するとここに残ります）</span>
                </div>
            </div>
        `;
        document.body.appendChild(panel);

        panel.addEventListener('click', (e) => {
            const btn = e.target.closest('button');
            if (!btn) return;
            if (btn.id === 'lcalc-close-btn') { setOpen(false); return; }
            if (btn.id === 'lcalc-ghost-btn') { panel.classList.toggle('ghost'); return; }
            if (btn.dataset.sc) { shortcut(btn.dataset.sc); return; }
            if (btn.dataset.in) { inputToken(btn.dataset.in); return; }
            if (btn.dataset.act === 'C') { clearAll(); return; }
            if (btn.dataset.act === 'BS') { backspace(); return; }
            if (btn.dataset.act === 'EQ') { evaluate(); return; }
        });

        const handle = document.getElementById('lcalc-drag-handle');
        if (handle) enableDrag(panel, handle);

        // 電卓展開中のPCキーボード直接入力（入力欄フォーカス時は邪魔しない）
        document.addEventListener('keydown', (e) => {
            if (!isOpen) return;
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) return;
            const k = e.key;
            if ((k >= '0' && k <= '9') || ['.', '+', '-', '*', '/', '%', '^', '(', ')'].includes(k)) {
                e.preventDefault();
                inputToken(k);
            } else if (k === 'Enter' || k === '=') {
                e.preventDefault();
                evaluate();
            } else if (k === 'Backspace') {
                e.preventDefault();
                backspace();
            } else if (k === 'Escape' || k === 'Delete') {
                e.preventDefault();
                clearAll();
            }
        });
    }

    window.LegoCalc = {
        toggle,
        open: () => setOpen(true),
        close: () => setOpen(false),
        eval: safeEval
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount);
    } else {
        mount();
    }
})();
