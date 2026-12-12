function px(ctx2, x2, y, w2, h2, color) {
    ctx2.fillStyle = color;
    ctx2.fillRect(Math.round(x2), Math.round(y), Math.round(w2), Math.round(h2));
  }
var SALEM = {
    body: "#23212c",
    bodyShade: "#17151e",
    dark: "#0e0d14",
    leg: "#16141c",
    legShade: "#0d0c12",
    boot: "#0b0a10",
    skin: "#d6b79c",
    skinShade: "#b3927a",
    skinDark: "#8d6f5b",
    hair: "#191520",
    eye: "#ff3b34"
  }
function drawSalem(ctx2, x2, floorY, opts) {
    const o = opts || {};
    const cx = Math.round(x2);
    const fy = Math.round(floorY);
    const flip = !!o.flip;
    const ph = o.phase || 0;
    const pose = o.pose || "idle";
    const lean = pose === "windup" ? -5 : pose === "strike" ? 7 : 0;
    const step = o.moving ? Math.floor(ph * 6) % 2 : Math.floor(ph * 3) % 2;
    const tNow = typeof o.t === "number" ? o.t : 0;
    // machine timing: the body snaps between two heights instead of easing, no breathing
    const mechBob = o.moving ? (step ? 0 : 1) : 0;
    const breathe = 0;
    // idle life: a hard head tilt every ~2.5s, and the red eye sweeps side to side
    const idleTick = Math.floor(tNow * 0.4) % 3;
    const headTilt = o.moving || pose !== "idle" ? 0 : idleTick === 0 ? 1 : idleTick === 2 ? -1 : 0;
    const eyeShift = o.moving ? 0 : Math.floor(tNow * 1.6) % 3 - 1;
    const hitFlash = typeof o.hit === "number" && o.hit > 0 ? Math.min(1, o.hit * 2) : 0;
    const px1 = function(dx, dy, w2, h2, c, leanOff) {
      const lo = leanOff == null ? (dy < -12 ? lean : 0) : leanOff;
      const bx = flip ? cx - dx - w2 : cx + dx;
      px(ctx2, bx + (flip ? -lo : lo), fy + dy - mechBob, w2, h2, c);
    };
    if (step) {
      px1(-6, -13, 5, 13, SALEM.leg);
      px1(2, -13, 5, 12, SALEM.legShade);
      px1(-7, -3, 7, 3, SALEM.boot);
      px1(2, -2, 6, 2, SALEM.boot);
    } else {
      px1(-6, -13, 5, 12, SALEM.legShade);
      px1(2, -13, 5, 13, SALEM.leg);
      px1(-6, -2, 6, 2, SALEM.boot);
      px1(1, -3, 7, 3, SALEM.boot);
    }
    // two articulated arms: the striking arm on the facing side, the off arm behind the body
    {
      const a = typeof o.arm === "number" ? Math.max(-1, Math.min(1, o.arm)) : 0;
      const IDLE_SH = 1.45, IDLE_EL = -0.25;
      const WIND_SH = -1.95, WIND_EL = -1.35;
      const HIT_SH = 0.0, HIT_EL = 0.0;
      let shA, elA;
      if (a < 0) {
        const u = -a;
        shA = IDLE_SH + (WIND_SH - IDLE_SH) * u;
        elA = IDLE_EL + (WIND_EL - IDLE_EL) * u;
      } else {
        const u = a;
        shA = IDLE_SH + (HIT_SH - IDLE_SH) * u;
        elA = IDLE_EL + (HIT_EL - IDLE_EL) * u;
      }
      // walking: the arms swing against the legs, hard and mechanical
      const swing = o.moving ? Math.sin((o.phase || 0) * Math.PI * 6) : 0;
      // the off arm counterweights the strike and lifts a little on the wind-up
      let shB = IDLE_SH - swing * 0.3;
      let elB = -0.38;
      if (a > 0) { shB += 0.34 * a; elB += 0.22 * a; }
      else if (a < 0) { shB -= 0.18 * -a; elB -= 0.1 * -a; }
      const dirA = flip ? 1 : -1;
      // a strike has to land: stretch the arm so the fist reaches the body it is aimed at
      const reach = typeof o.reach === "number" ? o.reach : 0;
      const grip = typeof o.grip === "number" ? o.grip : 0;
      let lenK = 1;
      if (a > 0 && reach > 0) {
        const need = Math.max(21, reach - 12);
        lenK = Math.min(2.6, 1 + (need / 21 - 1) * a);
      }
      const drawArm = function(dir, sh, el, tone, toneHi, toneShade, stretch) {
        ctx2.save();
        ctx2.translate(cx + dir * 6, fy - 27 - breathe);
        ctx2.scale(dir * (stretch || 1), 1);
        ctx2.rotate(sh);
        ctx2.fillStyle = "#1a1822";
        ctx2.fillRect(-2, -4, 5, 8);
        ctx2.fillStyle = toneShade;
        ctx2.fillRect(-1, -3, 4, 6);
        ctx2.fillStyle = "#1a1822";
        ctx2.fillRect(0, -4, 9, 8);
        ctx2.fillStyle = tone;
        ctx2.fillRect(0, -3, 8, 6);
        ctx2.fillStyle = toneHi;
        ctx2.fillRect(0, -3, 8, 1);
        ctx2.translate(8, 0);
        ctx2.rotate(el);
        ctx2.fillStyle = "#1a1822";
        ctx2.fillRect(0, -4, 9, 8);
        ctx2.fillStyle = tone;
        ctx2.fillRect(0, -3, 8, 6);
        ctx2.fillStyle = toneHi;
        ctx2.fillRect(0, -3, 8, 1);
        if (grip > 0.5) {
          // closed hand: fingers curled round what it is holding
          ctx2.fillStyle = SALEM.skin;
          ctx2.fillRect(6, -4, 7, 9);
          ctx2.fillStyle = SALEM.skinShade;
          ctx2.fillRect(6, -4, 7, 1);
          ctx2.fillRect(6, 4, 7, 1);
          ctx2.fillStyle = SALEM.skinDark;
          ctx2.fillRect(8, -2, 1, 6);
          ctx2.fillRect(11, -2, 1, 6);
          ctx2.fillRect(6, 0, 7, 1);
        } else {
          ctx2.fillStyle = SALEM.skin;
          ctx2.fillRect(7, -3, 6, 7);
          ctx2.fillStyle = SALEM.skinShade;
          ctx2.fillRect(7, 3, 6, 1);
        }
        ctx2.restore();
      };
      drawArm(-dirA, shB, elB, "#3a3646", "#4d4860", "#2a2734");
      drawArm(dirA, shA + swing * 0.34, elA, "#4a4557", "#6b6480", "#4a4557", lenK);
    }
    px1(-8, -30 - breathe, 16, 18, SALEM.body);
    px1(-8, -30 - breathe, 2, 18, SALEM.bodyShade);
    px1(6, -30 - breathe, 2, 18, SALEM.dark);
    px1(-8, -13 - breathe, 16, 1, SALEM.dark);
    px1(-1, -28 - breathe, 1, 15, SALEM.bodyShade);
    px1(2, -26 - breathe, 2, 2, SALEM.eye);
    px1(-10, -30 - breathe, 3, 3, SALEM.dark);
    px1(7, -30 - breathe, 3, 3, SALEM.dark);
    px1(-3, -32 - breathe, 6, 3, SALEM.skinDark);
    px1(-6 + headTilt, -44 - breathe, 12, 12, SALEM.skin);
    px1(-6 + headTilt, -44 - breathe, 12, 3, SALEM.hair);
    px1(-7 + headTilt, -43 - breathe, 2, 8, SALEM.hair);
    px1(6 + headTilt, -41 - breathe, 2, 6, SALEM.skinShade);
    px1(-5 + headTilt, -39 - breathe, 10, 2, SALEM.skinShade);
    px1(-4 + headTilt + eyeShift, -40 - breathe, 3, 2, SALEM.eye);
    px1(1, -40 - breathe, 2, 1, SALEM.skinDark);
    px1(-2, -35 - breathe, 4, 1, SALEM.skinDark);

    if (hitFlash > 0) {
      ctx2.save();
      ctx2.globalCompositeOperation = "lighter";
      ctx2.fillStyle = "rgba(255, 190, 190, " + (0.26 * hitFlash).toFixed(3) + ")";
      // body-shaped flash, not a box over the background
      ctx2.fillRect(cx - 8, fy - 30 - mechBob, 16, 18);
      ctx2.fillRect(cx - 6, fy - 44 - mechBob, 12, 12);
      ctx2.fillRect(cx - 6, fy - 13 - mechBob, 12, 11);
      ctx2.restore();
    }
    ctx2.save();
    ctx2.globalCompositeOperation = "lighter";
    const ey = fy - 40 - breathe;
    const ex = flip ? cx + 2 : cx - 2;
    const g = ctx2.createRadialGradient(ex, ey, 1, ex, ey, 16);
    g.addColorStop(0, "rgba(255, 70, 60, 0.34)");
    g.addColorStop(1, "rgba(255, 70, 60, 0)");
    ctx2.fillStyle = g;
    ctx2.fillRect(ex - 16, ey - 16, 32, 32);
    ctx2.restore();
  }
