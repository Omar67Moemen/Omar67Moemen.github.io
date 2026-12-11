// story1/sprites.js
// الشخصيات بترسم بالكود بدل خرايط الحروف، عشان نقدر نكبر المقاس ويزيد التفاصيل،
// ونعمل مشي بأنيميشن حقيقي (6 فريمات) ووقعة موت على مراحل.
// كل حاجة بترسم مستطيلات بكسل صحيحة (من غير تنعيم) فالرسم يفضل 16-بت نضيف.

const SKIN = { base: '#e9b78d', shade: '#cd8f66', dark: '#9c6748', deep: '#6f4630', light: '#f7cfa6' };
const LINE = '#140f1a';

const CHAR = {
    arthur: {
        h: 60,
        hair: { base: '#3a2a3f', shade: '#241a2a', light: '#54406b' },
        shirt: { base: '#5c93bc', shade: '#3c6689', dark: '#284d6d', light: '#7fb0d4' },
        pants: { base: '#4c5876', shade: '#333d54', dark: '#232a3c', light: '#63708f' },
        shoe: { base: '#241d29', shade: '#150f1a' },
        hairStyle: 'short',
        eye: '#221a2a',
        build: 1,
    },
    william: {
        h: 62,
        hair: { base: '#e6e2d8', shade: '#b9b4a8', light: '#ffffff' },
        shirt: { base: '#e8e2d4', shade: '#c3bcae', dark: '#9a9488', light: '#ffffff' },
        pants: { base: '#6c4f7c', shade: '#48335b', dark: '#2f2340', light: '#83638f' },
        shoe: { base: '#2a2130', shade: '#170f1c' },
        hairStyle: 'thin',
        eye: '#221a2a',
        build: 1.02,
        beard: true,
    },
    salem: {
        h: 61,
        hair: { base: '#3f4756', shade: '#2a303c', light: '#6a7686' },
        shirt: { base: '#6a7686', shade: '#3f4756', dark: '#262b36', light: '#93a0b0' },
        pants: { base: '#3f4756', shade: '#2a303c', dark: '#1b1f28', light: '#5a6373' },
        shoe: { base: '#1d2129', shade: '#101318' },
        hairStyle: 'metal',
        eye: '#e8433f',
        build: 1.0,
        robot: true,
    },
};

function r(ctx, x, y, w, h, color) {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// دايرة/بيضاوي بيكسل نضيف: كل سطر بنحسب عرضه
function blob(ctx, cx, cy, rx, ry, color) {
    for (let y = -ry; y < ry; y++) {
        const t = (y + 0.5) / ry;
        const w = Math.sqrt(Math.max(0, 1 - t * t)) * rx;
        if (w < 0.5) continue;
        r(ctx, cx - w, cy + y, w * 2, 1, color);
    }
}

// طرف (دراع/رجل) عبارة عن سلسلة مربعات على خط مستقيم، فالحواف تفضل بكسل نضيف
function limb(ctx, x, y, ang, len, th, color) {
    const steps = Math.max(2, Math.round(len));
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    for (let i = 0; i <= steps; i++) {
        const px = x + dx * i;
        const py = y + dy * i;
        const taper = th * (1 - 0.18 * (i / steps));
        r(ctx, px - taper / 2, py - taper / 2, taper, taper, color);
    }
}

function px(ctx, x, y, w, h, color) { r(ctx, x, y, w, h, color); }

function shadow(ctx, x, floorY, w) {
    // ظل ناعم واسع + ظل تلامس غامق تحت الرجلين
    for (let i = 0; i < 4; i++) {
        const hh = 3 - i;
        r(ctx, x - w / 2 + i * 2, floorY - 2 + i, w - i * 4, hh, 'rgba(6, 4, 10, ' + (0.14 + i * 0.09).toFixed(2) + ')');
    }
    r(ctx, x - w * 0.22, floorY - 1, w * 0.44, 2, 'rgba(4, 3, 8, 0.55)');
}

function ease(t) { return t * t * (3 - 2 * t); }
function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }

// -------------------- الوقفة والمشي --------------------

