// story1/pixel.js
// كل الرسم هنا بيكسل آرت 16-بت: بنرسم على شاشة داخلية صغيرة (216 بكسل طول)،
// بألوان محدودة، وبعدين نكبّرها من غير تنعيم، فالبكسل يبقى مربعات واضحة زي SNES.
// الأوضة بترسم مرة واحدة على خلفية كبيرة، وكل فريم بناخد الجزء اللي الكاميرا شايفاه بس،
// عشان يفضل 60 فريم على الموبايل.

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

// ---------- أجزاء الشخصيات ----------
// الشخصية حوالي 40 بكسل طول: راس 10 + جسم 12 + رجلين 16، ودراعين على الجناب.
// الحركة بتيجي من تبديل الرجلين والدراعين، فالمشي يبقى ناعم.

const A_HEAD = [
    '.hhhhhhhh...',
    'hhhhhhhhhh..',
    'hhhsssshh...',
    'hhsssssshh..',
    '.hssssssh...',
    '.hwskswsh...',
    '.hssssssh...',
    '.hsssddsh...',
    '..sSSSSs....',
    '...dddd.....',
    '....ss......',
];
const A_HEAD_BLINK = A_HEAD.slice(0, 5).concat(['.hssssssh...']).concat(A_HEAD.slice(6));

const A_TORSO = [
    '..bbbbbb....',
    '.bbbbbbbb...',
    '.bbbbbbbb...',
    'bbbbbbbbbb..',
    'bbbbbbbbbb..',
    'bBbbbbbbBb..',
    'bBbbbbbbBb..',
    'bBBBBBBBBb..',
    '.BBBBBBBB...',
    '.BBBBBBBB...',
    '..BBBBBB....',
    '..BBBBBB....',
    '..BBBBBB....',
];

const A_ARM_FWD = ['.bb', '.bb', '.bb', '.bb', '.bb', '.BB', '.BB', '.SS', '.ss', '.dd', '...'];
const A_ARM_BACK = ['.cc', '.cc', '.cc', '.cc', '.cc', '.cc', '.cc', '.SS', '.ss', '.dd', '...'];

const A_LEGS_STAND = [
    '..JJJ.JJJ...',
    '..JJJ.JJJ...',
    '..JJJ.JJJ...',
    '..JJJ.JJJ...',
    '..JJJ.JJJ...',
    '..JJJ.JJJ...',
    '..JJJ.JJJ...',
    '..JJJ.JJJ...',
    '..JJJ.JJJ...',
    '..jjj.jjj...',
    '..jjj.jjj...',
    '.kkkk.kkkk..',
    '.kkkk.kkkk..',
];
const A_LEGS_A = [
    '..JJJ.JJJ...',
    '.JJJ...JJJ..',
    '.JJJ...JJJ..',
    'JJJ.....JJJ.',
    'JJJ.....JJJ.',
    'JJJ.....JJJ.',
    'JJJ.....JJJ.',
    'JJJ.....JJJ.',
    'JJJ.....JJJ.',
    'jjj.....jjj.',
    'jjj.....jjj.',
    'kkkk...kkkk.',
    'kkkk...kkkk.',
];
const A_LEGS_B = [
    '..JJJ.JJJ...',
    '..JJJ.JJJ...',
    '...JJJJJ....',
    '...JJJJJ....',
    '...JJJJJ....',
    '...JJJJJ....',
    '...JJJJJ....',
    '...JJJJJ....',
    '...JJJJJ....',
    '...jjjjj....',
    '...jjjjj....',
    '..kkkkkkk...',
    '..kkkkkkk...',
];

