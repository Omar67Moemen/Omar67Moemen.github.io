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

export { drawArthur, drawWilliam, drawSalem } from './sprites.js?v=18';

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
    const radG = ctx.createLinearGradient(rx - 16, floorY - 18, rx + 16, floorY - 5);
    radG.addColorStop(0, '#5a4f62');
    radG.addColorStop(0.5, '#4a4050');
    radG.addColorStop(1, '#2c2434');
    roundRect(ctx, rx - 16, floorY - 18, 32, 13, 1.6);
    ctx.fillStyle = radG;
    ctx.fill();
    ctx.fillStyle = 'rgba(220, 210, 235, 0.18)';
    roundRect(ctx, rx - 15, floorY - 17.4, 30, 1, 0.5);
    ctx.fill();
    for (let i = 0; i < 7; i++) {
        const finG = ctx.createLinearGradient(0, floorY - 16, 0, floorY - 6);
        finG.addColorStop(0, '#453a4d');
        finG.addColorStop(1, '#2a2232');
        roundRect(ctx, rx - 14 + i * 4, floorY - 16, 2.2, 10, 1.1);
        ctx.fillStyle = finG;
        ctx.fill();
    }
    ctx.fillStyle = 'rgba(20, 16, 26, 0.6)';
    roundRect(ctx, rx - 16, floorY - 6.4, 32, 1, 0.5);
    ctx.fill();
    ctx.fillStyle = '#2c2434';
    roundRect(ctx, rx - 14, floorY - 5.4, 2.4, 5.4, 0.9);
    ctx.fill();
    roundRect(ctx, rx + 11.6, floorY - 5.4, 2.4, 5.4, 0.9);
    ctx.fill();

    // رف حيطة صغير بحلل
    const shG = ctx.createLinearGradient(520, floorY - 84, 520, floorY - 80);
    shG.addColorStop(0, '#6d4b30');
    shG.addColorStop(1, '#2e1e12');
    roundRect(ctx, 520, floorY - 84.4, 26, 2.6, 1);
    ctx.fillStyle = shG;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 226, 190, 0.14)';
    roundRect(ctx, 521, floorY - 84, 24, 0.8, 0.4);
    ctx.fill();
    // برطمان زجاج
    const jarG = ctx.createLinearGradient(523, floorY - 90, 529, floorY - 82);
    jarG.addColorStop(0, 'rgba(150, 175, 145, 0.85)');
    jarG.addColorStop(1, 'rgba(60, 84, 60, 0.85)');
    roundRect(ctx, 523, floorY - 90, 6, 6, 1.6);
    ctx.fillStyle = jarG;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    roundRect(ctx, 523.8, floorY - 89, 1.4, 4, 0.7);
    ctx.fill();
    // علبة
    const boxG = ctx.createLinearGradient(532, floorY - 88, 537, floorY - 84);
    boxG.addColorStop(0, '#8d6a56');
    boxG.addColorStop(1, '#4a3020');
    roundRect(ctx, 532, floorY - 88, 5, 4, 0.9);
    ctx.fillStyle = boxG;
    ctx.fill();
    // زجاجة
    const botG = ctx.createLinearGradient(539, floorY - 92, 543, floorY - 84);
    botG.addColorStop(0, '#7f97a8');
    botG.addColorStop(1, '#2f4453');
    roundRect(ctx, 539, floorY - 92, 4, 8, 1.4);
    ctx.fillStyle = botG;
    ctx.fill();

    // بيت عنكبوت في الركن
    ctx.fillStyle = 'rgba(200, 195, 210, 0.10)';
    roundRect(ctx, 4, 14, 0.9, 10, 0.45);
    ctx.fill();
    roundRect(ctx, 4, 14, 12, 0.9, 0.45);
    ctx.fill();
    ctx.fillStyle = 'rgba(200, 195, 210, 0.07)';
    roundRect(ctx, 6, 16, 7, 0.8, 0.4);
    ctx.fill();
    ctx.fillStyle = 'rgba(200, 195, 210, 0.06)';
    roundRect(ctx, 9, 18, 4, 0.8, 0.4);
    ctx.fill();

    // براويز صغيرة في الفراغ
    const f1G = ctx.createLinearGradient(930, floorY - 96, 943, floorY - 81);
    f1G.addColorStop(0, '#5a4434');
    f1G.addColorStop(1, '#241a12');
    roundRect(ctx, 930, floorY - 96, 13, 15, 1.2);
    ctx.fillStyle = f1G;
    ctx.fill();
    const p1G = ctx.createLinearGradient(931, floorY - 95, 942, floorY - 82);
    p1G.addColorStop(0, '#33445e');
    p1G.addColorStop(1, '#16202e');
    roundRect(ctx, 931.2, floorY - 94.8, 10.6, 12.6, 0.9);
    ctx.fillStyle = p1G;
    ctx.fill();
    ctx.fillStyle = 'rgba(210, 200, 180, 0.45)';
    roundRect(ctx, 933, floorY - 92, 7, 7, 3.4);
    ctx.fill();
    const f2G = ctx.createLinearGradient(906, floorY - 88, 916, floorY - 77);
    f2G.addColorStop(0, '#5a4434');
    f2G.addColorStop(1, '#241a12');
    roundRect(ctx, 906, floorY - 88, 10, 11, 1.1);
    ctx.fillStyle = f2G;
    ctx.fill();
    roundRect(ctx, 907.2, floorY - 86.8, 7.6, 8.6, 0.8);
    ctx.fillStyle = '#2a2436';
    ctx.fill();
    ctx.fillStyle = 'rgba(240, 210, 160, 0.40)';
    roundRect(ctx, 908, floorY - 85, 6, 4, 1.6);
    ctx.fill();

    // رف تاني بحاجات
    const sh2G = ctx.createLinearGradient(744, floorY - 72, 744, floorY - 68);
    sh2G.addColorStop(0, '#6d4b30');
    sh2G.addColorStop(1, '#2e1e12');
    roundRect(ctx, 744, floorY - 72.4, 22, 2.4, 1);
    ctx.fillStyle = sh2G;
    ctx.fill();
    const i1G = ctx.createLinearGradient(746, floorY - 78, 750, floorY - 72);
    i1G.addColorStop(0, '#96705a');
    i1G.addColorStop(1, '#4a3020');
    roundRect(ctx, 746, floorY - 78, 4, 6, 1);
    ctx.fillStyle = i1G;
    ctx.fill();
    roundRect(ctx, 752, floorY - 76, 3, 4, 0.9);
    ctx.fillStyle = '#63788a';
    ctx.fill();
    const i3G = ctx.createLinearGradient(757, floorY - 80, 762, floorY - 72);
    i3G.addColorStop(0, 'rgba(150, 175, 145, 0.9)');
    i3G.addColorStop(1, 'rgba(70, 96, 70, 0.9)');
    roundRect(ctx, 757, floorY - 80, 5, 8, 1.4);
    ctx.fillStyle = i3G;
    ctx.fill();

    // شق في الحيطة
    ctx.fillStyle = 'rgba(12, 9, 16, 0.35)';
    roundRect(ctx, 880, floorY - 100, 0.9, 22, 0.45);
    ctx.fill();
    ctx.fillStyle = 'rgba(12, 9, 16, 0.25)';
    roundRect(ctx, 881, floorY - 78, 0.9, 10, 0.45);
    ctx.fill();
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
    const headG = ctx.createLinearGradient(left, floorY - 24, left + 5, floorY);
    headG.addColorStop(0, '#6a4830');
    headG.addColorStop(1, '#33210f');
    roundRect(ctx, left, floorY - 24, 4.6, 24, 1.8);
    ctx.fillStyle = headG;
    ctx.fill();
    // الهيكل
    const frameG = ctx.createLinearGradient(left, floorY - 11, left, floorY);
    frameG.addColorStop(0, '#6a4830');
    frameG.addColorStop(1, '#2e1e10');
    roundRect(ctx, left, floorY - 11, w, 11, 1.4);
    ctx.fillStyle = frameG;
    ctx.fill();
    // رجلين
    ctx.fillStyle = '#26180d';
    roundRect(ctx, left + 4, floorY - 4.6, 2.4, 4.6, 0.9);
    ctx.fill();
    roundRect(ctx, left + w - 6.4, floorY - 4.6, 2.4, 4.6, 0.9);
    ctx.fill();
    // المرتبة
    const matG = ctx.createLinearGradient(left, floorY - 17.6, left, floorY - 9);
    matG.addColorStop(0, '#f2eadd');
    matG.addColorStop(1, '#c0b4a5');
    roundRect(ctx, left + 3.4, floorY - 17.6, w - 5.4, 7.6, 2.6);
    ctx.fillStyle = matG;
    ctx.fill();
    // البطانية
    const blG = ctx.createLinearGradient(left + 12, floorY - 17, left + w, floorY - 8);
    blG.addColorStop(0, '#6c4f7c');
    blG.addColorStop(1, '#392749');
    roundRect(ctx, left + 12.6, floorY - 17.2, w - 15, 6.6, 2.4);
    ctx.fillStyle = blG;
    ctx.fill();
    // كسرات البطانية
    ctx.fillStyle = 'rgba(16, 10, 24, 0.28)';
    for (let i = 0; i < 3; i++) {
        roundRect(ctx, left + 18 + i * 11, floorY - 16.4, 0.7, 5, 0.35);
        ctx.fill();
    }
    ctx.fillStyle = 'rgba(240, 230, 255, 0.10)';
    roundRect(ctx, left + 13.4, floorY - 17, w - 17, 1, 0.5);
    ctx.fill();
    // مخدة
    const pG = ctx.createRadialGradient(left + 9, floorY - 20, 0.6, left + 10.5, floorY - 18.6, 9);
    pG.addColorStop(0, '#fdf7ec');
    pG.addColorStop(1, '#cfc2b2');
    roundRect(ctx, left + 4.4, floorY - 21.8, 13, 5.8, 2.7);
    ctx.fillStyle = pG;
    ctx.fill();
    // بطانية ملقوطة
    const tagG = ctx.createLinearGradient(left + w - 15, floorY - 19, left + w - 2, floorY - 11);
    tagG.addColorStop(0, '#5b3f72');
    tagG.addColorStop(1, '#2f2040');
    roundRect(ctx, left + w - 15, floorY - 19.2, 12.6, 8.2, 2.8);
    ctx.fillStyle = tagG;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    roundRect(ctx, left + w - 13.6, floorY - 18.2, 9.6, 2, 1);
    ctx.fill();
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
    // الاصيص
    const potG = ctx.createLinearGradient(x - 6, floorY - 11, x + 6, floorY);
    potG.addColorStop(0, '#d8a75c');
    potG.addColorStop(0.55, '#c68d3b');
    potG.addColorStop(1, '#8a5c22');
    roundRect(ctx, x - 5.4, floorY - 9.6, 10.8, 9.6, 1.6);
    ctx.fillStyle = potG;
    ctx.fill();
    roundRect(ctx, x - 6.4, floorY - 11.6, 12.8, 2.6, 1.2);
    ctx.fillStyle = '#e0b06a';
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    roundRect(ctx, x - 4.4, floorY - 8.4, 1.6, 6.6, 0.8);
    ctx.fill();
    // ورق الشجر
    const leaves = [[-7, -20, 5, 9], [1, -24, 6, 11], [-2, -17, 8, 7], [4, -14, 5, 6], [-8, -14, 4, 6]];
    for (let i = 0; i < leaves.length; i++) {
        const l = leaves[i];
        const g = ctx.createLinearGradient(x + l[0], floorY + l[1], x + l[0] + l[2], floorY + l[1] + l[3]);
        g.addColorStop(0, i % 2 ? '#7fbf72' : '#6aa95e');
        g.addColorStop(1, i % 2 ? '#3d6b3f' : '#2f5533');
        roundRect(ctx, x + l[0], floorY + l[1], l[2], l[3], Math.min(l[2], l[3]) / 2.1);
        ctx.fillStyle = g;
        ctx.fill();
    }
    ctx.fillStyle = 'rgba(214, 245, 200, 0.22)';
    roundRect(ctx, x - 5.6, floorY - 19, 2.2, 5.6, 1.1);
    ctx.fill();
    roundRect(ctx, x + 2, floorY - 22.6, 2.4, 6.4, 1.2);
    ctx.fill();
    // الساق
    ctx.fillStyle = '#3d6b3f';
    roundRect(ctx, x - 0.7, floorY - 18, 1.5, 8, 0.7);
    ctx.fill();
}

