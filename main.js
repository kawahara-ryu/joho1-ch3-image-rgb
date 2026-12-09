/**
 * 画像のデジタル化とRGB脱力フォトスタジオ (main.js)
 * 高校「情報I」第3章 体験シミュレーター ＋ 見開き共通テスト演習 ＋ LegoSuite全マシマシ完全体
 */

// ==================== 1. 独立音声エンジン（BGM初期OFF / SE初期ON / preload="none"） ====================
class StudioSound {
    constructor() {
        this.ctx = null;
        this.bgmEnabled = false;
        this.seEnabled = true;
        this.currentScene = 'title';
        this.bgmTitle = this._makeAudio('./bgm_title.mp3', 0.28);
        this.bgmMain = this._makeAudio('./bgm_main.mp3', 0.24);
    }

    _makeAudio(src, vol) {
        try {
            const a = new Audio();
            a.preload = 'none';
            a.loop = true;
            a.volume = vol;
            a.src = src;
            return a;
        } catch (_) {
            return null;
        }
    }

    initCtx() {
        if (!this.ctx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) this.ctx = new Ctx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    setScene(scene) {
        this.currentScene = scene;
        if (!this.bgmEnabled) return;
        const target = scene === 'main' ? this.bgmMain : this.bgmTitle;
        const other = scene === 'main' ? this.bgmTitle : this.bgmMain;
        if (other && !other.paused) other.pause();
        if (target && target.paused) target.play().catch(() => {});
    }

    toggleBgm(btn) {
        this.bgmEnabled = !this.bgmEnabled;
        if (btn) {
            btn.textContent = this.bgmEnabled ? '🎵 BGM:ON' : '🎵 BGM:OFF';
            btn.classList.toggle('is-on', this.bgmEnabled);
        }
        if (this.bgmEnabled) {
            this.initCtx();
            this.setScene(this.currentScene);
        } else {
            if (this.bgmTitle && !this.bgmTitle.paused) this.bgmTitle.pause();
            if (this.bgmMain && !this.bgmMain.paused) this.bgmMain.pause();
        }
    }

    toggleSe(btn) {
        this.seEnabled = !this.seEnabled;
        if (btn) {
            btn.textContent = this.seEnabled ? '🔊 SE:ON' : '🔇 SE:OFF';
            btn.classList.toggle('is-on', this.seEnabled);
        }
        if (this.seEnabled) this.playClick();
    }

    playTone(freq, duration = 0.12, type = 'sine', gainVal = 0.18) {
        if (!this.seEnabled) return;
        this.initCtx();
        if (!this.ctx) return;
        try {
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            g.gain.setValueAtTime(gainVal, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + duration);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + duration);
        } catch (_) {}
    }

    playClick() { this.playTone(640, 0.055, 'triangle', 0.16); }

    playShutter() {
        if (!this.seEnabled) return;
        this.playTone(1150, 0.04, 'square', 0.15);
        setTimeout(() => this.playTone(420, 0.06, 'sawtooth', 0.14), 38);
    }

    playSuccess() {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            setTimeout(() => this.playTone(f, 0.12, 'triangle', 0.2), i * 55);
        });
    }

    playHarisen() {
        this.playTone(170, 0.09, 'sawtooth', 0.22);
        setTimeout(() => this.playTone(540, 0.11, 'square', 0.15), 45);
    }

    playFanfare() {
        const notes = [
            { f: 523.25, t: 0, d: 0.13 },
            { f: 659.25, t: 110, d: 0.13 },
            { f: 783.99, t: 220, d: 0.14 },
            { f: 1046.5, t: 350, d: 0.42 }
        ];
        notes.forEach(n => setTimeout(() => this.playTone(n.f, n.d, 'triangle', 0.24), n.t));
    }
}

const sound = new StudioSound();

// ==================== 2. アプリ状態管理 ====================
const state = {
    score: 0,
    combo: 0,
    maxCombo: 0,
    stage: 1,
    cleared: { 1: false, 2: false, 3: false, 4: false },
    // STAGE 1: 標本化・量子化
    s1: { res: 32, bit: 24, grid: true, touched16: false, quizAnswered: false, lastGridData: null },
    // STAGE 2: RGB調合
    s2: {
        r: 255, g: 0, b: 0, cmyMode: false, step: 0,
        targets: [
            { name: 'シアン（水色：G＋B）', r: 0, g: 255, b: 255, hex: '#00FFFF', tip: '緑(G)と青(B)を全開255、赤(R)を0にするバナ！' },
            { name: 'イエロー（黄色：R＋G）', r: 255, g: 255, b: 0, hex: '#FFFF00', tip: '光の加法混色は赤(R)＋緑(G)で黄色になるバナ！' },
            { name: 'ホワイト（真っ白：全開）', r: 255, g: 255, b: 255, hex: '#FFFFFF', tip: '光の三原色R・G・Bすべて255(FF)で白になるバナ！' }
        ]
    },
    // STAGE 3: ラスタ vs ベクタ
    s3: { zoom: 1, unlockedQuiz: false, quizAnswered: false },
    // STAGE 4: 動画サイズ削減（2026追試型）
    s4: { op: 'orig', tested: { a: false, b: false, c: false }, quizAnswered: false }
};

let calloutTimer = null;

function triggerFlash() {
    const f = document.getElementById('shutter-flash');
    if (!f) return;
    f.classList.add('fire');
    requestAnimationFrame(() => {
        setTimeout(() => f.classList.remove('fire'), 45);
    });
}

function showCallout(main, sub, isMiss = false) {
    const el = document.getElementById('judge-callout');
    const m = document.getElementById('judge-main');
    const s = document.getElementById('judge-sub');
    if (!el || !m || !s) return;
    m.textContent = main;
    s.textContent = sub;
    el.classList.toggle('miss', isMiss);
    el.classList.add('show');
    if (calloutTimer) clearTimeout(calloutTimer);
    calloutTimer = setTimeout(() => el.classList.remove('show'), 1800);
}

function addScore(pts, title, sub) {
    state.score += pts;
    state.combo++;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    updateHud();
    if (title) showCallout(title, sub || `+${pts} PT`, false);
    if (window.rgbSuite) window.rgbSuite.syncVisuals();
}

function registerMiss(title, sub) {
    state.combo = 0;
    updateHud();
    if (title) showCallout(title, sub || 'もう一度確認しよう！', true);
}

function setMascotMsg(msg) {
    const el = document.getElementById('lab-mascot-msg');
    if (el) el.textContent = msg;
}

function updateHud() {
    const scEl = document.getElementById('hud-score');
    if (scEl) scEl.textContent = state.score.toLocaleString();
    const doneCnt = Object.values(state.cleared).filter(Boolean).length;
    const prEl = document.getElementById('hud-progress');
    if (prEl) prEl.textContent = `${doneCnt} / 4`;

    for (let i = 1; i <= 4; i++) {
        const tab = document.getElementById(`tab-stage-${i}`);
        const mk = document.getElementById(`mark-s${i}`);
        if (tab) {
            tab.classList.toggle('active', state.stage === i);
            tab.classList.toggle('cleared', state.cleared[i]);
        }
        if (mk) mk.textContent = state.cleared[i] ? '済' : '未';
    }
    const nxt = document.getElementById('btn-next-stage');
    if (nxt) {
        if (state.stage < 4) {
            nxt.textContent = `STAGE ${state.stage + 1} へ進む ▶`;
        } else {
            nxt.textContent = doneCnt >= 4 ? '🏆 クリア＆認定免許証を受け取る！' : '🏆 クリア画面を見る（全4ステージ推奨）';
        }
    }
    const prev = document.getElementById('btn-prev-stage');
    if (prev) prev.disabled = state.stage <= 1;
}

function switchScreen(name) {
    ['title', 'lab', 'clear'].forEach(id => {
        const el = document.getElementById(`screen-${id}`);
        if (el) el.classList.toggle('active', id === name);
    });
    sound.setScene(name === 'lab' ? 'main' : 'title');
    if (name === 'lab') {
        renderCurrentStage();
    } else if (name === 'clear' && window.rgbSuite) {
        sound.playFanfare();
        window.rgbSuite.mountClearExtras({
            licenseSlotId: 'clear-license-slot',
            karteSlotId: 'clear-karte-slot',
            stampChipId: 'stamp-synced-chip',
            passcodeSlotId: 'clear-passcode-slot',
            maxCombo: state.maxCombo
        });
    }
}

// ==================== 3. プロシージャル高精細ソース画像（CORS完全安全） ====================
const sourceOffscreen = document.createElement('canvas');
sourceOffscreen.width = 256;
sourceOffscreen.height = 256;

