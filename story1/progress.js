// story1/progress.js
// حفظ التطور: البيت بيفضل متطور بعد ما تقفله، والشرايح اللي لقيتها بتفضل معاك.
const KEY = 'rebooted.save.v1';

const EMPTY = { chips: 0, found: [], cleared: false };

export function loadProgress() {
    try {
        const raw = window.localStorage.getItem(KEY);
        if (!raw) return Object.assign({}, EMPTY, { found: [] });
        const data = JSON.parse(raw);
        return {
            chips: Math.max(0, Math.min(3, data.chips | 0)),
            found: Array.isArray(data.found) ? data.found.slice() : [],
            cleared: !!data.cleared,
        };
    } catch (e) {
        return Object.assign({}, EMPTY, { found: [] });
    }
}

export function saveProgress(p) {
    try {
        window.localStorage.setItem(KEY, JSON.stringify({ chips: p.chips, found: p.found, cleared: p.cleared }));
    } catch (e) {
        // التخزين ممكن يكون مقفول في المتصفح، اللعبة تكمل عادي
    }
}