function drawSink(ctx, x, floorY) {
    const w = 44;
    const left = x - w / 2;
    shadow(ctx, x, floorY, w + 4, 3);
    // المراية
    const mirG = ctx.createLinearGradient(left, floorY - 36, left + w, floorY - 12);
    mirG.addColorStop(0, 'rgba(120, 156, 176, 0.42)');
    mirG.addColorStop(0.5, 'rgba(74, 96, 112, 0.30)');
    mirG.addColorStop(1, 'rgba(52, 70, 84, 0.34)');
    roundRect(ctx, left + 2, floorY - 36, w - 4, 24, 1.6);
    ctx.fillStyle = mirG;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
    roundRect(ctx, left + 5, floorY - 34.6, 3.2, 20, 1.6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    roundRect(ctx, left + 11, floorY - 34.6, 1.4, 20, 0.7);
    ctx.fill();
    // سطح الرخام
    const topG = ctx.createLinearGradient(left, floorY - 20, left, floorY - 17);
    topG.addColorStop(0, '#c3cdd8');
    topG.addColorStop(1, '#8d99a8');
    roundRect(ctx, left, floorY - 20, w, 3.4, 1.2);
    ctx.fillStyle = topG;
    ctx.fill();
    // الدولاب
    const cabG = ctx.createLinearGradient(left, floorY - 17, left, floorY);
    cabG.addColorStop(0, '#4a5364');
    cabG.addColorStop(1, '#2c3340');
    roundRect(ctx, left + 1, floorY - 16.6, w - 2, 16.6, 1.2);
    ctx.fillStyle = cabG;
    ctx.fill();
    // الحوض
    const basG = ctx.createLinearGradient(left + 11, floorY - 19.4, left + 11, floorY - 15.6);
    basG.addColorStop(0, '#161d28');
    basG.addColorStop(1, '#3a4354');
    roundRect(ctx, left + 11, floorY - 19.4, 18, 3.6, 1.4);
    ctx.fillStyle = basG;
    ctx.fill();
    // الحنفية
    ctx.fillStyle = '#aab6c4';
    roundRect(ctx, x + 2, floorY - 27, 1.6, 8.4, 0.8);
    ctx.fill();
    roundRect(ctx, x + 2, floorY - 27.4, 6, 1.8, 0.9);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    roundRect(ctx, x + 2.3, floorY - 26.6, 0.6, 6.4, 0.3);
    ctx.fill();
    // أغراض على السطح
    ctx.fillStyle = '#e7ddd0';
    roundRect(ctx, left + 13.6, floorY - 23, 8, 3.2, 1.2);
    ctx.fill();
    ctx.fillStyle = '#f6efe4';
    roundRect(ctx, left + 14.6, floorY - 25, 6, 2.2, 1);
    ctx.fill();
    ctx.fillStyle = '#5c93bc';
    roundRect(ctx, left + 27.6, floorY - 23, 4, 3.2, 1.2);
    ctx.fill();
    // مقبض
    ctx.fillStyle = '#9aa6b6';
    roundRect(ctx, left + 4, floorY - 13.6, 9, 1.2, 0.6);
    ctx.fill();
}

function drawFridge(ctx, x, floorY) {
    const w = 30;
    const h = 46;
    const left = x - w / 2;
    const top = floorY - h;
    shadow(ctx, x, floorY, w + 6, 3);
    // الجسم
    const bodyG = ctx.createLinearGradient(left, top, left + w, top);
    bodyG.addColorStop(0, '#8e9aa9');
    bodyG.addColorStop(0.35, '#c3ccd6');
    bodyG.addColorStop(0.75, '#a6b1bf');
    bodyG.addColorStop(1, '#6d7887');
    roundRect(ctx, left, top, w, h, 1.8);
    ctx.fillStyle = bodyG;
    ctx.fill();
    // لمعة النور
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    roundRect(ctx, left + 2, top + 2, 2.2, h - 4, 1.1);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    roundRect(ctx, left + 5.4, top + 2.4, 1, h - 4.8, 0.5);
    ctx.fill();
    // فاصل الباب
    ctx.fillStyle = 'rgba(20, 26, 34, 0.55)';
    roundRect(ctx, left + 1, top + 16, w - 2, 0.9, 0.45);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    roundRect(ctx, left + 1, top + 17, w - 2, 0.5, 0.25);
    ctx.fill();
    // مقابض
    ctx.fillStyle = '#e3e9f0';
    roundRect(ctx, left + w - 6, top + 5, 1.2, 8, 0.6);
    ctx.fill();
    roundRect(ctx, left + w - 6, top + 19, 1.2, 12, 0.6);
    ctx.fill();
    // مغناطيس وورق على الباب
    ctx.fillStyle = '#e8433f';
    roundRect(ctx, left + 5, top + 7, 2.6, 2.6, 1.3);
    ctx.fill();
    ctx.fillStyle = '#f3c86e';
    roundRect(ctx, left + 9.6, top + 10.6, 3.6, 2, 0.6);
    ctx.fill();
    ctx.fillStyle = '#efe7da';
    roundRect(ctx, left + 4, top + 21, 7, 8, 0.8);
    ctx.fill();
    ctx.fillStyle = 'rgba(40, 44, 60, 0.45)';
    roundRect(ctx, left + 5, top + 23, 5, 0.7, 0.35);
    ctx.fill();
    roundRect(ctx, left + 5, top + 25.4, 3.6, 0.7, 0.35);
    ctx.fill();
    roundRect(ctx, left + 5, top + 27.6, 4.4, 0.7, 0.35);
    ctx.fill();
    // القاعدة
    ctx.fillStyle = 'rgba(18, 22, 30, 0.75)';
    roundRect(ctx, left, floorY - 2.2, w, 2.2, 0.8);
    ctx.fill();
}

function drawGuitar(ctx, x, floorY) {
    shadow(ctx, x + 1, floorY, 18, 2);
    // الرقبة
    const neckG = ctx.createLinearGradient(x + 4, floorY - 33, x + 8, floorY - 17);
    neckG.addColorStop(0, '#7d5537');
    neckG.addColorStop(1, '#4a3020');
    for (let i = 0; i < 16; i++) {
        roundRect(ctx, x + 3 + i * 0.4, floorY - 17.5 - i, 3.2, 1.05, 0.4);
        ctx.fillStyle = i < 2 ? '#8d6a4a' : neckG;
        ctx.fill();
    }
    ctx.fillStyle = '#8a6448';
    roundRect(ctx, x + 7.6, floorY - 35, 6.4, 3.2, 1.1);
    ctx.fill();
    // الوتر
    ctx.fillStyle = 'rgba(244, 236, 224, 0.35)';
    roundRect(ctx, x + 5.2, floorY - 22, 0.7, 10, 0.35);
    ctx.fill();
    // جسم الجيتار
    const bodyG = ctx.createLinearGradient(x - 9, floorY - 18, x + 9, floorY - 3);
    bodyG.addColorStop(0, '#e0a95c');
    bodyG.addColorStop(0.45, '#c68d3b');
    bodyG.addColorStop(1, '#7d5520');
    roundRect(ctx, x - 8.6, floorY - 17.4, 17.2, 11, 5);
    ctx.fillStyle = bodyG;
    ctx.fill();
    roundRect(ctx, x - 6.4, floorY - 8.6, 13.6, 5.6, 2.6);
    ctx.fillStyle = bodyG;
    ctx.fill();
    // لمعة
    ctx.fillStyle = 'rgba(255, 246, 216, 0.24)';
    roundRect(ctx, x - 6.6, floorY - 16, 2.6, 7, 1.3);
    ctx.fill();
    // فتحة الصوت
    ctx.fillStyle = '#2a1a10';
    roundRect(ctx, x - 2.2, floorY - 12.4, 6.4, 6.4, 3.2);
    ctx.fill();
    ctx.fillStyle = 'rgba(198, 141, 59, 0.55)';
    roundRect(ctx, x - 1.2, floorY - 11.4, 4.4, 4.4, 2.2);
    ctx.fill();
    // الجسر
    ctx.fillStyle = '#aab6c4';
    roundRect(ctx, x + 3.4, floorY - 9.4, 3.2, 2.6, 0.8);
    ctx.fill();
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
    // السطح
    const topG = ctx.createLinearGradient(left, floorY - 20, left, floorY - 15);
    topG.addColorStop(0, '#8a6142');
    topG.addColorStop(0.4, '#6d4a30');
    topG.addColorStop(1, '#3a2618');
    roundRect(ctx, left, floorY - 20.4, w, 5, 1);
    ctx.fillStyle = topG;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 226, 190, 0.18)';
    roundRect(ctx, left + 1, floorY - 20, w - 2, 0.9, 0.45);
    ctx.fill();
    // الأرجل
    const legG = ctx.createLinearGradient(left, floorY - 15, left + 4, floorY);
    legG.addColorStop(0, '#5a3c26');
    legG.addColorStop(1, '#25170e');
    ctx.fillStyle = legG;
    roundRect(ctx, left + 2, floorY - 15.4, 3.2, 15.4, 0.8);
    ctx.fill();
    roundRect(ctx, left + w - 5.2, floorY - 15.4, 3.2, 15.4, 0.8);
    ctx.fill();
    // الدرج
    const drG = ctx.createLinearGradient(left + w - 18, floorY - 15, left + w - 4, floorY - 4);
    drG.addColorStop(0, '#6d4a30');
    drG.addColorStop(1, '#33210f');
    roundRect(ctx, left + w - 18, floorY - 15, 14, 11, 1);
    ctx.fillStyle = drG;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 226, 190, 0.14)';
    roundRect(ctx, left + w - 16.4, floorY - 13.4, 10.8, 1.6, 0.8);
    ctx.fill();
    roundRect(ctx, left + w - 16.4, floorY - 9.6, 10.8, 1.6, 0.8);
    ctx.fill();
    ctx.fillStyle = '#c8a06a';
    roundRect(ctx, left + w - 12.2, floorY - 7.6, 2.6, 0.9, 0.45);
    ctx.fill();
    // الشاشة
    const bezG = ctx.createLinearGradient(x - 17, floorY - 40, x + 7, floorY - 23);
    bezG.addColorStop(0, '#4a5464');
    bezG.addColorStop(1, '#232a36');
    roundRect(ctx, x - 17, floorY - 40.4, 24, 17.4, 1.6);
    ctx.fillStyle = bezG;
    ctx.fill();
    const scrG = ctx.createLinearGradient(x - 15, floorY - 38.6, x + 5, floorY - 24);
    scrG.addColorStop(0, '#1b4a5e');
    scrG.addColorStop(1, '#0e2833');
    roundRect(ctx, x - 15.4, floorY - 38.8, 20.8, 14, 1);
    ctx.fillStyle = scrG;
    ctx.fill();
    const rnd = seeded(5);
    for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(134, 215, 234, 0.85)' : 'rgba(150, 220, 200, 0.45)';
        roundRect(ctx, x - 14, floorY - 37 + i * 2, 4 + Math.floor(rnd() * 13), 0.9, 0.45);
        ctx.fill();
    }
    ctx.fillStyle = 'rgba(140, 200, 230, 0.12)';
    roundRect(ctx, x - 15, floorY - 38.4, 20, 3, 1);
    ctx.fill();
    // حامل الشاشة
    ctx.fillStyle = '#3b4453';
    roundRect(ctx, x - 6.4, floorY - 23, 3, 3, 0.8);
    ctx.fill();
    roundRect(ctx, x - 9.4, floorY - 21.2, 9.4, 1.4, 0.7);
    ctx.fill();
    // كيبورد
    const kbG = ctx.createLinearGradient(x - 16, floorY - 19, x - 16, floorY - 15);
    kbG.addColorStop(0, '#9aa6b6');
    kbG.addColorStop(1, '#4f5866');
    roundRect(ctx, x - 16, floorY - 19.2, 15.4, 3.4, 0.8);
    ctx.fillStyle = kbG;
    ctx.fill();
    ctx.fillStyle = 'rgba(30, 36, 46, 0.5)';
    for (let r = 0; r < 2; r++) {
        roundRect(ctx, x - 15.2, floorY - 18.4 + r * 1.2, 13.8, 0.6, 0.3);
        ctx.fill();
    }
    // ماوس وكوباية
    const msG = ctx.createRadialGradient(x + 3.6, floorY - 18, 0.4, x + 4, floorY - 17.6, 2.6);
    msG.addColorStop(0, '#b3bfcd');
    msG.addColorStop(1, '#5c6673');
    roundRect(ctx, x + 2, floorY - 19.2, 4, 3.4, 1.7);
    ctx.fillStyle = msG;
    ctx.fill();
    ctx.fillStyle = '#efe7da';
    roundRect(ctx, x + 9, floorY - 23, 5, 5, 1.2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120, 84, 52, 0.55)';
    roundRect(ctx, x + 9.6, floorY - 21.4, 3.8, 3, 0.8);
    ctx.fill();
    ctx.fillStyle = '#aab6c4';
    roundRect(ctx, x + 10, floorY - 24, 3, 1, 0.5);
    ctx.fill();
    // الكرسي
    const chG = ctx.createLinearGradient(x + 15, floorY - 37, x + 27, floorY);
    chG.addColorStop(0, '#6c4f7c');
    chG.addColorStop(1, '#33224a');
    roundRect(ctx, x + 14.6, floorY - 24.4, 11.6, 3.4, 1.6);
    ctx.fillStyle = chG;
    ctx.fill();
    roundRect(ctx, x + 16, floorY - 21, 2.2, 21, 1);
    ctx.fill();
    roundRect(ctx, x + 22.8, floorY - 21, 2.2, 21, 1);
    ctx.fill();
    roundRect(ctx, x + 14.6, floorY - 36.4, 3.2, 13.4, 1.4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    roundRect(ctx, x + 15.4, floorY - 35.4, 1.4, 11, 0.7);
    ctx.fill();
    // لمبة المكتب
    const lx = x + 18;
    const ly = floorY - 20;
    ctx.fillStyle = '#8d99a8';
    roundRect(ctx, lx - 2.4, ly - 1.6, 5, 2, 0.8);
    ctx.fill();
    roundRect(ctx, lx - 0.5, ly - 9, 1.2, 7.6, 0.6);
    ctx.fill();
    const shadeG = ctx.createLinearGradient(lx - 4.4, ly - 15, lx + 4.6, ly - 10);
    shadeG.addColorStop(0, '#f3c86e');
    shadeG.addColorStop(1, '#a3701f');
    roundRect(ctx, lx - 4.4, ly - 15, 9, 3.4, 1.6);
    ctx.fillStyle = shadeG;
    ctx.fill();
    ctx.fillStyle = '#fff2c8';
    roundRect(ctx, lx - 3, ly - 11.8, 6, 1.6, 0.8);
    ctx.fill();
    const warmGlow = ctx.createRadialGradient(lx, ly - 10, 3, lx, ly - 10, 62);
    warmGlow.addColorStop(0, 'rgba(255, 196, 120, 0.34)');
    warmGlow.addColorStop(0.45, 'rgba(255, 180, 100, 0.14)');
    warmGlow.addColorStop(1, 'rgba(255, 180, 100, 0)');
    ctx.fillStyle = warmGlow;
    ctx.fillRect(lx - 66, ly - 76, 132, 110);
    ctx.fillStyle = 'rgba(255, 205, 140, 0.20)';
    roundRect(ctx, lx - 6, floorY - 18.6, 12, 1.6, 0.8);
    ctx.fill();
    // كابل
    ctx.fillStyle = '#0d0a12';
    roundRect(ctx, x - 22, floorY - 2.4, 18, 1.2, 0.6);
    ctx.fill();
    roundRect(ctx, x - 2, floorY - 1.4, 24, 1.2, 0.6);
    ctx.fill();
}

