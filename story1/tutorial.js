// story1/tutorial.js
// تعليم جوه اللعب: سطر واحد بيظهر فوق الشاشة، وبيخلص لما اللاعب يعمل اللي مطلوب.
// مفيش شاشة تعليم منفصلة: التعليم بيقعد فوق اللعب نفسه ويختفي لوحده.

import { pixelPanel } from './pixel.js?v=17';

export function createTutorial(steps, options) {
    const settings = Object.assign({ hold: 0.6, fade: 0.35 }, options || {});
    const queue = steps || [];
    let index = 0;
    let stepTime = 0;
    let waited = 0;
    let alpha = 0;
    let finished = false;
    let clock = 0;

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

        get target() {
            const step = api.step;
            return step && step.target ? step.target : null;
        },

        get done() {
            return finished;
        },

        get position() {
            return { index: Math.min(index + 1, queue.length), total: queue.length };
        },

        update(dt, state) {
            clock += dt;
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
            const size = Math.round(Math.max(13, Math.min(17, H * 0.032)));

            ctx.save();
            ctx.direction = 'rtl';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.globalAlpha = alpha;

            ctx.font = '700 ' + size + 'px system-ui, sans-serif';
            const w = Math.min(Math.min(W - 32, 560), ctx.measureText(step.text).width + 40);
            const h = size + 24;
            const x = (W - w) / 2;
            const y = 12;

            pixelPanel(ctx, x, y, w, h, {
                fill: 'rgba(30, 20, 12, 0.82)',
                edge: 'rgba(240, 196, 106, 0.55)',
                glow: 'rgba(255, 220, 150, 0.25)',
            });

            ctx.fillStyle = '#f7e6bf';
            ctx.fillText(step.text, W / 2, y + h / 2 + 1);

            // دايرة حوالين الزرار اللي الخطوة بتطلبه
            if (step.target) {
                const bx = step.target === 'right' ? W - 70 : 70;
                const by = H - 62;
                const pulse = 0.65 + 0.25 * Math.sin(clock * 5);
                ctx.strokeStyle = 'rgba(240, 196, 106, ' + pulse.toFixed(2) + ')';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(bx, by, 32, 0, Math.PI * 2);
                ctx.stroke();
                ctx.fillStyle = '#f7e6bf';
                ctx.font = '700 20px system-ui, sans-serif';
                ctx.fillText(step.target === 'right' ? '▶' : '◀', bx, by + 1);
            }
            ctx.restore();
        },
    };

    return api;
}
