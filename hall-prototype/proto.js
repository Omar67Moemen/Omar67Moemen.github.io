// proto.js — نموذج المشهد الجديد: دبدبة بره، آرثر بيطلع، الصالة، والكشف.
// ده نموذج للعرض بس، مش اللعبة.
import { buildRoom, ROOM_K } from './story1/pixel.js';
import { drawArthur, drawWilliam, drawSalem } from './story1/sprites.js';
import { SCENE1 } from './story1/data.js';
import { buildHall, HALL } from './hall.js';

const cvs = document.getElementById('game');
const ctx = cvs.getContext('2d');
const T = SCENE1.tuning;
const bedFloorY = Math.round(T.pixelHeight * 0.79);

let view = { width: 0, height: 0, dpr: 1 };
function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    view.width = cvs.clientWidth;
    view.height = cvs.clientHeight;
    view.dpr = dpr;
    cvs.width = Math.round(view.width * dpr);
    cvs.height = Math.round(view.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
}

let bedRoom = null, hallRoom = null;
function ensureArt() {
    if (!bedRoom) bedRoom = buildRoom(T.worldWidth, T.pixelHeight, bedFloorY, SCENE1.props, { stage: 0 });
    if (!hallRoom) hallRoom = buildHall(0.4);
}

// ---------- صوت ----------
let actx = null, master = null, noiseBuf = null;
function audioOn() {
    if (actx) { void actx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = new AC();
    master = actx.createGain();
    master.gain.value = 0.9;
    master.connect(actx.destination);
    const len = Math.floor(actx.sampleRate * 1.0);
    noiseBuf = actx.createBuffer(1, len, actx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
}
function burst(at, dur, gain, type, f0, f1) {
    const src = actx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = actx.createBiquadFilter();
    bp.type = type;
    bp.frequency.setValueAtTime(f0, at);
    bp.frequency.exponentialRampToValueAtTime(Math.max(30, f1), at + dur);
    const g = actx.createGain();
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(at); src.stop(at + dur + 0.02);
}
function tone(at, f0, f1, dur, gain, type) {
    const o = actx.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, at);
    o.frequency.exponentialRampToValueAtTime(Math.max(12, f1), at + dur);
    const g = actx.createGain();
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(master);
    o.start(at); o.stop(at + dur + 0.02);
}
function thud(power = 1) {
    if (!actx) return;
    const t0 = actx.currentTime + 0.01;
    burst(t0, 0.9 * power, 0.55 * power, 'lowpass', 420, 55);
    tone(t0, 76, 26, 0.85 * power, 0.5 * power);
    tone(t0 + 0.02, 46, 20, 0.7 * power, 0.3 * power, 'triangle');
}
function strike() {
    if (!actx) return;
    const t0 = actx.currentTime + 0.01;
    burst(t0, 0.45, 0.5, 'lowpass', 1800, 120);
    tone(t0, 110, 34, 0.4, 0.42);
    burst(t0 + 0.01, 0.24, 0.2, 'bandpass', 3400, 1300);
    tone(t0 + 0.02, 300, 90, 0.2, 0.15, 'square');
}

// ---------- المشهد ----------
const BEATS = {
    thuds: [1.0, 2.4, 3.8],
    walkOut: 5.2,
    blackout: 7.4,
    hallIn: 8.6,
    // آرثر بيدخل ويقف، وبعد ما يوقف الكشف بيحصل قدام عينه
    stopAt: 13.6,
    strikes: [14.4, 15.2, 16.0, 16.8, 17.6],
    end: 19.6,
};
const TOTAL = 23.0;

// دم: رشات بتطلع مع كل ضربة وبتنزل تلمع على الأرض
let blood = [];
let pool = 0;
let flash = 0;
function spawnBlood(x, y, n, power) {
    for (let i = 0; i < n; i++) {
        const a = -Math.PI * (0.15 + Math.random() * 0.7);
        const sp = (40 + Math.random() * 120) * power;
        blood.push({
            x: x + (Math.random() - 0.5) * 6,
            y: y - 10 - Math.random() * 14,
            vx: Math.cos(a) * sp * (Math.random() < 0.5 ? -1 : 1),
            vy: Math.sin(a) * sp,
            r: 0.7 + Math.random() * 1.5,
            life: 0,
            dead: false,
        });
    }
}
function stepBlood(dt) {
    for (const b of blood) {
        if (b.dead) continue;
        b.vy += 260 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life += dt;
        if (b.y > HALL.floorY - 1) {
            b.y = HALL.floorY - 1 + Math.random() * 2;
            b.dead = true;
        }
    }
}

let t = 0, playing = false, shake = 0, fired = new Set();
let arthur = { x: 0, moving: false, phase: 0, flip: false };
let camX = 0;
let swing = 0;

function reset() {
    t = 0; shake = 0; fired.clear(); playing = true; swing = 0; blood = []; pool = 0; flash = 0;
    arthur = { x: 0, moving: false, phase: 0, flip: false };
}

function fireOnce(key, fn) {
    if (fired.has(key)) return;
    fired.add(key);
    fn();
}

function update(dt) {
    if (!playing) return;
    t += dt;
    shake = Math.max(0, shake - dt * 1.8);
    swing = Math.max(0, swing - dt * 4.2);
    flash = Math.max(0, flash - dt * 7);

    // دبدبة بره
    BEATS.thuds.forEach((at, i) => {
        if (t >= at) fireOnce('thud' + i, () => { thud(1); shake = 1.0; });
    });
    if (t >= BEATS.walkOut) {
        arthur.moving = true;
        arthur.x += dt * 40;
        arthur.phase = (arthur.phase + dt * 1.6) % 1;
    }
    if (t >= BEATS.blackout) arthur.moving = false;
    // في الصالة: آرثر داخل بيمشي لحد ما يشوف، وبعدها بيقف
    if (t >= BEATS.hallIn) {
        const target = HALL.deadEndX - 118;
        if (!fired.has('hallPos')) { fired.add('hallPos'); arthur.x = HALL.deadEndX - 470; }
        if (arthur.x < target) {
            arthur.moving = true;
            arthur.x += dt * 120;
            arthur.phase = (arthur.phase + dt * 2.4) % 1;
        } else {
            arthur.moving = false;
        }
    }
    stepBlood(dt);
    // الضربات: الروبوت مش بيوقف
    BEATS.strikes.forEach((at, i) => {
        if (t >= at) fireOnce('strike' + i, () => {
            strike();
            shake = 0.95;
            swing = 1;
            flash = 1;
            pool = Math.min(26, pool + 7);
            spawnBlood(HALL.deadEndX - 18, HALL.floorY - 8, 22, 1.1);
        });
    });
    if (t >= TOTAL) playing = false;
}

function drawBedroom() {
    const S = view.height / T.pixelHeight;
    const visW = Math.min(T.worldWidth, view.width / S);
    camX = Math.max(0, Math.min(T.worldWidth - visW, 720 - visW / 2));
    ctx.drawImage(bedRoom.canvas, camX * ROOM_K, 0, visW * ROOM_K, T.pixelHeight * ROOM_K, 0, 0, view.width, view.height);
    ctx.save();
    ctx.scale(S, S);
    ctx.translate(-camX, 0);
    drawArthur(ctx, arthur.x, bedFloorY - 2, { scale: 1, moving: arthur.moving, phase: arthur.phase, breathe: !arthur.moving });
    ctx.restore();
}

function drawHallScene() {
    const S = view.height / HALL.pixelHeight;
    const visW = Math.min(HALL.worldWidth, view.width / S);
    const want = arthur.x + 90;
    camX = Math.max(0, Math.min(HALL.worldWidth - visW, want - visW / 2));
    ctx.drawImage(hallRoom, camX * HALL.K, 0, visW * HALL.K, HALL.pixelHeight * HALL.K, 0, 0, view.width, view.height);
    ctx.save();
    ctx.scale(S, S);
    ctx.translate(-camX, 0);
    // بركة الدم تحت وليام
    if (pool > 0) {
        const px2 = HALL.deadEndX - 24, py2 = HALL.floorY - 0.5;
        const pg2 = ctx.createRadialGradient(px2, py2, 1, px2, py2, pool);
        pg2.addColorStop(0, 'rgba(110, 6, 12, 0.92)');
        pg2.addColorStop(0.7, 'rgba(86, 4, 10, 0.75)');
        pg2.addColorStop(1, 'rgba(70, 3, 8, 0)');
        ctx.fillStyle = pg2;
        ctx.beginPath();
        ctx.ellipse(px2, py2, pool, pool * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    // الدم اللي على الأرض والحيطة
    for (const b of blood) {
        ctx.fillStyle = b.dead ? 'rgba(96, 8, 14, 0.85)' : 'rgba(150, 12, 20, 0.9)';
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, b.r * (b.dead ? 1.5 : 1), b.r * (b.dead ? 0.6 : 1), 0, 0, Math.PI * 2);
        ctx.fill();
    }
    // وليام على الأرض عند نهاية الصالة
    const dx = HALL.deadEndX;
    const hit = Math.max(0, swing);
    drawWilliam(ctx, dx - 18 - hit * 3, HALL.floorY, { scale: 1, down: true, downT: 1, lean: hit * 4 });
    // الروبوت: بيرفع دراعه وينزل بالضربة
    drawSalem(ctx, dx - 2, HALL.floorY, { scale: 1, moving: false, flip: true, lean: -6 + hit * 22 });
    drawArthur(ctx, arthur.x, HALL.floorY, { scale: 1, moving: arthur.moving, phase: arthur.phase, breathe: !arthur.moving });
    // فلاش الضربة وخطوط الحركة
    if (flash > 0) {
        const ix = HALL.deadEndX - 20, iy = HALL.floorY - 16;
        const fg2 = ctx.createRadialGradient(ix, iy, 1, ix, iy, 26 * flash);
        fg2.addColorStop(0, 'rgba(255, 240, 235, ' + (0.55 * flash).toFixed(2) + ')');
        fg2.addColorStop(0.4, 'rgba(255, 120, 110, ' + (0.22 * flash).toFixed(2) + ')');
        fg2.addColorStop(1, 'rgba(255, 80, 80, 0)');
        ctx.fillStyle = fg2;
        ctx.beginPath();
        ctx.arc(ix, iy, 26 * flash, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 230, 220, ' + (0.5 * flash).toFixed(2) + ')';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 4; i++) {
            const a2 = -0.6 + i * 0.42;
            ctx.beginPath();
            ctx.moveTo(ix + Math.cos(a2) * 6, iy + Math.sin(a2) * 6);
            ctx.lineTo(ix + Math.cos(a2) * (14 + 8 * flash), iy + Math.sin(a2) * (14 + 8 * flash));
            ctx.stroke();
        }
    }
    ctx.restore();
}

function caption(lines) {
    const pad = 14, lh = 22;
    ctx.save();
    ctx.font = '600 15px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + pad * 2 + 4;
    const h = lines.length * lh + pad * 1.4;
    const x = view.width - w - 18, y = view.height - h - 18;
    ctx.fillStyle = 'rgba(8, 10, 16, 0.82)';
    ctx.strokeStyle = 'rgba(120, 220, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d9e6f2';
    lines.forEach((l, i) => ctx.fillText(l, x + w - pad, y + pad * 0.7 + i * lh));
    ctx.restore();
}

function draw() {
    ctx.save();
    if (shake > 0) {
        ctx.translate((Math.random() - 0.5) * 9 * shake, (Math.random() - 0.5) * 7 * shake);
    }
    if (t < BEATS.blackout) drawBedroom();
    else drawHallScene();
    ctx.restore();

    // سواد الانتقال
    if (t >= BEATS.blackout - 0.9 && t < BEATS.hallIn) {
        const k = t < BEATS.blackout
            ? (t - (BEATS.blackout - 0.9)) / 0.9
            : Math.max(0, 1 - (t - BEATS.hallIn) / 0.9);
        ctx.fillStyle = 'rgba(4, 5, 8, ' + Math.min(1, Math.max(0, k)).toFixed(3) + ')';
        ctx.fillRect(0, 0, view.width, view.height);
    }

    if (t < BEATS.blackout) {
        caption(['غرفة آرثر: دبدبة من بره الباب']);
    } else if (t < BEATS.strikes[0]) {
        caption(['آرثر طالع في الصالة']);
    } else if (t < BEATS.end) {
        caption(['الكشف: الروبوت فوق وليام في آخر الصالة']);
    } else {
        caption([
            'نهاية النموذج. الاختيارات اللي اتعملت:',
            '١) الكشف في الصالة، والروبوت مايدخلش أوضة وليام خالص.',
            '٢) آرثر بيدخل ويشوف القتل بعينه، مش من الباب.',
            '٣) مفيش مطاردة خلاص، النموذج بيقف عند القتل.',
            '٤) العنف: ضربات تقيلة ودم واضح على الأرض والحيطة، من غير كلوز-أب على الجسد.',
        ]);
    }
}

let last = performance.now();
function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
}

const startBtn = document.getElementById('start');
const qs = new URLSearchParams(location.search);
if (qs.has('t')) {
    const jump = Number(qs.get('t')) || 0;
    playing = true;
    for (let i = 0; i < jump * 60; i++) { update(1 / 60); }
    playing = false;
    startBtn.style.display = 'none';
}
startBtn.addEventListener('click', () => {
    audioOn();
    reset();
    startBtn.style.display = 'none';
    last = performance.now();
});

window.addEventListener('resize', () => { fit(); });
fit();
ensureArt();
requestAnimationFrame(loop);