function drawDoor(ctx, x, floorY) {
    const w = 22;
    const h = 52;
    const left = x - w / 2;
    const top = floorY - h;
    // الحلقة الخشبية
    const frameG = ctx.createLinearGradient(left - 3, top, left + w + 3, floorY);
    frameG.addColorStop(0, '#6d4b30');
    frameG.addColorStop(0.5, '#4a3020');
    frameG.addColorStop(1, '#2b1a10');
    roundRect(ctx, left - 3, top - 3.4, w + 6, h + 3.4, 1.4);
    ctx.fillStyle = frameG;
    ctx.fill();
    // الباب
    const doorG = ctx.createLinearGradient(left, top, left + w, floorY);
    doorG.addColorStop(0, '#5c4374');
    doorG.addColorStop(0.45, '#48335b');
    doorG.addColorStop(1, '#2d2040');
    roundRect(ctx, left, top, w, h, 1);
    ctx.fillStyle = doorG;
    ctx.fill();
    // ضلفتان
    ctx.fillStyle = 'rgba(18, 12, 26, 0.35)';
    roundRect(ctx, left + 1.6, top + 3, w - 3.2, 19.5, 1);
    ctx.fill();
    roundRect(ctx, left + 1.6, top + 27, w - 3.2, 20.5, 1);
    ctx.fill();
    ctx.fillStyle = 'rgba(214, 196, 236, 0.10)';
    roundRect(ctx, left + 2.2, top + 3.6, w - 4.4, 1, 0.5);
    ctx.fill();
    roundRect(ctx, left + 2.2, top + 27.6, w - 4.4, 1, 0.5);
    ctx.fill();
    // لمعة على الحرف
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    roundRect(ctx, left + 1.2, top + 1.4, 1.6, h - 3, 0.8);
    ctx.fill();
    // المقبض
    const hG = ctx.createRadialGradient(left + w - 4, top + 25, 0.3, left + w - 4, top + 25, 2.6);
    hG.addColorStop(0, '#ffe6a8');
    hG.addColorStop(1, '#c68d3b');
    roundRect(ctx, left + w - 5.4, top + 23.6, 2.6, 2.6, 1.3);
    ctx.fillStyle = hG;
    ctx.fill();
    // نور من تحت الباب
    const g = ctx.createRadialGradient(x, floorY, 2, x, floorY, 20);
    g.addColorStop(0, 'rgba(255, 190, 120, 0.40)');
    g.addColorStop(1, 'rgba(255, 190, 120, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 20, floorY - 10, 40, 18);
    ctx.fillStyle = 'rgba(255, 205, 145, 0.55)';
    roundRect(ctx, left + 1, floorY - 1.4, w - 2, 1.2, 0.6);
    ctx.fill();
    // العتبة
    const thG = ctx.createLinearGradient(left - 6, floorY, left - 6, floorY + 4);
    thG.addColorStop(0, '#5c4374');
    thG.addColorStop(1, '#241a33');
    roundRect(ctx, left - 6, floorY + 1, w + 12, 3.4, 1);
    ctx.fillStyle = thG;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    roundRect(ctx, left - 4.6, floorY + 1.6, w + 9, 0.8, 0.4);
    ctx.fill();
}

function drawRug(ctx, x, floorY, H) {
    const w = 190;
    const left = x - w / 2;
    const top = floorY + 3;
    const h = Math.min(H - top - 4, 18);
    // السجادة
    const rugG = ctx.createLinearGradient(left, top, left + w, top + h);
    rugG.addColorStop(0, '#6c4f7c');
    rugG.addColorStop(0.45, '#553c68');
    rugG.addColorStop(1, '#33224a');
    roundRect(ctx, left, top, w, h, 2.2);
    ctx.fillStyle = rugG;
    ctx.fill();
    // إطار داخلي
    ctx.fillStyle = 'rgba(18, 12, 26, 0.28)';
    roundRect(ctx, left + 4.4, top + 2.6, w - 8.8, h - 5.2, 1.6);
    ctx.fill();
    ctx.fillStyle = 'rgba(108, 79, 124, 0.85)';
    roundRect(ctx, left + 5.6, top + 3.6, w - 11.2, h - 7.2, 1.4);
    ctx.fill();
    // نقشة
    ctx.fillStyle = 'rgba(243, 200, 110, 0.18)';
    for (let i = 0; i < 7; i++) {
        roundRect(ctx, left + 12 + i * 24, top + 4.6, 7.6, 1.8, 0.9);
        ctx.fill();
        roundRect(ctx, left + 12 + i * 24, top + h - 6.4, 7.6, 1.8, 0.9);
        ctx.fill();
    }
    // لمعة خفيفة من نور الأوضة
    ctx.fillStyle = 'rgba(255, 235, 255, 0.06)';
    roundRect(ctx, left + 6, top + 3.4, w - 12, 2.2, 1.1);
    ctx.fill();
    // شراشيب
    ctx.fillStyle = '#4a3358';
    for (let i = 0; i < w; i += 3) {
        roundRect(ctx, left + i, top - 1.4, 0.9, 1.4, 0.45);
        ctx.fill();
        roundRect(ctx, left + i, top + h, 0.9, 1.4, 0.45);
        ctx.fill();
    }
}

function drawLamp(ctx, x, floorY) {
    const shadeY = 18;
    // السلك
    ctx.fillStyle = '#0d0a12';
    roundRect(ctx, x - 0.5, 0, 1, shadeY, 0.5);
    ctx.fill();
    // ظل الشمعدان
    const shadeG = ctx.createLinearGradient(x - 9, shadeY, x + 9, shadeY + 10);
    shadeG.addColorStop(0, '#6d4b30');
    shadeG.addColorStop(0.5, '#8a6142');
    shadeG.addColorStop(1, '#3a2618');
    ctx.beginPath();
    ctx.moveTo(x - 9, shadeY + 1);
    ctx.lineTo(x + 9, shadeY + 1);
    ctx.lineTo(x + 7, shadeY + 9.4);
    ctx.lineTo(x - 7, shadeY + 9.4);
    ctx.closePath();
    ctx.fillStyle = shadeG;
    ctx.fill();
    // حرف النور
    ctx.fillStyle = 'rgba(255, 232, 186, 0.55)';
    roundRect(ctx, x - 8.2, shadeY + 1, 16.4, 1.1, 0.55);
    ctx.fill();
    // اللمبة
    const bulbG = ctx.createRadialGradient(x, shadeY + 9.4, 0.5, x, shadeY + 9.4, 4.4);
    bulbG.addColorStop(0, '#ffffff');
    bulbG.addColorStop(0.5, '#fff3c9');
    bulbG.addColorStop(1, 'rgba(255, 220, 150, 0)');
    ctx.fillStyle = bulbG;
    roundRect(ctx, x - 3.2, shadeY + 7, 6.4, 4.6, 2.2);
    ctx.fill();
    // برج النور
    const g = ctx.createLinearGradient(x, shadeY + 10, x, floorY + 4);
    g.addColorStop(0, 'rgba(255, 205, 130, 0.30)');
    g.addColorStop(0.5, 'rgba(255, 190, 110, 0.12)');
    g.addColorStop(1, 'rgba(255, 190, 110, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 6, shadeY + 10);
    ctx.lineTo(x + 6, shadeY + 10);
    ctx.lineTo(x + 74, floorY + 2);
    ctx.lineTo(x - 74, floorY + 2);
    ctx.closePath();
    ctx.fill();
    // بقعة النور على الأرض
    const pool = ctx.createRadialGradient(x, floorY + 1, 4, x, floorY + 1, 78);
    pool.addColorStop(0, 'rgba(255, 200, 120, 0.24)');
    pool.addColorStop(0.6, 'rgba(255, 190, 110, 0.10)');
    pool.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(x - 80, floorY - 12, 160, 30);
}

function drawClock(ctx, x, floorY) {
    const y = floorY - 118;
    // الإطار
    const caseG = ctx.createLinearGradient(x - 6, y, x + 6, y + 12);
    caseG.addColorStop(0, '#4a3020');
    caseG.addColorStop(1, '#241708');
    roundRect(ctx, x - 5.6, y - 0.6, 11.2, 12.2, 5.6);
    ctx.fillStyle = caseG;
    ctx.fill();
    // الوش
    const faceG = ctx.createRadialGradient(x - 1, y + 3, 0.6, x, y + 5.5, 5.4);
    faceG.addColorStop(0, '#fbf5e9');
    faceG.addColorStop(1, '#c3b8a8');
    roundRect(ctx, x - 4.4, y + 0.6, 8.8, 9.8, 4.9);
    ctx.fillStyle = faceG;
    ctx.fill();
    // علامات الساعة
    ctx.fillStyle = 'rgba(30, 24, 20, 0.55)';
    roundRect(ctx, x - 0.35, y + 1.8, 0.7, 1.2, 0.35);
    ctx.fill();
    roundRect(ctx, x - 0.35, y + 7.8, 0.7, 1.2, 0.35);
    ctx.fill();
    roundRect(ctx, x - 3.2, y + 4.9, 1.2, 0.7, 0.35);
    ctx.fill();
    roundRect(ctx, x + 2, y + 4.9, 1.2, 0.7, 0.35);
    ctx.fill();
    // العقارب
    ctx.fillStyle = '#241a16';
    roundRect(ctx, x - 0.4, y + 3, 0.8, 2.8, 0.4);
    ctx.fill();
    roundRect(ctx, x - 0.35, y + 5.2, 2.2, 0.8, 0.4);
    ctx.fill();
}

// حاجات صغيرة تخلي الأوضة مسكونة
function drawWallBits(ctx, floorY) {
    // برواز صور
    const frG = ctx.createLinearGradient(700, floorY - 104, 716, floorY - 92);
    frG.addColorStop(0, '#6d4b30');
    frG.addColorStop(1, '#33210f');
    roundRect(ctx, 700, floorY - 104, 16, 12, 1);
    ctx.fillStyle = frG;
    ctx.fill();
    const phG = ctx.createLinearGradient(701, floorY - 103, 715, floorY - 93);
    phG.addColorStop(0, '#2f3a52');
    phG.addColorStop(1, '#1b2334');
    roundRect(ctx, 701.2, floorY - 102.8, 13.6, 9.6, 0.7);
    ctx.fillStyle = phG;
    ctx.fill();
    ctx.fillStyle = 'rgba(230, 220, 200, 0.55)';
    roundRect(ctx, 703, floorY - 100.6, 4.4, 4.4, 2.2);
    ctx.fill();
    ctx.fillStyle = 'rgba(200, 170, 140, 0.45)';
    roundRect(ctx, 709, floorY - 101.6, 4.2, 5.4, 1.4);
    ctx.fill();
    // ساعة حيطة
    drawClock(ctx, 470, floorY);
    // مفتاح النور
    const swG = ctx.createLinearGradient(1140, floorY - 46, 1143, floorY - 42);
    swG.addColorStop(0, '#b8c4d2');
    swG.addColorStop(1, '#5c6673');
    roundRect(ctx, 1139.4, floorY - 46.4, 4.2, 5.2, 1);
    ctx.fillStyle = swG;
    ctx.fill();
    ctx.fillStyle = 'rgba(20, 24, 32, 0.55)';
    roundRect(ctx, 1140.6, floorY - 45.4, 1.8, 2.6, 0.7);
    ctx.fill();
    // شماعة وعليها قميص
    ctx.fillStyle = '#aab6c4';
    roundRect(ctx, 960.6, floorY - 70.4, 1, 1.6, 0.5);
    ctx.fill();
    roundRect(ctx, 958, floorY - 68.6, 6.4, 1.2, 0.6);
    ctx.fill();
    const shG = ctx.createLinearGradient(960, floorY - 66, 968, floorY - 50);
    shG.addColorStop(0, '#6fa6cc');
    shG.addColorStop(1, '#2f5b7c');
    roundRect(ctx, 961, floorY - 66.4, 5.6, 14, 1.4);
    ctx.fillStyle = shG;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    roundRect(ctx, 962, floorY - 65.4, 1.2, 11, 0.6);
    ctx.fill();
    // كابلات على الحيطة
    ctx.fillStyle = 'rgba(8, 6, 12, 0.55)';
    roundRect(ctx, 380, floorY - 48.4, 26, 1, 0.5);
    ctx.fill();
    roundRect(ctx, 1050, floorY - 48.4, 34, 1, 0.5);
    ctx.fill();
}

function drawTVStand(ctx, x, floorY) {
    const topG = ctx.createLinearGradient(x - 18, floorY - 10, x - 18, floorY - 6);
    topG.addColorStop(0, '#8a6142');
    topG.addColorStop(0.45, '#6d4b30');
    topG.addColorStop(1, '#33210f');
    roundRect(ctx, x - 18, floorY - 10.4, 36, 4, 1);
    ctx.fillStyle = topG;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 226, 190, 0.16)';
    roundRect(ctx, x - 17, floorY - 10, 34, 0.9, 0.45);
    ctx.fill();
    const legG = ctx.createLinearGradient(x - 15, floorY - 6, x - 12, floorY);
    legG.addColorStop(0, '#5a3c26');
    legG.addColorStop(1, '#241708');
    ctx.fillStyle = legG;
    roundRect(ctx, x - 15, floorY - 6.4, 3, 6.4, 0.8);
    ctx.fill();
    roundRect(ctx, x + 12, floorY - 6.4, 3, 6.4, 0.8);
    ctx.fill();
    // رف صغير تحت
    ctx.fillStyle = '#4a3020';
    roundRect(ctx, x - 14, floorY - 10, 12, 1.8, 0.7);
    ctx.fill();
    roundRect(ctx, x + 2, floorY - 10, 12, 1.8, 0.7);
    ctx.fill();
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
    roundRect(ctx, x, y, w, h, Math.min(h, w) / 2.2);
    ctx.fillStyle = color;
    ctx.fill();
    roundRect(ctx, x + 0.4, y + 0.25, w - 0.8, Math.max(0.8, h * 0.42), Math.min(h, w) / 3);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
}

function drawCyber(ctx, worldW, floorY, H, byKind, stage) {
    const st = (stage | 0);
    const upgraded = st >= 2;
    const rnd = seeded(91);
    const doorX = 1200 / ART;
    const deskX = byKind.desk ? byKind.desk.x : 1030;
    const winX = byKind.window ? byKind.window.x : 240;

    // كابلات على السقف وعلى الحيطة
    for (let i = 0; i < 9; i++) {
        const x0 = Math.floor(rnd() * worldW);
        const len = 30 + Math.floor(rnd() * 90);
        const sag = 4 + Math.floor(rnd() * 8);
        const cableG = ctx.createLinearGradient(x0, 6, x0 + len, 6 + sag);
        cableG.addColorStop(0, i % 3 === 0 ? '#3a3348' : '#282134');
        cableG.addColorStop(0.5, i % 3 === 0 ? '#2a2434' : '#1d1826');
        cableG.addColorStop(1, '#141019');
        ctx.fillStyle = cableG;
        for (let j = 0; j < len; j += 1.1) {
            const yy = 6 + Math.sin((j / len) * Math.PI) * sag;
            roundRect(ctx, x0 + j, yy, 1.5, 0.95, 0.45);
            ctx.fill();
        }
        ctx.fillStyle = 'rgba(150, 132, 175, 0.09)';
        for (let j = 0; j < len; j += 1.5) {
            const yy = 6 + Math.sin((j / len) * Math.PI) * sag;
            roundRect(ctx, x0 + j, yy - 0.25, 1.1, 0.4, 0.2);
            ctx.fill();
        }
    }
    // كابل نازل من السقف لحد المكتب
    for (let j = 0; j < 60; j += 0.8) {
        const yy = 8 + j;
        const xx = deskX + 22 + Math.sin(j * 0.08) * 3;
        ctx.fillStyle = '#241e2e';
        roundRect(ctx, xx, yy, 1.6, 0.95, 0.45);
        ctx.fill();
        ctx.fillStyle = 'rgba(120, 104, 145, 0.15)';
        roundRect(ctx, xx + 0.25, yy + 0.15, 0.9, 0.4, 0.2);
        ctx.fill();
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
        // جسم الوحدة
        const fixG = ctx.createLinearGradient(0, 17.4, 0, 25.4);
        fixG.addColorStop(0, '#221d2e');
        fixG.addColorStop(1, '#0d0a14');
        roundRect(ctx, cx - 62, 17.4, 124, 8, 1.8);
        ctx.fillStyle = fixG;
        ctx.fill();
        // حوامل
        ctx.fillStyle = '#2a2434';
        roundRect(ctx, cx - 66, 16.6, 4, 9.6, 1);
        ctx.fill();
        roundRect(ctx, cx + 62, 16.6, 4, 9.6, 1);
        ctx.fill();
        // الأنبوبة
        if (st >= 1) {
            const tubeG = ctx.createLinearGradient(0, 19, 0, 24);
            tubeG.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
            tubeG.addColorStop(0.4, 'rgba(230, 242, 255, 0.92)');
            tubeG.addColorStop(1, 'rgba(170, 204, 255, 0.66)');
            roundRect(ctx, cx - 60, 19, 120, 4.8, 2.4);
            ctx.fillStyle = tubeG;
            ctx.fill();
        } else {
            roundRect(ctx, cx - 60, 19, 120, 4.8, 2.4);
            ctx.fillStyle = 'rgba(70, 76, 96, 0.35)';
            ctx.fill();
        }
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
    const drG = ctx.createLinearGradient(drX - 5, drY, drX + 5, drY + 4.4);
    drG.addColorStop(0, '#332c44');
    drG.addColorStop(1, '#14101d');
    roundRect(ctx, drX - 5, drY, 10, 4.4, 2);
    ctx.fillStyle = drG;
    ctx.fill();
    ctx.fillStyle = 'rgba(170, 152, 200, 0.30)';
    roundRect(ctx, drX - 4, drY + 0.5, 8, 0.9, 0.45);
    ctx.fill();
    ctx.fillStyle = '#2a2434';
    roundRect(ctx, drX - 8.4, drY + 1.2, 3.4, 1.2, 0.6);
    ctx.fill();
    roundRect(ctx, drX + 5, drY + 1.2, 3.4, 1.2, 0.6);
    ctx.fill();
    const lensG = ctx.createRadialGradient(drX + 0.5, drY + 4.6, 0.3, drX + 0.5, drY + 4.6, 2);
    lensG.addColorStop(0, '#e9fbff');
    lensG.addColorStop(1, 'rgba(120, 226, 255, 0.85)');
    roundRect(ctx, drX - 1, drY + 4, 3, 2.2, 1.1);
    ctx.fillStyle = lensG;
    ctx.fill();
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
    // البانل نفسه: زجاج مضيء بحواف مدورة
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, 'rgba(' + tint + ', 0.22)');
    g.addColorStop(0.45, 'rgba(' + tint + ', 0.08)');
    g.addColorStop(1, 'rgba(' + tint + ', 0.17)');
    roundRect(ctx, x, y, w, h, 1.8);
    ctx.fillStyle = g;
    ctx.fill();
    // خطوط بيانات مدورة
    const rows = Math.max(3, Math.floor(h / 4));
    for (let i = 0; i < rows; i++) {
        const ly = y + 2 + i * 4;
        const lw = Math.max(2, w * (0.25 + ((i * 37) % 60) / 100));
        const lg = ctx.createLinearGradient(x + 2, ly, x + 2 + lw, ly);
        lg.addColorStop(0, 'rgba(' + tint + ', ' + (0.46 + (i % 3) * 0.12).toFixed(2) + ')');
        lg.addColorStop(1, 'rgba(' + tint + ', ' + (0.16 + (i % 3) * 0.08).toFixed(2) + ')');
        ctx.fillStyle = lg;
        roundRect(ctx, x + 2, ly, lw, 1.1, 0.55);
        ctx.fill();
    }
    // لمعان علوي
    ctx.fillStyle = 'rgba(233, 251, 255, 0.10)';
    roundRect(ctx, x + 1, y + 0.8, w - 2, 1.4, 0.7);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    // إطار مدور
    roundRect(ctx, x, y, w, 1, 0.5);
    ctx.fillStyle = 'rgba(' + tint + ', 0.70)';
    ctx.fill();
    roundRect(ctx, x, y + h - 1, w, 1, 0.5);
    ctx.fillStyle = 'rgba(' + tint + ', 0.50)';
    ctx.fill();
    roundRect(ctx, x, y, 1, h, 0.5);
    ctx.fillStyle = 'rgba(' + tint + ', 0.42)';
    ctx.fill();
    roundRect(ctx, x + w - 1, y, 1, h, 0.5);
    ctx.fillStyle = 'rgba(' + tint + ', 0.42)';
    ctx.fill();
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
        roundRect(ctx, hx + 20 + i * 0.4, hy + 28 + i, 6 - i, 1, 0.5);
        ctx.fillStyle = 'rgba(79, 227, 255, ' + (0.16 - i * 0.02).toFixed(2) + ')';
        ctx.fill();
    }

    // 2) الحيطة الذكية: بانل كبير داكن بشبكة وحالة
    const swX = winX + 196;
    const swY = floorY - 104;
    // إطار البانل
    const swFrameG = ctx.createLinearGradient(swX - 2, swY - 2, swX + 60, swY + 42);
    swFrameG.addColorStop(0, '#1c2130');
    swFrameG.addColorStop(1, '#0a0c12');
    roundRect(ctx, swX - 2.4, swY - 2.4, 62.8, 44.8, 2.4);
    ctx.fillStyle = swFrameG;
    ctx.fill();
    const swG = ctx.createLinearGradient(swX, swY, swX + 58, swY + 40);
    swG.addColorStop(0, st >= 1 ? '#16202e' : '#101319');
    swG.addColorStop(1, st >= 1 ? '#0e1420' : '#0a0c12');
    roundRect(ctx, swX, swY, 58, 40, 1.8);
    ctx.fillStyle = swG;
    ctx.fill();
    // شبكة خفيفة
    ctx.fillStyle = 'rgba(79, 227, 255, 0.055)';
    for (let gx = 0; gx < 58; gx += 4) {
        roundRect(ctx, swX + gx, swY + 1, 0.5, 38, 0.25);
        ctx.fill();
    }
    for (let gy = 0; gy < 40; gy += 4) {
        roundRect(ctx, swX + 1, swY + gy, 56, 0.5, 0.25);
        ctx.fill();
    }
    // لمعان الزجاج
    ctx.fillStyle = 'rgba(200, 235, 255, 0.05)';
    roundRect(ctx, swX + 1.2, swY + 1, 55.6, 3, 1.5);
    ctx.fill();
    if (st >= 2) {
        for (let i = 0; i < 5; i++) {
            const bG = ctx.createLinearGradient(0, swY + 26 - i, 0, swY + 34 + i);
            bG.addColorStop(0, 'rgba(233, 251, 255, 0.85)');
            bG.addColorStop(0.35, 'rgba(79, 227, 255, 0.55)');
            bG.addColorStop(1, 'rgba(79, 227, 255, 0.18)');
            roundRect(ctx, swX + 5 + i * 10, swY + 26 - i, 3.4, 8 + i * 2, 1.2);
            ctx.fillStyle = bG;
            ctx.fill();
        }
        roundRect(ctx, swX + 4, swY + 34, 22, 2, 1);
        ctx.fillStyle = 'rgba(255, 79, 163, 0.55)';
        ctx.fill();
        roundRect(ctx, swX + 30, swY + 34, 14, 2, 1);
        ctx.fillStyle = 'rgba(79, 227, 255, 0.45)';
        ctx.fill();
    } else if (st >= 1) {
        roundRect(ctx, swX + 5, swY + 32, 30, 2, 1);
        ctx.fillStyle = 'rgba(79, 227, 255, 0.24)';
        ctx.fill();
        roundRect(ctx, swX + 5, swY + 36, 16, 2, 1);
        ctx.fillStyle = 'rgba(79, 227, 255, 0.16)';
        ctx.fill();
    }

    // 3) أوضبة كبسولة: حرف مضيء على السرير
    px(ctx, bedX - 4, floorY - 26, 4, 22, 'rgba(79, 227, 255, 0.25)');
    px(ctx, bedX - 3, floorY - 25, 2, 20, 'rgba(79, 227, 255, 0.55)');

    // 4) كيبورد هولوجرام قدام المكتب
    for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 3; j++) {
            roundRect(ctx, deskX - 26 + i * 5, floorY - 20 + j * 2, 3.2, 1.2, 0.6);
            ctx.fillStyle = 'rgba(120, 220, 255, ' + (0.14 + (i + j) % 2 * 0.08).toFixed(2) + ')';
            ctx.fill();
        }
    }

    // 5) تلاجة ذكية: شاشة على الباب
    const fsG = ctx.createLinearGradient(fridgeX - 2, floorY - 46, fridgeX + 12, floorY - 30);
    fsG.addColorStop(0, '#152233');
    fsG.addColorStop(1, '#0a1119');
    roundRect(ctx, fridgeX - 2.4, floorY - 46.4, 14.8, 16.8, 1.8);
    ctx.fillStyle = fsG;
    ctx.fill();
    ctx.fillStyle = 'rgba(200, 235, 255, 0.10)';
    roundRect(ctx, fridgeX - 1.4, floorY - 45.4, 12.8, 1.6, 0.8);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
        const lineG = ctx.createLinearGradient(fridgeX, 0, fridgeX + 10, 0);
        lineG.addColorStop(0, 'rgba(79, 227, 255, ' + (0.45 + i * 0.1).toFixed(2) + ')');
        lineG.addColorStop(1, 'rgba(79, 227, 255, 0.12)');
        roundRect(ctx, fridgeX, floorY - 44 + i * 3, 10, 1, 0.5);
        ctx.fillStyle = lineG;
        ctx.fill();
    }
    roundRect(ctx, fridgeX + 1, floorY - 32, 6, 1, 0.5);
    ctx.fillStyle = 'rgba(255, 79, 163, 0.6)';
    ctx.fill();

    // 6) تليفزيون بقى بانل رقيق طاير
    roundRect(ctx, tvX - 20, floorY - 40.4, 40, 1.4, 0.7);
    ctx.fillStyle = 'rgba(79, 227, 255, 0.30)';
    ctx.fill();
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
    roundRect(ctx, portX - 3.4, portY - 3.4, 7.8, 7.8, 2.2);
    ctx.fillStyle = '#0d1018';
    ctx.fill();
    const pkG = ctx.createRadialGradient(portX, portY, 0.4, portX, portY, 3.6);
    pkG.addColorStop(0, '#2b3a4a');
    pkG.addColorStop(1, '#131b26');
    roundRect(ctx, portX - 2.2, portY - 2.2, 5.4, 5.4, 1.6);
    ctx.fillStyle = pkG;
    ctx.fill();
    const neonDot = ctx.createRadialGradient(portX, portY, 0.2, portX, portY, 2.2);
    neonDot.addColorStop(0, '#ffd0e6');
    neonDot.addColorStop(1, 'rgba(255, 79, 163, 0.8)');
    roundRect(ctx, portX - 1.2, portY - 1.2, 3.4, 3.4, 1.4);
    ctx.fillStyle = neonDot;
    ctx.fill();
    for (let j = 0; j < 40; j += 0.9) {
        const xx = portX + Math.sin(j * 0.13) * 4;
        roundRect(ctx, xx, portY + 4 + j, 1.3, 0.95, 0.45);
        ctx.fillStyle = '#1a1420';
        ctx.fill();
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
    const pyG = ctx.createLinearGradient(0, holoY - 34, 0, holoY);
    pyG.addColorStop(0, 'rgba(233, 251, 255, 0.16)');
    pyG.addColorStop(0.5, 'rgba(79, 227, 255, 0.10)');
    pyG.addColorStop(1, 'rgba(79, 227, 255, 0.02)');
    ctx.fillStyle = pyG;
    ctx.beginPath();
    ctx.moveTo(holoX, holoY - 34);
    ctx.lineTo(holoX + 15, holoY);
    ctx.lineTo(holoX - 15, holoY);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    roundRect(ctx, holoX - 6, holoY - 34.4, 12, 1.2, 0.6);
    ctx.fillStyle = 'rgba(233, 251, 255, 0.45)';
    ctx.fill();
    const holoBoxG = ctx.createLinearGradient(holoX - 4, holoY - 30, holoX + 4, holoY - 22);
    holoBoxG.addColorStop(0, 'rgba(120, 220, 255, 0.42)');
    holoBoxG.addColorStop(1, 'rgba(79, 227, 255, 0.16)');
    roundRect(ctx, holoX - 4.4, holoY - 30.4, 8.8, 8.8, 2);
    ctx.fillStyle = holoBoxG;
    ctx.fill();
    roundRect(ctx, holoX - 2, holoY - 28, 4, 4, 1.2);
    ctx.fillStyle = 'rgba(233, 251, 255, 0.55)';
    ctx.fill();
    roundRect(ctx, holoX - 14, holoY - 1.4, 28, 1.4, 0.7);
    ctx.fillStyle = 'rgba(79, 227, 255, 0.32)';
    ctx.fill();

    // 10) شرايط إضاءة مخفية في السقف
    for (let x = 40; x < worldW; x += 220) {
        const stripG = ctx.createLinearGradient(x, 0, x + 60, 0);
        stripG.addColorStop(0, 'rgba(79, 227, 255, 0)');
        stripG.addColorStop(0.5, 'rgba(79, 227, 255, 0.30)');
        stripG.addColorStop(1, 'rgba(79, 227, 255, 0)');
        roundRect(ctx, x, 11, 60, 1.2, 0.6);
        ctx.fillStyle = stripG;
        ctx.fill();
        roundRect(ctx, x + 6, 12.4, 48, 0.9, 0.45);
        ctx.fillStyle = 'rgba(79, 227, 255, 0.08)';
        ctx.fill();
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
        const vG = ctx.createLinearGradient(vx, vy, vx + 22, vy + 11);
        vG.addColorStop(0, '#2b2236');
        vG.addColorStop(1, '#171220');
        roundRect(ctx, vx, vy, 22, 11, 1.4);
        ctx.fillStyle = vG;
        ctx.fill();
        ctx.fillStyle = 'rgba(10, 8, 14, 0.7)';
        for (let i = 0; i < 5; i++) {
            roundRect(ctx, vx + 2, vy + 1.4 + i * 1.9, 18, 0.8, 0.4);
            ctx.fill();
        }
        ctx.fillStyle = 'rgba(160, 142, 175, 0.16)';
        roundRect(ctx, vx + 0.8, vy + 0.6, 20.4, 0.8, 0.4);
        ctx.fill();
    }
    // علب كابلات على الحيطة
    for (let x = 150; x < worldW; x += 232) {
        const bx = x + Math.floor(rnd() * 30);
        const by = floorY - 52;
        const bG = ctx.createLinearGradient(bx, by, bx + 9, by + 12);
        bG.addColorStop(0, '#2a2236');
        bG.addColorStop(1, '#151020');
        roundRect(ctx, bx, by, 9, 12, 1);
        ctx.fillStyle = bG;
        ctx.fill();
        ctx.fillStyle = 'rgba(170, 150, 185, 0.20)';
        roundRect(ctx, bx + 0.8, by + 0.6, 7.4, 0.8, 0.4);
        ctx.fill();
        ctx.fillStyle = 'rgba(79, 227, 255, 0.35)';
        roundRect(ctx, bx + 2, by + 3, 5, 0.9, 0.45);
        ctx.fill();
        // سلك نازل
        ctx.fillStyle = '#120e18';
        for (let j = 0; j < 10; j++) {
            roundRect(ctx, bx + 4 + Math.sin(j * 0.4) * 2, by + 12 + j, 0.9, 0.9, 0.4);
            ctx.fill();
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
        const sG = ctx.createLinearGradient(sx2, sy2, sx2 + w, sy2 + h);
        sG.addColorStop(0, col);
        sG.addColorStop(1, 'rgba(20, 16, 28, 0.18)');
        roundRect(ctx, sx2, sy2, w, h, Math.min(w, h) * 0.28);
        ctx.fillStyle = sG;
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        roundRect(ctx, sx2 + 0.6, sy2 + 0.5, w - 1.2, 0.8, 0.4);
        ctx.fill();
    }
    // بقع رطوبة وشقوق
    for (let i = 0; i < 40; i++) {
        const bx = Math.floor(rnd() * worldW);
        const by = floorY - 100 + Math.floor(rnd() * 60);
        const w = 6 + Math.floor(rnd() * 22);
        ctx.fillStyle = 'rgba(10, 8, 16, 0.22)';
        roundRect(ctx, bx, by, w, 1, 0.5);
        ctx.fill();
        ctx.fillStyle = 'rgba(10, 8, 16, 0.12)';
        roundRect(ctx, bx + 2, by + 1.1, w - 4, 0.9, 0.45);
        ctx.fill();
    }
    // مواسير صغيرة على الوزرة
    const pipeG = ctx.createLinearGradient(0, floorY - 47, 0, floorY - 44);
    pipeG.addColorStop(0, 'rgba(120, 106, 136, 0.34)');
    pipeG.addColorStop(1, 'rgba(58, 48, 70, 0.34)');
    roundRect(ctx, 0, floorY - 46.4, worldW, 1.4, 0.7);
    ctx.fillStyle = pipeG;
    ctx.fill();
    ctx.fillStyle = 'rgba(70, 60, 84, 0.55)';
    for (let x = 0; x < worldW; x += 34) {
        roundRect(ctx, x, floorY - 47.4, 2, 3.4, 0.7);
        ctx.fill();
    }

    // الأرض: خربشة، بلاط مخلوع، ومصرف
    for (let i = 0; i < 70; i++) {
        const fx = Math.floor(rnd() * worldW);
        const fy2 = floorY + 3 + Math.floor(rnd() * (H - floorY - 4));
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(12, 9, 16, 0.28)' : 'rgba(190, 150, 110, 0.06)';
        roundRect(ctx, fx, fy2, 2 + Math.floor(rnd() * 8), 0.9, 0.45);
        ctx.fill();
    }
    for (let x = 260; x < worldW; x += 420) {
        const dx = x + Math.floor(rnd() * 40);
        const dy = floorY + 8 + Math.floor(rnd() * 8);
        const tG = ctx.createLinearGradient(dx, dy, dx + 14, dy + 6);
        tG.addColorStop(0, '#1e1720');
        tG.addColorStop(1, '#0d0910');
        roundRect(ctx, dx, dy, 14, 6, 1.2);
        ctx.fillStyle = tG;
        ctx.fill();
        ctx.fillStyle = 'rgba(100, 84, 110, 0.30)';
        for (let i = 0; i < 3; i++) {
            roundRect(ctx, dx + 2.4, dy + 1.2 + i * 1.4, 9, 0.7, 0.35);
            ctx.fill();
        }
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
    drawDoor(ctx, 1200 / ART, fy);   // الباب كان بيتحسب بوحدات غلط فكان بره الكادر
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
