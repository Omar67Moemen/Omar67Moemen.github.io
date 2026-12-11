// story1/scene1.js
// المشهد الأول كامل: استكشاف الأوضة -> ويليام -> الخبط -> الباب -> سالم -> المطاردة -> حد بيشيل آرثر.
// اللعبة بالعرض (landscape)، والرسم بيكسل آرت على شاشة داخلية صغيرة.
// الأوضة أوسع من الشاشة، والكاميرا بتمشي مع آرثر.
//
// الاستخدام من الـ loop اللي عندكم:
//   const scene = createScene1({ input: input, sound: sound, onEnd: onEnd });
//   scene.start();
//   // كل فريم:
//   scene.update(dt);
//   scene.draw(ctx, { width: view.width, height: view.height });
//   // لما اللاعب يدوس على الشاشة أو المسافة:
//   scene.advance();

import { SCENE1 } from './data.js';
import { createDialogue } from './dialogue.js';
import { createTriggers } from './triggers.js';
import { createTutorial } from './tutorial.js';
import { ARTHUR, WILLIAM, SALEM, PALETTE, createBuffer, drawSprite, blit } from './pixel.js';

export function createScene1(hooks) {
    const api = hooks || {};
    const input = api.input || { left: false, right: false, action: false, attack: false };
    const sound = api.sound || function () {};
    const onEnd = api.onEnd || function () {};
    const data = SCENE1;
    const t = data.tuning;

    // الشخصيات. x بالبكسل جوه الأوضة. لو عندكم كائن اللاعب بتاعكم مرّروه في hooks.player.
    const arthur = api.player || { x: 340, facing: 1, hp: t.hp, hurt: 0, down: false };
    const william = { x: t.doorX, facing: -1, down: false, gone: true };
    const salem = { x: t.doorX, facing: -1, active: false };

    const hints = createTutorial(data.startHints, {});   // تعليم الاستكشاف
    const tutorial = createTutorial(data.tutorial, {});  // تعليم المطاردة
    const triggers = createTriggers();
    const inspected = {};

    let stage = 'explore';
    let camX = 0;
    let door = 0;
    let fade = 0;
    let shake = 0;
    let knocksLeft = t.knocks;
    let knockTimer = 0;
    let chaseTime = 0;
    let immune = 0;
    let turns = 0;
    let lastDir = 0;
    let actionWas = false;
    let nearProp = null;
    let dialogue = null;
    let ended = false;
    let tutorialStarted = false;
    let buffer = null;

    function walk(who, dt, dir, speed) {
        who.x += dir * speed * dt;
        if (who.x < 20) who.x = 20;
        if (who.x > t.worldWidth - 20) who.x = t.worldWidth - 20;
        if (dir !== 0) who.facing = dir;
    }

    function findNear() {
        let best = null;
        let bestD = t.lookRange;
        for (let i = 0; i < data.props.length; i++) {
            const prop = data.props[i];
            const d = Math.abs(prop.x - arthur.x);
            if (d < bestD) {
                bestD = d;
                best = prop;
            }
        }
        return best;
    }

    function interact(prop) {
        inspected[prop.id] = true;
        sound('look');
        dialogue = createDialogue({
            lines: prop.lines.map(function (text) { return { who: '', text: text }; }),
            names: data.names,
            onDone: function () {
                dialogue = null;
                // الكمبيوتر هو اللي بيدخّل ويليام على المشهد
                if (prop.start) go('william-enters');
            },
        });
        dialogue.start();
    }

    // كل مرحلة ليها شغل بتبدأه مرة واحدة. الترجرز بتتسجل هنا مش جوه update.
    function go(next) {
        stage = next;
        triggers.clear();

        if (next === 'explore') {
            hints.start();
        }

        if (next === 'william-enters') {
            william.x = t.doorX;
            william.gone = false;
            william.down = false;
            william.facing = -1;
            triggers.when('arrived', function () { return william.x <= t.talkX; }, function () { go('talk'); });
        }

        if (next === 'talk') {
            dialogue = createDialogue({
                lines: data.lines.talk,
                names: data.names,
                onDone: function () { dialogue = null; go('william-leaves'); },
            });
            dialogue.start();
        }

        if (next === 'william-leaves') {
            triggers.when('left', function () { return william.x >= t.doorX; }, function () {
                william.gone = true;
                go('pause');
            });
        }

        if (next === 'pause') {
            triggers.after('wait', t.pauseAfterLeave, function () { go('knock'); });
        }

        if (next === 'reveal') {
            salem.active = true;
            salem.x = t.doorX - 26;
            william.gone = false;
            william.down = true;
            william.x = t.doorX - 2;
            dialogue = createDialogue({
                lines: data.lines.reveal,
                names: data.names,
                onDone: function () { dialogue = null; go('chase'); },
            });
            dialogue.start();
        }

        if (next === 'chase') {
            arthur.x = t.doorX - 100;   // آرثر رجع لجوه وهو بيجري
            chaseTime = 0;
            immune = 0;
            turns = 0;
            lastDir = 0;
            // أول مطاردة بس اللي بتفتح التعليم من الأول، بعد كده بيكمّل من مكانه
            if (!tutorialStarted) {
                tutorial.start();
                tutorialStarted = true;
            }
        }

        if (next === 'down') {
            arthur.down = true;
            arthur.hp = 0;
            triggers.after('finish', t.downTime, function () { go('rescue'); });
        }

        if (next === 'rescue') {
            sound('rescue');
            triggers.after('fade', t.fadeOut, function () {
                if (ended) return;
                ended = true;
                onEnd({ scene: 'scene2' });
            });
        }
    }

    function update(dt) {
        const actionNow = !!(input.action || input.attack);
        const actionEdge = actionNow && !actionWas;
        actionWas = actionNow;

        if (shake > 0) shake = Math.max(0, shake - dt * 2.2);
        if (arthur.hurt > 0) arthur.hurt = Math.max(0, arthur.hurt - dt);
        if (immune > 0) immune = Math.max(0, immune - dt);

        // الحوار بيوقف اللعب لحد ما يخلص
        if (dialogue && dialogue.active) {
            dialogue.update(dt);
            return;
        }

        triggers.update(dt);

        if (stage === 'explore') {
            let dir = 0;
            if (input.left) dir -= 1;
            if (input.right) dir += 1;
            if (dir !== 0) walk(arthur, dt, dir, t.walkSpeed);
            nearProp = findNear();
            if (actionEdge && nearProp) interact(nearProp);
            hints.update(dt, { input: input, inspected: Object.keys(inspected).length });
        }

        if (stage === 'william-enters') {
            walk(william, dt, -1, t.walkSpeed * 0.8);
        }

        if (stage === 'william-leaves') {
            walk(william, dt, 1, t.walkSpeed * 0.8);
        }

        if (stage === 'knock') {
            knockTimer -= dt;
            if (knockTimer <= 0) {
                sound('knock');
                shake = 0.25;
                knocksLeft -= 1;
                knockTimer = t.knockGap;
                if (knocksLeft <= 0) go('door-open');
            }
        }

        if (stage === 'door-open') {
            door = Math.min(1, door + dt / t.doorTime);
            if (door >= 1) {
                sound('rustle');
                go('go-out');
            }
        }

        if (stage === 'go-out') {
            // آرثر بيكمل ناحية الباب لوحده، واللاعب يقدر يمشي معاه
            const dir = input.left ? -1 : 1;
            walk(arthur, dt, dir, t.walkSpeed);
            if (arthur.x >= t.doorX - 90) go('reveal');
        }

        if (stage === 'chase') {
            chaseTime += dt;

            let dir = 0;
            if (input.left) dir -= 1;
            if (input.right) dir += 1;
            if (dir !== 0) {
                if (lastDir !== 0 && dir !== lastDir) turns += 1;
                lastDir = dir;
                walk(arthur, dt, dir, t.runSpeed);
            }

            // سالم بيجري ناحية آرثر. بعد السقف الزمني بيسرّع عشان المشهد يخلص زي القصة
            const speed = t.salemSpeed + Math.max(0, chaseTime - t.chaseMaxSeconds) * t.salemRage;
            const dx = arthur.x - salem.x;
            salem.facing = dx < 0 ? -1 : 1;
            salem.x += salem.facing * speed * dt;

            if (Math.abs(dx) < t.hitRange && immune <= 0) {
                arthur.hp -= 1;
                arthur.hurt = 0.35;
                immune = t.hurtCooldown;
                shake = 0.4;
                sound('hit');
                salem.x = arthur.x - salem.facing * 40;   // يرجع خطوة بعد الضربة
                if (arthur.hp <= 0) {
                    go('down');
                    return;
                }
            }

            tutorial.update(dt, {
                input: input,
                elapsed: chaseTime,
                turns: turns,
                player: arthur,
                enemy: salem,
                hp: arthur.hp,
            });
        }

        if (stage === 'down') {
            const dx = arthur.x - salem.x;
            salem.x += (dx < 0 ? -1 : 1) * t.salemSpeed * 0.45 * dt;
        }

        if (stage === 'rescue') {
            fade = Math.min(1, fade + dt / t.fadeOut);
        }
    }

    function ensureBuffer() {
        if (!buffer) buffer = createBuffer(t.pixelWidth, t.pixelHeight);
        return buffer;
    }

    function drawProp(ctx, prop, floor) {
        const x = Math.round(prop.x);
        if (prop.kind === 'bed') {
            ctx.fillStyle = PALETTE.d; ctx.fillRect(x - 22, floor - 10, 44, 10);
            ctx.fillStyle = PALETTE.w; ctx.fillRect(x - 20, floor - 15, 18, 6);
            ctx.fillStyle = PALETTE.S; ctx.fillRect(x + 2, floor - 14, 18, 5);
        }
        if (prop.kind === 'poster') {
            ctx.fillStyle = PALETTE.P; ctx.fillRect(x - 8, floor - 52, 16, 20);
            ctx.fillStyle = PALETTE.a; ctx.fillRect(x - 6, floor - 50, 12, 12);
            ctx.fillStyle = PALETTE.b; ctx.fillRect(x - 6, floor - 38, 12, 6);
        }
        if (prop.kind === 'window') {
            ctx.fillStyle = PALETTE.k; ctx.fillRect(x - 15, floor - 54, 30, 24);
            ctx.fillStyle = PALETTE.B; ctx.fillRect(x - 13, floor - 52, 26, 20);
            ctx.fillStyle = PALETTE.m; ctx.fillRect(x - 1, floor - 52, 1, 20);
            ctx.fillStyle = PALETTE.m; ctx.fillRect(x - 13, floor - 43, 26, 1);
        }
        if (prop.kind === 'tv') {
            ctx.fillStyle = PALETTE.d; ctx.fillRect(x - 20, floor - 10, 40, 10);
            ctx.fillStyle = PALETTE.k; ctx.fillRect(x - 15, floor - 26, 30, 16);
            ctx.fillStyle = PALETTE.B; ctx.fillRect(x - 13, floor - 24, 26, 12);
        }
        if (prop.kind === 'shelf') {
            ctx.fillStyle = PALETTE.d; ctx.fillRect(x - 16, floor - 44, 32, 44);
            ctx.fillStyle = PALETTE.P; ctx.fillRect(x - 14, floor - 42, 28, 3);
            ctx.fillStyle = PALETTE.P; ctx.fillRect(x - 14, floor - 28, 28, 3);
            ctx.fillStyle = PALETTE.P; ctx.fillRect(x - 14, floor - 14, 28, 3);
            ctx.fillStyle = PALETTE.b; ctx.fillRect(x - 12, floor - 39, 5, 11);
            ctx.fillStyle = PALETTE.a; ctx.fillRect(x - 5, floor - 39, 4, 11);
            ctx.fillStyle = PALETTE.m; ctx.fillRect(x + 2, floor - 25, 8, 11);
        }
        if (prop.kind === 'plant') {
            ctx.fillStyle = PALETTE.d; ctx.fillRect(x - 5, floor - 9, 10, 9);
            ctx.fillStyle = PALETTE.v; ctx.fillRect(x - 8, floor - 22, 16, 13);
            ctx.fillStyle = PALETTE.g; ctx.fillRect(x - 2, floor - 26, 4, 6);
        }
        if (prop.kind === 'sink') {
            ctx.fillStyle = PALETTE.m; ctx.fillRect(x - 16, floor - 12, 32, 12);
            ctx.fillStyle = PALETTE.M; ctx.fillRect(x - 13, floor - 9, 26, 6);
            ctx.fillStyle = PALETTE.m; ctx.fillRect(x - 1, floor - 20, 2, 8);
        }
        if (prop.kind === 'fridge') {
            ctx.fillStyle = PALETTE.m; ctx.fillRect(x - 12, floor - 46, 24, 46);
            ctx.fillStyle = PALETTE.M; ctx.fillRect(x - 12, floor - 28, 24, 1);
            ctx.fillStyle = PALETTE.M; ctx.fillRect(x - 9, floor - 44, 2, 10);
        }
        if (prop.kind === 'guitar') {
            ctx.fillStyle = PALETTE.d; ctx.fillRect(x - 4, floor - 34, 3, 34);
            ctx.fillStyle = PALETTE.a; ctx.fillRect(x - 9, floor - 18, 14, 14);
            ctx.fillStyle = PALETTE.k; ctx.fillRect(x - 2, floor - 20, 3, 3);
        }
        if (prop.kind === 'desk') {
            ctx.fillStyle = PALETTE.d; ctx.fillRect(x - 24, floor - 12, 48, 12);
            ctx.fillStyle = PALETTE.P; ctx.fillRect(x - 18, floor - 27, 20, 15);
            ctx.fillStyle = PALETTE.B; ctx.fillRect(x - 16, floor - 25, 16, 11);
            ctx.fillStyle = PALETTE.b; ctx.fillRect(x - 16, floor - 25, 16, 2);
            ctx.fillStyle = PALETTE.P; ctx.fillRect(x + 8, floor - 20, 10, 8);
        }
    }

    function drawWorld(ctx, W, H) {
        const floor = Math.round(H * 0.82);
        const top = floor - ARTHUR.length;

        ctx.translate(-camX, 0);

        // الحيطة والأرضية على عرض الأوضة كلها
        ctx.fillStyle = PALETTE.g;
        ctx.fillRect(0, 0, t.worldWidth, floor);
        ctx.fillStyle = PALETTE.n;
        ctx.fillRect(0, floor, t.worldWidth, H - floor);

        // الحاجات اللي في الأوضة
        for (let i = 0; i < data.props.length; i++) drawProp(ctx, data.props[i], floor);

        // الباب
        const doorW = 26;
        const doorH = 52;
        const doorX = Math.round(t.doorX);
        ctx.fillStyle = PALETTE.k;
        ctx.fillRect(doorX - 14, floor - doorH - 1, doorW + 2, doorH + 1);
        ctx.fillStyle = PALETTE.P;
        ctx.fillRect(doorX - 13, floor - doorH, doorW, doorH);
        if (door > 0) {
            ctx.fillStyle = PALETTE.a;
            ctx.fillRect(doorX - 13, floor - doorH, Math.round(doorW * door), doorH);
            ctx.fillStyle = PALETTE.a;
            ctx.fillRect(doorX - 13, floor, Math.round(doorW * door), 2);
        }

        // علامة صغيرة فوق الحاجة اللي آرثر جنبها
        if (nearProp && stage === 'explore') {
            const ax = Math.round(nearProp.x);
            ctx.fillStyle = PALETTE.a;
            ctx.fillRect(ax - 2, floor - 62, 4, 3);
            ctx.fillRect(ax - 1, floor - 59, 2, 2);
        }

        // ويليام
        if (!william.gone && !william.down) {
            drawSprite(ctx, WILLIAM, william.x - 5, top, william.facing < 0);
        }

        // سالم
        if (salem.active) {
            drawSprite(ctx, SALEM, salem.x - 5, top, salem.facing < 0);
        }

        // ويليام واقع في مشهد الكشف
        if (william.down && !william.gone) {
            ctx.save();
            ctx.translate(Math.round(william.x), floor);
            ctx.rotate(1.4);
            drawSprite(ctx, WILLIAM, -5, -WILLIAM.length, true);
            ctx.restore();
        }

        // آرثر
        if (arthur.down) {
            ctx.save();
            ctx.translate(Math.round(arthur.x), floor);
            ctx.rotate(1.4);
            drawSprite(ctx, ARTHUR, -5, -ARTHUR.length, arthur.facing < 0);
            ctx.restore();
        } else {
            drawSprite(ctx, ARTHUR, arthur.x - 5, top, arthur.facing < 0);
        }

        // وميض أحمر وقت الضربة
        if (arthur.hurt > 0) {
            ctx.fillStyle = 'rgba(237, 49, 62, 0.16)';
            ctx.fillRect(0, 0, t.worldWidth, H);
        }
    }

    function drawHealth(ctx, view) {
        const r = Math.max(3, Math.round(view.height * 0.008));
        const gap = r * 3;
        for (let i = 0; i < t.hp; i++) {
            ctx.fillStyle = i < arthur.hp ? PALETTE.r : 'rgba(255, 255, 255, 0.18)';
            ctx.fillRect(view.width - 16 - i * gap - r * 2, 14, r * 2, r * 2);
        }
    }

    // سطر صغير تحت في وسط الشاشة: "دوس ✋ تبص على كذا"
    function drawPrompt(ctx, view) {
        if (!nearProp || stage !== 'explore' || (dialogue && dialogue.active)) return;
        const text = 'دوس ✋ تبص على ' + nearProp.label;
        const size = Math.round(Math.max(12, Math.min(15, view.height * 0.03)));
        ctx.save();
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '600 ' + size + 'px system-ui, sans-serif';
        const w = ctx.measureText(text).width + 32;
        const h = size + 20;
        const x = (view.width - w) / 2;
        const y = view.height - h - 16;
        ctx.fillStyle = 'rgba(10, 8, 14, 0.78)';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#f7e6bf';
        ctx.fillText(text, view.width / 2, y + h / 2 + 1);
        ctx.restore();
    }

    function draw(ctx, view) {
        const buf = ensureBuffer();
        const bctx = buf.getContext('2d');

        // الكاميرا بتمشي مع آرثر وتقف عند آخر الأوضة
        camX = Math.max(0, Math.min(t.worldWidth - buf.width, Math.round(arthur.x - buf.width / 2)));

        bctx.save();
        if (shake > 0) {
            bctx.translate(Math.round((Math.random() - 0.5) * 4 * shake), Math.round((Math.random() - 0.5) * 3 * shake));
        }
        drawWorld(bctx, buf.width, buf.height);
        bctx.restore();

        // تكبير البيكسل على الشاشة
        blit(ctx, buf, view);

        // النص بيتكتب بعد التكبير عشان يبقى مقروء على الموبايل
        drawHealth(ctx, view);
        drawPrompt(ctx, view);
        if (stage === 'explore') hints.draw(ctx, view);
        if (stage === 'chase') tutorial.draw(ctx, view);
        if (dialogue && dialogue.active) dialogue.draw(ctx, view);
        if (fade > 0) {
            ctx.fillStyle = 'rgba(6, 5, 9, ' + fade + ')';
            ctx.fillRect(0, 0, view.width, view.height);
        }
    }

    return {
        start() {
            arthur.x = 340;
            arthur.facing = 1;
            arthur.hp = t.hp;
            arthur.hurt = 0;
            arthur.down = false;
            william.x = t.doorX;
            william.facing = -1;
            william.gone = true;
            william.down = false;
            salem.x = t.doorX;
            salem.facing = -1;
            salem.active = false;
            door = 0;
            fade = 0;
            shake = 0;
            knocksLeft = t.knocks;
            knockTimer = 0;
            immune = 0;
            ended = false;
            tutorialStarted = false;
            nearProp = null;
            dialogue = null;
            for (const id in inspected) delete inspected[id];
            go('explore');
        },
        update: update,
        draw: draw,
        advance() {
            if (dialogue && dialogue.active) {
                dialogue.advance();
                return;
            }
            if (stage === 'explore' && nearProp) interact(nearProp);
        },
        get stage() { return stage; },
        get player() { return arthur; },
        get enemy() { return salem; },
        get tutorial() { return tutorial; },
        get hints() { return hints; },
        get talking() { return !!(dialogue && dialogue.active); },
        get camera() { return camX; },
    };
}
