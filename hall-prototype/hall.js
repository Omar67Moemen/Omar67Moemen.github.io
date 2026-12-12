// hall.js — الصالة: مساحة 2040 بنور بارد. بترسم مرة واحدة على كانفس وبعدين الكاميرا تتحرك عليها.
import { drawWindowView } from './story1/pixel.js';

export const HALL = {
    worldWidth: 1500,
    pixelHeight: 170,
    floorY: 134,
    deadEndX: 1330,   // نهاية الصالة: المكان اللي بيحصل فيه
    K: 2,
};

function rr(ctx, x, y, w, h, r) {
    const q = Math.max(0.001, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + q, y);
    ctx.lineTo(x + w - q, y);
    ctx.arc(x + w - q, y + q, q, -Math.PI / 2, 0);
    ctx.lineTo(x + w, y + h - q);
    ctx.arc(x + w - q, y + h - q, q, 0, Math.PI / 2);
    ctx.lineTo(x + q, y + h);
    ctx.arc(x + q, y + h - q, q, Math.PI / 2, Math.PI);
    ctx.lineTo(x, y + q);
    ctx.arc(x + q, y + q, q, Math.PI, Math.PI * 1.5);
    ctx.closePath();
}

function seeded(seed) {
    let s = seed >>> 0;
    return function () {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}


// مدينة ٢٠٤٠ بره الزجاج: أبراج، شبابيك مولعة، نيون، ومطر خفيف
function cityView(ctx, x, y, w, h, rnd) {
    const sky = ctx.createLinearGradient(x, y, x, y + h);
    sky.addColorStop(0, '#0a1524');
    sky.addColorStop(0.55, '#122840');
    sky.addColorStop(1, '#0d1a2a');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);
    // هالة مدينة بعيدة
    const haze = ctx.createRadialGradient(x + w * 0.5, y + h * 0.72, 6, x + w * 0.5, y + h * 0.72, w * 0.7);
    haze.addColorStop(0, 'rgba(90, 180, 220, 0.16)');
    haze.addColorStop(1, 'rgba(90, 180, 220, 0)');
    ctx.fillStyle = haze;
    ctx.fillRect(x, y, w, h);
    // طبقتين أبراج
    for (let layer = 0; layer < 2; layer++) {
        const base = y + h * (layer === 0 ? 0.62 : 0.82);
        const col = layer === 0 ? '#0f2233' : '#0a1725';
        const lit = layer === 0 ? 'rgba(150, 210, 255, 0.45)' : 'rgba(190, 235, 255, 0.75)';
        let bx = x + 4;
        while (bx < x + w - 6) {
            const bw = 12 + rnd() * 22;
            const bh = (layer === 0 ? 26 : 34) + rnd() * (layer === 0 ? 44 : 58);
            ctx.fillStyle = col;
            ctx.fillRect(bx, base - bh, bw, bh);
            // شبابيك
            for (let wy2 = base - bh + 4; wy2 < base - 4; wy2 += 5) {
                for (let wx2 = bx + 2; wx2 < bx + bw - 2; wx2 += 4) {
                    if (rnd() > (layer === 0 ? 0.55 : 0.72)) {
                        ctx.fillStyle = lit;
                        ctx.fillRect(wx2, wy2, 1.6, 2);
                    }
                }
            }
            // لمبة حمرا على السطح
            if (rnd() > 0.6) {
                ctx.fillStyle = 'rgba(255, 90, 120, 0.9)';
                ctx.fillRect(bx + bw / 2, base - bh - 2, 1.6, 1.6);
            }
            bx += bw + 3 + rnd() * 6;
        }
    }
    // نيون على واجهة بعيدة
    for (let i = 0; i < 3; i++) {
        const nx = x + 10 + rnd() * (w - 30);
        const ny = y + h * (0.35 + rnd() * 0.35);
        const ng = ctx.createLinearGradient(nx, ny, nx, ny + 12);
        ng.addColorStop(0, i % 2 ? 'rgba(255, 79, 163, 0.85)' : 'rgba(120, 230, 255, 0.85)');
        ng.addColorStop(1, 'rgba(255, 255, 255, 0.1)');
        ctx.fillStyle = ng;
        ctx.fillRect(nx, ny, 2.2, 10);
    }
    // مطر
    ctx.strokeStyle = 'rgba(180, 220, 255, 0.18)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 26; i++) {
        const rx = x + rnd() * w;
        const ry = y + rnd() * h;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 1.2, ry + 5);
        ctx.stroke();
    }
    // زجاج: لمعة قطرية
    const gl = ctx.createLinearGradient(x, y, x + w, y + h);
    gl.addColorStop(0, 'rgba(200, 235, 255, 0.10)');
    gl.addColorStop(0.4, 'rgba(200, 235, 255, 0.02)');
    gl.addColorStop(1, 'rgba(200, 235, 255, 0.06)');
    ctx.fillStyle = gl;
    ctx.fillRect(x, y, w, h);
}

