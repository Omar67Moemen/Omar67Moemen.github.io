// story1/dialogue.js
// رانر حوار صغير: بيكتب السطر حرف حرف، واللاعب بيدوس عشان يكمّل.
// مفيش فيه أي كلام عن القصة، بياخد السطور من بره (شوف data.js).

import { pixelPanel } from './pixel.js?v=12';

const DEFAULTS = {
    speed: 55,       // حرف في الثانية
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
            const name = (settings.names && settings.names[line.who]) || '';
            const pad = settings.padding;

            // مقاس الخط حسب الشاشة، وبعده نقيس السطور ونكبّر الصندوق على قدها
            const size = Math.round(Math.max(15, Math.min(21, view.height * 0.034)));
            const lineH = size + 11;
            // نضيّق الصندوق عن الأزرار اللي في الأركان عشان الكلام ما ييجيش تحتها
            const boxW = Math.max(300, Math.min(view.width - 392, 760));

            ctx.save();
            ctx.direction = 'rtl';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'top';
            ctx.font = '500 ' + size + 'px system-ui, sans-serif';

            const full = text.length;
            const typed = text.slice(0, Math.floor(shown));
            const rows = wrapText(ctx, typed, boxW - pad * 2);
            const done = shown >= full;
            const showHint = done && settings.autoNext <= 0;
            const hintH = showHint ? 18 : 0;
            const boxH = pad + rows.length * lineH + hintH + pad - 4;
            const boxX = (view.width - boxW) / 2;
            const boxY = view.height - boxH - 14;   // تحت خالص، بين الأزرار

            pixelPanel(ctx, boxX, boxY, boxW, boxH, {
                fill: 'rgba(14, 11, 22, 0.94)',
                edge: 'rgba(240, 196, 106, 0.85)',
            });
            ctx.fillStyle = 'rgba(240, 196, 106, 0.16)';
            ctx.fillRect(boxX + 4, boxY + 4, boxW - 8, 1);

            if (name) {
                ctx.font = '700 ' + Math.round(size * 0.78) + 'px system-ui, sans-serif';
                const nameW = ctx.measureText(name).width + 22;
                const plateY = boxY - Math.round(size * 1.05);
                pixelPanel(ctx, boxX + boxW - nameW - 8, plateY, nameW, Math.round(size * 1.15), {
                    fill: 'rgba(240, 196, 106, 0.97)',
                    edge: 'rgba(60, 40, 20, 0.9)',
                });
                ctx.fillStyle = '#1a1220';
                ctx.textAlign = 'center';
                ctx.fillText(name, boxX + boxW - 8 - nameW / 2, plateY + Math.round(size * 0.22));
                ctx.textAlign = 'right';
            }

            ctx.fillStyle = '#f6f1e7';
            ctx.font = '500 ' + size + 'px system-ui, sans-serif';
            for (let i = 0; i < rows.length; i++) {
                ctx.fillText(rows[i], boxX + boxW - pad, boxY + pad - 2 + i * lineH);
            }

            if (showHint) {
                const a = 0.35 + 0.35 * Math.sin(blink * 4);
                ctx.fillStyle = 'rgba(246, 241, 231, ' + a.toFixed(2) + ')';
                ctx.font = '13px system-ui, sans-serif';
                ctx.fillText('دوس تكمل', boxX + boxW - pad, boxY + boxH - 20);
            }
            ctx.restore();
        },
    };
}
