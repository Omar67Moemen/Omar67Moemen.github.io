// story1/sprites.js
// الشخصيات بترسم بخطوط ناعمة (vector) مش مربعات بيكسل، على شاشة اللعبة نفسها،
// فالستايل يقرب من هولو نايت: سيلويت غامق، ماسك فاتح بعينين فاضيين، عباية مزركشة، وطرح رفيعة.
// المشي بأنيميشن متصل: القدم بتثبت على الأرض في نص الدورة وبترتفع في النص التاني،
// والركبة بتتحسب بحساب مفصلي (two-bone IK) فمفيش قفزات ميكانيكية.

const SPEC = {
    arthur: {
        h: 62, build: 1,
        cloak: '#171523', cloak2: '#0a0910',
        mask: '#f0e8da', mask2: '#cdc2b1', eye: '#0a0810',
        rim: 'rgba(120, 208, 255, 0.55)',
        horn: 0.075, tilt: 0.06,
    },
    william: {
        h: 66, build: 1.08,
        cloak: '#1b1822', cloak2: '#0c0b11',
        mask: '#e8e0d2', mask2: '#b9ad9c', eye: '#0a0810',
        rim: 'rgba(255, 205, 150, 0.32)',
        horn: 0.062, tilt: -0.05,
    },
    salem: {
        h: 65, build: 1.03,
        cloak: '#12111c', cloak2: '#07070d',
        mask: '#cdd2dd', mask2: '#8b91a0', eye: '#ff3b34',
        rim: 'rgba(255, 84, 78, 0.5)',
        horn: 0.095, tilt: 0.02,
    },
};

function lerp(a, b, t) { return a + (b - a) * t; }

// مفصلة: نطلع مكان الركبة من الورك والقدم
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
    // طرف رفيع: مثلث ممدود من العرض الأول للعرض التاني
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
    // ناعم عند الوصلات
    ctx.beginPath(); ctx.arc(x1, y1, w1 / 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x2, y2, w2 / 2, 0, Math.PI * 2); ctx.fill();
}

function legPose(t, moving, stride, lift) {
    if (!moving) return { x: 0, y: 0 };
    const u = ((t % 1) + 1) % 1;
    if (u < 0.62) {                      // ثبات على الأرض: القدم بترجع بخط مستقيم
        const k = u / 0.62;
        return { x: stride * (0.5 - k), y: 0 };
    }
    const k = (u - 0.62) / 0.38;         // طيران: القدم بتتقدم في قوس
    return { x: stride * (-0.5 + k), y: -Math.sin(Math.PI * k) * lift };
}

