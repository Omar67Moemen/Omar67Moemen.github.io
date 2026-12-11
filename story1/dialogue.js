// story1/dialogue.js
// رانر حوار صغير: بيكتب السطر حرف حرف، واللاعب بيدوس عشان يكمّل.
// مفيش فيه أي كلام عن القصة، بياخد السطور من بره (شوف data.js).

const DEFAULTS = {
    speed: 42,       // حرف في الثانية
    fontSize: 16,
    lineHeight: 26,
    padding: 14,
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

export function roundedBox(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
}

export function createDialogue(options) {
    const settings = Object.assign({}, DEFAULTS, options || {});
    const lines = settings.lines || [];
    let index = -1;
    let shown = 0;
    let waited = 0;

    function next() {
        if (index + 1 >= lines.length) {
            index = lines.length;            // خلص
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

        // بيتنادى كل فريم
        update(dt) {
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

        // دوسة اللاعب: لو السطر لسه بيتكتب بيكمّله، لو خلص بينقل للي بعده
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
            const boxH = Math.max(80, Math.min(104, view.height * 0.24));
            const boxY = view.height - boxH - 18;

            ctx.save();
            ctx.direction = 'rtl';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'top';

            ctx.fillStyle = 'rgba(10, 8, 14, 0.84)';
            roundedBox(ctx, boxX, boxY, boxW, boxH, 12);
            ctx.fill();

            const name = (settings.names && settings.names[line.who]) || '';
            ctx.fillStyle = '#f0c46a';
            ctx.font = '600 13px system-ui, sans-serif';
            ctx.fillText(name, boxX + boxW - settings.padding, boxY + 12);

            ctx.fillStyle = '#f6f1e7';
            ctx.font = settings.fontSize + 'px system-ui, sans-serif';
            const rows = wrapText(ctx, text.slice(0, Math.floor(shown)), boxW - settings.padding * 2);
            for (let i = 0; i < rows.length; i++) {
                ctx.fillText(rows[i], boxX + boxW - settings.padding, boxY + 38 + i * settings.lineHeight);
            }

            if (shown >= text.length) {
                ctx.fillStyle = 'rgba(246, 241, 231, 0.55)';
                ctx.font = '12px system-ui, sans-serif';
                ctx.fillText('دوس تكمل', boxX + boxW - settings.padding, boxY + boxH - 24);
            }
            ctx.restore();
        },
    };
}
