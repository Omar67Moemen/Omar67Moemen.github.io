// story1/sprites.js
// الشخصيات بشر، مرسومين بخطوط ناعمة (vector) على شاشة اللعبة نفسها بنفس دقة الأوضة.
// الجسم كله مبني على نفس الهيكل بتاع المشي: ورك، ركبة، كاحل، كتف، كوع، إيد.
// الوجه مقروء: عينين، حاجب، مناخير، بق. مفيش ماسك ولا عباية.

const SPEC = {
    arthur: {
        h: 62,
        skin: '#e8b48f', skinShade: '#c98f6b', skinDark: '#a9714f',
        hair: '#241c26', hairLight: '#3b2f42',
        top: '#2f3a4e', topShade: '#212a3a', topDark: '#161d29',
        pants: '#2b3347', pantsShade: '#1d2431',
        shoe: '#e9e7de', sole: '#2bd6c4',
        eye: '#1a1420', brow: '#1d1622',
        build: 1, beard: false, glow: 'rgba(120, 208, 255, 0.55)',
        beanie: '#2bd6c4', beanieDark: '#178f88', beanieLight: '#6ff0e2',
        hood: '#3a465c',
        pack: '#3d4459', packShade: '#252a38', packStrap: '#ff4fa3',
    },
    william: {
        h: 64,
        skin: '#d9a882', skinShade: '#b98a68', skinDark: '#9a6d4e',
        hair: '#d8d3c9', hairLight: '#efeae0',
        top: '#cfc9bd', topShade: '#a9a294', topDark: '#847d70',
        pants: '#4b4358', pantsShade: '#342e40',
        shoe: '#241f2a',
        eye: '#1a1420', brow: '#cfc9bd',
        build: 1.06, beard: true, glow: 'rgba(255, 205, 150, 0.35)',
    },
    salem: {
        h: 65,
        skin: '#d6b79c', skinShade: '#b3927a', skinDark: '#8d6f5b',
        hair: '#191520', hairLight: '#2a2434',
        top: '#23212c', topShade: '#17151e', topDark: '#0e0d14',
        pants: '#16141c', pantsShade: '#0d0c12',
        shoe: '#0b0a10',
        eye: '#ff3b34', brow: '#2a2732',
        build: 1.02, beard: false, glow: 'rgba(255, 84, 78, 0.45)',
    },
};

function knee(hx, hy, fx, fy, l1, l2, bend) {
    let dx = fx - hx, dy = fy - hy;
    let d = Math.sqrt(dx * dx + dy * dy);
    const max = l1 + l2 - 0.001;
    if (d > max) { const k = max / (d || 1); dx *= k; dy *= k; d = max; }
    if (d < Math.abs(l1 - l2) + 0.001) d = Math.abs(l1 - l2) + 0.001;
    const base = Math.atan2(dy, dx);
    const cosA = (d * d + l1 * l1 - l2 * l2) / (2 * d * l1);
    const ang = Math.acos(Math.max(-1, Math.min(1, cosA)));
    const a = base + bend * ang;
    return { x: hx + Math.cos(a) * l1, y: hy + Math.sin(a) * l1 };
}

function tapered(ctx, x1, y1, x2, y2, w1, w2, color) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / len, ny = dx / len;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2);
    ctx.lineTo(x2 + nx * w2 / 2, y2 + ny * w2 / 2);
    ctx.lineTo(x2 - nx * w2 / 2, y2 - ny * w2 / 2);
    ctx.lineTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath(); ctx.arc(x1, y1, w1 / 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x2, y2, w2 / 2, 0, Math.PI * 2); ctx.fill();
}

function legPose(t, moving, stride, lift) {
    if (!moving) return { x: 0, y: 0 };
    const u = ((t % 1) + 1) % 1;
    if (u < 0.62) {
        const k = u / 0.62;
        return { x: stride * (0.5 - k), y: 0 };
    }
    const k = (u - 0.62) / 0.38;
    return { x: stride * (-0.5 + k), y: -Math.sin(Math.PI * k) * lift };
}

