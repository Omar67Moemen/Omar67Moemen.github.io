// story1/triggers.js
// ترجرز بتشتغل مرة واحدة: "بعد كام ثانية" أو "لما الشرط يتحقق".
// الفايدة إن منطق المشهد يبقى سطور صغيرة مقروءة بدل شروط متكررة في كل فريم.

export function createTriggers() {
    let items = [];

    const api = {
        // when: دالة بتاخد dt وبترجّع true لما الوقت يبقى مناسب
        add(id, when, run) {
            items.push({ id: id, when: when, run: run, fired: false });
            return api;
        },

        // بعد كام ثانية من لحظة التسجيل
        after(id, seconds, run) {
            let elapsed = 0;
            return api.add(id, function (dt) {
                elapsed += dt;
                return elapsed >= seconds;
            }, run);
        },

        // لما الشرط يبقى true
        when(id, condition, run) {
            return api.add(id, function () {
                return condition();
            }, run);
        },

        update(dt) {
            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                if (item.fired) continue;
                if (item.when(dt)) {
                    item.fired = true;
                    item.run();
                }
            }
        },

        // بيتنادى لما المشهد ينقل لمرحلة جديدة
        clear() {
            items = [];
        },

        has(id) {
            for (let i = 0; i < items.length; i++) {
                if (items[i].id === id && items[i].fired) return true;
            }
            return false;
        },
    };

    return api;
}
