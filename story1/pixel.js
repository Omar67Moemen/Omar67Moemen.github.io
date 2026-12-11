// story1/pixel.js
// كل الرسم هنا بيكسل آرت 16-بت: بنرسم على شاشة داخلية صغيرة (320x180)،
// بألوان محدودة، وبعدين نكبّرها بعدد صحيح من غير تنعيم، فالبكسل يبقى مربعات واضحة زي SNES.
// الفايدة كمان إن الرسم خفيف على الموبايل.

// لوحة ألوان محدودة، 16 لون بالظبط. خليك جوه الحدود دي عشان الشكل يفضل 16-بت.
export const PALETTE = {
    k: '#141018', // أسود
    w: '#f6f1e7', // أبيض دافي
    a: '#f0c46a', // كهرماني، نور الباب
    s: '#c98f6a', // جلد
    S: '#8a5a3f', // جلد في الضل
    b: '#4a7f9e', // بلوفر آرثر
    B: '#2b4a63', // بلوفر آرثر في الضل
    p: '#5b4a6b', // هدوم ويليام
    P: '#3a2f47', // هدوم ويليام في الضل
    m: '#9aa6b2', // معدن فاتح
    M: '#5c6672', // معدن غامق
    r: '#ed313e', // عين سالم
    g: '#241d2c', // الحيطة
    n: '#2f2739', // الأرضية
    v: '#4e7a4a', // أخضر الزرعة
    d: '#6b4a3a', // خشب
};

// سبرايت 10 بكسل عرض و 14 طول. كل حرف = بكسل، والنقطة معناها فراغ.
// بدّل الجداول دي بسبرايتاتكم من Aseprite، بنفس المقاس.
export const ARTHUR = [
    '...kkkk...',
    '..kkkkkk..',
    '..ksssk...',
    '..ksssk...',
    '..ksksk...',
    '...kkk....',
    '..bbbbbb..',
    '.sbbbbbbs.',
    '.sbbbbbbs.',
    '..bbbbbb..',
    '..BBBBBB..',
    '..BB..BB..',
    '..BB..BB..',
    '..kk..kk..',
];

export const WILLIAM = [
    '...wwww...',
    '..wwwwww..',
    '..wssssw..',
    '..wssssw..',
    '..wswssw..',
    '...PPP....',
    '..pppppp..',
    '.spppppps.',
    '.spppppps.',
    '..pppppp..',
    '..PPPPPP..',
    '..PP..PP..',
    '..PP..PP..',
    '..kk..kk..',
];

export const SALEM = [
    '..MMMMMM..',
    '..mmmmmm..',
    '..mrmmmm..',
    '..mmmmmm..',
    '...mmmm...',
    '.mmmmmmmm.',
    'mmMmmmmMmm',
    '.mmmmmmmm.',
    '..mmmmmm..',
    '..MM..MM..',
    '..MM..MM..',
    '..MM..MM..',
    '..MM..MM..',
    '..kk..kk..',
];

// شاشة الرسم الصغيرة. بنرسم عليها، وبعدين نكبّرها مرة واحدة.
export function createBuffer(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return canvas;
}

// رسم سبرايت بكسل بكسل. flip بيقلبه في اتجاه الحركة.
export function drawSprite(ctx, rows, x, y, flip) {
    const px = Math.round(x);
    const py = Math.round(y);
    for (let row = 0; row < rows.length; row++) {
        const line = rows[row];
        for (let col = 0; col < line.length; col++) {
            const ch = line[col];
            if (ch === '.') continue;
            const color = PALETTE[ch];
            if (!color) continue;
            const cx = flip ? px + (line.length - 1 - col) : px + col;
            ctx.fillStyle = color;
            ctx.fillRect(cx, py + row, 1, 1);
        }
    }
}

// تكبير الشاشة الصغيرة على شاشة الموبايل بعدد صحيح وبالنص، من غير تنعيم.
export function blit(ctx, buffer, view) {
    ctx.imageSmoothingEnabled = false;
    const scale = Math.max(1, Math.floor(Math.min(view.width / buffer.width, view.height / buffer.height)));
    const w = buffer.width * scale;
    const h = buffer.height * scale;
    const x = Math.round((view.width - w) / 2);
    const y = Math.round((view.height - h) / 2);
    ctx.fillStyle = '#0b0910';
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.drawImage(buffer, 0, 0, buffer.width, buffer.height, x, y, w, h);
    return { x: x, y: y, width: w, height: h, scale: scale };
}
