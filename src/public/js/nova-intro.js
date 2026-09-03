console.log("Nova intro frontend javascript file");

/*
  NOVA INTRO — animated comet/starfield reveal of the NOVA logo.
  Ported from the storefront's NovaIntro.tsx so the admin login/signup
  pages show the same brand moment real NOVA customers see.
*/

(function () {
  const stage = document.getElementById("novaIntro");
  const canvas = document.getElementById("novaIntroCanvas");
  const mark = document.getElementById("novaIntroMark");
  if (!stage || !canvas || !mark) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    mark.classList.add("show");
    return;
  }

  const DURATION = 9600;
  const IMPLODE_T = 5400;
  const FLARE_T = 6000;
  const LOGO_T = 6600;

  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, CX = 0, CY = 0, raf = 0;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  const resize = () => {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    CX = W / 2;
    CY = H / 2;
  };
  resize();
  window.addEventListener("resize", resize);

  const rand = (a, b) => a + Math.random() * (b - a);

  const comets = Array.from({ length: 9 }).map(() => ({
    tilt: rand(0.2, Math.PI - 0.2),
    yaw: rand(0, Math.PI * 2),
    yawDrift: rand(-0.25, 0.25),
    phase: rand(0, Math.PI * 2),
    speed: rand(0.5, 0.85),
    r0: rand(520, 860),
    rf: rand(115, 170),
    settle: rand(2100, 3100),
    flat: rand(0.35, 0.75),
    size: rand(2.0, 3.0),
    birth: rand(0, 1200),
    hist: [],
  }));

  const sparks = Array.from({ length: 26 }).map((_, i) => {
    const a = (i / 26) * Math.PI * 2 + rand(-0.2, 0.2);
    return { a, v: rand(60, 190), size: rand(1, 2.4), delay: rand(0, 500), life: rand(1100, 2000) };
  });

  const ease = {
    inCubic: (x) => x * x * x,
    outCubic: (x) => 1 - Math.pow(1 - x, 3),
    inOutSine: (x) => -(Math.cos(Math.PI * x) - 1) / 2,
  };
  const clamp01 = (x) => Math.max(0, Math.min(1, x));

  const glow = (x, y, radius, alpha, tint) => {
    tint = tint || "160,200,255";
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(0.25, `rgba(${tint},${alpha * 0.7})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  };

  let start = performance.now();
  let showLogo = false;

  const frame = (now) => {
    const t = now - start;

    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";

    const imp = clamp01((t - IMPLODE_T) / 800);
    const shrink = 1 - ease.inCubic(imp);
    const speedUp = 1 + ease.inCubic(imp) * 5;
    const sceneAlive = t < FLARE_T + 250;

    if (sceneAlive) {
      for (const c of comets) {
        if (t < c.birth) continue;
        const lt = t - c.birth;

        const p = clamp01(lt / c.settle);
        const R = c.r0 + (c.rf - c.r0) * ease.outCubic(p);

        const spin = 1 + (1 - R / c.r0) * 2.2;
        const ang = c.phase + (lt / 1000) * c.speed * spin * speedUp * Math.PI;
        const yaw = c.yaw + (lt / 1000) * c.yawDrift;

        let x = Math.cos(ang) * R;
        let y = Math.sin(ang) * R * c.flat;
        const x2 = x * Math.cos(yaw) - y * Math.sin(yaw);
        const y2 = x * Math.sin(yaw) + y * Math.cos(yaw);
        const y3 = y2 * Math.cos(c.tilt);
        const depth = (Math.sin(ang) + 1) / 2;

        const px = CX + x2 * shrink;
        const py = CY + y3 * shrink;

        const born = clamp01(lt / 500);
        const a = born * (0.3 + depth * 0.55 + (1 - R / c.r0) * 0.15);
        const s = c.size * (0.55 + depth * 0.65);

        c.hist.push({ x: px, y: py });
        if (c.hist.length > 22) c.hist.shift();

        for (let i = 0; i < c.hist.length; i++) {
          const h = c.hist[i];
          const k = (i + 1) / c.hist.length;
          const ta = a * k * k * 0.55;
          if (ta < 0.01) continue;
          glow(h.x, h.y, s * (0.8 + k * 2.4), ta);
        }
        glow(px, py, s * 4.2, a * 0.7);
        glow(px, py, s * 1.5, a);
      }
    }

    if (t >= FLARE_T) {
      const ft = t - FLARE_T;
      let env;
      if (ft < 300) env = ease.outCubic(ft / 300);
      else if (ft < 1400) env = 1 - 0.08 * Math.sin(ft / 90);
      else env = 1 - ease.inOutSine(clamp01((ft - 1400) / 1400));
      env = Math.max(0, env);

      if (env > 0.01) {
        glow(CX, CY, 230 * (0.7 + env * 0.45), 0.55 * env);
        glow(CX, CY, 110 * (0.7 + env * 0.45), 0.5 * env);
        glow(CX, CY, 52, 0.85 * env);

        const bw = W * 0.44 * env;
        const bg = ctx.createLinearGradient(CX - bw, CY, CX + bw, CY);
        bg.addColorStop(0, "rgba(120,170,255,0)");
        bg.addColorStop(0.5, `rgba(225,238,255,${0.7 * env})`);
        bg.addColorStop(1, "rgba(120,170,255,0)");
        ctx.fillStyle = bg;
        ctx.fillRect(CX - bw, CY - 1.3, bw * 2, 2.6);

        [32, -32, 74, -74].forEach((deg) => {
          ctx.save();
          ctx.translate(CX, CY);
          ctx.rotate((deg * Math.PI) / 180);
          const rg = ctx.createLinearGradient(-160, 0, 160, 0);
          rg.addColorStop(0, "rgba(160,200,255,0)");
          rg.addColorStop(0.5, `rgba(200,224,255,${0.4 * env})`);
          rg.addColorStop(1, "rgba(160,200,255,0)");
          ctx.fillStyle = rg;
          ctx.fillRect(-160, -0.9, 320, 1.8);
          ctx.restore();
        });

        for (const s of sparks) {
          const st = ft - s.delay;
          if (st < 0 || st > s.life) continue;
          const p = ease.outCubic(st / s.life);
          const sx = CX + Math.cos(s.a) * s.v * p;
          const sy = CY + Math.sin(s.a) * s.v * p * 0.72;
          glow(sx, sy, s.size * 3.5, (1 - p) * 0.9);
        }
      }
    }

    if (t >= LOGO_T && !showLogo) {
      showLogo = true;
      mark.classList.add("show");
    }

    if (t < DURATION) {
      raf = requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, W, H);
      showLogo = false;
      mark.classList.remove("show");
      comets.forEach((c) => { c.hist = []; });
      start = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  raf = requestAnimationFrame(frame);
})();
