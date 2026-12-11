// story1/lobby.js
// اللوبي: العب، 4 خانات حفظ، والإعدادات. بيشتغل فوق الكانفس بالـDOM.

import { readSlot, clearSlot, clearAll, SLOT_COUNT, setSlot, currentSlot } from './progress.js?v=7';

const SETTINGS_KEY = 'rebooted.settings.v1';

export function loadSettings() {
    let s = { pads: true };
    try {
        const raw = window.localStorage.getItem(SETTINGS_KEY);
        if (raw) {
            const data = JSON.parse(raw);
            s.pads = data.pads !== false;
        }
    } catch (e) {
        // الافتراضي كفاية
    }
    return s;
}

export function saveSettings(s) {
    try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ pads: s.pads !== false }));
    } catch (e) {
        // مفيش حفظ، الإعداد بيفضل للجلسة دي بس
    }
}

function slotStatus(info) {
    if (info.empty) return 'فاضية · ابدأ من الأول';
    if (info.cleared) return 'البيت متطوّر · خلّصت المشهد';
    if (info.chips > 0) return 'شرايح ' + info.chips + '/3 · لسه في النص';
    return 'بدأت · مفيش شرايح';
}

function pips(n) {
    let out = '';
    for (let i = 0; i < 3; i++) out += '<i class="pip' + (i < n ? ' on' : '') + '"></i>';
    return out;
}

export function createLobby(opts) {
    const onStart = opts.onStart;
    const root = document.getElementById('lobby');
    const slotsEl = document.getElementById('slots');
    const settingsEl = document.getElementById('settings');
    const playBtn = document.getElementById('btn-play');
    const settingsBtn = document.getElementById('btn-settings');
    const backBtn = document.getElementById('btn-settings-back');
    const padsBox = document.getElementById('set-pads');
    const wipeSlotBtn = document.getElementById('set-wipe-slot');
    const wipeAllBtn = document.getElementById('set-wipe-all');
    const slotLabel = document.getElementById('set-slot-label');

    let settings = loadSettings();
    let selected = currentSlot();

    function applySettings() {
        document.body.classList.toggle('no-pads', !settings.pads);
        padsBox.checked = settings.pads;
        saveSettings(settings);
    }

    function renderSlots() {
        slotsEl.innerHTML = '';
        for (let i = 1; i <= SLOT_COUNT; i++) {
            const info = readSlot(i);
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'slot' + (i === selected ? ' sel' : '');
            card.dataset.slot = String(i);
            card.innerHTML =
                '<span class="slot-num">خانة ' + i + '</span>' +
                '<span class="slot-pips">' + pips(info.chips) + '</span>' +
                '<span class="slot-state">' + slotStatus(info) + '</span>';
            card.addEventListener('click', function () {
                selected = i;
                renderSlots();
            });
            slotsEl.appendChild(card);
        }
        if (slotLabel) slotLabel.textContent = 'خانة ' + selected;
    }

    function showSettings(on) {
        settingsEl.classList.toggle('hidden', !on);
        if (on) renderSlots();
    }

    playBtn.addEventListener('click', function () {
        setSlot(selected);
        root.classList.add('hidden');
        document.body.classList.add('playing');
        onStart(selected);
    });

    settingsBtn.addEventListener('click', function () { showSettings(true); });
    backBtn.addEventListener('click', function () { showSettings(false); });

    padsBox.addEventListener('change', function () {
        settings.pads = padsBox.checked;
        applySettings();
    });

    // المسح بدوسة تانية: أول دوسة بتسلّح الزرار، والتانية بتنفّذ
    function armed(btn, label, action) {
        let timer = null;
        btn.addEventListener('click', function () {
            if (btn.dataset.armed === '1') {
                btn.dataset.armed = '0';
                btn.textContent = label;
                action();
                renderSlots();
                return;
            }
            btn.dataset.armed = '1';
            btn.textContent = 'متأكد؟ دوس تاني';
            clearTimeout(timer);
            timer = setTimeout(function () {
                btn.dataset.armed = '0';
                btn.textContent = label;
            }, 4000);
        });
    }

    armed(wipeSlotBtn, 'امسح تقدم الخانة', function () { clearSlot(selected); });
    armed(wipeAllBtn, 'امسح كل التقدم', function () { clearAll(); });

    applySettings();
    renderSlots();

    return {
        show: function () {
            root.classList.remove('hidden');
            document.body.classList.remove('playing');
            showSettings(false);
            renderSlots();
        },
        hide: function () {
            root.classList.add('hidden');
            document.body.classList.add('playing');
        },
    };
}