// مشي 6 فريمات: رجل قدام، رجل تحت الجسم، رجل ورا، وبعدها بالعكس + نطة الجسم
const WALK_KEYS = [
    { hipA: 0.78, hipB: -0.62, kneeA: 0.12, kneeB: 0.85, armA: -0.70, armB: 0.62, bob: 0 },
    { hipA: 0.40, hipB: -0.30, kneeA: 0.35, kneeB: 0.45, armA: -0.30, armB: 0.26, bob: -3 },
    { hipA: -0.34, hipB: 0.42, kneeA: 0.85, kneeB: 0.12, armA: 0.30, armB: -0.34, bob: -1 },
    { hipA: -0.62, hipB: 0.78, kneeA: 0.85, kneeB: 0.12, armA: 0.62, armB: -0.70, bob: 0 },
    { hipA: -0.30, hipB: 0.40, kneeA: 0.45, kneeB: 0.35, armA: 0.26, armB: -0.30, bob: -3 },
    { hipA: 0.42, hipB: -0.34, kneeA: 0.12, kneeB: 0.85, armA: -0.34, armB: 0.30, bob: -1 },
];

function walkKey(phase) {
    const p = ((phase % 1) + 1) % 1;
    return WALK_KEYS[Math.floor(p * 6) % 6];
}

// -------------------- الموت --------------------

// وقعة على 6 مراحل: ضربة → تراجع → الركب تخب → يقع → على الأرض
const DEATH_KEYS = [
    { t: 0.00, lean: 0, drop: 0, knee: 0, arms: 0, head: 0, shear: 0 },
    { t: 0.14, lean: -3, drop: 2, knee: 0.25, arms: 1.6, head: -3, shear: 0 },
    { t: 0.34, lean: -5, drop: 6, knee: 0.55, arms: 2.2, head: -5, shear: 1 },
    { t: 0.55, lean: -6, drop: 14, knee: 1.15, arms: 1.8, head: -6, shear: 3 },
    { t: 0.78, lean: -4, drop: 26, knee: 1.55, arms: 1.2, head: -4, shear: 7 },
    { t: 1.00, lean: 0, drop: 34, knee: 1.9, arms: 0.6, head: 0, shear: 12 },
];

function deathPose(t) {
    const x = clamp01(t);
    let a = DEATH_KEYS[0];
    let b = DEATH_KEYS[DEATH_KEYS.length - 1];
    for (let i = 0; i < DEATH_KEYS.length - 1; i++) {
        if (x >= DEATH_KEYS[i].t && x <= DEATH_KEYS[i + 1].t) {
            a = DEATH_KEYS[i];
            b = DEATH_KEYS[i + 1];
            break;
        }
    }
    const span = Math.max(0.0001, b.t - a.t);
    const k = ease(clamp01((x - a.t) / span));
    const mix = (p, q) => p + (q - p) * k;
    return {
        lean: mix(a.lean, b.lean),
        drop: mix(a.drop, b.drop),
        knee: mix(a.knee, b.knee),
        arms: mix(a.arms, b.arms),
        head: mix(a.head, b.head),
        shear: mix(a.shear, b.shear),
    };
}

// -------------------- الرسم --------------------