function render(ctx, x, floorY, spec, opts) {
    const o = opts || {};
    const s = o.scale == null ? 1 : o.scale;
    const H = spec.h * s;
    const ph = o.phase || 0;
    const moving = !!o.moving && !o.down;
    const flip = !!o.flip;

    ctx.save();
    ctx.translate(x, floorY);
    if (flip) ctx.scale(-1, 1);
    if (o.squash && o.squash !== 1) ctx.scale(1 + (1 - o.squash) * 0.45, o.squash);
    if (o.down) {
        const t = Math.min(1, Math.max(0, o.downT == null ? 1 : o.downT));
        const ease = t * t * (3 - 2 * t);
        ctx.translate(-0.1 * H * ease, -0.02 * H * ease);
        ctx.rotate(-1.15 * ease);
    }

    const lean = (o.lean || 0) * (H / 62) * 0.01;
    if (lean) ctx.rotate(lean);

    const stride = moving ? 0.30 * H : 0;
    const lift = 0.10 * H;
    const bob = moving ? Math.abs(Math.sin(ph * Math.PI * 2)) * 0.020 * H : 0;
    const hipY = -0.46 * H - bob * 0.5;
    const shoulderY = -0.775 * H - bob * 0.8;
    const hipW = 0.085 * H * spec.build;
    const shoW = 0.125 * H * spec.build;
    const l1 = 0.235 * H, l2 = 0.215 * H;

    const fFront = legPose(ph, moving, stride, lift);
    const fBack = legPose(ph + 0.5, moving, stride, lift);
    const armSwing = moving ? Math.sin(ph * Math.PI * 2) : 0;

    // ---------- الرجل ----------
    function drawLeg(foot, tone, pants, shoe, hipOff) {
        const hx = hipOff, hy = hipY;
        const fx = foot.x, fy = foot.y - 0.035 * H;
        const kn = knee(hx, hy, fx, fy, l1, l2, 1);
        tapered(ctx, hx, hy, kn.x, kn.y, 0.105 * H, 0.082 * H, pants);
        tapered(ctx, kn.x, kn.y, fx, fy, 0.076 * H, 0.055 * H, pants);
        // جزمة
        tapered(ctx, fx - 0.012 * H, fy + 0.008 * H, fx + 0.075 * H, fy + 0.012 * H, 0.062 * H, 0.030 * H, shoe);
    }

    // ---------- الدراع ----------
    function drawArm(shoulderX, handX, handY, w1, w2, color, sleeve) {
        const ex = (shoulderX + handX) / 2 + 0.012 * H;
        const ey = (shoulderY + handY) / 2 + 0.012 * H;
        tapered(ctx, shoulderX, shoulderY + 0.02 * H, ex, ey, w1, w2, sleeve || color);
        tapered(ctx, ex, ey, handX, handY, w2, w2 * 0.72, color);
        // كف
        ctx.beginPath();
        ctx.arc(handX, handY, w2 * 0.55, 0, Math.PI * 2);
        ctx.fillStyle = spec.skin;
        ctx.fill();
    }

    // الرجل والدراع البعيدين
    drawLeg(fBack, null, spec.pantsShade, spec.shoe, -0.030 * H);
    drawArm(-0.055 * H, -0.085 * H - armSwing * 0.055 * H, -0.40 * H, 0.070 * H, 0.052 * H, spec.skinShade, spec.topShade);

    // ---------- الشنطة (ورا الضهر) ----------
    if (spec.pack) {
        ctx.beginPath();
        ctx.moveTo(-shoW * 1.02, shoulderY + 0.02 * H);
        ctx.quadraticCurveTo(-shoW * 1.22, shoulderY + 0.02 * H, -shoW * 1.16, shoulderY + 0.10 * H);
        ctx.lineTo(-hipW * 1.15, hipY + 0.02 * H);
        ctx.quadraticCurveTo(-hipW * 1.20, hipY + 0.07 * H, -hipW * 0.85, hipY + 0.07 * H);
        ctx.lineTo(shoW * 0.9, hipY + 0.07 * H);
        ctx.quadraticCurveTo(shoW * 1.18, hipY + 0.06 * H, shoW * 1.12, hipY - 0.02 * H);
        ctx.lineTo(shoW * 1.05, shoulderY + 0.06 * H);
        ctx.quadraticCurveTo(shoW * 1.10, shoulderY + 0.01 * H, shoW * 0.95, shoulderY + 0.01 * H);
        ctx.closePath();
        const pg = ctx.createLinearGradient(-shoW, shoulderY, shoW, hipY);
        pg.addColorStop(0, spec.pack);
        pg.addColorStop(1, spec.packShade);
        ctx.fillStyle = pg;
        ctx.fill();
        // جيبة الشنطة
        ctx.beginPath();
        ctx.moveTo(-hipW * 0.9, hipY - 0.02 * H);
        ctx.lineTo(hipW * 0.9, hipY - 0.02 * H);
        ctx.lineTo(hipW * 0.85, hipY + 0.04 * H);
        ctx.lineTo(-hipW * 0.9, hipY + 0.04 * H);
        ctx.closePath();
        ctx.fillStyle = spec.packShade;
        ctx.fill();
    }

    // ---------- الجسم ----------
    ctx.beginPath();
    ctx.moveTo(-shoW, shoulderY);
    ctx.lineTo(shoW, shoulderY);
    ctx.lineTo(hipW, hipY + 0.02 * H);
    ctx.lineTo(-hipW, hipY + 0.02 * H);
    ctx.closePath();
    const tg = ctx.createLinearGradient(-shoW, shoulderY, shoW, hipY);
    tg.addColorStop(0, spec.top);
    tg.addColorStop(0.55, spec.topShade);
    tg.addColorStop(1, spec.topDark);
    ctx.fillStyle = tg;
    ctx.fill();

    // ياقة وجاكيت مفتوح
    ctx.beginPath();
    ctx.moveTo(-shoW * 0.55, shoulderY + 0.005 * H);
    ctx.lineTo(0, shoulderY + 0.10 * H);
    ctx.lineTo(shoW * 0.55, shoulderY + 0.005 * H);
    ctx.lineTo(shoW * 0.30, shoulderY - 0.012 * H);
    ctx.lineTo(0, shoulderY + 0.06 * H);
    ctx.lineTo(-shoW * 0.30, shoulderY - 0.012 * H);
    ctx.closePath();
    ctx.fillStyle = spec.topDark;
    ctx.fill();

    // حرف الجاكيت من تحت (بيتحرك مع المشي)
    const hemSwing = moving ? Math.sin(ph * Math.PI * 2) * 0.012 * H : 0;
    ctx.beginPath();
    ctx.moveTo(-hipW * 1.05, hipY + 0.01 * H);
    ctx.lineTo(hipW * 1.05, hipY + 0.01 * H);
    ctx.lineTo(hipW * 0.95 + hemSwing, hipY + 0.055 * H);
    ctx.lineTo(-hipW * 1.05 + hemSwing, hipY + 0.055 * H);
    ctx.closePath();
    ctx.fillStyle = spec.topShade;
    ctx.fill();

    // ---------- الرقبة والراس ----------
    const headR = 0.074 * H;
    const headY = shoulderY - headR * 1.34;
    tapered(ctx, 0, shoulderY + 0.01 * H, 0, shoulderY - 0.03 * H, 0.055 * H, 0.045 * H, spec.skinShade);

    // الوش
    ctx.beginPath();
    ctx.ellipse(0.006 * H, headY, headR * 0.94, headR * 1.06, 0.05, 0, Math.PI * 2);
    const fg = ctx.createLinearGradient(-headR, headY - headR, headR, headY + headR);
    fg.addColorStop(0, spec.skin);
    fg.addColorStop(0.7, spec.skin);
    fg.addColorStop(1, spec.skinShade);
    ctx.fillStyle = fg;
    ctx.fill();

    // ودن
    ctx.beginPath();
    ctx.ellipse(-headR * 0.72, headY + 0.004 * H, headR * 0.20, headR * 0.28, 0, 0, Math.PI * 2);
    ctx.fillStyle = spec.skinShade;
    ctx.fill();

    // شعر
    ctx.beginPath();
    ctx.moveTo(-headR * 0.98, headY - headR * 0.10);
    ctx.quadraticCurveTo(-headR * 1.15, headY - headR * 1.30, 0.01 * H, headY - headR * 1.18);
    ctx.quadraticCurveTo(headR * 1.10, headY - headR * 1.05, headR * 0.95, headY - headR * 0.42);
    ctx.quadraticCurveTo(headR * 0.55, headY - headR * 0.86, -headR * 0.10, headY - headR * 0.80);
    ctx.quadraticCurveTo(-headR * 0.62, headY - headR * 0.62, -headR * 0.98, headY - headR * 0.10);
    ctx.closePath();
    ctx.fillStyle = spec.hair;
    ctx.fill();
    // غرة على الجبهة
    ctx.beginPath();
    ctx.moveTo(-headR * 0.55, headY - headR * 0.72);
    ctx.quadraticCurveTo(headR * 0.45, headY - headR * 0.95, headR * 0.92, headY - headR * 0.18);
    ctx.quadraticCurveTo(headR * 0.55, headY - headR * 0.62, -headR * 0.10, headY - headR * 0.52);
    ctx.closePath();
    ctx.fillStyle = spec.hair;
    ctx.fill();
    // لمعة على الشعر
    ctx.beginPath();
    ctx.moveTo(-headR * 0.55, headY - headR * 0.98);
    ctx.quadraticCurveTo(headR * 0.10, headY - headR * 1.22, headR * 0.62, headY - headR * 0.85);
    ctx.strokeStyle = spec.hairLight;
    ctx.lineWidth = Math.max(0.5, headR * 0.16);
    ctx.lineCap = 'round';
    ctx.stroke();

    if (spec.beanie) {
        // كاب البيج
        ctx.beginPath();
        ctx.moveTo(-headR * 1.02, headY - headR * 0.28);
        ctx.quadraticCurveTo(-headR * 1.10, headY - headR * 1.32, 0.01 * H, headY - headR * 1.30);
        ctx.quadraticCurveTo(headR * 1.10, headY - headR * 1.26, headR * 1.00, headY - headR * 0.26);
        ctx.quadraticCurveTo(0, headY - headR * 0.62, -headR * 1.02, headY - headR * 0.28);
        ctx.closePath();
        const bg = ctx.createLinearGradient(-headR, headY - headR * 1.3, headR, headY - headR * 0.3);
        bg.addColorStop(0, spec.beanieLight);
        bg.addColorStop(0.45, spec.beanie);
        bg.addColorStop(1, spec.beanieDark);
        ctx.fillStyle = bg;
        ctx.fill();
        // حرف الكاب (الحتة المطوية)
        ctx.beginPath();
        ctx.moveTo(-headR * 1.02, headY - headR * 0.34);
        ctx.quadraticCurveTo(0, headY - headR * 0.72, headR * 1.00, headY - headR * 0.32);
        ctx.quadraticCurveTo(0, headY - headR * 0.52, -headR * 1.02, headY - headR * 0.34);
        ctx.closePath();
        ctx.fillStyle = spec.beanieDark;
        ctx.fill();
        // لمعة خفيفة على الكاب
        ctx.beginPath();
        ctx.moveTo(-headR * 0.70, headY - headR * 1.02);
        ctx.quadraticCurveTo(-headR * 0.10, headY - headR * 1.24, headR * 0.46, headY - headR * 0.96);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = Math.max(0.5, headR * 0.12);
        ctx.lineCap = 'round';
        ctx.stroke();
    }
    if (spec.hood) {
        // كاب الهودي ورا الرقبة
        ctx.beginPath();
        ctx.moveTo(-shoW * 1.05, shoulderY + 0.005 * H);
        ctx.quadraticCurveTo(-shoW * 0.95, shoulderY - 0.075 * H, 0, shoulderY - 0.085 * H);
        ctx.quadraticCurveTo(shoW * 0.95, shoulderY - 0.075 * H, shoW * 1.05, shoulderY + 0.005 * H);
        ctx.quadraticCurveTo(0, shoulderY + 0.045 * H, -shoW * 1.05, shoulderY + 0.005 * H);
        ctx.closePath();
        ctx.fillStyle = spec.hood;
        ctx.fill();
        // خيط الشنطة على الكتف
        ctx.beginPath();
        ctx.moveTo(-shoW * 0.55, shoulderY - 0.01 * H);
        ctx.lineTo(-shoW * 0.18, hipY - 0.03 * H);
        ctx.strokeStyle = spec.packStrap || spec.topShade;
        ctx.lineWidth = Math.max(0.6, H * 0.014);
        ctx.lineCap = 'round';
        ctx.stroke();
    }
    if (spec.beard) {
        ctx.beginPath();
        ctx.moveTo(-headR * 0.62, headY + headR * 0.35);
        ctx.quadraticCurveTo(0, headY + headR * 1.55, headR * 0.62, headY + headR * 0.30);
        ctx.quadraticCurveTo(headR * 0.30, headY + headR * 0.85, 0, headY + headR * 0.80);
        ctx.quadraticCurveTo(-headR * 0.30, headY + headR * 0.85, -headR * 0.62, headY + headR * 0.35);
        ctx.closePath();
        ctx.fillStyle = spec.hair;
        ctx.fill();
    }

    // ---------- الوجه ----------
    const eyeY = headY + 0.004 * H;
    const open = o.blink ? 0.14 : 1;
    ctx.fillStyle = spec.eye;
    // عين قريبة وعين بعيدة
    ctx.beginPath();
    ctx.ellipse(headR * 0.30, eyeY, headR * 0.13, headR * 0.16 * open, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-headR * 0.22, eyeY, headR * 0.11, headR * 0.15 * open, 0, 0, Math.PI * 2);
    ctx.fill();
    // حاجب
    ctx.strokeStyle = spec.brow;
    ctx.lineWidth = Math.max(0.5, headR * 0.15);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(headR * 0.14, eyeY - headR * 0.42);
    ctx.lineTo(headR * 0.46, eyeY - headR * 0.36);
    ctx.stroke();
    // مناخير
    ctx.strokeStyle = spec.skinDark;
    ctx.lineWidth = Math.max(0.4, headR * 0.10);
    ctx.beginPath();
    ctx.moveTo(headR * 0.62, eyeY + headR * 0.02);
    ctx.lineTo(headR * 0.52, eyeY + headR * 0.34);
    ctx.stroke();
    // بق
    if (!spec.beard) {
        ctx.strokeStyle = spec.skinDark;
        ctx.lineWidth = Math.max(0.4, headR * 0.10);
        ctx.beginPath();
        ctx.moveTo(headR * 0.10, eyeY + headR * 0.66);
        ctx.lineTo(headR * 0.44, eyeY + headR * 0.62);
        ctx.stroke();
    }

    if (spec === SPEC.salem) {
        // عين سالم بتحرق أحمر
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255, 60, 52, 0.30)';
        ctx.beginPath();
        ctx.arc(headR * 0.30, eyeY, headR * 0.42, 0, Math.PI * 2);
        ctx.arc(-headR * 0.22, eyeY, headR * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // الرجل والدراع القريبين
    drawLeg(fFront, null, spec.pants, spec.shoe, 0.030 * H);
    drawArm(0.045 * H, 0.075 * H + armSwing * 0.06 * H, -0.40 * H, 0.074 * H, 0.055 * H, spec.skin, spec.top);

    // شريحة النيون في الصدر (آرثر)
    if (spec === SPEC.arthur && (o.chips || 0) > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(88, 214, 255, ' + (0.16 + 0.12 * Math.min(3, o.chips)) + ')';
        ctx.beginPath();
        ctx.ellipse(0.01 * H, shoulderY + 0.10 * H, 0.05 * H, 0.032 * H, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // نور خفيف على الحرف (نور الأوضة)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = spec.glow;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = Math.max(0.6, 0.012 * H);
    ctx.beginPath();
    ctx.moveTo(-shoW * 0.95, shoulderY + 0.01 * H);
    ctx.lineTo(-hipW * 1.05, hipY);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
}

export function drawArthur(ctx, x, floorY, opts) { render(ctx, x, floorY, SPEC.arthur, opts); }
export function drawWilliam(ctx, x, floorY, opts) { render(ctx, x, floorY, SPEC.william, opts); }
export function drawSalem(ctx, x, floorY, opts) {
    render(ctx, x, floorY, SPEC.salem, opts);
    const o = opts || {};
    if (!o.down) {
        const s = o.scale == null ? 1 : o.scale;
        const H = SPEC.salem.h * s;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const cy = floorY - 0.85 * H;
        const g = ctx.createRadialGradient(x, cy, 1, x, cy, 0.13 * H);
        g.addColorStop(0, 'rgba(255, 70, 60, 0.20)');
        g.addColorStop(1, 'rgba(255, 70, 60, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, cy, 0.13 * H, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

export const SPRITE_HEIGHT = { arthur: SPEC.arthur.h, william: SPEC.william.h, salem: SPEC.salem.h };
