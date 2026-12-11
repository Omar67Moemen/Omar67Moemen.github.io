// story1/logo.js
// اسم اللعبة بخط بكسل حقيقي: كل حرف مرسوم مربعات، وحرف الO قفل.
// بيتحط على كانفس صغير جداً وبعدها يتكبّر بالCSS من غير تنعيم، فالبكسل يبان.

const G = {
    R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    // حرف الO هنا قفل: حلقة فوق وجسم فيه فتحة مفتاح
    LOCK: ['01110', '10001', '11111', '11011', '11011', '11111', '11111'],
};

const WORD = ['R', 'E', 'B', 'LOCK', 'O', 'T', 'E', 'D'];
const GW = 5;
const GH = 7;

export function drawLogo(canvas, opts) {
    const o = opts || {};
    const color = o.color || '#f6f1e7';
    const lockColor = o.lockColor || '#f0c46a';
    const gap = 1;
    const w = WORD.length * GW + (WORD.length - 1) * gap;
    const h = GH;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;

    let x = 0;
    for (let i = 0; i < WORD.length; i++) {
        const key = WORD[i];
        const rows = G[key];
        ctx.fillStyle = key === 'LOCK' ? lockColor : color;
        for (let r = 0; r < GH; r++) {
            const row = rows[r];
            for (let c = 0; c < GW; c++) {
                if (row[c] === '1') ctx.fillRect(x + c, r, 1, 1);
            }
        }
        x += GW + gap;
    }
    return { width: w, height: h };
}

export function sizeLogo(canvas, targetWidth) {
    const ratio = canvas.height / canvas.width;
    canvas.style.width = Math.round(targetWidth) + 'px';
    canvas.style.height = Math.round(targetWidth * ratio) + 'px';
}