function buildSourceArt() {
    const c = sourceOffscreen.getContext('2d');
    // 鮮やかなグラデーション空＋暗室RGBライト背景
    const bg = c.createLinearGradient(0, 0, 256, 256);
    bg.addColorStop(0, '#1D2B64');
    bg.addColorStop(0.5, '#3A1C71');
    bg.addColorStop(1, '#D76D77');
    c.fillStyle = bg;
    c.fillRect(0, 0, 256, 256);

    // 3色ネオン円
    c.save();
    c.globalCompositeOperation = 'lighter';
    [
        { x: 96, y: 92, r: 62, col: 'rgba(255,40,90,0.62)' },
        { x: 160, y: 92, r: 62, col: 'rgba(30,235,140,0.62)' },
        { x: 128, y: 146, r: 62, col: 'rgba(55,130,255,0.62)' }
    ].forEach(o => {
        c.fillStyle = o.col;
        c.beginPath();
        c.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        c.fill();
    });
    c.restore();

    // ボクバナナ本体（太い黒主線＋鮮やかな黄色）
    c.save();
    c.translate(105, 138);
    c.fillStyle = '#FFE135';
    c.strokeStyle = '#111111';
    c.lineWidth = 8;
    c.beginPath();
    c.ellipse(0, 0, 44, 86, -0.14, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // ベレー帽
    c.fillStyle = '#E11D48';
    c.beginPath();
    c.ellipse(10, -76, 42, 18, 0.25, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // 虚無三白眼（白目＋極小黒目）
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(-16, -12, 15, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(16, -12, 15, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#111111';
    c.beginPath(); c.arc(-19, -12, 4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(13, -12, 4, 0, Math.PI * 2); c.fill();
    // 真一文字の口
    c.beginPath(); c.moveTo(-12, 18); c.lineTo(14, 18); c.stroke();
    // 汗マーク
    c.fillStyle = '#38BDF8';
    c.beginPath(); c.arc(36, -24, 9, 0, Math.PI * 2); c.fill();
    c.restore();

    // 右下に虚無たこ焼き
    c.save();
    c.translate(194, 186);
    c.fillStyle = '#F59E0B';
    c.strokeStyle = '#111111';
    c.lineWidth = 7;
    c.beginPath(); c.arc(0, 0, 38, 0, Math.PI * 2); c.fill(); c.stroke();
    // ソース
    c.fillStyle = '#6B2D16';
    c.beginPath(); c.arc(0, -10, 34, Math.PI, 0); c.fill();
    // 目
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(-12, 6, 9, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(12, 6, 9, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#111111';
    c.beginPath(); c.arc(-12, 6, 2.5, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(12, 6, 2.5, 0, Math.PI * 2); c.fill();
    c.restore();
}
buildSourceArt();

// STAGE 3 用ラスタキャッシュ（32×32ピクセルのピクトグラム）
const rasterCacheCanvas = document.createElement('canvas');
rasterCacheCanvas.width = 40;
rasterCacheCanvas.height = 40;

function drawBananaPictogram(ctx, size) {
    ctx.save();
    ctx.fillStyle = '#FFFBEB';
    ctx.fillRect(0, 0, size, size);
    // 鮮やかな黄色三角アイコン
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = Math.max(1.5, size * 0.06);
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.12);
    ctx.lineTo(size * 0.88, size * 0.84);
    ctx.lineTo(size * 0.12, size * 0.84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 中に赤い斜めマーク＆ドット目
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.54, size * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(size * 0.44, size * 0.52, size * 0.055, 0, Math.PI * 2);
    ctx.arc(size * 0.56, size * 0.52, size * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.arc(size * 0.44, size * 0.52, size * 0.022, 0, Math.PI * 2);
    ctx.arc(size * 0.56, size * 0.52, size * 0.022, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}
drawBananaPictogram(rasterCacheCanvas.getContext('2d'), 40);

// ==================== 4. Canvas レンダリングエンジン ====================
const canvas = document.getElementById('studio-canvas');
const ctx = canvas ? canvas.getContext('2d') : null;

function setMetrics(m1l, m1v, m2l, m2v, m3l, m3v) {
    const map = [
        ['m1-lbl', m1l], ['m1-val', m1v],
        ['m2-lbl', m2l], ['m2-val', m2v],
        ['m3-lbl', m3l], ['m3-val', m3v]
    ];
    map.forEach(([id, txt]) => {
        const el = document.getElementById(id);
        if (el) el.textContent = txt;
    });
}

function quantizeColor(r, g, b, bit) {
    if (bit === 24) return [r, g, b];
    const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    if (bit === 1) {
        const v = gray >= 128 ? 255 : 0;
        return [v, v, v];
    }
    const levels = Math.pow(2, bit);
    const step = 255 / (levels - 1);
    const q = Math.round(Math.round((gray / 255) * (levels - 1)) * step);
    return [q, q, q];
}

function renderStage1() {
    if (!ctx) return;
    const { res, bit, grid } = state.s1;
    const W = canvas.width;
    const H = canvas.height;
    ctx.fillStyle = '#070614';
    ctx.fillRect(0, 0, W, H);

    // ソース画像を res × res にダウンサンプリングして実ピクセル取得
    const tmp = document.createElement('canvas');
    tmp.width = res;
    tmp.height = res;
    const tctx = tmp.getContext('2d');
    tctx.drawImage(sourceOffscreen, 0, 0, res, res);
    const imgData = tctx.getImageData(0, 0, res, res).data;

    const drawSize = 266;
    const ox = Math.floor((W - drawSize) / 2);
    const oy = Math.floor((H - drawSize) / 2) + 4;
    const cell = drawSize / res;
    const gridStore = [];

    for (let y = 0; y < res; y++) {
        for (let x = 0; x < res; x++) {
            const idx = (y * res + x) * 4;
            const [qr, qg, qb] = quantizeColor(imgData[idx], imgData[idx + 1], imgData[idx + 2], bit);
            gridStore.push({ x, y, r: qr, g: qg, b: qb });
            ctx.fillStyle = `rgb(${qr},${qg},${qb})`;
            ctx.fillRect(ox + x * cell, oy + y * cell, Math.ceil(cell), Math.ceil(cell));
        }
    }
    state.s1.lastGridData = { ox, oy, drawSize, res, cell, cells: gridStore };

    if (grid && res <= 32) {
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= res; i++) {
            ctx.beginPath();
            ctx.moveTo(ox + i * cell, oy);
            ctx.lineTo(ox + i * cell, oy + drawSize);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(ox, oy + i * cell);
            ctx.lineTo(ox + drawSize, oy + i * cell);
            ctx.stroke();
        }
    }

    // 枠線と左右ステータス注釈
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox, oy, drawSize, drawSize);

    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillText(`横 ${res} px`, ox + drawSize / 2 - 30, oy - 5);
    ctx.fillText(`縦 ${res} px`, ox - 76, oy + drawSize / 2);

    const totalPx = res * res;
    const totalBits = totalPx * bit;
    const totalBytes = totalBits / 8;
    const bitDesc = bit === 24 ? '24bit フルカラー' : `${bit}bit (${Math.pow(2, bit)}階調)`;

    const mb = document.getElementById('mon-badge');
    const ms = document.getElementById('mon-status');
    if (mb) mb.textContent = 'STAGE 1 // 標本化(画素) × 量子化(階調)';
    if (ms) ms.textContent = `${res}×${res} px · ${bitDesc}`;

    const rv = document.getElementById('s1-res-val');
    const bv = document.getElementById('s1-bit-val');
    if (rv) rv.textContent = `${res}×${res} (${totalPx.toLocaleString()}画素)`;
    if (bv) bv.textContent = bitDesc;

    setMetrics(
        '総画素数 (横×縦)', `${totalPx.toLocaleString()} px`,
        '1画素の量子化bit', bit === 24 ? '24 bit (3 B)' : `${bit} bit`,
        '非圧縮データ量', totalBytes >= 1000 ? `${(totalBytes / 1000).toFixed(2)} kB` : `${totalBytes} B`
    );
}

function renderStage2() {
    if (!ctx) return;
    const { r, g, b, cmyMode } = state.s2;
    const W = canvas.width;
    const H = canvas.height;

    ctx.fillStyle = cmyMode ? '#F8FAFC' : '#050510';
    ctx.fillRect(0, 0, W, H);

    // 3つのスポットライト（加法混色 vs 減法混色）
    const cx = W * 0.5;
    const cy = H * 0.53;
    const rad = 82;
    const dist = 42;
    ctx.save();
    ctx.globalCompositeOperation = cmyMode ? 'multiply' : 'lighter';

    if (!cmyMode) {
        // RGB 光の三原色
        ctx.fillStyle = `rgb(${r}, 0, 0)`;
        ctx.beginPath(); ctx.arc(cx - dist, cy + 22, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgb(0, ${g}, 0)`;
        ctx.beginPath(); ctx.arc(cx, cy - 36, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgb(0, 0, ${b})`;
        ctx.beginPath(); ctx.arc(cx + dist, cy + 22, rad, 0, Math.PI * 2); ctx.fill();
    } else {
        // CMY 色の三原色（減法混色デモ）
        ctx.fillStyle = `rgb(${255 - r}, 255, 255)`;
        ctx.beginPath(); ctx.arc(cx - dist, cy + 22, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgb(255, ${255 - g}, 255)`;
        ctx.beginPath(); ctx.arc(cx, cy - 36, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgb(255, 255, ${255 - b})`;
        ctx.beginPath(); ctx.arc(cx + dist, cy + 22, rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // ラベル表示
    ctx.font = 'bold 13px "M PLUS Rounded 1c", sans-serif';
    ctx.fillStyle = cmyMode ? '#0F172A' : '#FFFFFF';
    if (!cmyMode) {
        ctx.fillText(`R = ${r}`, cx - 114, cy + 50);
        ctx.fillText(`G = ${g}`, cx - 22, cy - 82);
        ctx.fillText(`B = ${b}`, cx + 68, cy + 50);
    } else {
        ctx.fillText('C (シアン)', cx - 126, cy + 50);
        ctx.fillText('M (マゼンタ)', cx - 36, cy - 82);
        ctx.fillText('Y (イエロー)', cx + 56, cy + 50);
    }

    const hex = '#' + [r, g, b].map(v => v.toString(16).toUpperCase().padStart(2, '0')).join('');
    const binR = r.toString(2).padStart(8, '0');
    const binG = g.toString(2).padStart(8, '0');
    const binB = b.toString(2).padStart(8, '0');

    // 左上に合成結果のカラープレビューバッチ
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.strokeStyle = cmyMode ? '#111827' : '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.fillRect(16, 16, 86, 44);
    ctx.strokeRect(16, 16, 86, 44);

    ctx.fillStyle = cmyMode ? '#0F172A' : '#FACC15';
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillText(cmyMode ? '減法混色(インク)' : '加法混色(光RGB)', 16, 76);

    const mb = document.getElementById('mon-badge');
    const ms = document.getElementById('mon-status');
    if (mb) mb.textContent = cmyMode ? 'STAGE 2 // 比較：色の三原色(CMY 減法混色)' : 'STAGE 2 // 光の三原色(RGB 加法混色)';
    if (ms) ms.textContent = `${hex} · RGB(${r},${g},${b})`;

    const probe = document.getElementById('pixel-probe');
    if (probe) {
        probe.textContent = cmyMode
            ? '🖨️ 減法混色(CMY)：混ぜるほど光を吸収して黒に近づく！（プリンタのインク）'
            : `💡 加法混色(RGB)：混ぜるほど明るくなり、全部255(FF)で真っ白になる！ 現在 ${hex}`;
    }

    setMetrics(
        '16進カラーコード', hex,
        '各色8bit × 3色', '24 bit (3 Byte)',
        'フルカラー表現数', '1,677万7,216色'
    );

    const curSw = document.getElementById('s2-cur-swatch');
    const curHex = document.getElementById('s2-cur-hex');
    const binEl = document.getElementById('s2-bin-read');
    if (curSw) curSw.style.background = hex;
    if (curHex) curHex.textContent = hex;
    if (binEl) binEl.textContent = `R:${binR} | G:${binG} | B:${binB}（24bit = 3B）`;

    const rr = document.getElementById('read-r');
    const rg = document.getElementById('read-g');
    const rb = document.getElementById('read-b');
    if (rr) rr.textContent = `${r} (${r.toString(16).toUpperCase().padStart(2, '0')})`;
    if (rg) rg.textContent = `${g} (${g.toString(16).toUpperCase().padStart(2, '0')})`;
    if (rb) rb.textContent = `${b} (${b.toString(16).toUpperCase().padStart(2, '0')})`;
}

function renderStage3() {
    if (!ctx) return;
    const z = state.s3.zoom;
    const W = canvas.width;
    const H = canvas.height;
    const half = W / 2;

    ctx.fillStyle = '#0B0A1A';
    ctx.fillRect(0, 0, W, H);

    // 左：ラスタ形式（40x40ビットマップを拡大 → ジャギーが炸裂！）
    ctx.save();
    ctx.beginPath();
    ctx.rect(8, 36, half - 14, H - 46);
    ctx.clip();
    ctx.imageSmoothingEnabled = false;
    const rSize = 180 * z;
    const rx = (half / 2) - rSize * 0.5;
    const ry = 36 + (H - 46) / 2 - rSize * 0.34;
    ctx.drawImage(rasterCacheCanvas, rx, ry, rSize, rSize);
    ctx.restore();

    // 右：ベクタ形式（数式・座標で毎回描き直す → 16倍でも超滑らか！）
    ctx.save();
    ctx.beginPath();
    ctx.rect(half + 6, 36, half - 14, H - 46);
    ctx.clip();
    const vx = half + (half / 2) - rSize * 0.5;
    const vy = ry;
    ctx.translate(vx, vy);
    drawBananaPictogram(ctx, rSize);
    ctx.restore();

    // 仕切り枠＆見出し
    ctx.strokeStyle = '#FF3B6B';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 36, half - 14, H - 46);
    ctx.strokeStyle = '#22E58A';
    ctx.strokeRect(half + 6, 36, half - 14, H - 46);

    ctx.font = 'bold 13px "M PLUS Rounded 1c", sans-serif';
    ctx.fillStyle = '#FDA4AF';
    ctx.fillText(`🖼️ ラスタ形式 (${z}×拡大：${z >= 4 ? 'ジャギー発生!' : '等倍'})`, 14, 24);
    ctx.fillStyle = '#86EFAC';
    ctx.fillText(`📐 ベクタ形式 (${z}×拡大：ずっと滑らか!)`, half + 12, 24);

    const mb = document.getElementById('mon-badge');
    const ms = document.getElementById('mon-status');
    if (mb) mb.textContent = 'STAGE 3 // ラスタ形式 vs ベクタ形式 顕微鏡';
    if (ms) ms.textContent = `拡大倍率 ${z}.0×`;

    const zv = document.getElementById('s3-zoom-val');
    if (zv) zv.textContent = `${z}.0×`;

    const probe = document.getElementById('pixel-probe');
    if (probe) {
        probe.textContent = z >= 10
            ? '🔍 10倍以上ズーム成功！左のラスタは四角いギザギザ(ジャギー)だらけ、右のベクタは完璧に滑らか！'
            : '👆 ズームスライダーを「10× 以上」に動かして左と右の輪郭を比べよう！';
    }

    setMetrics(
        '拡大倍率', `${z}.0×`,
        'ラスタ形式の輪郭', z >= 4 ? 'ジャギー(ギザギザ)' : 'なめらか',
        'ベクタ形式の輪郭', '常に滑らか（数式描画）'
    );
}

const VIDEO_MODES = {
    orig: { label: '元動画 (基準)', w: 1000, h: 500, bit: 24, fps: 60, sec: 10, mb: 900, ratio: '1倍 (100%)', color: '#FF3B6B', formula: '1000×500 × 3B × 60fps × 10秒 = 900 MB' },
    a:    { label: 'あ：縦横の画素を 1/2', w: 500, h: 250, bit: 24, fps: 60, sec: 10, mb: 225, ratio: '1/4倍 (25%)', color: '#22E58A', formula: '(1/2)×(1/2) = 1/4倍 → 900 ÷ 4 = 225 MB!!' },
    b:    { label: 'い：fps を 60→30', w: 1000, h: 500, bit: 24, fps: 30, sec: 10, mb: 450, ratio: '1/2倍 (50%)', color: '#38BDF8', formula: '30÷60 = 1/2倍 → 900 ÷ 2 = 450 MB' },
    c:    { label: 'う：256階調グレー化', w: 1000, h: 500, bit: 8, fps: 60, sec: 10, mb: 300, ratio: '1/3倍 (33%)', color: '#FACC15', formula: '8bit÷24bit = 1/3倍 → 900 ÷ 3 = 300 MB' }
};

function renderStage4() {
    if (!ctx) return;
    const mode = VIDEO_MODES[state.s4.op] || VIDEO_MODES.orig;
    const W = canvas.width;
    const H = canvas.height;
    ctx.fillStyle = '#090818';
    ctx.fillRect(0, 0, W, H);

    // 上段：現在の選択パラメータと計算式
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 15px "M PLUS Rounded 1c", sans-serif';
    ctx.fillText(`🎬 選択中：${mode.label}`, 20, 32);

    ctx.fillStyle = '#00F0FF';
    ctx.font = 'bold 13px "JetBrains Mono", monospace';
    ctx.fillText(mode.formula, 20, 56);

    // 4本の比較バーグラフ（元動画 vs あ・い・う）
    const rows = [
        { k: 'orig', name: '元動画 (基準)', mb: 900, col: '#FF3B6B', show: true },
        { k: 'a', name: 'あ：縦横 1/2', mb: 225, col: '#22E58A', show: state.s4.tested.a },
        { k: 'b', name: 'い：30fps化', mb: 450, col: '#38BDF8', show: state.s4.tested.b },
        { k: 'c', name: 'う：256グレー', mb: 300, col: '#FACC15', show: state.s4.tested.c }
    ];

    const barX = 148;
    const maxBarW = 285;
    rows.forEach((row, idx) => {
        const y = 72 + idx * 50;
        const isSel = state.s4.op === row.k;
        ctx.fillStyle = isSel ? 'rgba(0, 240, 255, 0.14)' : 'rgba(255, 255, 255, 0.04)';
        ctx.fillRect(14, y - 5, W - 28, 40);
        if (isSel) {
            ctx.strokeStyle = '#00F0FF';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(14, y - 5, W - 28, 40);
        }

        ctx.fillStyle = '#F8FAFC';
        ctx.font = 'bold 13px "M PLUS Rounded 1c", sans-serif';
        ctx.fillText(row.name, 22, y + 19);

        // バー背景
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(barX, y + 6, maxBarW, 18);

        if (row.show) {
            const bw = Math.round((row.mb / 900) * maxBarW);
            ctx.fillStyle = row.col;
            ctx.fillRect(barX, y + 6, bw, 18);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 13px "JetBrains Mono", monospace';
            ctx.fillText(`${row.mb} MB`, barX + maxBarW + 10, y + 20);
        } else {
            ctx.fillStyle = '#94A3B8';
            ctx.font = '12px "M PLUS Rounded 1c", sans-serif';
            ctx.fillText('？ MB（未計測）', barX + 10, y + 19);
        }
    });

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '12px "M PLUS Rounded 1c", sans-serif';
    ctx.fillText('※ 1 kB = 1,000 B、1 MB = 1,000 kB、非圧縮で計算', 20, H - 14);

    const mb = document.getElementById('mon-badge');
    const ms = document.getElementById('mon-status');
    if (mb) mb.textContent = 'STAGE 4 // 動画データ量 削減シミュレーター';
    if (ms) ms.textContent = `${mode.mb} MB (${mode.ratio})`;

    const probe = document.getElementById('pixel-probe');
    if (probe) {
        probe.textContent = `📊 ${mode.label} → 画素 ${mode.w}×${mode.h} / ${mode.bit}bit / ${mode.fps}fps → ${mode.mb} MB（${mode.ratio}）`;
    }

    setMetrics(
        '解像度 × 色深度', `${mode.w}×${mode.h} · ${mode.bit}bit`,
        'フレームレート', `${mode.fps} fps × 10秒`,
        '動画データ量', `${mode.mb} MB (${mode.ratio})`
    );
}

function renderCurrentStage() {
    for (let i = 1; i <= 4; i++) {
        const p = document.getElementById(`panel-stage-${i}`);
        if (p) p.classList.toggle('active', state.stage === i);
    }
    updateHud();
    if (state.stage === 1) renderStage1();
    else if (state.stage === 2) { updateStage2TargetUI(); renderStage2(); }
    else if (state.stage === 3) renderStage3();
    else if (state.stage === 4) renderStage4();
}

// ==================== 5. 各ステージのインタラクション＆クイズ ====================
function mountInlineQuiz(qElId, optsElId, qText, opts, ansIdx, onOk, onNg) {
    const qEl = document.getElementById(qElId);
    const wrap = document.getElementById(optsElId);
    if (!qEl || !wrap) return;
    qEl.textContent = qText;
    wrap.innerHTML = '';
    opts.forEach((txt, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chk-opt-btn';
        b.textContent = `${idx + 1}. ${txt}`;
        b.onclick = () => {
            if (idx === ansIdx) {
                b.classList.add('ok');
                wrap.querySelectorAll('button').forEach(x => { x.disabled = true; });
                onOk();
            } else {
                b.classList.add('ng');
                onNg(txt);
            }
        };
        wrap.appendChild(b);
    });
}

// STAGE 1: ピクセル顕微鏡タップ
if (canvas) {
    canvas.addEventListener('click', (e) => {
        if (state.stage !== 1 || !state.s1.lastGridData) return;
        const rect = canvas.getBoundingClientRect();
        const sx = (e.clientX - rect.left) * (canvas.width / rect.width);
        const sy = (e.clientY - rect.top) * (canvas.height / rect.height);
        const { ox, oy, drawSize, res, cell, cells } = state.s1.lastGridData;
        if (sx < ox || sx >= ox + drawSize || sy < oy || sy >= oy + drawSize) return;
        const gx = Math.min(res - 1, Math.floor((sx - ox) / cell));
        const gy = Math.min(res - 1, Math.floor((sy - oy) / cell));
        const px = cells[gy * res + gx];
        if (!px) return;
        sound.playClick();
        const hex = '#' + [px.r, px.g, px.b].map(v => v.toString(16).toUpperCase().padStart(2, '0')).join('');
        const probe = document.getElementById('pixel-probe');
        if (probe) {
            probe.textContent = `🔬 画素(${gx},${gy})：RGB(${px.r},${px.g},${px.b}) ${hex} | R:${px.r.toString(2).padStart(8,'0')} G:${px.g.toString(2).padStart(8,'0')} B:${px.b.toString(2).padStart(8,'0')}`;
        }
    });
}

// STAGE 1: 解像度・ビット数ボタン
document.querySelectorAll('#s1-res-btns .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        sound.playClick();
        state.s1.res = Number(btn.dataset.res);
        document.querySelectorAll('#s1-res-btns .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
        renderStage1();
        if (state.s1.res === 16 && !state.s1.touched16) {
            state.s1.touched16 = true;
            setMascotMsg('おっ！32×32(1,024画素) → 16×16(256画素) になったバナ！計算してみてクイズに答えるバナ！');
            mountInlineQuiz(
                's1-quiz-q', 's1-quiz-opts',
                '🎯 確認ミッション：横と縦の画素数をそれぞれ半分(1/2)にすると、データ量は元の何倍になる？',
                ['1/2倍になる', '1/4倍になる', '1/8倍になる', '1/16倍になる'],
                1,
                () => {
                    state.s1.quizAnswered = true;
                    state.cleared[1] = true;
                    sound.playShutter();
                    sound.playSuccess();
                    triggerFlash();
                    addScore(350, 'MISSION 1 CLEAR!!', '縦横1/2 → 面積1/4倍を完全体感 +350');
                    setMascotMsg('大正解バナ！(1/2)×(1/2)＝1/4倍！共通テスト最頻出の罠を完全攻略したバナ！');
                },
                () => {
                    sound.playHarisen();
                    registerMiss('おっと！罠に引っかかった！', '32×32=1024画素と16×16=256画素を比べよう！');
                }
            );
        }
    });
});

document.querySelectorAll('#s1-bit-btns .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        sound.playClick();
        state.s1.bit = Number(btn.dataset.bit);
        document.querySelectorAll('#s1-bit-btns .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
        renderStage1();
        if (state.s1.bit === 4) {
            setMascotMsg('16階調は「4bit」、4階調は「2bit」！だから16階調のデータ量は4階調の「2倍」だバナ！');
        } else if (state.s1.bit === 8) {
            setMascotMsg('256階調グレースケールは「8bit（＝1バイト）」！フルカラー(24bit)のちょうど1/3だバナ！');
        }
    });
});

const gridBtn = document.getElementById('btn-s1-grid');
if (gridBtn) {
    gridBtn.addEventListener('click', () => {
        sound.playClick();
        state.s1.grid = !state.s1.grid;
        gridBtn.classList.toggle('active', state.s1.grid);
        gridBtn.textContent = state.s1.grid ? '▦ 画素グリッド: ON' : '▦ 画素グリッド: OFF';
        renderStage1();
    });
}

// STAGE 2: RGB調合
function updateStage2TargetUI() {
    const t = state.s2.targets[Math.min(state.s2.step, state.s2.targets.length - 1)];
    const sw = document.getElementById('s2-target-swatch');
    const nm = document.getElementById('s2-target-name');
    const sn = document.getElementById('s2-step-num');
    if (sw) sw.style.background = t.hex;
    if (nm) nm.textContent = state.cleared[2] ? '✅ 全3色 調合コンプリート！' : t.name;
    if (sn) sn.textContent = `${Math.min(state.s2.step + 1, 3)}/3`;
}

['r', 'g', 'b'].forEach(ch => {
    const sl = document.getElementById(`sl-${ch}`);
    if (sl) {
        sl.addEventListener('input', () => {
            state.s2[ch] = Number(sl.value);
            renderStage2();
        });
    }
});

document.querySelectorAll('.snap-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        sound.playClick();
        const ch = btn.dataset.ch;
        const v = Number(btn.dataset.v);
        state.s2[ch] = v;
        const sl = document.getElementById(`sl-${ch}`);
        if (sl) sl.value = String(v);
        renderStage2();
    });
});

const modeBtn = document.getElementById('btn-s2-mode');
if (modeBtn) {
    modeBtn.addEventListener('click', () => {
        sound.playClick();
        state.s2.cmyMode = !state.s2.cmyMode;
        modeBtn.classList.toggle('active', state.s2.cmyMode);
        modeBtn.textContent = state.s2.cmyMode ? '🖨️ CMY(減法) 表示中 ⇄ RGBへ戻す' : '💡 光RGB(加法) ⇄ 🖨️ CMY(減法)';
        renderStage2();
    });
}

const shootBtn = document.getElementById('btn-s2-shoot');
if (shootBtn) {
    shootBtn.addEventListener('click', () => {
        if (state.cleared[2]) {
            sound.playShutter();
            triggerFlash();
            showCallout('FREE SHOT!!', 'すでにMISSION 2 クリア済み！自由に混色できるバナ！');
            return;
        }
        const t = state.s2.targets[state.s2.step];
        const ok = Math.abs(state.s2.r - t.r) <= 15 && Math.abs(state.s2.g - t.g) <= 15 && Math.abs(state.s2.b - t.b) <= 15;
        if (ok) {
            sound.playShutter();
            sound.playSuccess();
            triggerFlash();
            state.s2.step++;
            if (state.s2.step >= state.s2.targets.length) {
                state.cleared[2] = true;
                addScore(400, 'MISSION 2 CLEAR!!', '光の三原色＆#RRGGBB完全マスター +400');
                setMascotMsg('全3色パーフェクト調合バナ！赤＋緑＝黄、全部255で白、もう忘れないバナ！');
            } else {
                addScore(150, `SHOT ${state.s2.step}/3 OK!!`, `${t.name} 調合成功 +150`);
                setMascotMsg(`ナイス調合バナ！次は「${state.s2.targets[state.s2.step].name}」を作るバナ！`);
            }
            updateStage2TargetUI();
            updateHud();
        } else {
            sound.playHarisen();
            registerMiss('色が違うバナ！', t.tip);
            setMascotMsg(`ヒント：${t.tip}`);
        }
    });
}

// STAGE 3: ラスタ vs ベクタ
const slZoom = document.getElementById('sl-zoom');
if (slZoom) {
    slZoom.addEventListener('input', () => {
        state.s3.zoom = Number(slZoom.value);
        renderStage3();
        if (state.s3.zoom >= 10 && !state.s3.unlockedQuiz) {
            state.s3.unlockedQuiz = true;
            setMascotMsg('うわっ！左のラスタ形式がガタガタのジャギーだらけになったバナ！クイズに答えるバナ！');
            mountInlineQuiz(
                's3-quiz-q', 's3-quiz-opts',
                '🎯 確認ミッション（2025追試型）：ラスタ形式とベクタ形式の正しい記述はどれ？',
                [
                    '写真のように複雑な色の保存にはラスタ形式が適する',
                    '写真のように複雑な色の保存にはベクタ形式が適する',
                    '拡大してもジャギーが出ないのはラスタ形式である',
                    'ピクトグラムのデータ量が小さいのはラスタ形式だ'
                ],
                0,
                () => {
                    state.s3.quizAnswered = true;
                    state.cleared[3] = true;
                    sound.playShutter();
                    sound.playSuccess();
                    triggerFlash();
                    addScore(350, 'MISSION 3 CLEAR!!', 'ラスタvsベクタ完全見破り +350');
                    setMascotMsg('完璧バナ！写真＝ラスタ、ロゴやピクトグラム＝ベクタ、これ共通テストの定番だバナ！');
                },
                () => {
                    sound.playHarisen();
                    registerMiss('逆だバナ！', '左(ラスタ)がジャギーあり・写真向き、右(ベクタ)がロゴ向き！');
                }
            );
        }
    });
}

// STAGE 4: 動画データ量削減バトル（2026追試型）
document.querySelectorAll('.vop-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        sound.playClick();
        const op = btn.dataset.vop;
        state.s4.op = op;
        document.querySelectorAll('.vop-btn').forEach(b => b.classList.toggle('active', b === btn));
        if (op === 'a' || op === 'b' || op === 'c') {
            state.s4.tested[op] = true;
            btn.classList.add('tested');
            const sub = document.getElementById(`vop-${op}-sub`);
            if (sub) sub.textContent = `${VIDEO_MODES[op].mb} MB (${VIDEO_MODES[op].ratio})`;
        }
        renderStage4();

        const cnt = Object.values(state.s4.tested).filter(Boolean).length;
        if (cnt < 3) {
            const q = document.getElementById('s4-quiz-q');
            if (q) q.textContent = `🔒 「あ・い・う」の3ボタンをすべて押して変換後サイズを計測しよう！（${cnt}/3）`;
        } else if (!state.s4.quizAnswered) {
            setMascotMsg('3つ全部計測できたバナ！あ(225MB)・い(450MB)・う(300MB)を小さい順に並べるバナ！');
            mountInlineQuiz(
                's4-quiz-q', 's4-quiz-opts',
                '🎯 最終ミッション（2026追試 問4型）：変換後の動画データ量が小さい順に並べた不等式は？',
                ['あ ＜ い ＜ う', 'あ ＜ う ＜ い', 'い ＜ あ ＜ う', 'う ＜ あ ＜ い'],
                1,
                () => {
                    state.s4.quizAnswered = true;
                    state.cleared[4] = true;
                    sound.playShutter();
                    sound.playFanfare();
                    triggerFlash();
                    addScore(500, 'ALL 4 MISSIONS CLEAR!!', 'あ(1/4) ＜ う(1/3) ＜ い(1/2) 完全撃破 +500');
                    setMascotMsg('2026共通テスト追試の名問を一撃突破バナ！！右下のボタンで認定免許証を受け取るバナ！');
                },
                () => {
                    sound.playHarisen();
                    registerMiss('数字をもう1回チェック！', 'あ=225MB(1/4)、う=300MB(1/3)、い=450MB(1/2)！');
                }
            );
        }
    });
});

// ステージ切替イベント
document.querySelectorAll('.stage-tab').forEach(t => {
    t.addEventListener('click', () => {
        sound.playClick();
        state.stage = Number(t.dataset.stage);
        renderCurrentStage();
    });
});
const prevStageBtn = document.getElementById('btn-prev-stage');
if (prevStageBtn) {
    prevStageBtn.addEventListener('click', () => {
        if (state.stage > 1) { sound.playClick(); state.stage--; renderCurrentStage(); }
    });
}
const nextStageBtn = document.getElementById('btn-next-stage');
if (nextStageBtn) {
    nextStageBtn.addEventListener('click', () => {
        sound.playClick();
        if (state.stage < 4) { state.stage++; renderCurrentStage(); }
        else switchScreen('clear');
    });
}

// ==================== 6. 虎の巻モーダル ====================
function openGuideModal() {
    sound.playClick();
    let bd = document.getElementById('rgb-guide-modal');
    if (!bd) {
        bd = document.createElement('div');
        bd.id = 'rgb-guide-modal';
        bd.className = 'lego-modal-backdrop';
        bd.innerHTML = `
            <div class="lego-modal-window lego-modal-wide" role="dialog" aria-modal="true">
                <div class="lego-modal-header">
                    <h3>📖 画像・動画デジタル化 ＆ RGB 必勝虎の巻</h3>
                    <button type="button" class="lego-modal-close" data-close="1">✖</button>
                </div>
                <div class="lego-modal-body" style="display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:12px;">
                    <div class="ls-rescue-card">
                        <strong>① 画像デジタル化3ステップ</strong>
                        ・<b>標本化</b>：格子状に区切る（画素数＝解像度）<br>
                        ・<b>量子化</b>：色の濃淡を整数段階に割り当て（階調＝2のbit乗）<br>
                        ・<b>符号化</b>：2進数のビット列に変換する
                    </div>
                    <div class="ls-rescue-card">
                        <strong>② 共通テスト最大の罠トップ3</strong>
                        ・縦横を半分(1/2) → 画素数は <b>1/4倍</b>！<br>
                        ・16階調(4bit) ÷ 4階調(2bit) ＝ <b>2倍</b>（4倍ではない！）<br>
                        ・256階調は <b>8bit (=1B)</b>、フルカラーは <b>24bit (=3B)</b>！
                    </div>
                    <div class="ls-rescue-card">
                        <strong>③ 光の三原色(RGB) vs 色(CMY)</strong>
                        ・RGB(加法混色)：赤＋緑＝<b>黄(#FFFF00)</b>、緑＋青＝<b>シアン(#00FFFF)</b>、赤＋青＝<b>マゼンタ(#FF00FF)</b>、全開＝<b>白(#FFFFFF)</b><br>
                        ・CMY(減法混色)：インクは混ぜるほど暗く黒へ！
                    </div>
                    <div class="ls-rescue-card">
                        <strong>④ ラスタ vs ベクタ ＆ 動画計算</strong>
                        ・写真＝<b>ラスタ形式</b>（拡大でジャギーが出る）<br>
                        ・ロゴ/ピクトグラム＝<b>ベクタ形式</b>（拡大しても滑らか）<br>
                        ・動画(B) = 横×縦 × (bit÷8) × fps × 秒数
                    </div>
                </div>
                <div class="lego-modal-footer">
                    <button type="button" class="lego-tab-btn" data-close="1">閉じる</button>
                </div>
            </div>`;
        document.body.appendChild(bd);
        bd.addEventListener('click', (e) => {
            if (e.target === bd || e.target.dataset.close === '1') {
                sound.playClick();
                bd.classList.remove('active');
            }
        });
    }
    bd.classList.add('active');
}

// ==================== 7. LegoSuite 全マシマシ完全体統合 ====================
const rgbSuite = LegoSuite.create({
    appId: 'ch3-image-rgb',
    appTitle: '画像のデジタル化とRGB脱力フォトスタジオ',
    unitTitle: '画像のデジタル化＆RGB・動画データ量',
    shortUnit: '画像RGB',
    chapter: 3,
    charName: 'ボクバナナ＆たこ焼き',
    mascotSrc: './rgb_banana_avatar.jpg',
    mascotQuote: '縦横1/2は面積1/4倍、24bitは3バイト！これだけ覚えれば本番満点バナ！',
    passcode: '標本化と量子化とRGBで画像は24ビットになるバナ',
    sound,
    showBitHelper: true,
    getScore: () => state.score,
    addScore,
    onMiss: registerMiss,
    jobLadder: [
        { minScore: 0, title: '時給1,100円 暗室見習い' },
        { minScore: 900, title: 'RGB調合バイトリーダー' },
        { minScore: 2200, title: 'フルカラー副店長' },
        { minScore: 4000, title: '名誉コタツ写真家' }
    ],
    epithets: [
        '1,677万色を見抜く虚無のカメラマン',
        'ジャギーを許さないベクタの守護神',
        '縦横1/2＝面積1/4倍を暗算する天才',
        '深夜のRGB加法混色マイスター'
    ],
    onSyncVisuals: (accEmoji, jobTitle) => {
        document.querySelectorAll('.js-char-acc').forEach(el => { el.textContent = accEmoji; });
        document.querySelectorAll('.js-char-job').forEach(el => { el.textContent = jobTitle; });
        const hj = document.getElementById('hud-job');
        if (hj) hj.textContent = jobTitle;
    },
    cramFormulas: [
        { head: '① 静止画＆動画の非圧縮データ量公式', body: '静止画(B) = 横×縦 × (bit÷8) ／ 動画(B) = 1フレーム(B) × fps × 秒数（24bit＝3バイト！）' },
        { head: '② 共通テスト超頻出の倍率トラップ', body: '縦横1/2 → 面積 1/4倍！ 256階調グレー(8bit) → フルカラー(24bit)の 1/3倍！ 16階調(4bit)÷4階調(2bit)＝2倍！' },
        { head: '③ 光の三原色(RGB) vs インク(CMY)', body: 'RGB加法混色：赤+緑＝黄(#FFFF00) / 緑+青＝シアン / 赤+青＝マゼンタ / 全部255＝白(#FFFFFF)' },
        { head: '④ ラスタ形式 vs ベクタ形式', body: '写真・複雑な色＝ラスタ形式（拡大でジャギー）／ ロゴ・ピクトグラム＝ベクタ形式（拡大しても滑らか）' }
    ],

    // 誤答パターン別『つまずき病名カルテ』
    diagnoseMistake: (q, chosenTxt) => {
        if (q.diagId === 'level_ratio' && chosenTxt.includes('4倍')) {
            return { id: 'level_div', name: '階調数ストレート割り算病', tip: '16÷4=4倍は罠！階調数を「2の何乗(bit)」に直してから 4bit÷2bit=2倍 と比べるべし！' };
        }
        if (q.diagId === 'byte_conv' || chosenTxt.includes('12.0 MB') || chosenTxt.includes('24バイト')) {
            return { id: 'bit_byte', name: 'bit→Byte（÷8）忘れ病', tip: '24bitフルカラーは 24÷8 =「3バイト」！データ量をバイトで答える時は必ず8で割ろう！' };
        }
        if (q.diagId === 'video_order') {
            return { id: 'area_half', name: '縦横1/2の1次元勘違い病', tip: '縦も横も1/2なら面積は (1/2)×(1/2)=1/4倍！よって あ(1/4) ＜ う(1/3) ＜ い(1/2)！' };
        }
        if (q.diagId === 'rgb_mix') {
            return { id: 'rgb_cmy', name: '光(RGB)とインク(CMY)混同病', tip: 'ディスプレイは光の加法混色！赤(R)＋緑(G)＝黄、全部MAXで白になる！' };
        }
        if (q.diagId === 'raster_vec') {
            return { id: 'rv_flip', name: 'ラスタ・ベクタあべこべ病', tip: '写真＝ラスタ(拡大でジャギー)、ピクトグラム・ロゴ＝ベクタ(拡大しても滑らか)！' };
        }
        return { id: 'img_core', name: '画像デジタル化うっかり病', tip: '公式「画素数 × (bit÷8) × fps × 秒」と用語の定義を指差し確認しよう！' };
    },

    // 厳選2類題（見開き2カラム共通テスト実戦演習）
    problemSets: [
        {
            shortName: '類題1（基本）：静止画デジタル化＆RGBカラー編',
            badge: '7空欄 · 進研＆2025追試型',
            rescueSteps: [
                { head: 'STEP 1：用語と階調↔bit', body: '格子分割＝<b>標本化</b>、濃淡の整数化＝<b>量子化</b>。階調数 2<sup>n</sup> → n bit（4階調=2bit、16階調=4bit、256階調=8bit）。' },
                { head: 'STEP 2：24bitフルカラー', body: 'R・G・B各8bit＝計24bit＝<b>3バイト</b>。データ量(B)＝横×縦×3B。1MB＝1,000,000B。' },
                { head: 'STEP 3：RGB混色＆形式', body: 'R+G＝<b>黄</b>。写真に強いのが<b>ラスタ形式</b>、拡大してもギザギザしないのが<b>ベクタ形式</b>。' }
            ],
            passageHtml: `
                <p>静止画をコンピュータで扱うには、まず画像を細かい格子（画素）に分割する <span class="ls-blank-chip" id="ls-chip-0">ア</span> を行い、次に各画素の明るさや色を段階値に割り当てる <span class="ls-blank-chip" id="ls-chip-1">イ</span> を経て2進数に符号化する（<strong>図1</strong>）。</p>

                <div class="ls-figure-box">
                    <div class="ls-figure-title">🖼️ 図1：静止画デジタル化の3段階（標本化 ➔ 量子化 ➔ 符号化）</div>
                    <div class="ls-img-figure">
                        <img src="./rgb_studio_hero.jpg" alt="撮影対象の静止画" class="ls-img-thumb">
                        <div class="ls-svg-dark">
                            <svg viewBox="0 0 380 86" role="img" aria-label="標本化・量子化・符号化フロー">
                                <rect x="4" y="8" width="96" height="70" rx="7" fill="#0F172A" stroke="#38BDF8" stroke-width="1.5"/>
                                <text x="52" y="23" fill="#FEF08A" font-size="10" font-weight="900" text-anchor="middle">① ［ア］格子分割</text>
                                <g stroke="#38BDF8" stroke-width="1" opacity="0.8">
                                    <rect x="24" y="30" width="14" height="14" fill="#1E3A5F"/><rect x="38" y="30" width="14" height="14" fill="#38BDF8"/><rect x="52" y="30" width="14" height="14" fill="#FACC15"/><rect x="66" y="30" width="14" height="14" fill="#1E3A5F"/>
                                    <rect x="24" y="44" width="14" height="14" fill="#38BDF8"/><rect x="38" y="44" width="14" height="14" fill="#FACC15"/><rect x="52" y="44" width="14" height="14" fill="#FACC15"/><rect x="66" y="44" width="14" height="14" fill="#38BDF8"/>
                                    <rect x="24" y="58" width="14" height="14" fill="#1E3A5F"/><rect x="38" y="58" width="14" height="14" fill="#38BDF8"/><rect x="52" y="58" width="14" height="14" fill="#38BDF8"/><rect x="66" y="58" width="14" height="14" fill="#1E3A5F"/>
                                </g>
                                <text x="114" y="47" fill="#34D399" font-size="16" font-weight="900" text-anchor="middle">▶</text>
                                <rect x="128" y="8" width="106" height="70" rx="7" fill="#0F172A" stroke="#FACC15" stroke-width="1.5"/>
                                <text x="181" y="23" fill="#FEF08A" font-size="10" font-weight="900" text-anchor="middle">② ［イ］段階値化</text>
                                <text x="181" y="44" fill="#E2E8F0" font-family="JetBrains Mono" font-size="10.5" font-weight="800" text-anchor="middle">R:255 G:255 B:0</text>
                                <text x="181" y="64" fill="#94A3B8" font-size="9.5" font-weight="700" text-anchor="middle">各画素を0〜255へ</text>
                                <text x="248" y="47" fill="#34D399" font-size="16" font-weight="900" text-anchor="middle">▶</text>
                                <rect x="262" y="8" width="114" height="70" rx="7" fill="#0F172A" stroke="#34D399" stroke-width="1.5"/>
                                <text x="319" y="23" fill="#6EE7B7" font-size="10" font-weight="900" text-anchor="middle">③ 符号化(2進)</text>
                                <text x="319" y="43" fill="#6EE7B7" font-family="JetBrains Mono" font-size="9.5" font-weight="800" text-anchor="middle">11111111 11111111</text>
                                <text x="319" y="61" fill="#A5F3FC" font-family="JetBrains Mono" font-size="9.5" font-weight="800" text-anchor="middle">00000000 (#FFFF00)</text>
                            </svg>
                        </div>
                    </div>
                </div>

                <div class="ls-figure-box">
                    <div class="ls-figure-title">📊 表1：階調数・色深度（bit）・1画素データ量の対応表</div>
                    <table class="ls-table">
                        <thead><tr><th>画像タイプ</th><th>階調数（表現数）</th><th>1画素のbit数</th><th>1画素のデータ量</th></tr></thead>
                        <tbody>
                            <tr><td>白黒2値</td><td>2階調（2<sup>1</sup>）</td><td>1 bit</td><td>1/8 B</td></tr>
                            <tr><td>4階調グレー</td><td>4階調（2<sup>2</sup>）</td><td>2 bit</td><td>2/8 B</td></tr>
                            <tr><td>16階調グレー</td><td>16階調（2<sup>4</sup>）</td><td>4 bit</td><td>4/8 B（4階調の ［ウ］）</td></tr>
                            <tr><td>24bitフルカラー</td><td>RGB各256階調（約1,677万色）</td><td>8×3 = 24 bit</td><td class="hl-blank">［エ］</td></tr>
                        </tbody>
                    </table>
                </div>

                <p><strong>表1</strong>より、総画素数が同じとき16階調のデータ量は4階調の <span class="ls-blank-chip" id="ls-chip-2">ウ</span> となる。また、24ビットフルカラーでは1画素あたり <span class="ls-blank-chip" id="ls-chip-3">エ</span> であり、<strong>図2(a)</strong>の光の三原色で <code>RGB(255, 255, 0)</code>（<code>#FFFF00</code>）にすると <span class="ls-blank-chip" id="ls-chip-4">オ</span> が表示される。</p>

                <div class="ls-figure-box">
                    <div class="ls-figure-title">🎨 図2：(a) 光の三原色 RGB加法混色 ＆ (b) ラスタ形式 vs ベクタ形式 拡大比較</div>
                    <div class="ls-fig-grid2">
                        <div class="ls-fig-sub">
                            <div class="ls-fig-cap">(a) RGB加法混色（光を重ねるほど明るい）</div>
                            <div class="ls-svg-dark">
                                <svg viewBox="0 0 220 130" role="img" aria-label="RGB加法混色図">
                                    <rect width="220" height="130" rx="6" fill="#050811"/>
                                    <circle cx="88" cy="76" r="42" fill="#EF4444" fill-opacity="0.72"/>
                                    <circle cx="110" cy="46" r="42" fill="#22C55E" fill-opacity="0.72"/>
                                    <circle cx="132" cy="76" r="42" fill="#3B82F6" fill-opacity="0.72"/>
                                    <text x="58" y="88" fill="#FFFFFF" font-size="11" font-weight="900">R(赤)</text>
                                    <text x="110" y="24" fill="#FFFFFF" font-size="11" font-weight="900" text-anchor="middle">G(緑)</text>
                                    <text x="150" y="88" fill="#FFFFFF" font-size="11" font-weight="900">B(青)</text>
                                    <text x="86" y="54" fill="#FEF08A" font-size="10.5" font-weight="900" text-anchor="middle">［オ］</text>
                                    <text x="110" y="72" fill="#FFFFFF" font-size="10" font-weight="900" text-anchor="middle">白</text>
                                </svg>
                            </div>
                        </div>
                        <div class="ls-fig-sub">
                            <div class="ls-fig-cap">(b) 8倍拡大時の違い（ジャギー vs 滑らか）</div>
                            <div class="ls-svg-light">
                                <svg viewBox="0 0 220 130" role="img" aria-label="ラスタ形式とベクタ形式の拡大比較">
                                    <rect x="6" y="8" width="98" height="114" rx="6" fill="#FFF1F2" stroke="#FB7185" stroke-width="1.8"/>
                                    <text x="55" y="24" fill="#BE123C" font-size="10.5" font-weight="900" text-anchor="middle">ラスタ形式(写真)</text>
                                    <g fill="#0F172A">
                                        <rect x="22" y="88" width="14" height="14"/><rect x="36" y="74" width="14" height="14"/><rect x="50" y="60" width="14" height="14"/><rect x="64" y="46" width="14" height="14"/><rect x="78" y="32" width="14" height="14"/>
                                    </g>
                                    <text x="55" y="114" fill="#BE123C" font-size="9.5" font-weight="800" text-anchor="middle">拡大でギザギザ!</text>
                                    <rect x="116" y="8" width="98" height="114" rx="6" fill="#ECFDF5" stroke="#10B981" stroke-width="1.8"/>
                                    <text x="165" y="24" fill="#047857" font-size="10.5" font-weight="900" text-anchor="middle">ベクタ形式(ロゴ)</text>
                                    <line x1="132" y1="98" x2="198" y2="36" stroke="#0F172A" stroke-width="10" stroke-linecap="round"/>
                                    <text x="165" y="114" fill="#047857" font-size="9.5" font-weight="800" text-anchor="middle">ずっと滑らか!</text>
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>

                <p>横 1,000 画素 × 縦 500 画素（＝500,000画素）の24ビットフルカラー静止画を非圧縮で保存するとデータ量は <span class="ls-blank-chip" id="ls-chip-5">カ</span> になる（1 MB = 1,000,000 B）。なお、<strong>図2(b)</strong>の画像形式については <span class="ls-blank-chip" id="ls-chip-6">キ</span> が正しい。</p>`,
            blanks: [
                {
                    label: 'ア', title: '画像を細かい格子（画素）に分割する操作', diagId: 'term',
                    opts: ['標本化', '量子化', '符号化', '圧縮化'], ans: 0,
                    hint: '連続した絵を「点（画素）のマス目」でサンプリングする最初のステップ！',
                    exp: '画像を細かい格子（画素）に分割する操作を<strong>標本化（サンプリング）</strong>といいます。'
                },
                {
                    label: 'イ', title: '画素の色の濃淡を一定の段階値に割り当てる操作', diagId: 'term',
                    opts: ['標本化', '量子化', '符号化', '復号化'], ans: 1,
                    hint: '連続的な明るさや色を「離散的な整数（段階値）」に丸める操作！',
                    exp: '濃淡を整数段階に割り当てる操作を<strong>量子化</strong>、それを0と1の列にする操作を符号化といいます。'
                },
                {
                    label: 'ウ', title: '16階調は4階調の何倍のデータ量か（進研模試頻出罠！）', diagId: 'level_ratio',
                    opts: ['2倍', '4倍', '8倍', '12倍'], ans: 0,
                    hint: '16÷4=4倍は超危険な罠！16階調と4階調はそれぞれ「何bit」必要？',
                    exp: '16階調は 2<sup>4</sup> より <strong>4bit</strong>、4階調は 2<sup>2</sup> より <strong>2bit</strong>。よって 4 ÷ 2 = <strong>2倍</strong>！'
                },
                {
                    label: 'エ', title: '24ビットフルカラーにおける1画素のデータ量', diagId: 'byte_conv',
                    opts: ['1バイト', '3バイト', '8バイト', '24バイト'], ans: 1,
                    hint: '1バイト = 8ビットなので、24ビットを8で割ろう！',
                    exp: 'R・G・B各8bit（1バイト）×3色 ＝ 24bit ＝ <strong>3バイト</strong>です。'
                },
                {
                    label: 'オ', title: 'RGB(255, 255, 0) / #FFFF00 が表す色', diagId: 'rgb_mix',
                    opts: ['シアン（水色）', 'マゼンタ（赤紫）', 'イエロー（黄色）', 'ブラック（黒色）'], ans: 2,
                    hint: '光の三原色（加法混色）で、赤(R)と緑(G)の光が重なると何色になった？',
                    exp: '光の加法混色では、赤(255)＋緑(255)＝<strong>イエロー（黄色）</strong>になります。'
                },
                {
                    label: 'カ', title: '1,000×500画素・24bitフルカラー非圧縮のデータ量', diagId: 'byte_conv',
                    opts: ['1.5 MB', '3.0 MB', '6.0 MB', '12.0 MB'], ans: 0,
                    hint: '総画素数 500,000 × 1画素 3バイト ＝ 何バイト？ 1,000,000 B = 1 MB！',
                    exp: '1,000 × 500 × 3 B = 1,500,000 B ＝ <strong>1.5 MB</strong>！（÷8を忘れると12.0 MBの罠に落ちる！）'
                },
                {
                    label: 'キ', title: 'ラスタ形式とベクタ形式の正誤（2025追試型）', diagId: 'raster_vec',
                    opts: [
                        '写真のような自然画の保存に適するのはラスタ形式',
                        '写真のような自然画の保存に適するのはベクタ形式',
                        '画像を拡大してもジャギーが生じないラスタ形式',
                        'ピクトグラムは常にベクタより軽いラスタ形式だ'
                    ],
                    ans: 0,
                    hint: '複雑な色変化がある写真＝画素記録のラスタ、図形やロゴ＝数式記録のベクタ！',
                    exp: '複雑な色彩の写真に適するのは<strong>ラスタ形式</strong>。拡大してジャギーが出ない・ロゴが軽いのはベクタ形式です。'
                }
            ]
        },
        {
            shortName: '類題2（応用）：動画データ量＆変換大小比較編',
            badge: '6空欄 · 2026追試完全対応',
            rescueSteps: [
                { head: 'STEP 1：動画データ量公式', body: '<code>1フレーム(B) × fps × 秒数</code>。24bitは <b>3B</b> で掛けてから 1,000,000 で割ると MB！' },
                { head: 'STEP 2：変換3パターンの倍率', body: 'あ(縦横1/2)＝<b>1/4倍</b>、い(fps半分)＝<b>1/2倍</b>、う(256階調グレー8bit)＝<b>1/3倍</b>。' },
                { head: 'STEP 3：動画内音声＆罠', body: '1フレームの標本化回数＝<code>サンプリング周波数(Hz) ÷ fps</code>。白黒絵もカラー箱ならbit分食う！' }
            ],
            passageHtml: `
                <p>動画は多数の静止画（フレーム）を連続表示する仕組みで、1秒あたりの静止画枚数を表す単位を <span class="ls-blank-chip" id="ls-chip-0">ア</span> という。<strong>表1</strong>の仕様で撮影した10秒間の非圧縮動画のデータ量は <span class="ls-blank-chip" id="ls-chip-1">イ</span> である（1 MB = 1,000,000 B）。</p>

                <div class="ls-figure-box">
                    <div class="ls-figure-title">🎬 表1：撮影動画の仕様 ＆ 1フレーム計算式</div>
                    <table class="ls-table">
                        <thead><tr><th>画素数（横×縦）</th><th>色深度</th><th>フレームレート</th><th>再生時間</th><th>非圧縮データ量</th></tr></thead>
                        <tbody>
                            <tr><td>1,000 × 500 画素</td><td>24 bit（3 B）</td><td>30 ［ア］</td><td>10 秒（計300枚）</td><td class="hl-blank">［イ］</td></tr>
                        </tbody>
                    </table>
                </div>

                <p>次に、60 fps・24ビットフルカラーの動画Ⅰに対し、<strong>図1</strong>の変換「あ〜う」をそれぞれ単独で行ったところ、変換後のデータ量の大小関係は <span class="ls-blank-chip" id="ls-chip-2">ウ</span> となった。</p>

                <div class="ls-figure-box">
                    <div class="ls-figure-title">📉 図1：動画Ⅰへの3つの軽量化変換（あ・い・う）ビジュアル比較（2026追試型）</div>
                    <div class="ls-fig-grid3">
                        <div class="ls-fig-sub">
                            <div class="ls-fig-cap">変換「あ」：縦横とも 1/2</div>
                            <div class="ls-svg-dark">
                                <svg viewBox="0 0 130 82" role="img" aria-label="縦横1/2で面積1/4">
                                    <rect x="18" y="8" width="94" height="54" fill="#1E293B" stroke="#64748B" stroke-width="1.5" stroke-dasharray="4 3"/>
                                    <rect x="18" y="8" width="47" height="27" fill="#34D399" fill-opacity="0.5" stroke="#34D399" stroke-width="2"/>
                                    <line x1="65" y1="8" x2="65" y2="62" stroke="#64748B" stroke-dasharray="3 2"/>
                                    <line x1="18" y1="35" x2="112" y2="35" stroke="#64748B" stroke-dasharray="3 2"/>
                                    <text x="41" y="25" fill="#ECFDF5" font-size="10" font-weight="900" text-anchor="middle">1/2×1/2</text>
                                    <text x="65" y="76" fill="#6EE7B7" font-size="10" font-weight="900" text-anchor="middle">面積 ＝ 1/4倍!</text>
                                </svg>
                            </div>
                        </div>
                        <div class="ls-fig-sub">
                            <div class="ls-fig-cap">変換「い」：60fps → 30fps</div>
                            <div class="ls-svg-dark">
                                <svg viewBox="0 0 130 82" role="img" aria-label="フレームレート半分">
                                    <rect x="8" y="16" width="22" height="36" rx="3" fill="#38BDF8" stroke="#E0F2FE"/>
                                    <rect x="38" y="16" width="22" height="36" rx="3" fill="#1E293B" stroke="#475569" stroke-dasharray="3 2"/>
                                    <rect x="68" y="16" width="22" height="36" rx="3" fill="#38BDF8" stroke="#E0F2FE"/>
                                    <rect x="98" y="16" width="22" height="36" rx="3" fill="#1E293B" stroke="#475569" stroke-dasharray="3 2"/>
                                    <text x="49" y="39" fill="#FB7185" font-size="12" font-weight="900" text-anchor="middle">×</text>
                                    <text x="109" y="39" fill="#FB7185" font-size="12" font-weight="900" text-anchor="middle">×</text>
                                    <text x="65" y="74" fill="#A5F3FC" font-size="10" font-weight="900" text-anchor="middle">コマ数 ＝ 1/2倍!</text>
                                </svg>
                            </div>
                        </div>
                        <div class="ls-fig-sub">
                            <div class="ls-fig-cap">変換「う」：24bit → 8bitグレー</div>
                            <div class="ls-svg-dark">
                                <svg viewBox="0 0 130 82" role="img" aria-label="24bitから8bitへ1/3">
                                    <rect x="12" y="14" width="34" height="22" fill="#EF4444" fill-opacity="0.7" stroke="#FCA5A5"/>
                                    <rect x="48" y="14" width="34" height="22" fill="#22C55E" fill-opacity="0.7" stroke="#86EFAC"/>
                                    <rect x="84" y="14" width="34" height="22" fill="#3B82F6" fill-opacity="0.7" stroke="#93C5FD"/>
                                    <text x="29" y="29" fill="#FFF" font-size="8.5" font-weight="900" text-anchor="middle">R:8b</text>
                                    <text x="65" y="29" fill="#FFF" font-size="8.5" font-weight="900" text-anchor="middle">G:8b</text>
                                    <text x="101" y="29" fill="#FFF" font-size="8.5" font-weight="900" text-anchor="middle">B:8b</text>
                                    <rect x="12" y="42" width="34" height="18" fill="#94A3B8" stroke="#F8FAFC"/>
                                    <text x="29" y="54" fill="#0F172A" font-size="8.5" font-weight="900" text-anchor="middle">灰:8b</text>
                                    <text x="65" y="75" fill="#FEF08A" font-size="10" font-weight="900" text-anchor="middle">色情報 ＝ 1/3倍!</text>
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="ls-figure-box">
                    <div class="ls-figure-title">📊 表2：白黒絵の保存形式比較 ＆ 動画×音声 1フレーム標本化図</div>
                    <table class="ls-table">
                        <thead><tr><th>保存形式</th><th>1画素の箱（bit）</th><th>データ量比</th></tr></thead>
                        <tbody>
                            <tr><td>白黒2値（2階調）</td><td>1 bit</td><td>基準（1倍）</td></tr>
                            <tr><td>RGB各8階調カラー（2<sup>3</sup>×3色）</td><td>3bit × 3色 ＝ 9 bit</td><td class="hl-blank">［エ］</td></tr>
                        </tbody>
                    </table>
                    <div class="ls-mini-note" style="margin-top:5px;">🎵 同時収録：動画 <b>24 フレーム/秒</b> ＆ 音声 <b>48,000 回/秒（48 kHz）</b> ➔ 1フレーム間の標本化回数 ＝ 48,000 ÷ 24 ＝ <b>［カ］</b></div>
                </div>

                <p><strong>表2</strong>より、中身が白黒だけの絵でもRGB各8階調カラー形式で非圧縮保存すると2値保存の <span class="ls-blank-chip" id="ls-chip-3">エ</span> 。動画の軽量化には前後フレームの差分のみ記録する <span class="ls-blank-chip" id="ls-chip-4">オ</span> が使われ、24 fps動画＋48 kHz音声では1フレームあたり1chで <span class="ls-blank-chip" id="ls-chip-5">カ</span> の標本化が行われる。</p>`,
            blanks: [
                {
                    label: 'ア', title: '1秒間に表示する静止画枚数（コマ数）の単位', diagId: 'term',
                    opts: ['fps（フレームレート）', 'dpi（解像度密度）', 'Hz（サンプリング）', 'bps（通信速度単位）'], ans: 0,
                    hint: 'Frames Per Second の頭文字3文字！映画は24、TVは30、ゲームは60！',
                    exp: '1秒あたりのフレーム数は <strong>fps（フレームレート）</strong> で表します。'
                },
                {
                    label: 'イ', title: '1,000×500・24bit・30fps・10秒の非圧縮動画データ量', diagId: 'byte_conv',
                    opts: ['150 MB', '450 MB', '900 MB', '3,600 MB'], ans: 1,
                    hint: '1フレーム＝1.5 MB（1,000×500×3B）。これに 30fps × 10秒（計300枚）を掛けよう！',
                    exp: '1フレーム = 1.5 MB。30fps × 10秒 = 300フレーム。よって 1.5 × 300 = <strong>450 MB</strong>！'
                },
                {
                    label: 'ウ', title: '変換「あ・い・う」のデータ量大小関係（2026追試 問4型）', diagId: 'video_order',
                    opts: ['あ ＜ い ＜ う', 'あ ＜ う ＜ い', 'い ＜ う ＜ あ', 'う ＜ あ ＜ い'], ans: 1,
                    hint: 'あ=(1/2)×(1/2)=1/4倍、い=1/2倍、う=8bit÷24bit=1/3倍！小さい順は？',
                    exp: 'あ(<strong>1/4倍</strong>) ＜ う(<strong>1/3倍</strong>) ＜ い(<strong>1/2倍</strong>) なので <strong>あ ＜ う ＜ い</strong> が正解！'
                },
                {
                    label: 'エ', title: '白黒絵をRGB各8階調カラー保存 vs 2値保存（進研模試罠！）', diagId: 'level_ratio',
                    opts: ['同じデータ量になる', '3倍のデータ量になる', '8倍のデータ量になる', '9倍のデータ量になる'], ans: 3,
                    hint: '中身が白黒でも「保存形式の箱」はRGB各3bit×3色＝9bit確保される！',
                    exp: 'RGB各8階調は 3bit × 3色 = <strong>9bit</strong>。2値(1bit)の <strong>9倍のデータ量</strong>になります！'
                },
                {
                    label: 'オ', title: '前後フレームの差分のみ記録して軽量化する動画圧縮技術', diagId: 'term',
                    opts: ['フレーム間圧縮', 'ランレングス法', 'ハフマン符号化', 'エントロピー法'], ans: 0,
                    hint: '動画の「フレーム」の「間」の差分だけを記録する手法！',
                    exp: '前後のフレーム間で変化した領域のみを記録する技術を<strong>フレーム間圧縮</strong>といいます。'
                },
                {
                    label: 'カ', title: '24fps動画×48kHz音声の1フレームあたり標本化回数（2026追試 問5型）', diagId: 'byte_conv',
                    opts: ['200回', '500回', '2,000回', '4,800回'], ans: 2,
                    hint: '1秒に48,000回標本化し、1秒に24フレームある。1フレーム分は割り算するだけ！',
                    exp: '48 kHz = 48,000回/秒。1秒あたり24フレームなので 48,000 ÷ 24 = <strong>2,000回</strong>！'
                }
            ]
        }
    ],

    // ① 脱力キャラの『盛大な勘違い答案』赤ペン添削（全3問）
    redPenCases: [
        {
            id: 'rp-level',
            tab: '答案1：階調とデータ量',
            intro: 'ボクバナナが「16階調と4階調のデータ量比べ」で大事故を起こした！間違っている部分をタップして論破せよ！',
            student: '🍌 答案提出者：ボクバナナ（徹夜明け）',
            segments: [
                { text: 'グレースケール画像で総画素数が同じ場合、', isWrong: false },
                { text: '16階調は4階調のちょうど4倍なのでデータ量も4倍になる！', isWrong: true },
                { text: 'よって解像度が高いほどデータ量は増える。', isWrong: false }
            ],
            tsukkomiPrompt: '🖍️ 正しいツッコミを選んでボクバナナを論破せよ！',
            tsukkomiOpts: [
                '16階調は4bit・4階調は2bitなのでデータ量は2倍だよ！',
                '16階調は16bit・4階調は4bitなのでデータ量は4倍だよ！',
                'グレースケールは色がないから何階調でも同じ量だよ！',
                '16階調は8bit・4階調は2bitなのでデータ量は4倍だよ！'
            ],
            tsukkomiAns: 0,
            exp: '階調数ではなく<strong>量子化ビット数（2の何乗か）</strong>で比べるのが鉄則！16=2<sup>4</sup>(4bit)、4=2<sup>2</sup>(2bit)なので <strong>2倍</strong> です！',
            diag: { id: 'level_div', name: '階調数ストレート割り算病', tip: '階調数は必ず2の何乗(bit)に直してから比率を計算！' }
        },
        {
            id: 'rp-half',
            tab: '答案2：解像度半分トラップ',
            intro: '虚無たこ焼きが動画サイズ削減の計算で2026共通テストの罠にダイブした！間違い箇所に赤ペンを入れろ！',
            student: '🐙 答案提出者：虚無たこ焼き（マヨ切れ）',
            segments: [
                { text: '動画のデータ量を軽くしたいので、', isWrong: false },
                { text: '横の画素数と縦の画素数をそれぞれ1/2にすればデータ量は1/2倍になる！', isWrong: true },
                { text: 'さらに30fpsに落とすと容量はさらに半分になる。', isWrong: false }
            ],
            tsukkomiPrompt: '🖍️ たこ焼きの2次元面積忘れにズバッとツッコめ！',
            tsukkomiOpts: [
                '縦と横の両方を1/2にすると画素数は1/4倍になるよ！',
                '縦と横の両方を1/2にすると画素数は1/8倍になるよ！',
                '縦横を1/2にしても色深度が倍になり容量は不変だよ！',
                '横だけ1/2にすれば画素数は1/4倍まで減らせるよ！'
            ],
            tsukkomiAns: 0,
            exp: '画像は縦×横の2次元！どちらも1/2にすると <code>(1/2) × (1/2) = 1/4倍</code> に激減します！',
            diag: { id: 'area_half', name: '縦横1/2の1次元勘違い病', tip: '縦横それぞれ半分 → 面積は 1/4倍 を必ず思い出そう！' }
        },
        {
            id: 'rp-rgb',
            tab: '答案3：RGB加法混色の大ボケ',
            intro: 'ボクバナナがディスプレイのRGBカラーを絵の具と勘違いして白目をむいている！間違いを指摘せよ！',
            student: '🍌 答案提出者：ボクバナナ（図工の記憶）',
            segments: [
                { text: 'スマホ画面は光の三原色RGBで色を作っており、', isWrong: false },
                { text: 'RGB(255, 255, 255)は全部混ぜたので真っ黒で256ビット使う！', isWrong: true },
                { text: '1画素はR・G・Bそれぞれ8ビットで表す。', isWrong: false }
            ],
            tsukkomiPrompt: '🖍️ 光の加法混色とビット数のWボケを論破せよ！',
            tsukkomiOpts: [
                '光は全部255で真っ白になり1画素は計24ビットだよ！',
                '光は全部255で真っ黒になり1画素は計24ビットだよ！',
                '光は全部255で真っ白になり1画素は計768ビットだよ！',
                '光は全部0で真っ白になり1画素は計3ビットだよ！'
            ],
            tsukkomiAns: 0,
            exp: 'RGBは光の<strong>加法混色</strong>なので <code>(255,255,255)</code> は<strong>真っ白</strong>！そして各色8bit×3＝<strong>24bit（3バイト）</strong>です！',
            diag: { id: 'rgb_cmy', name: '光(RGB)とインク(CMY)混同病', tip: 'RGB全開＝白＆24bit(3B)、インク(CMY)は混ぜると黒！' }
        }
    ],

    // ⑤ 60秒スピード検定（動的ランダム生成）
    generateSpeedQ: () => {
        const mode = Math.floor(Math.random() * 6);
        const shuffleOpts = (opts, ansIdx) => {
            const correct = opts[ansIdx];
            const dists = opts.filter((_, i) => i !== ansIdx).sort(() => Math.random() - 0.5);
            const slot = Math.floor(Math.random() * opts.length);
            const res = [];
            let d = 0;
            for (let i = 0; i < opts.length; i++) res.push(i === slot ? correct : dists[d++]);
            return { opts: res, ans: slot };
        };

        if (mode === 0) {
            const cases = [
                { lv: 4, b: 2 }, { lv: 8, b: 3 }, { lv: 16, b: 4 }, { lv: 64, b: 6 }, { lv: 256, b: 8 }
            ];
            const pick = cases[Math.floor(Math.random() * cases.length)];
            const s = shuffleOpts([`${pick.b} bit`, `${pick.b * 2} bit`, `${pick.lv} bit`, `${Math.max(1, pick.b - 1)} bit`], 0);
            return { tag: '量子化bit', text: `グレースケール「${pick.lv}階調」を表すのに必要な最小の量子化ビット数は？`, ...s };
        }
        if (mode === 1) {
            const cols = [
                { hex: '#FF0000', rgb: '(255, 0, 0)', name: '赤（レッド）' },
                { hex: '#00FF00', rgb: '(0, 255, 0)', name: '緑（グリーン）' },
                { hex: '#0000FF', rgb: '(0, 0, 255)', name: '青（ブルー）' },
                { hex: '#FFFF00', rgb: '(255, 255, 0)', name: '黄（イエロー）' },
                { hex: '#00FFFF', rgb: '(0, 255, 255)', name: 'シアン（水色）' },
                { hex: '#FF00FF', rgb: '(255, 0, 255)', name: 'マゼンタ（赤紫）' },
                { hex: '#FFFFFF', rgb: '(255, 255, 255)', name: '白（ホワイト）' },
                { hex: '#000000', rgb: '(0, 0, 0)', name: '黒（ブラック）' }
            ];
            const pick = cols[Math.floor(Math.random() * cols.length)];
            const others = cols.filter(c => c.name !== pick.name).sort(() => Math.random() - 0.5).slice(0, 3).map(c => c.name);
            const s = shuffleOpts([pick.name, ...others], 0);
            return { tag: 'RGBカラー', text: `光の三原色で RGB${pick.rgb} ／ ${pick.hex} は何色？`, ...s };
        }
        if (mode === 2) {
            const ws = [1000, 2000, 4000];
            const hs = [500, 1000];
            const w = ws[Math.floor(Math.random() * ws.length)];
            const h = hs[Math.floor(Math.random() * hs.length)];
            const mb = (w * h * 3) / 1000000;
            const s = shuffleOpts([`${mb} MB`, `${mb * 2} MB`, `${mb * 8} MB`, `${(mb / 3).toFixed(1)} MB`], 0);
            return { tag: 'データ量計算', text: `横${w}×縦${h}画素・24bitフルカラー(非圧縮)のデータ量は？（1MB=100万B）`, ...s };
        }
        if (mode === 3) {
            const qs = [
                { t: '縦と横の画素数をそれぞれ1/2にすると、データ量は元の何倍？', o: ['1/4倍', '1/2倍', '1/8倍', '1/3倍'], a: 0 },
                { t: '24bitフルカラーを256階調グレー(8bit)にするとデータ量は元の何倍？', o: ['1/3倍', '1/2倍', '1/4倍', '1/8倍'], a: 0 },
                { t: '16階調(4bit)は4階調(2bit)の何倍のデータ量？', o: ['2倍', '4倍', '8倍', '12倍'], a: 0 },
                { t: '256階調(8bit)は16階調(4bit)の何倍のデータ量？', o: ['2倍', '4倍', '16倍', '8倍'], a: 0 }
            ];
            const p = qs[Math.floor(Math.random() * qs.length)];
            const s = shuffleOpts(p.o, p.a);
            return { tag: '倍率トラップ', text: p.t, ...s };
        }
        if (mode === 4) {
            const qs = [
                { t: '拡大してもジャギー（ギザギザ）が出ない形式は？', o: ['ベクタ形式', 'ラスタ形式', 'ビットマップ', 'PCM形式'], a: 0 },
                { t: '写真の保存に適した「画素の集合」で記録する形式は？', o: ['ラスタ形式', 'ベクタ形式', 'SVG形式', '数式形式'], a: 0 },
                { t: '連続した画像を格子(画素)に分ける最初のステップは？', o: ['標本化', '量子化', '符号化', '復号化'], a: 0 },
                { t: '各画素の色の濃淡を整数段階に割り当てるステップは？', o: ['量子化', '標本化', '符号化', '圧縮化'], a: 0 }
            ];
            const p = qs[Math.floor(Math.random() * qs.length)];
            const s = shuffleOpts(p.o, p.a);
            return { tag: '形式＆用語', text: p.t, ...s };
        }
        const fpsList = [24, 30, 60];
        const fps = fpsList[Math.floor(Math.random() * fpsList.length)];
        const ans = 48000 / fps;
        const s = shuffleOpts([`${ans.toLocaleString()}回`, `${(ans / 2).toLocaleString()}回`, `${(ans * 2).toLocaleString()}回`, `${(ans / 10).toLocaleString()}回`], 0);
        return { tag: '動画×音声', text: `${fps} fps の動画で 48 kHz 音声を収録するとき、1フレームあたりの標本化回数は？`, ...s };
    },

    // ⑩ 先生用『教室プロジェクター投影ライブバトル』
    projectorQuestions: [
        {
            badge: '🔥 第1問 // 2026共通テスト追試 名物トラップ',
            q: '動画の「横の画素数」と「縦の画素数」をそれぞれ半分（1/2）にすると、非圧縮データ量は元の何倍になる？',
            choices: ['A. 1/2倍（ちょうど半分）', 'B. 1/4倍（面積は半分×半分）', 'C. 1/8倍（3乗で激減）', 'D. 変わらない'],
            ans: 1,
            exp: '縦も横も半分にすると、総画素数は (1/2)×(1/2)＝<strong>1/4倍</strong>になります！共通テスト超定番！'
        },
        {
            badge: '🔥 第2問 // 階調数とビット数の引っ掛け',
            q: '総画素数が同じグレースケール画像で、「16階調」は「4階調」の何倍のデータ量になる？',
            choices: ['A. 2倍（4bit ÷ 2bit）', 'B. 4倍（16 ÷ 4）', 'C. 8倍', 'D. 12倍'],
            ans: 0,
            exp: '16階調＝4bit、4階調＝2bit！階調数ではなく<strong>ビット数</strong>で比べるので 4÷2＝<strong>2倍</strong>！'
        },
        {
            badge: '🔥 第3問 // 光の三原色（RGB 加法混色）',
            q: 'スマホ画面のRGBカラーで、赤(R)=255・緑(G)=255・青(B)=0（#FFFF00）を同時に光らせると何色に見える？',
            choices: ['A. 茶色（絵の具の記憶）', 'B. 黄色（イエロー）', 'C. 紫色（マゼンタ）', 'D. 水色（シアン）'],
            ans: 1,
            exp: '光の加法混色では <strong>赤＋緑＝黄色</strong>！インク（減法混色）との違いを頭に入れよう！'
        },
        {
            badge: '🔥 第4問 // 2025共通テスト追試 ラスタ vs ベクタ',
            q: '看板のロゴやピクトグラムを10倍に大きく引き伸ばしても、輪郭にギザギザ（ジャギー）が出ないのはどっち？',
            choices: ['A. ラスタ形式（BMP / JPEG）', 'B. ベクタ形式（SVG / 数式描画）', 'C. どちらでも必ずギザギザになる', 'D. 256階調グレースケール'],
            ans: 1,
            exp: '<strong>ベクタ形式</strong>は点や線の座標を数式で計算し直すため、何倍に拡大しても輪郭が滑らかです！'
        },
        {
            badge: '🔥 第5問 // 2026追試 問4 総合バトル',
            q: '60fps・24bit動画に対し、あ(縦横1/2)・い(30fps化)・う(256階調グレー化)で変換後が一番軽くなるのはどれ？',
            choices: ['A. あ（縦横1/2 → 1/4倍）', 'B. い（30fps化 → 1/2倍）', 'C. う（グレー化 → 1/3倍）', 'D. 3つとも同じサイズ'],
            ans: 0,
            exp: 'あ(<strong>1/4倍</strong>) ＜ う(<strong>1/3倍</strong>) ＜ い(<strong>1/2倍</strong>)！よって一番軽くなるのは「<strong>あ</strong>」！'
        }
    ]
});
window.rgbSuite = rgbSuite;

// ==================== 8. グローバルボタン結線 ====================
function bindClick(id, fn) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
}

