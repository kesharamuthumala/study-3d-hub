(function () {
  const layer = document.getElementById('wallpaper-layer');
  const canvas = document.getElementById('wallpaper-canvas');
  if (!layer || !canvas) return;

  const ctx = canvas.getContext('2d');
  let currentWallpaper = 'none';
  let rafId = null;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // Deterministic stars & particles
  const stars = Array.from({ length: 140 }, (_, i) => ({
    x: ((Math.sin(i * 78.233) * 43758.5453) % 1 + 1) % 1,
    y: ((Math.sin(i * 19.19) * 29413.13) % 1 + 1) % 1,
    r: 0.7 + ((i * 37) % 10) * 0.16,
    speed: 0.8 + ((i * 13) % 10) * 0.18,
    phase: i * 0.7,
  }));

  const motes = Array.from({ length: 45 }, (_, i) => ({
    x: ((Math.sin(i * 41.12) * 19311.7) % 1 + 1) % 1,
    y: ((Math.sin(i * 63.77) * 51823.3) % 1 + 1) % 1,
    r: 1.5 + ((i * 17) % 7) * 0.45,
    vx: (((i * 29) % 11) - 5) * 0.004,
    vy: -0.008 - ((i * 19) % 9) * 0.003,
    phase: i * 1.1,
  }));

  function drawPineTree(x, baseY, height, width, sway) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.rotate(sway);

    // Trunk
    ctx.fillStyle = 'rgba(20, 15, 12, 0.75)';
    ctx.fillRect(-width * 0.12, -height * 0.16, width * 0.24, height * 0.16);

    // Tiered pine branches
    const tiers = 3;
    for (let t = 0; t < tiers; t++) {
      const ratio = t / tiers;
      const tierY = -height * (0.14 + ratio * 0.56);
      const tierH = height * 0.42;
      const tierW = width * (1 - ratio * 0.28);

      ctx.beginPath();
      ctx.moveTo(0, tierY - tierH);
      ctx.lineTo(-tierW * 0.5, tierY);
      ctx.lineTo(tierW * 0.5, tierY);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function renderForest(w, h, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0b1d18');
    sky.addColorStop(0.55, '#16382b');
    sky.addColorStop(1, '#234937');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Soft distant light glow
    const sunGlow = ctx.createRadialGradient(w * 0.65, h * 0.28, 10, w * 0.65, h * 0.28, w * 0.45);
    sunGlow.addColorStop(0, 'rgba(167, 243, 208, 0.16)');
    sunGlow.addColorStop(1, 'rgba(167, 243, 208, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, w, h);

    // Far ridge & trees
    ctx.fillStyle = 'rgba(16, 42, 32, 0.72)';
    const farCount = Math.ceil(w / 70) + 2;
    for (let i = 0; i < farCount; i++) {
      const x = i * 70 - 30;
      const sway = Math.sin(t * 0.6 + i * 0.5) * 0.015;
      drawPineTree(x, h * 0.84, h * 0.34, 68, sway);
    }

    // Near foreground trees
    ctx.fillStyle = 'rgba(8, 22, 17, 0.92)';
    const nearCount = Math.ceil(w / 105) + 2;
    for (let i = 0; i < nearCount; i++) {
      const x = i * 105 - 20;
      const sway = Math.sin(t * 0.85 + i * 0.9) * 0.025;
      drawPineTree(x, h * 0.96, h * 0.44, 102, sway);
    }

    // Drifting fireflies / pollen motes
    for (const m of motes) {
      const mx = (((m.x + t * m.vx) % 1) + 1) % 1 * w;
      const my = (((m.y + t * m.vy) % 1) + 1) % 1 * h;
      const alpha = 0.25 + 0.45 * Math.sin(t * 2.2 + m.phase);
      ctx.fillStyle = `rgba(187, 247, 208, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function renderNightSea(w, h, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.58);
    sky.addColorStop(0, '#050814');
    sky.addColorStop(0.6, '#0c1933');
    sky.addColorStop(1, '#162c4f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.58);

    // Stars
    for (const s of stars) {
      const alpha = 0.3 + 0.7 * Math.abs(Math.sin(t * s.speed + s.phase));
      ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h * 0.52, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Moon & shimmer
    const moonX = w * 0.62;
    const moonY = h * 0.22;
    const moonHalo = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 140);
    moonHalo.addColorStop(0, 'rgba(226, 232, 240, 0.45)');
    moonHalo.addColorStop(1, 'rgba(226, 232, 240, 0)');
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 140, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 22, 0, Math.PI * 2);
    ctx.fill();

    // Sea base
    const sea = ctx.createLinearGradient(0, h * 0.54, 0, h);
    sea.addColorStop(0, '#0d2240');
    sea.addColorStop(1, '#050c1a');
    ctx.fillStyle = sea;
    ctx.fillRect(0, h * 0.54, w, h * 0.46);

    // Moonlight reflection ripples
    for (let i = 0; i < 24; i++) {
      const ry = h * 0.56 + i * (h * 0.017);
      const rw = 24 + i * 4.5 + Math.sin(t * 2 + i) * 14;
      const rx = moonX + Math.sin(t * 1.4 + i * 0.8) * (18 + i * 2.2) - rw * 0.5;
      ctx.fillStyle = `rgba(186, 230, 253, ${(0.26 - i * 0.008).toFixed(3)})`;
      ctx.fillRect(rx, ry, rw, 2.2);
    }

    // Rolling wave lines
    for (let layerIdx = 0; layerIdx < 4; layerIdx++) {
      const baseY = h * (0.62 + layerIdx * 0.09);
      ctx.strokeStyle = `rgba(125, 211, 252, ${(0.08 + layerIdx * 0.03).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const y = baseY + Math.sin(x * 0.012 + t * (1.1 + layerIdx * 0.25) + layerIdx) * 7;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function renderDaySea(w, h, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.56);
    sky.addColorStop(0, '#2c7be5');
    sky.addColorStop(0.65, '#6ec1e4');
    sky.addColorStop(1, '#bce6f5');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.56);

    // Soft clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    for (let c = 0; c < 5; c++) {
      const cx = (((c * 0.25 + t * 0.012) % 1.2) - 0.1) * w;
      const cy = h * (0.14 + (c % 3) * 0.08);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 85, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sea
    const sea = ctx.createLinearGradient(0, h * 0.54, 0, h);
    sea.addColorStop(0, '#1488cc');
    sea.addColorStop(0.5, '#0b5d99');
    sea.addColorStop(1, '#073b66');
    ctx.fillStyle = sea;
    ctx.fillRect(0, h * 0.54, w, h * 0.46);

    for (let i = 0; i < 6; i++) {
      const wy = h * (0.58 + i * 0.07);
      ctx.strokeStyle = `rgba(224, 242, 254, ${(0.14 + i * 0.03).toFixed(2)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 20) {
        const y = wy + Math.sin(x * 0.014 + t * (1.5 + i * 0.2) + i * 1.4) * 6;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function renderMountains(w, h, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1e1b4b');
    sky.addColorStop(0.5, '#3b2d63');
    sky.addColorStop(1, '#1e293b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const ranges = [
      { baseY: h * 0.62, amp: h * 0.22, freq: 0.0032, shift: 0.015, color: 'rgba(55, 48, 92, 0.7)' },
      { baseY: h * 0.74, amp: h * 0.2, freq: 0.0048, shift: 0.03, color: 'rgba(35, 34, 68, 0.85)' },
      { baseY: h * 0.86, amp: h * 0.16, freq: 0.0065, shift: 0.05, color: 'rgba(18, 22, 42, 0.96)' },
    ];

    ranges.forEach((r, idx) => {
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w + 20; x += 20) {
        const offset = t * r.shift * 240;
        const n1 = Math.sin((x + offset) * r.freq + idx * 2.1);
        const n2 = Math.cos((x + offset) * r.freq * 2.3 - idx);
        const y = r.baseY - Math.abs(n1 * 0.7 + n2 * 0.3) * r.amp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    });

    // Drifting mist band
    const mistX = (((t * 16) % (w + 300)) - 150);
    const mistGrad = ctx.createRadialGradient(mistX, h * 0.68, 10, mistX, h * 0.68, 240);
    mistGrad.addColorStop(0, 'rgba(226, 232, 240, 0.14)');
    mistGrad.addColorStop(1, 'rgba(226, 232, 240, 0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, h * 0.45, w, h * 0.4);
  }

  function renderSpace(w, h, t) {
    ctx.fillStyle = '#050711';
    ctx.fillRect(0, 0, w, h);

    const neb1 = ctx.createRadialGradient(
      w * (0.3 + Math.sin(t * 0.08) * 0.05),
      h * 0.35,
      20,
      w * 0.3,
      h * 0.35,
      w * 0.45
    );
    neb1.addColorStop(0, 'rgba(99, 102, 241, 0.22)');
    neb1.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, w, h);

    const neb2 = ctx.createRadialGradient(
      w * (0.72 + Math.cos(t * 0.07) * 0.05),
      h * 0.62,
      20,
      w * 0.72,
      h * 0.62,
      w * 0.42
    );
    neb2.addColorStop(0, 'rgba(168, 85, 247, 0.18)');
    neb2.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, w, h);

    for (const s of stars) {
      const sx = (((s.x + t * 0.004 * s.speed) % 1) + 1) % 1 * w;
      const sy = s.y * h;
      const alpha = 0.25 + 0.75 * Math.abs(Math.sin(t * s.speed + s.phase));
      ctx.fillStyle = `rgba(241, 245, 249, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop(nowMs) {
    const t = nowMs * 0.001;
    const w = window.innerWidth;
    const h = window.innerHeight;

    if (currentWallpaper === 'forest') renderForest(w, h, t);
    else if (currentWallpaper === 'night-sea') renderNightSea(w, h, t);
    else if (currentWallpaper === 'day-sea') renderDaySea(w, h, t);
    else if (currentWallpaper === 'mountains') renderMountains(w, h, t);
    else if (currentWallpaper === 'space') renderSpace(w, h, t);

    rafId = requestAnimationFrame(loop);
  }

  window.setAnimatedWallpaper = function (name) {
    currentWallpaper = name || 'none';
    if (currentWallpaper === 'none') {
      layer.classList.add('hidden');
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (typeof window.setSceneTransparent === 'function') {
        window.setSceneTransparent(false);
      }
    } else {
      layer.classList.remove('hidden');
      if (typeof window.setSceneTransparent === 'function') {
        window.setSceneTransparent(true);
      }
      if (rafId === null) {
        rafId = requestAnimationFrame(loop);
      }
    }
  };
})();