function drawBody(ctx, x, floorY, spec, pose) {
    const s = spec;
    const H = s.h;
    const hipY = floorY - Math.round(H * 0.34) + pose.drop;
    const shoulderY = floorY - Math.round(H * 0.72) + pose.drop;
    const headR = Math.round(H * 0.145);
    const headY = shoulderY - headR + 2 + pose.head;
    const shear = pose.shear || 0;

    // الجسم بيتمايل: كل سطر بيتزحزح حسب بعده عن الأرض
    const sh = (y) => Math.round((hipY - y) * shear * 0.02) * -1;

    // ظل
    shadow(ctx, x, floorY, Math.round(H * 0.42));

    // ---------- الرجلين ----------
    const legLen = Math.round(H * 0.34);
    const thigh = legLen * 0.55;
    const shin = legLen * 0.55;
    const legTh = Math.max(4, Math.round(H * 0.085));

    function leg(hipOff, hipAng, kneeBend, back) {
        const hx = x + hipOff + sh(hipY);
        const a1 = Math.PI / 2 + hipAng;
        const kneeX = hx + Math.cos(a1) * thigh;
        const kneeY = hipY + Math.sin(a1) * thigh;
        const a2 = a1 + kneeBend;
        const footX = kneeX + Math.cos(a2) * shin;
        const footY = kneeY + Math.sin(a2) * shin;
        const col = back ? s.pants.dark : s.pants.base;
        const col2 = back ? s.pants.dark : s.pants.shade;
        limb(ctx, hx, hipY, a1, thigh, legTh, col);
        limb(ctx, kneeX, kneeY, a2, shin, legTh - 1, col2);
        // الجزمة
        r(ctx, footX - legTh / 2 - 1, footY - 2, legTh + 3, 3, back ? s.shoe.shade : s.shoe.base);
        return { footX, footY };
    }

    leg(-2, pose.hipA, pose.kneeA, true);
    leg(2, pose.hipB, pose.kneeB, false);

    // ---------- الجسم ----------
    const torsoW = Math.round(H * 0.34);
    const waistW = Math.round(torsoW * 0.74);
    const torsoH = Math.max(1, hipY - shoulderY);
    for (let y = 0; y <= torsoH; y++) {
        const t = y / torsoH;
        const w = torsoW + (waistW - torsoW) * t;
        const yy = hipY - torsoH + y;
        const off = sh(yy);
        r(ctx, x - w / 2 + off, yy, w, 1, s.shirt.base);
        // ظل على الناحية البعيدة، ونور على الكتف
        r(ctx, x - w / 2 + off, yy, Math.max(2, w * 0.18), 1, s.shirt.shade);
        // حد النور على الناحية اللي فيها الضوء
        r(ctx, x + w / 2 + off - 1, yy, 1, 1, s.shirt.light);
        if (t > 0.72) r(ctx, x - w / 2 + off + w * 0.55, yy, w * 0.30, 1, s.shirt.light);
    }
    // تطور الشخصية: شريط نيون على الجاكيت، وبعده نور في الصدر
    const chips = pose.chips || 0;
    if (chips >= 1) {
        const trimY = hipY - Math.round(torsoH * 0.45);
        r(ctx, x - torsoW / 2 + 1 + sh(trimY), trimY, torsoW - 2, 1, '#4fe3ff');
        r(ctx, x - torsoW / 2 + 1 + sh(trimY), trimY + 1, torsoW - 2, 1, 'rgba(79, 227, 255, 0.35)');
    }
    if (chips >= 2) {
        const cy = hipY - Math.round(torsoH * 0.7);
        r(ctx, x - 1 + sh(cy), cy, 3, 3, '#e9fbff');
        ctx.fillStyle = 'rgba(79, 227, 255, 0.35)';
        ctx.fillRect(x - 4 + sh(cy), cy - 2, 9, 7);
    }

    // كسرات القماش
    for (let i = 0; i < 2; i++) {
        const fx = x - 2 + i * 4;
        for (let yy = hipY - Math.round(torsoH * 0.7); yy < hipY - 3; yy += 1) {
            const t2 = (hipY - yy) / Math.max(1, torsoH);
            px(ctx, fx + sh(yy) + (i === 0 ? -1 : 1), yy, 1, 1, t2 > 0.45 ? s.shirt.shade : 'rgba(0,0,0,0.18)');
        }
    }

    // ياقة القميص / خط الرقبة
    r(ctx, x - 3 + sh(shoulderY), shoulderY + 1, 6, 2, s.shirt.dark);
    // حزام
    r(ctx, x - waistW / 2 + sh(hipY), hipY - 2, waistW, 3, s.pants.dark);
    r(ctx, x - waistW / 2 + sh(hipY), hipY - 2, waistW, 1, s.pants.light);

    // ---------- الدراعين ----------
    const armLen = Math.round(H * 0.25);
    const armTh = Math.max(3, Math.round(H * 0.065));
    function arm(side, ang, back) {
        const sx = x + side * (torsoW / 2 - 2) + sh(shoulderY);
        const sy = shoulderY + 3;
        const a1 = Math.PI / 2 + ang;
        const upper = armLen * 0.52;
        const elbowX = sx + Math.cos(a1) * upper;
        const elbowY = sy + Math.sin(a1) * upper;
        const a2 = a1 + (back ? 0.16 : -0.26);
        const fore = armLen * 0.46;
        const handX = elbowX + Math.cos(a2) * fore;
        const handY = elbowY + Math.sin(a2) * fore;
        const col = back ? s.shirt.dark : s.shirt.base;
        // كتف
        r(ctx, sx - armTh / 2 - 1, sy - 2, armTh + 2, 3, col);
        limb(ctx, sx, sy, a1, upper, armTh, col);
        limb(ctx, elbowX, elbowY, a2, fore, armTh - 1, back ? s.shirt.dark : s.shirt.shade);
        // الإيد
        r(ctx, handX - 2, handY - 1.5, 4, 4, back ? SKIN.shade : SKIN.base);
        r(ctx, handX - 2, handY - 1.5, 4, 1, back ? SKIN.dark : SKIN.light);
    }
    arm(-1, pose.armB, true);
    arm(1, pose.armA, false);

    // ---------- الراس ----------
    const hx = x + sh(headY);
    // رقبة
    r(ctx, hx - 2, headY + headR, 4, 4, SKIN.shade);
    // outline + وش
    blob(ctx, hx, headY, headR + 1, headR + 1, LINE);
    blob(ctx, hx, headY, headR, headR - 0.5, SKIN.base);
    blob(ctx, hx + headR * 0.35, headY + 1, headR * 0.55, headR * 0.75, SKIN.light);
    blob(ctx, hx - headR * 0.55, headY + 2, headR * 0.42, headR * 0.7, SKIN.shade);
    // دقن
    r(ctx, hx - headR * 0.5, headY + headR - 3, headR, 2, SKIN.dark);

    // شعر: غطا فوق نص الدماغ بس، والباقي وش
    if (s.hairStyle === 'short') {
        blob(ctx, hx, headY - headR * 0.5, headR + 0.5, headR * 0.62, s.hair.base);
        blob(ctx, hx - 1, headY - headR * 0.72, headR * 0.7, headR * 0.32, s.hair.light);
        r(ctx, hx - headR - 0.5, headY - headR * 0.55, 2, headR * 0.85, s.hair.shade);
        r(ctx, hx + headR - 1.5, headY - headR * 0.55, 2, headR * 0.75, s.hair.shade);
    } else if (s.hairStyle === 'thin') {
        blob(ctx, hx, headY - headR * 0.62, headR, headR * 0.42, s.hair.base);
        r(ctx, hx - headR, headY - headR * 0.35, 2, headR * 0.5, s.hair.base);
        r(ctx, hx + headR - 2, headY - headR * 0.35, 2, headR * 0.5, s.hair.base);
    } else {
        blob(ctx, hx, headY - headR * 0.45, headR + 1, headR * 0.72, s.hair.base);
        r(ctx, hx - headR, headY - headR * 0.9, headR * 2, 2, s.hair.light);
    }
    if (s.beard) {
        blob(ctx, hx - 1, headY + headR * 0.72, headR * 0.62, headR * 0.34, s.hair.shade);
    }

    // عين
    const ex = hx + headR * 0.30;
    const ey = headY + 1;
    if (!pose.eyesClosed) {
        if (s.eye === '#e8433f') {
            r(ctx, ex - 1, ey, 4, 2, s.eye);
            ctx.fillStyle = 'rgba(232, 67, 63, 0.22)';
            ctx.fillRect(ex - 4, ey - 1, 9, 4);
        } else {
            r(ctx, ex - 1, ey, 3, 2, '#f4ece0');
            r(ctx, ex, ey, 2, 2, s.eye);
        }
    } else {
        r(ctx, ex - 1, ey + 1, 4, 1, LINE);
    }
    // حاجب
    r(ctx, ex - 1, ey - 2, 4, 1, s.hair.shade);
    // مناخير وبق
    r(ctx, hx + headR * 0.72, headY + headR * 0.35, 2, 2, SKIN.dark);
    r(ctx, hx + headR * 0.15, headY + headR * 0.62, 4, 1, SKIN.deep);
}

