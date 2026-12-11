// story1/pixel.js
// كل الرسم هنا بيكسل آرت 16-بت: بنرسم على شاشة داخلية صغيرة (216 بكسل طول)،
// بألوان محدودة، وبعدين نكبّرها من غير تنعيم، فالبكسل يبقى مربعات واضحة زي SNES.
// الأوضة بترسم مرة واحدة على خلفية كبيرة، وكل فريم بناخد الجزء اللي الكاميرا شايفاه بس،
// عشان يفضل 60 فريم على الموبايل.

// مقاس الرسم: 1.5 يعني البكسل بقى أصغر مرة ونص، فبقى في مساحة لتفاصيل أكتر.
// كل رسم الأوضة مكتوب بوحدات قديمة، وبنكبّره هنا مرة واحدة وقت الرسم.
export const ART = 1.5;

const SCALED_ARGS = {
    fillRect: [0, 1, 2, 3], strokeRect: [0, 1, 2, 3], clearRect: [0, 1, 2, 3],
    moveTo: [0, 1], lineTo: [0, 1], arc: [0, 1, 2], ellipse: [0, 1, 2, 3],
    createLinearGradient: [0, 1, 2, 3], createRadialGradient: [0, 1, 2, 3, 4, 5],
    drawImage: [1, 2],
};

function scaledCtx(ctx, k) {
    return new Proxy(ctx, {
        get: function (target, prop) {
            const value = target[prop];
            if (typeof value !== 'function') return value;
            const idx = SCALED_ARGS[prop];
            if (!idx) return value.bind(target);
            return function () {
                const args = Array.prototype.slice.call(arguments);
                for (let i = 0; i < idx.length; i++) {
                    const n = idx[i];
                    if (typeof args[n] === 'number') args[n] = args[n] * k;
                }
                return value.apply(target, args);
            };
        },
        set: function (target, prop, value) {
            target[prop] = value;
            return true;
        },
    });
}

export { drawArthur, drawWilliam, drawSalem } from './sprites.js?v=13';

export const PALETTE = {
    k: '#0d0a12', K: '#171225', w: '#f4ece0', W: '#cfc6b8',
    s: '#e9b78d', S: '#cd8f66', d: '#9c6748', D: '#6f4630',
    h: '#3a2a3f', H: '#54406b',
    b: '#5c93bc', B: '#3c6689', c: '#284d6d',
    j: '#4c5876', J: '#333d54',
    r: '#e8433f', R: '#8c1f24',
    a: '#f3c86e', A: '#c68d3b',
    m: '#aab6c4', M: '#6a7686', n: '#3f4756',
    v: '#5f9c5a', V: '#3d6b3f',
    t: '#7d5537', T: '#573a25', u: '#38261d',
    g: '#221c2b', G: '#2f2739', N: '#3f3549',
    p: '#6c4f7c', P: '#48335b',
    e: '#86d7ea', E: '#2f617b', o: '#ff9d3d',
};

// ---------- أدوات الرسم ----------

export function createBuffer(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return canvas;
}

export function drawMap(ctx, rows, x, y, flip) {
    const px = Math.round(x);
    const py = Math.round(y);
    for (let row = 0; row < rows.length; row++) {
        const line = rows[row];
        for (let col = 0; col < line.length; col++) {
            const ch = line[col];
            if (ch === '.') continue;
            const color = PALETTE[ch];
            if (!color) continue;
            ctx.fillStyle = color;
            ctx.fillRect(flip ? px + (line.length - 1 - col) : px + col, py + row, 1, 1);
        }
    }
}

// تكبير الشاشة الصغيرة على الشاشة من غير تنعيم
export function blit(ctx, buffer, view) {
    ctx.imageSmoothingEnabled = true;
    const scale = Math.min(view.width / buffer.width, view.height / buffer.height);
    const w = buffer.width * scale;
    const h = buffer.height * scale;
    const x = Math.round((view.width - w) / 2);
    const y = Math.round((view.height - h) / 2);
    ctx.fillStyle = '#0b0910';
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.drawImage(buffer, 0, 0, buffer.width, buffer.height, x, y, Math.round(w), Math.round(h));
    return { x: x, y: y, width: Math.round(w), height: Math.round(h), scale: scale };
}

// ---------- رسم الأوضة ----------

function roundRect(ctx, x, y, w, h, r) {
    // بنستخدم arc و lineTo بس، عشان الـ proxy بيكبّر إحداثياتهم (quadraticCurveTo مش متظبط)
    const rr = Math.max(0.001, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    const x2 = x + w, y2 = y + h;
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x2 - rr, y);
    ctx.arc(x2 - rr, y + rr, rr, -Math.PI / 2, 0);
    ctx.lineTo(x2, y2 - rr);
    ctx.arc(x2 - rr, y2 - rr, rr, 0, Math.PI / 2);
    ctx.lineTo(x + rr, y2);
    ctx.arc(x + rr, y2 - rr, rr, Math.PI / 2, Math.PI);
    ctx.lineTo(x, y + rr);
    ctx.arc(x + rr, y + rr, rr, Math.PI, Math.PI * 1.5);
    ctx.closePath();
}

function px(ctx, x, y, w, h, color) {
    // مستطيل بحواف ناعمة: الحواف الحادة هي اللي بتخلي الشكل "بيكسل"
    ctx.fillStyle = color;
    const r = Math.min(0.45, Math.abs(w) / 2, Math.abs(h) / 2);
    if (r > 0.12) {
        roundRect(ctx, x, y, w, h, r);
        ctx.fill();
    } else {
        ctx.fillRect(x, y, w, h);
    }
}

function seeded(seed) {
    let s = seed;
    return function () {
        s = (s * 1103515245 + 12345) & 0x7fffffff;
        return s / 0x7fffffff;
    };
}