export function buildHall(time) {
    const W = HALL.worldWidth, H = HALL.pixelHeight, fy = HALL.floorY, K = HALL.K;
    const canvas = document.createElement('canvas');
    canvas.width = W * K;
    canvas.height = H * K;
    const ctx = canvas.getContext('2d');
    ctx.scale(K, K);
    ctx.imageSmoothingEnabled = true;
    const rnd = seeded(4041);

    // ---------- الحيطة البعيدة: زجاج كبير على المدينة ----------
    const wallG = ctx.createLinearGradient(0, 0, 0, fy);
    wallG.addColorStop(0, '#101826');
    wallG.addColorStop(0.45, '#182231');
    wallG.addColorStop(1, '#0d1420');
    ctx.fillStyle = wallG;
    ctx.fillRect(0, 0, W, fy);

    // زجاج طويل ورا الكولونات
    for (let x = 40; x < W - 40; x += 300) {
        const wx = x, wy = 22, ww = 210, wh = fy - 42;
        const gG = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        gG.addColorStop(0, '#0a1220');
        gG.addColorStop(1, '#122033');
        ctx.fillStyle = gG;
        rr(ctx, wx, wy, ww, wh, 2);
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        rr(ctx, wx, wy, ww, wh, 2);
        ctx.clip();
        cityView(ctx, wx, wy, ww, wh, rnd);
        ctx.restore();
        // إطار الزجاج
        ctx.strokeStyle = 'rgba(120, 200, 230, 0.22)';
        ctx.lineWidth = 1.2;
        rr(ctx, wx, wy, ww, wh, 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(120, 200, 230, 0.10)';
        ctx.lineWidth = 0.8;
        for (let i = 1; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(wx + (ww / 3) * i, wy + 1);
            ctx.lineTo(wx + (ww / 3) * i, wy + wh - 1);
            ctx.stroke();
        }
    }

    // ---------- أعمدة ----------
    for (let cx = 150; cx < W; cx += 250) {
        const cw = 26, top = 12;
        const cG = ctx.createLinearGradient(cx - cw / 2, top, cx + cw / 2, fy);
        cG.addColorStop(0, '#243244');
        cG.addColorStop(0.35, '#33465e');
        cG.addColorStop(0.75, '#1b2534');
        cG.addColorStop(1, '#0e1520');
        rr(ctx, cx - cw / 2, top, cw, fy - top, 2);
        ctx.fillStyle = cG;
        ctx.fill();
        // شق نيون بارد في نص العمود
        const seam = ctx.createLinearGradient(cx - 1, top, cx + 1, fy);
        seam.addColorStop(0, 'rgba(120, 230, 255, 0)');
        seam.addColorStop(0.4, 'rgba(120, 230, 255, 0.55)');
        seam.addColorStop(1, 'rgba(120, 230, 255, 0)');
        ctx.fillStyle = seam;
        rr(ctx, cx - 0.7, top + 6, 1.4, fy - top - 12, 0.7);
        ctx.fill();
        // قاعدة
        ctx.fillStyle = '#0c121c';
        rr(ctx, cx - cw / 2 - 5, fy - 5, cw + 10, 5, 1.6);
        ctx.fill();
    }

    // ---------- شاشات على الحيطة ----------
    for (let i = 0; i < 5; i++) {
        const sx = 250 + i * 250 + rnd() * 40, sy = 34 + rnd() * 10;
        const sw = 46, sh = 30;
        ctx.fillStyle = 'rgba(8, 12, 20, 0.85)';
        rr(ctx, sx - 2, sy - 2, sw + 4, sh + 4, 2);
        ctx.fill();
        const sg = ctx.createLinearGradient(sx, sy, sx, sy + sh);
        sg.addColorStop(0, 'rgba(60, 200, 230, 0.30)');
        sg.addColorStop(1, 'rgba(30, 90, 120, 0.14)');
        rr(ctx, sx, sy, sw, sh, 1.5);
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.fillStyle = 'rgba(150, 240, 255, 0.55)';
        for (let r = 0; r < 6; r++) {
            const lw = 8 + rnd() * (sw - 16);
            rr(ctx, sx + 4, sy + 4 + r * 4, lw, 1.1, 0.55);
            ctx.fill();
        }
        ctx.strokeStyle = 'rgba(120, 230, 255, 0.35)';
        ctx.lineWidth = 0.8;
        rr(ctx, sx, sy, sw, sh, 1.5);
        ctx.stroke();
    }

    // ---------- السقف: شرايط نور ----------
    for (let x = 60; x < W; x += 190) {
        const lg = ctx.createLinearGradient(x, 8, x + 90, 8);
        lg.addColorStop(0, 'rgba(190, 235, 255, 0)');
        lg.addColorStop(0.5, 'rgba(200, 240, 255, 0.75)');
        lg.addColorStop(1, 'rgba(190, 235, 255, 0)');
        ctx.fillStyle = lg;
        rr(ctx, x, 7, 90, 2.2, 1.1);
        ctx.fill();
    }

    // ---------- الأرض: رخام بارد + شرايط نور ----------
    const flG = ctx.createLinearGradient(0, fy, 0, H);
    flG.addColorStop(0, '#1a2230');
    flG.addColorStop(0.5, '#141a26');
    flG.addColorStop(1, '#0a0e16');
    ctx.fillStyle = flG;
    ctx.fillRect(0, fy, W, H - fy);
    // خطوط البلاط
    ctx.strokeStyle = 'rgba(120, 170, 200, 0.08)';
    ctx.lineWidth = 0.7;
    for (let x = 0; x < W; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, fy);
        ctx.lineTo(x - 30, H);
        ctx.stroke();
    }
    // شرايط نور على الأرض
    for (let x = 30; x < W; x += 250) {
        const sg = ctx.createLinearGradient(x, fy + 4, x + 150, fy + 4);
        sg.addColorStop(0, 'rgba(120, 230, 255, 0)');
        sg.addColorStop(0.5, 'rgba(120, 230, 255, 0.35)');
        sg.addColorStop(1, 'rgba(120, 230, 255, 0)');
        ctx.fillStyle = sg;
        rr(ctx, x, fy + 4, 150, 1.6, 0.8);
        ctx.fill();
        // انعكاس النور على البلاط
        const rg = ctx.createLinearGradient(0, fy + 4, 0, H);
        rg.addColorStop(0, 'rgba(120, 230, 255, 0.10)');
        rg.addColorStop(1, 'rgba(120, 230, 255, 0)');
        ctx.fillStyle = rg;
        ctx.fillRect(x + 10, fy + 5, 130, H - fy - 6);
    }

    // ---------- نهاية الصالة: حيطة مسدودة + نور بارد من فوق ----------
    const dx = HALL.deadEndX;
    const endG = ctx.createLinearGradient(dx - 90, 0, dx + 60, 0);
    endG.addColorStop(0, 'rgba(10, 16, 26, 0)');
    endG.addColorStop(0.55, '#101a28');
    endG.addColorStop(1, '#060a11');
    ctx.fillStyle = endG;
    ctx.fillRect(dx - 90, 0, W - dx + 90, fy);
    // حيطة نهاية الصالة: بانل كبير + شاشة + فتحة تهوية، عشان المكان يبان مسدود
    const backX = dx - 60, backW = W - backX;
    const bwG = ctx.createLinearGradient(backX, 0, backX + backW, fy);
    bwG.addColorStop(0, '#16202e');
    bwG.addColorStop(0.6, '#0e1622');
    bwG.addColorStop(1, '#070b12');
    ctx.fillStyle = bwG;
    ctx.fillRect(backX, 8, backW, fy - 8);
    // شبكة بانل
    ctx.strokeStyle = 'rgba(120, 180, 220, 0.10)';
    ctx.lineWidth = 0.8;
    for (let gx = backX; gx < W; gx += 26) {
        ctx.beginPath();
        ctx.moveTo(gx, 10);
        ctx.lineTo(gx, fy - 2);
        ctx.stroke();
    }
    for (let gy = 16; gy < fy; gy += 22) {
        ctx.beginPath();
        ctx.moveTo(backX, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
    }
    // شاشة كبيرة على حيطة النهاية
    const scx = backX + 46, scy = 40, scw = 92, sch = 44;
    ctx.fillStyle = 'rgba(6, 10, 16, 0.9)';
    rr(ctx, scx - 3, scy - 3, scw + 6, sch + 6, 3);
    ctx.fill();
    const scG = ctx.createLinearGradient(scx, scy, scx, scy + sch);
    scG.addColorStop(0, 'rgba(60, 200, 230, 0.30)');
    scG.addColorStop(1, 'rgba(20, 60, 90, 0.16)');
    rr(ctx, scx, scy, scw, sch, 2);
    ctx.fillStyle = scG;
    ctx.fill();
    ctx.fillStyle = 'rgba(170, 240, 255, 0.55)';
    for (let r = 0; r < 8; r++) {
        rr(ctx, scx + 6, scy + 6 + r * 5, 10 + rnd() * (scw - 24), 1.2, 0.6);
        ctx.fill();
    }
    ctx.strokeStyle = 'rgba(120, 230, 255, 0.4)';
    ctx.lineWidth = 0.9;
    rr(ctx, scx, scy, scw, sch, 2);
    ctx.stroke();
    // فتحة تهوية
    ctx.fillStyle = 'rgba(8, 12, 18, 0.9)';
    rr(ctx, backX + 16, fy - 34, 54, 16, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(140, 170, 200, 0.16)';
    for (let i = 0; i < 5; i++) {
        rr(ctx, backX + 19, fy - 32 + i * 3, 48, 1, 0.5);
        ctx.fill();
    }
    // عمودين بيقفلوا المكان
    [dx - 96, dx + 34].forEach((cx) => {
        const cG = ctx.createLinearGradient(cx - 12, 0, cx + 12, fy);
        cG.addColorStop(0, '#1b2634');
        cG.addColorStop(0.5, '#2b3c50');
        cG.addColorStop(1, '#0c121c');
        rr(ctx, cx - 12, 10, 24, fy - 10, 2);
        ctx.fillStyle = cG;
        ctx.fill();
    });
    // بقعة نور باردة على الأرض
    const pool = ctx.createRadialGradient(dx - 40, fy + 6, 4, dx - 40, fy + 6, 90);
    pool.addColorStop(0, 'rgba(150, 220, 255, 0.20)');
    pool.addColorStop(1, 'rgba(150, 220, 255, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(dx - 140, fy - 20, 220, H - fy + 20);

    // ---------- طبقة ظل عامة فوق الحيطة ----------
    const shade = ctx.createLinearGradient(0, 0, 0, fy);
    shade.addColorStop(0, 'rgba(6, 9, 14, 0.45)');
    shade.addColorStop(0.55, 'rgba(6, 9, 14, 0.12)');
    shade.addColorStop(1, 'rgba(6, 9, 14, 0.30)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, fy);

    return canvas;
}
