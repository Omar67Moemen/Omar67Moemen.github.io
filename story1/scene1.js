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

import { SCENE1 } from './data.js?v=15';
import { loadProgress, saveProgress } from './progress.js?v=15';
import { createDialogue } from './dialogue.js?v=15';
import { createTriggers } from './triggers.js?v=15';
import { createTutorial } from './tutorial.js?v=15';
import {
    PALETTE, buildRoom, ROOM_K, createBuffer, blit, drawArthur, drawWilliam, drawSalem, drawWindowView,
    drawTVScreen, drawHearts, pixelPanel,
} from './pixel.js?v=15';

export function createScene1(hooks) {
    const api = hooks || {};
    const input = api.input || { left: false, right: false, action: false, attack: false };
    const sound = api.sound || function () {};
    const onEnd = api.onEnd || function () {};
    const data = SCENE1;
    // مقاس الرسم الجديد: البكسل أصغر مرة ونص، فكل مكان في الأوضة بيتضرب في ART
    const ART = 1.5;
    const raw = data.tuning;
    const t = Object.assign({}, raw, {
        pixelWidth: raw.pixelWidth * ART,
        pixelHeight: raw.pixelHeight * ART,
        worldWidth: raw.worldWidth * ART,
        doorX: raw.doorX * ART,
        talkX: raw.talkX * ART,
        walkSpeed: raw.walkSpeed * ART,
        runSpeed: raw.runSpeed * ART,
        salemSpeed: raw.salemSpeed * ART,
        hitRange: raw.hitRange * ART,
        lookRange: raw.lookRange * ART,
        jumpV: raw.jumpV * ART,
        gravity: raw.gravity * ART,
        accel: raw.accel * ART,
        decel: raw.decel * ART,
        dashSpeed: raw.dashSpeed * ART,
        jumpClear: raw.jumpClear * ART,
        hitPush: raw.hitPush * ART,
    });
    const props = data.props.map(function (p) { return Object.assign({}, p, { x: p.x * ART }); });

    // التطور: بيتحفظ في المتصفح، فالبيت بيفضل متطور بعد ما تقفله
    const progress = loadProgress();
    let chips = progress.chips;
    let cleared = progress.cleared;
    const foundChips = progress.found.slice();
    let phone = cleared;          // الموبايل بيتفتح بعد أول مرة تخلص المشهد
    let emp = 0;                  // شحنة واحدة كل محاولة
    let stun = 0;                 // ثواني سالم متلخبط
    let banner = null;
    let bannerT = 0;

    const SPAWN_X = 310;   // آرثر بيبدأ جنب الشباك عشان مدينة 2040 تبان من أول كادر
    const arthur = api.player || { x: Math.round(SPAWN_X * ART), facing: 1, hp: t.hp, hurt: 0, down: false, phase: 0, moving: false, y: 0, vy: 0, air: false, hitT: 0, hitCd: 0 };
    // الحركة الجديدة: سرعة أفقية، سكواش، اندفاعة، وزحلقة
    if (arthur.vx == null) arthur.vx = 0;
    if (arthur.squash == null) arthur.squash = 1;
    if (arthur.crouch == null) arthur.crouch = 0;
    if (arthur.dashT == null) arthur.dashT = 0;
    if (arthur.dashCd == null) arthur.dashCd = 0;
    if (arthur.skid == null) arthur.skid = 0;
    if (arthur.tapT == null) arthur.tapT = -9;
    if (arthur.tapDir == null) arthur.tapDir = 0;
    const william = { x: t.doorX, facing: -1, down: false, gone: true, phase: 0, moving: false };
    const salem = { x: t.doorX, facing: -1, active: false, phase: 0, moving: false };

    const hints = createTutorial(data.startHints, {});
    const tutorial = createTutorial(data.tutorial, {});
    const triggers = createTriggers();
    const inspected = {};

    const floorY = Math.round(t.pixelHeight * 0.80);
    let room = null;
    let buffer = null;
    let dust = [];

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
    let jumpWas = false;
    let leftWas = false;
    let rightWas = false;
    let hitWas = false;
    let nearProp = null;
    let dialogue = null;
    let ended = false;
    let tutorialStarted = false;
    let clock = 0;
    let flash = 0;              // وميض لما تبص على حاجة
    let lookLabel = null;       // اسم الحاجة اللي ظهر
    let lookTimer = 0;

    // مراحل تطور الأوضة: 0 مطفية، 1 النور رجع، 2 الأوضة اتطوّرت بالكامل
    function roomStageNow() {
        if (cleared) return 2;
        if (chips >= 1) return 1;
        return 0;
    }
    let roomStage = roomStageNow();

    function refreshRoomStage() {
        const next = roomStageNow();
        if (next !== roomStage) {
            roomStage = next;
            room = null;                       // يتعاد رسم الأوضة بالمرحلة الجديدة
            if (next === 1) showBanner('البيت صحّى: النور رجع');
            else if (next === 2) showBanner('الأوضة اتطوّرت بالكامل');
        }
    }

    function ensureArt() {
        if (!room) room = buildRoom(t.worldWidth, t.pixelHeight, floorY, props, { stage: roomStage });
        if (!buffer) buffer = createBuffer(t.pixelWidth, t.pixelHeight);
        if (!dust.length) {
            for (let i = 0; i < 26; i++) {
                dust.push({
                    x: (540 + Math.random() * 220) * ART,
                    y: (60 + Math.random() * 100) * ART,
                    vx: (Math.random() - 0.5) * 5 * ART,
                    vy: (2 + Math.random() * 6) * ART,
                    a: 0.10 + Math.random() * 0.25,
                    s: Math.random() > 0.7 ? 2 : 1,
                });
            }
        }
    }

    function speedBonus() { return 1 + 0.06 * chips; }

    function walk(who, dt, dir, speed) {
        const sp = who === arthur ? speed * speedBonus() : speed;
        who.x += dir * sp * dt;
        if (who.x < 20) who.x = 20;
        if (who.x > t.worldWidth - 20) who.x = t.worldWidth - 20;
        if (dir !== 0) who.facing = dir;
        who.moving = dir !== 0;
        who.phase = (who.phase + (dir !== 0 ? Math.abs(sp) * dt / 26 : 0)) % 1;
    }

    // غبار النطة والاندفاعة
    const puffs = [];
    function puff(x, y, vx, vy, life) { puffs.push({ x: x, y: y, vx: vx, vy: vy, t: life, life: life }); }
    function landPuff() {
        for (let i = 0; i < 6; i++) {
            puff(arthur.x + (Math.random() - 0.5) * 18, 0, (Math.random() - 0.5) * 46, -8 - Math.random() * 22, 0.3 + Math.random() * 0.14);
        }
    }
    function dashPuff(d) {
        for (let i = 0; i < 5; i++) {
            puff(arthur.x - d * 10, 0, -d * (24 + Math.random() * 46), -4 - Math.random() * 16, 0.24 + Math.random() * 0.1);
        }
    }
    function updatePuffs(dt) {
        for (let i = puffs.length - 1; i >= 0; i--) {
            const p = puffs[i];
            p.t -= dt;
            if (p.t <= 0) { puffs.splice(i, 1); continue; }
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 70 * dt;
            p.vx *= 0.88;
        }
    }

    // مشي آرثر: تسريع، فرملة، زحلقة لو عكست، ووزن في أول خطوة
    function moveArthur(dt, dir, maxSpeed) {
        const sp = maxSpeed * speedBonus();
        if (dir !== 0 && arthur.vx * dir < 0 && Math.abs(arthur.vx) > sp * 0.45) arthur.skid = 0.2;
        if (arthur.dashT > 0) {
            arthur.x += arthur.vx * dt;
            arthur.moving = true;
            arthur.phase = (arthur.phase + Math.abs(arthur.vx) * dt / 26) % 1;
        } else {
            if (dir !== 0) {
                arthur.vx += dir * t.accel * dt;
                if (Math.abs(arthur.vx) > sp) arthur.vx = dir * sp;
            } else {
                const f = t.decel * dt;
                if (Math.abs(arthur.vx) <= f) arthur.vx = 0;
                else arthur.vx -= (arthur.vx < 0 ? -1 : 1) * f;
            }
            arthur.x += arthur.vx * dt;
            arthur.moving = Math.abs(arthur.vx) > sp * 0.12;
            arthur.phase = (arthur.phase + Math.abs(arthur.vx) * dt / 26) % 1;
        }
        if (arthur.x < 20) { arthur.x = 20; arthur.vx = 0; }
        if (arthur.x > t.worldWidth - 20) { arthur.x = t.worldWidth - 20; arthur.vx = 0; }
        if (dir !== 0) arthur.facing = dir;
        else if (Math.abs(arthur.vx) > 4) arthur.facing = arthur.vx < 0 ? -1 : 1;
        if (arthur.skid > 0) arthur.skid = Math.max(0, arthur.skid - dt);
    }

    function findNear() {
        let best = null;
        let bestD = t.lookRange;
        for (let i = 0; i < props.length; i++) {
            const prop = props[i];
            const d = Math.abs(prop.x - arthur.x);
            if (d < bestD) {
                bestD = d;
                best = prop;
            }
        }
        return best;
    }

    // البصة بتطلع اسم الحاجة بس، وبعدها لو دي حاجة "start" ويليام بيدخل
    function showBanner(text) {
        banner = text;
        bannerT = 2.2;
    }

    function grantChip(prop) {
        if (!prop.chip) return;
        if (foundChips.indexOf(prop.id) >= 0) return;
        if (chips >= 3) return;
        foundChips.push(prop.id);
        chips = Math.min(3, chips + 1);
        progress.chips = chips;
        progress.found = foundChips;
        saveProgress(progress);
        showBanner(chips === 1 ? 'شريحة: جاكيت النيون اتفعّل' : (chips === 2 ? 'شريحة: نور في الصدر' : 'شريحة: رجلك بقت أسرع'));
        refreshRoomStage();
    }

    function interact(prop) {
        // الشريحة العالية على الرف: لازم تنط جنبها
        if (prop.chip && prop.high && !arthur.air && foundChips.indexOf(prop.id) < 0) {
            showBanner('الشريحة عالية: انط (زرار النط) جنب الرف');
            lookLabel = prop.label;
            lookTimer = t.lookHold;
            return;
        }
        inspected[prop.id] = true;
        grantChip(prop);
        sound('look');
        lookLabel = prop.label;
        lookTimer = t.lookHold;
        flash = 0.25;
        dialogue = createDialogue({
            lines: [{ who: '', text: prop.label }],
            names: data.names,
            autoNext: t.lookHold,
            onDone: function () {
                dialogue = null;
                if (prop.start) go('william-enters');
            },
        });
        dialogue.start();
    }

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
            william.moving = true;
            triggers.when('arrived', function () { return william.x <= t.talkX; }, function () { go('talk'); });
        }

        if (next === 'talk') {
            william.moving = false;
            arthur.moving = false;
            arthur.facing = william.x > arthur.x ? 1 : -1;
            dialogue = createDialogue({
                lines: data.lines.talk,
                names: data.names,
                onDone: function () { dialogue = null; go('william-leaves'); },
            });
            dialogue.start();
        }

        if (next === 'william-leaves') {
            william.moving = true;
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
            salem.moving = false;
            william.gone = false;
            william.down = true;
            william.moving = false;
            william.x = t.doorX - 2;
            sound('rustle');
            if (data.lines.reveal.length) {
                dialogue = createDialogue({
                    lines: data.lines.reveal,
                    names: data.names,
                    onDone: function () { dialogue = null; go('chase'); },
                });
                dialogue.start();
            } else {
                triggers.after('reveal-beat', t.revealBeat, function () { go('chase'); });
            }
        }

        if (next === 'chase') {
            arthur.x = t.doorX - 100 * ART;
            arthur.down = false;
            arthur.downT = 0;
            chaseTime = 0;
            immune = 0;
            turns = 0;
            lastDir = 0;
            salem.moving = true;
            if (!tutorialStarted) {
                tutorial.start();
                tutorialStarted = true;
            }
        }

        if (next === 'down') {
            arthur.down = true;
            arthur.moving = false;
            arthur.hp = 0;
            salem.moving = false;
            triggers.after('finish', t.downTime, function () {
                progress.cleared = true;
                progress.chips = chips;
                progress.found = foundChips;
                saveProgress(progress);
                cleared = true;
                refreshRoomStage();
                cleared = true;
                go('rescue');
            });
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

    function updateDust(dt) {
        for (let i = 0; i < dust.length; i++) {
            const d = dust[i];
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            if (d.y > 165) { d.y = 50 + Math.random() * 30; d.x = 540 + Math.random() * 220; }
            if (d.x < 500) d.x = 760;
            if (d.x > 770) d.x = 510;
        }
    }

    function update(dt) {
        clock += dt;
        if (flash > 0) flash = Math.max(0, flash - dt * 2.4);
        if (lookTimer > 0) {
            lookTimer = Math.max(0, lookTimer - dt);
            if (lookTimer === 0) lookLabel = null;
        }
        const actionNow = !!input.action;
        const actionEdge = actionNow && !actionWas;
        actionWas = actionNow;
        const jumpNow = !!input.jump;
        const jumpEdge = jumpNow && !jumpWas;
        jumpWas = jumpNow;
        const leftNow = !!input.left;
        const rightNow = !!input.right;
        const leftEdge = leftNow && !leftWas;
        const rightEdge = rightNow && !rightWas;
        leftWas = leftNow;
        rightWas = rightNow;
        const hitNow = !!input.attack;
        const hitEdge = hitNow && !hitWas;
        hitWas = hitNow;

        if (bannerT > 0) {
            bannerT = Math.max(0, bannerT - dt);
            if (bannerT === 0) banner = null;
        }
        if (shake > 0) shake = Math.max(0, shake - dt * 2.2);
        if (arthur.hurt > 0) arthur.hurt = Math.max(0, arthur.hurt - dt);
        if (immune > 0) immune = Math.max(0, immune - dt);
        updateDust(dt);
        updatePuffs(dt);

        if (dialogue && dialogue.active) {
            dialogue.update(dt);
            arthur.moving = false;
            return;
        }

        // النط: طلعة سريعة، لحظة تعليق فوق، ووقعة أسرع. لو سبت الزرار بدري النطة تقصر
        if (arthur.squash !== 1) arthur.squash += (1 - arthur.squash) * Math.min(1, dt * 7);
        if (arthur.crouch > 0) arthur.crouch = Math.max(0, arthur.crouch - dt * 3.2);
        if (arthur.air) {
            // لو سبت الزرار بدري، الطلعة بتتقص (بس لسه فيه نطة صغيرة)
            if (arthur.vy < 0 && !input.jump && arthur.vy < -t.jumpV * 0.6) arthur.vy = -t.jumpV * 0.6;
            const nearApex = Math.abs(arthur.vy) < t.jumpV * 0.32;
            let g = t.gravity;
            if (arthur.vy < 0) g *= 0.85;
            else g *= 1.45;
            if (nearApex) g *= 0.42;
            arthur.vy += g * dt;
            arthur.y += arthur.vy * dt;
            if (arthur.y >= 0) {
                arthur.y = 0;
                arthur.vy = 0;
                arthur.air = false;
                arthur.crouch = 1;
                arthur.squash = 0.8;
                landPuff();
            }
        }
        const canJump = stage === 'explore' || stage === 'chase' || stage === 'go-out';
        if (jumpEdge && canJump && !arthur.air && !arthur.down) {
            arthur.air = true;
            arthur.vy = -t.jumpV;
            arthur.squash = 1.22;
            arthur.crouch = 0;
            arthur.vx = arthur.vx * 0.85;
            sound('jump');
        }
        if (arthur.hitCd > 0) arthur.hitCd = Math.max(0, arthur.hitCd - dt);
        if (arthur.hitT > 0) arthur.hitT = Math.max(0, arthur.hitT - dt);

        triggers.update(dt);

        if (stage === 'explore') {
            let dir = 0;
            if (input.left) dir -= 1;
            if (input.right) dir += 1;
            moveArthur(dt, dir, t.walkSpeed);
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
            if (door >= 1) go('go-out');
        }

        if (stage === 'go-out') {
            const dir = input.left ? -1 : 1;
            moveArthur(dt, dir, t.walkSpeed);
            if (arthur.x >= t.doorX - 90) go('reveal');
        }

        if (stage === 'chase') {
            chaseTime += dt;
            if (stun > 0) stun = Math.max(0, stun - dt);
            // الضرب: بيدفع سالم لورا لو قريب
            if (hitEdge && arthur.hitCd <= 0) {
                arthur.hitT = 0.22;
                arthur.hitCd = t.hitCooldown;
                const dxs = salem.x - arthur.x;
                arthur.facing = dxs < 0 ? -1 : 1;
                if (Math.abs(dxs) < t.hitRange * 3.4) {
                    salem.x += (dxs < 0 ? -1 : 1) * t.hitPush;
                    stun = Math.max(stun, 0.6);
                    flash = 0.35;
                    shake = 0.3;
                    sound('hit');
                    showBanner('دفعته لورا');
                }
            }
            if (actionEdge && emp > 0 && stun <= 0) {
                emp -= 1;
                stun = 2.2;
                flash = 0.5;
                showBanner('الفلاش: سالم اتلخبط');
            }

            // اندفاعة: دبل تاتش على نفس اتجاه العجلة
            if (arthur.dashCd > 0) arthur.dashCd = Math.max(0, arthur.dashCd - dt);
            if (arthur.dashT > 0) arthur.dashT = Math.max(0, arthur.dashT - dt);
            if ((leftEdge || rightEdge) && arthur.dashCd <= 0 && !arthur.air) {
                const d = leftEdge ? -1 : 1;
                if (arthur.tapDir === d && clock - arthur.tapT < 0.36) {
                    arthur.dashT = t.dashTime;
                    arthur.dashCd = t.dashCd;
                    arthur.vx = d * t.dashSpeed;
                    arthur.facing = d;
                    arthur.tapT = -9;
                    arthur.squash = 0.88;
                    dashPuff(d);
                    sound('jump');
                } else {
                    arthur.tapDir = d;
                    arthur.tapT = clock;
                }
            }
            let dir = 0;
            if (input.left) dir -= 1;
            if (input.right) dir += 1;
            if (dir !== 0) {
                if (lastDir !== 0 && dir !== lastDir) turns += 1;
                lastDir = dir;
            }
            moveArthur(dt, dir, t.runSpeed);

            const speed = t.salemSpeed + Math.max(0, chaseTime - t.chaseMaxSeconds) * t.salemRage;
            const dx = arthur.x - salem.x;
            salem.facing = dx < 0 ? -1 : 1;
            if (stun <= 0) {
                salem.x += salem.facing * speed * dt;
                salem.moving = true;
            } else {
                salem.moving = false;
            }
            salem.phase = (salem.phase + speed * dt / 26) % 1;

            if (Math.abs(dx) < t.hitRange && immune <= 0 && arthur.y > -t.jumpClear && arthur.dashT <= 0) {
                arthur.hp -= 1;
                arthur.hurt = 0.35;
                immune = t.hurtCooldown;
                shake = 0.4;
                sound('hit');
                salem.x = arthur.x - salem.facing * 40;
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
            arthur.downT = Math.min(1, (arthur.downT || 0) + dt / 1.1);
            const dx = arthur.x - salem.x;
            salem.x += (dx < 0 ? -1 : 1) * t.salemSpeed * 0.45 * dt;
            salem.moving = true;
            salem.phase = (salem.phase + 0.5 * dt) % 1;
        }

        if (stage === 'rescue') {
            fade = Math.min(1, fade + dt / t.fadeOut);
        }
    }

    // ---------- الرسم ----------


    // شرايح التطور جنب القلوب
    function drawChips(ctx, view, count, s) {
        const size = Math.max(4, Math.round(3 * s));
        const gap = Math.round(3 * s);
        const x0 = Math.round(view.width - 14 * s - (3 * size + 2 * gap));
        const y = Math.round(8 * s);
        for (let i = 0; i < 3; i++) {
            const on = i < count;
            ctx.fillStyle = on ? 'rgba(79, 227, 255, 0.95)' : 'rgba(246, 241, 231, 0.18)';
            ctx.fillRect(x0 + i * (size + gap), y, size, size);
            if (on) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
                ctx.fillRect(x0 + i * (size + gap), y, size, Math.max(1, Math.round(size * 0.3)));
            }
        }
    }

    // بانر قصير لما حاجة تتطور
    function drawBanner(ctx, view, text, time) {
        if (!text || time <= 0) return;
        const alpha = Math.min(1, time / 0.35);
        const size = Math.max(14, Math.round(Math.min(view.width, view.height) * 0.045));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 ' + size + 'px system-ui, sans-serif';
        const w = ctx.measureText(text).width + size * 2;
        const h = size * 2;
        const x = (view.width - w) / 2;
        const y = view.height * 0.16;
        ctx.fillStyle = 'rgba(10, 8, 16, 0.9)';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = 'rgba(79, 227, 255, 0.9)';
        ctx.fillRect(x, y, w, Math.max(2, Math.round(size * 0.12)));
        ctx.fillStyle = '#f6f1e7';
        ctx.fillText(text, view.width / 2, y + h / 2 + 1);
        ctx.restore();
    }

    // شحنة الفلاش وحالة سالم
    function drawEmpState(ctx, view, stageNow, charge, stunNow, s) {
        if (stageNow !== 'chase') return;
        const size = Math.max(11, Math.round(4 * s));
        ctx.save();
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '600 ' + size + 'px system-ui, sans-serif';
        const text = charge > 0 ? 'دوس ✊ تنوّر في وشه' : (stunNow > 0 ? 'سالم متلخبط' : 'مفيش شحنة');
        ctx.fillStyle = charge > 0 ? 'rgba(79, 227, 255, 0.95)' : 'rgba(246, 241, 231, 0.55)';
        ctx.fillText(text, view.width / 2, view.height * 0.9);
        ctx.restore();
    }

    function characterShadow(ctx, x, alpha) {
        ctx.fillStyle = 'rgba(6, 5, 10, ' + (alpha || 0.45) + ')';
        ctx.fillRect(Math.round(x) - 11, floorY - 1, 22, 2);
        ctx.fillRect(Math.round(x) - 8, floorY - 2, 16, 1);
    }

    function drawWorld(ctx, W, H) {
        const sx = function (x) { return x; };

        // خلفية الأوضة بترسم قبل كده على الشاشة نفسها (شوف draw)

        // الشباك: مدينة 2040 بتتحرك جوه الزجاج
        if (room.windowRect) {
            const wr = room.windowRect;
            drawWindowView(ctx, {
                left: wr.left - camX, top: wr.top, width: wr.width, height: wr.height,
            }, clock);
        }

        // شاشة التليفزيون بتتحرك، ونورها بيرعش
        const tv = room.tvRect;
        if (tv) {
            drawTVScreen(ctx, {
                left: sx(tv.left), top: tv.top, width: tv.width, height: tv.height,
            }, clock);
            const flick = 0.10 + 0.05 * Math.sin(clock * 9) + 0.03 * Math.sin(clock * 23);
            ctx.globalCompositeOperation = 'lighter';
            const g = ctx.createRadialGradient(sx(tv.left + tv.width / 2), tv.top + tv.height / 2, 3,
                sx(tv.left + tv.width / 2), tv.top + tv.height / 2, 78);
            g.addColorStop(0, 'rgba(120, 200, 235, ' + flick.toFixed(3) + ')');
            g.addColorStop(1, 'rgba(120, 200, 235, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(sx(tv.left) - 80, tv.top - 70, tv.width + 160, tv.height + 150);
            ctx.globalCompositeOperation = 'source-over';
        }

        // النور اللي بيطلع من الباب لما يفتح
        if (door > 0) {
            const dx = sx(t.doorX - 11);
            const doorH = 50;
            const openW = Math.max(1, Math.round(22 * door));
            const g = ctx.createLinearGradient(dx, 0, dx + openW, 0);
            g.addColorStop(0, 'rgba(255, 208, 150, 0.95)');
            g.addColorStop(1, 'rgba(255, 176, 110, 0.55)');
            ctx.fillStyle = g;
            ctx.fillRect(dx, floorY - doorH, openW, doorH);
            // حرف الباب وهو بيفتح
            ctx.fillStyle = 'rgba(60, 44, 72, 0.9)';
            ctx.fillRect(dx + openW - 1, floorY - doorH, 1, doorH);
            ctx.globalCompositeOperation = 'lighter';
            const gg = ctx.createRadialGradient(dx + 11, floorY - 22, 4, dx + 11, floorY - 22, 44 + 46 * door);
            gg.addColorStop(0, 'rgba(255, 190, 120, ' + (0.34 * door).toFixed(3) + ')');
            gg.addColorStop(1, 'rgba(255, 190, 120, 0)');
            ctx.fillStyle = gg;
            ctx.fillRect(dx - 70, floorY - 96, 150, 140);
            ctx.globalCompositeOperation = 'source-over';
            // شراية نور على الأرض
            ctx.fillStyle = 'rgba(255, 200, 140, ' + (0.30 * door).toFixed(3) + ')';
            ctx.fillRect(dx - 14, floorY, openW + 30, 2);
        }

        // تراب طاير في نور النجفة
        for (let i = 0; i < dust.length; i++) {
            const d = dust[i];
            const x = sx(d.x);
            if (x < -4 || x > W + 4) continue;
            ctx.fillStyle = 'rgba(255, 226, 176, ' + d.a.toFixed(2) + ')';
            ctx.fillRect(Math.round(x), Math.round(d.y), d.s, d.s);
        }

        // الشخصيات بترسم على الشاشة نفسها بعد التكبير (drawActors)، مش جوه بيكسل الأوضة

        // علامة صغيرة فوق الحاجة اللي آرثر جنبها
        if (nearProp && stage === 'explore' && !(dialogue && dialogue.active)) {
            const ax = Math.round(sx(nearProp.x));
            const bob = Math.round(Math.sin(clock * 4) * 1.5);
            ctx.fillStyle = PALETTE.a;
            ctx.fillRect(ax - 2, floorY - 52 + bob, 5, 3);
            ctx.fillRect(ax - 1, floorY - 49 + bob, 3, 2);
            ctx.fillRect(ax, floorY - 47 + bob, 1, 1);
        }

        // وميض الضربة
        if (arthur.hurt > 0) {
            ctx.fillStyle = 'rgba(237, 49, 62, ' + (0.18 * (arthur.hurt / 0.35)).toFixed(3) + ')';
            ctx.fillRect(0, 0, W, H);
        }
        // وميض البصة
        if (flash > 0) {
            ctx.fillStyle = 'rgba(255, 236, 190, ' + (0.12 * flash).toFixed(3) + ')';
            ctx.fillRect(0, 0, W, H);
        }
    }

    // سطر صغير تحت في وسط الشاشة: "دوس ✋ تبص على كذا"
    function drawPrompt(ctx, view) {
        if (!nearProp || stage !== 'explore' || (dialogue && dialogue.active)) return;
        const text = 'دوس على الشاشة تبص على ' + nearProp.label;
        const size = Math.round(Math.max(13, Math.min(17, view.height * 0.032)));
        ctx.save();
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 ' + size + 'px system-ui, sans-serif';
        const w = Math.min(view.width - 24, ctx.measureText(text).width + 34);
        const h = size + 20;
        const x = (view.width - w) / 2;
        const y = view.height - h - 16;
        pixelPanel(ctx, x, y, w, h, { edge: 'rgba(240, 196, 106, 0.6)' });
        ctx.fillStyle = '#f7e6bf';
        ctx.fillText(text, view.width / 2, y + h / 2 + 1);
        ctx.restore();
    }


    // ظل ناعم تحت الشخصية
    function actorShadow(g, x, y, w, alpha) {
        const rx = Math.max(6, w * 0.55);
        const ry = Math.max(2, w * 0.15);
        const grad = g.createRadialGradient(x, y, 0.5, x, y, rx);
        grad.addColorStop(0, 'rgba(4, 3, 8, ' + (0.5 * alpha).toFixed(3) + ')');
        grad.addColorStop(0.55, 'rgba(4, 3, 8, ' + (0.26 * alpha).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(4, 3, 8, 0)');
        g.save();
        g.translate(x, y);
        g.scale(1, ry / rx);
        g.fillStyle = grad;
        g.beginPath();
        g.arc(0, 0, rx, 0, Math.PI * 2);
        g.fill();
        g.restore();
    }

    // الشخصيات على شاشة اللعبة نفسها: خطوط ناعمة، مش بيكسل مكبّر
    function drawActors(g, view, info) {
        const S = info.scale;
        const X = function (wx) { return info.x + (wx - camX) * S; };
        const Y = function (wy) { return info.y + wy * S; };
        const fY = Y(floorY);
        const unit = S;
        const spriteH = 62 * unit;

        if (!william.gone && !william.down) {
            actorShadow(g, X(william.x), fY, spriteH * 0.46, 0.85);
            drawWilliam(g, X(william.x), fY, {
                scale: unit, flip: william.facing < 0, phase: william.phase, moving: william.moving,
            });
        }

        if (salem.active) {
            actorShadow(g, X(salem.x), fY, spriteH * 0.46, 1);
            drawSalem(g, X(salem.x), fY, {
                scale: unit, flip: salem.facing < 0, phase: salem.phase, moving: salem.moving,
            });
        }

        if (william.down && !william.gone) {
            actorShadow(g, X(william.x), fY, spriteH * 0.55, 0.9);
            drawWilliam(g, X(william.x), fY, { scale: unit, flip: true, down: true });
        }

        if (stun > 0 && !arthur.down) {
            const ax = X(arthur.x);
            const ay = fY - spriteH * 0.45;
            g.save();
            g.globalCompositeOperation = 'lighter';
            const gr = g.createRadialGradient(ax, ay, 2, ax, ay, spriteH * 1.1);
            gr.addColorStop(0, 'rgba(180, 240, 255, 0.5)');
            gr.addColorStop(1, 'rgba(120, 200, 255, 0)');
            g.fillStyle = gr;
            g.beginPath();
            g.arc(ax, ay, spriteH * 1.1, 0, Math.PI * 2);
            g.fill();
            g.restore();
        }

        if (arthur.down) {
            actorShadow(g, X(arthur.x), fY, spriteH * 0.6, 0.9);
            drawArthur(g, X(arthur.x), fY, {
                scale: unit, flip: arthur.facing < 0, down: true,
                downT: arthur.downT == null ? 1 : arthur.downT,
            });
        } else {
            const airH = Math.max(0, -arthur.y);
            const shAlpha = Math.max(0.1, 0.4 - airH / 120);
            actorShadow(g, X(arthur.x), fY, spriteH * 0.46 * (1 + airH / 150), shAlpha * 2.4);

            // غبار النطة والاندفاعة: دواير ناعمة
            for (let i = 0; i < puffs.length; i++) {
                const pf = puffs[i];
                const a = Math.max(0, pf.t / pf.life);
                const px2 = X(pf.x), py2 = fY + pf.y * unit - 2;
                const rr = spriteH * 0.035 * (1.4 - a * 0.5);
                g.fillStyle = 'rgba(214, 220, 234, ' + (0.30 * a).toFixed(3) + ')';
                g.beginPath();
                g.arc(px2, py2, rr, 0, Math.PI * 2);
                g.fill();
            }

            // أثر الاندفاعة
            if (arthur.dashT > 0) {
                for (let i = 1; i <= 2; i++) {
                    g.globalAlpha = 0.18 * (1 - (i - 1) / 2);
                    drawArthur(g, X(arthur.x) - arthur.facing * i * 10 * unit, fY + arthur.y * unit, {
                        scale: unit, flip: arthur.facing < 0, phase: arthur.phase, moving: true, chips: 0,
                    });
                }
                g.globalAlpha = 1;
            }

            drawArthur(g, X(arthur.x), fY + arthur.y * unit, {
                scale: unit,
                flip: arthur.facing < 0,
                phase: arthur.phase,
                moving: arthur.moving,
                blink: (clock % 4.2) < 0.12,
                chips: chips,
                squash: arthur.squash * (1 - 0.14 * arthur.crouch),
                lean: arthur.skid > 0 ? -arthur.facing * 3 : 0,
            });

            // أثر الضربة: قوس ناعم
            if (arthur.hitT > 0) {
                const p = 1 - arthur.hitT / 0.22;
                const cx = X(arthur.x);
                const cy = fY + arthur.y * unit - spriteH * 0.45;
                g.save();
                g.globalCompositeOperation = 'lighter';
                g.translate(cx, cy);
                g.scale(arthur.facing, 1);
                g.strokeStyle = 'rgba(255, 228, 176, ' + (0.85 * (1 - p)).toFixed(3) + ')';
                g.lineWidth = Math.max(1.2, spriteH * 0.028);
                g.lineCap = 'round';
                g.beginPath();
                g.arc(0, 0, spriteH * (0.3 + 0.16 * p), -1.0, 0.55);
                g.stroke();
                g.restore();
            }
        }
    }

    function draw(ctx, view) {
        ensureArt();
        // مقياس الشاشة: كام بكسل شاشة لكل وحدة في الأوضة. الأوضة بترسم على الشاشة نفسها،
        // مش في بيكسل صغير يتكبّر بعدين، فدقتها زي دقة الشخصيات بالظبط.
        const S = Math.max(0.2, view.height / t.pixelHeight);
        let visW = view.width / S;
        if (visW > t.worldWidth) visW = t.worldWidth;
        camX = Math.max(0, Math.min(t.worldWidth - visW, arthur.x - visW / 2));

        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(room.canvas, camX * ROOM_K, 0, visW * ROOM_K, t.pixelHeight * ROOM_K, 0, 0, view.width, view.height);
        ctx.imageSmoothingEnabled = false;

        ctx.save();
        if (shake > 0) {
            ctx.translate((Math.random() - 0.5) * 4 * shake, (Math.random() - 0.5) * 3 * shake);
        }
        ctx.scale(S, S);
        ctx.translate(-camX, 0);
        drawWorld(ctx, visW, t.pixelHeight);
        ctx.restore();

        const info = { x: 0, y: 0, width: view.width, height: view.height, scale: S };

        // الشخصيات ناعمة فوق الأوضة
        drawActors(ctx, view, info);

        // النص بيتكتب بعد التكبير عشان يبقى مقروء على الموبايل
        drawHearts(ctx, view, arthur.hp, t.hp, Math.max(2, Math.round(info.scale * 0.9)));
        drawChips(ctx, view, chips, Math.max(2, Math.round(info.scale * 0.9)));
        drawBanner(ctx, view, banner, bannerT);
        drawEmpState(ctx, view, stage, emp, stun, Math.max(2, Math.round(info.scale * 0.9)));
        drawPrompt(ctx, view);
        if (stage === 'explore') hints.draw(ctx, view);
        if (stage === 'chase') tutorial.draw(ctx, view);
        if (dialogue && dialogue.active) dialogue.draw(ctx, view);

        // ستارة سودة خفيفة على الحواف
        if (info.y > 0) {
            ctx.fillStyle = '#0b0910';
            ctx.fillRect(0, 0, view.width, info.y);
            ctx.fillRect(0, info.y + info.height, view.width, view.height - info.y - info.height);
        }
        // فينييت خفيف يركز العين على نص الكادر
        const vg = ctx.createRadialGradient(view.width / 2, view.height / 2, Math.min(view.width, view.height) * 0.35,
            view.width / 2, view.height / 2, Math.max(view.width, view.height) * 0.75);
        vg.addColorStop(0, 'rgba(6, 5, 10, 0)');
        vg.addColorStop(1, 'rgba(6, 5, 10, 0.55)');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, view.width, view.height);
        if (fade > 0) {
            ctx.fillStyle = 'rgba(6, 5, 9, ' + fade + ')';
            ctx.fillRect(0, 0, view.width, view.height);
        }
    }

    return {
        start() {
            arthur.x = Math.round(SPAWN_X * ART);
            arthur.facing = 1;
            arthur.hp = t.hp;
            arthur.downT = 0;
            arthur.hurt = 0;
            arthur.down = false;
            arthur.moving = false;
            arthur.phase = 0;
            emp = phone ? 1 : 0;
            stun = 0;
            william.x = t.doorX;
            william.facing = -1;
            william.gone = true;
            william.down = false;
            william.moving = false;
            salem.x = t.doorX;
            salem.facing = -1;
            salem.active = false;
            salem.moving = false;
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
            lookLabel = null;
            lookTimer = 0;
            flash = 0;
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
