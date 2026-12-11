// story1/dialogue.js
// رانر حوار صغير: بيكتب السطر حرف حرف، واللاعب بيدوس عشان يكمّل.
// مفيش فيه أي كلام عن القصة، بياخد السطور من بره (شوف data.js).

import { pixelPanel } from './pixel.js';

const DEFAULTS = {
    speed: 42,       // حرف في الثانية
    fontSize: 17,
    lineHeight: 28,
    padding: 16,
    autoNext: 0,     // صفر = مستني ضغطة. رقم = بيكمّل لوحده بعد كذا ثانية
};

// تقطيع الكلام على سطور بعرض معيّن. بيرجّع مصفوفة سطور.
export function wrapText(ctx, text, maxWidth) {
    const words = String(text).split(' ');
    const rows = [];
    let row = '';
    for (let i = 0; i < words.length; i++) {
        const next = row ? row + ' ' + words[i] : words[i];
        if (row && ctx.measureText(next).width > maxWidth) {
            rows.push(row);
            row = words[i];
        } else {
            row = next;
        }
    }
    if (row) rows.push(row);
    return rows;
}

export function createDialogue(options) {
    const settings = Object.assign({}, DEFAULTS, options || {});
    const lines = settings.lines || [];
    let index = -1;
    let shown = 0;
    let waited = 0;
    let blink = 0;

    function next() {
        if (index + 1 >= lines.length) {
            index = lines.length;
            if (settings.onDone) settings.onDone();
            return;
        }
        index += 1;
        shown = 0;
        waited = 0;
    }

    return {
        start: next,

        get active() {
            return index >= 0 && index < lines.length;
        },

        get finished() {
            return index >= lines.length;
        },

        get current() {
            return this.active ? lines[index] : null;
        },

        update(dt) {
            blink += dt;
            if (!this.active) return;
            const full = String(lines[index].text).length;
            if (shown < full) {
                shown = Math.min(full, shown + settings.speed * dt);
                return;
            }
            if (settings.autoNext > 0) {
                waited += dt;
                if (waited >= settings.autoNext) next();
            }
        },

        advance() {
            if (!this.active) return;
            const full = String(lines[index].text).length;
            if (shown < full) {
                shown = full;
                return;
            }
            next();
        },

        draw(ctx, view) {
            if (!this.active) return;
            const line = lines[index];
            const text = String(line.text);
            const boxW = Math.min(view.width - 24, 720);
            const boxX = (view.width - boxW) / 2;
            const boxH = Math.max(84, Math.min(112, view.height * 0.26));
            const boxY = view.height - boxH - 16;

            ctx.save();
            ctx.direction = 'rtl';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'top';

            pixelPanel(ctx, boxX, boxY, boxW, boxH, {
                fill: 'rgba(14, 11, 22, 0.92)',
                edge: 'rgba(240, 196, 106, 0.8)',
            });
            // خط داخلي رفيع يدي إحساس إطار البيكسل
            ctx.fillStyle = 'rgba(240, 196, 106, 0.18)';
            ctx.fillRect(boxX + 4, boxY + 4, boxW - 8, 1);

            const name = (settings.names && settings.names[line.who]) || '';
            if (name) {
                ctx.font = '700 14px system-ui, sans-serif';
                const nameW = ctx.measureText(name).width + 20;
                pixelPanel(ctx, boxX + boxW - nameW - 8, boxY - 12, nameW, 22, {
                    fill: 'rgba(240, 196, 106, 0.95)',
                    edge: 'rgba(60, 40, 20, 0.9)',
                });
                ctx.fillStyle = '#1a1220';
                ctx.fillText(name, boxX + boxW - settings.padding + 2, boxY - 6);
            }

            ctx.fillStyle = '#f6f1e7';
            ctx.font = '500 ' + settings.fontSize + 'px system-ui, sans-serif';
            const rows = wrapText(ctx, text.slice(0, Math.floor(shown)), boxW - settings.padding * 2);
            for (let i = 0; i < rows.length; i++) {
                ctx.fillText(rows[i], boxX + boxW - settings.padding, boxY + 20 + i * settings.lineHeight);
            }

            if (shown >= text.length && settings.autoNext <= 0) {
                const a = 0.35 + 0.35 * Math.sin(blink * 4);
                ctx.fillStyle = 'rgba(246, 241, 231, ' + a.toFixed(2) + ')';
                ctx.font = '12px system-ui, sans-serif';
                ctx.fillText('دوس تكمل', boxX + boxW - settings.padding, boxY + boxH - 24);
            }
            ctx.restore();
        },
    };
}