// كانفاس مؤقت للفّ الجسم وقت الوقوع
let tmpCanvas = null;
function tmpCtx() {
    if (!tmpCanvas) {
        tmpCanvas = document.createElement('canvas');
        tmpCanvas.width = 96;
        tmpCanvas.height = 96;
    }
    const g = tmpCanvas.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 96, 96);
    g.imageSmoothingEnabled = false;
    return g;
}

function render(ctx, x, floorY, spec, opts) {
    const o = opts || {};
    const flip = !!o.flip;
    ctx.save();
    if (flip) {
        ctx.translate(Math.round(x) * 2, 0);
        ctx.scale(-1, 1);
    }
    const px = flip ? Math.round(x) : Math.round(x);

    let pose;
    if (o.down) {
        const t = o.downT == null ? 1 : o.downT;
        const d = deathPose(t);
        // الجسم بيلف لحد ما يبقى على الأرض: 0 واقف، 1 ممدد
        const fall = ease(clamp01(t));
        const angle = -1.45 * fall;
        pose = {
            hipA: -0.55 - 0.5 * fall, hipB: -0.75 - 0.5 * fall,
            kneeA: 0.9 + 0.9 * fall, kneeB: 1.1 + 0.8 * fall,
            armA: 0.9 + 0.8 * fall, armB: 0.7 + 0.7 * fall,
            drop: d.drop * 0.35, head: d.head, shear: d.shear * 0.5,
            falling: true, eyesClosed: t > 0.45, chips: o.chips || 0,
        };
        shadow(ctx, x, floorY, Math.round(spec.h * 0.42));
        const g = tmpCtx();
        drawBody(g, 48, 92, spec, pose);
        ctx.save();
        ctx.translate(Math.round(x), Math.round(floorY) - Math.round(10 * fall));
        ctx.rotate(angle);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(tmpCanvas, 0, 0, 96, 96, -48, -92, 96, 96);
        ctx.restore();
        ctx.restore();
        return;
    } else if (o.moving) {
        const k = walkKey(o.phase || 0);
        pose = {
            hipA: k.hipA, hipB: k.hipB, kneeA: k.kneeA, kneeB: k.kneeB,
            armA: k.armA, armB: k.armB, drop: k.bob, head: k.bob, shear: 0,
            eyesClosed: !!o.blink,
        };
    } else {
        const breathe = o.breathe ? (Math.sin((o.time || 0) * 2.1) > 0.4 ? -1 : 0) : 0;
        pose = {
            hipA: 0.06, hipB: -0.06, kneeA: 0.06, kneeB: 0.06,
            armA: 0.08, armB: 0.05, drop: breathe, head: breathe, shear: 0,
            eyesClosed: !!o.blink, chips: o.chips || 0,
        };
    }
    if (o.moving && !o.down) pose.shear = (pose.shear || 0) + 1.2;
    if (o.lean) pose.shear = (pose.shear || 0) + o.lean;

    const sq = o.squash == null ? 1 : o.squash;
    if (sq !== 1) {
        // السكواش حوالين الرجلين: بيتخن شوية وبيوطى
        ctx.save();
        ctx.translate(Math.round(x), Math.round(floorY));
        ctx.scale(1 + (1 - sq) * 0.55, sq);
        ctx.translate(-Math.round(x), -Math.round(floorY));
        drawBody(ctx, px, floorY, spec, pose);
        ctx.restore();
    } else {
        drawBody(ctx, px, floorY, spec, pose);
    }
    ctx.restore();
}

export function drawArthur(ctx, x, floorY, opts) {
    render(ctx, x, floorY, CHAR.arthur, opts);
}

export function drawWilliam(ctx, x, floorY, opts) {
    render(ctx, x, floorY, CHAR.william, opts);
}

export function drawSalem(ctx, x, floorY, opts) {
    render(ctx, x, floorY, CHAR.salem, opts);
    const o = opts || {};
    if (!o.down) {
        // هالة العين الحمرا
        const gy = Math.round(floorY) - Math.round(CHAR.salem.h * 0.72);
        ctx.fillStyle = 'rgba(232, 67, 63, 0.20)';
        ctx.fillRect(Math.round(x) - 6, gy - 6, 12, 6);
    }
}

export const SPRITE_HEIGHT = { arthur: CHAR.arthur.h, william: CHAR.william.h, salem: CHAR.salem.h };