function render(ctx, x, floorY, spec, opts) {
    const o = opts || {};
    const s = o.scale == null ? 1 : o.scale;
    const H = spec.h * s;
    const ph = o.phase || 0;
    const moving = !!o.moving && !o.down;
    const flip = !!o.flip;
    const c = o.chips || 0;

    ctx.save();
    ctx.translate(x, floorY);
    if (flip) ctx.scale(-1, 1);
    if (o.squash && o.squash !== 1) ctx.scale(1 + (1 - o.squash) * 0.45, o.squash);
    if (o.down) {
        // واقعة: الجسم بيلف لورا لحد ما يبقى على الأرض
        const t = Math.min(1, Math.max(0, o.downT == null ? 1 : o.downT));
        const ease = t * t * (3 - 2 * t);
        ctx.translate(-0.12 * H * ease, -0.03 * H * ease);
        ctx.rotate(-1.15 * ease);
    }

    // ميل الجسم (زحلقة أو جري)
    const lean = (o.lean || 0) * (H / 62) * 0.012;

    const stride = moving ? 0.32 * H : 0;
    const lift = 0.10 * H;
    const bob = moving ? Math.abs(Math.sin(ph * Math.PI * 2)) * 0.022 * H : 0;
    const hipY = -0.44 * H - bob * 0.5;
    const shoulderY = -0.72 * H - bob * 0.7;
    const l1 = 0.24 * H, l2 = 0.22 * H;

    if (lean) { ctx.rotate(lean); }

    // ذيل العباية بيتأخر عن الحركة
    const sway = moving ? Math.sin(ph * Math.PI * 2 + 0.9) * 0.045 * H - 0.03 * H : 0;
    const flutter = moving ? 0.012 * H : 0.006 * H;

    const fFront = legPose(ph, moving, stride, lift);
    const fBack = legPose(ph + 0.5, moving, stride, lift);

    function drawLeg(foot, tone, hipOff) {
        const hx = hipOff, hy = hipY;
        const fx = foot.x, fy = foot.y - 0.03 * H;
        const kn = knee(hx, hy, fx, fy, l1, l2, 1);
        tapered(ctx, hx, hy, kn.x, kn.y, 0.085 * H, 0.062 * H, tone);
        tapered(ctx, kn.x, kn.y, fx, fy, 0.058 * H, 0.032 * H, tone);
        // القدم: مدببة للأمام
        tapered(ctx, fx, fy, fx + 0.085 * H, fy + 0.004 * H, 0.038 * H, 0.014 * H, tone);
    }

    // الرجل والدراع البعيدين (أغمق)
    drawLeg(fBack, spec.cloak2, -0.038 * H);
    const armSwing = moving ? Math.sin(ph * Math.PI * 2) * 0.06 * H : 0;
    tapered(ctx, -0.02 * H, shoulderY + 0.02 * H, -0.10 * H - armSwing * 0.4, -0.50 * H, 0.06 * H, 0.03 * H, spec.cloak2);

    // العباية: من الكتفين لحد الطرف المزركش
    const hemY = -0.24 * H;
    const halfTop = 0.100 * H * spec.build;
    const halfBot = 0.235 * H * spec.build;
    ctx.beginPath();
    ctx.moveTo(-halfTop, shoulderY);
    ctx.bezierCurveTo(-halfTop - 0.05 * H, shoulderY + 0.16 * H, -halfBot + sway * 0.5, hemY - 0.12 * H, -halfBot + sway, hemY);
    const n = 5;
    for (let i = 1; i <= n; i++) {
        const t = i / n;
        const px2 = -halfBot + sway + (2 * halfBot) * t;
        const py2 = hemY + (i % 2 ? 0.032 * H : 0) + Math.sin(ph * Math.PI * 2 + i * 1.6) * flutter;
        ctx.lineTo(px2, py2);
    }
    ctx.bezierCurveTo(halfBot + sway * 0.5, hemY - 0.12 * H, halfTop + 0.05 * H, shoulderY + 0.16 * H, halfTop, shoulderY);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, shoulderY, 0, hemY + 0.05 * H);
    grad.addColorStop(0, spec.cloak);
    grad.addColorStop(1, spec.cloak2);
    ctx.fillStyle = grad;
    ctx.fill();

    // لمعة رقيقة على حرف العباية (نور الأوضة)
    // نور خفيف جوه العباية من ناحية النور، مش خط على الحرف
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const rg = ctx.createLinearGradient(-halfBot, shoulderY, halfTop * 0.5, hemY);
    rg.addColorStop(0, spec.rim.replace(/[0-9.]+\),$/, '0.20)'));
    rg.addColorStop(0.55, 'rgba(0,0,0,0)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(-halfTop, shoulderY);
    ctx.bezierCurveTo(-halfTop - 0.05 * H, shoulderY + 0.16 * H, -halfBot + sway * 0.5, hemY - 0.12 * H, -halfBot + sway, hemY);
    for (let i = n; i >= 1; i--) {
        const t2 = i / n;
        ctx.lineTo(-halfBot + sway + (2 * halfBot) * t2, hemY + 0.01 * H);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // الرجل والدراع القريبين
    drawLeg(fFront, spec.cloak, 0.038 * H);
    tapered(ctx, 0.02 * H, shoulderY + 0.02 * H, 0.10 * H + armSwing * 0.4, -0.49 * H, 0.062 * H, 0.03 * H, spec.cloak);

    // الرقبة والياقة
    ctx.fillStyle = spec.cloak2;
    ctx.beginPath();
    ctx.ellipse(0, shoulderY - 0.01 * H, 0.075 * H, 0.035 * H, 0, 0, Math.PI * 2);
    ctx.fill();

    // الماسك: بيضاوي فاتح بميل بسيط، وقرنين رفيعين
    const headY = shoulderY - 0.105 * H;
    const rx = 0.098 * H, ry = 0.112 * H;
    const tilt = spec.tilt + (moving ? Math.sin(ph * Math.PI * 4) * 0.02 : 0);
    // القرون
    ctx.fillStyle = spec.mask2;
    for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(side * 0.072 * H, headY - ry * 0.30);
        ctx.quadraticCurveTo(side * (0.085 + spec.horn) * H, headY - ry * 1.15, side * (0.098 + spec.horn * 0.75) * H, headY - ry * 1.18);
        ctx.quadraticCurveTo(side * (0.055 + spec.horn * 0.5) * H, headY - ry * 0.95, side * 0.012 * H, headY - ry * 0.72);
        ctx.closePath();
        ctx.fill();
    }
    ctx.save();
    ctx.translate(0, headY);
    ctx.rotate(tilt);
    const mg = ctx.createLinearGradient(0, -ry, 0, ry);
    mg.addColorStop(0, spec.mask);
    mg.addColorStop(1, spec.mask2);
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.moveTo(0, ry * 1.06);                       // دقن مدبب شوية
    ctx.bezierCurveTo(-rx * 0.55, ry * 0.86, -rx, ry * 0.35, -rx, -ry * 0.10);
    ctx.bezierCurveTo(-rx, -ry * 0.85, -rx * 0.5, -ry * 1.08, 0, -ry * 1.08);
    ctx.bezierCurveTo(rx * 0.5, -ry * 1.08, rx, -ry * 0.85, rx, -ry * 0.10);
    ctx.bezierCurveTo(rx, ry * 0.35, rx * 0.55, ry * 0.86, 0, ry * 1.06);
    ctx.closePath();
    ctx.fill();
    // ظل خفيف تحت الحاجب
    const sg = ctx.createLinearGradient(0, -ry * 0.6, 0, ry * 0.4);
    sg.addColorStop(0, 'rgba(60, 48, 40, 0.22)');
    sg.addColorStop(1, 'rgba(60, 48, 40, 0)');
    ctx.fillStyle = sg;
    ctx.fill();
    // العينين: فاضيين (سودا) في الماسك الفاتح
    const open = o.blink ? 0.12 : 1;
    ctx.fillStyle = spec.eye;
    for (let side = -1; side <= 1; side += 2) {
        ctx.save();
        ctx.translate(side * 0.042 * H, -0.008 * H);
        ctx.rotate(side * 0.22);
        ctx.beginPath();
        ctx.ellipse(0, 0, 0.026 * H, 0.040 * H * open, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    if (spec === SPEC.salem) {
        // عين سالم بتحرق أحمر
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255, 60, 52, 0.35)';
        for (let side = -1; side <= 1; side += 2) {
            ctx.beginPath();
            ctx.ellipse(side * 0.042 * H, -0.008 * H, 0.05 * H, 0.055 * H, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();

    // شريحة النيون في الصدر لما آرثر يجمع الشرايح
    if (spec === SPEC.arthur && c > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(88, 214, 255, ' + (0.14 + 0.10 * Math.min(3, c)) + ')';
        ctx.beginPath();
        ctx.ellipse(0, shoulderY + 0.10 * H, 0.055 * H, 0.035 * H, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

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
        // هالة العين الحمرا
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(x, floorY - 0.80 * H, 1, x, floorY - 0.80 * H, 0.11 * H);
        g.addColorStop(0, 'rgba(255, 70, 60, 0.18)');
        g.addColorStop(1, 'rgba(255, 70, 60, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, floorY - 0.80 * H, 0.11 * H, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

export const SPRITE_HEIGHT = { arthur: SPEC.arthur.h, william: SPEC.william.h, salem: SPEC.salem.h };