// ويليام: أطول شوية، قميص فاتح، وشعره أبيض
const W_HEAD = [
    '.wwwwwwwww..',
    'wwwwwwwwww..',
    'wwwssssww...',
    'wwssssssww..',
    '.wssssssw...',
    '.wskssksw...',
    '.wssssssw...',
    '.wssSSssw...',
    '..sSSSSs....',
    '...dddd.....',
    '....ss......',
];
const W_TORSO = [
    '..wwwwww....',
    '.wwwwwwww...',
    '.wwwwwwww...',
    'wwwwwwwwww..',
    'wwwwwwwwww..',
    'wWwwwwwwWw..',
    'wWwwwwwwWw..',
    'wWWWWWWWWw..',
    '.WWWWWWWW...',
    '.WWWWWWWW...',
    '..WWWWWW....',
    '..WWWWWW....',
    '..WWWWWW....',
];
const W_ARM_FWD = ['.ww', '.ww', '.ww', '.ww', '.ww', '.WW', '.WW', '.SS', '.ss', '.dd', '...'];
const W_ARM_BACK = ['.PP', '.PP', '.PP', '.PP', '.PP', '.PP', '.PP', '.SS', '.ss', '.dd', '...'];
const W_LEGS_STAND = A_LEGS_STAND.map(function (r) { return r.replace(/J/g, 'P').replace(/j/g, 'p'); });
const W_LEGS_A = A_LEGS_A.map(function (r) { return r.replace(/J/g, 'P').replace(/j/g, 'p'); });
const W_LEGS_B = A_LEGS_B.map(function (r) { return r.replace(/J/g, 'P').replace(/j/g, 'p'); });

// سالم: أندرويد معدني بعين حمرا
const S_HEAD = [
    '.mmmmmmmm...',
    'mMMMMMMMMm..',
    'mMmmmmmmMm..',
    'mMmmmmmmMm..',
    '.mmmmmmmm...',
    '.mMrMMrMm...',
    '.mmmmmmmm...',
    '.mMMMMMMm...',
    '..nnnnnn....',
    '...kkkk.....',
    '....nn......',
];
const S_TORSO = [
    '..mmmmmm....',
    '.mMMMMMMm...',
    '.mmmmmmmm...',
    'mMmmmmmmMm..',
    'mMmnMMnMMm..',
    'mMmnMMnMMm..',
    'mMMMMMMMm...',
    '.MMMMMMM....',
    '.MMMMMMM....',
    '..MMMMM.....',
    '..MMMMM.....',
    '..MMMMM.....',
    '..MMMMM.....',
];
const S_ARM_FWD = ['.mm', '.mm', '.mm', '.mm', '.mm', '.MM', '.MM', '.MM', '.nn', '.nn', '...'];
const S_ARM_BACK = ['.nn', '.nn', '.nn', '.nn', '.nn', '.nn', '.nn', '.nn', '.nn', '.nn', '...'];
const S_LEGS_STAND = A_LEGS_STAND.map(function (r) { return r.replace(/J/g, 'n').replace(/j/g, 'M'); });
const S_LEGS_A = A_LEGS_A.map(function (r) { return r.replace(/J/g, 'n').replace(/j/g, 'M'); });
const S_LEGS_B = A_LEGS_B.map(function (r) { return r.replace(/J/g, 'n').replace(/j/g, 'M'); });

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

// تركيب الشخصية: راس + جسم + رجلين + دراعين، مع حركة مشي ونَفَس
function drawCharacter(ctx, x, floorY, parts, opts) {
    const o = opts || {};
    const flip = !!o.flip;
    const phase = o.phase || 0;
    const moving = !!o.moving;
    const step = moving ? Math.sin(phase * Math.PI * 2) : 0;
    const bob = moving ? (Math.abs(Math.cos(phase * Math.PI * 2)) > 0.72 ? 1 : 0) : (o.breathe ? 1 : 0);
    const legs = moving ? (step > 0.4 ? parts.legsA : (step < -0.4 ? parts.legsB : parts.legsStand)) : parts.legsStand;
    const armFwd = moving ? (step > 0 ? parts.armFwd : parts.armBack) : parts.armBack;
    const armBack = moving ? (step > 0 ? parts.armBack : parts.armFwd) : parts.armFwd;
    const armLift = moving ? (step > 0.4 ? -1 : (step < -0.4 ? 1 : 0)) : 0;

    const legsH = parts.legsStand.length;
    const torsoH = parts.torso.length;
    const headH = parts.head.length;
    const legsY = Math.round(floorY - legsH + 1);
    const torsoY = legsY - torsoH + 2;
    const headY = torsoY - headH + 2 - bob;
    const baseX = Math.round(x - 6);

    if (o.down) {
        // واقع على الأرض، جسمه ممدود ناحية الشمال
        ctx.save();
        ctx.translate(Math.round(x) + 8, Math.round(floorY) - 3);
        ctx.rotate(-Math.PI / 2);
        drawMap(ctx, parts.legsStand, -6, -legsH, flip);
        drawMap(ctx, parts.torso, -6, -legsH - torsoH + 2, flip);
        drawMap(ctx, parts.head, -6, -legsH - torsoH - headH + 4, flip);
        ctx.restore();
        return;
    }

    drawMap(ctx, armBack, baseX - 1, torsoY + 2 + armLift, flip);
    drawMap(ctx, legs, baseX, legsY, flip);
    drawMap(ctx, parts.torso, baseX, torsoY, flip);
    drawMap(ctx, armFwd, baseX + 9, torsoY + 2 - armLift, flip);
    drawMap(ctx, parts.head, baseX, headY, flip);
}

