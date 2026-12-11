// main.js
// ربط اللعبة بالصفحة: اللوبي، المقاس، قفل الاتجاه، عجلة الحركة، النط والضرب، الوقفة، والـ loop.
// ده ملف كامل. بيتحط جنب مجلد story1، مش جوه كود تاني.

import { createScene1 } from './story1/scene1.js?v=13';
import { setSlot } from './story1/progress.js?v=13';
import { createLobby } from './story1/lobby.js?v=13';
import { applyControls, loadControls } from './story1/controls.js?v=13';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let view = { width: 1, height: 1 };

// 1) المقاس
function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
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
if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas);
fit();

// 2) قفل الاتجاه بالعرض
function goLandscape() {
    const orientation = screen.orientation;
    if (!orientation || !orientation.lock) return;
    const root = document.documentElement;
    const request = root.requestFullscreen ? root.requestFullscreen() : Promise.resolve();
    request.then(function () {
        return orientation.lock('landscape');
    }).catch(function () {});
}

// 3) المدخلات
const input = { left: false, right: false, action: false, attack: false, jump: false };

let scene = null;
let paused = false;

function advanceScene() {
    if (scene && scene.advance) scene.advance();
}

// ---------- العجلة: بتلف بالصبع وتحرّك آرثر ----------
const wheel = document.getElementById('wheel');
const knob = wheel ? wheel.querySelector('.knob') : null;
let wheelId = null;

function wheelMove(e) {
    if (wheelId === null || e.pointerId !== wheelId) return;
    const r = wheel.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dead = r.width * 0.13;
    input.left = dx < -dead;
    input.right = dx > dead;
    const max = r.width * 0.30;
    const shift = Math.max(-max, Math.min(max, dx));
    if (knob) knob.style.transform = 'translateX(' + shift.toFixed(1) + 'px)';
}

function wheelUp(e) {
    if (wheelId === null || (e && e.pointerId !== wheelId)) return;
    wheelId = null;
    input.left = false;
    input.right = false;
    if (knob) knob.style.transform = 'translateX(0)';
}

if (wheel) {
    wheel.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        wheelId = e.pointerId;
        wheel.setPointerCapture && wheel.setPointerCapture(e.pointerId);
        wheelMove(e);
    });
    wheel.addEventListener('pointermove', function (e) { e.preventDefault(); wheelMove(e); });
    wheel.addEventListener('pointerup', wheelUp);
    wheel.addEventListener('pointercancel', wheelUp);
    wheel.addEventListener('pointerleave', wheelUp);
}

// ---------- نط وضرب ----------
function holdBtn(id, key) {
    const el = document.getElementById(id);
    if (!el) return;
    const on = function (e) {
        e.preventDefault();
        input[key] = true;
        if (key === 'attack') advanceScene;
    };
    const off = function (e) { e.preventDefault(); input[key] = false; };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('pointerleave', off);
}
holdBtn('btn-jump', 'jump');
holdBtn('btn-hit', 'attack');

// ---------- الكيبورد ----------
window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { togglePause(); return; }
    if (!scene || paused) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') input.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') input.right = true;
    if (e.key === ' ' || e.key === 'Enter') { input.action = true; scene.advance(); }
    if (e.key === 'ArrowUp' || e.key === 'w') input.jump = true;
    if (e.key === 'f' || e.key === 'Shift') input.attack = true;
});
window.addEventListener('keyup', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'a') input.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') input.right = false;
    if (e.key === ' ' || e.key === 'Enter') input.action = false;
    if (e.key === 'ArrowUp' || e.key === 'w') input.jump = false;
    if (e.key === 'f' || e.key === 'Shift') input.attack = false;
});

// 4) الأصوات
function playSound(name) {
    // 'knock' خبط الباب، 'rustle' رستلة، 'hit' ضربة، 'look' بصة، 'jump' نطة، 'rescue' آخر المشهد
}

// 5) اللعب
function resetInput() {
    input.left = false;
    input.right = false;
    input.action = false;
    input.attack = false;
    input.jump = false;
    if (knob) knob.style.transform = 'translateX(0)';
}

function startGame(slot) {
    setSlot(slot);
    resetInput();
    paused = false;
    pauseEl.classList.add('hidden');
    scene = createScene1({
        input: input,
        sound: playSound,
        onEnd: function () {
            backToLobby();
        },
    });
    scene.start();
    last = performance.now();
}

function backToLobby() {
    scene = null;
    paused = false;
    resetInput();
    pauseEl.classList.add('hidden');
    lobby.show();
}

// 6) الوقفة: كمل / اللوبي / الإعدادات
const pauseEl = document.getElementById('pause');

function togglePause(on) {
    if (!scene) return;
    paused = typeof on === 'boolean' ? on : !paused;
    pauseEl.classList.toggle('hidden', !paused);
    if (paused) resetInput();
}

document.getElementById('btn-pause').addEventListener('click', function () { togglePause(true); });
document.getElementById('btn-resume').addEventListener('click', function () { togglePause(false); });
document.getElementById('btn-to-lobby').addEventListener('click', backToLobby);
document.getElementById('btn-pause-settings').addEventListener('click', function () {
    pauseEl.classList.add('hidden');
    lobby.showSettings();
});

const lobby = createLobby({
    onStart: startGame,
    onSettingsClosed: function () {
        // لو فتحنا الإعدادات من الوقفة، نرجع للوقفة
        if (scene && paused) pauseEl.classList.remove('hidden');
    },
});

// دوسة على الشاشة بتكمّل الحوار وبتقفل الاتجاه بالعرض
canvas.addEventListener('pointerdown', function () {
    if (paused) return;
    goLandscape();
    advanceScene();
});

// 7) الـ loop
let last = performance.now();
function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (scene) {
        if (!paused) scene.update(dt);
        scene.draw(ctx, view);
    }
    applyControls(loadControls());
window.addEventListener('resize', function () { applyControls(loadControls()); });
requestAnimationFrame(frame);
}

applyControls(loadControls());
window.addEventListener('resize', function () { applyControls(loadControls()); });
requestAnimationFrame(frame);
