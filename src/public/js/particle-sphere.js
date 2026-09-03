console.log("Particle sphere frontend javascript file");

/*
  NOVA — ZARRALI SHAR
  ─────────────────────────
  • Sichqoncha harakatlanmasa — shar QIMIRLAMAYDI, joyida turadi
  • Sichqoncha yursa — shar YER SHARIDEK o'sha tomonga aylanadi
    (siljimaydi, joyida turib aylanadi), to'xtasa — yumshoq to'xtaydi
*/

(function () {
  const canvas = document.getElementById("particleSphere");
  if (!canvas) return;

  const COUNT = 4200;
  const SENS_Y = 0.0018; // gorizontal aylanish sezgirligi
  const SENS_X = 0.0018; // vertikal aylanish — gorizontal bilan BIR XIL
  const EASE = 0.07; // aylanishning yumshoqligi

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ctx = canvas.getContext("2d");
  let W, H, CX, CY, RAD, raf;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  const resize = () => {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    CX = W * 0.5; // shar markazda
    CY = H * 0.5;
    RAD = Math.min(W, H) * 0.42; // katta shar
  };
  resize();
  window.addEventListener("resize", resize);

  const rand = (a, b) => a + Math.random() * (b - a);

  /* Shar sirtidagi zarralar */
  const parts = Array.from({ length: COUNT }).map(() => {
    const u = Math.random() * 2 - 1;
    const th = Math.random() * Math.PI * 2;
    const rr = Math.random() < 0.85 ? 1 : Math.cbrt(rand(0.7, 1)); // asosan sirtda
    const s = Math.sqrt(1 - u * u);
    return {
      x: s * Math.cos(th) * rr,
      y: u * rr,
      z: s * Math.sin(th) * rr,
      size: Math.random() < 0.07 ? rand(4.5, 8.0) : rand(1.2, 3.2),
      soft: Math.random() < 0.2,
      tw: rand(0, Math.PI * 2),
      sp: rand(0.5, 1.2),
    };
  });

  /* Rasmga mos palitra: to'q ko'k soya → tiniq ko'k → binafsha-pushti
     → marjon → olov-oltin */
  const palette = (lit) => {
    if (lit < 0.3) {
      const k = lit / 0.3;
      return [55 + 45 * k, 105 + 45 * k, 235 + 20 * k];
    } else if (lit < 0.52) {
      const k = (lit - 0.3) / 0.22;
      return [65 + 105 * k, 125 - 15 * k, 255 - 45 * k];
    } else if (lit < 0.72) {
      const k = (lit - 0.52) / 0.2;
      return [170 + 75 * k, 110 + 15 * k, 210 - 95 * k];
    } else if (lit < 0.9) {
      const k = (lit - 0.72) / 0.18;
      return [245 + 10 * k, 125 + 40 * k, 115 - 45 * k];
    }
    const k = (lit - 0.9) / 0.1;
    return [255, 165 + 45 * k, 70 + 20 * k];
  };

  /* Yorug'lik — yuqori-o'ngdan */
  const L = { x: 0.72, y: -0.3, z: 0.62 };
  const Ll = Math.hypot(L.x, L.y, L.z);
  L.x /= Ll;
  L.y /= Ll;
  L.z /= Ll;

  /* ── Sichqoncha → YER SHARI kabi aylanish ── */
  let tRotY = 0,
    tRotX = 0; // maqsad burchaklar
  let rotY = 0,
    rotX = 0; // joriy burchaklar
  let lastX = null,
    lastY = null;
  let dirY = 1,
    dirX = 0; // boshlanishda sekin gorizontal aylanish
  const IDLE_SPEED = 0.055; // rad/soniya — juda sekin

  const onMove = (e) => {
    if (lastX !== null) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      tRotY += dx * SENS_Y;
      tRotX -= dy * SENS_X;
      const n = Math.hypot(dx, dy);
      if (n > 1.5) {
        dirY = dx / n;
        dirX = -dy / n;
      }
    }
    lastX = e.clientX;
    lastY = e.clientY;
  };
  window.addEventListener("pointermove", onMove);

  const start = performance.now();
  let prev = start;

  const frame = (now) => {
    const t = (now - start) / 1000;
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";

    if (!reduced) {
      tRotY += dirY * IDLE_SPEED * dt;
      tRotX += dirX * IDLE_SPEED * dt;
    }

    rotY += (tRotY - rotY) * EASE;
    rotX += (tRotX - rotX) * EASE;

    const cy1 = Math.cos(rotY),
      sy1 = Math.sin(rotY);
    const cx1 = Math.cos(rotX),
      sx1 = Math.sin(rotX);

    for (const p of parts) {
      let x = p.x * cy1 + p.z * sy1;
      let z = -p.x * sy1 + p.z * cy1;
      let y = p.y * cx1 - z * sx1;
      z = p.y * sx1 + z * cx1;

      const lit = Math.max(0, x * L.x + y * L.y + z * L.z);
      const depth = (z + 1) / 2;

      const px = CX + x * RAD;
      const py = CY + y * RAD;

      const twk = reduced ? 1 : 0.8 + 0.2 * Math.sin(t * p.sp * 1.6 + p.tw);

      const [r, g, b] = palette(lit);
      const alpha =
        (0.38 + Math.pow(lit, 1.3) * 0.58) * (0.3 + depth * 0.7) * twk;
      if (alpha < 0.02) continue;

      if (p.soft) {
        const rad = p.size * 5;
        const gr = ctx.createRadialGradient(px, py, 0, px, py, rad);
        gr.addColorStop(0, `rgba(${r},${g},${b},${alpha * 0.3})`);
        gr.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size * (0.7 + depth * 0.5), 0, Math.PI * 2);
        ctx.fill();
        if (lit > 0.78 && p.size > 2.2) {
          const gr = ctx.createRadialGradient(px, py, 0, px, py, p.size * 4.2);
          gr.addColorStop(0, `rgba(${r},${g},${b},${alpha * 0.35})`);
          gr.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = gr;
          ctx.beginPath();
          ctx.arc(px, py, p.size * 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
})();