export function drawArthur(ctx, x, floorY, opts) {
    const o = opts || {};
    drawCharacter(ctx, x, floorY, {
        head: o.blink ? A_HEAD_BLINK : A_HEAD, torso: A_TORSO,
        armFwd: A_ARM_FWD, armBack: A_ARM_BACK,
        legsStand: A_LEGS_STAND, legsA: A_LEGS_A, legsB: A_LEGS_B,
    }, o);
}

export function drawWilliam(ctx, x, floorY, opts) {
    drawCharacter(ctx, x, floorY, {
        head: W_HEAD, torso: W_TORSO,
        armFwd: W_ARM_FWD, armBack: W_ARM_BACK,
        legsStand: W_LEGS_STAND, legsA: W_LEGS_A, legsB: W_LEGS_B,
    }, opts || {});
}

export function drawSalem(ctx, x, floorY, opts) {
    const o = opts || {};
    drawCharacter(ctx, x, floorY, {
        head: S_HEAD, torso: S_TORSO,
        armFwd: S_ARM_FWD, armBack: S_ARM_BACK,
        legsStand: S_LEGS_STAND, legsA: S_LEGS_A, legsB: S_LEGS_B,
    }, o);
    // عين سالم الحمرا بتلمع
    ctx.fillStyle = 'rgba(232, 67, 63, 0.22)';
    ctx.fillRect(Math.round(x) - 3, Math.round(floorY) - 34, 6, 1);
    ctx.fillRect(Math.round(x) - 2, Math.round(floorY) - 35, 4, 1);
}

// تكبير الشاشة الصغيرة على الشاشة من غير تنعيم
export function blit(ctx, buffer, view) {
    ctx.imageSmoothingEnabled = false;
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

function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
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
    // سقف غامق فوق، وحيطة بورق جدران، وشريط خشب تحت
    px(ctx, 0, 0, worldW, floorY, '#3b3044');
    const rnd = seeded(7);

    // ورق جدران: خطوط رأسية + نقشة معينات باهتة
    for (let x = 0; x < worldW; x += 16) {
        px(ctx, x, 12, 1, floorY - 50, 'rgba(150, 130, 165, 0.07)');
        px(ctx, x + 1, 12, 1, floorY - 50, 'rgba(16, 12, 22, 0.16)');
    }
    // بقع ودرجات في الدهان
    for (let i = 0; i < 90; i++) {
        const x = Math.floor(rnd() * worldW);
        const y = 14 + Math.floor(rnd() * (floorY - 70));
        px(ctx, x, y, 3 + Math.floor(rnd() * 9), 1, rnd() > 0.5 ? 'rgba(180, 160, 195, 0.045)' : 'rgba(14, 10, 20, 0.10)');
    }

    // شريط خشب تحت (wainscot)
    const wainTop = floorY - 40;
    px(ctx, 0, wainTop, worldW, 40, '#42303a');
    for (let x = 0; x < worldW; x += 26) {
        px(ctx, x, wainTop + 2, 1, 34, 'rgba(14, 10, 16, 0.35)');
        px(ctx, x + 1, wainTop + 2, 1, 34, 'rgba(150, 132, 160, 0.07)');
        px(ctx, x + 6, wainTop + 6, 14, 1, 'rgba(160, 140, 170, 0.05)');
        px(ctx, x + 6, wainTop + 12, 14, 1, 'rgba(255, 220, 190, 0.04)');
    }
    px(ctx, 0, wainTop - 3, worldW, 3, '#4a3c52');
    px(ctx, 0, wainTop - 3, worldW, 1, '#6b5772');
    px(ctx, 0, wainTop, worldW, 1, 'rgba(10, 8, 14, 0.7)');
    // وزرة
    px(ctx, 0, floorY - 5, worldW, 5, '#3c2b1f');
    px(ctx, 0, floorY - 5, worldW, 1, '#5b4230');
    px(ctx, 0, floorY - 1, worldW, 1, '#1a1210');
}

