// story1/tutorial.js
// تعليم جوه اللعب: سطر واحد بيظهر فوق الشاشة وقت المطاردة، وبيخلص لما اللاعب يعمل اللي مطلوب.
// مفيش شاشة تعليم منفصلة: التعليم بيقعد فوق اللعب نفسه ويختفي لوحده.

import { roundedBox } from './dialogue.js';

export function createTutorial(steps, options) {
    const settings = Object.assign({ hold: 0.6, fade: 0.35 }, options || {});
    const queue = steps || [];
    let index = 0;
    let stepTime = 0;
    let waited = 0;
    let alpha = 0;
    let finished = false;

    const api = {
        start() {
            index = 0;
            stepTime = 0;
            waited = 0;
            alpha = 0;
            finished = queue.length === 0;
        },

        get step() {
            return index < queue.length ? queue[index] : null;
        },

        // 'left' أو 'right' أو null: الزرار اللي الخطوة بتطلب من اللاعب يدوسه
        get target() {
            const step = api.step;
            return step && step.target ? step.target : null;
        },

        get done() {
            return finished;
        },

        // رقم الخطوة الحالية من الإجمالي، للعرض في أي واجهة
        get position() {
            return { index: Math.min(index + 1, queue.length), total: queue.length };
        },

        // state: { input, elapsed, turns, player, enemy, hp }
        update(dt, state) {
            if (finished) return;
            const step = queue[index];
            if (!step) {
                finished = true;
                return;
            }
            stepTime += dt;
            alpha = Math.min(1, alpha + dt / settings.fade);

            let ok;
            if (step.done) {
                ok = !!step.done(state);
                // لو اللاعب ما عملش اللي مطلوب، الخطوة بتعدّي بعد مدة عشان ما تعلقش
                if (!ok && step.maxSeconds && stepTime >= step.maxSeconds) ok = true;
            } else {
                ok = stepTime >= (step.seconds || 0);
            }

            if (ok) waited += dt;
            if (waited >= (step.hold === undefined ? settings.hold : step.hold)) {
                index += 1;
                stepTime = 0;
                waited = 0;
                if (index >= queue.length) finished = true;
            }
        },

        draw(ctx, view) {
            const step = api.step;
            if (!step || finished) return;
            const W = view.width;
            const H = view.height;
            const size = Math.round(Math.max(12, Math.min(15, H * 0.03)));

            ctx.save();
            ctx.direction = 'rtl';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.globalAlpha = alpha;

            ctx.font = '600 ' + size + 'px system-ui, sans-serif';
            const w = Math.min(Math.min(W - 32, 520), ctx.measureText(step.text).width + 36);
            const h = size + 24;
            const x = (W - w) / 2;
            const y = 12;

            ctx.fillStyle = 'rgba(240, 196, 106, 0.16)';
            roundedBox(ctx, x, y, w, h, h / 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(240, 196, 106, 0.55)';
            ctx.lineWidth = 1;
            roundedBox(ctx, x, y, w, h, h / 2);
            ctx.stroke();

            ctx.fillStyle = '#f7e6bf';
            ctx.fillText(step.text, W / 2, y + h / 2 + 1);

            // دايرة حوالين الزرار اللي الخطوة بتطلبه
            if (step.target) {
                const bx = step.target === 'right' ? W - 70 : 70;
                const by = H - 62;
                ctx.strokeStyle = 'rgba(240, 196, 106, 0.9)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(bx, by, 30, 0, Math.PI * 2);
                ctx.stroke();
                ctx.fillStyle = '#f7e6bf';
                ctx.font = '600 20px system-ui, sans-serif';
                ctx.fillText(step.target === 'right' ? '▶' : '◀', bx, by + 1);
            }
            ctx.restore();
        },
    };

    return api;
}
