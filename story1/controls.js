// story1/controls.js
// تخصيص الأزرار: مكان وحجم العجلة والنط والضرب والوقفة.
// بيتحفظ على الجهاز نفسه (مش مع الخانة)، وفيه رجوع للافتراضي.

const KEY = 'rebooted.controls.v1';

export const DEFAULTS = {
    wheel: { x: 0.115, y: 0.80, size: 126, min: 84, max: 180 },
    jump: { x: 0.845, y: 0.80, size: 84, min: 52, max: 140 },
    hit: { x: 0.945, y: 0.80, size: 84, min: 52, max: 140 },
    pause: { x: 0.965, y: 0.14, size: 46, min: 34, max: 90 },
};

const IDS = { wheel: 'wheel', jump: 'btn-jump', hit: 'btn-hit', pause: 'btn-pause' };
const LABELS = { wheel: 'العجلة', jump: 'نط', hit: 'ضرب', pause: 'وقفة' };

export function loadControls() {
    const out = {};
    let saved = null;
    try {
        const raw = window.localStorage.getItem(KEY);
        if (raw) saved = JSON.parse(raw);
    } catch (e) {
        saved = null;
    }
    for (const k in DEFAULTS) {
        const d = DEFAULTS[k];
        const s = saved && saved[k] ? saved[k] : null;
        out[k] = {
            x: s && typeof s.x === 'number' ? Math.max(0.03, Math.min(0.97, s.x)) : d.x,
            y: s && typeof s.y === 'number' ? Math.max(0.04, Math.min(0.96, s.y)) : d.y,
            size: s && typeof s.size === 'number' ? Math.max(d.min, Math.min(d.max, s.size)) : d.size,
            min: d.min,
            max: d.max,
        };
    }
    return out;
}

export function saveControls(cfg) {
    try {
        const out = {};
        for (const k in cfg) out[k] = { x: cfg[k].x, y: cfg[k].y, size: cfg[k].size };
        window.localStorage.setItem(KEY, JSON.stringify(out));
    } catch (e) {
        // مش مشكلة: التخصيص بيفضل للجلسة
    }
}

export function applyControls(cfg) {
    for (const k in IDS) {
        const el = document.getElementById(IDS[k]);
        if (!el) continue;
        const c = cfg[k];
        el.style.position = 'absolute';
        el.style.left = (c.x * 100).toFixed(2) + '%';
        el.style.top = (c.y * 100).toFixed(2) + '%';
        el.style.right = 'auto';
        el.style.bottom = 'auto';
        el.style.transform = 'translate(-50%, -50%)';
        el.style.width = c.size + 'px';
        el.style.height = c.size + 'px';
        if (k !== 'pause') {
            const knob = el.querySelector('.knob');
            if (knob) {
                const kk = Math.round(c.size * 0.49);
                knob.style.width = kk + 'px';
                knob.style.height = kk + 'px';
                knob.style.margin = (-kk / 2) + 'px 0 0 ' + (-kk / 2) + 'px';
            }
        }
    }
}

// محرر: شبح لكل زرار + شبح صندوق الكلام، تسحب وتحط الحجم
export function openEditor(opts) {
    const o = opts || {};
    let cfg = loadControls();
    let selected = 'wheel';

    const layer = document.createElement('div');
    layer.id = 'ctrl-editor';
    layer.innerHTML =
        '<div class="ce-bar">' +
        '  <span class="ce-title">ظبط الأزرار: اسحب الزرار لمكانه، والحجم من الشريط</span>' +
        '  <span class="ce-actions">' +
        '    <button id="ce-reset" type="button">رجوع للافتراضي</button>' +
        '    <button id="ce-done" type="button" class="primary">خلص</button>' +
        '  </span>' +
        '</div>' +
        '<input id="ce-size" type="range" min="52" max="180" value="126">' +
        '<div class="ce-ghost-box">صندوق الكلام</div>' +
        '<div class="ce-hint">اسحب أي زرار، دوس عليه تختاره، وبعدين ظبط حجمه</div>';

    document.body.appendChild(layer);

    const sizeEl = layer.querySelector('#ce-size');
    const ghostBox = layer.querySelector('.ce-ghost-box');
    const nodes = {};

    for (const k in IDS) {
        const n = document.createElement('div');
        n.className = 'ce-node' + (k === 'pause' ? ' small' : '');
        n.dataset.key = k;
        n.innerHTML = '<span>' + LABELS[k] + '</span>';
        layer.appendChild(n);
        nodes[k] = n;
    }

    function layout() {
        const W = window.innerWidth;
        const H = window.innerHeight;
        for (const k in nodes) {
            const c = cfg[k];
            const n = nodes[k];
            n.style.left = (c.x * 100).toFixed(2) + '%';
            n.style.top = (c.y * 100).toFixed(2) + '%';
            n.style.width = c.size + 'px';
            n.style.height = c.size + 'px';
            n.classList.toggle('sel', k === selected);
        }
        const boxW = Math.max(220, Math.min(W - 392, 760));
        ghostBox.style.width = boxW + 'px';
        ghostBox.style.left = ((W - boxW) / 2) + 'px';
        sizeEl.min = String(cfg[selected].min);
        sizeEl.max = String(cfg[selected].max);
        sizeEl.value = String(cfg[selected].size);
    }

    function pick(k) {
        selected = k;
        layout();
    }

    let dragKey = null;
    let dragOff = { x: 0, y: 0 };

    function down(e) {
        const n = e.currentTarget;
        const k = n.dataset.key;
        pick(k);
        const r = n.getBoundingClientRect();
        dragKey = k;
        dragOff.x = e.clientX - (r.left + r.width / 2);
        dragOff.y = e.clientY - (r.top + r.height / 2);
        n.setPointerCapture && n.setPointerCapture(e.pointerId);
        e.preventDefault();
    }

    function move(e) {
        if (!dragKey) return;
        const W = window.innerWidth;
        const H = window.innerHeight;
        const x = (e.clientX - dragOff.x) / W;
        const y = (e.clientY - dragOff.y) / H;
        cfg[dragKey].x = Math.max(0.03, Math.min(0.97, x));
        cfg[dragKey].y = Math.max(0.10, Math.min(0.94, y));
        layout();
        e.preventDefault();
    }

    function up() {
        if (!dragKey) return;
        dragKey = null;
        saveControls(cfg);
    }

    for (const k in nodes) {
        nodes[k].addEventListener('pointerdown', down);
        nodes[k].addEventListener('pointermove', move);
        nodes[k].addEventListener('pointerup', up);
        nodes[k].addEventListener('pointercancel', up);
    }

    sizeEl.addEventListener('input', function () {
        cfg[selected].size = Number(sizeEl.value) || cfg[selected].size;
        layout();
    });
    sizeEl.addEventListener('change', function () { saveControls(cfg); });

    layer.querySelector('#ce-reset').addEventListener('click', function () {
        cfg = loadControls();
        for (const k in DEFAULTS) {
            cfg[k] = { x: DEFAULTS[k].x, y: DEFAULTS[k].y, size: DEFAULTS[k].size, min: DEFAULTS[k].min, max: DEFAULTS[k].max };
        }
        saveControls(cfg);
        layout();
    });

    layer.querySelector('#ce-done').addEventListener('click', function () {
        saveControls(cfg);
        applyControls(cfg);
        layer.remove();
        window.removeEventListener('resize', layout);
        if (o.onClose) o.onClose(cfg);
    });

    window.addEventListener('resize', layout);
    layout();
    return { get config() { return cfg; } };
}