function drawCeiling(ctx, worldW, floorY) {
    // سقف وعارضة خشب، وشبح ظل تحت السقف
    px(ctx, 0, 0, worldW, 10, '#241c2b');
    px(ctx, 0, 10, worldW, 2, '#171119');
    px(ctx, 0, 12, worldW, 4, 'rgba(12, 9, 18, 0.35)');
    for (let x = 0; x < worldW; x += 64) {
        px(ctx, x, 0, 3, 12, '#2e2436');
        px(ctx, x, 0, 1, 12, '#3d3048');
    }
    // ماسورة على السقف
    px(ctx, 0, 13, worldW, 2, '#3a2f42');
    px(ctx, 0, 13, worldW, 1, '#54465f');
}

function drawFloor(ctx, worldW, floorY, H) {
    px(ctx, 0, floorY, worldW, H - floorY, '#33241b');
    const rnd = seeded(21);
    // بلاط خشب بمنظور: الصفوف بتكبر كل ما تقرب
    let y = floorY;
    let row = 0;
    while (y < H) {
        const hRow = 4 + Math.floor(row * 0.7);
        px(ctx, 0, y, worldW, hRow, 'rgba(122, 84, 54, ' + (0.08 + row * 0.008 + rnd() * 0.03).toFixed(3) + ')');
        px(ctx, 0, y + hRow, worldW, 1, 'rgba(10, 7, 12, 0.18)');
        const offset = Math.floor(rnd() * 40);
        for (let x = -offset; x < worldW; x += 30 + Math.floor(rnd() * 14)) {
            px(ctx, x, y, 1, hRow, 'rgba(10, 7, 12, 0.16)');
        }
        y += hRow + 1;
        row += 1;
    }
    // لمعة النور على البلاط
    for (let i = 0; i < 70; i++) {
        const x = Math.floor(rnd() * worldW);
        const yy = floorY + 2 + Math.floor(rnd() * (H - floorY - 3));
        px(ctx, x, yy, 2 + Math.floor(rnd() * 4), 1, 'rgba(190, 140, 96, 0.07)');
    }
    // خط التقاء الحيطة بالأرض
    px(ctx, 0, floorY, worldW, 1, 'rgba(8, 6, 12, 0.8)');
    // لمعة نور دافية على البلاط تحت النجفة والمكتب
    const gl = ctx.createLinearGradient(0, floorY, 0, H);
    gl.addColorStop(0, 'rgba(255, 190, 120, 0.05)');
    gl.addColorStop(1, 'rgba(255, 190, 120, 0)');
    ctx.fillStyle = gl;
    ctx.fillRect(0, floorY, worldW, H - floorY);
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


function drawWindow(ctx, x, floorY) {
    const w = 50;
    const h = 46;
    const top = floorY - 84;
    const left = x - w / 2;
    const glow = ctx.createRadialGradient(x, top + h / 2, 4, x, top + h / 2, 80);
    glow.addColorStop(0, 'rgba(130, 180, 230, 0.30)');
    glow.addColorStop(1, 'rgba(130, 180, 230, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(left - 80, top - 80, w + 160, h + 160);

    px(ctx, left - 2, top - 2, w + 4, h + 4, PALETTE.T);
    px(ctx, left - 2, top - 2, w + 4, 1, PALETTE.t);
    px(ctx, left, top, w, h, PALETTE.k);

    for (let i = 0; i < h - 2; i++) {
        const tt = i / h;
        px(ctx, left + 1, top + 1 + i, w - 2, 1, 'rgb(' + Math.round(26 + tt * 44) + ',' + Math.round(32 + tt * 26) + ',' + Math.round(62 + tt * 26) + ')');
    }
    const rnd = seeded(3);
    for (let i = 0; i < 14; i++) {
        px(ctx, left + 2 + Math.floor(rnd() * (w - 4)), top + 2 + Math.floor(rnd() * 14), 1, 1,
            rnd() > 0.5 ? 'rgba(255,255,255,0.8)' : 'rgba(200,215,255,0.45)');
    }
    // قمر
    px(ctx, left + w - 13, top + 5, 6, 6, 'rgba(236, 240, 255, 0.95)');
    px(ctx, left + w - 11, top + 4, 4, 4, 'rgba(252, 253, 255, 1)');

    // مدينة
    const heights = [12, 8, 15, 10, 17, 12, 7, 14, 11, 16, 9, 13];
    let bx = left + 1;
    for (let i = 0; i < heights.length && bx < left + w - 2; i++) {
        const bh = heights[i];
        const by = top + h - 2 - bh;
        px(ctx, bx, by, 3, bh, 'rgba(12, 10, 22, 0.95)');
        for (let wy = by + 2; wy < top + h - 3; wy += 3) {
            if (rnd() > 0.45) px(ctx, bx + 1, wy, 1, 1, rnd() > 0.5 ? 'rgba(255, 208, 130, 0.9)' : 'rgba(150, 200, 235, 0.7)');
        }
        bx += 4;
    }
    px(ctx, left + 4, top + 2, 1, h - 6, 'rgba(255, 255, 255, 0.07)');
    // قوائم
    px(ctx, left + Math.floor(w / 2), top, 1, h, PALETTE.T);
    px(ctx, left, top + Math.floor(h / 2), w, 1, PALETTE.T);
    // ستارة
    px(ctx, left + w - 3, top - 2, 7, h + 5, PALETTE.P);
    px(ctx, left + w - 2, top - 1, 2, h + 3, PALETTE.p);
    px(ctx, left + w + 2, top - 1, 2, h + 3, PALETTE.P);
    for (let i = 0; i < 3; i++) px(ctx, left + w - 2 + i * 2, top - 1, 1, h + 3, 'rgba(16, 12, 26, 0.25)');
    // حفة
    px(ctx, left - 4, top + h + 2, w + 8, 2, PALETTE.t);
    px(ctx, left - 4, top + h + 4, w + 8, 1, PALETTE.u);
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
    px(ctx, left, top, w, h, PALETTE.T);
    px(ctx, left, top, w, 1, PALETTE.t);
    px(ctx, left + 1, top + 1, w - 2, h - 2, PALETTE.u);
    const shelves = [top + 1, top + 16, top + 31];
    const rnd = seeded(11);
    const bookColors = [PALETTE.r, PALETTE.b, PALETTE.a, PALETTE.v, PALETTE.p, PALETTE.m, PALETTE.A];
    for (let s = 0; s < shelves.length; s++) {
        const sy = shelves[s];
        px(ctx, left + 1, sy + 13, w - 2, 2, PALETTE.t);
        px(ctx, left + 1, sy + 15, w - 2, 1, PALETTE.k);
        let bx = left + 2;
        while (bx < left + w - 4) {
            const bw = 2 + Math.floor(rnd() * 3);
            const bh = 7 + Math.floor(rnd() * 6);
            px(ctx, bx, sy + 13 - bh, bw, bh, bookColors[Math.floor(rnd() * bookColors.length)]);
            px(ctx, bx, sy + 13 - bh, bw, 1, 'rgba(255, 255, 255, 0.2)');
            bx += bw + 1;
        }
        if (s === 1) {
            px(ctx, left + w - 9, sy + 6, 6, 7, PALETTE.M);
            px(ctx, left + w - 8, sy + 7, 4, 2, PALETTE.m);
        }
        if (s === 2) {
            px(ctx, left + 3, sy + 8, 4, 5, PALETTE.A);
            px(ctx, left + 4, sy + 9, 2, 3, PALETTE.a);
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

    px(ctx, left, top, bw, bh, PALETTE.n);
    px(ctx, left, top, bw, 1, PALETTE.M);
    px(ctx, left + bw - 3, top, 3, bh, PALETTE.M);
    px(ctx, left, top + bh - 2, bw, 2, PALETTE.k);
    px(ctx, left + 2, top + 2, bw - 7, bh - 5, PALETTE.k);
    px(ctx, left + bw - 2, top + 4, 1, 1, PALETTE.m);
    px(ctx, left + bw - 2, top + 7, 1, 1, PALETTE.m);
    px(ctx, left + 3, top + bh, 2, 3, PALETTE.k);
    px(ctx, left + bw - 6, top + bh, 2, 3, PALETTE.k);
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

export function buildRoom(worldW, H, floorY, props) {
    const canvas = createBuffer(worldW, H);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    drawWall(ctx, worldW, floorY);
    drawCeiling(ctx, worldW, floorY);
    drawFloor(ctx, worldW, floorY, H);
    drawWallProps(ctx, floorY);

    const byKind = {};
    for (let i = 0; i < props.length; i++) byKind[props[i].kind] = props[i];

    // اللي على الحيطة
    if (byKind.window) drawWindow(ctx, byKind.window.x, floorY);
    if (byKind.poster) drawPoster(ctx, byKind.poster.x, floorY);
    if (byKind.shelf) drawShelf(ctx, byKind.shelf.x, floorY);
    drawWallBits(ctx, floorY);

    // اللي على الأرض
    drawRug(ctx, 640, floorY, H);
    if (byKind.bed) drawBed(ctx, byKind.bed.x, floorY);
    if (byKind.sink) drawSink(ctx, byKind.sink.x, floorY);
    if (byKind.fridge) drawFridge(ctx, byKind.fridge.x, floorY);
    if (byKind.plant) drawPlant(ctx, byKind.plant.x, floorY);
    if (byKind.guitar) drawGuitar(ctx, byKind.guitar.x, floorY);
    if (byKind.desk) drawDesk(ctx, byKind.desk.x, floorY);
    let tvRect = null;
    if (byKind.tv) {
        drawTVStand(ctx, byKind.tv.x, floorY);
        tvRect = drawTVBody(ctx, byKind.tv.x, floorY);
    }
    drawDoor(ctx, 1200, floorY);
    drawLamp(ctx, 640, floorY);

    // طبقة الليل: نغيّم الأوضة، ونسيب بقع النور
    const light = createBuffer(worldW, H);
    const lctx = light.getContext('2d');
    lctx.fillStyle = 'rgba(8, 6, 14, 0.40)';
    lctx.fillRect(0, 0, worldW, H);
    lctx.globalCompositeOperation = 'destination-out';
    const holes = [
        { x: 640, y: floorY - 4, r: 120, a: 1 },
        { x: byKind.tv ? byKind.tv.x : 340, y: floorY - 24, r: 86, a: 1 },
        { x: byKind.window ? byKind.window.x : 240, y: floorY - 60, r: 92, a: 0.85 },
        { x: byKind.desk ? byKind.desk.x + 18 : 1048, y: floorY - 30, r: 86, a: 1 },
        { x: 1200, y: floorY - 8, r: 48, a: 0.6 },
        { x: 450, y: floorY - 70, r: 54, a: 0.35 },
    ];
    for (let i = 0; i < holes.length; i++) {
        const h = holes[i];
        const g = lctx.createRadialGradient(h.x, h.y, 2, h.x, h.y, h.r);
        g.addColorStop(0, 'rgba(0, 0, 0, ' + h.a + ')');
        g.addColorStop(0.5, 'rgba(0, 0, 0, ' + (h.a * 0.6).toFixed(2) + ')');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        lctx.fillStyle = g;
        lctx.fillRect(h.x - h.r, h.y - h.r, h.r * 2, h.r * 2);
    }
    lctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(light, 0, 0);

    // دفا النور
    ctx.globalCompositeOperation = 'lighter';
    const warm = ctx.createRadialGradient(640, floorY - 30, 8, 640, floorY - 30, 140);
    warm.addColorStop(0, 'rgba(255, 172, 92, 0.18)');
    warm.addColorStop(1, 'rgba(255, 172, 92, 0)');
    ctx.fillStyle = warm;
    ctx.fillRect(490, floorY - 180, 300, 230);
    const cool = ctx.createRadialGradient(340, floorY - 24, 4, 340, floorY - 24, 100);
    cool.addColorStop(0, 'rgba(120, 190, 235, 0.14)');
    cool.addColorStop(1, 'rgba(120, 190, 235, 0)');
    ctx.fillStyle = cool;
    ctx.fillRect(240, floorY - 124, 200, 180);
    ctx.globalCompositeOperation = 'source-over';

    return { canvas: canvas, tvRect: tvRect, floorY: floorY };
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
