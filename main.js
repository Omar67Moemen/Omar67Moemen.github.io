// main.js
// ربط المشهد بالصفحة: مقاس بالعرض، قفل الاتجاه، الأزرار، والـ loop.
// ده ملف كامل. بيتحط جنب مجلد story1، مش جوه كود تاني.

import { createScene1 } from './story1/scene1.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let view = { width: 1, height: 1 };

// 1) المقاس: البكسل بيتحسب مرة واحدة، والرسم بيتحسب على قد الشاشة
function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);   // سقف 1.6 عشان الأداء على الموبايل
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    view = { width: w, height: h };
}
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', function () { setTimeout(fit, 250); });
// لو العنصر اتغيّر حجمه من غير resize (تغيير تخطيط أو دوران)
if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas);
fit();

// 2) قفل الاتجاه بالعرض. لازم fullscreen على أندرويد، و iOS مش بيدعم القفل
function goLandscape() {
    const orientation = screen.orientation;
    if (!orientation || !orientation.lock) return;
    const root = document.documentElement;
    const request = root.requestFullscreen ? root.requestFullscreen() : Promise.resolve();
    request.then(function () {
        return orientation.lock('landscape');
    }).catch(function () {
        // مفيش قفل: اللعبة بتشتغل بأي اتجاه، بس الأفضل بالعرض
    });
}

// 3) الأزرار اللي على الشاشة
const input = { left: false, right: false, action: false, attack: false };

// advanceScene بتتنادى من أي دوسة: على الشاشة أو على زرار ✋
function advanceScene() {
    if (scene && scene.advance) scene.advance();
}

function hold(id, key) {
    const el = document.getElementById(id);
    if (!el) return;
    const on = function (e) {
        e.preventDefault();
        input[key] = true;
        if (key === 'action') advanceScene();
    };
    const off = function (e) { e.preventDefault(); input[key] = false; };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('pointerleave', off);
}
hold('btn-left', 'left');
hold('btn-right', 'right');
hold('btn-action', 'action');

// 4) الكيبورد للكمبيوتر
window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'a') input.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') input.right = true;
    if (e.key === ' ' || e.key === 'Enter') { input.action = true; scene.advance(); }
});
window.addEventListener('keyup', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'a') input.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') input.right = false;
    if (e.key === ' ' || e.key === 'Enter') input.action = false;
});

// 5) الأصوات: اربطوا أصواتكم هنا
function playSound(name) {
    // 'knock' خبط الباب، 'rustle' رستلة، 'hit' ضربة، 'look' بصة، 'rescue' آخر المشهد
}

// 6) المشهد والـ loop
const scene = createScene1({
    input: input,
    sound: playSound,
    onEnd: function (next) {
        // هنا تبدأوا المشهد التاني
        console.log('خلص المشهد الأول، اللي بعده: ' + next.scene);
    },
});

// دوسة على الشاشة بتكمّل الحوار، وأول دوسة بتقفل الاتجاه بالعرض
canvas.addEventListener('pointerdown', function () {
    goLandscape();
    advanceScene();
});

let last = performance.now();
function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);   // سقف عشان لو التاب اتقفل
    last = now;
    scene.update(dt);
    scene.draw(ctx, view);
    requestAnimationFrame(frame);
}

scene.start();
requestAnimationFrame(frame);