function shadow(ctx, cx, floorY, w, h) {
    const g = ctx.createRadialGradient(cx, floorY, 1, cx, floorY, w / 2);
    g.addColorStop(0, 'rgba(5, 4, 9, 0.6)');
    g.addColorStop(1, 'rgba(5, 4, 9, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - w / 2, floorY - (h || 4), w, (h || 4) * 2);
}

function drawWall(ctx, worldW, floorY) {
    const wainTop = floorY - 40;
    // الحيطة بدرجات ناعمة: غامقة فوق، وأفتح عند الأرض (مش مربعات لون واحد)
    const g = ctx.createLinearGradient(0, 0, 0, floorY);
    g.addColorStop(0, '#171122');
    g.addColorStop(0.42, '#221a2e');
    g.addColorStop(0.80, '#2a2035');
    g.addColorStop(1, '#2e2439');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, worldW, floorY);

    // بانلات الحيطة: فواصل رأسية رفيعة بلمعة خفيفة على الحرف
    for (let x = 0; x < worldW; x += 34) {
        ctx.fillStyle = 'rgba(9, 7, 15, 0.30)';
        ctx.fillRect(x, 12, 0.7, floorY - 12);
        ctx.fillStyle = 'rgba(158, 146, 186, 0.055)';
        ctx.fillRect(x + 0.7, 12, 0.5, floorY - 12);
    }
    // ظل ناعم تحت السقف مباشرة
    const top = ctx.createLinearGradient(0, 0, 0, 26);
    top.addColorStop(0, 'rgba(7, 5, 12, 0.55)');
    top.addColorStop(1, 'rgba(7, 5, 12, 0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, worldW, 26);

    // وزرة خشب (wainscot) بدرجات
    const wg = ctx.createLinearGradient(0, wainTop, 0, floorY);
    wg.addColorStop(0, '#3a2a3a');
    wg.addColorStop(0.55, '#2b2030');
    wg.addColorStop(1, '#1d1626');
    ctx.fillStyle = wg;
    ctx.fillRect(0, wainTop, worldW, 40);
    // ألواح الوزرة
    for (let x = 0; x < worldW; x += 24) {
        ctx.fillStyle = 'rgba(9, 6, 13, 0.26)';
        ctx.fillRect(x, wainTop + 1, 0.6, 38);
        ctx.fillStyle = 'rgba(190, 170, 200, 0.045)';
        ctx.fillRect(x + 0.6, wainTop + 1, 0.4, 38);
    }
    // حرف الوزرة العلوي: خط نور رفيع
    ctx.fillStyle = 'rgba(226, 206, 232, 0.14)';
    ctx.fillRect(0, wainTop - 0.9, worldW, 0.9);
    ctx.fillStyle = 'rgba(9, 6, 13, 0.55)';
    ctx.fillRect(0, wainTop, worldW, 0.8);
    // قاعدة تحت
    ctx.fillStyle = '#100b14';
    ctx.fillRect(0, floorY - 2.6, worldW, 2.6);
    ctx.fillStyle = 'rgba(180, 150, 190, 0.08)';
    ctx.fillRect(0, floorY - 3.2, worldW, 0.6);
}

function drawCeiling(ctx, worldW, floorY) {
    // سقف بدرجات + عوارض ناعمة
    const g = ctx.createLinearGradient(0, 0, 0, 16);
    g.addColorStop(0, '#1d1726');
    g.addColorStop(1, '#120e1a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, worldW, 16);
    for (let x = 0; x < worldW; x += 64) {
        const bg = ctx.createLinearGradient(x, 0, x + 3.2, 0);
        bg.addColorStop(0, '#2b2233');
        bg.addColorStop(0.5, '#3a2e46');
        bg.addColorStop(1, '#231b2b');
        ctx.fillStyle = bg;
        ctx.fillRect(x, 0, 3.2, 14);
    }
    // ماسورة رفيعة على السقف
    ctx.fillStyle = '#3a2f44';
    ctx.fillRect(0, 13.2, worldW, 1.6);
    ctx.fillStyle = 'rgba(200, 190, 220, 0.10)';
    ctx.fillRect(0, 13.2, worldW, 0.5);
    // ظل ناعم تحت السقف
    const sh = ctx.createLinearGradient(0, 14.8, 0, 30);
    sh.addColorStop(0, 'rgba(6, 4, 10, 0.45)');
    sh.addColorStop(1, 'rgba(6, 4, 10, 0)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, 14.8, worldW, 16);
}

function drawFloor(ctx, worldW, floorY, H) {
    const fh = H - floorY;
    // الأرض: خشب بدرجات، غامق عند الحيطة وأفتح قدام
    const g = ctx.createLinearGradient(0, floorY, 0, H);
    g.addColorStop(0, '#2b1e18');
    g.addColorStop(0.45, '#38271d');
    g.addColorStop(1, '#241812');
    ctx.fillStyle = g;
    ctx.fillRect(0, floorY, worldW, fh);

    // ألواح بمنظور: صفوف بتوسع كل ما تقرب، وحوافها خطوط ناعمة
    const rows = 9;
    let y = floorY;
    for (let i = 0; i < rows; i++) {
        const k = i / rows;
        const hRow = 1.6 + k * 4.2;
        // لمعة عريضة على الصف
        const rg = ctx.createLinearGradient(0, y, 0, y + hRow);
        rg.addColorStop(0, 'rgba(190, 140, 96, ' + (0.05 + k * 0.07).toFixed(3) + ')');
        rg.addColorStop(1, 'rgba(120, 80, 52, ' + (0.02 + k * 0.03).toFixed(3) + ')');
        ctx.fillStyle = rg;
        ctx.fillRect(0, y, worldW, hRow);
        // خط بين الصفوف
        ctx.fillStyle = 'rgba(10, 7, 12, ' + (0.16 + k * 0.10).toFixed(3) + ')';
        ctx.fillRect(0, y + hRow, worldW, 0.5 + k * 0.4);
        y += hRow + 0.5 + k * 0.4;
    }
    // وصلات الألواح الرأسية
    const rnd = seeded(21);
    for (let i = 0; i < 60; i++) {
        const x = rnd() * worldW;
        const y0 = floorY + rnd() * fh;
        ctx.fillStyle = 'rgba(10, 7, 12, 0.13)';
        ctx.fillRect(x, y0, 0.5, 2 + rnd() * 3);
    }
    // خط التقاء الحيطة بالأرض
    ctx.fillStyle = 'rgba(6, 4, 10, 0.85)';
    ctx.fillRect(0, floorY - 0.4, worldW, 1);
    // انعكاس بارد من الشباك على الأرض (لمعة عريضة)
    const cool = ctx.createLinearGradient(0, floorY, 0, H);
    cool.addColorStop(0, 'rgba(120, 180, 225, 0.07)');
    cool.addColorStop(1, 'rgba(120, 180, 225, 0)');
    ctx.fillStyle = cool;
    ctx.fillRect(0, floorY, worldW, fh);
}

function drawWallProps(ctx, floorY) {
    // مشعاع تحت الشباك
    const rx = 240;
    px(ctx, rx - 16, floorY - 18, 32, 13, '#4a4050');
    px(ctx, rx - 16, floorY - 18, 32, 1, '#6a5f70');
    for (let i = 0; i < 7; i++) px(ctx, rx - 14 + i * 4, floorY - 16, 2, 10, '#39303f');
    px(ctx, rx - 16, floorY - 6, 32, 1, '#241d2a');
    px(ctx, rx - 14, floorY - 5, 2, 5, '#2c2434');
    px(ctx, rx + 12, floorY - 5, 2, 5, '#2c2434');

    // رف حيطة صغير بحلل
    px(ctx, 520, floorY - 84, 26, 2, '#4a3a2c');
    px(ctx, 520, floorY - 82, 26, 1, '#241a14');
    px(ctx, 523, floorY - 90, 6, 6, '#6d7f5a');
    px(ctx, 524, floorY - 89, 4, 2, '#8fa877');
    px(ctx, 532, floorY - 88, 5, 4, '#7a5a4a');
    px(ctx, 539, floorY - 92, 4, 8, '#556b7a');

    // بيت عنكبوت في الركن
    px(ctx, 4, 14, 1, 10, 'rgba(200, 195, 210, 0.10)');
    px(ctx, 4, 14, 12, 1, 'rgba(200, 195, 210, 0.10)');
    px(ctx, 6, 16, 7, 1, 'rgba(200, 195, 210, 0.07)');
    px(ctx, 9, 18, 4, 1, 'rgba(200, 195, 210, 0.06)');

    // براويز صغيرة في الفراغ
    px(ctx, 930, floorY - 96, 13, 15, '#3a2c22');
    px(ctx, 931, floorY - 95, 11, 13, '#243044');
    px(ctx, 933, floorY - 92, 7, 7, 'rgba(200, 190, 170, 0.55)');
    px(ctx, 906, floorY - 88, 10, 11, '#3a2c22');
    px(ctx, 907, floorY - 87, 8, 9, '#2a2436');
    px(ctx, 908, floorY - 85, 6, 4, 'rgba(230, 200, 150, 0.45)');
    // رف تاني بحاجات
    px(ctx, 744, floorY - 72, 22, 2, '#4a3a2c');
    px(ctx, 746, floorY - 78, 4, 6, '#7a5a4a');
    px(ctx, 752, floorY - 76, 3, 4, '#5b6b7a');
    px(ctx, 757, floorY - 80, 5, 8, '#6d7f5a');
    // شق في الحيطة
    px(ctx, 880, floorY - 100, 1, 22, 'rgba(12, 9, 16, 0.35)');
    px(ctx, 881, floorY - 78, 1, 10, 'rgba(12, 9, 16, 0.25)');
}


function drawWindow(ctx, x, floorY, stage) {
    const st = stage | 0;
    // شباك كبير على مدينة 2040: البرج البعيد، أبراج، بوردات نيون، ومسارات طيران
    const w = 132;
    const h = 74;
    const top = floorY - 118;
    const left = x - w / 2;
    const glassL = left + 3;
    const glassT = top + 3;
    const glassW = w - 6;
    const glassH = h - 6;

    // هالة النور اللي طالعة من الشباك للحيطة
    const glowA = st >= 2 ? 0.34 : (st >= 1 ? 0.26 : 0.16);
    const glow = ctx.createRadialGradient(x, top + h / 2, 10, x, top + h / 2, 170);
    glow.addColorStop(0, 'rgba(120, 180, 235, ' + glowA.toFixed(2) + ')');
    glow.addColorStop(0.55, 'rgba(110, 160, 225, 0.10)');
    glow.addColorStop(1, 'rgba(110, 160, 225, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(left - 170, top - 120, w + 340, h + 240);

    // إطار معدني بحواف مدورة ودرجات
    const fg = ctx.createLinearGradient(0, top - 6, 0, top + h + 6);
    fg.addColorStop(0, '#2c2436');
    fg.addColorStop(0.5, '#1b1622');
    fg.addColorStop(1, '#2a2133');
    roundRect(ctx, left - 6, top - 6, w + 12, h + 12, 2.5);
    ctx.fillStyle = fg;
    ctx.fill();
    // حرف الإطار: خط نور بارد من فوق
    ctx.strokeStyle = 'rgba(150, 200, 240, 0.22)';
    ctx.lineWidth = 0.6;
    roundRect(ctx, left - 6, top - 6, w + 12, h + 12, 2.5);
    ctx.stroke();
    // حشوة داخلية
    roundRect(ctx, left - 2, top - 2, w + 4, h + 4, 1.6);
    ctx.fillStyle = '#0e1119';
    ctx.fill();

    // سما المدينة: من بنفسجي غامق فوق لبرتقالي/تركوازي عند الأفق (تدرّج ناعم مش شرايط)
    const skyK = st >= 2 ? 1.35 : (st >= 1 ? 1.0 : 0.72);
    const sky = ctx.createLinearGradient(0, glassT, 0, glassT + glassH);
    sky.addColorStop(0, 'rgb(' + Math.round(26 * skyK) + ',' + Math.round(20 * skyK) + ',' + Math.round(54 * skyK) + ')');
    sky.addColorStop(0.45, 'rgb(' + Math.round(58 * skyK) + ',' + Math.round(42 * skyK) + ',' + Math.round(82 * skyK) + ')');
    sky.addColorStop(0.78, 'rgb(' + Math.round(118 * skyK) + ',' + Math.round(74 * skyK) + ',' + Math.round(92 * skyK) + ')');
    sky.addColorStop(1, 'rgb(' + Math.round(150 * skyK) + ',' + Math.round(102 * skyK) + ',' + Math.round(86 * skyK) + ')');
    ctx.fillStyle = sky;
    ctx.fillRect(glassL, glassT, glassW, glassH);
    const rnd = seeded(5);

    // نجوم باهتة فوق
    for (let i = 0; i < 26; i++) {
        px(ctx, glassL + 1 + Math.floor(rnd() * (glassW - 2)), glassT + 1 + Math.floor(rnd() * 16), 1, 1,
            rnd() > 0.6 ? 'rgba(255,255,255,0.75)' : 'rgba(210,225,255,0.35)');
    }

    // عمارة بعيدة (arcology) على الشمال: هرم مقطوع بشرايط نور
    const arcX = glassL + 12;
    const arcBase = glassT + glassH - 6;
    const arcH = st >= 2 ? 58 : 44;
    for (let i = 0; i < arcH; i++) {
        const ww = Math.round((st >= 2 ? 38 : 30) - i * (st >= 2 ? 0.48 : 0.42));
        px(ctx, arcX + Math.round((30 - ww) / 2), arcBase - i, ww, 1, i % 7 === 0 ? 'rgba(96, 132, 190, 0.55)' : 'rgba(20, 22, 44, 0.92)');
    }
    for (let i = 6; i < arcH; i += 9) {
        px(ctx, arcX + 3, arcBase - i, 24, 1, 'rgba(120, 226, 255, 0.35)');
    }
    if (st >= 1) px(ctx, arcX + 14, arcBase - arcH - 2, 2, 4, 'rgba(255, 96, 160, 0.9)');

    // خط أبراج ورا
    const far = [16, 24, 12, 30, 20, 34, 14, 26, 18, 32, 15, 22, 28, 13, 25];
    let bx = glassL + 2;
    for (let i = 0; i < far.length && bx < glassL + glassW - 3; i++) {
        const bh = far[i];
        px(ctx, bx, glassT + glassH - 2 - bh, 5, bh, 'rgba(16, 16, 34, 0.95)');
        for (let wy = 4; wy < bh - 1; wy += 3) {
            if (rnd() > 0.5) px(ctx, bx + 1, glassT + glassH - 2 - bh + wy, 1, 1, rnd() > 0.5 ? 'rgba(255, 206, 132, 0.85)' : 'rgba(140, 214, 255, 0.6)');
        }
        if (rnd() > 0.7) px(ctx, bx, glassT + glassH - 2 - bh - 2, 5, 1, 'rgba(255, 79, 163, 0.85)');
        bx += 7;
    }

    // بورد نيون معلق (هولوجرام إعلانات) على اليمين
    if (st >= 1) {
    const bbX = glassL + glassW - 30;
    const bbY = glassT + 14;
    px(ctx, bbX - 1, bbY - 1, 22, 17, 'rgba(8, 6, 16, 0.75)');
    px(ctx, bbX, bbY, 20, 15, 'rgba(120, 60, 220, 0.55)');
    for (let i = 0; i < 4; i++) px(ctx, bbX + 2, bbY + 3 + i * 3, 16, 1, i % 2 ? 'rgba(255, 120, 220, 0.75)' : 'rgba(120, 240, 255, 0.75)');
    }

    // مسارات الطيران: خطين باهتين
    for (let i = 0; st >= 1 && i < 2; i++) {
        const ly = glassT + 24 + i * 22;
        for (let lx = glassL + 2; lx < glassL + glassW - 2; lx += 3) {
            px(ctx, lx, ly, 2, 1, 'rgba(150, 220, 255, ' + (0.10 + i * 0.05).toFixed(2) + ')');
        }
    }

    // مطر على الزجاج (خطوط مايلة)
    for (let i = 0; i < 40; i++) {
        const rx = glassL + 1 + Math.floor(rnd() * (glassW - 2));
        const ry = glassT + Math.floor(rnd() * (glassH - 6));
        px(ctx, rx, ry, 1, 2 + Math.floor(rnd() * 3), 'rgba(200, 230, 255, 0.22)');
    }

    // قوائم الشباك
    px(ctx, glassL + Math.floor(glassW / 2), glassT, 2, glassH, '#2c2436');
    px(ctx, glassL + Math.floor(glassW / 2), glassT, 1, glassH, '#4a3f57');
    px(ctx, glassL, glassT + Math.floor(glassH * 0.62), glassW, 2, '#2c2436');
    px(ctx, glassL, glassT + Math.floor(glassH * 0.62), glassW, 1, '#4a3f57');

    // انعكاس النور على الزجاج
    ctx.globalCompositeOperation = 'lighter';
    const sheen = ctx.createLinearGradient(glassL, glassT, glassL + glassW * 0.6, glassT + glassH);
    sheen.addColorStop(0, 'rgba(190, 225, 255, 0.16)');
    sheen.addColorStop(0.5, 'rgba(190, 225, 255, 0.02)');
    sheen.addColorStop(1, 'rgba(190, 225, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(glassL, glassT, glassW, glassH);
    ctx.globalCompositeOperation = 'source-over';

    // ستارة على اليمين + حفة تحت
    px(ctx, left + w - 2, top - 4, 12, h + 10, PALETTE.P);
    px(ctx, left + w, top - 3, 3, h + 8, PALETTE.p);
    px(ctx, left + w + 5, top - 3, 3, h + 8, PALETTE.P);
    for (let i = 0; i < 4; i++) px(ctx, left + w + i * 3, top - 3, 1, h + 8, 'rgba(16, 12, 26, 0.28)');
    px(ctx, left - 7, top + h + 4, w + 16, 3, PALETTE.t);
    px(ctx, left - 7, top + h + 7, w + 16, 2, PALETTE.u);
    // حوض زرع صغير على الحفة
    px(ctx, left + 8, top + h + 1, 10, 4, '#4a3a2c');
    px(ctx, left + 9, top + h - 2, 8, 3, '#3f6a45');
    px(ctx, left + 11, top + h - 4, 2, 3, '#4f7d52');
    px(ctx, left + 15, top + h - 3, 2, 2, '#4f7d52');

    return {
        left: glassL * ART, top: glassT * ART, width: glassW * ART, height: glassH * ART, stage: st,
    };
}

// الجزء المتحرك جوه الشباك: عربيات طايرة، درونات، بورد بينبض، مطر بينزل
export function drawWindowView(ctx, rect, time) {
    if (!rect) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.left, rect.top, rect.width, rect.height);
    ctx.clip();

    const W = rect.width;
    const H = rect.height;

    // بورد نيون بينبض
    const pulse = 0.35 + 0.25 * Math.sin(time * 2.1);
    ctx.globalCompositeOperation = 'lighter';
    const bb = ctx.createRadialGradient(rect.left + W * 0.84, rect.top + H * 0.28, 1, rect.left + W * 0.84, rect.top + H * 0.28, W * 0.22);
    bb.addColorStop(0, 'rgba(255, 120, 220, ' + pulse.toFixed(3) + ')');
    bb.addColorStop(1, 'rgba(255, 120, 220, 0)');
    ctx.fillStyle = bb;
    ctx.fillRect(rect.left, rect.top, W, H);

    // عربيات طايرة على مسارين (بعد ما المدينة تنوّر)
    const st = rect.stage | 0;
    for (let i = 0; st >= 1 && i < 3; i++) {
        const speed = 26 + i * 14;
        const y = rect.top + H * (0.32 + i * 0.22);
        const dir = i % 2 === 0 ? 1 : -1;
        const span = W + 40;
        let x = ((time * speed + i * 90) % span);
        if (dir < 0) x = span - x;
        const cx = rect.left - 20 + x;
        ctx.fillStyle = 'rgba(255, 236, 190, 0.95)';
        ctx.fillRect(Math.round(cx), Math.round(y), 3, 1);
        ctx.fillStyle = 'rgba(255, 90, 140, 0.85)';
        ctx.fillRect(Math.round(cx - dir * 4), Math.round(y), 3, 1);
        const trail = ctx.createLinearGradient(cx - dir * 26, y, cx, y);
        trail.addColorStop(0, 'rgba(255, 200, 140, 0)');
        trail.addColorStop(1, 'rgba(255, 200, 140, 0.22)');
        ctx.fillStyle = trail;
        ctx.fillRect(cx - (dir > 0 ? 26 : 0), y, 26, 1);
    }

    // درونين صغيرين بضوء تحتهم
    for (let i = 0; st >= 2 && i < 2; i++) {
        const cx = rect.left + W * (0.22 + 0.3 * i) + Math.sin(time * 0.7 + i * 2) * 10;
        const cy = rect.top + H * (0.2 + 0.12 * i) + Math.cos(time * 0.9 + i) * 4;
        ctx.fillStyle = 'rgba(180, 225, 255, 0.9)';
        ctx.fillRect(Math.round(cx), Math.round(cy), 2, 1);
        ctx.fillStyle = 'rgba(120, 220, 255, 0.35)';
        ctx.fillRect(Math.round(cx), Math.round(cy) + 1, 1, 2);
        const cone = ctx.createRadialGradient(cx, cy + 3, 1, cx, cy + 3, 9);
        cone.addColorStop(0, 'rgba(120, 220, 255, 0.28)');
        cone.addColorStop(1, 'rgba(120, 220, 255, 0)');
        ctx.fillStyle = cone;
        ctx.fillRect(cx - 9, cy, 18, 14);
    }

    // مطر بينزل
    ctx.fillStyle = 'rgba(205, 232, 255, 0.30)';
    for (let i = 0; i < 26; i++) {
        const seedx = (i * 37) % Math.max(1, Math.round(W));
        const speed = 90 + (i % 5) * 30;
        const y = (time * speed + i * 53) % (H + 12);
        ctx.fillRect(rect.left + seedx, rect.top + y - 6, 1, 5);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
}

function drawBed(ctx, x, floorY) {
    const w = 56;
    const left = x - w / 2;
    shadow(ctx, x, floorY, w + 6, 3);
    // راس السرير
    px(ctx, left, floorY - 22, 4, 22, PALETTE.T);
    px(ctx, left, floorY - 22, 4, 1, PALETTE.t);
    // الهيكل
    px(ctx, left, floorY - 10, w, 10, PALETTE.T);
    px(ctx, left, floorY - 10, w, 2, PALETTE.t);
    px(ctx, left + 2, floorY - 7, w - 4, 4, PALETTE.u);
    px(ctx, left + 3, floorY - 4, 2, 4, PALETTE.u);
    px(ctx, left + w - 5, floorY - 4, 2, 4, PALETTE.u);
    // مرتبة وملاية
    px(ctx, left + 4, floorY - 16, w - 5, 6, '#cdc2b6');
    px(ctx, left + 4, floorY - 16, w - 5, 1, '#e8dfd2');
    px(ctx, left + 13, floorY - 15, w - 14, 5, PALETTE.p);
    px(ctx, left + 13, floorY - 15, w - 14, 1, PALETTE.P);
    for (let i = 0; i < 3; i++) px(ctx, left + 17 + i * 12, floorY - 14, 1, 3, 'rgba(16, 12, 26, 0.3)');
    // مخدة
    px(ctx, left + 5, floorY - 19, 12, 4, '#e8dfd2');
    px(ctx, left + 6, floorY - 18, 10, 2, '#f4ece0');
    // بطانية ملقوطة
    px(ctx, left + w - 14, floorY - 17, 12, 7, PALETTE.P);
    px(ctx, left + w - 13, floorY - 16, 10, 5, PALETTE.p);
}

function drawPoster(ctx, x, floorY) {
    const top = floorY - 96;
    px(ctx, x - 12, top, 24, 30, PALETTE.u);
    px(ctx, x - 11, top + 1, 22, 28, '#1b2740');
    px(ctx, x - 11, top + 14, 22, 15, '#20344a');
    px(ctx, x - 4, top + 5, 9, 9, PALETTE.a);
    px(ctx, x - 3, top + 6, 7, 7, PALETTE.A);
    for (let i = 0; i < 6; i++) px(ctx, x - 10 + i * 4, top + 18 + (i % 3) * 3, 3, 11, 'rgba(10, 14, 24, 0.8)');
    px(ctx, x, top, 1, 1, PALETTE.m);
}

function drawShelf(ctx, x, floorY) {
    const w = 40;
    const h = 46;
    const left = x - w / 2;
    const top = floorY - h;
    shadow(ctx, x, floorY, w + 4, 3);
    // جسم الرف بحواف مدورة ودرجات
    const bg = ctx.createLinearGradient(left, top, left + w, top + h);
    bg.addColorStop(0, '#4a3a3c');
    bg.addColorStop(0.5, '#33262c');
    bg.addColorStop(1, '#241a21');
    roundRect(ctx, left, top, w, h, 1.4);
    ctx.fillStyle = bg;
    ctx.fill();
    // حرف نور من فوق
    ctx.fillStyle = 'rgba(226, 200, 190, 0.16)';
    roundRect(ctx, left + 1, top + 0.6, w - 2, 0.9, 0.4);
    ctx.fill();
    // ضهر الرف
    ctx.fillStyle = 'rgba(10, 7, 12, 0.55)';
    roundRect(ctx, left + 1.6, top + 2, w - 3.2, h - 3.4, 0.8);
    ctx.fill();

    const shelves = [top + 3, top + 17.5, top + 32];
    const rnd = seeded(11);
    const bookColors = [PALETTE.r, PALETTE.b, PALETTE.a, PALETTE.v, PALETTE.p, PALETTE.m, PALETTE.A];
    for (let si = 0; si < shelves.length; si++) {
        const sy = shelves[si];
        // لوح الرف
        ctx.fillStyle = '#4b3a3f';
        roundRect(ctx, left + 1.2, sy + 12.4, w - 2.4, 1.5, 0.5);
        ctx.fill();
        ctx.fillStyle = 'rgba(235, 210, 200, 0.12)';
        ctx.fillRect(left + 1.4, sy + 12.4, w - 2.8, 0.4);
        let bx = left + 2.2;
        while (bx < left + w - 3.4) {
            const bw = 2 + rnd() * 2.6;
            const bh = 6.5 + rnd() * 5.5;
            const col = bookColors[Math.floor(rnd() * bookColors.length)];
            ctx.fillStyle = col;
            roundRect(ctx, bx, sy + 12.2 - bh, bw, bh, 0.35);
            ctx.fill();
            // لمعة على كعب الكتاب
            ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
            ctx.fillRect(bx + 0.3, sy + 12.2 - bh + 0.4, bw * 0.35, bh - 1);
            bx += bw + 0.9;
        }
        if (si === 1) {
            ctx.fillStyle = PALETTE.M;
            roundRect(ctx, left + w - 9, sy + 5.4, 6, 7, 0.6);
            ctx.fill();
            ctx.fillStyle = PALETTE.m;
            ctx.fillRect(left + w - 8, sy + 6.6, 4, 1.8);
        }
        if (si === 2) {
            ctx.fillStyle = PALETTE.A;
            roundRect(ctx, left + 3, sy + 7.4, 4, 5, 0.5);
            ctx.fill();
        }
    }
}

function drawPlant(ctx, x, floorY) {
    shadow(ctx, x, floorY, 18, 3);
    px(ctx, x - 5, floorY - 9, 10, 9, PALETTE.A);
    px(ctx, x - 6, floorY - 11, 12, 2, PALETTE.a);
    px(ctx, x - 4, floorY - 8, 8, 6, 'rgba(0, 0, 0, 0.2)');
    const leaves = [[-7, -20, 5, 9], [1, -24, 6, 11], [-2, -17, 8, 7], [4, -14, 5, 6], [-8, -14, 4, 6]];
    for (let i = 0; i < leaves.length; i++) {
        const l = leaves[i];
        px(ctx, x + l[0], floorY + l[1], l[2], l[3], i % 2 ? PALETTE.v : PALETTE.V);
        px(ctx, x + l[0] + 1, floorY + l[1] + 1, l[2] - 2, 1, 'rgba(170, 225, 155, 0.4)');
    }
    px(ctx, x - 1, floorY - 18, 2, 8, PALETTE.V);
}

function drawSink(ctx, x, floorY) {
    const w = 44;
    const left = x - w / 2;
    shadow(ctx, x, floorY, w + 4, 3);
    for (let ty = 0; ty < 3; ty++) {
        for (let tx = 0; tx < 5; tx++) {
            px(ctx, left + tx * 9, floorY - 36 + ty * 8, 8, 7, 'rgba(74, 96, 112, 0.35)');
        }
    }
    px(ctx, left, floorY - 20, w, 3, PALETTE.M);
    px(ctx, left, floorY - 20, w, 1, PALETTE.m);
    px(ctx, left + 1, floorY - 17, w - 2, 17, PALETTE.n);
    px(ctx, left + 1, floorY - 17, w - 2, 1, PALETTE.k);
    px(ctx, left + 11, floorY - 19, 18, 3, PALETTE.k);
    px(ctx, left + 12, floorY - 18, 16, 1, PALETTE.n);
    px(ctx, x + 2, floorY - 27, 2, 8, PALETTE.m);
    px(ctx, x + 2, floorY - 27, 6, 2, PALETTE.m);
    px(ctx, x + 6, floorY - 26, 1, 2, PALETTE.m);
    px(ctx, left + 14, floorY - 23, 8, 3, '#d9cfc4');
    px(ctx, left + 15, floorY - 25, 6, 2, '#efe6da');
    px(ctx, left + 28, floorY - 23, 4, 3, PALETTE.b);
}

function drawFridge(ctx, x, floorY) {
    const w = 30;
    const h = 46;
    const left = x - w / 2;
    const top = floorY - h;
    shadow(ctx, x, floorY, w + 6, 3);
    px(ctx, left, top, w, h, PALETTE.M);
    px(ctx, left, top, w, 1, PALETTE.m);
    px(ctx, left + 1, top + 1, w - 2, h - 2, 'rgba(176, 188, 202, 0.55)');
    px(ctx, left + 2, top + 2, 2, h - 4, 'rgba(255, 255, 255, 0.12)');
    px(ctx, left + 1, top + 16, w - 2, 1, PALETTE.n);
    px(ctx, left + w - 6, top + 5, 1, 8, PALETTE.m);
    px(ctx, left + w - 6, top + 19, 1, 12, PALETTE.m);
    px(ctx, left + 5, top + 7, 3, 3, PALETTE.r);
    px(ctx, left + 10, top + 11, 4, 2, PALETTE.a);
    px(ctx, left + 4, top + 21, 7, 8, '#e7e0d4');
    px(ctx, left + 5, top + 23, 5, 1, 'rgba(40, 40, 60, 0.5)');
    px(ctx, left + 5, top + 26, 4, 1, 'rgba(40, 40, 60, 0.5)');
    px(ctx, left, floorY - 2, w, 2, PALETTE.n);
}

function drawGuitar(ctx, x, floorY) {
    shadow(ctx, x + 1, floorY, 18, 2);
    // جسم الجيتار: قوسين فوق بعض
    px(ctx, x - 8, floorY - 16, 16, 12, PALETTE.A);
    px(ctx, x - 7, floorY - 17, 14, 3, PALETTE.A);
    px(ctx, x - 9, floorY - 10, 18, 6, PALETTE.A);
    px(ctx, x - 7, floorY - 15, 12, 9, PALETTE.a);
    px(ctx, x - 6, floorY - 14, 3, 7, 'rgba(255, 240, 200, 0.35)');
    px(ctx, x - 2, floorY - 12, 6, 6, PALETTE.u);
    px(ctx, x - 1, floorY - 11, 4, 4, PALETTE.k);
    px(ctx, x + 4, floorY - 8, 3, 3, PALETTE.u);
    // الرقبة مايلة على الحيطة
    for (let i = 0; i < 16; i++) {
        px(ctx, x + 3 + i * 0.4, floorY - 17 - i, 3, 1, i < 2 ? PALETTE.u : PALETTE.T);
    }
    px(ctx, x + 8, floorY - 34, 6, 3, PALETTE.u);
    px(ctx, x + 5, floorY - 22, 1, 10, 'rgba(240, 235, 220, 0.35)');
}

function drawDesk(ctx, x, floorY) {
    const w = 52;
    const left = x - w / 2;
    shadow(ctx, x, floorY, w + 6, 3);
    const glow = ctx.createRadialGradient(x - 4, floorY - 34, 4, x - 4, floorY - 34, 60);
    glow.addColorStop(0, 'rgba(120, 190, 235, 0.28)');
    glow.addColorStop(1, 'rgba(120, 190, 235, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 64, floorY - 94, 128, 110);
    px(ctx, left, floorY - 20, w, 4, PALETTE.t);
    px(ctx, left, floorY - 16, w, 1, PALETTE.u);
    px(ctx, left + 2, floorY - 15, 3, 15, PALETTE.T);
    px(ctx, left + w - 5, floorY - 15, 3, 15, PALETTE.T);
    px(ctx, left + w - 18, floorY - 15, 14, 11, PALETTE.T);
    px(ctx, left + w - 16, floorY - 13, 10, 2, PALETTE.u);
    px(ctx, left + w - 16, floorY - 9, 10, 2, PALETTE.u);
    // شاشة
    px(ctx, x - 17, floorY - 40, 24, 17, PALETTE.n);
    px(ctx, x - 16, floorY - 39, 22, 15, PALETTE.k);
    px(ctx, x - 15, floorY - 38, 20, 13, '#12303f');
    const rnd = seeded(5);
    for (let i = 0; i < 6; i++) {
        px(ctx, x - 14, floorY - 37 + i * 2, 4 + Math.floor(rnd() * 13), 1, i % 3 === 0 ? 'rgba(134, 215, 234, 0.85)' : 'rgba(150, 220, 200, 0.45)');
    }
    px(ctx, x - 6, floorY - 23, 3, 3, PALETTE.n);
    px(ctx, x - 9, floorY - 21, 9, 1, PALETTE.n);
    // كيبورد وكوباية
    px(ctx, x - 16, floorY - 19, 15, 3, PALETTE.M);
    px(ctx, x - 15, floorY - 19, 13, 1, PALETTE.m);
    px(ctx, x + 2, floorY - 19, 4, 3, PALETTE.M);
    px(ctx, x + 9, floorY - 23, 5, 5, '#e7e0d4');
    px(ctx, x + 10, floorY - 24, 3, 1, PALETTE.m);
    // كرسي
    px(ctx, x + 15, floorY - 24, 11, 3, PALETTE.P);
    px(ctx, x + 16, floorY - 21, 2, 21, PALETTE.P);
    px(ctx, x + 23, floorY - 21, 2, 21, PALETTE.P);
    px(ctx, x + 15, floorY - 36, 3, 13, PALETTE.P);
    // لمبة المكتب: مصدر النور الدافي في نص الكادر
    const lx = x + 18;
    const ly = floorY - 20;
    px(ctx, lx - 2, ly - 1, 5, 2, PALETTE.M);
    px(ctx, lx, ly - 8, 1, 7, PALETTE.M);
    px(ctx, lx - 4, ly - 14, 9, 3, PALETTE.A);
    px(ctx, lx - 3, ly - 13, 7, 2, PALETTE.a);
    px(ctx, lx - 2, ly - 11, 5, 2, '#fff0c0');
    const warmGlow = ctx.createRadialGradient(lx, ly - 10, 3, lx, ly - 10, 62);
    warmGlow.addColorStop(0, 'rgba(255, 196, 120, 0.34)');
    warmGlow.addColorStop(0.45, 'rgba(255, 180, 100, 0.14)');
    warmGlow.addColorStop(1, 'rgba(255, 180, 100, 0)');
    ctx.fillStyle = warmGlow;
    ctx.fillRect(lx - 66, ly - 76, 132, 110);
    px(ctx, lx - 6, floorY - 18, 12, 2, 'rgba(255, 200, 130, 0.20)');
    // كابل
    px(ctx, x - 22, floorY - 2, 18, 1, PALETTE.k);
    px(ctx, x - 2, floorY - 1, 24, 1, PALETTE.k);
}

function drawDoor(ctx, x, floorY) {
    const w = 22;
    const h = 52;
    const left = x - w / 2;
    const top = floorY - h;
    px(ctx, left - 3, top - 3, w + 6, h + 3, PALETTE.T);
    px(ctx, left - 3, top - 3, w + 6, 1, PALETTE.t);
    px(ctx, left, top, w, h, PALETTE.P);
    px(ctx, left + 1, top + 2, w - 2, 20, PALETTE.p);
    px(ctx, left + 1, top + 26, w - 2, 20, PALETTE.p);
    px(ctx, left + 1, top + 2, w - 2, 1, 'rgba(255, 255, 255, 0.1)');
    px(ctx, left + w - 5, top + 24, 2, 2, PALETTE.a);
    const g = ctx.createRadialGradient(x, floorY, 2, x, floorY, 20);
    g.addColorStop(0, 'rgba(255, 190, 120, 0.40)');
    g.addColorStop(1, 'rgba(255, 190, 120, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 20, floorY - 10, 40, 18);
    px(ctx, left + 1, floorY - 1, w - 2, 1, 'rgba(255, 200, 140, 0.6)');
    px(ctx, left - 6, floorY + 1, w + 12, 3, PALETTE.P);
    px(ctx, left - 4, floorY + 2, w + 8, 1, PALETTE.p);
}

function drawRug(ctx, x, floorY, H) {
    const w = 190;
    const left = x - w / 2;
    const top = floorY + 3;
    const h = Math.min(H - top - 4, 18);
    px(ctx, left, top, w, h, PALETTE.P);
    px(ctx, left + 1, top + 1, w - 2, h - 2, PALETTE.p);
    px(ctx, left + 5, top + 3, w - 10, h - 6, 'rgba(20, 16, 30, 0.35)');
    px(ctx, left + 6, top + 4, w - 12, h - 8, PALETTE.P);
    for (let i = 0; i < 7; i++) {
        px(ctx, left + 12 + i * 24, top + 5, 7, 2, 'rgba(240, 200, 120, 0.16)');
        px(ctx, left + 12 + i * 24, top + h - 7, 7, 2, 'rgba(240, 200, 120, 0.16)');
    }
    for (let i = 0; i < w; i += 3) {
        px(ctx, left + i, top - 1, 1, 1, PALETTE.p);
        px(ctx, left + i, top + h, 1, 1, PALETTE.p);
    }
}

function drawLamp(ctx, x, floorY) {
    const shadeY = 18;
    px(ctx, x, 0, 1, shadeY, PALETTE.k);
    px(ctx, x - 9, shadeY, 18, 2, PALETTE.T);
    for (let i = 0; i < 6; i++) {
        px(ctx, x - 8 + i, shadeY + 2 + i, 16 - i * 2, 1, PALETTE.T);
    }
    px(ctx, x - 8, shadeY + 2, 16, 1, PALETTE.t);
    px(ctx, x - 2, shadeY + 8, 4, 3, '#fff3c9');
    px(ctx, x - 1, shadeY + 8, 2, 2, '#ffffff');
    const g = ctx.createLinearGradient(x, shadeY + 10, x, floorY + 4);
    g.addColorStop(0, 'rgba(255, 205, 130, 0.34)');
    g.addColorStop(0.5, 'rgba(255, 190, 110, 0.14)');
    g.addColorStop(1, 'rgba(255, 190, 110, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 6, shadeY + 10);
    ctx.lineTo(x + 6, shadeY + 10);
    ctx.lineTo(x + 74, floorY + 2);
    ctx.lineTo(x - 74, floorY + 2);
    ctx.closePath();
    ctx.fill();
    const pool = ctx.createRadialGradient(x, floorY + 1, 4, x, floorY + 1, 78);
    pool.addColorStop(0, 'rgba(255, 200, 120, 0.26)');
    pool.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(x - 80, floorY - 12, 160, 30);
}

function drawClock(ctx, x, floorY) {
    const y = floorY - 118;
    px(ctx, x - 5, y, 11, 11, PALETTE.u);
    px(ctx, x - 4, y + 1, 9, 9, '#d9cfc4');
    px(ctx, x - 1, y + 3, 1, 3, PALETTE.k);
    px(ctx, x - 1, y + 6, 2, 1, PALETTE.k);
}

// حاجات صغيرة تخلي الأوضة مسكونة
function drawWallBits(ctx, floorY) {
    // برواز صور
    px(ctx, 700, floorY - 104, 16, 12, PALETTE.u);
    px(ctx, 701, floorY - 103, 14, 10, '#2a3346');
    px(ctx, 703, floorY - 100, 4, 4, 'rgba(230, 220, 200, 0.7)');
    px(ctx, 709, floorY - 101, 4, 5, 'rgba(200, 170, 140, 0.6)');
    // ساعة حيطة
    drawClock(ctx, 470, floorY);
    // مفتاح نور
    px(ctx, 1140, floorY - 46, 3, 4, PALETTE.M);
    px(ctx, 1141, floorY - 45, 1, 2, PALETTE.m);
    // شماعة وحاجة معلقة
    px(ctx, 960, floorY - 70, 2, 2, PALETTE.M);
    px(ctx, 958, floorY - 68, 8, 2, PALETTE.M);
    px(ctx, 961, floorY - 66, 6, 14, PALETTE.B);
    px(ctx, 962, floorY - 64, 4, 10, PALETTE.b);
    // كابل على الحيطة
    px(ctx, 380, floorY - 48, 26, 1, 'rgba(8, 6, 12, 0.55)');
    px(ctx, 1050, floorY - 48, 34, 1, 'rgba(8, 6, 12, 0.55)');
}

function drawTVStand(ctx, x, floorY) {
    px(ctx, x - 18, floorY - 10, 36, 3, PALETTE.t);
    px(ctx, x - 18, floorY - 7, 36, 1, PALETTE.u);
    px(ctx, x - 15, floorY - 6, 3, 6, PALETTE.T);
    px(ctx, x + 12, floorY - 6, 3, 6, PALETTE.T);
    px(ctx, x - 14, floorY - 10, 12, 2, PALETTE.T);
    px(ctx, x + 2, floorY - 10, 12, 2, PALETTE.T);
}

function drawTVBody(ctx, x, floorY) {
    const bw = 32;
    const bh = 22;
    const left = x - bw / 2;
    const top = floorY - 10 - bh;
    const glow = ctx.createRadialGradient(x, top + bh / 2, 5, x, top + bh / 2, 66);
    glow.addColorStop(0, 'rgba(120, 190, 235, 0.26)');
    glow.addColorStop(1, 'rgba(120, 190, 235, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(left - 66, top - 66, bw + 132, bh + 132);

    // هيكل بحواف مدورة
    const bg = ctx.createLinearGradient(left, top, left + bw, top + bh);
    bg.addColorStop(0, '#2b2733');
    bg.addColorStop(0.45, '#1c1922');
    bg.addColorStop(1, '#121017');
    roundRect(ctx, left, top, bw, bh, 1.6);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = 'rgba(210, 225, 240, 0.14)';
    roundRect(ctx, left + 1.2, top + 0.7, bw - 2.4, 0.8, 0.4);
    ctx.fill();
    // الشاشة
    ctx.fillStyle = '#0b1a22';
    roundRect(ctx, left + 2, top + 2, bw - 7, bh - 5, 1);
    ctx.fill();
    // حرف الشاشة من فوق: لمعة
    ctx.fillStyle = 'rgba(150, 220, 245, 0.12)';
    ctx.fillRect(left + 2.4, top + 2.2, bw - 7.6, 0.7);
    // أزرار
    ctx.fillStyle = PALETTE.m;
    ctx.beginPath();
    ctx.arc(left + bw - 2.4, top + 4.4, 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(left + bw - 2.4, top + 7.2, 0.55, 0, Math.PI * 2);
    ctx.fill();
    // أرجل
    ctx.fillStyle = '#15121a';
    ctx.fillRect(left + 3, top + bh, 2, 3);
    ctx.fillRect(left + bw - 6, top + bh, 2, 3);
    return { left: left + 2, top: top + 2, width: bw - 7, height: bh - 5 };
}

// محتوى الشاشة: نشرة أخبار بتتحرك
export function drawTVScreen(ctx, rect, time) {
    if (!rect) return;
    const left = Math.round(rect.left);
    const top = Math.round(rect.top);
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    px(ctx, left, top, width, height, '#0e1a24');
    for (let y = 0; y < height; y += 1) {
        const a = 0.10 + 0.06 * Math.sin((y + time * 6) * 0.7);
        px(ctx, left, top + y, width, 1, 'rgba(120, 210, 235, ' + a.toFixed(3) + ')');
    }
    const bandY = top + height - 5;
    px(ctx, left, bandY, width, 4, '#1d3d4d');
    const shift = Math.floor((time * 12) % (width + 16));
    for (let i = 0; i < 4; i++) {
        px(ctx, left + ((i * 9 + shift) % (width + 12)) - 12, bandY + 1, 5, 1, 'rgba(230, 244, 250, 0.7)');
    }
    const cx = left + width * 0.4;
    px(ctx, cx - 2, top + 3, 5, 5, '#c9a486');
    px(ctx, cx - 1, top + 5, 1, 1, '#2b2118');
    px(ctx, cx + 1, top + 5, 1, 1, '#2b2118');
    px(ctx, cx - 3, top + 8, 7, 4, '#2a3a4a');
    for (let y = top; y < top + height; y += 2) {
        px(ctx, left, y, width, 1, 'rgba(0, 0, 0, 0.2)');
    }
    px(ctx, left + 1, top, 1, height, 'rgba(255, 255, 255, 0.07)');
}


// ---------- أجواء سايبر بانك ----------
// نيون على الحيطة، بخار، كابلات، وانعكاسات على البلاط المبلول.
// كله مبني على نفس البالِت الغامق، فالجو يفضل رعب مش نيون فاتح.

const NEON = { pink: '#ff4fa3', cyan: '#4fe3ff', amber: '#ffb347', violet: '#a06bff' };

function neonBar(ctx, x, y, w, h, color, strength) {
    const k = strength == null ? 1 : strength;
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x + w / 2, y + h / 2, 1, x + w / 2, y + h / 2, Math.max(w, h) * 2.2);
    g.addColorStop(0, color + '');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = 0.42 * k;
    ctx.fillStyle = g;
    ctx.fillRect(x - w * 2, y - h * 3, w * 5, h * 7);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    px(ctx, x, y, w, h, color);
    px(ctx, x, y, w, Math.max(1, h * 0.35), '#ffffff');
}

function drawCyber(ctx, worldW, floorY, H, byKind, stage) {
    const st = (stage | 0);
    const upgraded = st >= 2;
    const rnd = seeded(91);
    const doorX = 1200;
    const deskX = byKind.desk ? byKind.desk.x : 1030;
    const winX = byKind.window ? byKind.window.x : 240;

    // كابلات على السقف وعلى الحيطة
    for (let i = 0; i < 9; i++) {
        const x0 = Math.floor(rnd() * worldW);
        const len = 30 + Math.floor(rnd() * 90);
        const sag = 4 + Math.floor(rnd() * 8);
        for (let j = 0; j < len; j += 1) {
            const yy = 6 + Math.round(Math.sin((j / len) * Math.PI) * sag);
            px(ctx, x0 + j, yy, 1, 1, i % 3 === 0 ? '#2a2434' : '#1d1826');
        }
    }
    // كابل نازل من السقف لحد المكتب
    for (let j = 0; j < 60; j += 1) {
        const yy = 8 + j;
        const xx = deskX + 22 + Math.round(Math.sin(j * 0.08) * 3);
        px(ctx, xx, yy, 1, 1, '#241e2e');
        px(ctx, xx + 1, yy, 1, 1, '#100c16');
    }

    // نيون أحمر فوق الباب
    neonBar(ctx, doorX - 16, floorY - 92, 32, 3, NEON.pink, 1.1);
    px(ctx, doorX - 18, floorY - 95, 36, 2, '#1a1420');
    // نيون سايان صغير تحت الرف
    if (byKind.shelf) neonBar(ctx, byKind.shelf.x - 18, floorY - 58, 26, 2, NEON.cyan, 0.9);
    // شريط نيون على الحيطة فوق المكتب
    neonBar(ctx, deskX - 26, floorY - 78, 44, 2, NEON.violet, 0.8);

    // لوحة نيون معلقة (لافتة عمودية) جنب الباب
    const signX = doorX - 58;
    const signY = floorY - 78;
    px(ctx, signX - 1, signY - 1, 13, 34, '#120e1a');
    px(ctx, signX, signY, 11, 32, '#1b1526');
    for (let i = 0; i < 5; i++) {
        px(ctx, signX + 2, signY + 3 + i * 6, 7, 3, i % 2 === 0 ? NEON.cyan : NEON.pink);
    }
    neonBar(ctx, signX + 4, signY + 2, 3, 26, NEON.cyan, 0.5);

    // شباك: مدينة نيون في الضلمة + مطر
    for (let i = 0; i < 26; i++) {
        const wx = winX - 22 + Math.floor(rnd() * 44);
        const wy = floorY - 82 + Math.floor(rnd() * 40);
        px(ctx, wx, wy, 1, 1, rnd() > 0.5 ? 'rgba(79, 227, 255, 0.55)' : 'rgba(255, 79, 163, 0.45)');
    }
    for (let i = 0; i < 40; i++) {
        const wx = winX - 24 + Math.floor(rnd() * 48);
        const wy = floorY - 84 + Math.floor(rnd() * 44);
        px(ctx, wx, wy, 1, 2 + Math.floor(rnd() * 3), 'rgba(180, 220, 255, 0.10)');
    }

    // بخار قريب من الأرض
    const haze = ctx.createLinearGradient(0, floorY - 26, 0, floorY + 10);
    haze.addColorStop(0, 'rgba(120, 190, 235, 0)');
    haze.addColorStop(0.55, 'rgba(120, 190, 235, 0.055)');
    haze.addColorStop(1, 'rgba(120, 190, 235, 0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, floorY - 26, worldW, 36);

    // انعكاس النيون على البلاط المبلول
    ctx.globalCompositeOperation = 'lighter';
    const pools = [
        { x: doorX, c: 'rgba(255, 79, 163, ', w: 26 },
        { x: deskX - 4, c: 'rgba(160, 107, 255, ', w: 30 },
        { x: signX + 6, c: 'rgba(79, 227, 255, ', w: 16 },
        { x: winX, c: 'rgba(120, 190, 235, ', w: 34 },
    ];
    for (let i = 0; i < pools.length; i++) {
        const p = pools[i];
        // انعكاس ناعم: مستطيل بدرجة نور بدل صفوف بيكسل (الصفوف كانت بتطلع سلم)
        const rg = ctx.createRadialGradient(p.x, floorY + 1, 1, p.x, floorY + 1, p.w * 0.85);
        rg.addColorStop(0, p.c + '0.26)');
        rg.addColorStop(0.5, p.c + '0.12)');
        rg.addColorStop(1, p.c + '0)');
        ctx.fillStyle = rg;
        ctx.save();
        ctx.translate(p.x, floorY);
        ctx.scale(1, 1.6);
        ctx.beginPath();
        ctx.arc(0, 0, p.w * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // بصمة انعكاس أوسع باهتة
        const rg2 = ctx.createRadialGradient(p.x, floorY + 2, 2, p.x, floorY + 2, p.w * 1.5);
        rg2.addColorStop(0, p.c + '0.10)');
        rg2.addColorStop(1, p.c + '0)');
        ctx.fillStyle = rg2;
        ctx.fillRect(p.x - p.w * 1.5, floorY - 2, p.w * 3, 20);
    }
    ctx.globalCompositeOperation = 'source-over';

    // شريط نيون طويل على حرف الوزرة
    for (let x = 0; x < worldW; x += 1) {
        const on = (Math.sin(x * 0.031) > -0.55) ? 1 : 0;
        if (!on) continue;
        px(ctx, x, floorY - 41, 1, 1, 'rgba(79, 227, 255, 0.30)');
    }
    ctx.globalCompositeOperation = 'lighter';
    const stripGlow = ctx.createLinearGradient(0, floorY - 44, 0, floorY - 36);
    stripGlow.addColorStop(0, 'rgba(79, 227, 255, 0)');
    stripGlow.addColorStop(0.5, 'rgba(79, 227, 255, 0.10)');
    stripGlow.addColorStop(1, 'rgba(79, 227, 255, 0)');
    ctx.fillStyle = stripGlow;
    ctx.fillRect(0, floorY - 44, worldW, 8);
    ctx.globalCompositeOperation = 'source-over';

    // البيت المتطور: لوحة الباب مولعة ولمبة حمرا فوقه أوضح
    if (upgraded) {
        px(ctx, doorX + 20, floorY - 46, 7, 10, '#0f1a20');
        px(ctx, doorX + 21, floorY - 45, 5, 8, '#4fe3ff');
        px(ctx, doorX + 22, floorY - 44, 3, 2, '#e9fbff');
        ctx.globalCompositeOperation = 'lighter';
        const dg = ctx.createRadialGradient(doorX + 23, floorY - 42, 1, doorX + 23, floorY - 42, 34);
        dg.addColorStop(0, 'rgba(79, 227, 255, 0.35)');
        dg.addColorStop(1, 'rgba(79, 227, 255, 0)');
        ctx.fillStyle = dg;
        ctx.fillRect(doorX - 12, floorY - 76, 70, 70);
        ctx.globalCompositeOperation = 'source-over';
        // شريط نيون زيادة تحت الرف
        neonBar(ctx, (byKind.desk ? byKind.desk.x : 1030) - 30, floorY - 52, 60, 2, NEON.pink, 0.9);
    }

    // لمبات صغيرة على المكتب (راوتر)
    for (let i = 0; i < 3; i++) {
        px(ctx, deskX + 26 + i * 3, floorY - 40, 1, 1, i === 1 ? NEON.cyan : NEON.amber);
    }

    // 9) بانلات نور في السقف: ده اللي بينوّر الأوضة فعلاً
    for (let i = 0; i < 2; i++) {
        const cx = i === 0 ? 590 : 1010;
        px(ctx, cx - 62, 18, 124, 7, '#12101a');
        if (st >= 1) {
            px(ctx, cx - 60, 19, 120, 5, 'rgba(226, 238, 255, 0.92)');
            px(ctx, cx - 60, 19, 120, 2, 'rgba(255, 255, 255, 1)');
            px(ctx, cx - 60, 23, 120, 1, 'rgba(180, 210, 255, 0.75)');
        } else {
            px(ctx, cx - 60, 19, 120, 5, 'rgba(70, 76, 96, 0.35)');
        }
        // حوامل
        px(ctx, cx - 66, 17, 4, 9, '#2a2434');
        px(ctx, cx + 62, 17, 4, 9, '#2a2434');
        // هالة
        ctx.globalCompositeOperation = 'lighter';
        const gA = st >= 2 ? 0.30 : (st >= 1 ? 0.22 : 0.03);
        const g = ctx.createRadialGradient(cx, 22, 6, cx, 22, 78);
        g.addColorStop(0, 'rgba(220, 236, 255, ' + gA.toFixed(2) + ')');
        g.addColorStop(1, 'rgba(220, 236, 255, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx - 78, 8, 156, 130);
        ctx.globalCompositeOperation = 'source-over';
    }

    // 10) درون خدمة صغير معلّق في نص الأوضة بضوء تحت منه
    if (st >= 2) {
    const drX = 700;
    const drY = floorY - 108;
    px(ctx, drX - 5, drY, 10, 4, '#1c1826');
    px(ctx, drX - 5, drY, 10, 1, '#3d3550');
    px(ctx, drX - 8, drY + 1, 3, 1, '#2a2434');
    px(ctx, drX + 5, drY + 1, 3, 1, '#2a2434');
    px(ctx, drX - 1, drY + 4, 3, 2, 'rgba(120, 226, 255, 0.9)');
    ctx.globalCompositeOperation = 'lighter';
    const dg = ctx.createLinearGradient(0, drY + 5, 0, drY + 40);
    dg.addColorStop(0, 'rgba(120, 226, 255, 0.18)');
    dg.addColorStop(1, 'rgba(120, 226, 255, 0)');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.moveTo(drX - 2, drY + 5);
    ctx.lineTo(drX + 3, drY + 5);
    ctx.lineTo(drX + 12, drY + 40);
    ctx.lineTo(drX - 11, drY + 40);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    }
}


// ---------- تقنية 2040 ----------
// شاشات هولوجرام، حيطة ذكية، أوضبة كبسولة، كيبورد مضيّ، منافذ عصبية.
// كله بإضاءة باردة خفيفة فوق نفس الجو الغامق.

function holoPanel(ctx, x, y, w, h, opts) {
    const o = opts || {};
    const tint = o.tint || '79, 227, 255';
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, 'rgba(' + tint + ', 0.20)');
    g.addColorStop(0.5, 'rgba(' + tint + ', 0.07)');
    g.addColorStop(1, 'rgba(' + tint + ', 0.16)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    // خطوط بيانات
    const rows = Math.max(3, Math.floor(h / 4));
    for (let i = 0; i < rows; i++) {
        const ly = y + 2 + i * 4;
        const lw = Math.max(2, Math.round(w * (0.25 + ((i * 37) % 60) / 100)));
        ctx.fillStyle = 'rgba(' + tint + ', ' + (0.30 + (i % 3) * 0.12).toFixed(2) + ')';
        ctx.fillRect(x + 2, ly, lw, 1);
    }
    ctx.globalCompositeOperation = 'source-over';
    // إطار
    px(ctx, x, y, w, 1, 'rgba(' + tint + ', 0.75)');
    px(ctx, x, y + h - 1, w, 1, 'rgba(' + tint + ', 0.55)');
    px(ctx, x, y, 1, h, 'rgba(' + tint + ', 0.45)');
    px(ctx, x + w - 1, y, 1, h, 'rgba(' + tint + ', 0.45)');
}

function drawFuturistic(ctx, worldW, floorY, H, byKind, stage) {
    const st = stage | 0;
    const deskX = byKind.desk ? byKind.desk.x : 1030;
    const winX = byKind.window ? byKind.window.x : 240;
    const bedX = byKind.bed ? byKind.bed.x : 60;
    const fridgeX = byKind.fridge ? byKind.fridge.x : 770;
    const tvX = byKind.tv ? byKind.tv.x : 340;
    const rnd = seeded(311);

    // 1) شاشة هولوجرام طايرة فوق المكتب
    const hx = deskX - 34;
    const hy = floorY - 92;
    if (st >= 1) {
        holoPanel(ctx, hx, hy, 46, 28, { tint: '79, 227, 255' });
    } else {
        px(ctx, hx, hy, 46, 28, 'rgba(24, 26, 38, 0.55)');
        px(ctx, hx, hy, 46, 1, 'rgba(79, 227, 255, 0.25)');
    }
    ctx.globalCompositeOperation = 'lighter';
    const hgA = st >= 2 ? 0.30 : (st >= 1 ? 0.16 : 0.05);
    const hg = ctx.createRadialGradient(hx + 23, hy + 14, 2, hx + 23, hy + 14, 46);
    hg.addColorStop(0, 'rgba(79, 227, 255, ' + hgA.toFixed(2) + ')');
    hg.addColorStop(1, 'rgba(79, 227, 255, 0)');
    ctx.fillStyle = hg;
    ctx.fillRect(hx - 24, hy - 24, 94, 76);
    ctx.globalCompositeOperation = 'source-over';
    // شعاع تحت الشاشة
    for (let i = 0; i < 6; i++) {
        px(ctx, hx + 20 + i * 0.4, hy + 28 + i, 6 - i, 1, 'rgba(79, 227, 255, ' + (0.16 - i * 0.02).toFixed(2) + ')');
    }

    // 2) الحيطة الذكية: بانل كبير داكن بشبكة وحالة
    const swX = winX + 196;
    const swY = floorY - 104;
    px(ctx, swX - 2, swY - 2, 62, 44, '#0e1119');
    px(ctx, swX, swY, 58, 40, st >= 1 ? '#131a26' : '#0d0f16');
    for (let gx = 0; gx < 58; gx += 4) px(ctx, swX + gx, swY, 1, 40, 'rgba(79, 227, 255, 0.06)');
    for (let gy = 0; gy < 40; gy += 4) px(ctx, swX, swY + gy, 58, 1, 'rgba(79, 227, 255, 0.06)');
    if (st >= 2) {
        for (let i = 0; i < 5; i++) {
            px(ctx, swX + 5 + i * 10, swY + 26 - i, 3, 8 + i * 2, 'rgba(79, 227, 255, 0.45)');
            px(ctx, swX + 5 + i * 10, swY + 26 - i, 3, 1, 'rgba(233, 251, 255, 0.8)');
        }
        px(ctx, swX + 4, swY + 34, 22, 2, 'rgba(255, 79, 163, 0.55)');
        px(ctx, swX + 30, swY + 34, 14, 2, 'rgba(79, 227, 255, 0.45)');
    } else if (st >= 1) {
        px(ctx, swX + 5, swY + 32, 30, 2, 'rgba(79, 227, 255, 0.22)');
        px(ctx, swX + 5, swY + 36, 16, 2, 'rgba(79, 227, 255, 0.16)');
    }

    // 3) أوضبة كبسولة: حرف مضيء على السرير
    px(ctx, bedX - 4, floorY - 26, 4, 22, 'rgba(79, 227, 255, 0.25)');
    px(ctx, bedX - 3, floorY - 25, 2, 20, 'rgba(79, 227, 255, 0.55)');

    // 4) كيبورد هولوجرام قدام المكتب
    for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 3; j++) {
            px(ctx, deskX - 26 + i * 5, floorY - 20 + j * 2, 3, 1, 'rgba(120, 220, 255, ' + (0.12 + (i + j) % 2 * 0.08).toFixed(2) + ')');
        }
    }

    // 5) تلاجة ذكية: شاشة على الباب
    px(ctx, fridgeX - 2, floorY - 46, 14, 16, '#101823');
    for (let i = 0; i < 4; i++) px(ctx, fridgeX, floorY - 44 + i * 3, 10, 1, 'rgba(79, 227, 255, ' + (0.35 + i * 0.1).toFixed(2) + ')');
    px(ctx, fridgeX + 1, floorY - 32, 6, 1, 'rgba(255, 79, 163, 0.6)');

    // 6) تليفزيون بقى بانل رقيق طاير
    px(ctx, tvX - 20, floorY - 40, 40, 1, 'rgba(79, 227, 255, 0.30)');
    ctx.globalCompositeOperation = 'lighter';
    const tg = ctx.createRadialGradient(tvX, floorY - 30, 3, tvX, floorY - 30, 40);
    tg.addColorStop(0, 'rgba(120, 190, 235, 0.16)');
    tg.addColorStop(1, 'rgba(120, 190, 235, 0)');
    ctx.fillStyle = tg;
    ctx.fillRect(tvX - 44, floorY - 74, 88, 84);
    ctx.globalCompositeOperation = 'source-over';

    // 7) منفذ عصبي على الحيطة + كابل نازل منه
    const portX = 1140;
    const portY = floorY - 66;
    px(ctx, portX - 3, portY - 3, 7, 7, '#0d1018');
    px(ctx, portX - 2, portY - 2, 5, 5, '#1b2530');
    px(ctx, portX - 1, portY - 1, 3, 3, 'rgba(255, 79, 163, 0.85)');
    for (let j = 0; j < 40; j += 1) {
        const xx = portX + Math.round(Math.sin(j * 0.13) * 4);
        px(ctx, xx, portY + 4 + j, 1, 1, '#1a1420');
    }

    // 8) نجفة حلقات طايرة بدل اللمبة العادية
    const ringX = 640;
    const ringY = floorY - 108;
    for (let r = 0; r < 3; r++) {
        const rr = 7 + r * 4;
        for (let a = 0; a < 40; a++) {
            const ang = (a / 40) * Math.PI * 2;
            const rx = ringX + Math.cos(ang) * rr;
            const ry = ringY + Math.sin(ang) * rr * 0.35;
            px(ctx, rx, ry, 1, 1, 'rgba(79, 227, 255, ' + (0.30 - r * 0.07).toFixed(2) + ')');
        }
    }
    ctx.globalCompositeOperation = 'lighter';
    const ringGlow = ctx.createRadialGradient(ringX, ringY, 2, ringX, ringY, 42);
    ringGlow.addColorStop(0, 'rgba(120, 220, 255, 0.16)');
    ringGlow.addColorStop(1, 'rgba(120, 220, 255, 0)');
    ctx.fillStyle = ringGlow;
    ctx.fillRect(ringX - 42, ringY - 42, 84, 84);
    ctx.globalCompositeOperation = 'source-over';

    // 9) هولوجرام واقف جنب الباب: هرم نور وفيه شكل صغير
    const holoX = 1300;
    const holoY = floorY - 6;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) {
        const w = Math.round(i * 0.45);
        px(ctx, holoX - w, holoY - i, w * 2, 1, 'rgba(79, 227, 255, ' + (0.05 + (34 - i) * 0.004).toFixed(3) + ')');
    }
    ctx.globalCompositeOperation = 'source-over';
    px(ctx, holoX - 6, holoY - 34, 12, 1, 'rgba(233, 251, 255, 0.45)');
    px(ctx, holoX - 4, holoY - 30, 8, 8, 'rgba(79, 227, 255, 0.30)');
    px(ctx, holoX - 2, holoY - 28, 4, 4, 'rgba(233, 251, 255, 0.55)');
    px(ctx, holoX - 14, holoY - 1, 28, 1, 'rgba(79, 227, 255, 0.35)');

    // 10) شرايط إضاءة مخفية في السقف
    for (let x = 40; x < worldW; x += 220) {
        px(ctx, x, 11, 60, 1, 'rgba(79, 227, 255, 0.22)');
        px(ctx, x, 12, 60, 1, 'rgba(79, 227, 255, 0.08)');
    }
}


// ---------- تفاصيل الحيطة والأرض ----------
// شبكات تهوية، علب كابلات، ستيكرات، بقع، ومواسير صغيرة — عشان الكادر مليان في أي مكان.

function drawSurfaceDetail(ctx, worldW, floorY, H, stage) {
    const st = stage | 0;
    const rnd = seeded(613);
    // شبكات تهوية متكررة
    for (let x = 90; x < worldW; x += 176) {
        const vx = x + Math.floor(rnd() * 24);
        const vy = floorY - 74 - Math.floor(rnd() * 10);
        px(ctx, vx - 1, vy - 1, 24, 13, '#191320');
        px(ctx, vx, vy, 22, 11, '#221a2c');
        for (let i = 0; i < 5; i++) px(ctx, vx + 2, vy + 1 + i * 2, 18, 1, 'rgba(10, 8, 14, 0.75)');
        px(ctx, vx, vy, 22, 1, 'rgba(150, 132, 165, 0.18)');
    }
    // علب كابلات على الحيطة
    for (let x = 150; x < worldW; x += 232) {
        const bx = x + Math.floor(rnd() * 30);
        const by = floorY - 52;
        px(ctx, bx, by, 9, 12, '#1c1626');
        px(ctx, bx, by, 9, 1, 'rgba(160, 140, 175, 0.22)');
        px(ctx, bx + 2, by + 3, 5, 1, 'rgba(79, 227, 255, 0.35)');
        for (let j = 0; j < 10; j++) {
            px(ctx, bx + 4 + Math.round(Math.sin(j * 0.4) * 2), by + 12 + j, 1, 1, '#120e18');
        }
    }
    // ستيكرات وبوسترات صغيرة
    for (let i = 0; i < 26; i++) {
        const sx2 = Math.floor(rnd() * worldW);
        const sy2 = floorY - 96 + Math.floor(rnd() * 52);
        const w = 5 + Math.floor(rnd() * 9);
        const h = 4 + Math.floor(rnd() * 7);
        const tone = rnd();
        const col = tone > 0.66 ? 'rgba(255, 79, 163, 0.16)' : (tone > 0.33 ? 'rgba(79, 227, 255, 0.14)' : 'rgba(240, 196, 106, 0.12)');
        px(ctx, sx2, sy2, w, h, col);
        px(ctx, sx2, sy2, w, 1, 'rgba(255, 255, 255, 0.10)');
    }
    // بقع رطوبة وشقوق
    for (let i = 0; i < 40; i++) {
        const bx = Math.floor(rnd() * worldW);
        const by = floorY - 100 + Math.floor(rnd() * 60);
        const w = 6 + Math.floor(rnd() * 22);
        px(ctx, bx, by, w, 1, 'rgba(10, 8, 16, 0.22)');
        px(ctx, bx + 2, by + 1, w - 4, 1, 'rgba(10, 8, 16, 0.12)');
    }
    // مواسير صغيرة على الوزرة
    px(ctx, 0, floorY - 46, worldW, 1, 'rgba(90, 78, 104, 0.30)');
    for (let x = 0; x < worldW; x += 34) px(ctx, x, floorY - 47, 2, 3, 'rgba(70, 60, 84, 0.55)');

    // الأرض: خربشة، بلاط مخلوع، ومصرف
    for (let i = 0; i < 70; i++) {
        const fx = Math.floor(rnd() * worldW);
        const fy2 = floorY + 3 + Math.floor(rnd() * (H - floorY - 4));
        px(ctx, fx, fy2, 2 + Math.floor(rnd() * 8), 1, rnd() > 0.5 ? 'rgba(12, 9, 16, 0.30)' : 'rgba(190, 150, 110, 0.06)');
    }
    for (let x = 260; x < worldW; x += 420) {
        const dx = x + Math.floor(rnd() * 40);
        const dy = floorY + 8 + Math.floor(rnd() * 8);
        px(ctx, dx, dy, 14, 6, '#191219');
        for (let i = 0; i < 4; i++) px(ctx, dx + 2, dy + 1 + i, 10, 1, 'rgba(90, 76, 100, 0.35)');
    }
}

export const ROOM_K = 2;   // الأوضة بترسم بدقة ضعف البكسل القديم، فحوافها تبقى ناعمة زي الشخصيات

export function buildRoom(worldW, H, floorY, props, opts) {
    const stage = Math.max(0, Math.min(2, (opts && opts.stage) | 0));
    const K = ROOM_K;
    const canvas = createBuffer(worldW * K, H * K);
    const raw = canvas.getContext('2d');
    raw.imageSmoothingEnabled = true;
    // كل رسم الأوضة مكتوب بوحدات قديمة، والـ proxy ده بيكبّرها للبكسل الجديد
    const ctx = scaledCtx(raw, ART * K);
    const w = worldW / ART;
    const h = H / ART;
    const fy = floorY / ART;
    const at = function (v) { return v / ART; };

    drawWall(ctx, w, fy);
    drawCeiling(ctx, w, fy);
    drawFloor(ctx, w, fy, h);
    drawWallProps(ctx, fy);
    drawSurfaceDetail(ctx, w, fy, h, stage);

    const byKind = {};
    for (let i = 0; i < props.length; i++) byKind[props[i].kind] = props[i];

    // اللي على الحيطة
    let windowRect = null;
    if (byKind.window) windowRect = drawWindow(ctx, at(byKind.window.x), fy, stage);
    if (byKind.poster) drawPoster(ctx, at(byKind.poster.x), fy);
    if (byKind.shelf) drawShelf(ctx, at(byKind.shelf.x), fy);
    drawWallBits(ctx, fy);

    // اللي على الأرض
    drawRug(ctx, 640, fy, h);
    if (byKind.bed) drawBed(ctx, at(byKind.bed.x), fy);
    if (byKind.sink) drawSink(ctx, at(byKind.sink.x), fy);
    if (byKind.fridge) drawFridge(ctx, at(byKind.fridge.x), fy);
    if (byKind.plant) drawPlant(ctx, at(byKind.plant.x), fy);
    if (byKind.guitar) drawGuitar(ctx, at(byKind.guitar.x), fy);
    if (byKind.desk) drawDesk(ctx, at(byKind.desk.x), fy);
    let tvRect = null;
    if (byKind.tv) {
        drawTVStand(ctx, at(byKind.tv.x), fy);
        const r0 = drawTVBody(ctx, at(byKind.tv.x), fy);
        tvRect = { left: r0.left * ART, top: r0.top * ART, width: r0.width * ART, height: r0.height * ART };
    }
    drawDoor(ctx, 1200, fy);
    drawLamp(ctx, 640, fy);
    drawCyber(ctx, w, fy, h, byKind, stage);
    drawFuturistic(ctx, w, fy, h, byKind, stage);

    // طبقة الليل: نغيّم الأوضة شوية بس، ونسيب بقع النور الحقيقي تنزل منها
    const light = createBuffer(worldW * K, H * K);
    const lctx = scaledCtx(light.getContext('2d'), ART * K);
    lctx.fillStyle = 'rgba(8, 6, 14, ' + (stage >= 2 ? 0.16 : (stage >= 1 ? 0.24 : 0.40)) + ')';
    lctx.fillRect(0, 0, w, h);
    lctx.globalCompositeOperation = 'destination-out';
    const holes = [
        // لمبة المكتب: دايرة نور على الأرض
        { x: byKind.desk ? at(byKind.desk.x) + 18 : 1048, y: fy - 18, r: 168, a: 1 },
        // الشباك: أوسع بقعة نور في الأوضة
        { x: byKind.window ? at(byKind.window.x) : 240, y: fy - 46, r: 230, a: 1 },
        // التليفزيون
        { x: byKind.tv ? at(byKind.tv.x) : 340, y: fy - 26, r: 128, a: 1 },
        // التلاجة
        { x: byKind.fridge ? at(byKind.fridge.x) : 770, y: fy - 30, r: 92, a: 0.9 },
        // بانل السقف
        { x: 590, y: 22, r: 150, a: 0.95 },
        { x: 1010, y: 22, r: 150, a: 0.95 },
        // النجفة
        { x: 640, y: fy - 46, r: 120, a: 0.85 },
        // الباب
        { x: 1200, y: fy - 12, r: 78, a: 0.75 },
        // السرير الكبسولة
        { x: byKind.bed ? at(byKind.bed.x) + 24 : 90, y: fy - 22, r: 96, a: 0.6 },
        // رف + جيتار
        { x: byKind.shelf ? at(byKind.shelf.x) : 450, y: fy - 54, r: 70, a: 0.45 },
        { x: byKind.guitar ? at(byKind.guitar.x) : 880, y: fy - 30, r: 74, a: 0.45 },
    ];
    for (let i = 0; i < holes.length; i++) {
        const h = holes[i];
        const rr = h.r * (stage >= 2 ? 1.12 : (stage >= 1 ? 1.0 : 0.72));
        const g = lctx.createRadialGradient(h.x, h.y, 2, h.x, h.y, rr);
        g.addColorStop(0, 'rgba(0, 0, 0, ' + h.a + ')');
        g.addColorStop(0.45, 'rgba(0, 0, 0, ' + (h.a * 0.72).toFixed(2) + ')');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        lctx.fillStyle = g;
        lctx.fillRect(h.x - rr, h.y - rr, rr * 2, rr * 2);
    }
    lctx.globalCompositeOperation = 'source-over';
    raw.drawImage(light, 0, 0);

    // دفا النور: لمبة المكتب (برتقالي)، الشباك (أزرق بارد)، بانلات السقف (أبيض)
    ctx.globalCompositeOperation = 'lighter';
    const lampX = byKind.desk ? at(byKind.desk.x) + 18 : 1048;
    const warmA = stage >= 2 ? 0.34 : (stage >= 1 ? 0.28 : 0.16);
    const warm = ctx.createRadialGradient(lampX, fy - 24, 8, lampX, fy - 24, 190);
    warm.addColorStop(0, 'rgba(255, 172, 92, ' + warmA.toFixed(2) + ')');
    warm.addColorStop(0.4, 'rgba(255, 150, 80, 0.12)');
    warm.addColorStop(1, 'rgba(255, 172, 92, 0)');
    ctx.fillStyle = warm;
    ctx.fillRect(lampX - 200, fy - 210, 400, 260);

    const winX2 = byKind.window ? at(byKind.window.x) : 240;
    const coolA = stage >= 2 ? 0.34 : (stage >= 1 ? 0.28 : 0.16);
    const cool = ctx.createRadialGradient(winX2, fy - 60, 10, winX2, fy - 60, 250);
    cool.addColorStop(0, 'rgba(120, 190, 235, ' + coolA.toFixed(2) + ')');
    cool.addColorStop(0.45, 'rgba(110, 170, 230, 0.12)');
    cool.addColorStop(1, 'rgba(120, 190, 235, 0)');
    ctx.fillStyle = cool;
    ctx.fillRect(winX2 - 260, fy - 300, 520, 380);

    // بانلات السقف بتنوّر لتحت (بس لما النور يكون شغال)
    for (let i = 0; stage >= 1 && i < 2; i++) {
        const cx = i === 0 ? 590 : 1010;
        const coneA = stage >= 2 ? 0.24 : 0.18;
        const g = ctx.createLinearGradient(0, 24, 0, fy - 20);
        g.addColorStop(0, 'rgba(226, 238, 255, ' + coneA.toFixed(2) + ')');
        g.addColorStop(1, 'rgba(226, 238, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(cx - 66, 24);
        ctx.lineTo(cx + 66, 24);
        ctx.lineTo(cx + 104, fy - 16);
        ctx.lineTo(cx - 104, fy - 16);
        ctx.closePath();
        ctx.fill();
    }

    // نور التلاجة والتليفزيون
    if (byKind.fridge) {
        const fx = at(byKind.fridge.x);
        const g = ctx.createRadialGradient(fx, fy - 40, 3, fx, fy - 40, 70);
        g.addColorStop(0, 'rgba(150, 240, 230, 0.22)');
        g.addColorStop(1, 'rgba(150, 240, 230, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(fx - 70, fy - 110, 140, 150);
    }
    ctx.globalCompositeOperation = 'source-over';

    return { canvas: canvas, tvRect: tvRect, windowRect: windowRect, floorY: floorY };
}

// ---------- واجهة اللعبة ----------

const HEART = [
    '.rr.rr.',
    'rrrrrrr',
    'rrrrrrr',
    '.rrrrr.',
    '..rrr..',
    '...r...',
];

export function drawHearts(ctx, view, hp, max, scale) {
    const s = Math.max(2, Math.round(scale || 3));
    const w = HEART[0].length * s;
    const gap = 3 * s;
    for (let i = 0; i < max; i++) {
        const x = view.width - 16 - (max - i) * (w + gap) + gap;
        const y = 14;
        for (let row = 0; row < HEART.length; row++) {
            for (let col = 0; col < HEART[row].length; col++) {
                if (HEART[row][col] === '.') continue;
                const filled = i < hp;
                ctx.fillStyle = filled ? (row < 2 ? '#ff6a60' : PALETTE.r) : 'rgba(255, 255, 255, 0.14)';
                ctx.fillRect(x + col * s, y + row * s, s, s);
            }
        }
        if (i < hp) {
            ctx.fillStyle = 'rgba(255, 205, 205, 0.6)';
            ctx.fillRect(x + s, y + s, s, s);
        }
    }
}

export function pixelPanel(ctx, x, y, w, h, opts) {
    const o = opts || {};
    const r = 3;
    const fill = o.fill || 'rgba(12, 9, 18, 0.9)';
    const edge = o.edge || 'rgba(240, 196, 106, 0.75)';
    ctx.save();
    ctx.fillStyle = fill;
    ctx.fillRect(x + r, y, w - r * 2, h);
    ctx.fillRect(x, y + r, w, h - r * 2);
    ctx.fillStyle = edge;
    ctx.fillRect(x + r, y, w - r * 2, 2);
    ctx.fillRect(x + r, y + h - 2, w - r * 2, 2);
    ctx.fillRect(x, y + r, 2, h - r * 2);
    ctx.fillRect(x + w - 2, y + r, 2, h - r * 2);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, 1, 1);
    ctx.fillRect(x + w - 1, y, 1, 1);
    ctx.fillRect(x, y + h - 1, 1, 1);
    ctx.fillRect(x + w - 1, y + h - 1, 1, 1);
    if (o.glow) {
        ctx.fillStyle = o.glow;
        ctx.fillRect(x + r, y + 2, w - r * 2, 1);
    }
    ctx.restore();
}