bindClick('btn-to-title', () => { sound.playClick(); switchScreen('title'); });
bindClick('btn-start-lab', () => { sound.playShutter(); triggerFlash(); switchScreen('lab'); });
bindClick('btn-open-mock', () => rgbSuite.openMock());
bindClick('btn-title-mock', () => rgbSuite.openMock());
bindClick('btn-clear-mock', () => rgbSuite.openMock());
bindClick('btn-open-hub', () => rgbSuite.openHub());
bindClick('btn-title-redpen', () => rgbSuite.openRedPen());
bindClick('btn-clear-redpen', () => rgbSuite.openRedPen());
bindClick('btn-title-speed', () => rgbSuite.openSpeed());
bindClick('btn-clear-speed', () => rgbSuite.openSpeed());
bindClick('btn-title-wardrobe', () => rgbSuite.openWardrobe());
bindClick('btn-open-memo', () => rgbSuite.toggleScratchpad());
bindClick('btn-open-proj', () => rgbSuite.openProjector());
bindClick('btn-open-guide', openGuideModal);
bindClick('btn-clear-back', () => { sound.playClick(); switchScreen('lab'); });
bindClick('btn-toggle-bgm', () => sound.toggleBgm(document.getElementById('btn-toggle-bgm')));
bindClick('btn-toggle-se', () => sound.toggleSe(document.getElementById('btn-toggle-se')));

// 初期化
rgbSuite.syncVisuals();
updateHud();
renderStage1();
