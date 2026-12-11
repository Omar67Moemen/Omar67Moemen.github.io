// story1/progress.js
// حفظ التطور: 4 خانات حفظ، كل واحدة ليها تقدمها.
// البيت بيفضل متطور بعد ما تقفله، والشرايح اللي لقيتها بتفضل معاك.

const LEGACY = 'rebooted.save.v1';          // الحفظ القديم (قبل الخانات)
const SLOTS = 4;
const EMPTY = { chips: 0, found: [], cleared: false };

function slotKey(n) {
    return 'rebooted.slot' + n;
}

let activeSlot = 1;

function readRaw(key) {
    try {
        return window.localStorage.getItem(key);
    } catch (e) {
        return null;
    }
}

function clean(data) {
    return {
        chips: Math.max(0, Math.min(3, (data && data.chips) | 0)),
        found: data && Array.isArray(data.found) ? data.found.slice() : [],
        cleared: !!(data && data.cleared),
    };
}

// الحفظ القديم بيتنقل لخانة 1 مرة واحدة، عشان تقدمه ميتوهش
function migrate() {
    try {
        const old = window.localStorage.getItem(LEGACY);
        if (!old) return;
        if (!window.localStorage.getItem(slotKey(1))) {
            window.localStorage.setItem(slotKey(1), old);
        }
        window.localStorage.removeItem(LEGACY);
    } catch (e) {
        // التخزين مقفول: اللعبة تكمل من غير حفظ
    }
}

export function setSlot(n) {
    const num = Math.max(1, Math.min(SLOTS, (n | 0) || 1));
    activeSlot = num;
    migrate();
    return num;
}

export function currentSlot() {
    return activeSlot;
}

export function loadProgress() {
    const raw = readRaw(slotKey(activeSlot));
    if (!raw) return clean(EMPTY);
    try {
        return clean(JSON.parse(raw));
    } catch (e) {
        return clean(EMPTY);
    }
}

export function saveProgress(p) {
    try {
        window.localStorage.setItem(slotKey(activeSlot), JSON.stringify(clean(p)));
    } catch (e) {
        // التخزين ممكن يكون مقفول في المتصفح، اللعبة تكمل عادي
    }
}

// قراءة خانة معيّنة من غير ما تغيّر الخانة المختارة (للوحة اللوبي)
export function readSlot(n) {
    const raw = readRaw(slotKey(n));
    if (!raw) return { slot: n, empty: true, chips: 0, found: [], cleared: false };
    try {
        const data = clean(JSON.parse(raw));
        return { slot: n, empty: false, chips: data.chips, found: data.found, cleared: data.cleared };
    } catch (e) {
        return { slot: n, empty: true, chips: 0, found: [], cleared: false };
    }
}

export function clearSlot(n) {
    try {
        window.localStorage.removeItem(slotKey(n));
    } catch (e) {
        // مفيش حاجة نحاول تاني
    }
}

export function clearAll() {
    for (let i = 1; i <= SLOTS; i++) clearSlot(i);
    try {
        window.localStorage.removeItem(LEGACY);
    } catch (e) {
        // خلاص
    }
}

export const SLOT_COUNT = SLOTS;
